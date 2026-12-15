from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from extensions import db
from models.user import User
from models.jobs import Job
from models.course import Course
from models.enrollment import Enrollment
from models.lesson import Lesson
from models.progress import Progress


jobs_bp = Blueprint('jobs', __name__)


# =====================================
# CAREER MANAGER AUTHENTICATION
# =====================================

def career_manager_required():

    user_id = int(get_jwt_identity())

    user = db.session.get(User, user_id)

    if not user:
        return None, (jsonify({
            "message": "User not found"
        }), 404)

    if user.role != 'career_manager':
        return None, (jsonify({
            "message": "Career Manager access only"
        }), 403)

    if not user.is_active:
        return None, (jsonify({
            "message": "Your account is deactivated"
        }), 403)

    return user, None


# =====================================
# CREATE JOB / INTERNSHIP
# =====================================

@jobs_bp.route('/career-manager/jobs', methods=['POST'])
@jwt_required()
def create_job():

    manager, error = career_manager_required()

    if error:
        return error

    data = request.get_json() or {}

    required_fields = [
        'course_id',
        'listing_type',
        'title',
        'company',
        'description'
    ]

    for field in required_fields:
        if not data.get(field):
            return jsonify({
                "message": f"{field} is required"
            }), 400

    listing_type = data['listing_type'].strip().lower()

    if listing_type not in ['job', 'internship']:
        return jsonify({
            "message": "Type must be job or internship"
        }), 400

    course = db.session.get(Course, data['course_id'])

    if not course:
        return jsonify({
            "message": "Course not found"
        }), 404

    new_job = Job(
        course_id=course.id,
        career_manager_id=manager.id,
        listing_type=listing_type,
        title=data['title'].strip(),
        company=data['company'].strip(),
        location=data.get('location'),
        job_type=data.get('job_type'),
        category=data.get('category'),
        description=data['description'].strip(),
        application_link=data.get('application_link'),
        is_published=bool(data.get('is_published', False))
    )

    try:
        db.session.add(new_job)
        db.session.commit()

        return jsonify({
            "message": "Job / Internship created successfully",
            "job_id": new_job.id
        }), 201

    except Exception:
        db.session.rollback()

        return jsonify({
            "message": "Failed to create listing"
        }), 500


# =====================================
# GET CAREER MANAGER LISTINGS
# =====================================

@jobs_bp.route('/career-manager/jobs', methods=['GET'])
@jwt_required()
def get_manager_jobs():

    manager, error = career_manager_required()

    if error:
        return error

    jobs = Job.query.filter_by(
        career_manager_id=manager.id
    ).order_by(Job.created_at.desc()).all()

    return jsonify([
        {
            "id": job.id,
            "course_id": job.course_id,
            "course_name": job.course.title if job.course else None,
            "listing_type": job.listing_type,
            "title": job.title,
            "company": job.company,
            "location": job.location,
            "job_type": job.job_type,
            "category": job.category,
            "description": job.description,
            "application_link": job.application_link,
            "is_published": job.is_published
        }
        for job in jobs
    ]), 200


# =====================================
# UPDATE JOB / INTERNSHIP
# =====================================

@jobs_bp.route(
    '/career-manager/jobs/<int:job_id>',
    methods=['PUT']
)
@jwt_required()
def update_job(job_id):

    manager, error = career_manager_required()

    if error:
        return error

    job = Job.query.filter_by(
        id=job_id,
        career_manager_id=manager.id
    ).first()

    if not job:
        return jsonify({
            "message": "Listing not found"
        }), 404

    data = request.get_json() or {}

    if 'course_id' in data:
        course = db.session.get(Course, data['course_id'])

        if not course:
            return jsonify({
                "message": "Course not found"
            }), 404

        job.course_id = course.id

    if 'listing_type' in data:

        listing_type = data['listing_type'].strip().lower()

        if listing_type not in ['job', 'internship']:
            return jsonify({
                "message": "Type must be job or internship"
            }), 400

        job.listing_type = listing_type

    allowed_fields = [
        'title',
        'company',
        'location',
        'job_type',
        'category',
        'description',
        'application_link'
    ]

    for field in allowed_fields:
        if field in data:
            value = data[field]

            if field in ['title', 'company', 'description']:
                if not value or not value.strip():
                    return jsonify({
                        "message": f"{field} cannot be empty"
                    }), 400

                value = value.strip()

            setattr(job, field, value)

    if 'is_published' in data:
        job.is_published = bool(data['is_published'])

    db.session.commit()

    return jsonify({
        "message": "Listing updated successfully"
    }), 200


# =====================================
# DELETE JOB / INTERNSHIP
# =====================================

@jobs_bp.route(
    '/career-manager/jobs/<int:job_id>',
    methods=['DELETE']
)
@jwt_required()
def delete_job(job_id):

    manager, error = career_manager_required()

    if error:
        return error

    job = Job.query.filter_by(
        id=job_id,
        career_manager_id=manager.id
    ).first()

    if not job:
        return jsonify({
            "message": "Listing not found"
        }), 404

    db.session.delete(job)
    db.session.commit()

    return jsonify({
        "message": "Listing deleted successfully"
    }), 200

# =====================================
# STUDENT JOBS & INTERNSHIPS
# =====================================

@jobs_bp.route('/student/jobs', methods=['GET'])
@jwt_required()
def get_student_jobs():

    user_id = int(get_jwt_identity())

    # Verify student account
    student = db.session.get(User, user_id)

    if not student:
        return jsonify({
            "message": "User not found"
        }), 404

    if student.role != 'student':
        return jsonify({
            "message": "Student access only"
        }), 403

    if not student.is_active:
        return jsonify({
            "message": "Your account is deactivated"
        }), 403

    # Get student's active and completed enrollments
    enrollments = Enrollment.query.filter(
        Enrollment.user_id == user_id,
        Enrollment.status.in_(['active', 'completed'])
    ).all()

    eligible_courses = {}

    for enrollment in enrollments:

        course_id = enrollment.course_id

        # Count published lessons
        total_lessons = Lesson.query.filter_by(
            course_id=course_id,
            is_published=True
        ).count()

        # No published lessons = not eligible
        if total_lessons == 0:
            continue

        # Count completed published lessons
        completed_lessons = (
            db.session.query(Progress)
            .join(
                Lesson,
                Progress.lesson_id == Lesson.id
            )
            .filter(
                Progress.user_id == user_id,
                Progress.is_completed == True,
                Lesson.course_id == course_id,
                Lesson.is_published == True
            )
            .count()
        )

        percentage = round(
            (completed_lessons / total_lessons) * 100,
            2
        )

        # Only 90% or above
        if percentage >= 90:

            eligible_courses[course_id] = {
                "progress_percentage": percentage,
                "total_lessons": total_lessons,
                "completed_lessons": completed_lessons
            }

    if not eligible_courses:
        return jsonify({
            "message": "Complete at least 90% of an enrolled course to unlock jobs and internships.",
            "jobs": []
        }), 200

    # Get published listings for eligible courses
    jobs = Job.query.filter(
        Job.course_id.in_(list(eligible_courses.keys())),
        Job.is_published == True
    ).order_by(Job.created_at.desc()).all()

    job_list = []

    for job in jobs:

        course = db.session.get(Course, job.course_id)

        progress_info = eligible_courses[job.course_id]

        job_list.append({
            "id": job.id,
            "course_id": job.course_id,
            "course_name": course.title if course else None,
            "listing_type": job.listing_type,
            "title": job.title,
            "company": job.company,
            "location": job.location,
            "job_type": job.job_type,
            "category": job.category,
            "description": job.description,
            "application_link": job.application_link,
            "progress_percentage": progress_info["progress_percentage"]
        })

    return jsonify({
        "message": "Eligible jobs and internships retrieved successfully",
        "jobs": job_list
    }), 200