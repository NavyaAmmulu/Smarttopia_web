from extensions import db
from datetime import datetime


class Assignment(db.Model):
    __tablename__ = 'assignments'

    id = db.Column(db.Integer, primary_key=True)
    course_id = db.Column(db.Integer, db.ForeignKey('courses.id'), nullable=False)
    lesson_id = db.Column(
    db.Integer,
    db.ForeignKey('lessons.id'),
    nullable=True
)

    title = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text, nullable=True)

    total_marks = db.Column(db.Integer, default=100)
    passing_marks = db.Column(db.Integer, default=40)

    due_datetime = db.Column(db.DateTime, nullable=True)

    is_published = db.Column(db.Boolean, default=False)

    created_at = db.Column(db.DateTime, default=datetime.utcnow)


class AssignmentSubmission(db.Model):
    __tablename__ = 'assignment_submissions'

    id = db.Column(db.Integer, primary_key=True)
    assignment_id = db.Column(
        db.Integer,
        db.ForeignKey('assignments.id'),
        nullable=False
    )
    user_id = db.Column(
        db.Integer,
        db.ForeignKey('users.id'),
        nullable=False
    )

    submission_text = db.Column(db.Text, nullable=True)
    file_path = db.Column(db.String(500), nullable=True)

    marks_obtained = db.Column(db.Integer, nullable=True)
    feedback = db.Column(db.Text, nullable=True)

    status = db.Column(db.String(20), default='Submitted')

    submitted_at = db.Column(db.DateTime, default=datetime.utcnow)
    graded_at = db.Column(db.DateTime, nullable=True)