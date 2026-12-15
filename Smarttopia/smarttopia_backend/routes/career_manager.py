from flask import Blueprint, request, jsonify
from extensions import db, bcrypt
from models.user import User
from routes.admin import admin_required
from services.email_service import send_account_created_email
from utils.validators import is_valid_email, normalize_email, sanitize_text

career_manager_bp = Blueprint(
    'career_manager',
    __name__
)


# CREATE CAREER MANAGER
@career_manager_bp.route('/career-managers', methods=['POST'])
@admin_required
def create_career_manager():

    data = request.get_json() or {}

    name = sanitize_text(data.get('name', ''), max_length=100, allow_newlines=False)
    email = normalize_email(data.get('email', ''))
    password = data.get('password', '')

    if not name or not email or not password:
        return jsonify({
            "message": "Name, email and password are required"
        }), 400

    if not is_valid_email(email):
        return jsonify({
            "message": "Please enter a valid email address"
        }), 400

    if len(password) < 8:
        return jsonify({
            "message": "Password must contain at least 8 characters"
        }), 400

    if User.query.filter_by(email=email).first():
        return jsonify({
            "message": "Email already registered"
        }), 409

    new_user = User(
        name=name,
        email=email,
        password=bcrypt.generate_password_hash(
            password
        ).decode('utf-8'),
        role='career_manager',
        must_change_password=True,
        is_active=True
    )

    try:
        db.session.add(new_user)
        db.session.commit()

        send_account_created_email(
            user_name=new_user.name,
            user_email=new_user.email,
            role_label="Career Manager",
            login_path="/login",
            login_password=password
        )

        return jsonify({
            "message": "Career Manager created successfully",
            "user": {
                "id": new_user.id,
                "name": new_user.name,
                "email": new_user.email,
                "role": new_user.role,
                "is_active": new_user.is_active
            }
        }), 201

    except Exception:
        db.session.rollback()

        return jsonify({
            "message": "Failed to create Career Manager"
        }), 500


# GET ALL CAREER MANAGERS
@career_manager_bp.route('/career-managers', methods=['GET'])
@admin_required
def get_career_managers():

    managers = User.query.filter_by(
        role='career_manager'
    ).order_by(User.id.desc()).all()

    return jsonify([
        {
            "id": manager.id,
            "name": manager.name,
            "email": manager.email,
            "role": manager.role,
            "is_active": manager.is_active
        }
        for manager in managers
    ]), 200


# UPDATE CAREER MANAGER
@career_manager_bp.route(
    '/career-managers/<int:user_id>',
    methods=['PUT']
)
@admin_required
def update_career_manager(user_id):

    manager = User.query.filter_by(
        id=user_id,
        role='career_manager'
    ).first()

    if not manager:
        return jsonify({
            "message": "Career Manager not found"
        }), 404

    data = request.get_json() or {}

    name = data.get('name')
    email = data.get('email')

    if name is not None:
        manager.name = name.strip()

    if email is not None:
        email = email.strip().lower()

        existing = User.query.filter(
            User.email == email,
            User.id != manager.id
        ).first()

        if existing:
            return jsonify({
                "message": "Email already registered"
            }), 409

        manager.email = email

    if data.get('password'):
        if len(data['password']) < 8:
            return jsonify({
                "message": "Password must contain at least 8 characters"
            }), 400

        manager.password = bcrypt.generate_password_hash(
            data['password']
        ).decode('utf-8')

        manager.must_change_password = True

    if 'is_active' in data:
        manager.is_active = bool(data['is_active'])

    db.session.commit()

    return jsonify({
        "message": "Career Manager updated successfully"
    }), 200