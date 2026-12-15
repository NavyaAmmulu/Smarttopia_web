import secrets
from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required

from extensions import db
from models.collaboration import CollaborationRequest
from models.user import User
from services.email_service import send_email
from services.notification_service import create_in_app_notification, get_active_super_admin_recipients
from utils.validators import is_valid_email, normalize_email, sanitize_text

collaboration_bp = Blueprint("collaboration", __name__)


def _collab_dict(c: CollaborationRequest) -> dict:
    return {
        "id": c.id,
        "reference_code": c.reference_code,
        "full_name": c.full_name,
        "email": c.email,
        "phone": c.phone,
        "organization": c.organization,
        "designation": c.designation,
        "interested_service": c.interested_service,
        "collaboration_type": c.collaboration_type,
        "proposal": c.proposal,
        "website_url": c.website_url,
        "status": c.status,
        "admin_notes": c.admin_notes,
        "created_at": c.created_at.isoformat() if c.created_at else None,
        "updated_at": c.updated_at.isoformat() if c.updated_at else None,
    }


@collaboration_bp.route("/collaborations/submit", methods=["POST"])
def submit_collaboration():
    data = request.get_json(silent=True) or {}
    full_name = sanitize_text(data.get("full_name", ""), max_length=120, allow_newlines=False)
    email = normalize_email(data.get("email", ""))
    phone = sanitize_text(data.get("phone", ""), max_length=30, allow_newlines=False)
    organization = sanitize_text(data.get("organization", ""), max_length=180, allow_newlines=False)
    designation = sanitize_text(data.get("designation", ""), max_length=120, allow_newlines=False)
    interested_service = sanitize_text(data.get("interested_service", ""), max_length=100, allow_newlines=False)
    collaboration_type = sanitize_text(data.get("collaboration_type", ""), max_length=100, allow_newlines=False)
    proposal = sanitize_text(data.get("proposal", ""), max_length=4000, allow_newlines=True)
    website_url = sanitize_text(data.get("website_url", ""), max_length=300, allow_newlines=False) or None
    agreed_terms = bool(data.get("agreed_terms"))

    if not all([full_name, email, phone, organization, designation, interested_service, collaboration_type, proposal]):
        return jsonify({"message": "All required fields must be filled"}), 400
    if not is_valid_email(email):
        return jsonify({"message": "Valid email address is required"}), 400
    if not agreed_terms:
        return jsonify({"message": "You must agree to the Terms and Privacy Policy"}), 400

    ref_code = f"COL-{secrets.token_hex(4).upper()}"
    req = CollaborationRequest(
        reference_code=ref_code,
        full_name=full_name,
        email=email,
        phone=phone,
        organization=organization,
        designation=designation,
        interested_service=interested_service,
        collaboration_type=collaboration_type,
        proposal=proposal,
        website_url=website_url,
        agreed_terms=True,
        status="pending",
    )
    db.session.add(req)
    db.session.commit()

    # Confirmation email to applicant (non-blocking)
    try:
        send_email(
            to_email=email,
            subject=f"Collaboration Request Received ({ref_code}) – Smarttopia",
            html_body=f"<p>Hello {full_name},</p><p>Thank you for your collaboration request with <strong>Smarttopia EduTech</strong> (Reference: <strong>{ref_code}</strong>). Our team will review your proposal and get back to you.</p>",
            text_body=f"Hello {full_name},\nThank you for your collaboration request ({ref_code}).",
            fail_silently=True,
        )
    except Exception:
        pass

    # Notify Super Admins
    try:
        for sa in get_active_super_admin_recipients():
            create_in_app_notification(
                recipient_user_id=sa.id,
                actor_user_id=None,
                event_type="collaboration_request",
                title="New Collaboration Request",
                message=f"{full_name} ({organization}) submitted a collaboration request for {interested_service}.",
                related_entity_type="collaboration",
                related_entity_id=req.id,
                action_url="/admin-collaborations",
                idempotency_key=f"collab_{req.id}_sa_{sa.id}",
            )
    except Exception:
        pass

    return jsonify({"message": "Collaboration request submitted successfully", "reference_code": ref_code}), 201


@collaboration_bp.route("/admin/collaborations", methods=["GET"])
@jwt_required()
def admin_list_collaborations():
    uid = get_jwt_identity()
    user = User.query.get(int(uid)) if uid else None
    if not user or not user.is_active or user.role not in ("admin", "super_admin"):
        return jsonify({"message": "Admin access required"}), 403

    status = (request.args.get("status") or "").strip()
    service = (request.args.get("interested_service") or "").strip()
    query = CollaborationRequest.query
    if status:
        query = query.filter_by(status=status)
    if service:
        query = query.filter_by(interested_service=service)

    items = query.order_by(CollaborationRequest.created_at.desc()).limit(200).all()
    return jsonify({"collaborations": [_collab_dict(c) for c in items]}), 200


@collaboration_bp.route("/admin/collaborations/<int:collab_id>", methods=["PATCH"])
@jwt_required()
def admin_update_collaboration(collab_id):
    uid = get_jwt_identity()
    user = User.query.get(int(uid)) if uid else None
    if not user or not user.is_active or user.role not in ("admin", "super_admin"):
        return jsonify({"message": "Admin access required"}), 403

    item = CollaborationRequest.query.get(collab_id)
    if not item:
        return jsonify({"message": "Collaboration request not found"}), 404

    data = request.get_json(silent=True) or {}
    if data.get("status") in ("pending", "in_review", "approved", "rejected"):
        item.status = data["status"]
    if "admin_notes" in data:
        item.admin_notes = sanitize_text(data["admin_notes"] or "", max_length=2000, allow_newlines=True) or None

    db.session.commit()
    return jsonify({"message": "Collaboration request updated", "collaboration": _collab_dict(item)}), 200
