from extensions import db
from datetime import datetime
import uuid


class Certificate(db.Model):
    __tablename__ = 'certificates'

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

    certificate_number = db.Column(
        db.String(100),
        unique=True,
        nullable=False,
        default=lambda: str(uuid.uuid4())
    )

    issued_at = db.Column(
        db.DateTime,
        default=datetime.utcnow
    )

    is_valid = db.Column(
        db.Boolean,
        default=True
    )

    __table_args__ = (
        db.UniqueConstraint(
            'user_id',
            'course_id',
            name='unique_student_course_certificate'
        ),
    )