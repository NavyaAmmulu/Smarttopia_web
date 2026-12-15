from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required

from extensions import db
from models.notification import Notification
from models.user import User
from services.notification_service import retry_failed_notification_emails

notifications_bp = Blueprint("notifications", __name__)


def _current_user():
    uid = get_jwt_identity()
    if not uid:
        return None
    u = User.query.get(int(uid))
    if not u or not u.is_active:
        return None
    return u


@notifications_bp.route("/user-notifications", methods=["GET"])
@jwt_required()
def list_my_notifications():
    user = _current_user()
    if not user:
        return jsonify({"message": "Unauthorized"}), 401

    page = max(1, int(request.args.get("page", 1)))
    per_page = min(50, max(1, int(request.args.get("per_page", 20))))
    unread_only = (request.args.get("unread_only") or "").lower() == "true"

    query = Notification.query.filter_by(recipient_user_id=user.id)
    if unread_only:
        query = query.filter_by(is_read=False)

    pag = query.order_by(Notification.created_at.desc()).paginate(page=page, per_page=per_page, error_out=False)
    return jsonify({
        "notifications": [
            {
                "id": n.id,
                "event_type": n.event_type,
                "title": n.title,
                "message": n.message,
                "related_entity_type": n.related_entity_type,
                "related_entity_id": n.related_entity_id,
                "action_url": n.action_url,
                "is_read": n.is_read,
                "email_status": n.email_status,
                "created_at": n.created_at.isoformat(),
            }
            for n in pag.items
        ],
        "total": pag.total,
        "has_next": pag.has_next,
    }), 200


@notifications_bp.route("/user-notifications/unread-count", methods=["GET"])
@jwt_required()
def unread_count():
    user = _current_user()
    if not user:
        return jsonify({"message": "Unauthorized"}), 401
    count = Notification.query.filter_by(recipient_user_id=user.id, is_read=False).count()
    return jsonify({"unread_count": count}), 200


@notifications_bp.route("/user-notifications/<int:notif_id>/read", methods=["POST"])
@jwt_required()
def mark_read(notif_id):
    user = _current_user()
    if not user:
        return jsonify({"message": "Unauthorized"}), 401
    n = Notification.query.filter_by(id=notif_id, recipient_user_id=user.id).first()
    if not n:
        return jsonify({"message": "Notification not found"}), 404
    n.is_read = True
    db.session.commit()
    return jsonify({"message": "Marked as read"}), 200


@notifications_bp.route("/user-notifications/read-all", methods=["POST"])
@jwt_required()
def mark_all_read():
    user = _current_user()
    if not user:
        return jsonify({"message": "Unauthorized"}), 401
    Notification.query.filter_by(recipient_user_id=user.id, is_read=False).update({"is_read": True})
    db.session.commit()
    return jsonify({"message": "All notifications marked as read"}), 200


@notifications_bp.route("/user-notifications/<int:notif_id>", methods=["DELETE"])
@jwt_required()
def delete_notification(notif_id):
    user = _current_user()
    if not user:
        return jsonify({"message": "Unauthorized"}), 401
    n = Notification.query.filter_by(id=notif_id, recipient_user_id=user.id).first()
    if not n:
        return jsonify({"message": "Notification not found"}), 404
    db.session.delete(n)
    db.session.commit()
    return jsonify({"message": "Notification deleted"}), 200


@notifications_bp.route("/user-notifications/email-status", methods=["GET"])
@jwt_required()
def email_status():
    user = _current_user()
    if not user or user.role not in ("admin", "super_admin"):
        return jsonify({"message": "Admin access required"}), 403
    failed = Notification.query.filter_by(email_status="failed").order_by(Notification.created_at.desc()).limit(50).all()
    return jsonify({
        "failed_notifications": [
            {"id": n.id, "recipient_user_id": n.recipient_user_id, "event_type": n.event_type, "email_error": n.email_error}
            for n in failed
        ]
    }), 200


@notifications_bp.route("/user-notifications/retry-failed", methods=["POST"])
@jwt_required()
def retry_failed():
    user = _current_user()
    if not user or user.role not in ("admin", "super_admin"):
        return jsonify({"message": "Admin access required"}), 403
    retried = retry_failed_notification_emails()
    return jsonify({"message": "Retry completed", "retried_sent": retried}), 200
