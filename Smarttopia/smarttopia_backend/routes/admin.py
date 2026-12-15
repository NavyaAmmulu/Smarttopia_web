from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from functools import wraps
from extensions import db, bcrypt
from models.user import User
from models.course import Course
from models.enrollment import Enrollment
from models.progress import Progress
from models.lesson import Lesson
from datetime import datetime, timedelta

from zoneinfo import ZoneInfo
from sqlalchemy import func
from models.partner import Partner
from models.payment import Payment
from models.university import University
from services.email_service import send_account_created_email
from utils.validators import is_valid_email, normalize_email, sanitize_text

admin_bp = Blueprint('admin', __name__)


# ==============================
# ADMIN AUTHENTICATION
# ==============================

def admin_required(fn):

    @wraps(fn)
    @jwt_required()
    def wrapper(*args, **kwargs):

        user_id = get_jwt_identity()
        user = db.session.get(User, int(user_id))

        if not user or user.role not in ['admin', 'super_admin']:
            return jsonify({
                "message": "Admin access only"
            }), 403

        return fn(*args, **kwargs)

    return wrapper


# ==============================
# SUPER ADMIN AUTHENTICATION
# ==============================

def super_admin_required(fn):

    @wraps(fn)
    @jwt_required()
    def wrapper(*args, **kwargs):

        user_id = get_jwt_identity()
        user = db.session.get(User, int(user_id))

        if not user or user.role != 'super_admin':
            return jsonify({
                "message": "Super Admin access only"
            }), 403

        return fn(*args, **kwargs)

    return wrapper


# ==============================
# ADMIN DASHBOARD
# ==============================

@admin_bp.route('/admin/dashboard', methods=['GET'])
@admin_required
def admin_dashboard():

    total_students = User.query.filter_by(
        role='student'
    ).count()

    total_admins = User.query.filter_by(
        role='admin'
    ).count()
    total_universities = User.query.filter_by(
    role='university'
    ).count()

    total_courses = Course.query.count()

    total_lessons = Lesson.query.count()

    total_enrollments = Enrollment.query.count()

    return jsonify({
        "message": "Welcome to Admin Dashboard",
        "total_students": total_students,
        "total_admins": total_admins,
        "total_courses": total_courses,
        "total_lessons": total_lessons,
        "total_enrollments": total_enrollments,
        "total_universities": total_universities
    }), 200


# ==============================
# GET ALL STUDENTS
# ==============================

@admin_bp.route('/admin/students', methods=['GET'])
@admin_required
def get_all_students():

    students = User.query.filter_by(role='student').all()

    student_list = []

    for student in students:

        student_list.append({
            "id": student.id,
            "name": student.name,
            "email": student.email,
            "role": student.role,
            "created_at": student.created_at
        })

    return jsonify({
        "total_students": len(student_list),
        "students": student_list
    }), 200


# ==============================
# GET SINGLE STUDENT
# ==============================

@admin_bp.route('/admin/students/<int:student_id>', methods=['GET'])
@admin_required
def get_student(student_id):

    student = User.query.filter_by(
        id=student_id,
        role='student'
    ).first()

    if not student:
        return jsonify({
            "message": "Student not found"
        }), 404

    return jsonify({
        "id": student.id,
        "name": student.name,
        "email": student.email,
        "role": student.role,
        "created_at": student.created_at
    }), 200


# ==============================
# DELETE STUDENT
# ==============================

@admin_bp.route('/admin/students/<int:student_id>', methods=['DELETE'])
@admin_required
def delete_student(student_id):

    student = User.query.filter_by(
        id=student_id,
        role='student'
    ).first()

    if not student:
        return jsonify({
            "message": "Student not found"
        }), 404

    Enrollment.query.filter_by(
        user_id=student_id
    ).delete()

    db.session.delete(student)
    db.session.commit()

    return jsonify({
        "message": "Student deleted successfully"
    }), 200


# ==============================
# GET ALL ENROLLMENTS
# ==============================
@admin_bp.route('/admin/enrollments', methods=['GET'])
@admin_required
def admin_enrollments():

    enrollments = Enrollment.query.all()

    enrollment_list = []

    now = datetime.utcnow()
    seven_days_ago = now - timedelta(days=7)

    for enrollment in enrollments:

        user = db.session.get(User, enrollment.user_id)
        course = db.session.get(Course, enrollment.course_id)

        if not course:
            continue

        # Total published lessons
        total_lessons = Lesson.query.filter_by(
            course_id=course.id,
            is_published=True
        ).count()

        # Completed lessons
        completed_lessons = (
            db.session.query(Progress)
            .join(Lesson, Progress.lesson_id == Lesson.id)
            .filter(
                Progress.user_id == enrollment.user_id,
                Progress.is_completed == True,
                Lesson.course_id == course.id,
                Lesson.is_published == True
            )
            .count()
        )

        # Latest learning activity
        progress_records = (
            db.session.query(Progress.last_watched_at)
            .join(Lesson, Progress.lesson_id == Lesson.id)
            .filter(
                Progress.user_id == enrollment.user_id,
                Lesson.course_id == course.id,
                Lesson.is_published == True,
                Progress.last_watched_at.isnot(None)
            )
            .all()
        )

        activities = [
            record[0] for record in progress_records
            if record[0] is not None
        ]

        last_activity = (
            max(activities) if activities
            else enrollment.enrolled_at
        )

        # Automatic status calculation
        if total_lessons > 0 and completed_lessons >= total_lessons:

            enrollment.status = 'completed'

        elif last_activity and last_activity >= seven_days_ago:

            enrollment.status = 'active'

        else:

            enrollment.status = 'inactive'

        enrollment_list.append({
            "enrollment_id": enrollment.id,

            "student_id": enrollment.user_id,
            "student_name": user.name if user else None,
            "student_email": user.email if user else None,

            "course_id": enrollment.course_id,
            "course_name": course.title,

            # University Information
            "university_id": course.university_id,
            "university_name": (
                course.university.name
                if course.university
                else "Platform Course"
            ),

            "enrolled_at": (
                enrollment.enrolled_at.strftime("%Y-%m-%d %H:%M:%S")
                if enrollment.enrolled_at else None
            ),

            "last_activity": (
                last_activity.strftime("%Y-%m-%d %H:%M:%S")
                if last_activity else None
            ),

            "completed_lessons": completed_lessons,
            "total_lessons": total_lessons,
            "status": enrollment.status
        })
    db.session.commit()

    return jsonify({
        "total_enrollments": len(enrollment_list),
        "enrollments": enrollment_list
    }), 200





# ==============================
# CREATE ADMIN
# ==============================

@admin_bp.route('/admin/create-admin', methods=['POST'])
@super_admin_required
def create_admin():

    data = request.get_json() or {}

    name = data.get('name')
    email = data.get('email')
    password = data.get('password')

    if not name or not email or not password:
        return jsonify({
            "message": "All fields are required"
        }), 400

    name = sanitize_text(name, max_length=100, allow_newlines=False)
    email = normalize_email(email)

    if not name or len(name) < 2:
        return jsonify({
            "message": "Name must contain at least 2 characters"
        }), 400

    if not is_valid_email(email):
        return jsonify({
            "message": "Please enter a valid email address"
        }), 400

    if len(password) < 8:
        return jsonify({
            "message": "Password must be at least 8 characters"
        }), 400

    existing_user = User.query.filter_by(
        email=email
    ).first()

    if existing_user:
        return jsonify({
            "message": "Email already exists"
        }), 409

    hashed_password = bcrypt.generate_password_hash(
        password
    ).decode('utf-8')

    new_admin = User(
        name=name,
        email=email,
        password=hashed_password,
        role='admin',
        must_change_password=True
    )

    db.session.add(new_admin)
    db.session.commit()

    send_account_created_email(
        user_name=new_admin.name,
        user_email=new_admin.email,
        role_label="Administrator",
        login_path="/admin-login",
        login_password=password
    )

    return jsonify({
        "message": "Admin created successfully",
        "admin": {
            "id": new_admin.id,
            "name": new_admin.name,
            "email": new_admin.email,
            "role": new_admin.role
        }
    }), 201


# ==============================
# ADMIN MANAGEMENT
# ==============================

@admin_bp.route('/admin/manage-admins', methods=['GET'])
@super_admin_required
def get_all_admins():

    admins = User.query.filter_by(
        role='admin'
    ).all()

    admin_list = []

    for admin in admins:

        admin_list.append({
            "id": admin.id,
            "name": admin.name,
            "email": admin.email,
            "role": admin.role,
            "created_at": (
                admin.created_at.strftime("%Y-%m-%d")
                if admin.created_at else None
            )
        })

    return jsonify({
        "total_admins": len(admin_list),
        "admins": admin_list
    }), 200


# ============================================
# SUPER ADMIN DASHBOARD ANALYTICS
# ============================================

@admin_bp.route('/super-admin/dashboard', methods=['GET'])
@super_admin_required
def super_admin_dashboard():


    try:

        # USER STATISTICS

        total_students = User.query.filter_by(
            role='student'
        ).count()

        total_admins = User.query.filter_by(
            role='admin'
        ).count()

        total_universities = User.query.filter_by(
            role='university'
        ).count()


        # COURSE STATISTICS

        total_courses = Course.query.count()

        total_lessons = Lesson.query.count()

        published_courses = Course.query.filter_by(
            is_published=True
        ).count()


        # ENROLLMENT STATISTICS

        total_enrollments = Enrollment.query.count()

        completed_enrollments = Enrollment.query.filter_by(
            status='completed'
        ).count()


        # PARTNER STATISTICS

        total_partners = Partner.query.count()

        active_partners = Partner.query.filter_by(
            is_published=True
        ).count()


        # PAYMENT STATISTICS
        # Existing payment.py uses status = "Paid"

        successful_payments = Payment.query.filter_by(
            status='Paid'
        )

        total_revenue = db.session.query(
            func.coalesce(func.sum(Payment.amount), 0)
        ).filter(
            Payment.status == 'Paid'
        ).scalar()

        total_payments = Payment.query.count()

        successful_payment_count = successful_payments.count()


        # RESPONSE

        return jsonify({

            "success": True,

            "users": {
                "total_students": total_students,
                "total_admins": total_admins,
                "total_universities": total_universities
            },

            "courses": {
                "total_courses": total_courses,
                "total_lessons": total_lessons,
                "published_courses": published_courses
            },

            "enrollments": {
                "total_enrollments": total_enrollments,
                "completed_enrollments": completed_enrollments
            },

            "partners": {
                "total_partners": total_partners,
                "active_partners": active_partners
            },

            "payments": {
                "total_payments": total_payments,
                "successful_payments": successful_payment_count,
                "total_revenue": float(total_revenue or 0)
            }

        }), 200

    except Exception:

        db.session.rollback()

        import traceback
        traceback.print_exc()

        return jsonify({
            "success": False,
            "message": "Unable to load Super Admin Dashboard"
        }), 500


@admin_bp.route('/super-admin/revenue-analytics', methods=['GET'])
@super_admin_required
def super_admin_revenue_analytics():

    try:
        from datetime import datetime, timedelta
        from calendar import month_name, monthrange

        # Read filter parameters
        period = request.args.get('period', 'year').lower()
        selected_year = request.args.get('year', type=int)
        selected_month = request.args.get('month', type=int)

        now = datetime.utcnow()

        if not selected_year:
            selected_year = now.year

        # Determine date range and graph grouping
        if period == 'today':

            start_date = datetime(now.year, now.month, now.day)
            end_date = start_date + timedelta(days=1)

            group_type = 'hour'

        elif period == 'week':

            start_date = datetime(
                now.year, now.month, now.day
            ) - timedelta(days=now.weekday())

            end_date = start_date + timedelta(days=7)

            group_type = 'day'

        elif period == 'month':

            if not selected_month:
                selected_month = now.month

            if selected_month < 1 or selected_month > 12:
                return jsonify({
                    "success": False,
                    "message": "Invalid month"
                }), 400

            start_date = datetime(
                selected_year,
                selected_month,
                1
            )

            if selected_month == 12:
                end_date = datetime(selected_year + 1, 1, 1)
            else:
                end_date = datetime(
                    selected_year,
                    selected_month + 1,
                    1
                )

            group_type = 'day'

        elif period == 'year':

            start_date = datetime(selected_year, 1, 1)
            end_date = datetime(selected_year + 1, 1, 1)

            group_type = 'month'

        else:
            return jsonify({
                "success": False,
                "message": "Invalid revenue filter"
            }), 400

        # Fetch successful payments within selected period
        payments = Payment.query.filter(
            Payment.status == 'Paid',
            Payment.paid_at.isnot(None),
            Payment.paid_at >= start_date,
            Payment.paid_at < end_date
        ).all()

        # Prepare graph buckets
        revenue_map = {}

        if group_type == 'hour':
            labels = [f"{hour:02d}:00" for hour in range(24)]
            keys = list(range(24))

        elif period == 'week':
            labels = [
                (start_date + timedelta(days=i)).strftime('%a')
                for i in range(7)
            ]
            keys = [
                (start_date + timedelta(days=i)).date()
                for i in range(7)
            ]

        elif period == 'month':
            total_days = monthrange(
                selected_year,
                selected_month
            )[1]

            labels = [str(day) for day in range(1, total_days + 1)]
            keys = list(range(1, total_days + 1))

        else:
            labels = [
                month_name[month][:3]
                for month in range(1, 13)
            ]
            keys = list(range(1, 13))

        for key in keys:
            revenue_map[key] = {
                "revenue": 0,
                "payments": 0
            }

        # Group payment records in Python
        for payment in payments:

            paid_at = payment.paid_at

            if group_type == 'hour':
                key = paid_at.hour

            elif period == 'week':
                key = paid_at.date()

            elif period == 'month':
                key = paid_at.day

            else:
                key = paid_at.month

            if key in revenue_map:
                revenue_map[key]["revenue"] += float(
                    payment.amount or 0
                )
                revenue_map[key]["payments"] += 1

        # Build graph response
        chart_data = []

        for index, key in enumerate(keys):

            chart_data.append({
                "label": labels[index],
                "revenue": round(
                    revenue_map[key]["revenue"], 2
                ),
                "payments": revenue_map[key]["payments"]
            })

        # Calculate selected-period summary
        total_revenue = sum(
            item["revenue"] for item in chart_data
        )

        successful_payments = sum(
            item["payments"] for item in chart_data
        )

        return jsonify({
            "success": True,
            "period": period,
            "year": selected_year,
            "month": selected_month,
            "total_revenue": round(total_revenue, 2),
            "successful_payments": successful_payments,
            "chart_data": chart_data,
            "monthly_revenue": chart_data
        }), 200

    except Exception:

        db.session.rollback()

        import traceback
        traceback.print_exc()

        return jsonify({
            "success": False,
            "message": "Unable to load revenue analytics"
        }), 500

# ============================================
# UNIVERSITY ANALYTICS DROPDOWN OPTIONS
# ============================================

@admin_bp.route(
    '/super-admin/university-analytics/universities',
    methods=['GET']
)
@super_admin_required
def university_analytics_universities():

    try:

        universities = University.query.order_by(
            University.name.asc()
        ).all()

        return jsonify({
            "success": True,
            "universities": [
                {
                    "id": university.id,
                    "name": university.name,
                    "is_active": university.is_active
                }
                for university in universities
            ]
        }), 200

    except Exception:

        db.session.rollback()

        import traceback
        traceback.print_exc()

        return jsonify({
            "success": False,
            "message": "Unable to load universities"
        }), 500


# ============================================
# UNIVERSITY ANALYTICS COURSE DROPDOWN
# ============================================

@admin_bp.route(
    '/super-admin/university-analytics/courses',
    methods=['GET']
)
@super_admin_required
def university_analytics_courses():

    try:

        university_id = request.args.get(
            'university_id',
            type=int
        )

        query = Course.query.filter(
            Course.university_id.isnot(None)
        )

        if university_id is not None:

            university = db.session.get(
                University,
                university_id
            )

            if not university:
                return jsonify({
                    "success": False,
                    "message": "University not found"
                }), 404

            query = query.filter(
                Course.university_id == university_id
            )

        courses = query.order_by(
            Course.title.asc()
        ).all()

        return jsonify({
            "success": True,
            "courses": [
                {
                    "id": course.id,
                    "title": course.title,
                    "university_id": course.university_id,
                    "university_name": (
                        course.university.name
                        if course.university else None
                    )
                }
                for course in courses
            ]
        }), 200

    except Exception:

        db.session.rollback()

        import traceback
        traceback.print_exc()

        return jsonify({
            "success": False,
            "message": "Unable to load courses"
        }), 500


# ============================================
# SUPER ADMIN UNIVERSITY ANALYTICS
# ============================================

@admin_bp.route(
    '/super-admin/university-analytics',
    methods=['GET']
)
@super_admin_required
def super_admin_university_analytics():

    try:

        from calendar import month_name, monthrange

        period = request.args.get(
            'period', 'year'
        ).lower()

        selected_year = request.args.get(
            'year', type=int
        )

        selected_month = request.args.get(
            'month', type=int
        )

        university_id = request.args.get(
            'university_id', type=int
        )

        course_id = request.args.get(
            'course_id', type=int
        )

        now = datetime.utcnow()

        if not selected_year:
            selected_year = now.year

        # DATE RANGE

        if period == 'today':

            start_date = datetime(
                now.year, now.month, now.day
            )

            end_date = start_date + timedelta(days=1)

            group_type = 'hour'

        elif period == 'week':

            start_date = datetime(
                now.year, now.month, now.day
            ) - timedelta(days=now.weekday())

            end_date = start_date + timedelta(days=7)

            group_type = 'day'

        elif period == 'month':

            if not selected_month:
                selected_month = now.month

            if not 1 <= selected_month <= 12:
                return jsonify({
                    "success": False,
                    "message": "Invalid month"
                }), 400

            start_date = datetime(
                selected_year,
                selected_month,
                1
            )

            if selected_month == 12:
                end_date = datetime(
                    selected_year + 1, 1, 1
                )
            else:
                end_date = datetime(
                    selected_year,
                    selected_month + 1,
                    1
                )

            group_type = 'day'

        elif period == 'year':

            start_date = datetime(
                selected_year, 1, 1
            )

            end_date = datetime(
                selected_year + 1, 1, 1
            )

            group_type = 'month'

        else:

            return jsonify({
                "success": False,
                "message": "Invalid analytics filter"
            }), 400

        # UNIVERSITY FILTER

        selected_university = None

        if university_id is not None:

            selected_university = db.session.get(
                University,
                university_id
            )

            if not selected_university:
                return jsonify({
                    "success": False,
                    "message": "University not found"
                }), 404

        # COURSE FILTER

        selected_course = None

        if course_id is not None:

            selected_course = db.session.get(
                Course,
                course_id
            )

            if not selected_course or not selected_course.university_id:
                return jsonify({
                    "success": False,
                    "message": "University course not found"
                }), 404

            if (
                university_id is not None
                and selected_course.university_id != university_id
            ):
                return jsonify({
                    "success": False,
                    "message": "Selected course does not belong to this university"
                }), 400

            # When a course is selected under All Universities,
            # use that course's university for registration analytics.
            if selected_university is None:

                selected_university = db.session.get(
                    University,
                    selected_course.university_id
                )

        # UNIVERSITY SUMMARY

        university_query = University.query

        if selected_university:

            university_query = university_query.filter(
                University.id == selected_university.id
            )

        total_universities = university_query.count()

        active_universities = university_query.filter_by(
            is_active=True
        ).count()

        # COURSE SUMMARY

        course_query = Course.query.filter(
            Course.university_id.isnot(None)
        )

        if selected_university:

            course_query = course_query.filter(
                Course.university_id == selected_university.id
            )

        if selected_course:

            course_query = course_query.filter(
                Course.id == selected_course.id
            )

        total_courses = course_query.count()

        # PERIOD REGISTRATIONS

        registration_query = University.query.filter(
            University.created_at.isnot(None),
            University.created_at >= start_date,
            University.created_at < end_date
        )

        if selected_university:

            registration_query = registration_query.filter(
                University.id == selected_university.id
            )

        universities = registration_query.all()

        # PERIOD COURSE UPLOADS

        period_course_query = course_query.filter(
            Course.created_at.isnot(None),
            Course.created_at >= start_date,
            Course.created_at < end_date
        )

        courses = period_course_query.all()

        # GRAPH LABELS

        if group_type == 'hour':

            labels = [
                f"{hour:02d}:00"
                for hour in range(24)
            ]

            keys = list(range(24))

        elif period == 'week':

            labels = [
                (start_date + timedelta(days=i)).strftime('%a')
                for i in range(7)
            ]

            keys = [
                (start_date + timedelta(days=i)).date()
                for i in range(7)
            ]

        elif period == 'month':

            total_days = monthrange(
                selected_year,
                selected_month
            )[1]

            labels = [
                str(day)
                for day in range(1, total_days + 1)
            ]

            keys = list(range(1, total_days + 1))

        else:

            labels = [
                month_name[month][:3]
                for month in range(1, 13)
            ]

            keys = list(range(1, 13))

        # INITIALIZE GRAPH

        analytics_map = {}

        for key in keys:

            analytics_map[key] = {
                "registrations": 0,
                "courses": 0
            }

        # REGISTRATION COUNTS

        for university in universities:

            created_at = university.created_at

            if group_type == 'hour':
                key = created_at.hour

            elif period == 'week':
                key = created_at.date()

            elif period == 'month':
                key = created_at.day

            else:
                key = created_at.month

            if key in analytics_map:
                analytics_map[key]["registrations"] += 1

        # COURSE UPLOAD COUNTS

        for course in courses:

            created_at = course.created_at

            if group_type == 'hour':
                key = created_at.hour

            elif period == 'week':
                key = created_at.date()

            elif period == 'month':
                key = created_at.day

            else:
                key = created_at.month

            if key in analytics_map:
                analytics_map[key]["courses"] += 1

        # GRAPH RESPONSE

        chart_data = []

        for index, key in enumerate(keys):

            chart_data.append({
                "label": labels[index],
                "registrations": analytics_map[key]["registrations"],
                "courses": analytics_map[key]["courses"]
            })

        period_registrations = sum(
            item["registrations"]
            for item in chart_data
        )

        period_courses = sum(
            item["courses"]
            for item in chart_data
        )

        return jsonify({

            "success": True,

            "period": period,
            "year": selected_year,
            "month": selected_month,

            "selected_university": (
                {
                    "id": selected_university.id,
                    "name": selected_university.name
                }
                if selected_university else None
            ),

            "selected_course": (
                {
                    "id": selected_course.id,
                    "title": selected_course.title
                }
                if selected_course else None
            ),

            "summary": {
                "total_universities": total_universities,
                "active_universities": active_universities,
                "period_registrations": period_registrations,
                "total_courses": total_courses,
                "period_courses": period_courses
            },

            "chart_data": chart_data

        }), 200

    except Exception:

        db.session.rollback()

        import traceback
        traceback.print_exc()

        return jsonify({
            "success": False,
            "message": "Unable to load university analytics"
        }), 500


    