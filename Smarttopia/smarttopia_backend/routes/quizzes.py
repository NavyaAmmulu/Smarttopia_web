from flask import Blueprint, request, jsonify
from extensions import db

from models.lesson import Lesson
from models.course import Course
from models.quiz import (
    Quiz,
    Question,
    QuizOption,
    QuizAttempt,
    QuizAnswer,
    QuizAttemptQuestion
)
from models.enrollment import Enrollment
from models.user import User
from models.university import University

from flask_jwt_extended import jwt_required, get_jwt_identity

from datetime import datetime, timedelta
from zoneinfo import ZoneInfo
import random


quiz_bp = Blueprint('quiz', __name__)


# =========================================================
# HELPER FUNCTIONS
# =========================================================

def get_current_user():

    user_id = get_jwt_identity()

    try:
        user_id = int(user_id)
    except (ValueError, TypeError):
        return None

    return db.session.get(User, user_id)


def can_manage_course(user, course):

    if not user or not course:
        return False

    if user.role in ['admin', 'super_admin']:
        return True

    if user.role == 'university':

        university = University.query.filter_by(
            user_id=user.id,
            is_active=True
        ).first()

        if not university:
            return False

        return course.university_id == university.id

    return False


def get_quiz_for_manager(quiz_id, user):

    quiz = db.session.get(Quiz, quiz_id)

    if not quiz:
        return None, None

    course = db.session.get(Course, quiz.course_id)

    if not can_manage_course(user, course):
        return None, None

    return quiz, course


def get_latest_attempt(quiz_id, user_id):

    return QuizAttempt.query.filter_by(
        quiz_id=quiz_id,
        user_id=user_id
    ).order_by(
        QuizAttempt.started_at.desc(),
        QuizAttempt.id.desc()
    ).first()


def get_current_ist_time():

    return datetime.now(
        ZoneInfo("Asia/Kolkata")
    ).replace(tzinfo=None)


def expire_attempt_if_needed(attempt, quiz):

    if not attempt or attempt.status != 'In Progress':
        return False

    elapsed = datetime.utcnow() - attempt.started_at

    allowed_duration = timedelta(
        minutes=quiz.duration_minutes
    )

    if elapsed >= allowed_duration:

        attempt.status = 'Expired'
        attempt.submitted_at = datetime.utcnow()

        return True

    return False


def quiz_availability_status(quiz):

    current_time = get_current_ist_time()

    if not quiz.start_datetime or not quiz.end_datetime:
        return "Not Scheduled"

    if current_time < quiz.start_datetime:
        return "Upcoming"

    if current_time <= quiz.end_datetime:
        return "Available"

    return "Closed"


# =========================================================
# 1. CREATE QUIZ
# =========================================================

@quiz_bp.route('/admin/quizzes', methods=['POST'])
@jwt_required()
def create_quiz():

    user = get_current_user()

    if not user:
        return jsonify({
            "message": "User not found"
        }), 404

    if user.role not in ['admin', 'super_admin', 'university']:
        return jsonify({
            "message": "Access denied"
        }), 403

    data = request.get_json() or {}

    course_id = data.get('course_id')
    title = data.get('title')
    description = data.get('description', '')

    duration_minutes = data.get('duration_minutes', 30)
    passing_marks = data.get('passing_marks', 0)

    start_datetime = data.get('start_datetime')
    end_datetime = data.get('end_datetime')

    questions = data.get('questions', [])

    placement_type = data.get(
        'placement_type',
        'course_end'
    )

    after_lesson_id = data.get('after_lesson_id')

    questions_per_attempt = data.get(
        'questions_per_attempt',
        0
    )

    randomize_questions = data.get(
        'randomize_questions',
        True
    )

    # -----------------------------------------------------
    # Basic validation
    # -----------------------------------------------------

    if not course_id or not title:
        return jsonify({
            "message": "Course ID and quiz title are required"
        }), 400

    if not isinstance(title, str) or not title.strip():
        return jsonify({
            "message": "Valid quiz title is required"
        }), 400

    if not isinstance(questions, list) or not questions:
        return jsonify({
            "message": "At least one question is required"
        }), 400

    try:

        course_id = int(course_id)
        duration_minutes = int(duration_minutes)
        passing_marks = float(passing_marks)
        questions_per_attempt = int(questions_per_attempt)

    except (ValueError, TypeError):

        return jsonify({
            "message": "Invalid course ID, duration, passing marks or question count"
        }), 400

    if duration_minutes <= 0:
        return jsonify({
            "message": "Duration must be greater than zero"
        }), 400

    if passing_marks < 0:
        return jsonify({
            "message": "Passing marks cannot be negative"
        }), 400

    if questions_per_attempt < 0:
        return jsonify({
            "message": "Questions per attempt cannot be negative"
        }), 400

    if questions_per_attempt > len(questions):
        return jsonify({
            "message": "Questions per attempt cannot exceed total questions"
        }), 400

    if not isinstance(randomize_questions, bool):
        return jsonify({
            "message": "Randomize questions must be true or false"
        }), 400

    # -----------------------------------------------------
    # Schedule validation
    # -----------------------------------------------------

    if not start_datetime or not end_datetime:
        return jsonify({
            "message": "Quiz start date/time and end date/time are required"
        }), 400

    try:

        start_datetime = datetime.strptime(
            start_datetime,
            "%Y-%m-%d %H:%M:%S"
        )

        end_datetime = datetime.strptime(
            end_datetime,
            "%Y-%m-%d %H:%M:%S"
        )

    except (ValueError, TypeError):

        return jsonify({
            "message": "Invalid date format. Use YYYY-MM-DD HH:MM:SS"
        }), 400

    if start_datetime >= end_datetime:
        return jsonify({
            "message": "End date/time must be after start date/time"
        }), 400

    # -----------------------------------------------------
    # Course permission
    # -----------------------------------------------------

    course = db.session.get(Course, course_id)

    if not course:
        return jsonify({
            "message": "Course not found"
        }), 404

    if not can_manage_course(user, course):
        return jsonify({
            "message": "You are not authorized to manage this course"
        }), 403

    # -----------------------------------------------------
    # Quiz placement validation
    # -----------------------------------------------------

    if placement_type not in ['after_lesson', 'course_end']:
        return jsonify({
            "message": "Invalid quiz placement type"
        }), 400

    if placement_type == 'after_lesson':

        if not after_lesson_id:
            return jsonify({
                "message": "Please select a lesson for quiz placement"
            }), 400

        try:
            after_lesson_id = int(after_lesson_id)

        except (ValueError, TypeError):
            return jsonify({
                "message": "Invalid lesson ID"
            }), 400

        lesson = db.session.get(
            Lesson,
            after_lesson_id
        )

        if not lesson or lesson.course_id != course_id:
            return jsonify({
                "message": "Selected lesson does not belong to this course"
            }), 400

    else:
        after_lesson_id = None

    # -----------------------------------------------------
    # Validate and prepare questions
    # -----------------------------------------------------

    prepared_questions = []
    total_marks = 0

    try:

        for question_data in questions:

            if not isinstance(question_data, dict):
                return jsonify({
                    "message": "Invalid question data"
                }), 400

            question_text = question_data.get('question_text')
            marks = question_data.get('marks', 1)
            options = question_data.get('options', [])

            if not isinstance(question_text, str) or not question_text.strip():
                return jsonify({
                    "message": "Every question must have valid question text"
                }), 400

            try:
                marks = float(marks)

            except (ValueError, TypeError):
                return jsonify({
                    "message": "Invalid question marks"
                }), 400

            if marks <= 0:
                return jsonify({
                    "message": "Question marks must be greater than zero"
                }), 400

            if not isinstance(options, list) or len(options) < 2:
                return jsonify({
                    "message": "Each question needs at least two options"
                }), 400

            correct_count = 0
            prepared_options = []

            for option_data in options:

                if not isinstance(option_data, dict):
                    return jsonify({
                        "message": "Invalid option data"
                    }), 400

                option_text = option_data.get('option_text')

                if not isinstance(option_text, str) or not option_text.strip():
                    return jsonify({
                        "message": "Every option must have option text"
                    }), 400

                is_correct = option_data.get(
                    'is_correct',
                    False
                )

                if not isinstance(is_correct, bool):
                    return jsonify({
                        "message": "Option correctness must be true or false"
                    }), 400

                if is_correct:
                    correct_count += 1

                prepared_options.append({
                    "option_text": option_text.strip(),
                    "is_correct": is_correct
                })

            if correct_count != 1:
                return jsonify({
                    "message": "Each question must have exactly one correct option"
                }), 400

            prepared_questions.append({
                "question_text": question_text.strip(),
                "marks": marks,
                "options": prepared_options
            })

            total_marks += marks

    except Exception as e:

        return jsonify({
            "message": "Question validation failed",
            "error": str(e)
        }), 400

    if passing_marks > total_marks:
        return jsonify({
            "message": "Passing marks cannot exceed total marks"
        }), 400

    # -----------------------------------------------------
    # Validate passing marks for random question selection
    # -----------------------------------------------------

    if questions_per_attempt > 0:

        selected_count = questions_per_attempt

    else:
        selected_count = len(prepared_questions)

    if randomize_questions:

        smallest_marks = sorted(
            item['marks'] for item in prepared_questions
        )

        minimum_attempt_marks = sum(
            smallest_marks[:selected_count]
        )

        if passing_marks > minimum_attempt_marks:
            return jsonify({
                "message": "Passing marks are too high for the selected question count. Reduce passing marks or increase questions per attempt."
            }), 400

    # -----------------------------------------------------
    # Create quiz and questions
    # -----------------------------------------------------

    try:

        quiz = Quiz(
            course_id=course_id,
            title=title.strip(),
            description=description,
            duration_minutes=duration_minutes,
            passing_marks=passing_marks,
            questions_per_attempt=questions_per_attempt,
            randomize_questions=randomize_questions,
            start_datetime=start_datetime,
            end_datetime=end_datetime,
            placement_type=placement_type,
            after_lesson_id=after_lesson_id
        )

        db.session.add(quiz)
        db.session.flush()

        for question_data in prepared_questions:

            question = Question(
                quiz_id=quiz.id,
                question_text=question_data['question_text'],
                marks=question_data['marks']
            )

            db.session.add(question)
            db.session.flush()

            for option_data in question_data['options']:

                option = QuizOption(
                    question_id=question.id,
                    option_text=option_data['option_text'],
                    is_correct=option_data['is_correct']
                )

                db.session.add(option)

        quiz.total_marks = total_marks

        db.session.commit()

        return jsonify({

            "message": "Quiz created successfully",
            "quiz_id": quiz.id,
            "title": quiz.title,
            "course_id": quiz.course_id,
            "placement_type": quiz.placement_type,
            "after_lesson_id": quiz.after_lesson_id,
            "total_marks": quiz.total_marks,
            "passing_marks": quiz.passing_marks,
            "questions_per_attempt": quiz.questions_per_attempt,
            "randomize_questions": quiz.randomize_questions,

            "start_datetime": quiz.start_datetime.strftime(
                "%Y-%m-%d %H:%M:%S"
            ),

            "end_datetime": quiz.end_datetime.strftime(
                "%Y-%m-%d %H:%M:%S"
            )

        }), 201

    except Exception as e:

        db.session.rollback()

        return jsonify({
            "message": "Quiz creation failed",
            "error": str(e)
        }), 500


# =========================================================
# 2. GET ALL QUIZZES - ADMIN / UNIVERSITY
# =========================================================

@quiz_bp.route('/admin/quizzes', methods=['GET'])
@jwt_required()
def get_all_quizzes():

    user = get_current_user()

    if not user:
        return jsonify({
            "message": "User not found"
        }), 404

    if user.role not in ['admin', 'super_admin', 'university']:
        return jsonify({
            "message": "Access denied"
        }), 403

    quizzes = Quiz.query.order_by(
        Quiz.created_at.desc()
    ).all()

    if user.role == 'university':

        university = University.query.filter_by(
            user_id=user.id,
            is_active=True
        ).first()

        if not university:
            return jsonify({
                "message": "University account not found"
            }), 404

        course_ids = [
            course.id
            for course in Course.query.filter_by(
                university_id=university.id
            ).all()
        ]

        quizzes = [
            quiz for quiz in quizzes
            if quiz.course_id in course_ids
        ]

    quiz_list = []

    for quiz in quizzes:

        question_count = Question.query.filter_by(
            quiz_id=quiz.id
        ).count()

        lesson = None

        if quiz.after_lesson_id:
            lesson = db.session.get(
                Lesson,
                quiz.after_lesson_id
            )

        quiz_list.append({

            "id": quiz.id,
            "course_id": quiz.course_id,
            "title": quiz.title,
            "description": quiz.description,
            "duration_minutes": quiz.duration_minutes,
            "total_marks": quiz.total_marks,
            "passing_marks": quiz.passing_marks,

            "questions_per_attempt": quiz.questions_per_attempt,
            "randomize_questions": quiz.randomize_questions,

            "placement_type": quiz.placement_type,
            "after_lesson_id": quiz.after_lesson_id,

            "after_lesson_title": (
                lesson.title if lesson else None
            ),

            "start_datetime": (
                quiz.start_datetime.strftime("%Y-%m-%d %H:%M:%S")
                if quiz.start_datetime else None
            ),

            "end_datetime": (
                quiz.end_datetime.strftime("%Y-%m-%d %H:%M:%S")
                if quiz.end_datetime else None
            ),

            "is_published": quiz.is_published,
            "question_count": question_count,

            "created_at": (
                quiz.created_at.strftime("%Y-%m-%d %H:%M:%S")
                if quiz.created_at else None
            )

        })

    return jsonify({
        "quizzes": quiz_list,
        "total_quizzes": len(quiz_list)
    }), 200


# =========================================================
# 3. PUBLISH / UNPUBLISH QUIZ
# =========================================================

@quiz_bp.route('/admin/quizzes/<int:quiz_id>/publish', methods=['PUT'])
@jwt_required()
def toggle_quiz_publish(quiz_id):

    user = get_current_user()

    if not user:
        return jsonify({
            "message": "User not found"
        }), 404

    quiz, course = get_quiz_for_manager(
        quiz_id,
        user
    )

    if not quiz:
        return jsonify({
            "message": "Quiz not found or access denied"
        }), 404

    quiz.is_published = not quiz.is_published

    db.session.commit()

    return jsonify({

        "message": (
            "Quiz published successfully"
            if quiz.is_published
            else "Quiz unpublished successfully"
        ),

        "quiz_id": quiz.id,
        "is_published": quiz.is_published

    }), 200


# =========================================================
# 4. EDIT QUIZ
# =========================================================

@quiz_bp.route('/admin/quizzes/<int:quiz_id>', methods=['PUT'])
@jwt_required()
def update_quiz(quiz_id):

    user = get_current_user()

    if not user:
        return jsonify({
            "message": "User not found"
        }), 404

    quiz, course = get_quiz_for_manager(
        quiz_id,
        user
    )

    if not quiz:
        return jsonify({
            "message": "Quiz not found or access denied"
        }), 404

    data = request.get_json() or {}

    try:

        if 'questions' in data:

            existing_attempt = QuizAttempt.query.filter_by(
                quiz_id=quiz.id
            ).first()

            if existing_attempt:
                return jsonify({
                    "message": "Questions cannot be edited because students have already attempted this quiz."
                }), 409

            return jsonify({
                "message": "Question editing is not enabled in this API. You can edit quiz details only."
            }), 400

        if 'title' in data:

            if not isinstance(data['title'], str) or not data['title'].strip():
                return jsonify({
                    "message": "Quiz title cannot be empty"
                }), 400

            quiz.title = data['title'].strip()

        if 'description' in data:
            quiz.description = data['description']

        if 'duration_minutes' in data:

            duration = int(data['duration_minutes'])

            if duration <= 0:
                return jsonify({
                    "message": "Duration must be greater than zero"
                }), 400

            quiz.duration_minutes = duration

        if 'passing_marks' in data:

            passing_marks = float(data['passing_marks'])

            if passing_marks < 0:
                return jsonify({
                    "message": "Passing marks cannot be negative"
                }), 400

            if passing_marks > quiz.total_marks:
                return jsonify({
                    "message": "Passing marks cannot exceed total marks"
                }), 400

            quiz.passing_marks = passing_marks

        if 'questions_per_attempt' in data:

            existing_attempt = QuizAttempt.query.filter_by(
                quiz_id=quiz.id
            ).first()

            if existing_attempt:
                return jsonify({
                    "message": "Question settings cannot be changed after students have attempted this quiz."
                }), 409

            questions_per_attempt = int(
                data['questions_per_attempt']
            )

            question_count = Question.query.filter_by(
                quiz_id=quiz.id
            ).count()

            if questions_per_attempt < 0 or questions_per_attempt > question_count:
                return jsonify({
                    "message": "Invalid questions per attempt"
                }), 400

            quiz.questions_per_attempt = questions_per_attempt

        if 'randomize_questions' in data:

            existing_attempt = QuizAttempt.query.filter_by(
                quiz_id=quiz.id
            ).first()

            if existing_attempt:
                return jsonify({
                    "message": "Question settings cannot be changed after students have attempted this quiz."
                }), 409

            if not isinstance(data['randomize_questions'], bool):
                return jsonify({
                    "message": "Randomize questions must be true or false"
                }), 400

            quiz.randomize_questions = data['randomize_questions']

        if 'start_datetime' in data:

            quiz.start_datetime = datetime.strptime(
                data['start_datetime'],
                "%Y-%m-%d %H:%M:%S"
            )

        if 'end_datetime' in data:

            quiz.end_datetime = datetime.strptime(
                data['end_datetime'],
                "%Y-%m-%d %H:%M:%S"
            )

        if (
            quiz.start_datetime
            and quiz.end_datetime
            and quiz.start_datetime >= quiz.end_datetime
        ):
            return jsonify({
                "message": "End date/time must be after start date/time"
            }), 400

        db.session.commit()

        return jsonify({

            "message": "Quiz updated successfully",
            "quiz_id": quiz.id,
            "title": quiz.title,
            "description": quiz.description,
            "duration_minutes": quiz.duration_minutes,
            "total_marks": quiz.total_marks,
            "passing_marks": quiz.passing_marks,
            "questions_per_attempt": quiz.questions_per_attempt,
            "randomize_questions": quiz.randomize_questions,

            "start_datetime": (
                quiz.start_datetime.strftime("%Y-%m-%d %H:%M:%S")
                if quiz.start_datetime else None
            ),

            "end_datetime": (
                quiz.end_datetime.strftime("%Y-%m-%d %H:%M:%S")
                if quiz.end_datetime else None
            )

        }), 200

    except (ValueError, TypeError):

        db.session.rollback()

        return jsonify({
            "message": "Invalid quiz details or date format"
        }), 400

    except Exception as e:

        db.session.rollback()

        return jsonify({
            "message": "Quiz update failed",
            "error": str(e)
        }), 500


# =========================================================
# 5. DELETE QUIZ
# =========================================================

@quiz_bp.route('/admin/quizzes/<int:quiz_id>', methods=['DELETE'])
@jwt_required()
def delete_quiz(quiz_id):

    user = get_current_user()

    if not user:
        return jsonify({
            "message": "User not found"
        }), 404

    quiz, course = get_quiz_for_manager(
        quiz_id,
        user
    )

    if not quiz:
        return jsonify({
            "message": "Quiz not found or access denied"
        }), 404

    try:

        existing_attempt = QuizAttempt.query.filter_by(
            quiz_id=quiz.id
        ).first()

        if existing_attempt:
            return jsonify({
                "message": "This quiz cannot be deleted because students have already attempted it."
            }), 409

        questions = Question.query.filter_by(
            quiz_id=quiz.id
        ).all()

        for question in questions:

            QuizOption.query.filter_by(
                question_id=question.id
            ).delete(synchronize_session=False)

            db.session.delete(question)

        db.session.delete(quiz)

        db.session.commit()

        return jsonify({
            "message": "Quiz deleted successfully",
            "quiz_id": quiz_id
        }), 200

    except Exception as e:

        db.session.rollback()

        return jsonify({
            "message": "Quiz deletion failed",
            "error": str(e)
        }), 500


# =========================================================
# 6. STUDENT GET PUBLISHED QUIZZES
# =========================================================

@quiz_bp.route('/courses/<int:course_id>/quizzes', methods=['GET'])
@jwt_required()
def get_course_quizzes(course_id):

    user = get_current_user()

    if not user:
        return jsonify({
            "message": "User not found"
        }), 404

    if user.role != 'student':
        return jsonify({
            "message": "Access denied"
        }), 403

    enrollment = Enrollment.query.filter_by(
        user_id=user.id,
        course_id=course_id
    ).first()

    if not enrollment:
        return jsonify({
            "message": "Please enroll in this course first"
        }), 403

    quizzes = Quiz.query.filter_by(
        course_id=course_id,
        is_published=True
    ).order_by(
        Quiz.created_at.desc()
    ).all()

    quiz_list = []

    for quiz in quizzes:

        question_count = Question.query.filter_by(
            quiz_id=quiz.id
        ).count()

        attempt = get_latest_attempt(
            quiz.id,
            user.id
        )

        if attempt and expire_attempt_if_needed(attempt, quiz):
            db.session.commit()

        availability_status = quiz_availability_status(quiz)

        attempt_status = (
            attempt.status if attempt else "Not Attempted"
        )

        # Allow a new attempt after previous attempt is completed.
        # An in-progress attempt can be resumed.
        can_attempt = (
            availability_status == "Available"
            and (
                attempt is None
                or attempt.status != 'In Progress'
            )
        )

        can_resume = (
            availability_status == "Available"
            and attempt is not None
            and attempt.status == 'In Progress'
        )

        quiz_list.append({

            "id": quiz.id,
            "title": quiz.title,
            "description": quiz.description,
            "duration_minutes": quiz.duration_minutes,
            "total_marks": quiz.total_marks,
            "passing_marks": quiz.passing_marks,

            "questions_per_attempt": quiz.questions_per_attempt,
            "randomize_questions": quiz.randomize_questions,

            "question_count": question_count,

            "start_datetime": (
                quiz.start_datetime.strftime("%Y-%m-%d %H:%M:%S")
                if quiz.start_datetime else None
            ),

            "end_datetime": (
                quiz.end_datetime.strftime("%Y-%m-%d %H:%M:%S")
                if quiz.end_datetime else None
            ),

            "availability_status": availability_status,
            "attempt_status": attempt_status,

            "attempt_id": (
                attempt.id if attempt else None
            ),

            "can_attempt": can_attempt,
            "can_resume": can_resume

        })

    return jsonify({

        "quizzes": quiz_list,
        "total_quizzes": len(quiz_list),
        "access_mode": "full"

    }), 200


# =========================================================
# 7. STUDENT START / RETAKE QUIZ
# =========================================================

@quiz_bp.route('/quizzes/<int:quiz_id>/start', methods=['POST'])
@jwt_required()
def start_quiz(quiz_id):

    user = get_current_user()

    if not user:
        return jsonify({
            "message": "User not found"
        }), 404

    if user.role != 'student':
        return jsonify({
            "message": "Access denied"
        }), 403

    quiz = db.session.get(
        Quiz,
        quiz_id
    )

    if not quiz or not quiz.is_published:
        return jsonify({
            "message": "Quiz not found or not published"
        }), 404

    enrollment = Enrollment.query.filter_by(
        user_id=user.id,
        course_id=quiz.course_id,
        status='active'
    ).first()

    if not enrollment:
        return jsonify({
            "message": "You must enroll in this course to start the quiz."
        }), 403

    # -----------------------------------------------------
    # Check latest attempt first
    # -----------------------------------------------------

    attempt = get_latest_attempt(
        quiz.id,
        user.id
    )

    if attempt and expire_attempt_if_needed(attempt, quiz):

        db.session.commit()

    # -----------------------------------------------------
    # Resume existing attempt
    # -----------------------------------------------------

    if attempt and attempt.status == 'In Progress':

        return jsonify({

            "message": "Quiz already started. Continue your existing attempt.",
            "attempt_id": attempt.id,
            "quiz_id": quiz.id,
            "status": attempt.status,
            "resumed": True

        }), 200

    # -----------------------------------------------------
    # Schedule validation for a new attempt
    # -----------------------------------------------------

    now = get_current_ist_time()

    if quiz.start_datetime and now < quiz.start_datetime:
        return jsonify({
            "message": "Quiz has not started yet."
        }), 403

    if quiz.end_datetime and now > quiz.end_datetime:
        return jsonify({
            "message": "Quiz schedule has ended."
        }), 403

    # -----------------------------------------------------
    # Get question bank
    # -----------------------------------------------------

    all_questions = Question.query.filter_by(
        quiz_id=quiz.id
    ).order_by(
        Question.id.asc()
    ).all()

    if not all_questions:
        return jsonify({
            "message": "No questions available for this quiz"
        }), 400

    question_count = quiz.questions_per_attempt

    if not question_count or question_count == 0:
        question_count = len(all_questions)

    if question_count > len(all_questions):
        return jsonify({
            "message": "Not enough questions in the question bank"
        }), 400

    # -----------------------------------------------------
    # Select questions for this attempt
    # -----------------------------------------------------

    if quiz.randomize_questions:

        previous_question_ids = db.session.query(
            QuizAttemptQuestion.question_id
        ).join(
            QuizAttempt,
            QuizAttemptQuestion.attempt_id == QuizAttempt.id
        ).filter(
            QuizAttempt.quiz_id == quiz.id,
            QuizAttempt.user_id == user.id
        ).distinct().all()

        used_ids = {
            item[0] for item in previous_question_ids
        }

        unused_questions = [
            question
            for question in all_questions
            if question.id not in used_ids
        ]

        # Once all unused questions are exhausted,
        # allow questions from the complete question bank.
        if len(unused_questions) < question_count:
            unused_questions = all_questions

        selected_questions = random.sample(
            unused_questions,
            question_count
        )

    else:

        selected_questions = all_questions[:question_count]

    selected_total_marks = sum(
        question.marks for question in selected_questions
    )

    if quiz.passing_marks > selected_total_marks:
        return jsonify({
            "message": "Passing marks exceed the total marks available in this attempt. Please update quiz settings."
        }), 400

    # -----------------------------------------------------
    # Create new attempt
    # -----------------------------------------------------

    try:

        new_attempt = QuizAttempt(
            quiz_id=quiz.id,
            user_id=user.id,
            total_marks=selected_total_marks,
            score=0,
            is_passed=False,
            status='In Progress',
            started_at=datetime.utcnow()
        )

        db.session.add(new_attempt)
        db.session.flush()

        for index, question in enumerate(
            selected_questions,
            start=1
        ):

            attempt_question = QuizAttemptQuestion(
                attempt_id=new_attempt.id,
                question_id=question.id,
                question_order=index
            )

            db.session.add(attempt_question)

        db.session.commit()

        return jsonify({

            "message": "Quiz started successfully.",
            "attempt_id": new_attempt.id,
            "quiz_id": quiz.id,
            "duration_minutes": quiz.duration_minutes,
            "total_questions": len(selected_questions),
            "total_marks": selected_total_marks,
            "status": new_attempt.status,
            "resumed": False

        }), 201

    except Exception as e:

        db.session.rollback()

        return jsonify({
            "message": "Failed to start quiz",
            "error": str(e)
        }), 500


# =========================================================
# 8. STUDENT GET QUIZ QUESTIONS
# =========================================================

@quiz_bp.route('/quizzes/<int:quiz_id>/questions', methods=['GET'])
@jwt_required()
def get_quiz_questions(quiz_id):

    user = get_current_user()

    if not user:
        return jsonify({
            "message": "User not found"
        }), 404

    if user.role != 'student':
        return jsonify({
            "message": "Access denied"
        }), 403

    quiz = db.session.get(
        Quiz,
        quiz_id
    )

    if not quiz or not quiz.is_published:
        return jsonify({
            "message": "Quiz not found"
        }), 404

    enrollment = Enrollment.query.filter_by(
        user_id=user.id,
        course_id=quiz.course_id
    ).first()

    if not enrollment:
        return jsonify({
            "message": "Please enroll in this course first"
        }), 403

    attempt = get_latest_attempt(
        quiz.id,
        user.id
    )

    if not attempt:
        return jsonify({
            "message": "Please start the quiz first"
        }), 403

    if expire_attempt_if_needed(attempt, quiz):

        db.session.commit()

        return jsonify({
            "message": "Quiz time expired",
            "attempt_status": "Expired"
        }), 403

    if attempt.status in ['Submitted', 'Expired']:
        return jsonify({
            "message": "This quiz attempt is already completed",
            "attempt_status": attempt.status
        }), 403

    if attempt.status != 'In Progress':
        return jsonify({
            "message": "Invalid quiz attempt"
        }), 403

    # -----------------------------------------------------
    # Fetch only questions assigned to this attempt
    # -----------------------------------------------------

    attempt_questions = QuizAttemptQuestion.query.filter_by(
        attempt_id=attempt.id
    ).order_by(
        QuizAttemptQuestion.question_order.asc()
    ).all()

    if not attempt_questions:
        return jsonify({
            "message": "No questions assigned to this attempt"
        }), 400

    questions = [
        db.session.get(Question, item.question_id)
        for item in attempt_questions
    ]

    questions = [
        question for question in questions
        if question is not None
    ]

    question_list = []

    for question in questions:

        options = QuizOption.query.filter_by(
            question_id=question.id
        ).all()

        question_list.append({

            "id": question.id,
            "question_text": question.question_text,
            "marks": question.marks,

            # Correct answers are intentionally not returned.
            "options": [
                {
                    "id": option.id,
                    "option_text": option.option_text
                }
                for option in options
            ]

        })

    return jsonify({

        "quiz_id": quiz.id,
        "attempt_id": attempt.id,
        "title": quiz.title,
        "duration_minutes": quiz.duration_minutes,
        "total_marks": attempt.total_marks,
        "questions": question_list,
        "access_mode": "full"

    }), 200


# =========================================================
# 9. STUDENT SUBMIT QUIZ
# =========================================================

@quiz_bp.route('/quiz-attempts/<int:attempt_id>/submit', methods=['POST'])
@jwt_required()
def submit_quiz(attempt_id):

    user = get_current_user()

    if not user:
        return jsonify({
            "message": "User not found"
        }), 404

    if user.role != 'student':
        return jsonify({
            "message": "Access denied"
        }), 403

    attempt = db.session.get(
        QuizAttempt,
        attempt_id
    )

    if not attempt or attempt.user_id != user.id:
        return jsonify({
            "message": "Quiz attempt not found"
        }), 404

    if attempt.status == 'Submitted':
        return jsonify({
            "message": "Quiz already submitted"
        }), 400

    if attempt.status == 'Expired':
        return jsonify({
            "message": "Quiz time already expired"
        }), 400

    if attempt.status != 'In Progress':
        return jsonify({
            "message": "Invalid quiz attempt status"
        }), 400

    quiz = db.session.get(
        Quiz,
        attempt.quiz_id
    )

    if not quiz:
        return jsonify({
            "message": "Quiz not found"
        }), 404

    # -----------------------------------------------------
    # Check time limit
    # -----------------------------------------------------

    current_time = datetime.utcnow()

    elapsed_seconds = (
        current_time - attempt.started_at
    ).total_seconds()

    allowed_seconds = quiz.duration_minutes * 60

    if elapsed_seconds >= allowed_seconds:

        attempt.status = 'Expired'
        attempt.submitted_at = current_time

        db.session.commit()

        return jsonify({
            "message": "Quiz time expired. You cannot submit now.",
            "attempt_status": "Expired"
        }), 400

    data = request.get_json() or {}

    submitted_answers = data.get('answers')

    if not isinstance(submitted_answers, list):
        return jsonify({
            "message": "Please provide answers as a list"
        }), 400

    # -----------------------------------------------------
    # Get questions assigned to this attempt
    # -----------------------------------------------------

    attempt_questions = QuizAttemptQuestion.query.filter_by(
        attempt_id=attempt.id
    ).order_by(
        QuizAttemptQuestion.question_order.asc()
    ).all()

    if not attempt_questions:
        return jsonify({
            "message": "No questions assigned to this attempt"
        }), 400

    questions = [
        db.session.get(Question, item.question_id)
        for item in attempt_questions
    ]

    questions = [
        question for question in questions
        if question is not None
    ]

    question_ids = {
        question.id for question in questions
    }

    if len(submitted_answers) != len(questions):
        return jsonify({
            "message": "Please answer all questions"
        }), 400

    # -----------------------------------------------------
    # Validate answers before saving
    # -----------------------------------------------------

    answered_question_ids = set()
    validated_answers = []

    for answer in submitted_answers:

        if not isinstance(answer, dict):
            return jsonify({
                "message": "Invalid answer data"
            }), 400

        question_id = answer.get('question_id')
        selected_option_id = answer.get('selected_option_id')

        if question_id is None or selected_option_id is None:
            return jsonify({
                "message": "Question ID and selected option ID are required"
            }), 400

        try:

            question_id = int(question_id)
            selected_option_id = int(selected_option_id)

        except (ValueError, TypeError):

            return jsonify({
                "message": "Invalid question or option ID"
            }), 400

        if question_id not in question_ids:
            return jsonify({
                "message": "Invalid question ID"
            }), 400

        if question_id in answered_question_ids:
            return jsonify({
                "message": "Duplicate question answer found"
            }), 400

        answered_question_ids.add(question_id)

        option = QuizOption.query.filter_by(
            id=selected_option_id,
            question_id=question_id
        ).first()

        if not option:
            return jsonify({
                "message": "Invalid option for question"
            }), 400

        question = db.session.get(
            Question,
            question_id
        )

        validated_answers.append({
            "question": question,
            "option": option
        })

    if answered_question_ids != question_ids:
        return jsonify({
            "message": "Please answer every question"
        }), 400

    # -----------------------------------------------------
    # Calculate score and save answers
    # -----------------------------------------------------

    try:

        score = 0

        for item in validated_answers:

            question = item['question']
            option = item['option']

            is_correct = option.is_correct

            if is_correct:
                score += question.marks

            quiz_answer = QuizAnswer(
                attempt_id=attempt.id,
                question_id=question.id,
                selected_option_id=option.id,
                is_correct=is_correct
            )

            db.session.add(quiz_answer)

        current_time = datetime.utcnow()

        elapsed_seconds = (
            current_time - attempt.started_at
        ).total_seconds()

        if elapsed_seconds >= allowed_seconds:

            db.session.rollback()

            attempt.status = 'Expired'
            attempt.submitted_at = current_time

            db.session.commit()

            return jsonify({
                "message": "Quiz time expired",
                "attempt_status": "Expired"
            }), 400

        attempt.score = score

        attempt.total_marks = sum(
            question.marks for question in questions
        )

        attempt.is_passed = (
            score >= quiz.passing_marks
        )

        attempt.submitted_at = current_time
        attempt.status = 'Submitted'

        db.session.commit()

        return jsonify({

            "message": "Quiz submitted successfully",
            "attempt_id": attempt.id,
            "score": attempt.score,
            "total_marks": attempt.total_marks,
            "passing_marks": quiz.passing_marks,
            "is_passed": attempt.is_passed,
            "attempt_status": attempt.status

        }), 200

    except Exception as e:

        db.session.rollback()

        return jsonify({
            "message": "Quiz submission failed",
            "error": str(e)
        }), 500


# =========================================================
# 10. STUDENT QUIZ ATTEMPT HISTORY
# =========================================================

@quiz_bp.route('/my-quiz-attempts', methods=['GET'])
@jwt_required()
def my_quiz_attempts():

    user = get_current_user()

    if not user:
        return jsonify({
            "message": "User not found"
        }), 404

    if user.role != 'student':
        return jsonify({
            "message": "Access denied"
        }), 403

    try:

        attempts = QuizAttempt.query.filter_by(
            user_id=user.id
        ).order_by(
            QuizAttempt.started_at.desc()
        ).all()

        result = []

        current_time = datetime.utcnow()
        changes_made = False

        for attempt in attempts:

            quiz = db.session.get(
                Quiz,
                attempt.quiz_id
            )

            if not quiz:
                continue

            if expire_attempt_if_needed(attempt, quiz):
                changes_made = True

            result.append({

                "attempt_id": attempt.id,
                "quiz_id": attempt.quiz_id,
                "quiz_title": quiz.title,
                "score": attempt.score,
                "total_marks": attempt.total_marks,
                "is_passed": attempt.is_passed,
                "status": attempt.status,

                "started_at": (
                    attempt.started_at.strftime("%Y-%m-%d %H:%M:%S")
                    if attempt.started_at else None
                ),

                "submitted_at": (
                    attempt.submitted_at.strftime("%Y-%m-%d %H:%M:%S")
                    if attempt.submitted_at else None
                )

            })

        if changes_made:
            db.session.commit()

        return jsonify({

            "total_attempts": len(result),
            "attempts": result

        }), 200

    except Exception as e:

        db.session.rollback()

        return jsonify({
            "message": "Failed to fetch quiz attempts",
            "error": str(e)
        }), 500


# =========================================================
# 11. ADMIN / UNIVERSITY VIEW QUIZ RESULTS
# =========================================================

@quiz_bp.route('/admin/quiz-attempts', methods=['GET'])
@jwt_required()
def admin_quiz_attempts():

    user = get_current_user()

    if not user:
        return jsonify({
            "message": "User not found"
        }), 404

    if user.role not in ['admin', 'super_admin', 'university']:
        return jsonify({
            "message": "Access denied"
        }), 403

    query = QuizAttempt.query

    # -----------------------------------------------------
    # University data restriction
    # -----------------------------------------------------

    if user.role == 'university':

        university = University.query.filter_by(
            user_id=user.id,
            is_active=True
        ).first()

        if not university:
            return jsonify({
                "message": "University account not found"
            }), 404

        query = query.join(
            Quiz,
            QuizAttempt.quiz_id == Quiz.id
        ).join(
            Course,
            Quiz.course_id == Course.id
        ).filter(
            Course.university_id == university.id
        )

    quiz_id = request.args.get(
        'quiz_id',
        type=int
    )

    if quiz_id:
        query = query.filter(
            QuizAttempt.quiz_id == quiz_id
        )

    attempts = query.order_by(
        QuizAttempt.started_at.desc()
    ).all()

    results = []

    current_time = datetime.utcnow()
    changes_made = False

    try:

        for attempt in attempts:

            quiz = db.session.get(
                Quiz,
                attempt.quiz_id
            )

            student = db.session.get(
                User,
                attempt.user_id
            )

            if quiz and expire_attempt_if_needed(attempt, quiz):
                changes_made = True

            results.append({

                "attempt_id": attempt.id,

                "student_id": attempt.user_id,

                "student_name": (
                    student.name if student else None
                ),

                "student_email": (
                    student.email if student else None
                ),

                "quiz_id": attempt.quiz_id,

                "quiz_title": (
                    quiz.title if quiz else None
                ),

                "score": attempt.score,
                "total_marks": attempt.total_marks,
                "is_passed": attempt.is_passed,
                "status": attempt.status,

                "started_at": (
                    attempt.started_at.strftime("%Y-%m-%d %H:%M:%S")
                    if attempt.started_at else None
                ),

                "submitted_at": (
                    attempt.submitted_at.strftime("%Y-%m-%d %H:%M:%S")
                    if attempt.submitted_at else None
                )

            })

        if changes_made:
            db.session.commit()

        return jsonify({

            "total_attempts": len(results),
            "attempts": results

        }), 200

    except Exception as e:

        db.session.rollback()

        return jsonify({
            "message": "Failed to fetch quiz attempts",
            "error": str(e)
        }), 500