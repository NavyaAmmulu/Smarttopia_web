from models.user import User
import time
from datetime import datetime

import razorpay
from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity

from extensions import db
from models.payment import Payment
from models.course import Course
from models.coupon import Coupon
from models.enrollment import Enrollment
from models.university import University
from services.email_service import send_enrollment_confirmation_email

payment_bp = Blueprint('payment', __name__)

# =========================
# PAYMENT HISTORY
# =========================

@payment_bp.route('/payments/history', methods=['GET'])
@jwt_required()
def payment_history():

    user_id = int(get_jwt_identity())
    user = db.session.get(User, user_id)

    if not user:
        return jsonify({"message": "User not found"}), 404

    query = db.session.query(
        Payment, Course, User
    ).join(
        Course, Payment.course_id == Course.id
    ).join(
        User, Payment.user_id == User.id
    )

    # Student: Only own payments
    if user.role == 'student':
        query = query.filter(Payment.user_id == user_id)

    # University: Only payments for its own courses
    elif user.role == 'university':

        university = University.query.filter_by(
            user_id=user_id
        ).first()

        if not university:
            return jsonify({
                "message": "University account not found"
            }), 404

        query = query.filter(
            Course.university_id == university.id
        )

    # Super Admin: All payments
    elif user.role == 'super_admin':
        pass

    # Admin and other roles: No access
    else:
        return jsonify({
            "message": "You do not have permission to view payment history"
        }), 403

    payments = query.order_by(
        Payment.created_at.desc()
    ).all()

    result = []

    for payment, course, student in payments:
        result.append({
            "id": payment.id,
            "student_name": student.name,
            "student_email": student.email,
            "course_id": course.id,
            "course_name": course.title,
            "original_amount": payment.original_amount,
            "coupon_code": payment.coupon_code,
            "discount_amount": payment.discount_amount,
            "amount": payment.amount,
            "currency": payment.currency,
            "status": payment.status,
            "razorpay_order_id": payment.razorpay_order_id,
            "razorpay_payment_id": payment.razorpay_payment_id,
            "created_at": payment.created_at.isoformat() if payment.created_at else None,
            "paid_at": payment.paid_at.isoformat() if payment.paid_at else None
        })

    return jsonify({
        "payments": result,
        "total": len(result)
    }), 200

def get_client():
    key_id = current_app.config.get("RAZORPAY_KEY_ID")
    key_secret = current_app.config.get("RAZORPAY_KEY_SECRET")

    if not key_id or not key_secret:
        return None

    return razorpay.Client(auth=(key_id, key_secret))

# =========================
# COUPON VALIDATION
# =========================

def validate_coupon_for_course(code, course, user_id):

    if not code:
        return None, "Please enter a coupon code."

    coupon = Coupon.query.filter_by(
        code=code.strip().upper()
    ).first()

    if not coupon:
        return None, "Invalid coupon code."

    now = datetime.utcnow()

    if coupon.status != "active":
        return None, "This coupon is currently unavailable."

    if now < coupon.start_at:
        return None, "This coupon is not active yet."

    if now > coupon.expires_at:
        return None, "This coupon has expired."

    if (
        coupon.usage_limit is not None
        and coupon.used_count >= coupon.usage_limit
    ):
        return None, "This coupon usage limit has been reached."

    # Check per-student usage using successful payments
    user_usage = Payment.query.filter_by(
        user_id=user_id,
        coupon_id=coupon.id,
        status="Paid"
    ).count()

    if user_usage >= coupon.per_user_limit:
        return None, "You have already used this coupon maximum number of times."

    # Minimum purchase check
    if course.price < coupon.min_purchase:
        return None, (
            f"Minimum purchase amount is ₹{coupon.min_purchase:.2f}."
        )

    # Check course applicability
    if coupon.applicable_scope == "selected_courses":

        allowed_ids = coupon.applicable_course_ids or []

        if course.id not in allowed_ids:
            return None, "This coupon is not applicable to this course."

    elif coupon.applicable_scope == "categories":

        allowed_categories = [
            str(category).strip().lower()
            for category in (coupon.applicable_categories or [])
        ]

        if str(course.category or "").strip().lower() not in allowed_categories:
            return None, "This coupon is not applicable to this course category."

    # Calculate discount
    if coupon.discount_type == "percentage":

        discount = course.price * coupon.discount_value / 100

        if coupon.max_discount is not None:
            discount = min(discount, coupon.max_discount)

    else:
        discount = coupon.discount_value

    discount = round(min(discount, course.price), 2)

    final_amount = round(course.price - discount, 2)

    if final_amount <= 0:
        return None, "This coupon cannot make the course price zero."

    return {
        "coupon": coupon,
        "original_amount": round(course.price, 2),
        "discount_amount": discount,
        "final_amount": final_amount
    }, None


# =========================
# VALIDATE COUPON API
# =========================

@payment_bp.route('/payments/validate-coupon', methods=['POST'])
@jwt_required()
def validate_coupon():

    user_id = int(get_jwt_identity())
    data = request.get_json() or {}

    course_id = data.get("course_id")
    coupon_code = data.get("coupon_code")

    if not course_id or not coupon_code:
        return jsonify({
            "success": False,
            "message": "Course ID and coupon code are required."
        }), 400

    course = db.session.get(Course, course_id)

    if not course:
        return jsonify({
            "success": False,
            "message": "Course not found."
        }), 404

    if not course.price or course.price <= 0:
        return jsonify({
            "success": False,
            "message": "Coupons cannot be applied to free courses."
        }), 400

    result, error = validate_coupon_for_course(
        coupon_code,
        course,
        user_id
    )

    if error:
        return jsonify({
            "success": False,
            "message": error
        }), 400

    return jsonify({
        "success": True,
        "message": "Coupon applied successfully!",
        "coupon_code": result["coupon"].code,
        "original_amount": result["original_amount"],
        "discount_amount": result["discount_amount"],
        "final_amount": result["final_amount"]
    }), 200

# =========================
# CREATE ORDER
# =========================

@payment_bp.route('/payments/create-order', methods=['POST'])
@jwt_required()
def create_order():

    user_id = int(get_jwt_identity())
    data = request.get_json() or {}

    course_id = data.get("course_id")
    coupon_code = data.get("coupon_code")

    if not course_id:
        return jsonify({
            "message": "Course ID is required"
        }), 400

    course = db.session.get(Course, course_id)

    if not course:
        return jsonify({
            "message": "Course not found"
        }), 404

    if not course.price or course.price <= 0:
        return jsonify({
            "message": "This course is free. Use Enroll."
        }), 400

    already = Enrollment.query.filter_by(
        user_id=user_id,
        course_id=course.id
    ).first()

    if already:
        return jsonify({
            "message": "Already enrolled in this course"
        }), 409

    # Default amounts without coupon
    original_amount = round(float(course.price), 2)
    discount_amount = 0.0
    final_amount = original_amount
    coupon = None

    # Validate coupon again on server
    if coupon_code:

        result, error = validate_coupon_for_course(
            coupon_code,
            course,
            user_id
        )

        if error:
            return jsonify({
                "message": error
            }), 400

        coupon = result["coupon"]
        original_amount = result["original_amount"]
        discount_amount = result["discount_amount"]
        final_amount = result["final_amount"]

    client = get_client()

    if client is None:
        return jsonify({
            "message": "Payment is not configured on the server."
        }), 500

    amount_in_paise = int(round(final_amount * 100))

    try:

        order = client.order.create({
            "amount": amount_in_paise,
            "currency": "INR",
            "receipt": f"c{course.id}u{user_id}t{int(time.time())}",
            "payment_capture": 1
        })

    except Exception:

        current_app.logger.exception(
            "Razorpay order creation failed"
        )

        return jsonify({
            "message": "Could not start the payment. Please try again."
        }), 502

    payment = Payment(
        user_id=user_id,
        course_id=course.id,

        coupon_id=coupon.id if coupon else None,
        coupon_code=coupon.code if coupon else None,

        original_amount=original_amount,
        discount_amount=discount_amount,
        amount=final_amount,

        razorpay_order_id=order["id"],
        currency="INR",
        status="Created"
    )

    try:

        db.session.add(payment)
        db.session.commit()

    except Exception:

        db.session.rollback()

        current_app.logger.exception(
            "Payment record creation failed"
        )

        return jsonify({
            "message": "Unable to save payment details."
        }), 500

    return jsonify({
        "order_id": order["id"],
        "amount": amount_in_paise,
        "currency": "INR",
        "key_id": current_app.config.get("RAZORPAY_KEY_ID"),
        "course_title": course.title,

        "original_amount": original_amount,
        "discount_amount": discount_amount,
        "final_amount": final_amount,
        "coupon_code": coupon.code if coupon else None

    }), 201


# =========================
# VERIFY PAYMENT
# =========================

@payment_bp.route('/payments/verify', methods=['POST'])
@jwt_required()
def verify_payment():

    user_id = int(get_jwt_identity())
    data = request.get_json() or {}

    order_id = data.get("razorpay_order_id")
    payment_id = data.get("razorpay_payment_id")
    signature = data.get("razorpay_signature")

    if not (order_id and payment_id and signature):
        return jsonify({
            "message": "Payment details are missing"
        }), 400

    payment = Payment.query.filter_by(
        razorpay_order_id=order_id,
        user_id=user_id
    ).first()

    if not payment:
        return jsonify({
            "message": "Order not found"
        }), 404

    if payment.status == "Paid":
        return jsonify({
            "message": "Payment already verified"
        }), 200

    client = get_client()

    if client is None:
        return jsonify({
            "message": "Payment is not configured on the server."
        }), 500

    try:

        client.utility.verify_payment_signature({
            "razorpay_order_id": order_id,
            "razorpay_payment_id": payment_id,
            "razorpay_signature": signature
        })

    except razorpay.errors.SignatureVerificationError:

        return jsonify({
            "message": "Payment verification failed."
        }), 400

    try:

        payment.status = "Paid"
        payment.razorpay_payment_id = payment_id
        payment.paid_at = datetime.utcnow()

        # Update coupon usage only after successful payment
        if payment.coupon_id:

            coupon = db.session.get(
                Coupon,
                payment.coupon_id
            )

            if coupon:
                coupon.used_count = (
                    coupon.used_count or 0
                ) + 1

        # Create enrollment
        enrolled = Enrollment.query.filter_by(
            user_id=user_id,
            course_id=payment.course_id
        ).first()

        if not enrolled:

            db.session.add(Enrollment(
                user_id=user_id,
                course_id=payment.course_id
            ))

        db.session.commit()

        student = db.session.get(User, user_id)
        course = db.session.get(Course, payment.course_id)
        if student and student.email and course:
            send_enrollment_confirmation_email(
                user_name=student.name,
                user_email=student.email,
                course_title=course.title,
                course_id=course.id,
                amount=payment.amount or 0.0,
                currency=payment.currency or "INR",
                payment_id=payment.razorpay_payment_id,
                order_id=payment.razorpay_order_id,
            )

        if student and course:
            from models.enrollment import Enrollment
            enr_record = Enrollment.query.filter_by(user_id=user_id, course_id=course.id).first()
            if enr_record:
                try:
                    from services.notification_service import notify_successful_course_enrollment
                    notify_successful_course_enrollment(enr_record, course, student, payment=payment)
                except Exception:
                    pass

        return jsonify({
            "message": "Payment successful. You are enrolled!",
            "original_amount": payment.original_amount,
            "discount_amount": payment.discount_amount,
            "paid_amount": payment.amount,
            "coupon_code": payment.coupon_code
        }), 200

    except Exception:

        db.session.rollback()

        current_app.logger.exception(
            "Payment verification database update failed"
        )

        return jsonify({
            "message": "Payment received but enrollment update failed. Contact support."
        }), 500