from datetime import datetime
from extensions import db


class CollaborationRequest(db.Model):
    __tablename__ = "collaboration_requests"

    id = db.Column(db.Integer, primary_key=True)
    reference_code = db.Column(db.String(40), unique=True, nullable=False, index=True)
    full_name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(254), nullable=False, index=True)
    phone = db.Column(db.String(30), nullable=False)
    organization = db.Column(db.String(180), nullable=False)
    designation = db.Column(db.String(120), nullable=False)
    interested_service = db.Column(db.String(100), nullable=False, index=True)
    collaboration_type = db.Column(db.String(100), nullable=False)
    proposal = db.Column(db.Text, nullable=False)
    website_url = db.Column(db.String(300), nullable=True)
    agreed_terms = db.Column(db.Boolean, default=True, nullable=False)
    status = db.Column(db.String(30), default="pending", nullable=False, index=True)
    admin_notes = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
