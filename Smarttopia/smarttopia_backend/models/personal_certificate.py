from extensions import db
from datetime import datetime


class PersonalCertificate(db.Model):
    __tablename__ = 'personal_certificates'

    id = db.Column(db.Integer, primary_key=True)

    user_id = db.Column(
        db.Integer,
        db.ForeignKey('users.id'),
        nullable=False
    )

    certificate_name = db.Column(db.String(200), nullable=False)

    issuing_organization = db.Column(
        db.String(200),
        nullable=False
    )

    issue_date = db.Column(db.Date, nullable=True)

    original_file_name = db.Column(
        db.String(255),
        nullable=False
    )

    stored_file_name = db.Column(
        db.String(255),
        nullable=False,
        unique=True
    )

    file_path = db.Column(
        db.String(1000),
        nullable=False
    )

    mime_type = db.Column(db.String(100), nullable=True)

    created_at = db.Column(
        db.DateTime,
        default=datetime.utcnow
    )

    user = db.relationship(
        'User',
        backref=db.backref('personal_certificates', lazy=True)
    )