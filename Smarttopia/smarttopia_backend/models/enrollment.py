from extensions import db
from datetime import datetime


class Enrollment(db.Model):

    __tablename__ = 'enrollments'

    id = db.Column(db.Integer, primary_key=True)

    user_id = db.Column(
        db.Integer,
        db.ForeignKey('users.id'),
        nullable=False
    )

    course_id = db.Column(
        db.Integer,
        db.ForeignKey('courses.id'),
        nullable=False
    )

    enrolled_at = db.Column(db.DateTime, default=datetime.utcnow)

    status = db.Column(db.String(20), default='active')

    __table_args__ = (
        db.UniqueConstraint('user_id', 'course_id', name='unique_enrollment'),
    )