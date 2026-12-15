
from extensions import db
from datetime import datetime


class Partner(db.Model):
    __tablename__ = "partners"

    id = db.Column(
        db.Integer,
        primary_key=True
    )

    company_name = db.Column(
        db.String(150),
        nullable=False
    )

    logo_url = db.Column(
        db.String(500),
        nullable=False
    )

    is_published = db.Column(
        db.Boolean,
        default=True,
        nullable=False
    )

    created_at = db.Column(
        db.DateTime,
        default=datetime.utcnow
    )

    def to_dict(self):
        return {
            "id": self.id,
            "company_name": self.company_name,
            "logo_url": self.logo_url,
            "is_published": self.is_published,
            "created_at": (
                self.created_at.strftime("%Y-%m-%d %H:%M:%S")
                if self.created_at else None
            )
        }