import secrets
from flask import Blueprint, request, jsonify

from extensions import db, bcrypt

from models.user import User
from models.university import University
from models.login_otp import LoginOTP

from flask_jwt_extended import (
    create_access_token,
    decode_token,
    jwt_required,
    get_jwt_identity
)

from datetime import datetime, timedelta

from services.email_service import send_login_otp_email, send_registration_confirmation_email
from utils.rate_limiter import rate_limit
from utils.validators import is_valid_email, mask_email, normalize_email, sanitize_text

auth_bp = Blueprint('auth', __name__)


# ==============================
# USER LOGIN
# ==============================

@auth_bp.route('/login', methods=['POST'])
@rate_limit(
    scope="auth_login",
    limit_config_key="AUTH_RATE_LIMIT_MAX",
    window_config_key="AUTH_RATE_LIMIT_WINDOW",
    default_limit=10,
    default_window=300,
    message="Too many login attempts. Please wait a few minutes and try again."
)
def login():

    data = request.get_json(silent=True) or {}

    email = normalize_email(data.get('email', ''))
    password = data.get('password', '')

    if not email or not password or not is_valid_email(email):
        return jsonify({
            "message": "Valid email and password are required"
        }), 400

    user = User.query.filter_by(email=email).first()

    if not user:
        return jsonify({
            "message": "Invalid email or password"
        }), 401

    if not user.is_active:
        return jsonify({
        "message": "Your account is deactivated. Please contact administrator."
    }), 403

    if not bcrypt.check_password_hash(user.password, password):
        return jsonify({
            "message": "Invalid email or password"
        }), 401

    

    if user.role not in [
        'student',
        'admin',
        'super_admin',
        'university',
        'career_manager'
    ]:
        return jsonify({
            "message": "Invalid user role"
        }), 403

    university = None

    # University account verification
    if user.role == 'university':

        university = University.query.filter_by(
            user_id=user.id
        ).first()

        if not university:
            return jsonify({
                "message": "University account not found"
            }), 403

        if not university.is_active:
            return jsonify({
                "message": "University account is inactive"
            }), 403

    # Invalidate any previous unused OTPs for this user
    LoginOTP.query.filter_by(user_id=user.id, used=False).update({"used": True, "is_used": True})

    otp_code = f"{secrets.randbelow(1000000):06d}"
    otp_hash = bcrypt.generate_password_hash(otp_code).decode("utf-8")

    otp_record = LoginOTP(
        user_id=user.id,
        otp_hash=otp_hash,
        expires_at=datetime.utcnow() + timedelta(minutes=5),
        used=False,
        is_used=False,
    )
    db.session.add(otp_record)
    db.session.commit()

    email_res = send_login_otp_email(user.name, user.email, otp_code)
    if not email_res.get("success"):
        otp_record.used = True
        otp_record.is_used = True
        db.session.commit()
        return jsonify({
            "message": "Unable to send verification email. Please try again later."
        }), 503

    otp_token = create_access_token(
        identity=str(user.id),
        additional_claims={"purpose": "otp_verification"},
        expires_delta=timedelta(minutes=5),
    )

    return jsonify({
        "message": "OTP sent to your registered email",
        "otp_required": True,
        "otp_token": otp_token,
        "masked_email": mask_email(user.email),
        "expires_in": 300
    }), 200


@auth_bp.route('/verify-otp', methods=['POST'])
@rate_limit(
    scope="auth_verify_otp",
    limit_config_key="AUTH_RATE_LIMIT_MAX",
    window_config_key="AUTH_RATE_LIMIT_WINDOW",
    default_limit=15,
    default_window=300,
    message="Too many OTP verification attempts. Please wait a few minutes."
)
def verify_otp():
    data = request.get_json(silent=True) or {}
    otp_token = (data.get("otp_token") or "").strip()
    otp_code = str(data.get("otp") or "").strip()

    if not otp_token or not otp_code or len(otp_code) != 6 or not otp_code.isdigit():
        return jsonify({"message": "Valid 6-digit OTP and verification token are required"}), 400

    try:
        decoded = decode_token(otp_token)
    except Exception:
        return jsonify({"message": "OTP session expired or invalid. Please log in again."}), 401

    if decoded.get("purpose") != "otp_verification":
        return jsonify({"message": "Invalid verification token"}), 401

    user_id = int(decoded.get("sub"))
    user = User.query.get(user_id)
    if not user or not user.is_active:
        return jsonify({"message": "Account not found or inactive"}), 403

    record = (
        LoginOTP.query.filter_by(user_id=user.id, used=False)
        .order_by(LoginOTP.created_at.desc())
        .first()
    )

    if not record:
        return jsonify({"message": "No active OTP found. Please request a new code."}), 400

    if datetime.utcnow() > record.expires_at:
        record.used = True
        record.is_used = True
        db.session.commit()
        return jsonify({"message": "OTP has expired. Please request a new code."}), 400

    if record.attempts >= 5:
        record.used = True
        record.is_used = True
        db.session.commit()
        return jsonify({"message": "Too many incorrect OTP attempts. Please request a new code."}), 429

    if not bcrypt.check_password_hash(record.otp_hash, otp_code):
        record.attempts += 1
        db.session.commit()
        return jsonify({"message": "Invalid OTP code"}), 401

    record.used = True
    record.is_used = True
    db.session.commit()

    university = None
    if user.role == 'university':
        university = University.query.filter_by(user_id=user.id).first()

    access_token = create_access_token(
        identity=str(user.id),
        expires_delta=timedelta(days=1)
    )

    user_data = {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "role": user.role,
        "must_change_password": user.must_change_password
    }

    if university:
        user_data["university"] = {
            "id": university.id,
            "name": university.name,
            "logo_url": university.logo_url,
            "education_type": university.education_type or "courses_only"
        }

    return jsonify({
        "message": "Login successful",
        "access_token": access_token,
        "user": user_data
    }), 200


@auth_bp.route('/resend-otp', methods=['POST'])
@rate_limit(
    scope="auth_resend_otp",
    limit_config_key="AUTH_RATE_LIMIT_MAX",
    window_config_key="AUTH_RATE_LIMIT_WINDOW",
    default_limit=5,
    default_window=300,
    message="Too many OTP resend requests. Please wait a few minutes."
)
def resend_otp():
    data = request.get_json(silent=True) or {}
    otp_token = (data.get("otp_token") or "").strip()

    if not otp_token:
        return jsonify({"message": "Verification token is required"}), 400

    try:
        decoded = decode_token(otp_token)
    except Exception:
        return jsonify({"message": "OTP session expired or invalid. Please log in again."}), 401

    if decoded.get("purpose") != "otp_verification":
        return jsonify({"message": "Invalid verification token"}), 401

    user_id = int(decoded.get("sub"))
    user = User.query.get(user_id)
    if not user or not user.is_active:
        return jsonify({"message": "Account not found or inactive"}), 403

    latest = (
        LoginOTP.query.filter_by(user_id=user.id)
        .order_by(LoginOTP.created_at.desc())
        .first()
    )
    if latest:
        elapsed = (datetime.utcnow() - latest.created_at).total_seconds()
        if elapsed < 60:
            retry_after = int(60 - elapsed) + 1
            return jsonify({
                "message": f"Please wait {retry_after} seconds before requesting a new OTP.",
                "retry_after": retry_after
            }), 429

    LoginOTP.query.filter_by(user_id=user.id, used=False).update({"used": True, "is_used": True})

    otp_code = f"{secrets.randbelow(1000000):06d}"
    otp_hash = bcrypt.generate_password_hash(otp_code).decode("utf-8")

    otp_record = LoginOTP(
        user_id=user.id,
        otp_hash=otp_hash,
        expires_at=datetime.utcnow() + timedelta(minutes=5),
        used=False,
        is_used=False,
    )
    db.session.add(otp_record)
    db.session.commit()

    email_res = send_login_otp_email(user.name, user.email, otp_code)
    if not email_res.get("success"):
        otp_record.used = True
        otp_record.is_used = True
        db.session.commit()
        return jsonify({
            "message": "Unable to send verification email. Please try again later."
        }), 503

    new_otp_token = create_access_token(
        identity=str(user.id),
        additional_claims={"purpose": "otp_verification"},
        expires_delta=timedelta(minutes=5),
    )

    return jsonify({
        "message": "A new OTP has been sent to your registered email",
        "otp_token": new_otp_token,
        "masked_email": mask_email(user.email),
        "expires_in": 300
    }), 200


# ==============================
# STUDENT REGISTRATION
# ==============================

@auth_bp.route('/register', methods=['POST'])
@rate_limit(
    scope="auth_register",
    limit_config_key="AUTH_RATE_LIMIT_MAX",
    window_config_key="AUTH_RATE_LIMIT_WINDOW",
    default_limit=10,
    default_window=300,
    message="Too many registration attempts. Please wait a few minutes and try again."
)
def register():

    data = request.get_json(silent=True) or {}

    name = sanitize_text(data.get('name', ''), max_length=100, allow_newlines=False)
    email = normalize_email(data.get('email', ''))
    password = data.get('password', '')

    if not name or not email or not password:
        return jsonify({
            "message": "Name, email and password are required"
        }), 400

    if len(name) < 2:
        return jsonify({
            "message": "Name must contain at least 2 characters"
        }), 400

    if not is_valid_email(email):
        return jsonify({
            "message": "Please enter a valid email address"
        }), 400

    if not isinstance(password, str) or len(password) < 8 or len(password) > 128:
        return jsonify({
            "message": "Password must contain between 8 and 128 characters"
        }), 400

    existing_user = User.query.filter_by(email=email).first()

    if existing_user:
        return jsonify({
            "message": "Email already registered"
        }), 409

    hashed_password = bcrypt.generate_password_hash(
        password
    ).decode('utf-8')

    new_user = User(
        name=name,
        email=email,
        password=hashed_password,
        role='student',
        must_change_password=False
    )

    try:
        db.session.add(new_user)
        db.session.commit()

        email_result = send_registration_confirmation_email(
            user_name=new_user.name,
            user_email=new_user.email
        )

        return jsonify({
            "message": "Student registration successful",
            "email_sent": bool(email_result.get("success")),
            "user": {
                "id": new_user.id,
                "name": new_user.name,
                "email": new_user.email,
                "role": new_user.role
            }
        }), 201

    except Exception:
        db.session.rollback()

        return jsonify({
            "message": "Registration failed. Please try again."
        }), 500


# ==============================
# USER PROFILE
# ==============================

@auth_bp.route('/profile', methods=['GET'])
@jwt_required()
def profile():

    user_id = int(get_jwt_identity())

    user = db.session.get(User, user_id)

    if not user:
        return jsonify({
            "message": "User not found"
        }), 404

    user_data = {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "role": user.role,
        "must_change_password": user.must_change_password
    }

    if user.role == 'university':

        university = University.query.filter_by(
            user_id=user.id
        ).first()

        if university:
            user_data["university"] = {
                "id": university.id,
                "name": university.name,
                "logo_url": university.logo_url,
                "is_active": university.is_active
            }

    return jsonify(user_data), 200


# ==============================
# UPDATE PROFILE
# ==============================

@auth_bp.route('/update-profile', methods=['PUT'])
@jwt_required()
def update_profile():

    user_id = int(get_jwt_identity())

    user = db.session.get(User, user_id)

    if not user:
        return jsonify({
            "message": "User not found"
        }), 404

    data = request.get_json() or {}

    name = data.get('name')
    email = data.get('email')

    if not name or not email:
        return jsonify({
            "message": "Name and email are required"
        }), 400

    name = sanitize_text(name, max_length=100, allow_newlines=False)
    email = normalize_email(email)

    if len(name) < 2:
        return jsonify({
            "message": "Name must contain at least 2 characters"
        }), 400

    if not is_valid_email(email):
        return jsonify({
            "message": "Please enter a valid email address"
        }), 400

    existing_user = User.query.filter(
        User.email == email,
        User.id != user_id
    ).first()

    if existing_user:
        return jsonify({
            "message": "Email already registered"
        }), 409

    user.name = name
    user.email = email

    db.session.commit()

    return jsonify({
        "message": "Profile updated successfully",
        "user": {
            "id": user.id,
            "name": user.name,
            "email": user.email,
            "role": user.role
        }
    }), 200


# ==============================
# CHANGE PASSWORD
# ==============================

@auth_bp.route('/change-password', methods=['PUT'])
@jwt_required()
def change_password():

    user_id = int(get_jwt_identity())

    user = db.session.get(User, user_id)

    if not user:
        return jsonify({
            "message": "User not found"
        }), 404

    data = request.get_json() or {}

    old_password = data.get('old_password')
    new_password = data.get('new_password')

    if not old_password or not new_password:
        return jsonify({
            "message": "Both passwords are required"
        }), 400

    if not bcrypt.check_password_hash(
        user.password, old_password
    ):
        return jsonify({
            "message": "Old password is incorrect"
        }), 401

    if len(new_password) < 8:
        return jsonify({
            "message": "New password must contain at least 8 characters"
        }), 400

    if old_password == new_password:
        return jsonify({
            "message": "New password must be different from old password"
        }), 400

    user.password = bcrypt.generate_password_hash(
        new_password
    ).decode('utf-8')

    user.must_change_password = False

    db.session.commit()

    return jsonify({
        "message": "Password changed successfully",
        "must_change_password": False
    }), 200