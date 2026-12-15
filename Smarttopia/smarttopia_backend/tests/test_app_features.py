import email
from email.header import decode_header, make_header
import os
from pathlib import Path
import smtplib
import socketserver
import sys
import threading
from types import SimpleNamespace
from unittest.mock import patch

import pytest
from flask_jwt_extended import create_access_token

os.environ["SMARTTOPIA_NO_AUTO_APP"] = "1"
os.environ["SMARTTOPIA_SKIP_DOTENV"] = "1"
os.environ.setdefault("SECRET_KEY", "test-secret-key-0123456789abcdef0123456789abcdef")
os.environ.setdefault("JWT_SECRET_KEY", "test-jwt-secret-0123456789abcdef0123456789abcdef")
os.environ.setdefault("DATABASE_URL", "sqlite:///:memory:")

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app import create_app  # noqa: E402
from config import validate_config  # noqa: E402
from extensions import db  # noqa: E402
from models.course import Course  # noqa: E402
from models.enquiry import ContactEnquiry  # noqa: E402
from models.lesson import Lesson  # noqa: E402
from models.progress import Progress  # noqa: E402
from models.user import User  # noqa: E402
from services.email_service import send_email  # noqa: E402
from utils.rate_limiter import rate_limiter  # noqa: E402
from utils.validators import is_valid_email, sanitize_header_value  # noqa: E402


def _decode_subject(raw_msg: str) -> str:
    parsed = email.message_from_string(raw_msg)
    return str(make_header(decode_header(parsed["Subject"])))


def _decode_html_part(raw_msg: str) -> str:
    parsed = email.message_from_string(raw_msg)
    for part in parsed.walk():
        if part.get_content_type() == "text/html":
            return part.get_payload(decode=True).decode("utf-8", errors="replace")
    return ""


class _MockSMTPHandler(socketserver.StreamRequestHandler):
    received_messages = []

    def handle(self):
        self.wfile.write(b"220 localhost TestSMTP\r\n")
        sender = None
        recipients = []
        while True:
            line = self.rfile.readline()
            if not line:
                break
            text = line.decode("utf-8", errors="replace").strip()
            upper = text.upper()
            if upper.startswith("EHLO") or upper.startswith("HELO"):
                self.wfile.write(b"250-localhost\r\n250 OK\r\n")
            elif upper.startswith("MAIL FROM:"):
                sender = text[10:].strip("<> ")
                self.wfile.write(b"250 OK\r\n")
            elif upper.startswith("RCPT TO:"):
                recipients.append(text[8:].strip("<> "))
                self.wfile.write(b"250 OK\r\n")
            elif upper == "DATA":
                self.wfile.write(b"354 End data with <CR><LF>.<CR><LF>\r\n")
                data_lines = []
                while True:
                    dline = self.rfile.readline()
                    if not dline or dline == b".\r\n":
                        break
                    data_lines.append(dline.decode("utf-8", errors="replace"))
                raw_msg = "".join(data_lines)
                self.__class__.received_messages.append({
                    "sender": sender,
                    "recipients": list(recipients),
                    "raw": raw_msg,
                })
                self.wfile.write(b"250 Queued\r\n")
            elif upper == "QUIT":
                self.wfile.write(b"221 Bye\r\n")
                break
            else:
                self.wfile.write(b"250 OK\r\n")


class _ReusableTCPServer(socketserver.ThreadingMixIn, socketserver.TCPServer):
    allow_reuse_address = True


@pytest.fixture
def smtp_server():
    _MockSMTPHandler.received_messages = []
    server = _ReusableTCPServer(("127.0.0.1", 0), _MockSMTPHandler)
    port = server.server_address[1]
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        yield "127.0.0.1", port, _MockSMTPHandler.received_messages
    finally:
        server.shutdown()
        server.server_close()


@pytest.fixture
def app_and_client(tmp_path, smtp_server):
    rate_limiter.clear()
    host, port, _ = smtp_server
    db_file = tmp_path / "test_smarttopia.db"
    flask_app = create_app({
        "TESTING": True,
        "SQLALCHEMY_DATABASE_URI": f"sqlite:///{db_file}",
        "SECRET_KEY": "test-secret-key-0123456789abcdef0123456789abcdef",
        "JWT_SECRET_KEY": "test-jwt-secret-0123456789abcdef0123456789abcdef",
        "GEMINI_API_KEY": "test-gemini-key",
        "CHATBOT_MODEL": "gemini-3.5-flash-lite",
        "SMTP_ENABLED": True,
        "SMTP_HOST": host,
        "SMTP_PORT": port,
        "SMTP_USE_TLS": False,
        "SMTP_USE_SSL": False,
        "SMTP_USERNAME": "",
        "SMTP_PASSWORD": "",
        "SMTP_FROM_EMAIL": "noreply@smarttopia.test",
        "SMTP_FROM_NAME": "Smarttopia EduTech",
        "ADMIN_EMAIL": "admin@smarttopia.test",
        "SUPPORT_EMAIL": "support@smarttopia.test",
        "FRONTEND_URL": "http://localhost:5173",
        "SMTP_TIMEOUT": 5,
        "SMTP_MAX_RETRIES": 3,
        "SMTP_RETRY_DELAY": 0.01,
        "CONTACT_RATE_LIMIT_MAX": 3,
        "CONTACT_RATE_LIMIT_WINDOW": 60,
        "CHATBOT_RATE_LIMIT_MAX": 4,
        "CHATBOT_RATE_LIMIT_WINDOW": 60,
        "AUTH_RATE_LIMIT_MAX": 5,
        "AUTH_RATE_LIMIT_WINDOW": 60,
    })
    yield flask_app, flask_app.test_client()


def test_env_validation_catches_missing_and_invalid_values():
    with pytest.raises(RuntimeError) as exc_info:
        validate_config({
            "FLASK_ENV": "production",
            "SECRET_KEY": "replace-with-secret",
            "JWT_SECRET_KEY": "short",
            "SQLALCHEMY_DATABASE_URI": "",
            "SMTP_PORT": 99999,
            "SMTP_USE_TLS": True,
            "SMTP_USE_SSL": True,
        })
    msg = str(exc_info.value)
    assert "SECRET_KEY" in msg
    assert "JWT_SECRET_KEY" in msg
    assert "DATABASE_URL" in msg
    assert "SMTP_PORT" in msg
    assert "SMTP_USE_TLS and SMTP_USE_SSL" in msg


def test_email_validation_and_header_injection_protection():
    assert is_valid_email("student@example.com") is True
    assert is_valid_email("bad..dot@example.com") is False
    assert is_valid_email("bad\r\nBcc: evil@attacker.com@example.com") is False
    assert sanitize_header_value("Hello\r\nBcc: attacker@evil.com") == "Hello Bcc: attacker@evil.com"


def test_health_endpoint_does_not_leak_secrets(app_and_client):
    _, client = app_and_client
    resp = client.get("/api/health")
    assert resp.status_code == 200
    body = resp.get_json()
    assert body["status"] == "ok"
    assert body["smtp_configured"] is True
    assert body["ai_configured"] is True
    assert "test-gemini-key" not in resp.get_data(as_text=True)
    assert "test-jwt-secret" not in resp.get_data(as_text=True)
    assert resp.headers.get("X-Content-Type-Options") == "nosniff"
    assert resp.headers.get("X-Frame-Options") == "SAMEORIGIN"


def test_registration_sends_confirmation_email_over_smtp(app_and_client, smtp_server):
    _, client = app_and_client
    _, _, received = smtp_server

    resp = client.post("/api/register", json={
        "name": "Aarav Sharma",
        "email": "aarav@example.com",
        "password": "Password123!",
    })
    assert resp.status_code == 201
    data = resp.get_json()
    assert data["email_sent"] is True
    assert len(received) == 1
    assert received[0]["recipients"] == ["aarav@example.com"]
    assert "Registration Confirmed" in _decode_subject(received[0]["raw"])


def test_university_creation_sends_login_credentials(app_and_client, smtp_server):
    app, client = app_and_client
    _, _, received = smtp_server

    with app.app_context():
        super_admin = User(
            name="Super Admin",
            email="superadmin@example.com",
            password="unused",
            role="super_admin",
        )
        db.session.add(super_admin)
        db.session.commit()
        token = create_access_token(identity=str(super_admin.id))

    response = client.post(
        "/api/admin/universities",
        json={
            "name": "Test University",
            "email": "university@example.com",
            "password": "University123!",
            "education_type": "both",
        },
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 201
    assert response.get_json()["email_sent"] is True
    assert len(received) == 1
    assert received[0]["recipients"] == ["university@example.com"]

    html = _decode_html_part(received[0]["raw"])
    assert "university@example.com" in html
    assert "University123!" in html
    assert "http://localhost:5173/login" in html


def test_registration_succeeds_gracefully_if_smtp_fails(app_and_client):
    app, client = app_and_client
    app.config["SMTP_PORT"] = 1  # unreachable port

    resp = client.post("/api/register", json={
        "name": "Priya Nair",
        "email": "priya@example.com",
        "password": "Password123!",
    })
    assert resp.status_code == 201
    data = resp.get_json()
    assert data["email_sent"] is False
    assert data["user"]["email"] == "priya@example.com"


def test_smtp_retry_mechanism_recovers_after_transient_error(app_and_client):
    app, _ = app_and_client
    attempts = {"count": 0}

    def flaky_deliver(*_args, **_kwargs):
        attempts["count"] += 1
        if attempts["count"] < 3:
            raise smtplib.SMTPServerDisconnected("Connection lost temporarily")

    with app.app_context():
        with patch("services.email_service._deliver_via_smtp", side_effect=flaky_deliver):
            res = send_email(
                to_email="retry@example.com",
                subject="Retry Check",
                html_body="<p>Hello</p>",
                text_body="Hello",
            )
    assert res["success"] is True
    assert res["attempts"] == 3


def test_contact_enquiry_sends_admin_and_user_emails_with_xss_escaping(app_and_client, smtp_server):
    app, client = app_and_client
    _, _, received = smtp_server

    resp = client.post("/api/contact", json={
        "name": "<script>alert(1)</script> Kiran",
        "email": "kiran@example.com",
        "subject": "Course Question",
        "message": "Hello, I want to know more about Python courses.",
        "website": "",
    })
    assert resp.status_code == 201
    data = resp.get_json()
    assert data["success"] is True
    assert data["admin_notified"] is True
    assert data["acknowledgement_sent"] is True
    assert data["reference_code"].startswith("ENQ-")

    assert len(received) == 2
    recipients = [msg["recipients"][0] for msg in received]
    assert "admin@smarttopia.test" in recipients
    assert "kiran@example.com" in recipients

    admin_raw = next(m["raw"] for m in received if "admin@smarttopia.test" in m["recipients"])
    admin_html = _decode_html_part(admin_raw)
    assert "<script>alert(1)</script>" not in admin_html
    assert "&lt;script&gt;alert(1)&lt;/script&gt;" in admin_html

    with app.app_context():
        saved = ContactEnquiry.query.filter_by(reference_code=data["reference_code"]).first()
        assert saved is not None
        assert saved.admin_email_sent is True
        assert saved.user_ack_sent is True


def test_contact_duplicate_honeypot_and_rate_limit(app_and_client, smtp_server):
    _, client = app_and_client
    _, _, received = smtp_server

    # Honeypot catches bot silently without sending emails
    bot_resp = client.post("/api/contact", json={
        "name": "Spam Bot",
        "email": "bot@example.com",
        "message": "Buy cheap stuff now here!",
        "website": "http://spam.example",
    })
    assert bot_resp.status_code == 200
    assert len(received) == 0

    payload = {
        "name": "Meera",
        "email": "meera@example.com",
        "subject": "Syllabus",
        "message": "Could you share details on the syllabus?",
    }
    first = client.post("/api/contact", json=payload)
    assert first.status_code == 201

    dup = client.post("/api/contact", json=payload)
    assert dup.status_code == 409

    # Third distinct enquiry hits limit=3 on 4th call
    client.post("/api/contact", json={**payload, "message": "Second distinct enquiry message text"})
    limited = client.post("/api/contact", json={**payload, "message": "Third distinct enquiry message text"})
    assert limited.status_code == 429
    assert "Retry-After" in limited.headers


def test_chatbot_success_fallback_and_rate_limit(app_and_client):
    _, client = app_and_client

    # Invalid input rejected
    bad = client.post("/api/chatbot/chat", json={"message": "   "})
    assert bad.status_code == 400

    # Successful mocked Gemini reply
    with patch("routes.chatbot.call_gemini", return_value=SimpleNamespace(text="Welcome to Smarttopia courses!")):
        ok = client.post("/api/chatbot/chat", json={
            "message": "Tell me about Smarttopia",
            "history": [{"role": "user", "content": "Hi"}, {"role": "model", "content": "Hello!"}],
        })
    assert ok.status_code == 200
    assert ok.get_json()["reply"] == "Welcome to Smarttopia courses!"

    # Gemini error returns graceful fallback
    with patch("routes.chatbot.call_gemini", side_effect=RuntimeError("Quota exceeded")):
        err = client.post("/api/chatbot/chat", json={"message": "Any courses?"})
    assert err.status_code == 503
    err_json = err.get_json()
    assert err_json["success"] is False
    assert "fallback_reply" in err_json

    # 4th request allowed (limit=4), 5th rate limited
    with patch("routes.chatbot.call_gemini", return_value=SimpleNamespace(text="OK")):
        r4 = client.post("/api/chatbot/chat", json={"message": "Question 4"})
        assert r4.status_code == 200
        r5 = client.post("/api/chatbot/chat", json={"message": "Question 5"})
        assert r5.status_code == 429


def test_enrollment_and_certificate_send_emails(app_and_client, smtp_server):
    app, client = app_and_client
    _, _, received = smtp_server

    client.post("/api/register", json={
        "name": "Rohan Verma",
        "email": "rohan@example.com",
        "password": "Password123!",
    })
    login_resp = client.post("/api/login", json={
        "email": "rohan@example.com",
        "password": "Password123!",
    })
    assert login_resp.status_code == 200
    login_data = login_resp.get_json()
    assert login_data.get("otp_required") is True
    assert "access_token" not in login_data
    otp_token = login_data["otp_token"]

    # Extract 6-digit OTP from the text/plain MIME part of the verification email
    otp_msgs = [
        m for m in received
        if "rohan@example.com" in m["recipients"] and "Verification Code" in _decode_subject(m["raw"])
    ]
    assert len(otp_msgs) == 1
    import email as py_email, re
    parsed_msg = py_email.message_from_string(otp_msgs[0]["raw"])
    text_body = ""
    for part in parsed_msg.walk():
        if part.get_content_type() == "text/plain":
            text_body = part.get_payload(decode=True).decode("utf-8", errors="replace")
            break
    m = re.search(r"login verification code is:\s*(\d{6})", text_body, re.IGNORECASE)
    assert m, f"6-digit OTP not found in text/plain body: {text_body!r}"
    otp_code = m.group(1)

    # Wrong OTP is rejected
    wrong_otp = "000000" if otp_code != "000000" else "000001"
    bad_otp = client.post("/api/verify-otp", json={"otp_token": otp_token, "otp": wrong_otp})
    assert bad_otp.status_code == 401

    # Correct OTP issues access_token
    verify_resp = client.post("/api/verify-otp", json={"otp_token": otp_token, "otp": otp_code})
    assert verify_resp.status_code == 200
    token = verify_resp.get_json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Reused OTP is rejected
    reused_otp = client.post("/api/verify-otp", json={"otp_token": otp_token, "otp": otp_code})
    assert reused_otp.status_code == 400

    with app.app_context():
        course = Course(
            title="Python Foundations",
            description="Learn Python cleanly.",
            price=0.0,
            is_published=True,
            approval_status="approved",
        )
        db.session.add(course)
        db.session.flush()
        lesson = Lesson(
            course_id=course.id,
            title="Intro to Python",
            is_published=True,
        )
        db.session.add(lesson)
        db.session.commit()
        course_id = course.id
        lesson_id = lesson.id

    enroll_resp = client.post("/api/enrollments", json={"course_id": course_id}, headers=headers)
    assert enroll_resp.status_code == 201

    with app.app_context():
        user = User.query.filter_by(email="rohan@example.com").first()
        db.session.add(Progress(user_id=user.id, lesson_id=lesson_id, is_completed=True))
        db.session.commit()

    cert_resp = client.post(f"/api/certificates/courses/{course_id}/generate", headers=headers)
    assert cert_resp.status_code == 201

    # 1 registration + 1 OTP + 1 enrollment + 1 certificate = 4 emails to rohan@example.com
    assert len(received) == 4
    subjects = [_decode_subject(m["raw"]) for m in received]
    assert any("Registration Confirmed" in s for s in subjects)
    assert any("Enrollment Confirmed" in s for s in subjects)
    assert any("Certificate Issued" in s for s in subjects)
