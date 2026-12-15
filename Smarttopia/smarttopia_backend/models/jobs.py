from extensions import db
from datetime import datetime


class Job(db.Model):

    __tablename__ = 'jobs'

    id = db.Column(db.Integer, primary_key=True)

    # Career Manager who created the listing
    career_manager_id = db.Column(
        db.Integer,
        db.ForeignKey('users.id'),
        nullable=False
    )

    # Related course
    course_id = db.Column(
        db.Integer,
        db.ForeignKey('courses.id'),
        nullable=False
    )

    # Job or Internship
    listing_type = db.Column(
        db.String(20),
        nullable=False
    )

    title = db.Column(db.String(200), nullable=False)

    company = db.Column(db.String(150), nullable=False)

    location = db.Column(db.String(150))

    job_type = db.Column(db.String(50))

    category = db.Column(db.String(100))

    description = db.Column(db.Text, nullable=False)

    application_link = db.Column(db.String(500))

    is_published = db.Column(
        db.Boolean,
        default=False,
        nullable=False
    )

    created_at = db.Column(
        db.DateTime,
        default=datetime.utcnow
    )

    updated_at = db.Column(
        db.DateTime,
        default=datetime.utcnow,
        onupdate=datetime.utcnow
    )

    course = db.relationship('Course')
    career_manager = db.relationship('User')