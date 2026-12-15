from extensions import db
from datetime import datetime


class University(db.Model):
    __tablename__ = 'universities'

    id = db.Column(db.Integer, primary_key=True)

    name = db.Column(
        db.String(200),
        nullable=False
    )

    logo_url = db.Column(
        db.String(500),
        nullable=True
    )

    # One University = One Login Account
    user_id = db.Column(
        db.Integer,
        db.ForeignKey('users.id'),
        unique=True,
        nullable=False
    )

    is_active = db.Column(
        db.Boolean,
        default=True,
        nullable=False
    )

    education_type = db.Column(
        db.String(30),
        default='courses_only',
        nullable=False
    )

    country = db.Column(
        db.String(10),
        nullable=True
    )

    country_code = db.Column(
        db.String(10),
        nullable=True
    )

    country_name = db.Column(
        db.String(100),
        nullable=True
    )

    created_at = db.Column(
        db.DateTime,
        default=datetime.utcnow
    )

    user = db.relationship(
        'User',
        backref=db.backref('university', uselist=False)
    )