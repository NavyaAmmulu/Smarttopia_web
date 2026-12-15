import os
import uuid
from datetime import datetime

from flask import (
    Blueprint, request, jsonify,
    current_app, send_from_directory, url_for
)

from flask_jwt_extended import jwt_required, get_jwt_identity
from itsdangerous import URLSafeTimedSerializer, BadSignature
from werkzeug.utils import secure_filename

from extensions import db

from models.lesson import Lesson
from models.course import Course
from models.enrollment import Enrollment
from models.progress import Progress
from models.user import User
from models.university import University


lesson_bp = Blueprint('lesson', __name__)

ALLOWED_VIDEO_EXTENSIONS = {'mp4', 'webm', 'ogg', 'mov'}

VIDEO_LINK_MAX_AGE = 60 * 60 * 4


# =====================================
# HELPER FUNCTIONS
# =====================================

def get_current_user():

    user_id = int(get_jwt_identity())

    return db.session.get(User, user_id)


def can_manage_course(user, course):

    if not user or not course:
        return False

    # Admin and Super Admin can manage all courses
    if user.role in ['admin', 'super_admin']:
        return True

    # University can manage only its own courses
    if user.role == 'university':

        university = University.query.filter_by(
            user_id=user.id,
            is_active=True
        ).first()

        if not university:
            return False

        return course.university_id == university.id

    return False


def can_manage_lesson(user, lesson):

    if not user or not lesson:
        return False

    course = db.session.get(Course, lesson.course_id)

    return can_manage_course(user, course)



# =====================================
# VIDEO HELPERS
# =====================================

def allowed_video(filename):

    return (
        '.' in filename and
        filename.rsplit('.', 1)[1].lower() in ALLOWED_VIDEO_EXTENSIONS
    )


def _video_serializer():

    return URLSafeTimedSerializer(
        current_app.config["SECRET_KEY"],
        salt="lesson-video"
    )


def local_video_filename(video_url):

    if not video_url:
        return None

    path = video_url.split("?")[0]

    if "/api/videos/" in path:
        return path.rsplit("/", 1)[-1]

    return None


def signed_video_url(filename, user_id, lesson_id):

    token = _video_serializer().dumps({
        "filename": filename,
        "user_id": user_id,
        "lesson_id": lesson_id
    })

    return url_for(
        "lesson.serve_video",
        filename=filename,
        token=token,
        _external=True
    )


# =====================================
# CREATE LESSON
# Admin / Super Admin 
# =====================================

@lesson_bp.route(
    '/courses/<int:course_id>/lessons',
    methods=['POST']
)
@jwt_required()
def create_lesson(course_id):

    user = get_current_user()

    course = db.session.get(Course, course_id)

    if not course:
        return jsonify({
            "message": "Course not found"
        }), 404

    if not can_manage_course(user, course):
        return jsonify({
            "message": "You are not authorized to add lessons to this course"
        }), 403

    data = request.get_json() or {}

    if not data.get('title'):
        return jsonify({
            "message": "Lesson title is required"
        }), 400

    lesson = Lesson(
        course_id=course_id,
        title=data['title'],
        description=data.get('description'),
        content=data.get('content'),
        video_url=data.get('video_url'),
        duration=data.get('duration'),
        order=data.get('order', 1),
        is_published=(
            data.get('is_published', False)
            if user.role in ['admin', 'super_admin']
            else False
        )
    )

    db.session.add(lesson)
    db.session.commit()

    return jsonify({
        "message": "Lesson created successfully",
        "lesson_id": lesson.id,
        "course_id": course_id,
        "is_published": lesson.is_published
    }), 201


# =====================================
# GET COURSE LESSONS
# Admin / Enrolled Student /
# =====================================

@lesson_bp.route(
    '/courses/<int:course_id>/lessons',
    methods=['GET']
)
@jwt_required()
def get_course_lessons(course_id):

    user = get_current_user()

    if not user:
        return jsonify({
            "message": "User not found"
        }), 404

    course = db.session.get(Course, course_id)

    if not course:
        return jsonify({
            "message": "Course not found"
        }), 404

    is_course_owner = can_manage_course(user, course)


   
    # Student enrollment validation
    if not is_course_owner:

        if user.role != 'student':
            return jsonify({
                "message": "You are not authorized to view these lessons"
            }), 403

        enrolled = Enrollment.query.filter_by(
            user_id=user.id,
            course_id=course_id
        ).first()

        if not enrolled:
            return jsonify({
                "message": "Please enroll in this course to view its lessons."
            }), 403

    # Admin and course owner see all lessons
    if is_course_owner:

        lessons = Lesson.query.filter_by(
            course_id=course_id
        ).order_by(Lesson.order).all()

    # Students see published lessons only
    else:

        lessons = Lesson.query.filter_by(
            course_id=course_id,
            is_published=True
        ).order_by(Lesson.order).all()

    lesson_list = []

    for lesson in lessons:

        video_url = lesson.video_url

        filename = local_video_filename(video_url)

        # Generate signed links for students 
        if filename and not is_course_owner:

            video_url = signed_video_url(
                filename,
                user.id,
                lesson.id
            )

        lesson_list.append({
            "id": lesson.id,
            "course_id": lesson.course_id,
            "title": lesson.title,
            "description": lesson.description,
            "content": lesson.content,
            "video_url": video_url,
            "duration": lesson.duration,
            "order": lesson.order,
            "is_published": lesson.is_published
        })

    return jsonify({
        "course_id": course_id,
        "course_title": course.title,
        "lessons": lesson_list
    }), 200


# =====================================
# UPDATE LESSON
# Admin / Super Admin / Own Instructor
# =====================================

@lesson_bp.route(
    '/lessons/<int:lesson_id>',
    methods=['PUT']
)
@jwt_required()
def update_lesson(lesson_id):

    user = get_current_user()

    lesson = db.session.get(Lesson, lesson_id)

    if not lesson:
        return jsonify({
            "message": "Lesson not found"
        }), 404

    if not can_manage_lesson(user, lesson):
        return jsonify({
            "message": "You are not authorized to update this lesson"
        }), 403

    data = request.get_json() or {}

    lesson.title = data.get(
        'title',
        lesson.title
    )

    lesson.description = data.get(
        'description',
        lesson.description
    )

    lesson.content = data.get(
        'content',
        lesson.content
    )

    lesson.video_url = data.get(
        'video_url',
        lesson.video_url
    )

    lesson.duration = data.get(
        'duration',
        lesson.duration
    )

    lesson.order = data.get(
        'order',
        lesson.order
    )

    # Only Admin and Super Admin can publish lessons
    if user.role in ['admin', 'super_admin']:

        lesson.is_published = data.get(
            'is_published',
            lesson.is_published
        )

    db.session.commit()

    return jsonify({
        "message": "Lesson updated successfully",
        "is_published": lesson.is_published
    }), 200


# =====================================
# DELETE LESSON
# Admin / Super Admin 
# =====================================

@lesson_bp.route(
    '/lessons/<int:lesson_id>',
    methods=['DELETE']
)
@jwt_required()
def delete_lesson(lesson_id):

    user = get_current_user()

    lesson = db.session.get(Lesson, lesson_id)

    if not lesson:
        return jsonify({
            "message": "Lesson not found"
        }), 404

    if not can_manage_lesson(user, lesson):
        return jsonify({
            "message": "You are not authorized to delete this lesson"
        }), 403

    try:

        Progress.query.filter_by(
            lesson_id=lesson_id
        ).delete(synchronize_session=False)

        db.session.delete(lesson)

        db.session.commit()

        return jsonify({
            "message": "Lesson deleted successfully"
        }), 200

    except Exception as e:

        db.session.rollback()

        print("Lesson Delete Error:", str(e))

        return jsonify({
            "message": "Unable to delete lesson",
            "error": str(e)
        }), 500


# =====================================
# UPLOAD VIDEO
# Admin / Super Admin / 
# =====================================

@lesson_bp.route(
    '/lessons/<int:lesson_id>/upload-video',
    methods=['POST']
)
@jwt_required()
def upload_lesson_video(lesson_id):

    user = get_current_user()

    lesson = db.session.get(Lesson, lesson_id)

    if not lesson:
        return jsonify({
            "message": "Lesson not found"
        }), 404

    if not can_manage_lesson(user, lesson):
        return jsonify({
            "message": "You are not authorized to upload video for this lesson"
        }), 403

    if 'video' not in request.files:
        return jsonify({
            "message": "Please select a video file"
        }), 400

    file = request.files['video']

    if file.filename == '':
        return jsonify({
            "message": "No video selected"
        }), 400

    if not allowed_video(file.filename):
        return jsonify({
            "message": "Only MP4, WEBM, OGG and MOV videos are allowed"
        }), 400

    upload_folder = os.path.join(
        current_app.root_path,
        'uploads',
        'videos'
    )

    os.makedirs(upload_folder, exist_ok=True)

    original_name = secure_filename(file.filename)

    extension = original_name.rsplit('.', 1)[1].lower()

    filename = f"{uuid.uuid4().hex}.{extension}"

    file_path = os.path.join(
        upload_folder,
        filename
    )

    file.save(file_path)

    lesson.video_url = url_for(
        'lesson.serve_video',
        filename=filename
    )

    db.session.commit()

    return jsonify({
        "message": "Video uploaded successfully",
        "video_url": lesson.video_url
    }), 200


# =====================================
# SERVE UPLOADED VIDEOS
# Signed URL + Access Validation
# =====================================

@lesson_bp.route(
    '/videos/<filename>',
    methods=['GET']
)
def serve_video(filename):

    token = request.args.get("token", "")

    try:

        payload = _video_serializer().loads(
            token,
            max_age=VIDEO_LINK_MAX_AGE
        )

    except BadSignature:

        return jsonify({
            "message": "Video link is invalid or has expired. Reload the lesson page."
        }), 403

    if not isinstance(payload, dict):
        return jsonify({
            "message": "Invalid video link"
        }), 403

    if payload.get("filename") != filename:
        return jsonify({
            "message": "Access denied"
        }), 403

    user_id = payload.get("user_id")
    lesson_id = payload.get("lesson_id")

    user = db.session.get(User, user_id)
    lesson = db.session.get(Lesson, lesson_id)

    if not user or not lesson:
        return jsonify({
            "message": "Access denied"
        }), 403

    if local_video_filename(lesson.video_url) != filename:
        return jsonify({
            "message": "Invalid video"
        }), 403

    if not lesson.is_published:
        return jsonify({
            "message": "Lesson is unavailable"
        }), 403

    # Student validation
    elif user.role == 'student':

        enrolled = Enrollment.query.filter_by(
            user_id=user.id,
            course_id=lesson.course_id
        ).first()

        if not enrolled:
            return jsonify({
                "message": "Enrollment required"
            }), 403

    else:

        return jsonify({
            "message": "Access denied"
        }), 403

    upload_folder = os.path.join(
        current_app.root_path,
        'uploads',
        'videos'
    )

    return send_from_directory(
        upload_folder,
        filename
    )