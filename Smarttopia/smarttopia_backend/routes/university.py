import os
import uuid

from flask import Blueprint, request, jsonify, current_app
from werkzeug.utils import secure_filename
from flask_jwt_extended import jwt_required, get_jwt_identity

from datetime import datetime, timedelta
from calendar import monthrange

from extensions import db, bcrypt
from models.user import User
from models.university import University
from models.course import Course
from models.payment import Payment
from models.enrollment import Enrollment
from services.email_service import send_account_created_email

university_bp = Blueprint('university', __name__)

# =========================
# UNIVERSITY LOGO SETTINGS
# =========================

ALLOWED_LOGO_EXTENSIONS = {
    'png',
    'jpg',
    'jpeg',
    'webp'
}


def allowed_logo_file(filename):
    return (
        '.' in filename
        and filename.rsplit('.', 1)[1].lower()
        in ALLOWED_LOGO_EXTENSIONS
    )

def get_current_user():
    user_id = get_jwt_identity()
    return db.session.get(User, int(user_id))


def get_current_university():

    user = get_current_user()

    if not user or user.role != 'university':
        return None

    return University.query.filter_by(
        user_id=user.id,
        is_active=True
    ).first()

    return University.query.filter_by(user_id=user.id).first()


def is_super_admin(user):
    return user and user.role == 'super_admin'

# Create University + Login Account
@university_bp.route('/admin/universities', methods=['POST'])
@jwt_required()
def create_university():

    admin = get_current_user()

    if not is_super_admin(admin):
        return jsonify({
            "message": "Only Super Admin can create university accounts"
        }), 403

    # Support both JSON and multipart form data
    if request.content_type and 'multipart/form-data' in request.content_type:
        data = request.form
    else:
        data = request.get_json(silent=True) or {}

    name = data.get('name', '').strip()
    email = data.get('email', '').strip().lower()
    password = data.get('password', '')
    logo_url = data.get('logo_url', '').strip() if data.get('logo_url') else None

    if not name or not email or not password:
        return jsonify({
            "message": "University name, email and password are required"
        }), 400

    if len(password) < 8:
        return jsonify({
            "message": "Password must contain at least 8 characters"
        }), 400

    logo_file = request.files.get('logo')

    if logo_file and logo_file.filename:
        if not allowed_logo_file(logo_file.filename):
            return jsonify({
                "message": "Only PNG, JPG, JPEG and WEBP images are allowed"
            }), 400

        upload_folder = current_app.config.get(
            'UPLOAD_FOLDER',
            os.path.join(current_app.root_path, 'uploads')
        )
        os.makedirs(upload_folder, exist_ok=True)

        filename = f"{uuid.uuid4().hex}_{secure_filename(logo_file.filename)}"
        logo_path = os.path.join(upload_folder, filename)
        logo_file.save(logo_path)

        logo_url = f"/uploads/{filename}"

    existing_user = User.query.filter_by(email=email).first()

    if existing_user:
        return jsonify({
            "message": "This email is already registered"
        }), 409

    try:
        university_user = User(
            name=name,
            email=email,
            password=bcrypt.generate_password_hash(password).decode('utf-8'),
            role='university',
            must_change_password=True
        )

        db.session.add(university_user)
        db.session.flush()

        education_type = (data.get('education_type') or '').strip()
        if education_type not in ('courses_only', 'masters_only', 'both'):
            return jsonify({"message": "Valid education_type (courses_only, masters_only, or both) is required"}), 400

        country = (data.get('country_code') or data.get('country') or '').strip().upper()[:10] or None
        country_name = (data.get('country_name') or '').strip()[:100] or None

        university = University(
            name=name,
            logo_url=logo_url,
            user_id=university_user.id,
            is_active=True,
            education_type=education_type,
            country=country,
            country_code=country,
            country_name=country_name
        )

        db.session.add(university)
        db.session.commit()

        email_result = send_account_created_email(
            user_name=university_user.name,
            user_email=university_user.email,
            role_label="University",
            login_path="/login",
            login_password=password,
        )

        return jsonify({
            "message": "University and login account created successfully",
            "email_sent": email_result["success"],
            "university": {
                "id": university.id,
                "name": university.name,
                "email": university_user.email,
                "logo_url": university.logo_url,
                "user_id": university_user.id,
                "is_active": university.is_active
            }
        }), 201

    except Exception as e:
        db.session.rollback()
        print("University Creation Error:", str(e))

        return jsonify({
            "message": "Unable to create university"
        }), 500

# =====================================
# GET ALL UNIVERSITIES WITH THEIR COURSES
# ADMIN / SUPER ADMIN
# =====================================

@university_bp.route('/admin/universities', methods=['GET'])
@jwt_required()
def get_universities():

    admin = get_current_user()

    if not admin or admin.role not in ['admin', 'super_admin']:
        return jsonify({
            "message": "Only Admin and Super Admin can view universities"
        }), 403

    universities = University.query.order_by(
        University.created_at.desc()
    ).all()

    university_list = []

    for university in universities:

        courses = Course.query.filter_by(
            university_id=university.id
        ).order_by(
            Course.created_at.desc()
        ).all()

        course_list = []

        for course in courses:

            course_list.append({
                "id": course.id,
                "title": course.title,
                "description": course.description,
                "instructor": course.instructor,
                "category": course.category,
                "level": course.level,
                "duration": course.duration,
                "price": course.price,
                "image_url": course.image_url,
                "is_published": course.is_published,
                "approval_status": course.approval_status,
                "created_at": (
                    course.created_at.isoformat()
                    if course.created_at else None
                )
            })

        university_list.append({
            "id": university.id,
            "name": university.name,
            "logo_url": university.logo_url,
            "email": (
                university.user.email
                if university.user else None
            ),
            "user_id": university.user_id,
            "is_active": university.is_active,
            "education_type": university.education_type,
            "country": university.country,
            "country_code": university.country_code,
            "country_name": university.country_name,
            "created_at": (
                university.created_at.isoformat()
                if university.created_at else None
            ),
            "total_courses": len(course_list),
            "courses": course_list
        })

    return jsonify({
        "total_universities": len(university_list),
        "universities": university_list
    }), 200


@university_bp.route('/admin/universities/<int:university_id>', methods=['PUT'])
@jwt_required()
def update_university(university_id):
    admin = get_current_user()
    if not is_super_admin(admin):
        return jsonify({"message": "Only Super Admin can edit university accounts"}), 403

    university = University.query.get(university_id)
    if not university:
        return jsonify({"message": "University not found"}), 404

    if request.content_type and 'multipart/form-data' in request.content_type:
        data = request.form
    else:
        data = request.get_json(silent=True) or {}

    if 'name' in data and data.get('name') is not None:
        name = str(data.get('name')).strip()
        if not name:
            return jsonify({"message": "University name cannot be empty"}), 400
        university.name = name
        if university.user:
            university.user.name = name

    if 'email' in data and data.get('email') is not None:
        email = str(data.get('email')).strip().lower()
        if not email:
            return jsonify({"message": "Email cannot be empty"}), 400
        if university.user and email != university.user.email:
            existing = User.query.filter(User.email == email, User.id != university.user.id).first()
            if existing:
                return jsonify({"message": "This email is already registered"}), 409
            university.user.email = email

    if 'education_type' in data and data.get('education_type') is not None:
        education_type = str(data.get('education_type')).strip()
        if education_type not in ('courses_only', 'masters_only', 'both'):
            return jsonify({"message": "Valid education_type (courses_only, masters_only, or both) is required"}), 400
        university.education_type = education_type

    if 'country_code' in data or 'country' in data:
        country = (data.get('country_code') or data.get('country') or '').strip().upper()[:10] or None
        university.country = country
        university.country_code = country

    if 'country_name' in data:
        university.country_name = (data.get('country_name') or '').strip()[:100] or None

    if 'logo_url' in data and data.get('logo_url') is not None:
        logo_url = str(data.get('logo_url')).strip()
        if logo_url:
            university.logo_url = logo_url

    logo_file = request.files.get('logo')
    if logo_file and logo_file.filename:
        if not allowed_logo_file(logo_file.filename):
            return jsonify({"message": "Only PNG, JPG, JPEG and WEBP images are allowed"}), 400
        upload_folder = current_app.config.get(
            'UPLOAD_FOLDER',
            os.path.join(current_app.root_path, 'uploads')
        )
        os.makedirs(upload_folder, exist_ok=True)
        filename = f"{uuid.uuid4().hex}_{secure_filename(logo_file.filename)}"
        logo_file.save(os.path.join(upload_folder, filename))
        university.logo_url = f"/uploads/{filename}"

    try:
        db.session.commit()
        return jsonify({
            "message": "University updated successfully",
            "university": {
                "id": university.id,
                "name": university.name,
                "email": university.user.email if university.user else None,
                "logo_url": university.logo_url,
                "user_id": university.user_id,
                "is_active": university.is_active,
                "education_type": university.education_type,
                "country": university.country,
                "country_code": university.country_code,
                "country_name": university.country_name
            }
        }), 200
    except Exception as e:
        db.session.rollback()
        print("University Update Error:", str(e))
        return jsonify({"message": "Unable to update university"}), 500


@university_bp.route('/admin/universities/<int:university_id>/status', methods=['PATCH'])
@jwt_required()
def toggle_university_status(university_id):
    admin = get_current_user()
    if not is_super_admin(admin):
        return jsonify({"message": "Only Super Admin can update university status"}), 403

    university = University.query.get(university_id)
    if not university:
        return jsonify({"message": "University not found"}), 404

    data = request.get_json(silent=True) or {}
    if 'is_active' not in data or not isinstance(data.get('is_active'), bool):
        return jsonify({"message": "Boolean is_active field is required"}), 400

    university.is_active = data['is_active']
    if university.user:
        university.user.is_active = data['is_active']

    try:
        db.session.commit()
        return jsonify({
            "message": f"University {'activated' if university.is_active else 'deactivated'} successfully",
            "university": {
                "id": university.id,
                "name": university.name,
                "is_active": university.is_active
            }
        }), 200
    except Exception as e:
        db.session.rollback()
        print("University Status Update Error:", str(e))
        return jsonify({"message": "Unable to update university status"}), 500

# =====================================
# UNIVERSITY COURSE ENROLLMENTS
# =====================================

@university_bp.route('/university/enrollments', methods=['GET'])
@jwt_required()
def get_university_enrollments():

    university = get_current_university()

    if not university:
        return jsonify({
            "message": "Unauthorized university account"
        }), 403

    # Get only this university's courses
    courses = Course.query.filter_by(
        university_id=university.id
    ).all()

    course_ids = [
        course.id for course in courses
    ]

    if not course_ids:
        return jsonify({
            "university": university.name,
            "total_enrollments": 0,
            "enrollments": []
        }), 200

    # Fetch enrollments for university courses
    enrollment_records = Enrollment.query.join(
        Course,
        Enrollment.course_id == Course.id
    ).join(
        User,
        Enrollment.user_id == User.id
    ).filter(
        Course.university_id == university.id
    ).order_by(
        Enrollment.enrolled_at.desc()
    ).all()

    # Get successful payments
    paid_payments = Payment.query.filter(
        Payment.course_id.in_(course_ids),
        Payment.status == "Paid"
    ).all()

    # Map payments by student and course
    payment_map = {}

    for payment in paid_payments:

        key = (
            payment.user_id,
            payment.course_id
        )

        payment_map[key] = (
            payment_map.get(key, 0)
            + float(payment.amount or 0)
        )

    enrollment_list = []

    for enrollment in enrollment_records:

        student = db.session.get(
            User,
            enrollment.user_id
        )

        course = db.session.get(
            Course,
            enrollment.course_id
        )

        if not student or not course:
            continue

        key = (
            enrollment.user_id,
            enrollment.course_id
        )

        enrollment_list.append({

            "enrollment_id": enrollment.id,

            "student_id": student.id,
            "student_name": student.name,
            "student_email": student.email,

            "course_id": course.id,
            "course_name": course.title,

            "enrolled_at": (
                enrollment.enrolled_at.isoformat()
                if enrollment.enrolled_at else None
            ),

            "status": enrollment.status,

            "paid_amount": round(
                payment_map.get(key, 0),
                2
            )

        })

    return jsonify({

        "university": university.name,

        "total_enrollments": len(enrollment_list),

        "enrollments": enrollment_list

    }), 200

# =====================================
# UNIVERSITY REVENUE ANALYTICS
# =====================================

@university_bp.route('/university/analytics', methods=['GET'])
@jwt_required()
def get_university_analytics():

    university = get_current_university()

    if not university:
        return jsonify({
            "message": "Unauthorized university account"
        }), 403

    now = datetime.utcnow()

    week_start = (
        now - timedelta(days=now.weekday())
    ).replace(
        hour=0, minute=0, second=0, microsecond=0
    )

    month_start = now.replace(
        day=1, hour=0, minute=0,
        second=0, microsecond=0
    )

    year_start = now.replace(
        month=1, day=1, hour=0,
        minute=0, second=0, microsecond=0
    )

    # Get only this university's courses
    courses = Course.query.filter_by(
        university_id=university.id
    ).all()

    course_ids = [course.id for course in courses]

    # No courses available
    if not course_ids:

        return jsonify({
            "university": university.name,

            "revenue": {
                "total": 0,
                "weekly": 0,
                "monthly": 0,
                "yearly": 0
            },

            "successful_payments": 0,
            "total_enrollments": 0,

            "weekly_analysis": [],
            "monthly_analysis": [],
            "yearly_analysis": [],

            "course_revenue": []

        }), 200

    # Fetch only successful payments for this university
    payments = Payment.query.filter(
        Payment.course_id.in_(course_ids),
        Payment.status == "Paid",
        Payment.paid_at.isnot(None),
        Payment.paid_at <= now
    ).all()

    total_revenue = 0
    weekly_revenue = 0
    monthly_revenue = 0
    yearly_revenue = 0

    # Successful payment count
    successful_payments = len(payments)

    weekly_analysis = {}
    monthly_analysis = {}
    yearly_analysis = {}

    # =====================================
    # WEEKLY CHART DATA
    # Monday to Sunday
    # =====================================

    for i in range(7):

        day = (week_start + timedelta(days=i)).date()

        weekly_analysis[day.isoformat()] = 0

    # =====================================
    # MONTHLY CHART DATA
    # All days in current month
    # =====================================

    days_in_month = monthrange(
        now.year,
        now.month
    )[1]

    for day_number in range(1, days_in_month + 1):

        day = now.replace(
            day=day_number
        ).date()

        monthly_analysis[day.isoformat()] = 0

    # =====================================
    # YEARLY CHART DATA
    # January to December
    # =====================================

    for month_number in range(1, 13):

        month_key = f"{now.year}-{month_number:02d}"

        yearly_analysis[month_key] = 0

    # =====================================
    # CALCULATE REVENUE
    # =====================================

    for payment in payments:

        amount = float(payment.amount or 0)

        paid_at = payment.paid_at

        # Total lifetime revenue
        total_revenue += amount

        # Weekly revenue
        if week_start <= paid_at <= now:

            weekly_revenue += amount

            key = paid_at.date().isoformat()

            if key in weekly_analysis:
                weekly_analysis[key] += amount

        # Monthly revenue
        if month_start <= paid_at <= now:

            monthly_revenue += amount

            key = paid_at.date().isoformat()

            if key in monthly_analysis:
                monthly_analysis[key] += amount

        # Yearly revenue
        if year_start <= paid_at <= now:

            yearly_revenue += amount

            key = paid_at.strftime("%Y-%m")

            if key in yearly_analysis:
                yearly_analysis[key] += amount

    # =====================================
    # COURSE-WISE REVENUE
    # =====================================

    course_revenue = []

    for course in courses:

        course_payments = [
            payment for payment in payments
            if payment.course_id == course.id
        ]

        course_total = sum(
            float(payment.amount or 0)
            for payment in course_payments
        )

        enrollment_count = Enrollment.query.filter_by(
            course_id=course.id
        ).count()

        course_revenue.append({

            "course_id": course.id,

            "course_name": course.title,

            "total_enrollments": enrollment_count,

            "successful_payments": len(course_payments),

            "revenue": round(course_total, 2)

        })

    # =====================================
    # TOTAL ENROLLMENTS
    # =====================================

    total_enrollments = Enrollment.query.join(
        Course,
        Enrollment.course_id == Course.id
    ).filter(
        Course.university_id == university.id
    ).count()

    # =====================================
    # API RESPONSE
    # =====================================

    return jsonify({

        "university": university.name,

        "revenue": {

            "total": round(total_revenue, 2),

            "weekly": round(weekly_revenue, 2),

            "monthly": round(monthly_revenue, 2),

            "yearly": round(yearly_revenue, 2)

        },

        "successful_payments": successful_payments,

        "total_enrollments": total_enrollments,

        "weekly_analysis": [

            {
                "date": date,
                "revenue": round(amount, 2)
            }

            for date, amount in weekly_analysis.items()

        ],

        "monthly_analysis": [

            {
                "date": date,
                "revenue": round(amount, 2)
            }

            for date, amount in monthly_analysis.items()

        ],

        "yearly_analysis": [

            {
                "month": month,
                "revenue": round(amount, 2)
            }

            for month, amount in yearly_analysis.items()

        ],

        "course_revenue": course_revenue

    }), 200

