from datetime import datetime, timedelta, timezone
import hashlib
import logging
import uuid

from flask import Blueprint, jsonify, request

from extensions import db
from models.enquiry import ContactEnquiry
from routes.admin import admin_required
from services.email_service import send_contact_enquiry_emails
from utils.rate_limiter import get_client_ip, rate_limit
from utils.validators import is_valid_email, normalize_email, sanitize_text

logger = logging.getLogger(__name__)

contact_bp = Blueprint("contact", __name__)


def _compute_enquiry_hash(email: str, subject: str, message: str) -> str:
    payload = f"{email.lower()}|{subject.lower()}|{' '.join(message.lower().split())}"
    return hashlib.sha256(payload.encode("utf-8")).hexdigest()


def _generate_reference_code() -> str:
    stamp = datetime.now(timezone.utc).strftime("%Y%m%d")
    suffix = uuid.uuid4().hex[:6].upper()
    return f"ENQ-{stamp}-{suffix}"


@contact_bp.route("/contact", methods=["POST"])
@contact_bp.route("/contact/submit", methods=["POST"])
@contact_bp.route("/enquiry", methods=["POST"])
@rate_limit(
    scope="contact",
    limit_config_key="CONTACT_RATE_LIMIT_MAX",
    window_config_key="CONTACT_RATE_LIMIT_WINDOW",
    default_limit=5,
    default_window=600,
    message="Too many enquiries submitted. Please wait a few minutes before trying again.",
)
def submit_contact_enquiry():
    data = request.get_json(silent=True) or {}

    # Honeypot trap for automated spam bots (hidden field should stay empty)
    honeypot = str(data.get("website", "") or "").strip()
    if honeypot:
        logger.warning("Blocked spam enquiry via honeypot field from ip=%s", get_client_ip())
        return jsonify({
            "success": True,
            "message": "Thank you for contacting Smarttopia! Your enquiry has been received.",
        }), 200

    name = sanitize_text(data.get("name", "") or data.get("full_name", ""), max_length=100, allow_newlines=False)
    email = normalize_email(data.get("email", ""))
    phone = sanitize_text(data.get("phone", ""), max_length=30, allow_newlines=False)
    subject = sanitize_text(
        data.get("subject", "") or "General Enquiry",
        max_length=150,
        allow_newlines=False,
    ) or "General Enquiry"
    message = sanitize_text(data.get("message", ""), max_length=3000, allow_newlines=True)

    if not name or len(name) < 2:
        return jsonify({
            "success": False,
            "message": "Please enter your name (at least 2 characters).",
        }), 400

    if not is_valid_email(email):
        return jsonify({
            "success": False,
            "message": "Please enter a valid email address.",
        }), 400

    if not message or len(message) < 10:
        return jsonify({
            "success": False,
            "message": "Please enter a message of at least 10 characters.",
        }), 400

    content_hash = _compute_enquiry_hash(email, subject, message)
    dedup_cutoff = datetime.now(timezone.utc) - timedelta(minutes=5)

    recent_duplicate = (
        ContactEnquiry.query.filter(
            ContactEnquiry.content_hash == content_hash,
            ContactEnquiry.created_at >= dedup_cutoff,
        )
        .first()
    )
    if recent_duplicate:
        return jsonify({
            "success": False,
            "message": "You have already submitted this enquiry recently. Our team has received it.",
            "reference_code": recent_duplicate.reference_code,
        }), 409

    reference_code = _generate_reference_code()
    client_ip = get_client_ip()
    submitted_at_str = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")

    enquiry = ContactEnquiry(
        reference_code=reference_code,
        name=name,
        email=email,
        phone=phone or None,
        subject=subject,
        message=message,
        content_hash=content_hash,
        ip_address=client_ip,
    )

    try:
        db.session.add(enquiry)
        db.session.commit()
    except Exception:
        db.session.rollback()
        logger.exception("Failed to persist contact enquiry")
        return jsonify({
            "success": False,
            "message": "Unable to submit your enquiry right now. Please try again later.",
        }), 500

    email_status = send_contact_enquiry_emails(
        reference_code=reference_code,
        sender_name=name,
        sender_email=email,
        enquiry_subject=subject,
        message=message,
        submitted_at=submitted_at_str,
        client_ip=client_ip,
    )

    try:
        enquiry.admin_email_sent = bool(email_status.get("admin_sent"))
        enquiry.user_ack_sent = bool(email_status.get("user_ack_sent"))
        db.session.commit()
    except Exception:
        db.session.rollback()
        logger.warning("Enquiry saved (%s) but failed updating email delivery flags", reference_code)

    return jsonify({
        "success": True,
        "message": "Thank you for reaching out! Your message has been received.",
        "reference_code": reference_code,
        "acknowledgement_sent": bool(email_status.get("user_ack_sent")),
        "admin_notified": bool(email_status.get("admin_sent")),
    }), 201


@contact_bp.route("/admin/enquiries", methods=["GET"])
@admin_required
def list_contact_enquiries():
    enquiries = (
        ContactEnquiry.query.order_by(ContactEnquiry.created_at.desc())
        .limit(200)
        .all()
    )
    return jsonify({
        "success": True,
        "total": len(enquiries),
        "enquiries": [
            {
                "id": item.id,
                "reference_code": item.reference_code,
                "name": item.name,
                "email": item.email,
                "phone": item.phone,
                "subject": item.subject,
                "message": item.message,
                "status": item.status,
                "is_read": item.is_read,
                "admin_email_sent": item.admin_email_sent,
                "user_ack_sent": item.user_ack_sent,
                "created_at": item.created_at.isoformat() if item.created_at else None,
            }
            for item in enquiries
        ],
    }), 200


def _require_super_admin():
    from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request
    from models.user import User

    verify_jwt_in_request()
    uid = get_jwt_identity()
    user = User.query.get(int(uid)) if uid else None
    if not user or not user.is_active or user.role != "super_admin":
        return None
    return user


def _enquiry_dict(item):
    return {
        "id": item.id,
        "reference_code": item.reference_code,
        "full_name": item.name,
        "name": item.name,
        "email": item.email,
        "phone": item.phone,
        "subject": item.subject,
        "message": item.message,
        "status": item.status,
        "is_read": item.is_read,
        "created_at": item.created_at.isoformat() if item.created_at else None,
    }


@contact_bp.route("/contact/enquiries", methods=["GET"])
def get_super_admin_enquiries():
    if not _require_super_admin():
        return jsonify({"message": "Super Admin access required"}), 403

    status = (request.args.get("status") or "").strip()
    search = (request.args.get("search") or "").strip()

    query = ContactEnquiry.query
    if status in ("new", "in_progress", "resolved"):
        query = query.filter_by(status=status)
    if search:
        like = f"%{search}%"
        query = query.filter(
            db.or_(
                ContactEnquiry.name.ilike(like),
                ContactEnquiry.email.ilike(like),
                ContactEnquiry.subject.ilike(like),
            )
        )

    items = query.order_by(ContactEnquiry.created_at.desc()).limit(200).all()
    return jsonify({"enquiries": [_enquiry_dict(x) for x in items]}), 200


@contact_bp.route("/contact/enquiries/<int:enquiry_id>", methods=["GET"])
def get_super_admin_enquiry_detail(enquiry_id):
    if not _require_super_admin():
        return jsonify({"message": "Super Admin access required"}), 403

    item = ContactEnquiry.query.get(enquiry_id)
    if not item:
        return jsonify({"message": "Enquiry not found"}), 404

    if not item.is_read:
        item.is_read = True
        db.session.commit()

    return jsonify({"enquiry": _enquiry_dict(item)}), 200


@contact_bp.route("/contact/enquiries/<int:enquiry_id>/status", methods=["PATCH"])
def update_super_admin_enquiry_status(enquiry_id):
    if not _require_super_admin():
        return jsonify({"message": "Super Admin access required"}), 403

    item = ContactEnquiry.query.get(enquiry_id)
    if not item:
        return jsonify({"message": "Enquiry not found"}), 404

    data = request.get_json(silent=True) or {}
    new_status = (data.get("status") or "").strip()
    if new_status in ("new", "in_progress", "resolved"):
        item.status = new_status
    if "is_read" in data:
        item.is_read = bool(data["is_read"])

    db.session.commit()
    return jsonify({"message": "Enquiry updated", "enquiry": _enquiry_dict(item)}), 200


@contact_bp.route("/notifications", methods=["GET"])
def get_super_admin_notifications():
    if not _require_super_admin():
        return jsonify({"message": "Super Admin access required"}), 403

    items = ContactEnquiry.query.order_by(ContactEnquiry.created_at.desc()).limit(20).all()
    return jsonify({"notifications": [_enquiry_dict(x) for x in items]}), 200


@contact_bp.route("/notifications/unread-count", methods=["GET"])
def get_super_admin_unread_count():
    if not _require_super_admin():
        return jsonify({"message": "Super Admin access required"}), 403

    count = ContactEnquiry.query.filter_by(is_read=False).count()
    return jsonify({"unread_count": count}), 200


@contact_bp.route("/notifications/<int:enquiry_id>/read", methods=["PATCH"])
def mark_notification_read(enquiry_id):
    if not _require_super_admin():
        return jsonify({"message": "Super Admin access required"}), 403

    item = ContactEnquiry.query.get(enquiry_id)
    if not item:
        return jsonify({"message": "Notification not found"}), 404

    item.is_read = True
    db.session.commit()
    return jsonify({"message": "Notification marked as read"}), 200


@contact_bp.route("/notifications/read-all", methods=["PATCH"])
def mark_all_notifications_read():
    if not _require_super_admin():
        return jsonify({"message": "Super Admin access required"}), 403

    ContactEnquiry.query.filter_by(is_read=False).update({"is_read": True})
    db.session.commit()
    return jsonify({"message": "All notifications marked as read"}), 200
