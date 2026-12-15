from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from extensions import db
from models.course import Course
from models.lesson import Lesson
from models.enrollment import Enrollment
from models.progress import Progress
from models.user import User
from models.university import University
from models.instructor import Instructor


course_bp = Blueprint('course', __name__)


# =====================================
# GET LOGGED-IN USER
# =====================================

def get_current_user():
    user_id = get_jwt_identity()
    return db.session.get(User, int(user_id))


# =====================================
# GET UNIVERSITY OF LOGGED-IN USER
# =====================================

def get_user_university(user):

    if not user or user.role != 'university':
        return None

    return University.query.filter_by(
        user_id=user.id,
        is_active=True
    ).first()


# =====================================
# CHECK COURSE MANAGEMENT PERMISSION
# =====================================

def can_manage_course(user, course):

    if not user or not course:
        return False

    # Admin and Super Admin can manage all courses
    if user.role in ['admin', 'super_admin']:
        return True

    # University can manage only its own courses
    if user.role == 'university':

        university = get_user_university(user)

        return (
            university is not None
            and course.university_id == university.id
        )

    return False


# =====================================
# COURSE RESPONSE FORMAT
# =====================================

def course_to_dict(course):

    university = course.university

    return {
        "id": course.id,
        "title": course.title,
        "description": course.description,
        "instructor": course.instructor,
        "instructor_id": course.instructor_id,
        "instructor_profile": course.instructor_profile.to_public_dict() if course.instructor_profile else None,
        "category": course.category,
        "level": course.level,
        "duration": course.duration,
        "price": course.price,
        "image_url": course.image_url,

        "is_published": course.is_published,
        "approval_status": course.approval_status,

        "created_by": course.created_by,
        "university_id": course.university_id,

        "university": {
            "id": university.id,
            "name": university.name,
            "logo_url": university.logo_url
        } if university else None,

        "created_at": (
            course.created_at.isoformat()
            if course.created_at else None
        )
    }


# =====================================
# CREATE COURSE
# =====================================

@course_bp.route('/courses', methods=['POST'])
@jwt_required()
def create_course():

    user = get_current_user()

    if not user or user.role not in [
        'admin', 'super_admin', 'university'
    ]:
        return jsonify({
            "message": "Unauthorized"
        }), 403

    data = request.get_json() or {}

    title = data.get('title')
    description = data.get('description')

    if not title or not description:
        return jsonify({
            "message": "Title and description are required"
        }), 400

    # University users can create courses only for their own university
    if user.role == 'university':

        university = get_user_university(user)

        if not university:
            return jsonify({
                "message": "University account is inactive or not linked"
            }), 403

    else:

        # Admin/Super Admin must select the University
        university_id = data.get('university_id')

        if not university_id:
            return jsonify({
                "message": "Please select a university for this course"
            }), 400

        try:
            university_id = int(university_id)

        except (ValueError, TypeError):
            return jsonify({
                "message": "Invalid university_id"
            }), 400

        university = db.session.get(
            University,
            university_id
        )

        if not university or not university.is_active:
            return jsonify({
                "message": "University not found or inactive"
            }), 404

    if user.role == 'university':
        if university.education_type == 'masters_only':
            return jsonify({"message": "Your university is only permitted to manage Master's Degree Programs."}), 403

    instructor_id = data.get('instructor_id')
    assigned_instructor = None
    if instructor_id is not None and str(instructor_id).strip() != "":
        assigned_instructor = Instructor.query.filter_by(id=int(instructor_id), is_active=True).first()
        if not assigned_instructor:
            return jsonify({"message": "Selected instructor not found"}), 404
        if user.role == 'university' and assigned_instructor.university_id != university.id:
            return jsonify({"message": "Cannot assign an instructor from another university"}), 403

    course = Course(
        title=title,
        description=description,
        instructor=assigned_instructor.full_name if assigned_instructor else (data.get('instructor') or user.name),
        instructor_id=assigned_instructor.id if assigned_instructor else None,
        category=data.get('category'),
        level=data.get('level'),
        duration=data.get('duration'),
        price=data.get('price', 0),
        image_url=data.get('image_url'),

        # New courses require approval
        is_published=False,
        approval_status='pending',

        created_by=user.id,
        university_id=university.id
    )

    try:

        db.session.add(course)
        db.session.commit()

        return jsonify({
            "message": "Course created successfully. Waiting for approval.",
            "course": course_to_dict(course)
        }), 201

    except Exception as e:

        db.session.rollback()

        print("Course Creation Error:", str(e))

        return jsonify({
            "message": "Unable to create course"
        }), 500


# =====================================
# GET ALL PUBLISHED / APPROVED COURSES
# =====================================

@course_bp.route('/courses', methods=['GET'])
def get_courses():

    courses = Course.query.filter_by(
        is_published=True,
        approval_status='approved'
    ).order_by(
        Course.created_at.desc()
    ).all()

    return jsonify({
        "courses": [
            course_to_dict(course)
            for course in courses
        ]
    }), 200


# =====================================
# GET SINGLE COURSE
# =====================================

@course_bp.route('/courses/<int:course_id>', methods=['GET'])
def get_course(course_id):

    course = db.session.get(Course, course_id)

    if not course:
        return jsonify({
            "message": "Course not found"
        }), 404

    return jsonify(
        course_to_dict(course)
    ), 200


# =====================================
# UPDATE COURSE
# =====================================

@course_bp.route('/courses/<int:course_id>', methods=['PUT'])
@jwt_required()
def update_course(course_id):

    user = get_current_user()

    course = db.session.get(
        Course,
        course_id
    )

    if not course:
        return jsonify({
            "message": "Course not found"
        }), 404

    if not can_manage_course(user, course):
        return jsonify({
            "message": "You are not authorized to update this course"
        }), 403

    data = request.get_json() or {}

    # =====================================
    # CHECK UNIVERSITY COURSE EDIT
    # =====================================

    university_edited = (
        user.role == 'university'
        and any(
            field in data
            for field in [
                'title',
                'description',
                'instructor',
                'category',
                'level',
                'duration',
                'price',
                'image_url'
            ]
        )
    )

    # =====================================
    # UPDATE COURSE DETAILS
    # =====================================

    course.title = data.get(
        'title',
        course.title
    )

    course.description = data.get(
        'description',
        course.description
    )

    if 'instructor_id' in data:
        inst_id = data.get('instructor_id')
        if inst_id is not None and str(inst_id).strip() != "":
            assigned_inst = Instructor.query.filter_by(id=int(inst_id), is_active=True).first()
            if not assigned_inst:
                return jsonify({"message": "Selected instructor not found"}), 404
            if user.role == 'university':
                uni = get_user_university(user)
                if not uni or assigned_inst.university_id != uni.id:
                    return jsonify({"message": "Cannot assign an instructor from another university"}), 403
            course.instructor_id = assigned_inst.id
            course.instructor = assigned_inst.full_name
        else:
            course.instructor_id = None
            course.instructor = data.get('instructor', course.instructor)
    else:
        course.instructor = data.get(
            'instructor',
            course.instructor
        )

    course.category = data.get(
        'category',
        course.category
    )

    course.level = data.get(
        'level',
        course.level
    )

    course.duration = data.get(
        'duration',
        course.duration
    )

    course.price = data.get(
        'price',
        course.price
    )

    course.image_url = data.get(
        'image_url',
        course.image_url
    )

    # =====================================
    # CHANGE UNIVERSITY
    # =====================================

    if 'university_id' in data:

        if user.role not in ['admin', 'super_admin']:
            return jsonify({
                "message": "Only Admin or Super Admin can change course university"
            }), 403

        try:

            new_university_id = int(
                data['university_id']
            )

        except (ValueError, TypeError):

            return jsonify({
                "message": "Invalid university_id"
            }), 400

        new_university = db.session.get(
            University,
            new_university_id
        )

        if not new_university or not new_university.is_active:
            return jsonify({
                "message": "University not found or inactive"
            }), 404

        course.university_id = new_university.id

    # =====================================
    # OLD API COMPATIBILITY
    # =====================================

    if 'is_published' in data:

        if user.role not in ['admin', 'super_admin']:
            return jsonify({
                "message": "Only Admin or Super Admin can approve courses"
            }), 403

        if not isinstance(data['is_published'], bool):
            return jsonify({
                "message": "is_published must be true or false"
            }), 400

        course.is_published = data['is_published']

        course.approval_status = (
            'approved'
            if data['is_published']
            else 'rejected'
        )

    # =====================================
    # UNIVERSITY RESUBMISSION
    # =====================================

    if university_edited:

        course.approval_status = 'pending'
        course.is_published = False

    # =====================================
    # SAVE CHANGES
    # =====================================

    try:

        db.session.commit()

        return jsonify({
            "message": "Course updated successfully",
            "course": course_to_dict(course)
        }), 200

    except Exception as e:

        db.session.rollback()

        print("Course Update Error:", str(e))

        return jsonify({
            "message": "Unable to update course"
        }), 500


# =====================================
# DELETE COURSE
# =====================================

@course_bp.route('/courses/<int:course_id>', methods=['DELETE'])
@jwt_required()
def delete_course(course_id):

    user = get_current_user()

    course = db.session.get(
        Course,
        course_id
    )

    if not course:
        return jsonify({
            "message": "Course not found"
        }), 404

    if not can_manage_course(user, course):
        return jsonify({
            "message": "You are not authorized to delete this course"
        }), 403

    try:

        # Get all lessons belonging to this course
        lessons = Lesson.query.filter_by(
            course_id=course_id
        ).all()

        lesson_ids = [
            lesson.id for lesson in lessons
        ]

        # Delete progress records
        if lesson_ids:

            Progress.query.filter(
                Progress.lesson_id.in_(lesson_ids)
            ).delete(
                synchronize_session=False
            )

        # Delete course enrollments
        Enrollment.query.filter_by(
            course_id=course_id
        ).delete(
            synchronize_session=False
        )

        # Delete lessons
        Lesson.query.filter_by(
            course_id=course_id
        ).delete(
            synchronize_session=False
        )

        # Delete course
        db.session.delete(course)

        db.session.commit()

        return jsonify({
            "message": "Course and related records deleted successfully"
        }), 200

    except Exception as e:

        db.session.rollback()

        print("Course Delete Error:", str(e))

        return jsonify({
            "message": "Unable to delete course",
            "error": str(e)
        }), 500


# =====================================
# GET ALL COURSES FOR ADMIN / SUPER ADMIN
# =====================================

@course_bp.route('/admin/courses', methods=['GET'])
@jwt_required()
def get_admin_courses():

    user = get_current_user()

    if not user or user.role not in ['admin', 'super_admin']:
        return jsonify({
            "message": "You are not authorized to view these courses"
        }), 403

    courses = Course.query.order_by(
        Course.created_at.desc()
    ).all()

    return jsonify({
        "courses": [
            course_to_dict(course)
            for course in courses
        ]
    }), 200


# =====================================
# GET COURSES FOR LOGGED-IN UNIVERSITY
# =====================================

@course_bp.route('/university/courses', methods=['GET'])
@jwt_required()
def get_university_courses():

    user = get_current_user()

    if not user or user.role != 'university':
        return jsonify({
            "message": "Only University accounts can access this page"
        }), 403

    university = get_user_university(user)

    if not university:
        return jsonify({
            "message": "University account is inactive or not linked"
        }), 403

    courses = Course.query.filter_by(
        university_id=university.id
    ).order_by(
        Course.created_at.desc()
    ).all()

    return jsonify({
        "university": {
            "id": university.id,
            "name": university.name,
            "logo_url": university.logo_url
        },
        "courses": [
            course_to_dict(course)
            for course in courses
        ]
    }), 200


# =====================================
# ADMIN / SUPER ADMIN COURSE APPROVAL
# =====================================

@course_bp.route('/courses/<int:course_id>/publish', methods=['PUT'])
@jwt_required()
def toggle_course_publish(course_id):

    user = get_current_user()

    if not user or user.role not in ['admin', 'super_admin']:
        return jsonify({
            "message": "Only Admin or Super Admin can approve or reject courses"
        }), 403

    course = db.session.get(
        Course,
        course_id
    )

    if not course:
        return jsonify({
            "message": "Course not found"
        }), 404

    data = request.get_json() or {}

    status = data.get('status')

    # =====================================
    # SUPPORT OLD API FORMAT
    # =====================================

    if status is None and 'is_published' in data:

        if not isinstance(data['is_published'], bool):
            return jsonify({
                "message": "is_published must be true or false"
            }), 400

        status = (
            'approved'
            if data['is_published']
            else 'rejected'
        )

    # =====================================
    # VALIDATE APPROVAL STATUS
    # =====================================

    if status not in ['approved', 'rejected']:
        return jsonify({
            "message": "Status must be approved or rejected"
        }), 400

    # =====================================
    # UPDATE APPROVAL
    # =====================================

    try:

        course.approval_status = status

        course.is_published = (
            status == 'approved'
        )

        db.session.commit()

        return jsonify({
            "message": (
                "Course approved successfully"
                if status == 'approved'
                else "Course rejected successfully"
            ),
            "course": course_to_dict(course)
        }), 200

    except Exception as e:

        db.session.rollback()

        print("Course Approval Error:", str(e))

        return jsonify({
            "message": "Unable to update course approval status"
        }), 500