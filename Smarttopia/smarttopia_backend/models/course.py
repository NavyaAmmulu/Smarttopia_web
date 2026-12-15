from extensions import db
from datetime import datetime


class Course(db.Model):
    __tablename__ = 'courses'

    id = db.Column(db.Integer, primary_key=True)

    title = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text, nullable=False)

    instructor = db.Column(db.String(100))
    category = db.Column(db.String(100))
    level = db.Column(db.String(50))
    duration = db.Column(db.String(50))

    price = db.Column(db.Float, default=0.0)
    image_url = db.Column(db.String(255))

    is_published = db.Column(db.Boolean, default=False)
    approval_status = db.Column(
    db.String(20),
    nullable=False,
    default='pending'
    )

    # Existing field — preserve existing course records
    created_by = db.Column(
        db.Integer,
        db.ForeignKey('users.id'),
        nullable=True
    )

    # New field — identifies the University that owns this course
    university_id = db.Column(
        db.Integer,
        db.ForeignKey('universities.id'),
        nullable=True
    )

    university = db.relationship(
        'University',
        backref=db.backref('courses', lazy=True)
    )

    instructor_id = db.Column(
        db.Integer,
        db.ForeignKey('instructors.id'),
        nullable=True
    )

    instructor_profile = db.relationship(
        'Instructor',
        backref=db.backref('courses', lazy=True)
    )

    created_at = db.Column(
        db.DateTime,
        default=datetime.utcnow
    )