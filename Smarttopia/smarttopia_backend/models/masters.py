from datetime import datetime
from extensions import db


class MasterProgram(db.Model):
    __tablename__ = "master_programs"

    id = db.Column(db.Integer, primary_key=True)
    university_id = db.Column(db.Integer, db.ForeignKey("universities.id"), nullable=False, index=True)
    program_name = db.Column(db.String(200), nullable=False)
    degree_type = db.Column(db.String(50), nullable=False)
    specialization = db.Column(db.String(150), nullable=True)
    country = db.Column(db.String(100), nullable=True)
    campus = db.Column(db.String(150), nullable=True)
    description = db.Column(db.Text, nullable=False)
    duration_years = db.Column(db.Integer, nullable=False)  # 1 or 2
    study_mode = db.Column(db.String(30), nullable=False)  # fully_online, fully_offline, online_offline
    currency = db.Column(db.String(10), default="GBP", nullable=False)
    application_fee = db.Column(db.Float, default=0.0, nullable=False)
    year1_tuition_fee = db.Column(db.Float, default=0.0, nullable=False)
    year2_tuition_fee = db.Column(db.Float, default=0.0, nullable=False)
    deposit_amount = db.Column(db.Float, default=0.0, nullable=False)
    application_deadline = db.Column(db.String(30), nullable=True)
    intake = db.Column(db.String(50), nullable=True)
    start_date = db.Column(db.String(30), nullable=True)
    end_date = db.Column(db.String(30), nullable=True)
    status = db.Column(db.String(30), default="draft", nullable=False, index=True)
    rejection_reason = db.Column(db.Text, nullable=True)
    approved_by = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True)
    approved_at = db.Column(db.DateTime, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    university = db.relationship("University", backref=db.backref("master_programs", lazy=True))


class ProgramStudyStage(db.Model):
    __tablename__ = "program_study_stages"

    id = db.Column(db.Integer, primary_key=True)
    program_id = db.Column(db.Integer, db.ForeignKey("master_programs.id"), nullable=False, index=True)
    academic_year = db.Column(db.Integer, nullable=False)
    study_mode = db.Column(db.String(20), nullable=False)  # Online or Offline
    location = db.Column(db.String(150), nullable=False)
    start_date = db.Column(db.String(30), nullable=True)
    end_date = db.Column(db.String(30), nullable=True)

    program = db.relationship("MasterProgram", backref=db.backref("study_stages", lazy=True, order_by="ProgramStudyStage.academic_year"))


class ProgramRequirement(db.Model):
    __tablename__ = "program_requirements"

    id = db.Column(db.Integer, primary_key=True)
    program_id = db.Column(db.Integer, db.ForeignKey("master_programs.id"), nullable=False, index=True)
    requirement_type = db.Column(db.String(50), nullable=False)
    requirement_name = db.Column(db.String(150), nullable=False)
    is_required = db.Column(db.Boolean, default=True, nullable=False)
    minimum_score = db.Column(db.String(50), nullable=True)
    instructions = db.Column(db.Text, nullable=True)


class DegreeApplication(db.Model):
    __tablename__ = "degree_applications"

    id = db.Column(db.Integer, primary_key=True)
    application_number = db.Column(db.String(40), unique=True, nullable=False, index=True)
    student_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    university_id = db.Column(db.Integer, db.ForeignKey("universities.id"), nullable=False, index=True)
    program_id = db.Column(db.Integer, db.ForeignKey("master_programs.id"), nullable=False, index=True)
    intake = db.Column(db.String(50), nullable=True)
    personal_info = db.Column(db.Text, nullable=True)
    academic_info = db.Column(db.Text, nullable=True)
    status = db.Column(db.String(40), default="draft", nullable=False, index=True)
    submitted_at = db.Column(db.DateTime, nullable=True)
    reviewed_at = db.Column(db.DateTime, nullable=True)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)


class ApplicationDocument(db.Model):
    __tablename__ = "application_documents"

    id = db.Column(db.Integer, primary_key=True)
    application_id = db.Column(db.Integer, db.ForeignKey("degree_applications.id"), nullable=False, index=True)
    document_type = db.Column(db.String(80), nullable=False)
    file_path = db.Column(db.String(500), nullable=False)
    original_filename = db.Column(db.String(255), nullable=False)
    verification_status = db.Column(db.String(30), default="pending", nullable=False)
    uploaded_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
    verified_by = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True)
    remarks = db.Column(db.Text, nullable=True)


class AdmissionOffer(db.Model):
    __tablename__ = "admission_offers"

    id = db.Column(db.Integer, primary_key=True)
    application_id = db.Column(db.Integer, db.ForeignKey("degree_applications.id"), nullable=False, index=True)
    offer_type = db.Column(db.String(30), nullable=False)  # conditional or unconditional
    offer_document_path = db.Column(db.String(500), nullable=True)
    conditions = db.Column(db.Text, nullable=True)
    expiry_date = db.Column(db.String(30), nullable=True)
    deposit_due_date = db.Column(db.String(30), nullable=True)
    status = db.Column(db.String(30), default="issued", nullable=False)  # issued, accepted, declined
    issued_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
    accepted_at = db.Column(db.DateTime, nullable=True)


class DegreePayment(db.Model):
    __tablename__ = "degree_payments"

    id = db.Column(db.Integer, primary_key=True)
    student_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    university_id = db.Column(db.Integer, db.ForeignKey("universities.id"), nullable=False, index=True)
    program_id = db.Column(db.Integer, db.ForeignKey("master_programs.id"), nullable=False, index=True)
    application_id = db.Column(db.Integer, db.ForeignKey("degree_applications.id"), nullable=False, index=True)
    fee_type = db.Column(db.String(40), nullable=False)
    amount = db.Column(db.Float, nullable=False)
    currency = db.Column(db.String(10), default="GBP", nullable=False)
    payment_method = db.Column(db.String(40), default="direct_university", nullable=False)
    transaction_reference = db.Column(db.String(120), nullable=True)
    payment_proof = db.Column(db.String(500), nullable=True)
    status = db.Column(db.String(30), default="pending", nullable=False)
    paid_at = db.Column(db.DateTime, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)


class DegreeEnrollment(db.Model):
    __tablename__ = "degree_enrollments"

    id = db.Column(db.Integer, primary_key=True)
    application_id = db.Column(db.Integer, db.ForeignKey("degree_applications.id"), nullable=False, unique=True)
    student_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    university_id = db.Column(db.Integer, db.ForeignKey("universities.id"), nullable=False, index=True)
    program_id = db.Column(db.Integer, db.ForeignKey("master_programs.id"), nullable=False, index=True)
    intake = db.Column(db.String(50), nullable=True)
    enrollment_status = db.Column(db.String(30), default="active", nullable=False)
    enrolled_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)


class InternationalStudentCase(db.Model):
    __tablename__ = "international_student_cases"

    id = db.Column(db.Integer, primary_key=True)
    degree_enrollment_id = db.Column(db.Integer, db.ForeignKey("degree_enrollments.id"), nullable=False, unique=True)
    destination_country = db.Column(db.String(100), nullable=True)
    study_mode = db.Column(db.String(30), nullable=False)
    visa_status = db.Column(db.String(50), default="not_started", nullable=False)
    travel_status = db.Column(db.String(50), default="not_required", nullable=False)
    offline_stage_start_date = db.Column(db.String(30), nullable=True)
    visa_deadline = db.Column(db.String(30), nullable=True)
    predeparture_status = db.Column(db.String(40), default="not_started", nullable=False)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)


class VisaDocument(db.Model):
    __tablename__ = "visa_documents"

    id = db.Column(db.Integer, primary_key=True)
    international_case_id = db.Column(db.Integer, db.ForeignKey("international_student_cases.id"), nullable=False, index=True)
    document_type = db.Column(db.String(80), nullable=False)
    file_path = db.Column(db.String(500), nullable=False)
    verification_status = db.Column(db.String(30), default="pending", nullable=False)
    uploaded_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)


class ApplicationStatusHistory(db.Model):
    __tablename__ = "application_status_history"

    id = db.Column(db.Integer, primary_key=True)
    application_id = db.Column(db.Integer, db.ForeignKey("degree_applications.id"), nullable=False, index=True)
    old_status = db.Column(db.String(40), nullable=True)
    new_status = db.Column(db.String(40), nullable=False)
    changed_by = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    remarks = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
