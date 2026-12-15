from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from extensions import db
from models.progress import Progress
from models.lesson import Lesson
from models.enrollment import Enrollment
from models.course import Course
from datetime import datetime

progress_bp = Blueprint('progress', __name__)


# 1. Mark lesson as completed
@progress_bp.route('/lessons/<int:lesson_id>/complete', methods=['POST'])
@jwt_required()
def complete_lesson(lesson_id):

    user_id = int(get_jwt_identity())

    lesson = db.session.get(Lesson, lesson_id)

    if not lesson:
        return jsonify({"message": "Lesson not found"}), 404

    if not lesson.is_published:
        return jsonify({"message": "This lesson is not published"}), 403

    enrollment = Enrollment.query.filter_by(
        user_id=user_id,
        course_id=lesson.course_id
    ).first()

    if not enrollment:
        return jsonify({
            "message": "You are not enrolled in this course"
        }), 403

    if enrollment.status == 'completed':
        return jsonify({
            "message": "Course already completed",
            "course_status": "completed"
        }), 200

    if enrollment.status != 'active':
        return jsonify({
            "message": "Your enrollment is not active"
        }), 403

    progress = Progress.query.filter_by(
        user_id=user_id,
        lesson_id=lesson_id
    ).first()

    if not progress:
        progress = Progress(
            user_id=user_id,
            lesson_id=lesson_id
        )
        db.session.add(progress)

    progress.is_completed = True
    progress.completed_at = datetime.utcnow()
    progress.last_watched_at = datetime.utcnow()

    db.session.flush()

    total_lessons = Lesson.query.filter_by(
        course_id=lesson.course_id,
        is_published=True
    ).count()

    completed_lessons = (
        db.session.query(Progress)
        .join(Lesson, Progress.lesson_id == Lesson.id)
        .filter(
            Progress.user_id == user_id,
            Progress.is_completed == True,
            Lesson.course_id == lesson.course_id,
            Lesson.is_published == True
        )
        .count()
    )

    if total_lessons > 0 and completed_lessons >= total_lessons:
        enrollment.status = 'completed'

    db.session.commit()

    return jsonify({
        "message": "Lesson completed successfully",
        "lesson_id": lesson_id,
        "total_lessons": total_lessons,
        "completed_lessons": completed_lessons,
        "progress_percentage": round(
            (completed_lessons / total_lessons) * 100, 2
        ) if total_lessons > 0 else 0,
        "course_status": enrollment.status
    }), 200


# 2. View student lesson progress
@progress_bp.route('/my-progress', methods=['GET'])
@jwt_required()
def my_progress():

    user_id = int(get_jwt_identity())

    progress_records = Progress.query.filter_by(
        user_id=user_id
    ).all()

    progress_list = []

    for record in progress_records:

        lesson = db.session.get(Lesson, record.lesson_id)

        progress_list.append({
            "lesson_id": record.lesson_id,
            "lesson_name": lesson.title if lesson else None,
            "is_completed": record.is_completed,
            "completed_at": (
                record.completed_at.strftime("%Y-%m-%d %H:%M:%S")
                if record.completed_at else None
            )
        })

    return jsonify({
        "total_completed_lessons": sum(
            1 for p in progress_records if p.is_completed
        ),
        "progress": progress_list
    }), 200


# 3. View student course progress
@progress_bp.route('/my-course-progress', methods=['GET'])
@jwt_required()
def my_course_progress():

    user_id = int(get_jwt_identity())

    enrollments = Enrollment.query.filter(
        Enrollment.user_id == user_id,
        Enrollment.status.in_(['active', 'completed'])
    ).all()

    course_progress = []

    for enrollment in enrollments:

        course = db.session.get(Course, enrollment.course_id)

        if not course:
            continue

        total_lessons = Lesson.query.filter_by(
            course_id=course.id,
            is_published=True
        ).count()

        completed_lessons = (
            db.session.query(Progress)
            .join(Lesson, Progress.lesson_id == Lesson.id)
            .filter(
                Progress.user_id == user_id,
                Progress.is_completed == True,
                Lesson.course_id == course.id,
                Lesson.is_published == True
            )
            .count()
        )

        percentage = (
            round((completed_lessons / total_lessons) * 100, 2)
            if total_lessons > 0 else 0
        )

        course_progress.append({
            "course_id": course.id,
            "course_name": course.title,
            "total_lessons": total_lessons,
            "completed_lessons": completed_lessons,
            "progress_percentage": percentage,
            "course_status": enrollment.status
        })

    return jsonify({
        "courses": course_progress
    }), 200


# 4. Save video watch position
@progress_bp.route(
    '/lessons/<int:lesson_id>/watch-progress',
    methods=['PUT']
)
@jwt_required()
def save_watch_progress(lesson_id):

    user_id = int(get_jwt_identity())

    data = request.get_json() or {}

    position = data.get('last_position_seconds')

    if position is None:
        return jsonify({
            "message": "Video position is required"
        }), 400

    try:
        position = float(position)
    except (ValueError, TypeError):
        return jsonify({
            "message": "Invalid video position"
        }), 400

    if position < 0:
        return jsonify({
            "message": "Video position cannot be negative"
        }), 400

    lesson = db.session.get(Lesson, lesson_id)

    if not lesson:
        return jsonify({
            "message": "Lesson not found"
        }), 404

    enrollment = Enrollment.query.filter_by(
        user_id=user_id,
        course_id=lesson.course_id
    ).first()

    # Allow active and completed enrollments
    if not enrollment or enrollment.status not in ['active', 'completed']:
        return jsonify({
            "message": "Valid enrollment required"
        }), 403

    progress = Progress.query.filter_by(
        user_id=user_id,
        lesson_id=lesson_id
    ).first()

    if not progress:
        progress = Progress(
            user_id=user_id,
            lesson_id=lesson_id
        )
        db.session.add(progress)

    # Always update the latest video position
    progress.last_position_seconds = position
    progress.last_watched_at = datetime.utcnow()

    db.session.commit()

    return jsonify({
        "message": "Video progress saved successfully",
        "lesson_id": lesson_id,
        "last_position_seconds": progress.last_position_seconds
    }), 200


# 5. Get saved video position
@progress_bp.route(
    '/lessons/<int:lesson_id>/watch-progress',
    methods=['GET']
)
@jwt_required()
def get_watch_progress(lesson_id):

    user_id = int(get_jwt_identity())

    lesson = db.session.get(Lesson, lesson_id)

    if not lesson:
        return jsonify({
            "message": "Lesson not found"
        }), 404

    enrollment = Enrollment.query.filter_by(
        user_id=user_id,
        course_id=lesson.course_id
    ).first()

    if not enrollment:
        return jsonify({
            "message": "You are not enrolled in this course"
        }), 403

    progress = Progress.query.filter_by(
        user_id=user_id,
        lesson_id=lesson_id
    ).first()

    return jsonify({
        "lesson_id": lesson_id,
        "last_position_seconds": (
            progress.last_position_seconds if progress else 0
        ),
        "is_completed": (
            progress.is_completed if progress else False
        )
    }), 200