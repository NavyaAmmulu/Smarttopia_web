from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from extensions import db
from models.enrollment import Enrollment
from models.course import Course
from models.user import User
from services.email_service import send_enrollment_confirmation_email

enrollment_bp = Blueprint('enrollment', __name__)


@enrollment_bp.route('/enrollments', methods=['POST'])
@jwt_required()
def enroll_course():

    user_id = get_jwt_identity()

    data = request.get_json()

    course_id = data.get('course_id')

    if not course_id:
        return jsonify({
            "message": "Course ID is required"
        }), 400

    student_check = db.session.get(User, int(user_id))
    if not student_check or not student_check.is_active or student_check.role != 'student':
        return jsonify({"message": "Only active students can enroll"}), 403

    course = Course.query.get(course_id)

    if not course:
        return jsonify({
            "message": "Course not found"
        }), 404

    if not course.is_published:
        return jsonify({"message": "Course is not published for enrollment"}), 403

    if (course.price or 0) > 0:
        return jsonify({"message": "Payment is required to enroll in this course"}), 402

    existing_enrollment = Enrollment.query.filter_by(
        user_id=user_id,
        course_id=course_id
    ).first()

    if existing_enrollment:
        return jsonify({
            "message": "Already enrolled in this course"
        }), 409

    enrollment = Enrollment(
        user_id=user_id,
        course_id=course_id
    )

    db.session.add(enrollment)
    db.session.commit()

    student = db.session.get(User, int(user_id))
    if student and student.email:
        send_enrollment_confirmation_email(
            user_name=student.name,
            user_email=student.email,
            course_title=course.title,
            course_id=course.id,
            amount=0.0
        )

    if student:
        from services.notification_service import notify_successful_course_enrollment
        notify_successful_course_enrollment(enrollment, course, student)

    return jsonify({
        "message": "Successfully enrolled in course",
        "enrollment_id": enrollment.id
    }), 201


@enrollment_bp.route('/my-enrollments', methods=['GET'])
@jwt_required()
def my_enrollments():

    user_id = get_jwt_identity()

    enrollments = Enrollment.query.filter_by(
        user_id=user_id
    ).all()

    enrolled_courses = []

    for enrollment in enrollments:

        course = Course.query.get(enrollment.course_id)

        if course:
            enrolled_courses.append({
                "enrollment_id": enrollment.id,
                "course_id": course.id,
                "course_name": course.title
            })

    return jsonify({
        "enrollments": enrolled_courses
    }), 200