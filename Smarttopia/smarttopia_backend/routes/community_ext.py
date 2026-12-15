from datetime import datetime, timedelta
from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required

from extensions import db
from models.community import (
    CommunityAnnouncement,
    CommunityComment,
    CommunityEvent,
    CommunityNotification,
    CommunityPointLog,
    CommunityPost,
    CommunityResource,
    CommunitySuspension,
    ContentReport,
    EventRegistration,
    ModerationAction,
    ResourceSave,
    StudentBadgeAward,
    StudyGroup,
    StudyGroupJoinRequest,
    StudyGroupMember,
)
from models.user import User
from utils.validators import sanitize_text

community_ext_bp = Blueprint("community_ext", __name__)


def _current_user():
    uid = get_jwt_identity()
    if not uid:
        return None
    u = User.query.get(int(uid))
    if not u or not u.is_active:
        return None
    return u


def _is_suspended(user_id: int) -> bool:
    return (
        CommunitySuspension.query.filter_by(user_id=user_id)
        .filter(CommunitySuspension.suspended_until > datetime.utcnow())
        .first()
        is not None
    )


def _award_points_and_badge(user_id: int, activity_key: str, points: int, badge_code: str | None = None):
    if not CommunityPointLog.query.filter_by(user_id=user_id, activity_key=activity_key).first():
        db.session.add(CommunityPointLog(user_id=user_id, activity_key=activity_key, points=points))
    if badge_code and not StudentBadgeAward.query.filter_by(user_id=user_id, badge_code=badge_code).first():
        db.session.add(StudentBadgeAward(user_id=user_id, badge_code=badge_code))


def _notify(user_id: int, event_type: str, message: str, target_type: str | None = None, target_id: int | None = None):
    db.session.add(
        CommunityNotification(
            user_id=user_id,
            event_type=event_type,
            message=message[:300],
            target_type=target_type,
            target_id=target_id,
        )
    )


# ==================== STUDY GROUPS ====================

@community_ext_bp.route("/community/groups", methods=["GET"])
@jwt_required()
def list_groups():
    user = _current_user()
    if not user or user.role != "student":
        return jsonify({"message": "Student access required"}), 403

    search = (request.args.get("search") or "").strip()
    category = (request.args.get("category") or "").strip()
    mine = (request.args.get("mine") or "").strip().lower() == "true"

    query = StudyGroup.query.filter_by(is_active=True)
    if search:
        query = query.filter(StudyGroup.name.ilike(f"%{search}%"))
    if category:
        query = query.filter(StudyGroup.category == category)
    if mine:
        member_gids = [m.group_id for m in StudyGroupMember.query.filter_by(user_id=user.id).all()]
        query = query.filter(StudyGroup.id.in_(member_gids)) if member_gids else query.filter(StudyGroup.id == -1)

    groups = query.order_by(StudyGroup.created_at.desc()).limit(50).all()
    result = []
    for g in groups:
        mem = StudyGroupMember.query.filter_by(group_id=g.id, user_id=user.id).first()
        count = StudyGroupMember.query.filter_by(group_id=g.id).count()
        result.append({
            "id": g.id,
            "name": g.name,
            "description": g.description,
            "category": g.category,
            "image_url": g.image_url,
            "course_id": g.course_id,
            "group_type": g.group_type,
            "max_members": g.max_members,
            "owner_id": g.owner_id,
            "member_count": count,
            "is_member": mem is not None,
            "my_role": mem.role if mem else None,
            "created_at": g.created_at.isoformat(),
        })
    return jsonify({"groups": result}), 200


@community_ext_bp.route("/community/groups", methods=["POST"])
@jwt_required()
def create_group():
    user = _current_user()
    if not user or user.role != "student":
        return jsonify({"message": "Student access required"}), 403
    if _is_suspended(user.id):
        return jsonify({"message": "Your community participation is temporarily suspended"}), 403

    data = request.get_json(silent=True) or {}
    name = sanitize_text(data.get("name", ""), max_length=150, allow_newlines=False)
    description = sanitize_text(data.get("description", ""), max_length=2000, allow_newlines=True)
    category = sanitize_text(data.get("category", "General"), max_length=100, allow_newlines=False)
    group_type = (data.get("group_type") or "public").strip().lower()
    if group_type not in ("public", "private"):
        group_type = "public"

    if not name or not description:
        return jsonify({"message": "Group name and description are required"}), 400

    group = StudyGroup(
        name=name,
        description=description,
        category=category,
        image_url=(data.get("image_url") or "").strip() or None,
        course_id=int(data["course_id"]) if data.get("course_id") else None,
        group_type=group_type,
        max_members=int(data["max_members"]) if data.get("max_members") else None,
        owner_id=user.id,
    )
    db.session.add(group)
    db.session.flush()
    db.session.add(StudyGroupMember(group_id=group.id, user_id=user.id, role="owner"))
    _award_points_and_badge(user.id, f"group_create_{group.id}", 15, "group_contributor")
    db.session.commit()

    return jsonify({"message": "Study group created", "group": {"id": group.id, "name": group.name, "group_type": group.group_type}}), 201


@community_ext_bp.route("/community/groups/<int:group_id>", methods=["GET"])
@jwt_required()
def get_group(group_id):
    user = _current_user()
    if not user or user.role != "student":
        return jsonify({"message": "Student access required"}), 403

    group = StudyGroup.query.filter_by(id=group_id, is_active=True).first()
    if not group:
        return jsonify({"message": "Group not found"}), 404

    mem = StudyGroupMember.query.filter_by(group_id=group.id, user_id=user.id).first()
    if group.group_type == "private" and not mem:
        return jsonify({"message": "Private group: membership required"}), 403

    return jsonify({
        "group": {
            "id": group.id,
            "name": group.name,
            "description": group.description,
            "category": group.category,
            "group_type": group.group_type,
            "owner_id": group.owner_id,
            "is_member": mem is not None,
            "member_count": StudyGroupMember.query.filter_by(group_id=group.id).count(),
        }
    }), 200


@community_ext_bp.route("/community/groups/<int:group_id>/join", methods=["POST"])
@jwt_required()
def join_group(group_id):
    user = _current_user()
    if not user or user.role != "student":
        return jsonify({"message": "Student access required"}), 403

    group = StudyGroup.query.filter_by(id=group_id, is_active=True).first()
    if not group:
        return jsonify({"message": "Group not found"}), 404

    if StudyGroupMember.query.filter_by(group_id=group.id, user_id=user.id).first():
        return jsonify({"message": "Already a member"}), 400

    if group.max_members and StudyGroupMember.query.filter_by(group_id=group.id).count() >= group.max_members:
        return jsonify({"message": "Group is full"}), 400

    if group.group_type == "private":
        existing_req = StudyGroupJoinRequest.query.filter_by(group_id=group.id, user_id=user.id, status="pending").first()
        if existing_req:
            return jsonify({"message": "Join request already pending"}), 400
        req = StudyGroupJoinRequest(group_id=group.id, user_id=user.id, status="pending")
        db.session.add(req)
        db.session.commit()
        return jsonify({"message": "Join request submitted", "request_id": req.id}), 201

    db.session.add(StudyGroupMember(group_id=group.id, user_id=user.id, role="member"))
    db.session.commit()
    return jsonify({"message": "Joined study group"}), 200


@community_ext_bp.route("/community/groups/<int:group_id>/leave", methods=["POST"])
@jwt_required()
def leave_group(group_id):
    user = _current_user()
    if not user or user.role != "student":
        return jsonify({"message": "Student access required"}), 403

    mem = StudyGroupMember.query.filter_by(group_id=group_id, user_id=user.id).first()
    if not mem:
        return jsonify({"message": "Not a member"}), 404
    if mem.role == "owner":
        return jsonify({"message": "Owner cannot leave without transferring ownership"}), 400

    db.session.delete(mem)
    db.session.commit()
    return jsonify({"message": "Left study group"}), 200


@community_ext_bp.route("/community/groups/<int:group_id>/requests", methods=["GET"])
@jwt_required()
def list_group_requests(group_id):
    user = _current_user()
    if not user or user.role != "student":
        return jsonify({"message": "Student access required"}), 403

    mem = StudyGroupMember.query.filter_by(group_id=group_id, user_id=user.id).first()
    if not mem or mem.role not in ("owner", "admin"):
        return jsonify({"message": "Group owner or admin access required"}), 403

    reqs = StudyGroupJoinRequest.query.filter_by(group_id=group_id, status="pending").all()
    return jsonify({
        "requests": [
            {"id": r.id, "user_id": r.user_id, "status": r.status, "created_at": r.created_at.isoformat()}
            for r in reqs
        ]
    }), 200


@community_ext_bp.route("/community/groups/<int:group_id>/requests/<int:req_id>/approve", methods=["POST"])
@jwt_required()
def approve_group_request(group_id, req_id):
    user = _current_user()
    if not user or user.role != "student":
        return jsonify({"message": "Student access required"}), 403

    mem = StudyGroupMember.query.filter_by(group_id=group_id, user_id=user.id).first()
    if not mem or mem.role not in ("owner", "admin"):
        return jsonify({"message": "Group owner or admin access required"}), 403

    req = StudyGroupJoinRequest.query.filter_by(id=req_id, group_id=group_id, status="pending").first()
    if not req:
        return jsonify({"message": "Join request not found"}), 404

    req.status = "approved"
    if not StudyGroupMember.query.filter_by(group_id=group_id, user_id=req.user_id).first():
        db.session.add(StudyGroupMember(group_id=group_id, user_id=req.user_id, role="member"))
    _notify(req.user_id, "group_approved", "Your study group join request was approved!", "group", group_id)
    db.session.commit()
    return jsonify({"message": "Join request approved"}), 200


@community_ext_bp.route("/community/groups/<int:group_id>/requests/<int:req_id>/reject", methods=["POST"])
@jwt_required()
def reject_group_request(group_id, req_id):
    user = _current_user()
    if not user or user.role != "student":
        return jsonify({"message": "Student access required"}), 403

    mem = StudyGroupMember.query.filter_by(group_id=group_id, user_id=user.id).first()
    if not mem or mem.role not in ("owner", "admin"):
        return jsonify({"message": "Group owner or admin access required"}), 403

    req = StudyGroupJoinRequest.query.filter_by(id=req_id, group_id=group_id, status="pending").first()
    if not req:
        return jsonify({"message": "Join request not found"}), 404

    req.status = "rejected"
    _notify(req.user_id, "group_rejected", "Your study group join request was declined.", "group", group_id)
    db.session.commit()
    return jsonify({"message": "Join request rejected"}), 200


@community_ext_bp.route("/community/groups/<int:group_id>/members", methods=["GET"])
@jwt_required()
def list_group_members(group_id):
    user = _current_user()
    if not user or user.role != "student":
        return jsonify({"message": "Student access required"}), 403
    group = StudyGroup.query.filter_by(id=group_id, is_active=True).first()
    if not group:
        return jsonify({"message": "Group not found"}), 404
    if group.group_type == "private" and not StudyGroupMember.query.filter_by(group_id=group_id, user_id=user.id).first():
        return jsonify({"message": "Private group membership required"}), 403
    members = StudyGroupMember.query.filter_by(group_id=group_id).all()
    out = []
    for m in members:
        u = User.query.get(m.user_id)
        out.append({"user_id": m.user_id, "name": u.name if u else "Student", "role": m.role, "joined_at": m.joined_at.isoformat()})
    return jsonify({"members": out}), 200


@community_ext_bp.route("/community/groups/<int:group_id>/members/<int:target_uid>/moderator", methods=["POST"])
@jwt_required()
def toggle_group_moderator(group_id, target_uid):
    user = _current_user()
    if not user or user.role != "student":
        return jsonify({"message": "Student access required"}), 403
    owner = StudyGroupMember.query.filter_by(group_id=group_id, user_id=user.id, role="owner").first()
    if not owner:
        return jsonify({"message": "Only group owner can manage moderators"}), 403
    target = StudyGroupMember.query.filter_by(group_id=group_id, user_id=target_uid).first()
    if not target or target.role == "owner":
        return jsonify({"message": "Member not found or cannot modify owner"}), 404
    target.role = "member" if target.role == "moderator" else "moderator"
    db.session.commit()
    return jsonify({"message": "Role updated", "role": target.role}), 200


@community_ext_bp.route("/community/groups/<int:group_id>/members/<int:target_uid>", methods=["DELETE"])
@jwt_required()
def remove_group_member(group_id, target_uid):
    user = _current_user()
    if not user or user.role != "student":
        return jsonify({"message": "Student access required"}), 403
    actor = StudyGroupMember.query.filter_by(group_id=group_id, user_id=user.id).first()
    if not actor or actor.role not in ("owner", "moderator"):
        return jsonify({"message": "Owner or moderator access required"}), 403
    target = StudyGroupMember.query.filter_by(group_id=group_id, user_id=target_uid).first()
    if not target or target.role == "owner":
        return jsonify({"message": "Cannot remove owner or member not found"}), 400
    db.session.delete(target)
    db.session.commit()
    return jsonify({"message": "Member removed"}), 200


@community_ext_bp.route("/community/groups/<int:group_id>/posts", methods=["GET", "POST"])
@jwt_required()
def group_posts(group_id):
    user = _current_user()
    if not user or user.role != "student":
        return jsonify({"message": "Student access required"}), 403
    group = StudyGroup.query.filter_by(id=group_id, is_active=True).first()
    if not group:
        return jsonify({"message": "Group not found"}), 404
    mem = StudyGroupMember.query.filter_by(group_id=group_id, user_id=user.id).first()
    if group.group_type == "private" and not mem:
        return jsonify({"message": "Private group membership required"}), 403

    if request.method == "GET":
        posts = CommunityPost.query.filter_by(group_id=group_id, is_deleted=False).order_by(CommunityPost.is_pinned.desc(), CommunityPost.created_at.desc()).all()
        return jsonify({"posts": [{"id": p.id, "title": p.title, "content": p.content, "post_type": p.post_type, "is_pinned": p.is_pinned, "user_id": p.user_id, "created_at": p.created_at.isoformat()} for p in posts]}), 200

    if not mem:
        return jsonify({"message": "Join group to post"}), 403
    data = request.get_json(silent=True) or {}
    title = sanitize_text(data.get("title", ""), max_length=200, allow_newlines=False)
    content = sanitize_text(data.get("content", ""), max_length=5000, allow_newlines=True)
    if not title or not content:
        return jsonify({"message": "Title and content required"}), 400
    p = CommunityPost(user_id=user.id, group_id=group_id, title=title, content=content, post_type=data.get("post_type") or "discussion")
    db.session.add(p)
    db.session.commit()
    return jsonify({"message": "Group post created", "post": {"id": p.id, "title": p.title}}), 201


@community_ext_bp.route("/community/posts/<int:post_id>/pin", methods=["POST"])
@jwt_required()
def toggle_pin_group_post(post_id):
    user = _current_user()
    if not user or user.role != "student":
        return jsonify({"message": "Student access required"}), 403
    post = CommunityPost.query.filter_by(id=post_id, is_deleted=False).first()
    if not post or not post.group_id:
        return jsonify({"message": "Group post not found"}), 404
    mem = StudyGroupMember.query.filter_by(group_id=post.group_id, user_id=user.id).first()
    if not mem or mem.role not in ("owner", "moderator"):
        return jsonify({"message": "Only group owner or moderator can pin posts"}), 403
    post.is_pinned = not post.is_pinned
    db.session.commit()
    return jsonify({"is_pinned": post.is_pinned}), 200


# ==================== EVENTS ====================

@community_ext_bp.route("/community/events", methods=["GET"])
@jwt_required()
def list_events():
    user = _current_user()
    if not user:
        return jsonify({"message": "Unauthorized"}), 401

    query = CommunityEvent.query
    if user.role == "student":
        query = query.filter(CommunityEvent.status.in_(["published", "completed"]))

    events = query.order_by(CommunityEvent.created_at.desc()).limit(50).all()
    out = []
    for ev in events:
        reg = EventRegistration.query.filter_by(event_id=ev.id, user_id=user.id, status="registered").first()
        reg_count = EventRegistration.query.filter_by(event_id=ev.id, status="registered").count()
        out.append({
            "id": ev.id,
            "title": ev.title,
            "description": ev.description,
            "category": ev.category,
            "event_date": ev.event_date,
            "start_time": ev.start_time,
            "end_time": ev.end_time,
            "timezone": ev.timezone,
            "mode": ev.mode,
            "location": ev.location,
            "meeting_link": ev.meeting_link if (reg or user.role in ("admin", "super_admin")) else None,
            "max_participants": ev.max_participants,
            "registered_count": reg_count,
            "is_registered": reg is not None,
            "organizer_name": ev.organizer_name,
            "status": ev.status,
        })
    return jsonify({"events": out}), 200


@community_ext_bp.route("/community/events", methods=["POST"])
@jwt_required()
def create_event():
    user = _current_user()
    if not user or user.role not in ("admin", "super_admin"):
        return jsonify({"message": "Admin access required"}), 403

    data = request.get_json(silent=True) or {}
    title = sanitize_text(data.get("title", ""), max_length=200, allow_newlines=False)
    description = sanitize_text(data.get("description", ""), max_length=3000, allow_newlines=True)
    if not title or not description:
        return jsonify({"message": "Title and description are required"}), 400

    deadline = None
    if data.get("registration_deadline"):
        try:
            deadline = datetime.fromisoformat(str(data["registration_deadline"]).replace("Z", "+00:00")).replace(tzinfo=None)
        except ValueError:
            pass

    ev = CommunityEvent(
        title=title,
        description=description,
        category=data.get("category") or "Workshop",
        banner_url=data.get("banner_url"),
        event_date=data.get("event_date") or datetime.utcnow().strftime("%Y-%m-%d"),
        start_time=data.get("start_time") or "10:00",
        end_time=data.get("end_time") or "11:00",
        timezone=data.get("timezone") or "Asia/Kolkata",
        mode=data.get("mode") or "online",
        location=data.get("location"),
        meeting_link=data.get("meeting_link"),
        registration_deadline=deadline,
        max_participants=int(data["max_participants"]) if data.get("max_participants") else None,
        organizer_name=data.get("organizer_name") or user.name,
        status=data.get("status") or "published",
        created_by=user.id,
    )
    db.session.add(ev)
    db.session.commit()
    return jsonify({"message": "Event created", "event": {"id": ev.id, "title": ev.title}}), 201


@community_ext_bp.route("/community/events/<int:event_id>/register", methods=["POST"])
@jwt_required()
def register_event(event_id):
    user = _current_user()
    if not user or user.role != "student":
        return jsonify({"message": "Student access required"}), 403

    ev = CommunityEvent.query.get(event_id)
    if not ev or ev.status != "published":
        return jsonify({"message": "Event not available for registration"}), 404

    if ev.registration_deadline and datetime.utcnow() > ev.registration_deadline:
        return jsonify({"message": "Registration deadline has passed"}), 400

    if EventRegistration.query.filter_by(event_id=ev.id, user_id=user.id, status="registered").first():
        return jsonify({"message": "Already registered for this event"}), 400

    if ev.max_participants and EventRegistration.query.filter_by(event_id=ev.id, status="registered").count() >= ev.max_participants:
        return jsonify({"message": "Event has reached maximum capacity"}), 400

    db.session.add(EventRegistration(event_id=ev.id, user_id=user.id, status="registered"))
    _notify(user.id, "event_registered", f"You are registered for {ev.title}.", "event", ev.id)
    db.session.commit()
    return jsonify({"message": "Registered for event"}), 201


@community_ext_bp.route("/community/events/<int:event_id>/cancel-registration", methods=["POST"])
@jwt_required()
def cancel_event_registration(event_id):
    user = _current_user()
    if not user or user.role != "student":
        return jsonify({"message": "Student access required"}), 403

    reg = EventRegistration.query.filter_by(event_id=event_id, user_id=user.id, status="registered").first()
    if not reg:
        return jsonify({"message": "Registration not found"}), 404

    db.session.delete(reg)
    db.session.commit()
    return jsonify({"message": "Registration cancelled"}), 200


@community_ext_bp.route("/community/events/<int:event_id>/cancel", methods=["POST"])
@jwt_required()
def admin_cancel_event(event_id):
    user = _current_user()
    if not user or user.role not in ("admin", "super_admin"):
        return jsonify({"message": "Admin access required"}), 403
    ev = CommunityEvent.query.get(event_id)
    if not ev:
        return jsonify({"message": "Event not found"}), 404
    ev.status = "cancelled"
    regs = EventRegistration.query.filter_by(event_id=ev.id, status="registered").all()
    for r in regs:
        _notify(r.user_id, "event_cancelled", f"Event '{ev.title}' has been cancelled.", "event", ev.id)
    db.session.commit()
    return jsonify({"message": "Event cancelled"}), 200


@community_ext_bp.route("/community/events/<int:event_id>/registrations", methods=["GET"])
@jwt_required()
def admin_event_registrations(event_id):
    user = _current_user()
    if not user or user.role not in ("admin", "super_admin"):
        return jsonify({"message": "Admin access required"}), 403
    regs = EventRegistration.query.filter_by(event_id=event_id, status="registered").all()
    out = []
    for r in regs:
        u = User.query.get(r.user_id)
        out.append({"user_id": r.user_id, "name": u.name if u else "Student", "registered_at": r.created_at.isoformat()})
    return jsonify({"registrations": out}), 200


# ==================== RESOURCES ====================

@community_ext_bp.route("/community/resources", methods=["GET"])
@jwt_required()
def list_resources():
    user = _current_user()
    if not user or user.role != "student":
        return jsonify({"message": "Student access required"}), 403

    items = CommunityResource.query.filter_by(is_deleted=False).order_by(CommunityResource.created_at.desc()).limit(50).all()
    saved_ids = {s.resource_id for s in ResourceSave.query.filter_by(user_id=user.id).all()}
    return jsonify({
        "resources": [
            {
                "id": r.id,
                "title": r.title,
                "description": r.description,
                "resource_type": r.resource_type,
                "course_id": r.course_id,
                "resource_url": r.resource_url,
                "is_saved": r.id in saved_ids,
                "created_at": r.created_at.isoformat(),
            }
            for r in items
        ]
    }), 200


@community_ext_bp.route("/community/resources", methods=["POST"])
@jwt_required()
def create_resource():
    user = _current_user()
    if not user or user.role != "student":
        return jsonify({"message": "Student access required"}), 403
    if _is_suspended(user.id):
        return jsonify({"message": "Your community participation is temporarily suspended"}), 403

    data = request.get_json(silent=True) or {}
    title = sanitize_text(data.get("title", ""), max_length=200, allow_newlines=False)
    description = sanitize_text(data.get("description", ""), max_length=2000, allow_newlines=True)
    if not title or not description:
        return jsonify({"message": "Title and description are required"}), 400

    res = CommunityResource(
        title=title,
        description=description,
        resource_type=data.get("resource_type") or "Study Materials",
        course_id=int(data["course_id"]) if data.get("course_id") else None,
        resource_url=(data.get("resource_url") or "").strip() or None,
        created_by=user.id,
    )
    db.session.add(res)
    db.session.flush()
    _award_points_and_badge(user.id, f"resource_{res.id}", 10, "knowledge_sharer")
    db.session.commit()
    return jsonify({"message": "Resource shared", "resource": {"id": res.id, "title": res.title}}), 201


@community_ext_bp.route("/community/resources/<int:resource_id>/save", methods=["POST"])
@jwt_required()
def toggle_save_resource(resource_id):
    user = _current_user()
    if not user or user.role != "student":
        return jsonify({"message": "Student access required"}), 403

    existing = ResourceSave.query.filter_by(resource_id=resource_id, user_id=user.id).first()
    if existing:
        db.session.delete(existing)
        saved = False
    else:
        db.session.add(ResourceSave(resource_id=resource_id, user_id=user.id))
        saved = True
    db.session.commit()
    return jsonify({"saved": saved}), 200


@community_ext_bp.route("/community/resources/<int:resource_id>", methods=["PUT", "DELETE"])
@jwt_required()
def manage_own_resource(resource_id):
    user = _current_user()
    if not user or user.role != "student":
        return jsonify({"message": "Student access required"}), 403
    res = CommunityResource.query.filter_by(id=resource_id, is_deleted=False).first()
    if not res:
        return jsonify({"message": "Resource not found"}), 404
    if res.created_by != user.id:
        return jsonify({"message": "You can only modify your own resources"}), 403

    if request.method == "DELETE":
        res.is_deleted = True
        db.session.commit()
        return jsonify({"message": "Resource deleted"}), 200

    data = request.get_json(silent=True) or {}
    if data.get("title"):
        res.title = sanitize_text(data["title"], max_length=200, allow_newlines=False)
    if data.get("description"):
        res.description = sanitize_text(data["description"], max_length=2000, allow_newlines=True)
    if "resource_url" in data:
        res.resource_url = (data["resource_url"] or "").strip() or None
    db.session.commit()
    return jsonify({"message": "Resource updated"}), 200


# ==================== NOTIFICATIONS ====================

@community_ext_bp.route("/community/notifications", methods=["GET"])
@jwt_required()
def get_my_notifications():
    user = _current_user()
    if not user:
        return jsonify({"message": "Unauthorized"}), 401

    items = (
        CommunityNotification.query.filter_by(user_id=user.id)
        .order_by(CommunityNotification.created_at.desc())
        .limit(30)
        .all()
    )
    return jsonify({
        "notifications": [
            {
                "id": n.id,
                "event_type": n.event_type,
                "message": n.message,
                "target_type": n.target_type,
                "target_id": n.target_id,
                "is_read": n.is_read,
                "created_at": n.created_at.isoformat(),
            }
            for n in items
        ]
    }), 200


@community_ext_bp.route("/community/notifications/<int:notif_id>/read", methods=["POST"])
@jwt_required()
def mark_comm_notif_read(notif_id):
    user = _current_user()
    if not user:
        return jsonify({"message": "Unauthorized"}), 401

    n = CommunityNotification.query.filter_by(id=notif_id, user_id=user.id).first()
    if not n:
        return jsonify({"message": "Notification not found"}), 404
    n.is_read = True
    db.session.commit()
    return jsonify({"message": "Marked as read"}), 200


@community_ext_bp.route("/community/notifications/read-all", methods=["POST"])
@jwt_required()
def mark_all_comm_notifs_read():
    user = _current_user()
    if not user:
        return jsonify({"message": "Unauthorized"}), 401

    CommunityNotification.query.filter_by(user_id=user.id, is_read=False).update({"is_read": True})
    db.session.commit()
    return jsonify({"message": "All marked as read"}), 200


# ==================== REPORTS, MODERATION & ANNOUNCEMENTS ====================

@community_ext_bp.route("/community/reports", methods=["POST"])
@jwt_required()
def create_report():
    user = _current_user()
    if not user or user.role != "student":
        return jsonify({"message": "Student access required"}), 403

    data = request.get_json(silent=True) or {}
    content_type = (data.get("content_type") or "").strip().lower()
    content_id = data.get("content_id")
    reason = sanitize_text(data.get("reason", ""), max_length=100, allow_newlines=False)
    if content_type not in ("post", "comment", "group", "resource") or not content_id or not reason:
        return jsonify({"message": "Valid content_type, content_id, and reason are required"}), 400

    rep = ContentReport(
        reporter_id=user.id,
        content_type=content_type,
        content_id=int(content_id),
        reason=reason,
        details=sanitize_text(data.get("details", ""), max_length=1000, allow_newlines=True) or None,
    )
    db.session.add(rep)
    db.session.commit()
    return jsonify({"message": "Report submitted", "report_id": rep.id}), 201


@community_ext_bp.route("/community/admin/reports", methods=["GET"])
@jwt_required()
def admin_list_reports():
    user = _current_user()
    if not user or user.role not in ("admin", "super_admin"):
        return jsonify({"message": "Admin access required"}), 403

    reports = ContentReport.query.order_by(ContentReport.created_at.desc()).limit(100).all()
    return jsonify({
        "reports": [
            {
                "id": r.id,
                "content_type": r.content_type,
                "content_id": r.content_id,
                "reason": r.reason,
                "details": r.details,
                "status": r.status,
                "created_at": r.created_at.isoformat(),
            }
            for r in reports
        ]
    }), 200


@community_ext_bp.route("/community/admin/reports/<int:report_id>/resolve", methods=["POST"])
@jwt_required()
def admin_resolve_report(report_id):
    user = _current_user()
    if not user or user.role not in ("admin", "super_admin"):
        return jsonify({"message": "Admin access required"}), 403

    rep = ContentReport.query.get(report_id)
    if not rep:
        return jsonify({"message": "Report not found"}), 404
    rep.status = "resolved"
    db.session.add(ModerationAction(admin_id=user.id, report_id=rep.id, action_taken="resolved", reason="Resolved by admin"))
    db.session.commit()
    return jsonify({"message": "Report resolved"}), 200


@community_ext_bp.route("/community/admin/reports/<int:report_id>/dismiss", methods=["POST"])
@jwt_required()
def admin_dismiss_report(report_id):
    user = _current_user()
    if not user or user.role not in ("admin", "super_admin"):
        return jsonify({"message": "Admin access required"}), 403
    rep = ContentReport.query.get(report_id)
    if not rep:
        return jsonify({"message": "Report not found"}), 404
    rep.status = "rejected"
    db.session.add(ModerationAction(admin_id=user.id, report_id=rep.id, action_taken="dismissed", reason="Dismissed by admin"))
    db.session.commit()
    return jsonify({"message": "Report dismissed"}), 200


@community_ext_bp.route("/community/admin/content/<content_type>/<int:content_id>/<action>", methods=["POST"])
@jwt_required()
def admin_moderate_content(content_type, content_id, action):
    user = _current_user()
    if not user or user.role not in ("admin", "super_admin"):
        return jsonify({"message": "Admin access required"}), 403
    if action not in ("remove", "restore"):
        return jsonify({"message": "Invalid action"}), 400
    is_del = action == "remove"
    if content_type == "post":
        obj = CommunityPost.query.get(content_id)
        if obj:
            obj.is_deleted = is_del
    elif content_type == "comment":
        obj = CommunityComment.query.get(content_id)
        if obj:
            obj.is_deleted = is_del
    elif content_type == "resource":
        obj = CommunityResource.query.get(content_id)
        if obj:
            obj.is_deleted = is_del
    elif content_type == "group":
        obj = StudyGroup.query.get(content_id)
        if obj:
            obj.is_active = not is_del
    else:
        return jsonify({"message": "Invalid content type"}), 400
    if not obj:
        return jsonify({"message": "Content not found"}), 404
    db.session.add(ModerationAction(admin_id=user.id, action_taken=f"{action}_{content_type}_{content_id}", reason=f"{action} by admin"))
    db.session.commit()
    return jsonify({"message": f"Content {action}d"}), 200


@community_ext_bp.route("/community/admin/moderation-history", methods=["GET"])
@jwt_required()
def admin_moderation_history():
    user = _current_user()
    if not user or user.role not in ("admin", "super_admin"):
        return jsonify({"message": "Admin access required"}), 403
    actions = ModerationAction.query.order_by(ModerationAction.created_at.desc()).limit(50).all()
    return jsonify({
        "history": [
            {"id": a.id, "admin_id": a.admin_id, "action_taken": a.action_taken, "reason": a.reason, "created_at": a.created_at.isoformat()}
            for a in actions
        ]
    }), 200


@community_ext_bp.route("/community/admin/suspend/<int:target_user_id>", methods=["POST"])
@jwt_required()
def admin_suspend_user(target_user_id):
    user = _current_user()
    if not user or user.role not in ("admin", "super_admin"):
        return jsonify({"message": "Admin access required"}), 403

    target = User.query.get(target_user_id)
    if not target or target.role != "student":
        return jsonify({"message": "Student not found"}), 404

    data = request.get_json(silent=True) or {}
    reason = sanitize_text(data.get("reason", ""), max_length=500, allow_newlines=False)
    if not reason:
        return jsonify({"message": "Suspension reason is required"}), 400

    days = max(1, int(data.get("days", 7)))
    susp = CommunitySuspension(
        user_id=target_user_id,
        reason=reason,
        suspended_until=datetime.utcnow() + timedelta(days=days),
        created_by=user.id,
    )
    db.session.add(susp)
    db.session.add(ModerationAction(admin_id=user.id, action_taken=f"suspend_user_{target_user_id}_{days}d", reason=reason))
    db.session.commit()
    return jsonify({"message": f"User suspended from community for {days} days"}), 201


@community_ext_bp.route("/community/admin/reactivate/<int:target_user_id>", methods=["POST"])
@jwt_required()
def admin_reactivate_user(target_user_id):
    user = _current_user()
    if not user or user.role not in ("admin", "super_admin"):
        return jsonify({"message": "Admin access required"}), 403

    CommunitySuspension.query.filter_by(user_id=target_user_id).filter(
        CommunitySuspension.suspended_until > datetime.utcnow()
    ).update({"suspended_until": datetime.utcnow()})
    db.session.add(ModerationAction(admin_id=user.id, action_taken=f"reactivate_user_{target_user_id}", reason="Reactivated by admin"))
    db.session.commit()
    return jsonify({"message": "Student community access reactivated"}), 200


@community_ext_bp.route("/community/admin/users", methods=["GET"])
@jwt_required()
def admin_list_community_users():
    user = _current_user()
    if not user or user.role not in ("admin", "super_admin"):
        return jsonify({"message": "Admin access required"}), 403

    students = User.query.filter_by(role="student", is_active=True).order_by(User.id.desc()).limit(100).all()
    now = datetime.utcnow()
    out = []
    for s in students:
        active_susp = (
            CommunitySuspension.query.filter_by(user_id=s.id)
            .filter(CommunitySuspension.suspended_until > now)
            .order_by(CommunitySuspension.created_at.desc())
            .first()
        )
        out.append({
            "id": s.id,
            "name": s.name,
            "is_suspended": active_susp is not None,
            "reason": active_susp.reason if active_susp else None,
            "suspended_until": active_susp.suspended_until.isoformat() if active_susp else None,
        })
    return jsonify({"users": out}), 200


@community_ext_bp.route("/community/announcements", methods=["GET"])
@jwt_required()
def list_announcements():
    items = CommunityAnnouncement.query.filter_by(is_active=True).order_by(CommunityAnnouncement.created_at.desc()).limit(10).all()
    return jsonify({
        "announcements": [
            {"id": a.id, "title": a.title, "message": a.message, "created_at": a.created_at.isoformat()}
            for a in items
        ]
    }), 200


@community_ext_bp.route("/community/admin/announcements", methods=["POST"])
@jwt_required()
def admin_create_announcement():
    user = _current_user()
    if not user or user.role not in ("admin", "super_admin"):
        return jsonify({"message": "Admin access required"}), 403

    data = request.get_json(silent=True) or {}
    title = sanitize_text(data.get("title", ""), max_length=200, allow_newlines=False)
    message = sanitize_text(data.get("message", ""), max_length=2000, allow_newlines=True)
    if not title or not message:
        return jsonify({"message": "Title and message are required"}), 400

    ann = CommunityAnnouncement(title=title, message=message, created_by=user.id, is_active=True)
    db.session.add(ann)
    db.session.commit()
    return jsonify({"message": "Announcement published", "announcement": {"id": ann.id, "title": ann.title}}), 201


# ==================== GAMIFICATION & ANALYTICS ====================

@community_ext_bp.route("/community/leaderboard", methods=["GET"])
@jwt_required()
def get_leaderboard():
    user = _current_user()
    if not user or user.role != "student":
        return jsonify({"message": "Student access required"}), 403

    period = (request.args.get("period") or "all_time").strip().lower()
    q = db.session.query(
        CommunityPointLog.user_id,
        db.func.sum(CommunityPointLog.points).label("total_points"),
    )
    if period == "weekly":
        q = q.filter(CommunityPointLog.created_at >= datetime.utcnow() - timedelta(days=7))
    elif period == "monthly":
        q = q.filter(CommunityPointLog.created_at >= datetime.utcnow() - timedelta(days=30))

    rows = (
        q.group_by(CommunityPointLog.user_id)
        .order_by(db.desc("total_points"))
        .limit(20)
        .all()
    )
    board = []
    for idx, (uid, pts) in enumerate(rows, 1):
        u = User.query.get(uid)
        badges = [b.badge_code for b in StudentBadgeAward.query.filter_by(user_id=uid).all()]
        board.append({
            "rank": idx,
            "user_id": uid,
            "display_name": u.name if u else "Student",
            "points": int(pts or 0),
            "badges": badges,
        })
    return jsonify({"leaderboard": board}), 200


@community_ext_bp.route("/community/my-achievements", methods=["GET"])
@jwt_required()
def get_my_achievements():
    user = _current_user()
    if not user or user.role != "student":
        return jsonify({"message": "Student access required"}), 403

    badges = StudentBadgeAward.query.filter_by(user_id=user.id).all()
    pts = db.session.query(db.func.sum(CommunityPointLog.points)).filter_by(user_id=user.id).scalar() or 0
    return jsonify({
        "points": int(pts),
        "badges": [{"badge_code": b.badge_code, "awarded_at": b.awarded_at.isoformat()} for b in badges],
    }), 200


@community_ext_bp.route("/community/my-stats", methods=["GET"])
@jwt_required()
def get_my_stats():
    user = _current_user()
    if not user or user.role != "student":
        return jsonify({"message": "Student access required"}), 403

    return jsonify({
        "my_posts": CommunityPost.query.filter_by(user_id=user.id, is_deleted=False).count(),
        "my_comments": CommunityComment.query.filter_by(user_id=user.id, is_deleted=False).count(),
        "my_groups": StudyGroupMember.query.filter_by(user_id=user.id).count(),
        "my_events": EventRegistration.query.filter_by(user_id=user.id, status="registered").count(),
        "saved_resources": ResourceSave.query.filter_by(user_id=user.id).count(),
        "my_badges": StudentBadgeAward.query.filter_by(user_id=user.id).count(),
        "my_points": int(db.session.query(db.func.sum(CommunityPointLog.points)).filter_by(user_id=user.id).scalar() or 0),
    }), 200


@community_ext_bp.route("/community/admin/analytics", methods=["GET"])
@jwt_required()
def admin_community_analytics():
    user = _current_user()
    if not user or user.role not in ("admin", "super_admin"):
        return jsonify({"message": "Admin access required"}), 403

    return jsonify({
        "total_posts": CommunityPost.query.filter_by(is_deleted=False).count(),
        "total_questions": CommunityPost.query.filter_by(is_deleted=False, post_type="question").count(),
        "total_comments": CommunityComment.query.filter_by(is_deleted=False).count(),
        "total_groups": StudyGroup.query.filter_by(is_active=True).count(),
        "total_events": CommunityEvent.query.count(),
        "event_registrations": EventRegistration.query.filter_by(status="registered").count(),
        "total_resources": CommunityResource.query.filter_by(is_deleted=False).count(),
        "pending_reports": ContentReport.query.filter_by(status="pending").count(),
        "resolved_reports": ContentReport.query.filter_by(status="resolved").count(),
    }), 200
