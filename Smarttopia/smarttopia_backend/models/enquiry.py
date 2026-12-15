from datetime import datetime, timezone

from extensions import db


def _utc_now():
    return datetime.now(timezone.utc)


class ContactEnquiry(db.Model):
    __tablename__ = "contact_enquiries"

    id = db.Column(db.Integer, primary_key=True)
    reference_code = db.Column(db.String(40), unique=True, nullable=False, index=True)
    name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(254), nullable=False, index=True)
    phone = db.Column(db.String(30), nullable=True)
    subject = db.Column(db.String(150), nullable=False, default="General Enquiry")
    message = db.Column(db.Text, nullable=False)
    content_hash = db.Column(db.String(64), nullable=False, index=True)
    ip_address = db.Column(db.String(64), nullable=True)
    admin_email_sent = db.Column(db.Boolean, default=False, nullable=False)
    user_ack_sent = db.Column(db.Boolean, default=False, nullable=False)
    status = db.Column(db.String(20), default="new", nullable=False)
    is_read = db.Column(db.Boolean, default=False, nullable=False)
    created_at = db.Column(db.DateTime, default=_utc_now, nullable=False)
