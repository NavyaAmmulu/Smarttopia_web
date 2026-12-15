from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from email.utils import formataddr, formatdate, make_msgid
import logging
import smtplib
import ssl
import time

from flask import current_app

from services.email_templates import (
    build_account_created_email,
    build_certificate_issued_email,
    build_enquiry_admin_email,
    build_enquiry_user_ack_email,
    build_enrollment_confirmation_email,
    build_registration_confirmation_email,
)
from utils.validators import is_valid_email, mask_email, normalize_email, sanitize_header_value

logger = logging.getLogger(__name__)

_TRANSIENT_SMTP_CODES = {421, 450, 451, 452}


def _get_config_value(key: str, default=None):
    return current_app.config.get(key, default)


def is_smtp_configured() -> bool:
    """Return True if SMTP is enabled and minimally configured to send messages."""
    if not _get_config_value("SMTP_ENABLED", True):
        return False

    host = str(_get_config_value("SMTP_HOST", "") or "").strip()
    from_email = str(
        _get_config_value("SMTP_FROM_EMAIL", "")
        or _get_config_value("SMTP_USERNAME", "")
        or ""
    ).strip()
    username = str(_get_config_value("SMTP_USERNAME", "") or "").strip()
    password = str(_get_config_value("SMTP_PASSWORD", "") or "").strip()

    if not host or not from_email or not is_valid_email(from_email):
        return False

    if username and not password:
        return False

    return True


def _build_mime_message(
    from_email: str,
    from_name: str,
    to_email: str,
    subject: str,
    html_body: str,
    text_body: str | None = None,
    reply_to: str | None = None,
) -> MIMEMultipart:
    msg = MIMEMultipart("alternative")
    msg["Subject"] = sanitize_header_value(subject, max_length=255)
    msg["From"] = formataddr((sanitize_header_value(from_name, max_length=100), from_email))
    msg["To"] = to_email
    msg["Date"] = formatdate(localtime=True)
    msg["Message-ID"] = make_msgid(domain=from_email.split("@", 1)[-1])
    msg["X-Auto-Response-Suppress"] = "OOF"

    if reply_to and is_valid_email(reply_to):
        msg["Reply-To"] = normalize_email(reply_to)

    plain_content = text_body or "Please view this email in an HTML-compatible email client."
    msg.attach(MIMEText(plain_content, "plain", "utf-8"))
    msg.attach(MIMEText(html_body, "html", "utf-8"))
    return msg

def _deliver_via_gmail_api(
    msg: MIMEMultipart,
    from_email: str,
    to_email: str
) -> None:
    client_id = _get_config_value("GMAIL_CLIENT_ID", "")
    client_secret = _get_config_value("GMAIL_CLIENT_SECRET", "")
    refresh_token = _get_config_value("GMAIL_REFRESH_TOKEN", "")
    sender_email = _get_config_value("GMAIL_SENDER_EMAIL", "")

    if not all([client_id, client_secret, refresh_token, sender_email]):
        raise RuntimeError("Gmail API configuration is incomplete.")

    credentials = Credentials(
        token=None,
        refresh_token=refresh_token,
        token_uri="https://oauth2.googleapis.com/token",
        client_id=client_id,
        client_secret=client_secret,
        scopes=["https://www.googleapis.com/auth/gmail.send"],
    )

    service = build(
        "gmail",
        "v1",
        credentials=credentials,
        cache_discovery=False
    )

    raw_message = base64.urlsafe_b64encode(
        msg.as_bytes()
    ).decode("utf-8")

    service.users().messages().send(
        userId="me",
        body={"raw": raw_message}
    ).execute()
    host = str(_get_config_value("SMTP_HOST", "")).strip()
    port = int(_get_config_value("SMTP_PORT", 587) or 587)
    use_tls = bool(_get_config_value("SMTP_USE_TLS", True))
    use_ssl = bool(_get_config_value("SMTP_USE_SSL", False))
    username = str(_get_config_value("SMTP_USERNAME", "") or "").strip()
    password = str(_get_config_value("SMTP_PASSWORD", "") or "")
    timeout = int(_get_config_value("SMTP_TIMEOUT", 10) or 10)

    ssl_context = ssl.create_default_context()

    if use_ssl:
        with smtplib.SMTP_SSL(host, port, timeout=timeout, context=ssl_context) as server:
            if username:
                server.login(username, password)
            server.sendmail(from_email, [to_email], msg.as_string())
    else:
        with smtplib.SMTP(host, port, timeout=timeout) as server:
            server.ehlo()
            if use_tls:
                server.starttls(context=ssl_context)
                server.ehlo()
            if username:
                server.login(username, password)
            server.sendmail(from_email, [to_email], msg.as_string())


def send_email(
    to_email: str,
    subject: str,
    html_body: str,
    text_body: str | None = None,
    reply_to: str | None = None,
    max_retries: int | None = None,
    fail_silently: bool = True,
) -> dict:
    """
    Validate, compose, and send an email over SMTP with retry handling.
    Never exposes credentials in logs and handles failures gracefully.
    """
    if not is_smtp_configured():
        error_msg = "SMTP is not configured or is disabled."
        logger.warning("Email skipped: %s", error_msg)
        if not fail_silently:
            raise RuntimeError(error_msg)
        return {"success": False, "attempts": 0, "error": error_msg}

    normalized_to = normalize_email(to_email)
    if not is_valid_email(normalized_to):
        error_msg = "Invalid recipient email address."
        logger.warning("Email skipped: %s", error_msg)
        if not fail_silently:
            raise ValueError(error_msg)
        return {"success": False, "attempts": 0, "error": error_msg}

    from_email = normalize_email(
        _get_config_value("SMTP_FROM_EMAIL") or _get_config_value("SMTP_USERNAME") or ""
    )
    from_name = str(_get_config_value("SMTP_FROM_NAME", "Smarttopia EduTech") or "Smarttopia EduTech")
    retries = int(
        max_retries
        if max_retries is not None
        else (_get_config_value("SMTP_MAX_RETRIES", 3) or 3)
    )
    retries = max(1, retries)
    retry_delay = float(_get_config_value("SMTP_RETRY_DELAY", 1.0) or 1.0)

    msg = _build_mime_message(
        from_email=from_email,
        from_name=from_name,
        to_email=normalized_to,
        subject=subject,
        html_body=html_body,
        text_body=text_body,
        reply_to=reply_to,
    )

    last_error = None
    for attempt in range(1, retries + 1):
        try:
            _deliver_via_smtp(msg, from_email, normalized_to)
            logger.info(
                "Email delivered successfully | to=%s | subject=%s | attempt=%d/%d",
                mask_email(normalized_to),
                msg["Subject"],
                attempt,
                retries,
            )
            return {"success": True, "attempts": attempt, "error": None}

        except (smtplib.SMTPAuthenticationError, smtplib.SMTPRecipientsRefused, smtplib.SMTPSenderRefused) as exc:
            # Permanent configuration or recipient failures should not be retried
            last_error = f"{type(exc).__name__}: {exc}"
            logger.error(
                "Permanent SMTP failure | to=%s | subject=%s | error=%s",
                mask_email(normalized_to),
                msg["Subject"],
                last_error,
            )
            if not fail_silently:
                raise
            return {"success": False, "attempts": attempt, "error": last_error}

        except smtplib.SMTPResponseException as exc:
            last_error = f"SMTP {exc.smtp_code}: {exc.smtp_error}"
            is_transient = exc.smtp_code in _TRANSIENT_SMTP_CODES
            logger.warning(
                "SMTP response error | to=%s | attempt=%d/%d | transient=%s | error=%s",
                mask_email(normalized_to),
                attempt,
                retries,
                is_transient,
                last_error,
            )
            if not is_transient or attempt >= retries:
                if not fail_silently:
                    raise
                return {"success": False, "attempts": attempt, "error": last_error}

        except (
            smtplib.SMTPServerDisconnected,
            smtplib.SMTPConnectError,
            smtplib.SMTPHeloError,
            TimeoutError,
            OSError,
            smtplib.SMTPException,
        ) as exc:
            last_error = f"{type(exc).__name__}: {exc}"
            logger.warning(
                "Transient SMTP delivery error | to=%s | attempt=%d/%d | error=%s",
                mask_email(normalized_to),
                attempt,
                retries,
                last_error,
            )
            if attempt >= retries:
                if not fail_silently:
                    raise
                return {"success": False, "attempts": attempt, "error": last_error}

        sleep_for = min(retry_delay * (2 ** (attempt - 1)), 5.0)
        if sleep_for > 0:
            time.sleep(sleep_for)

    return {"success": False, "attempts": retries, "error": last_error}


def _app_urls():
    frontend_url = str(_get_config_value("FRONTEND_URL", "http://localhost:5173")).rstrip("/")
    app_name = str(_get_config_value("APP_NAME", "Smarttopia EduTech"))
    support_email = str(_get_config_value("SUPPORT_EMAIL") or "").strip() or None
    return frontend_url, app_name, support_email


def send_registration_confirmation_email(user_name: str, user_email: str) -> dict:
    frontend_url, app_name, support_email = _app_urls()
    subject, html_body, text_body = build_registration_confirmation_email(
        user_name=user_name,
        user_email=user_email,
        login_url=f"{frontend_url}/login",
        courses_url=f"{frontend_url}/courses",
        support_email=support_email,
        app_name=app_name,
    )
    return send_email(
        to_email=user_email,
        subject=subject,
        html_body=html_body,
        text_body=text_body,
        fail_silently=True,
    )


def send_login_otp_email(user_name: str, user_email: str, otp_code: str) -> dict:
    _, app_name, support_email = _app_urls()
    subject = f"{app_name} - Your Login Verification Code"
    html_body = (
        f"<div style='font-family:Inter,Segoe UI,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;'>"
        f"<h2 style='color:#0f172a;margin:0 0 12px;'>Verify Your Email</h2>"
        f"<p style='color:#475569;font-size:14px;line-height:1.6;'>Hello {user_name},</p>"
        f"<p style='color:#475569;font-size:14px;line-height:1.6;'>Use the 6-digit verification code below to complete your sign-in to <strong>{app_name}</strong>. This code expires in <strong>5 minutes</strong> and can only be used once.</p>"
        f"<div style='margin:20px 0;padding:16px;background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;text-align:center;'>"
        f"<span style='font-size:28px;font-weight:800;letter-spacing:6px;color:#166ef3;'>{otp_code}</span>"
        f"</div>"
        f"<p style='color:#64748b;font-size:12px;'>If you did not request this code, please ignore this email or contact {support_email}.</p>"
        f"</div>"
    )
    text_body = (
        f"Hello {user_name},\n\n"
        f"Your {app_name} login verification code is: {otp_code}\n"
        f"This code expires in 5 minutes and can only be used once.\n"
    )
    return send_email(
        to_email=user_email,
        subject=subject,
        html_body=html_body,
        text_body=text_body,
        fail_silently=True,
    )


def send_contact_enquiry_emails(
    reference_code: str,
    sender_name: str,
    sender_email: str,
    enquiry_subject: str,
    message: str,
    submitted_at: str,
    client_ip: str | None = None,
) -> dict:
    frontend_url, app_name, support_email = _app_urls()

    admin_email = normalize_email(
        _get_config_value("ADMIN_EMAIL")
        or _get_config_value("SMTP_FROM_EMAIL")
        or _get_config_value("SMTP_USERNAME")
        or ""
    )

    admin_subject, admin_html, admin_text = build_enquiry_admin_email(
        reference_code=reference_code,
        sender_name=sender_name,
        sender_email=sender_email,
        enquiry_subject=enquiry_subject,
        message=message,
        submitted_at=submitted_at,
        client_ip=client_ip,
        app_name=app_name,
    )
    admin_result = send_email(
        to_email=admin_email,
        subject=admin_subject,
        html_body=admin_html,
        text_body=admin_text,
        reply_to=sender_email,
        fail_silently=True,
    )

    user_subject, user_html, user_text = build_enquiry_user_ack_email(
        reference_code=reference_code,
        sender_name=sender_name,
        enquiry_subject=enquiry_subject,
        message=message,
        home_url=frontend_url,
        support_email=support_email,
        app_name=app_name,
    )
    user_result = send_email(
        to_email=sender_email,
        subject=user_subject,
        html_body=user_html,
        text_body=user_text,
        reply_to=support_email or admin_email,
        fail_silently=True,
    )

    return {
        "admin_sent": admin_result["success"],
        "user_ack_sent": user_result["success"],
        "admin_error": admin_result.get("error"),
        "user_error": user_result.get("error"),
    }


def send_enrollment_confirmation_email(
    user_name: str,
    user_email: str,
    course_title: str,
    course_id: int,
    amount: float = 0.0,
    currency: str = "INR",
    payment_id: str | None = None,
    order_id: str | None = None,
) -> dict:
    frontend_url, app_name, support_email = _app_urls()
    subject, html_body, text_body = build_enrollment_confirmation_email(
        user_name=user_name,
        course_title=course_title,
        course_url=f"{frontend_url}/courses/{course_id}",
        amount=amount,
        currency=currency,
        payment_id=payment_id,
        order_id=order_id,
        support_email=support_email,
        app_name=app_name,
    )
    return send_email(
        to_email=user_email,
        subject=subject,
        html_body=html_body,
        text_body=text_body,
        fail_silently=True,
    )


def send_login_otp_email(user_name: str, user_email: str, otp_code: str) -> dict:
    _, app_name, support_email = _app_urls()
    subject = f"{app_name} - Your Login Verification Code"
    html_body = (
        f"<div style='font-family:Inter,Segoe UI,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;'>"
        f"<h2 style='color:#0f172a;margin:0 0 12px;'>Verify Your Email</h2>"
        f"<p style='color:#475569;font-size:14px;line-height:1.6;'>Hello {user_name},</p>"
        f"<p style='color:#475569;font-size:14px;line-height:1.6;'>Use the 6-digit verification code below to complete your sign-in to <strong>{app_name}</strong>. This code expires in <strong>5 minutes</strong> and can only be used once.</p>"
        f"<div style='margin:20px 0;padding:16px;background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;text-align:center;'>"
        f"<span style='font-size:28px;font-weight:800;letter-spacing:6px;color:#166ef3;'>{otp_code}</span>"
        f"</div>"
        f"<p style='color:#64748b;font-size:12px;'>If you did not request this code, please ignore this email or contact {support_email}.</p>"
        f"</div>"
    )
    text_body = (
        f"Hello {user_name},\n\n"
        f"Your {app_name} login verification code is: {otp_code}\n"
        f"This code expires in 5 minutes and can only be used once.\n"
    )
    return send_email(
        to_email=user_email,
        subject=subject,
        html_body=html_body,
        text_body=text_body,
        fail_silently=True,
    )


def send_certificate_issued_email(
    user_name: str,
    user_email: str,
    course_title: str,
    certificate_number: str,
) -> dict:
    frontend_url, app_name, support_email = _app_urls()
    subject, html_body, text_body = build_certificate_issued_email(
        user_name=user_name,
        course_title=course_title,
        certificate_number=certificate_number,
        verify_url=f"{frontend_url}/verify/{certificate_number}",
        support_email=support_email,
        app_name=app_name,
    )
    return send_email(
        to_email=user_email,
        subject=subject,
        html_body=html_body,
        text_body=text_body,
        fail_silently=True,
    )


def send_login_otp_email(user_name: str, user_email: str, otp_code: str) -> dict:
    _, app_name, support_email = _app_urls()
    subject = f"{app_name} - Your Login Verification Code"
    html_body = (
        f"<div style='font-family:Inter,Segoe UI,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;'>"
        f"<h2 style='color:#0f172a;margin:0 0 12px;'>Verify Your Email</h2>"
        f"<p style='color:#475569;font-size:14px;line-height:1.6;'>Hello {user_name},</p>"
        f"<p style='color:#475569;font-size:14px;line-height:1.6;'>Use the 6-digit verification code below to complete your sign-in to <strong>{app_name}</strong>. This code expires in <strong>5 minutes</strong> and can only be used once.</p>"
        f"<div style='margin:20px 0;padding:16px;background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;text-align:center;'>"
        f"<span style='font-size:28px;font-weight:800;letter-spacing:6px;color:#166ef3;'>{otp_code}</span>"
        f"</div>"
        f"<p style='color:#64748b;font-size:12px;'>If you did not request this code, please ignore this email or contact {support_email}.</p>"
        f"</div>"
    )
    text_body = (
        f"Hello {user_name},\n\n"
        f"Your {app_name} login verification code is: {otp_code}\n"
        f"This code expires in 5 minutes and can only be used once.\n"
    )
    return send_email(
        to_email=user_email,
        subject=subject,
        html_body=html_body,
        text_body=text_body,
        fail_silently=True,
    )


def send_account_created_email(
    user_name: str,
    user_email: str,
    role_label: str,
    login_path: str = "/login",
    login_password: str | None = None,
) -> dict:
    frontend_url, app_name, support_email = _app_urls()
    subject, html_body, text_body = build_account_created_email(
        user_name=user_name,
        role_label=role_label,
        login_url=f"{frontend_url}{login_path}",
        login_email=user_email,
        login_password=login_password,
        support_email=support_email,
        app_name=app_name,
    )
    return send_email(
        to_email=user_email,
        subject=subject,
        html_body=html_body,
        text_body=text_body,
        fail_silently=True,
    )


def send_login_otp_email(user_name: str, user_email: str, otp_code: str) -> dict:
    _, app_name, support_email = _app_urls()
    subject = f"{app_name} - Your Login Verification Code"
    html_body = (
        f"<div style='font-family:Inter,Segoe UI,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;'>"
        f"<h2 style='color:#0f172a;margin:0 0 12px;'>Verify Your Email</h2>"
        f"<p style='color:#475569;font-size:14px;line-height:1.6;'>Hello {user_name},</p>"
        f"<p style='color:#475569;font-size:14px;line-height:1.6;'>Use the 6-digit verification code below to complete your sign-in to <strong>{app_name}</strong>. This code expires in <strong>5 minutes</strong> and can only be used once.</p>"
        f"<div style='margin:20px 0;padding:16px;background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;text-align:center;'>"
        f"<span style='font-size:28px;font-weight:800;letter-spacing:6px;color:#166ef3;'>{otp_code}</span>"
        f"</div>"
        f"<p style='color:#64748b;font-size:12px;'>If you did not request this code, please ignore this email or contact {support_email}.</p>"
        f"</div>"
    )
    text_body = (
        f"Hello {user_name},\n\n"
        f"Your {app_name} login verification code is: {otp_code}\n"
        f"This code expires in 5 minutes and can only be used once.\n"
    )
    return send_email(
        to_email=user_email,
        subject=subject,
        html_body=html_body,
        text_body=text_body,
        fail_silently=True,
    )
