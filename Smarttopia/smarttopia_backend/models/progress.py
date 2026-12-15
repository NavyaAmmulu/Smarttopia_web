from extensions import db
from datetime import datetime


class Progress(db.Model):

    __tablename__ = 'progress'

    id = db.Column(db.Integer, primary_key=True)

    user_id = db.Column(
        db.Integer,
        db.ForeignKey('users.id'),
        nullable=False
    )

    lesson_id = db.Column(
        db.Integer,
        db.ForeignKey('lessons.id'),
        nullable=False
    )

    is_completed = db.Column(db.Boolean, default=False)

    # Video resume position
    last_position_seconds = db.Column(
        db.Float,
        default=0,
        nullable=False
    )

    # Last learning activity
    last_watched_at = db.Column(
        db.DateTime,
        nullable=True
    )

    completed_at = db.Column(
        db.DateTime,
        nullable=True
    )

    created_at = db.Column(
        db.DateTime,
        default=datetime.utcnow
    )

    __table_args__ = (
        db.UniqueConstraint(
            'user_id',
            'lesson_id',
            name='unique_user_lesson_progress'
        ),
    )