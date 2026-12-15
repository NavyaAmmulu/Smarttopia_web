from extensions import db
from datetime import datetime


# 1. Quiz Model
# 1. Quiz Model
class Quiz(db.Model):
    __tablename__ = 'quizzes'

    id = db.Column(db.Integer, primary_key=True)

    course_id = db.Column(
        db.Integer,
        db.ForeignKey('courses.id'),
        nullable=False
    )

        # Quiz Placement
    placement_type = db.Column(
        db.String(20),
        nullable=False,
        default='course_end'
    )

    after_lesson_id = db.Column(
        db.Integer,
        db.ForeignKey('lessons.id'),
        nullable=True
    )

    title = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text)

    duration_minutes = db.Column(db.Integer, default=30)
    questions_per_attempt = db.Column(
    db.Integer,
    nullable=False,
    default=0
    )

    randomize_questions = db.Column(
    db.Boolean,
    default=True,
    nullable=False
    )
    total_marks = db.Column(db.Integer, default=0)
    passing_marks = db.Column(db.Integer, default=0)

    # Admin Quiz Schedule
    start_datetime = db.Column(db.DateTime, nullable=True)
    end_datetime = db.Column(db.DateTime, nullable=True)

    is_published = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)


# 2. Question Model
class Question(db.Model):
    __tablename__ = 'quiz_questions'

    id = db.Column(db.Integer, primary_key=True)
    quiz_id = db.Column(
        db.Integer,
        db.ForeignKey('quizzes.id'),
        nullable=False
    )
    question_text = db.Column(db.Text, nullable=False)
    marks = db.Column(db.Integer, default=1)


# 3. Quiz Option Model
class QuizOption(db.Model):
    __tablename__ = 'quiz_options'

    id = db.Column(db.Integer, primary_key=True)
    question_id = db.Column(
        db.Integer,
        db.ForeignKey('quiz_questions.id'),
        nullable=False
    )
    option_text = db.Column(db.Text, nullable=False)
    is_correct = db.Column(db.Boolean, default=False)




# 4. Quiz Attempt Model
class QuizAttempt(db.Model):
    __tablename__ = 'quiz_attempts'

    id = db.Column(db.Integer, primary_key=True)

    quiz_id = db.Column(
        db.Integer,
        db.ForeignKey('quizzes.id'),
        nullable=False
    )

    user_id = db.Column(
        db.Integer,
        db.ForeignKey('users.id'),
        nullable=False
    )

    score = db.Column(db.Integer, default=0)
    total_marks = db.Column(db.Integer, default=0)
    is_passed = db.Column(db.Boolean, default=False)

    started_at = db.Column(db.DateTime, default=datetime.utcnow)
    submitted_at = db.Column(db.DateTime, nullable=True)

    # Attempt Status
    status = db.Column(
        db.String(20),
        default='In Progress',
        nullable=False
    )

# 5. Quiz Answer Model
class QuizAnswer(db.Model):
    __tablename__ = 'quiz_answers'

    id = db.Column(db.Integer, primary_key=True)
    attempt_id = db.Column(
        db.Integer,
        db.ForeignKey('quiz_attempts.id'),
        nullable=False
    )
    question_id = db.Column(
        db.Integer,
        db.ForeignKey('quiz_questions.id'),
        nullable=False
    )
    selected_option_id = db.Column(
        db.Integer,
        db.ForeignKey('quiz_options.id'),
        nullable=True
    )
    is_correct = db.Column(db.Boolean, default=False)

# 6. Quiz Attempt Question Model
class QuizAttemptQuestion(db.Model):
    __tablename__ = 'quiz_attempt_questions'

    id = db.Column(db.Integer, primary_key=True)

    attempt_id = db.Column(
        db.Integer,
        db.ForeignKey('quiz_attempts.id'),
        nullable=False
    )

    question_id = db.Column(
        db.Integer,
        db.ForeignKey('quiz_questions.id'),
        nullable=False
    )

    question_order = db.Column(
        db.Integer,
        nullable=False,
        default=1
    )

    __table_args__ = (
        db.UniqueConstraint(
            'attempt_id',
            'question_id',
            name='unique_attempt_question'
        ),
    )