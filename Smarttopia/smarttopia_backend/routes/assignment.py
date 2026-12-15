from flask import Blueprint, request, jsonify
from extensions import db

from models.assignment import Assignment, AssignmentSubmission
from models.course import Course
from models.enrollment import Enrollment
from models.user import User
from models.university import University
from models.lesson import Lesson

from datetime import datetime
from flask_jwt_extended import jwt_required, get_jwt_identity


assignment_bp = Blueprint('assignment', __name__)


# =====================================================
# COMMON HELPER FUNCTIONS
# =====================================================

def get_current_user():

    user_id = int(get_jwt_identity())

    return User.query.get(user_id)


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


def get_assignment_for_manager(assignment_id, user):

    assignment = Assignment.query.get(assignment_id)

    if not assignment:
        return None, None, (
            jsonify({"message": "Assignment not found"}), 404
        )

    course = Course.query.get(assignment.course_id)

    if not can_manage_course(user, course):
        return None, None, (
            jsonify({"message": "Access denied"}), 403
        )

    return assignment, course, None


def get_current_university(user):

    if not user or user.role != 'university':
        return None

    return University.query.filter_by(
        user_id=user.id,
        is_active=True
    ).first()


# =====================================================
# 1. CREATE ASSIGNMENT
# Super Admin / Admin / University
# =====================================================

@assignment_bp.route('/admin/assignments', methods=['POST'])
@jwt_required()
def create_assignment():

    data = request.get_json() or {}

    course_id = data.get('course_id')
    title = data.get('title')
    description = data.get('description')
    lesson_id = data.get('lesson_id')

    total_marks = data.get('total_marks', 100)
    passing_marks = data.get('passing_marks', 40)

    due_datetime = data.get('due_datetime')

    if not course_id or not title:
        return jsonify({
            "message": "Course ID and title are required"
        }), 400

    course = Course.query.get(course_id)

    if not course:
        return jsonify({
            "message": "Course not found"
        }), 404

    # Validate selected lesson belongs to the selected course
    if lesson_id:
        lesson = Lesson.query.get(lesson_id)

        if not lesson:
            return jsonify({
                "message": "Lesson not found"
            }), 404

        if lesson.course_id != int(course_id):
            return jsonify({
                "message": "Selected lesson does not belong to this course"
            }), 400

    user = get_current_user()

    if not can_manage_course(user, course):
        return jsonify({
            "message": "You do not have permission to create assignments for this course"
        }), 403

    try:

        total_marks = int(total_marks)
        passing_marks = int(passing_marks)

    except (ValueError, TypeError):

        return jsonify({
            "message": "Invalid marks"
        }), 400

    if total_marks <= 0 or passing_marks < 0 or passing_marks > total_marks:

        return jsonify({
            "message": "Invalid marks"
        }), 400

    try:

        parsed_due_datetime = None

        if due_datetime:

            parsed_due_datetime = datetime.strptime(
                due_datetime,
                "%Y-%m-%d %H:%M:%S"
            )

        assignment = Assignment(
            course_id=course_id,
            lesson_id=lesson_id,
            title=title,
            description=description,
            total_marks=total_marks,
            passing_marks=passing_marks,
            due_datetime=parsed_due_datetime
        )

        db.session.add(assignment)
        db.session.commit()

        return jsonify({
            "message": "Assignment created successfully",
            "assignment_id": assignment.id
        }), 201

    except ValueError:

        return jsonify({
            "message": "Invalid due_datetime format. Use YYYY-MM-DD HH:MM:SS"
        }), 400

    except Exception as e:

        db.session.rollback()

        return jsonify({
            "message": str(e)
        }), 500


# =====================================================
# 2. GET ALL ASSIGNMENTS
# Super Admin / Admin / University
# =====================================================

@assignment_bp.route('/admin/assignments', methods=['GET'])
@jwt_required()
def get_all_assignments():

    user = get_current_user()

    if not user or user.role not in [
        'admin',
        'super_admin',
        'university'
    ]:

        return jsonify({
            "message": "Access denied"
        }), 403

    query = Assignment.query

    if user.role == 'university':

        university = get_current_university(user)

        if not university:

            return jsonify({
                "message": "University not found"
            }), 404

        query = query.join(
            Course,
            Assignment.course_id == Course.id
        ).filter(
            Course.university_id == university.id
        )

    assignments = query.order_by(
        Assignment.created_at.desc()
    ).all()

    assignment_list = []

    for assignment in assignments:

        lesson = Lesson.query.get(
            assignment.lesson_id
        ) if assignment.lesson_id else None

        assignment_list.append({

            "id": assignment.id,

            "course_id": assignment.course_id,

            "lesson_id": assignment.lesson_id,

            "lesson_title": lesson.title if lesson else None,

            "title": assignment.title,

            "description": assignment.description,

            "total_marks": assignment.total_marks,

            "passing_marks": assignment.passing_marks,

            "due_datetime": (
                assignment.due_datetime.strftime(
                    "%Y-%m-%d %H:%M:%S"
                )
                if assignment.due_datetime else None
            ),

            "is_published": assignment.is_published,

            "created_at": (
                assignment.created_at.strftime(
                    "%Y-%m-%d %H:%M:%S"
                )
                if assignment.created_at else None
            )

        })

    return jsonify({

        "assignments": assignment_list,

        "total_assignments": len(assignment_list)

    }), 200


# =====================================================
# 3. PUBLISH / UNPUBLISH ASSIGNMENT
# =====================================================

@assignment_bp.route(
    '/admin/assignments/<int:assignment_id>/publish',
    methods=['PUT']
)
@jwt_required()
def toggle_assignment_publish(assignment_id):

    user = get_current_user()

    assignment, course, error = get_assignment_for_manager(
        assignment_id,
        user
    )

    if error:
        return error

    assignment.is_published = not assignment.is_published

    db.session.commit()

    return jsonify({

        "message": (
            "Assignment published successfully"
            if assignment.is_published
            else "Assignment unpublished successfully"
        ),

        "assignment_id": assignment.id,

        "is_published": assignment.is_published

    }), 200


# =====================================================
# 4. STUDENT GET COURSE ASSIGNMENTS
# =====================================================

@assignment_bp.route(
    '/courses/<int:course_id>/assignments',
    methods=['GET']
)
@jwt_required()
def get_course_assignments(course_id):

    user_id = int(get_jwt_identity())

    enrollment = Enrollment.query.filter_by(
        user_id=user_id,
        course_id=course_id
    ).first()

    if not enrollment:

        return jsonify({
            "message": "Please enroll in this course"
        }), 403

    assignments = Assignment.query.filter_by(

        course_id=course_id,

        is_published=True

    ).order_by(
        Assignment.created_at.desc()
    ).all()

    assignment_list = []

    for assignment in assignments:

        lesson = Lesson.query.get(
            assignment.lesson_id
        ) if assignment.lesson_id else None

        assignment_list.append({

            "id": assignment.id,

            "lesson_id": assignment.lesson_id,

            "lesson_title": lesson.title if lesson else None,

            "title": assignment.title,

            "description": assignment.description,

            "total_marks": assignment.total_marks,

            "passing_marks": assignment.passing_marks,

            "due_datetime": (
                assignment.due_datetime.strftime(
                    "%Y-%m-%d %H:%M:%S"
                )
                if assignment.due_datetime else None
            )

        })

    return jsonify({

        "assignments": assignment_list,

        "total_assignments": len(assignment_list)

    }), 200


# =====================================================
# 5. STUDENT SUBMIT ASSIGNMENT
# =====================================================

@assignment_bp.route(
    '/assignments/<int:assignment_id>/submit',
    methods=['POST']
)
@jwt_required()
def submit_assignment(assignment_id):

    user_id = int(get_jwt_identity())

    data = request.get_json() or {}

    assignment = Assignment.query.get(assignment_id)

    if not assignment or not assignment.is_published:

        return jsonify({
            "message": "Assignment not found"
        }), 404

    enrollment = Enrollment.query.filter_by(

        user_id=user_id,

        course_id=assignment.course_id

    ).first()

    if not enrollment:

        return jsonify({
            "message": "Please enroll in this course"
        }), 403

    if assignment.due_datetime and datetime.now() > assignment.due_datetime:

        return jsonify({
            "message": "Assignment submission deadline has passed"
        }), 400

    submission_text = data.get('submission_text')

    file_path = data.get('file_path')

    if not submission_text and not file_path:

        return jsonify({
            "message": "Submission text or file is required"
        }), 400

    existing_submission = AssignmentSubmission.query.filter_by(

        assignment_id=assignment_id,

        user_id=user_id

    ).first()

    if existing_submission:

        return jsonify({
            "message": "Assignment already submitted"
        }), 409

    submission = AssignmentSubmission(

        assignment_id=assignment_id,

        user_id=user_id,

        submission_text=submission_text,

        file_path=file_path,

        status='Submitted'

    )

    db.session.add(submission)

    db.session.commit()

    return jsonify({

        "message": "Assignment submitted successfully",

        "submission_id": submission.id,

        "status": submission.status

    }), 201


# =====================================================
# 6. STUDENT GET MY ASSIGNMENT SUBMISSIONS
# =====================================================

@assignment_bp.route(
    '/my-assignment-submissions',
    methods=['GET']
)
@jwt_required()
def get_my_assignment_submissions():

    user_id = int(get_jwt_identity())

    submissions = AssignmentSubmission.query.filter_by(

        user_id=user_id

    ).order_by(
        AssignmentSubmission.submitted_at.desc()
    ).all()

    submission_list = []

    for submission in submissions:

        assignment = Assignment.query.get(
            submission.assignment_id
        )

        submission_list.append({

            "submission_id": submission.id,

            "assignment_id": submission.assignment_id,

            "assignment_title": (
                assignment.title if assignment else None
            ),

            "submission_text": submission.submission_text,

            "file_path": submission.file_path,

            "marks_obtained": submission.marks_obtained,

            "feedback": submission.feedback,

            "status": submission.status,

            "submitted_at": (
                submission.submitted_at.strftime(
                    "%Y-%m-%d %H:%M:%S"
                )
                if submission.submitted_at else None
            )

        })

    return jsonify({

        "submissions": submission_list,

        "total_submissions": len(submission_list)

    }), 200


# =====================================================
# 7. ADMIN / UNIVERSITY VIEW ASSIGNMENT SUBMISSIONS
# =====================================================

@assignment_bp.route(
    '/admin/assignment-submissions',
    methods=['GET']
)
@jwt_required()
def get_all_assignment_submissions():

    user = get_current_user()

    if not user or user.role not in [
        'admin',
        'super_admin',
        'university'
    ]:

        return jsonify({
            "message": "Access denied"
        }), 403

    query = AssignmentSubmission.query.join(
        Assignment,
        AssignmentSubmission.assignment_id == Assignment.id
    ).join(
        Course,
        Assignment.course_id == Course.id
    )

    if user.role == 'university':

        university = get_current_university(user)

        if not university:

            return jsonify({
                "message": "University not found"
            }), 404

        query = query.filter(
            Course.university_id == university.id
        )

    submissions = query.order_by(
        AssignmentSubmission.submitted_at.desc()
    ).all()

    submission_list = []

    for submission in submissions:

        assignment = Assignment.query.get(
            submission.assignment_id
        )

        student = User.query.get(
            submission.user_id
        )

        submission_list.append({

            "submission_id": submission.id,

            "assignment_id": submission.assignment_id,

            "assignment_title": (
                assignment.title if assignment else None
            ),

            "student_id": submission.user_id,

            "student_name": (
                student.name if student else None
            ),

            "student_email": (
                student.email if student else None
            ),

            "submission_text": submission.submission_text,

            "file_path": submission.file_path,

            "marks_obtained": submission.marks_obtained,

            "feedback": submission.feedback,

            "status": submission.status,

            "submitted_at": (
                submission.submitted_at.strftime(
                    "%Y-%m-%d %H:%M:%S"
                )
                if submission.submitted_at else None
            )

        })

    return jsonify({

        "submissions": submission_list,

        "total_submissions": len(submission_list)

    }), 200


# =====================================================
# 8. ADMIN / UNIVERSITY GRADE ASSIGNMENT
# =====================================================

@assignment_bp.route(
    '/admin/assignment-submissions/<int:submission_id>/grade',
    methods=['PUT']
)
@jwt_required()
def grade_assignment(submission_id):

    user = get_current_user()

    submission = AssignmentSubmission.query.get(
        submission_id
    )

    if not submission:

        return jsonify({
            "message": "Submission not found"
        }), 404

    assignment = Assignment.query.get(
        submission.assignment_id
    )

    if not assignment:

        return jsonify({
            "message": "Assignment not found"
        }), 404

    course = Course.query.get(
        assignment.course_id
    )

    if not can_manage_course(user, course):

        return jsonify({
            "message": "Access denied"
        }), 403

    data = request.get_json() or {}

    marks_obtained = data.get('marks_obtained')

    feedback = data.get('feedback', '')

    if marks_obtained is None:

        return jsonify({
            "message": "Marks are required"
        }), 400

    try:

        marks_obtained = int(marks_obtained)

    except (ValueError, TypeError):

        return jsonify({
            "message": "Marks must be a valid number"
        }), 400

    if marks_obtained < 0 or marks_obtained > assignment.total_marks:

        return jsonify({

            "message": (
                f"Marks must be between 0 and {assignment.total_marks}"
            )

        }), 400

    submission.marks_obtained = marks_obtained

    submission.feedback = feedback

    submission.status = 'Graded'

    submission.graded_at = datetime.utcnow()

    db.session.commit()

    return jsonify({

        "message": "Assignment graded successfully",

        "submission_id": submission.id,

        "marks_obtained": submission.marks_obtained,

        "total_marks": assignment.total_marks,

        "feedback": submission.feedback,

        "status": submission.status

    }), 200


# =====================================================
# 9. UPDATE ASSIGNMENT
# =====================================================

@assignment_bp.route(
    '/admin/assignments/<int:assignment_id>',
    methods=['PUT']
)
@jwt_required()
def update_assignment(assignment_id):

    user = get_current_user()

    assignment, course, error = get_assignment_for_manager(
        assignment_id,
        user
    )

    if error:
        return error

    data = request.get_json() or {}

    title = data.get(
        'title',
        assignment.title
    )

    total_marks = data.get(
        'total_marks',
        assignment.total_marks
    )

    passing_marks = data.get(
        'passing_marks',
        assignment.passing_marks
    )

    if not title or not str(title).strip():

        return jsonify({
            "message": "Title is required"
        }), 400

    try:

        total_marks = int(total_marks)

        passing_marks = int(passing_marks)

    except (ValueError, TypeError):

        return jsonify({
            "message": "Marks must be valid numbers"
        }), 400

    if total_marks <= 0 or passing_marks < 0 or passing_marks > total_marks:

        return jsonify({
            "message": "Invalid marks"
        }), 400

    due_datetime = assignment.due_datetime

    if 'due_datetime' in data:

        try:

            due_datetime = (

                datetime.strptime(
                    data['due_datetime'],
                    "%Y-%m-%d %H:%M:%S"
                )

                if data['due_datetime']

                else None

            )

        except ValueError:

            return jsonify({
                "message": "Invalid date format. Use YYYY-MM-DD HH:MM:SS"
            }), 400
            # Update lesson assignment if lesson_id is provided
    if 'lesson_id' in data:

        lesson_id = data.get('lesson_id')

        if lesson_id:
            lesson = Lesson.query.get(lesson_id)

            if not lesson:
                return jsonify({
                    "message": "Lesson not found"
                }), 404

            if lesson.course_id != assignment.course_id:
                return jsonify({
                    "message": "Selected lesson does not belong to this course"
                }), 400

            assignment.lesson_id = lesson_id

        else:
            assignment.lesson_id = None

    assignment.title = title.strip()

    assignment.description = data.get(
        'description',
        assignment.description
    )

    assignment.total_marks = total_marks

    assignment.passing_marks = passing_marks

    assignment.due_datetime = due_datetime

    db.session.commit()

    return jsonify({

        "message": "Assignment updated successfully",

        "assignment_id": assignment.id

    }), 200


# =====================================================
# 10. DELETE ASSIGNMENT
# =====================================================

@assignment_bp.route(
    '/admin/assignments/<int:assignment_id>',
    methods=['DELETE']
)
@jwt_required()
def delete_assignment(assignment_id):

    user = get_current_user()

    assignment, course, error = get_assignment_for_manager(
        assignment_id,
        user
    )

    if error:
        return error

    # Delete related submissions first
    AssignmentSubmission.query.filter_by(
        assignment_id=assignment_id
    ).delete()

    db.session.delete(assignment)

    db.session.commit()

    return jsonify({

        "message": "Assignment deleted successfully",

        "assignment_id": assignment_id

    }), 200