from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required

from extensions import db
from models.course import Course
from models.instructor import Instructor
from models.university import University
from models.user import User

instructor_bp = Blueprint("instructor", __name__)


def _current_user():
    user_id = get_jwt_identity()
    if not user_id:
        return None
    return User.query.get(int(user_id))


@instructor_bp.route("/instructors", methods=["GET"])
@jwt_required()
def list_instructors():
    user = _current_user()
    if not user or not user.is_active:
        return jsonify({"message": "Unauthorized"}), 401

    query = Instructor.query.filter_by(is_active=True)

    if user.role == "university":
        university = University.query.filter_by(user_id=user.id).first()
        if not university:
            return jsonify({"message": "University account not found"}), 403
        query = query.filter_by(university_id=university.id)
    elif user.role not in ("admin", "super_admin", "career_manager"):
        return jsonify({"message": "Access denied"}), 403

    search = (request.args.get("search") or "").strip()
    if search:
        like = f"%{search}%"
        query = query.filter(
            db.or_(
                Instructor.full_name.ilike(like),
                Instructor.professional_title.ilike(like),
                Instructor.specialization.ilike(like),
            )
        )

    instructors = query.order_by(Instructor.full_name.asc()).all()
    return jsonify({"instructors": [inst.to_public_dict() for inst in instructors]}), 200


@instructor_bp.route("/instructors", methods=["POST"])
@jwt_required()
def create_instructor():
    user = _current_user()
    if not user or not user.is_active:
        return jsonify({"message": "Unauthorized"}), 401

    data = request.get_json(silent=True) or {}
    full_name = (data.get("full_name") or "").strip()
    if not full_name:
        return jsonify({"message": "Instructor full name is required"}), 400

    university_id = data.get("university_id")
    if user.role == "university":
        university = University.query.filter_by(user_id=user.id).first()
        if not university:
            return jsonify({"message": "University account not found"}), 403
        if university_id and int(university_id) != university.id:
            return jsonify({"message": "Cannot create instructor for another university"}), 403
        university_id = university.id
    elif user.role not in ("admin", "super_admin"):
        return jsonify({"message": "Access denied"}), 403

    instructor = Instructor(
        university_id=int(university_id) if university_id else None,
        full_name=full_name,
        profile_photo=(data.get("profile_photo") or "").strip() or None,
        professional_title=(data.get("professional_title") or "").strip() or None,
        short_intro=(data.get("short_intro") or "").strip() or None,
        about=(data.get("about") or "").strip() or None,
        qualifications=(data.get("qualifications") or "").strip() or None,
        specialization=(data.get("specialization") or "").strip() or None,
        years_of_experience=int(data.get("years_of_experience") or 0),
        work_experience=(data.get("work_experience") or "").strip() or None,
        skills=(data.get("skills") or "").strip() or None,
        certifications=(data.get("certifications") or "").strip() or None,
        achievements=(data.get("achievements") or "").strip() or None,
        languages_known=(data.get("languages_known") or "").strip() or None,
        teaching_experience=(data.get("teaching_experience") or "").strip() or None,
        teaching_approach=(data.get("teaching_approach") or "").strip() or None,
        is_active=True,
    )

    db.session.add(instructor)
    db.session.commit()

    return jsonify({
        "message": "Instructor created successfully",
        "instructor": instructor.to_public_dict(),
    }), 201


@instructor_bp.route("/instructors/<int:instructor_id>", methods=["GET"])
def get_instructor_profile(instructor_id):
    instructor = Instructor.query.filter_by(id=instructor_id, is_active=True).first()
    if not instructor:
        return jsonify({"message": "Instructor not found"}), 404

    courses_taught = (
        Course.query.filter_by(instructor_id=instructor.id, is_published=True)
        .order_by(Course.created_at.desc())
        .all()
    )

    profile = instructor.to_public_dict()
    profile["courses_taught"] = [
        {
            "id": c.id,
            "title": c.title,
            "category": c.category,
            "level": c.level,
            "duration": c.duration,
            "image_url": c.image_url,
            "price": c.price,
        }
        for c in courses_taught
    ]
    return jsonify({"instructor": profile}), 200


@instructor_bp.route("/instructors/<int:instructor_id>", methods=["PUT"])
@jwt_required()
def update_instructor(instructor_id):
    user = _current_user()
    if not user or not user.is_active:
        return jsonify({"message": "Unauthorized"}), 401

    instructor = Instructor.query.get(instructor_id)
    if not instructor:
        return jsonify({"message": "Instructor not found"}), 404

    if user.role == "university":
        university = University.query.filter_by(user_id=user.id).first()
        if not university or instructor.university_id != university.id:
            return jsonify({"message": "Access denied for this instructor"}), 403
    elif user.role == "instructor":
        if instructor.user_id != user.id:
            return jsonify({"message": "Access denied"}), 403
    elif user.role not in ("admin", "super_admin"):
        return jsonify({"message": "Access denied"}), 403

    data = request.get_json(silent=True) or {}
    editable_fields = [
        "full_name", "profile_photo", "professional_title", "short_intro",
        "about", "qualifications", "specialization", "work_experience",
        "skills", "certifications", "achievements", "languages_known",
        "teaching_experience", "teaching_approach",
    ]
    for field in editable_fields:
        if field in data and data[field] is not None:
            val = str(data[field]).strip()
            if field == "full_name" and not val:
                continue
            setattr(instructor, field, val or None)

    if "years_of_experience" in data and data["years_of_experience"] is not None:
        instructor.years_of_experience = int(data["years_of_experience"] or 0)

    db.session.commit()
    return jsonify({
        "message": "Instructor profile updated successfully",
        "instructor": instructor.to_public_dict(),
    }), 200
