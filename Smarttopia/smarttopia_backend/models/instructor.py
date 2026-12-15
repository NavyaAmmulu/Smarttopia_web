from datetime import datetime
from extensions import db


class Instructor(db.Model):
    __tablename__ = "instructors"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True, unique=True)
    university_id = db.Column(db.Integer, db.ForeignKey("universities.id"), nullable=True)

    # Basic Information
    full_name = db.Column(db.String(120), nullable=False)
    profile_photo = db.Column(db.String(500), nullable=True)
    professional_title = db.Column(db.String(150), nullable=True)
    short_intro = db.Column(db.String(300), nullable=True)
    about = db.Column(db.Text, nullable=True)

    # Professional Information
    qualifications = db.Column(db.Text, nullable=True)
    specialization = db.Column(db.String(200), nullable=True)
    years_of_experience = db.Column(db.Integer, default=0)
    work_experience = db.Column(db.Text, nullable=True)
    skills = db.Column(db.Text, nullable=True)
    certifications = db.Column(db.Text, nullable=True)
    achievements = db.Column(db.Text, nullable=True)
    languages_known = db.Column(db.String(255), nullable=True)

    # Teaching Information
    teaching_experience = db.Column(db.Text, nullable=True)
    teaching_approach = db.Column(db.Text, nullable=True)

    is_active = db.Column(db.Boolean, default=True, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    university = db.relationship("University", backref=db.backref("instructors", lazy=True))

    def to_public_dict(self):
        return {
            "id": self.id,
            "university_id": self.university_id,
            "university_name": self.university.name if self.university else None,
            "full_name": self.full_name,
            "profile_photo": self.profile_photo,
            "professional_title": self.professional_title,
            "short_intro": self.short_intro,
            "about": self.about,
            "qualifications": self.qualifications,
            "specialization": self.specialization,
            "years_of_experience": self.years_of_experience or 0,
            "work_experience": self.work_experience,
            "skills": self.skills,
            "certifications": self.certifications,
            "achievements": self.achievements,
            "languages_known": self.languages_known,
            "teaching_experience": self.teaching_experience,
            "teaching_approach": self.teaching_approach,
            "is_active": self.is_active,
        }
