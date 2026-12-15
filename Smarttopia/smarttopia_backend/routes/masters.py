from datetime import datetime
import json
import secrets
from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required

from extensions import db
from models.masters import (
    AdmissionOffer,
    ApplicationStatusHistory,
    DegreeApplication,
    DegreeEnrollment,
    DegreePayment,
    InternationalStudentCase,
    MasterProgram,
    ProgramStudyStage,
)
from models.university import University
from models.user import User

masters_bp = Blueprint("masters", __name__)


def _current_user():
    uid = get_jwt_identity()
    if not uid:
        return None
    u = User.query.get(int(uid))
    if not u or not u.is_active:
        return None
    return u


def _user_university(user):
    if not user or user.role != "university":
        return None
    return University.query.filter_by(user_id=user.id, is_active=True).first()


def _program_dict(p: MasterProgram):
    uni = p.university
    total_fee = (p.application_fee or 0) + (p.year1_tuition_fee or 0) + (p.year2_tuition_fee if p.duration_years == 2 else 0)
    return {
        "id": p.id,
        "university_id": p.university_id,
        "university_name": uni.name if uni else None,
        "university_logo": uni.logo_url if uni else None,
        "country": p.country or (uni.country_name if uni else None),
        "country_code": uni.country_code if uni else None,
        "campus": p.campus,
        "program_name": p.program_name,
        "degree_type": p.degree_type,
        "specialization": p.specialization,
        "description": p.description,
        "duration_years": p.duration_years,
        "study_mode": p.study_mode,
        "currency": p.currency,
        "application_fee": p.application_fee,
        "year1_tuition_fee": p.year1_tuition_fee,
        "year2_tuition_fee": p.year2_tuition_fee if p.duration_years == 2 else 0,
        "deposit_amount": p.deposit_amount,
        "total_fee": total_fee,
        "application_deadline": p.application_deadline,
        "intake": p.intake,
        "status": p.status,
        "study_stages": [
            {"academic_year": s.academic_year, "study_mode": s.study_mode, "location": s.location}
            for s in p.study_stages
        ],
    }


def _generate_stages(program: MasterProgram):
    ProgramStudyStage.query.filter_by(program_id=program.id).delete()
    campus = program.campus or "University Campus"
    if program.duration_years == 1:
        mode_label = "Online" if program.study_mode == "fully_online" else "Offline"
        loc = "Remote" if mode_label == "Online" else campus
        db.session.add(ProgramStudyStage(program_id=program.id, academic_year=1, study_mode=mode_label, location=loc))
    else:
        if program.study_mode == "fully_online":
            stages = [(1, "Online", "Remote"), (2, "Online", "Remote")]
        elif program.study_mode == "fully_offline":
            stages = [(1, "Offline", campus), (2, "Offline", campus)]
        else:
            stages = [(1, "Online", "Remote"), (2, "Offline", campus)]
        for yr, m, loc in stages:
            db.session.add(ProgramStudyStage(program_id=program.id, academic_year=yr, study_mode=m, location=loc))


# ==================== UNIVERSITY MASTER'S PROGRAMS ====================

@masters_bp.route("/university/master-programs", methods=["GET"])
@jwt_required()
def list_university_programs():
    user = _current_user()
    uni = _user_university(user)
    if not uni:
        return jsonify({"message": "University access required"}), 403
    if uni.education_type not in ("masters_only", "both"):
        return jsonify({"message": "Master's Degree module is not enabled for this university"}), 403

    programs = MasterProgram.query.filter_by(university_id=uni.id).order_by(MasterProgram.created_at.desc()).all()
    return jsonify({"programs": [_program_dict(p) for p in programs]}), 200


@masters_bp.route("/university/master-programs", methods=["POST"])
@jwt_required()
def create_master_program():
    user = _current_user()
    uni = _user_university(user)
    if not uni:
        return jsonify({"message": "University access required"}), 403
    if uni.education_type not in ("masters_only", "both"):
        return jsonify({"message": "Master's Degree module is not enabled for this university"}), 403

    data = request.get_json(silent=True) or {}
    program_name = (data.get("program_name") or "").strip()
    degree_type = (data.get("degree_type") or "").strip()
    description = (data.get("description") or "").strip()
    duration_years = int(data.get("duration_years") or 0)
    study_mode = (data.get("study_mode") or "").strip()

    if not program_name or not degree_type or not description:
        return jsonify({"message": "Program name, degree type, and description are required"}), 400
    if duration_years not in (1, 2):
        return jsonify({"message": "Duration must be 1 or 2 years"}), 400
    if duration_years == 1 and study_mode not in ("fully_online", "fully_offline"):
        return jsonify({"message": "1-year programs only support fully_online or fully_offline"}), 400
    if duration_years == 2 and study_mode not in ("fully_online", "fully_offline", "online_offline"):
        return jsonify({"message": "2-year programs support fully_online, fully_offline, or online_offline"}), 400

    program = MasterProgram(
        university_id=uni.id,
        program_name=program_name,
        degree_type=degree_type,
        specialization=(data.get("specialization") or "").strip() or None,
        country=(data.get("country") or uni.country_name or "").strip() or None,
        campus=(data.get("campus") or "").strip() or None,
        description=description,
        duration_years=duration_years,
        study_mode=study_mode,
        currency=(data.get("currency") or "GBP").strip().upper(),
        application_fee=float(data.get("application_fee") or 0),
        year1_tuition_fee=float(data.get("year1_tuition_fee") or 0),
        year2_tuition_fee=float(data.get("year2_tuition_fee") or 0) if duration_years == 2 else 0.0,
        deposit_amount=float(data.get("deposit_amount") or 0),
        application_deadline=data.get("application_deadline"),
        intake=data.get("intake"),
        status="draft",
    )
    db.session.add(program)
    db.session.flush()
    _generate_stages(program)
    db.session.commit()
    return jsonify({"message": "Master's program created", "program": _program_dict(program)}), 201


@masters_bp.route("/university/master-programs/<int:program_id>/submit", methods=["POST"])
@jwt_required()
def submit_master_program(program_id):
    user = _current_user()
    uni = _user_university(user)
    if not uni:
        return jsonify({"message": "University access required"}), 403
    p = MasterProgram.query.filter_by(id=program_id, university_id=uni.id).first()
    if not p:
        return jsonify({"message": "Program not found"}), 404
    p.status = "pending_approval"
    db.session.commit()
    return jsonify({"message": "Program submitted for approval", "program": _program_dict(p)}), 200


# ==================== ADMIN PROGRAM APPROVAL & ANALYTICS ====================

@masters_bp.route("/admin/master-programs/<int:program_id>/approve", methods=["POST"])
@jwt_required()
def admin_approve_program(program_id):
    user = _current_user()
    if not user or user.role not in ("admin", "super_admin"):
        return jsonify({"message": "Admin access required"}), 403
    p = MasterProgram.query.get(program_id)
    if not p:
        return jsonify({"message": "Program not found"}), 404
    p.status = "published"
    p.approved_by = user.id
    p.approved_at = datetime.utcnow()
    db.session.commit()
    return jsonify({"message": "Program approved and published", "program": _program_dict(p)}), 200


@masters_bp.route("/admin/master-programs/<int:program_id>/reject", methods=["POST"])
@jwt_required()
def admin_reject_program(program_id):
    user = _current_user()
    if not user or user.role not in ("admin", "super_admin"):
        return jsonify({"message": "Admin access required"}), 403
    p = MasterProgram.query.get(program_id)
    if not p:
        return jsonify({"message": "Program not found"}), 404
    data = request.get_json(silent=True) or {}
    p.status = "rejected"
    p.rejection_reason = data.get("reason") or "Rejected by admin"
    db.session.commit()
    return jsonify({"message": "Program rejected"}), 200


# ==================== PUBLIC GLOBAL DEGREE MARKETPLACE ====================

@masters_bp.route("/global-degree/programs", methods=["GET"])
def public_global_degree_programs():
    search = (request.args.get("search") or "").strip()
    country = (request.args.get("country") or "").strip()
    degree_type = (request.args.get("degree_type") or "").strip()
    study_mode = (request.args.get("study_mode") or "").strip()

    query = MasterProgram.query.join(University).filter(
        MasterProgram.status == "published",
        University.is_active.is_(True),
    )
    if search:
        query = query.filter(MasterProgram.program_name.ilike(f"%{search}%"))
    if country:
        query = query.filter(MasterProgram.country.ilike(f"%{country}%"))
    if degree_type:
        query = query.filter(MasterProgram.degree_type == degree_type)
    if study_mode:
        query = query.filter(MasterProgram.study_mode == study_mode)

    programs = query.order_by(MasterProgram.created_at.desc()).all()
    return jsonify({"programs": [_program_dict(p) for p in programs]}), 200


@masters_bp.route("/global-degree/programs/<int:program_id>", methods=["GET"])
def public_global_degree_program_detail(program_id):
    p = MasterProgram.query.join(University).filter(
        MasterProgram.id == program_id,
        MasterProgram.status == "published",
        University.is_active.is_(True),
    ).first()
    if not p:
        return jsonify({"message": "Program not found"}), 404
    return jsonify({"program": _program_dict(p)}), 200


# ==================== STUDENT APPLICATIONS & OFFERS ====================

@masters_bp.route("/degree-applications", methods=["POST"])
@jwt_required()
def create_degree_application():
    user = _current_user()
    if not user or user.role != "student":
        return jsonify({"message": "Student access required"}), 403

    data = request.get_json(silent=True) or {}
    program_id = data.get("program_id")
    program = MasterProgram.query.filter_by(id=program_id, status="published").first()
    if not program:
        return jsonify({"message": "Published Master's program not found"}), 404

    intake = data.get("intake") or program.intake or "Default"
    dup = DegreeApplication.query.filter_by(
        student_id=user.id, program_id=program.id, intake=intake
    ).filter(DegreeApplication.status.notin_(["rejected", "withdrawn", "offer_declined"])).first()
    if dup:
        return jsonify({"message": "You already have an active application for this program and intake"}), 400

    app_num = f"ST-MSC-{datetime.utcnow().year}-{secrets.token_hex(3).upper()}"
    app_rec = DegreeApplication(
        application_number=app_num,
        student_id=user.id,
        university_id=program.university_id,
        program_id=program.id,
        intake=intake,
        personal_info=json.dumps(data.get("personal_info") or {}),
        academic_info=json.dumps(data.get("academic_info") or {}),
        status="submitted" if data.get("submit") else "draft",
        submitted_at=datetime.utcnow() if data.get("submit") else None,
    )
    db.session.add(app_rec)
    db.session.flush()
    db.session.add(ApplicationStatusHistory(
        application_id=app_rec.id, old_status=None, new_status=app_rec.status, changed_by=user.id
    ))
    db.session.commit()
    return jsonify({"message": "Application created", "application": {"id": app_rec.id, "application_number": app_rec.application_number, "status": app_rec.status}}), 201


@masters_bp.route("/degree-applications/my", methods=["GET"])
@jwt_required()
def my_degree_applications():
    user = _current_user()
    if not user or user.role != "student":
        return jsonify({"message": "Student access required"}), 403
    apps = DegreeApplication.query.filter_by(student_id=user.id).order_by(DegreeApplication.updated_at.desc()).all()
    return jsonify({
        "applications": [
            {"id": a.id, "application_number": a.application_number, "program_id": a.program_id, "status": a.status, "intake": a.intake}
            for a in apps
        ]
    }), 200


@masters_bp.route("/university/applications", methods=["GET"])
@jwt_required()
def university_list_applications():
    user = _current_user()
    uni = _user_university(user)
    if not uni:
        return jsonify({"message": "University access required"}), 403
    apps = DegreeApplication.query.filter_by(university_id=uni.id).order_by(DegreeApplication.updated_at.desc()).all()
    return jsonify({
        "applications": [
            {"id": a.id, "application_number": a.application_number, "student_id": a.student_id, "program_id": a.program_id, "status": a.status}
            for a in apps
        ]
    }), 200


@masters_bp.route("/university/applications/<int:app_id>/issue-offer", methods=["POST"])
@jwt_required()
def university_issue_offer(app_id):
    user = _current_user()
    uni = _user_university(user)
    if not uni:
        return jsonify({"message": "University access required"}), 403
    app_rec = DegreeApplication.query.filter_by(id=app_id, university_id=uni.id).first()
    if not app_rec:
        return jsonify({"message": "Application not found"}), 404

    data = request.get_json(silent=True) or {}
    offer_type = data.get("offer_type") or "unconditional"
    offer = AdmissionOffer(
        application_id=app_rec.id,
        offer_type=offer_type,
        conditions=data.get("conditions"),
        expiry_date=data.get("expiry_date"),
        deposit_due_date=data.get("deposit_due_date"),
        status="issued",
    )
    old_status = app_rec.status
    app_rec.status = "conditional_offer" if offer_type == "conditional" else "unconditional_offer"
    db.session.add(offer)
    db.session.add(ApplicationStatusHistory(
        application_id=app_rec.id, old_status=old_status, new_status=app_rec.status, changed_by=user.id
    ))
    db.session.commit()
    return jsonify({"message": "Offer issued", "offer": {"id": offer.id, "status": offer.status}}), 201


@masters_bp.route("/degree-offers/<int:offer_id>/accept", methods=["POST"])
@jwt_required()
def accept_offer(offer_id):
    user = _current_user()
    if not user or user.role != "student":
        return jsonify({"message": "Student access required"}), 403
    offer = AdmissionOffer.query.get(offer_id)
    if not offer:
        return jsonify({"message": "Offer not found"}), 404
    app_rec = DegreeApplication.query.filter_by(id=offer.application_id, student_id=user.id).first()
    if not app_rec:
        return jsonify({"message": "Access denied"}), 403

    offer.status = "accepted"
    offer.accepted_at = datetime.utcnow()
    app_rec.status = "offer_accepted"
    db.session.commit()
    return jsonify({"message": "Offer accepted"}), 200


# ==================== DEGREE PAYMENTS & INTERNATIONAL CASE ====================

@masters_bp.route("/degree-payments", methods=["POST"])
@jwt_required()
def create_degree_payment():
    user = _current_user()
    if not user or user.role != "student":
        return jsonify({"message": "Student access required"}), 403
    data = request.get_json(silent=True) or {}
    app_rec = DegreeApplication.query.filter_by(id=data.get("application_id"), student_id=user.id).first()
    if not app_rec:
        return jsonify({"message": "Application not found"}), 404

    pay = DegreePayment(
        student_id=user.id,
        university_id=app_rec.university_id,
        program_id=app_rec.program_id,
        application_id=app_rec.id,
        fee_type=data.get("fee_type") or "deposit",
        amount=float(data.get("amount") or 0),
        currency=(data.get("currency") or "GBP").upper(),
        payment_method=data.get("payment_method") or "direct_university",
        transaction_reference=data.get("transaction_reference"),
        status="awaiting_verification",
    )
    db.session.add(pay)
    db.session.commit()
    return jsonify({"message": "Payment submitted for verification", "payment": {"id": pay.id, "status": pay.status}}), 201


@masters_bp.route("/university/degree-payments/<int:payment_id>/verify", methods=["POST"])
@jwt_required()
def verify_degree_payment(payment_id):
    user = _current_user()
    uni = _user_university(user)
    if not uni:
        return jsonify({"message": "University access required"}), 403
    pay = DegreePayment.query.filter_by(id=payment_id, university_id=uni.id).first()
    if not pay:
        return jsonify({"message": "Payment not found"}), 404

    pay.status = "paid"
    pay.paid_at = datetime.utcnow()

    # Only initial deposit creates DegreeEnrollment (never application_fee)
    if pay.fee_type == "deposit" and not DegreeEnrollment.query.filter_by(application_id=pay.application_id).first():
        app_rec = DegreeApplication.query.get(pay.application_id)
        prog = MasterProgram.query.get(pay.program_id)
        enr = DegreeEnrollment(
            application_id=pay.application_id,
            student_id=pay.student_id,
            university_id=pay.university_id,
            program_id=pay.program_id,
            intake=app_rec.intake if app_rec else None,
        )
        db.session.add(enr)
        db.session.flush()
        travel_needed = prog.study_mode in ("fully_offline", "online_offline")
        db.session.add(InternationalStudentCase(
            degree_enrollment_id=enr.id,
            destination_country=prog.country,
            study_mode=prog.study_mode,
            visa_status="not_started" if travel_needed else "not_required",
            travel_status="not_started" if travel_needed else "not_required",
        ))
    db.session.commit()

    enr = DegreeEnrollment.query.filter_by(application_id=pay.application_id).first()
    if enr:
        from services.notification_service import notify_successful_degree_enrollment
        prog = MasterProgram.query.get(pay.program_id)
        stu = User.query.get(pay.student_id)
        app_rec = DegreeApplication.query.get(pay.application_id)
        if prog and stu and app_rec:
            notify_successful_degree_enrollment(enr, prog, stu, app_rec, payment=pay)

    return jsonify({"message": "Payment verified"}), 200


@masters_bp.route("/international-students/my-case", methods=["GET"])
@jwt_required()
def my_international_case():
    user = _current_user()
    if not user or user.role != "student":
        return jsonify({"message": "Student access required"}), 403
    enr = DegreeEnrollment.query.filter_by(student_id=user.id).first()
    if not enr:
        return jsonify({"case": None}), 200
    case = InternationalStudentCase.query.filter_by(degree_enrollment_id=enr.id).first()
    return jsonify({
        "case": {
            "id": case.id,
            "destination_country": case.destination_country,
            "study_mode": case.study_mode,
            "visa_status": case.visa_status,
            "travel_status": case.travel_status,
            "predeparture_status": case.predeparture_status,
        } if case else None
    }), 200


@masters_bp.route("/admin/master-programs", methods=["GET"])
@jwt_required()
def admin_list_all_programs():
    user = _current_user()
    if not user or user.role not in ("admin", "super_admin"):
        return jsonify({"message": "Admin access required"}), 403
    programs = MasterProgram.query.order_by(MasterProgram.created_at.desc()).all()
    return jsonify({"programs": [_program_dict(p) for p in programs]}), 200


@masters_bp.route("/university/masters-analytics", methods=["GET"])
@jwt_required()
def university_masters_analytics():
    user = _current_user()
    uni = _user_university(user)
    if not uni:
        return jsonify({"message": "University access required"}), 403
    if uni.education_type not in ("masters_only", "both"):
        return jsonify({"message": "Master's module not enabled"}), 403

    total_programs = MasterProgram.query.filter_by(university_id=uni.id).count()
    published_programs = MasterProgram.query.filter_by(university_id=uni.id, status="published").count()
    total_apps = DegreeApplication.query.filter_by(university_id=uni.id).count()
    pending_apps = DegreeApplication.query.filter_by(university_id=uni.id, status="submitted").count()
    enrolled = DegreeEnrollment.query.filter_by(university_id=uni.id).count()
    paid_revenue = db.session.query(db.func.sum(DegreePayment.amount)).filter_by(university_id=uni.id, status="paid").scalar() or 0

    return jsonify({
        "total_programs": total_programs,
        "published_programs": published_programs,
        "total_applications": total_apps,
        "pending_applications": pending_apps,
        "confirmed_enrollments": enrolled,
        "confirmed_revenue": float(paid_revenue),
    }), 200


@masters_bp.route("/university/international-students", methods=["GET"])
@jwt_required()
def university_international_students():
    user = _current_user()
    uni = _user_university(user)
    if not uni:
        return jsonify({"message": "University access required"}), 403

    enrs = DegreeEnrollment.query.filter_by(university_id=uni.id).all()
    out = []
    for e in enrs:
        case = InternationalStudentCase.query.filter_by(degree_enrollment_id=e.id).first()
        stu = User.query.get(e.student_id)
        prog = MasterProgram.query.get(e.program_id)
        if case:
            out.append({
                "case_id": case.id,
                "student_name": stu.name if stu else "Student",
                "program_name": prog.program_name if prog else "Program",
                "destination_country": case.destination_country,
                "study_mode": case.study_mode,
                "visa_status": case.visa_status,
                "travel_status": case.travel_status,
            })
    return jsonify({"students": out}), 200


@masters_bp.route("/university/international-students/<int:case_id>/visa-status", methods=["PUT"])
@jwt_required()
def university_update_visa_status(case_id):
    user = _current_user()
    uni = _user_university(user)
    if not uni:
        return jsonify({"message": "University access required"}), 403

    case = InternationalStudentCase.query.get(case_id)
    if not case:
        return jsonify({"message": "Case not found"}), 404
    enr = DegreeEnrollment.query.get(case.degree_enrollment_id)
    if not enr or enr.university_id != uni.id:
        return jsonify({"message": "Access denied"}), 403

    data = request.get_json(silent=True) or {}
    if data.get("visa_status"):
        case.visa_status = data["visa_status"]
    if data.get("travel_status"):
        case.travel_status = data["travel_status"]
    db.session.commit()
    return jsonify({"message": "Visa status updated"}), 200


@masters_bp.route("/international-students/pre-departure", methods=["PUT"])
@jwt_required()
def update_my_predeparture():
    user = _current_user()
    if not user or user.role != "student":
        return jsonify({"message": "Student access required"}), 403
    enr = DegreeEnrollment.query.filter_by(student_id=user.id).first()
    if not enr:
        return jsonify({"message": "No active enrollment found"}), 404
    case = InternationalStudentCase.query.filter_by(degree_enrollment_id=enr.id).first()
    if not case:
        return jsonify({"message": "International case not found"}), 404

    data = request.get_json(silent=True) or {}
    case.predeparture_status = json.dumps(data.get("checklist") or {})
    db.session.commit()
    return jsonify({"message": "Pre-departure checklist saved"}), 200


@masters_bp.route("/degree-applications/<int:app_id>/documents", methods=["GET", "POST"])
@jwt_required()
def degree_application_documents(app_id):
    import os
    from werkzeug.utils import secure_filename
    from flask import current_app
    from models.masters import ApplicationDocument

    user = _current_user()
    if not user:
        return jsonify({"message": "Unauthorized"}), 401

    app_rec = DegreeApplication.query.get(app_id)
    if not app_rec:
        return jsonify({"message": "Application not found"}), 404

    if user.role == "student" and app_rec.student_id != user.id:
        return jsonify({"message": "Access denied"}), 403
    elif user.role == "university":
        uni = _user_university(user)
        if not uni or app_rec.university_id != uni.id:
            return jsonify({"message": "Access denied"}), 403
    elif user.role not in ("student", "university", "admin", "super_admin"):
        return jsonify({"message": "Access denied"}), 403

    if request.method == "GET":
        docs = ApplicationDocument.query.filter_by(application_id=app_id).order_by(ApplicationDocument.uploaded_at.desc()).all()
        return jsonify({
            "documents": [
                {
                    "id": d.id,
                    "document_type": d.document_type,
                    "original_filename": d.original_filename,
                    "verification_status": d.verification_status,
                    "remarks": d.remarks,
                    "uploaded_at": d.uploaded_at.isoformat(),
                }
                for d in docs
            ]
        }), 200

    if user.role != "student" or app_rec.student_id != user.id:
        return jsonify({"message": "Only the owning student can upload documents"}), 403

    file = request.files.get("file")
    doc_type = (request.form.get("document_type") or "").strip()
    if not file or not file.filename or not doc_type:
        return jsonify({"message": "File and document_type are required"}), 400

    allowed_ext = {".pdf", ".png", ".jpg", ".jpeg"}
    allowed_mime = {"application/pdf", "image/png", "image/jpeg"}
    _, ext = os.path.splitext(file.filename.lower())
    if ext not in allowed_ext:
        return jsonify({"message": "Invalid file type. Allowed: PDF, PNG, JPG"}), 400
    if (file.mimetype or "").lower() not in allowed_mime:
        return jsonify({"message": "Invalid MIME type"}), 400

    file.stream.seek(0, os.SEEK_END)
    size_bytes = file.stream.tell()
    file.stream.seek(0)
    if size_bytes > 5 * 1024 * 1024:
        return jsonify({"message": "File exceeds 5MB maximum size"}), 413

    upload_dir = os.path.realpath(os.path.join(current_app.root_path, "private_uploads", "degree_documents", str(app_id)))
    os.makedirs(upload_dir, exist_ok=True)
    safe_name = secure_filename(file.filename)
    if not safe_name:
        return jsonify({"message": "Invalid filename"}), 400
    stored_name = f"{secrets.token_hex(6)}_{safe_name}"
    file_path = os.path.realpath(os.path.join(upload_dir, stored_name))
    if not file_path.startswith(upload_dir + os.sep):
        return jsonify({"message": "Invalid file path"}), 400
    file.save(file_path)

    doc = ApplicationDocument(
        application_id=app_id,
        document_type=doc_type,
        file_path=file_path,
        original_filename=safe_name,
        verification_status="pending",
    )
    db.session.add(doc)
    db.session.commit()
    return jsonify({"message": "Document uploaded", "document": {"id": doc.id, "document_type": doc.document_type, "original_filename": doc.original_filename, "verification_status": doc.verification_status}}), 201


@masters_bp.route("/degree-documents/<int:doc_id>/download", methods=["GET"])
@jwt_required()
def download_degree_document(doc_id):
    import os
    from flask import send_file
    from models.masters import ApplicationDocument

    user = _current_user()
    if not user:
        return jsonify({"message": "Unauthorized"}), 401

    doc = ApplicationDocument.query.get(doc_id)
    if not doc:
        return jsonify({"message": "Document not found"}), 404

    app_rec = DegreeApplication.query.get(doc.application_id)
    if not app_rec:
        return jsonify({"message": "Application not found"}), 404

    if user.role == "student" and app_rec.student_id != user.id:
        return jsonify({"message": "Access denied"}), 403
    elif user.role == "university":
        uni = _user_university(user)
        if not uni or app_rec.university_id != uni.id:
            return jsonify({"message": "Access denied"}), 403
    elif user.role not in ("student", "university", "admin", "super_admin"):
        return jsonify({"message": "Access denied"}), 403

    if not os.path.isfile(doc.file_path):
        return jsonify({"message": "File not found on server"}), 404
    return send_file(doc.file_path, as_attachment=True, download_name=doc.original_filename)
