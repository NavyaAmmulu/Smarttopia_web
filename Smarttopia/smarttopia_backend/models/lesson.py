from extensions import db
from datetime import datetime


class Lesson(db.Model):

    __tablename__ = 'lessons'

    id = db.Column(db.Integer, primary_key=True)

    course_id = db.Column(
        db.Integer,
        db.ForeignKey('courses.id'),
        nullable=False
    )

  

    title = db.Column(db.String(200), nullable=False)

    description = db.Column(db.Text)

    content = db.Column(db.Text)

    video_url = db.Column(db.String(255))

    duration = db.Column(db.String(50))

    order = db.Column(db.Integer, default=1)

    is_published = db.Column(db.Boolean, default=False)

    created_at = db.Column(
        db.DateTime,
        default=datetime.utcnow
    )
    