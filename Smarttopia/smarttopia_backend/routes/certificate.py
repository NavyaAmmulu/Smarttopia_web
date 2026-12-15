from flask import Blueprint, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from extensions import db
from models.certificate import Certificate
from models.course import Course
from models.enrollment import Enrollment
from models.lesson import Lesson
from models.progress import Progress
from models.user import User
from routes.admin import admin_required
from services.email_service import send_certificate_issued_email


certificate_bp = Blueprint('certificate', __name__)


# 1. Student Generate Certificate
@certificate_bp.route(
    '/certificates/courses/<int:course_id>/generate',
    methods=['POST']
)
@jwt_required()
def generate_certificate(course_id):

    user_id = int(get_jwt_identity())

    # Check course
    course = Course.query.get(course_id)

    if not course:
        return jsonify({"message": "Course not found"}), 404

    # Check enrollment
    enrollment = Enrollment.query.filter_by(
        user_id=user_id,
        course_id=course_id
    ).first()

    if not enrollment:
        return jsonify({
            "message": "You are not enrolled in this course"
        }), 403

    # Check already generated certificate
    existing_certificate = Certificate.query.filter_by(
        user_id=user_id,
        course_id=course_id
    ).first()

    if existing_certificate:
        return jsonify({
            "message": "Certificate already generated",
            "certificate_number": existing_certificate.certificate_number
        }), 200

    # Get published lessons
    lessons = Lesson.query.filter_by(
        course_id=course_id,
        is_published=True
    ).all()

    if not lessons:
        return jsonify({
            "message": "No published lessons available"
        }), 400

    lesson_ids = [lesson.id for lesson in lessons]

    # Check completed lessons
    completed_count = Progress.query.filter(
        Progress.user_id == user_id,
        Progress.lesson_id.in_(lesson_ids),
        Progress.is_completed == True
    ).count()

    if completed_count != len(lesson_ids):
        return jsonify({
            "message": "Complete all lessons to get your certificate",
            "total_lessons": len(lesson_ids),
            "completed_lessons": completed_count
        }), 400

    # Generate certificate
    certificate = Certificate(
        user_id=user_id,
        course_id=course_id
    )

    db.session.add(certificate)
    db.session.commit()

    student = db.session.get(User, user_id)
    if student and student.email:
        send_certificate_issued_email(
            user_name=student.name,
            user_email=student.email,
            course_title=course.title,
            certificate_number=certificate.certificate_number,
        )

    return jsonify({
        "message": "Certificate generated successfully",
        "certificate_number": certificate.certificate_number,
        "course_name": course.title,
        "issued_at": certificate.issued_at.isoformat()
    }), 201

# 2. Student Get My Certificates
@certificate_bp.route('/my-certificates', methods=['GET'])
@jwt_required()
def get_my_certificates():

    user_id = int(get_jwt_identity())

    certificates = Certificate.query.filter_by(
        user_id=user_id
    ).all()

    result = []

    for certificate in certificates:

        course = Course.query.get(certificate.course_id)
        user = db.session.get(User, user_id)

        result.append({
            "id": certificate.id,
            "student_name": user.name if user else None,
            "course_id": certificate.course_id,
            "course_name": course.title if course else None,
            "certificate_number": certificate.certificate_number,
            "issued_at": certificate.issued_at.isoformat(),
            "is_valid": certificate.is_valid
        })

    return jsonify({
        "certificates": result
    }), 200

# 3. Verify Certificate
@certificate_bp.route(
    '/certificates/verify/<string:certificate_number>',
    methods=['GET']
)
def verify_certificate(certificate_number):

    certificate = Certificate.query.filter_by(
        certificate_number=certificate_number
    ).first()

    if not certificate or not certificate.is_valid:
        return jsonify({
            "valid": False,
            "message": "Invalid certificate"
        }), 404

    course = Course.query.get(certificate.course_id)
    user = db.session.get(User, certificate.user_id)

    return jsonify({
        "valid": True,
        "message": "Certificate verified successfully",
        "certificate_number": certificate.certificate_number,
        "student_name": user.name if user else None,
        "course_name": course.title if course else None,
        "issued_at": certificate.issued_at.isoformat()
    }), 200





# 4. Admin View All Certificates
@certificate_bp.route('/admin/certificates', methods=['GET'])
@admin_required
def get_all_certificates():

    certificates = Certificate.query.order_by(
        Certificate.issued_at.desc()
    ).all()

    certificate_list = []

    for certificate in certificates:

        user = db.session.get(User, certificate.user_id)
        course = db.session.get(Course, certificate.course_id)

        certificate_list.append({
            "id": certificate.id,
            "student_id": certificate.user_id,
            "student_name": user.name if user else None,
            "student_email": user.email if user else None,
            "course_id": certificate.course_id,
            "course_name": course.title if course else None,
            "certificate_number": certificate.certificate_number,
            "issued_at": (
                certificate.issued_at.strftime("%Y-%m-%d %H:%M:%S")
                if certificate.issued_at else None
            ),
            "is_valid": certificate.is_valid
        })

    return jsonify({
        "total_certificates": len(certificate_list),
        "certificates": certificate_list
    }), 200

# 5. Admin Revoke Certificate
@certificate_bp.route(
    '/admin/certificates/<int:certificate_id>/revoke',
    methods=['PUT']
)
@admin_required
def revoke_certificate(certificate_id):

    certificate = db.session.get(Certificate, certificate_id)

    if not certificate:
        return jsonify({
            "message": "Certificate not found"
        }), 404

    if not certificate.is_valid:
        return jsonify({
            "message": "Certificate is already revoked"
        }), 400

    certificate.is_valid = False

    db.session.commit()

    return jsonify({
        "message": "Certificate revoked successfully",
        "certificate_number": certificate.certificate_number,
        "is_valid": False
    }), 200

# 6. Admin Restore Certificate
@certificate_bp.route(
    '/admin/certificates/<int:certificate_id>/restore',
    methods=['PUT']
)
@admin_required
def restore_certificate(certificate_id):

    certificate = db.session.get(Certificate, certificate_id)

    if not certificate:
        return jsonify({
            "message": "Certificate not found"
        }), 404

    if certificate.is_valid:
        return jsonify({
            "message": "Certificate is already valid"
        }), 400

    certificate.is_valid = True

    db.session.commit()

    return jsonify({
        "message": "Certificate restored successfully",
        "certificate_number": certificate.certificate_number,
        "is_valid": True
    }), 200