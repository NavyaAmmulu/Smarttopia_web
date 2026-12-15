from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import jwt_required
from werkzeug.utils import secure_filename

from routes.admin import super_admin_required
from models.partner import Partner
from extensions import db

from datetime import datetime
import os
import uuid


partner_bp = Blueprint("partner", __name__)

ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg", "webp"}


# ============================================
# IMAGE VALIDATION
# ============================================

def allowed_file(filename):
    return (
        "." in filename
        and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS
    )


# ============================================
# UPLOAD FOLDER
# ============================================

def get_upload_folder():

    upload_folder = os.path.join(
        current_app.root_path,
        "static",
        "uploads",
        "partners"
    )

    os.makedirs(upload_folder, exist_ok=True)

    return upload_folder


# ============================================
# DELETE LOGO
# ============================================

def delete_logo_file(logo_url):

    if not logo_url:
        return

    filename = os.path.basename(logo_url)

    upload_folder = get_upload_folder()

    file_path = os.path.join(
        upload_folder,
        filename
    )

    if os.path.isfile(file_path):
        os.remove(file_path)


# ============================================
# PARTNER RESPONSE
# ============================================

def partner_data(partner):

    return {
        "id": partner.id,
        "company_name": partner.company_name,
        "logo_url": partner.logo_url,
        "is_published": partner.is_published,
        "created_at": (
            partner.created_at.strftime("%Y-%m-%d %H:%M:%S")
            if partner.created_at else None
        )
    }


# ============================================
# SAVE LOGO
# ============================================

def save_logo(file):

    if not file or file.filename == "":
        return None, "Please select a company logo."

    if not allowed_file(file.filename):
        return None, "Only PNG, JPG, JPEG and WEBP images are allowed."

    original_name = secure_filename(file.filename)

    extension = original_name.rsplit(".", 1)[1].lower()

    filename = f"{uuid.uuid4().hex}.{extension}"

    upload_folder = get_upload_folder()

    file_path = os.path.join(
        upload_folder,
        filename
    )

    file.save(file_path)

    logo_url = f"/static/uploads/partners/{filename}"

    return logo_url, None


# ============================================
# 1. PUBLIC - GET PUBLISHED PARTNERS
# ============================================

@partner_bp.route("/partners", methods=["GET"])
def get_public_partners():

    partners = Partner.query.filter_by(
        is_published=True
    ).order_by(
        Partner.created_at.desc()
    ).all()

    return jsonify({
        "success": True,
        "partners": [
            partner_data(partner)
            for partner in partners
        ]
    }), 200


# ============================================
# 2. ADMIN - GET ALL PARTNERS
# ============================================

@partner_bp.route("/admin/partners", methods=["GET"])
@jwt_required()
@super_admin_required
def get_all_partners():

    partners = Partner.query.order_by(
        Partner.created_at.desc()
    ).all()

    return jsonify({
        "success": True,
        "partners": [
            partner_data(partner)
            for partner in partners
        ]
    }), 200


# ============================================
# 3. ADMIN - CREATE PARTNER
# ============================================

@partner_bp.route("/admin/partners", methods=["POST"])
@jwt_required()
@super_admin_required
def create_partner():

    company_name = request.form.get(
        "company_name", ""
    ).strip()

    logo_file = request.files.get("logo")

    if not company_name:
        return jsonify({
            "success": False,
            "message": "Company name is required."
        }), 400

    if len(company_name) > 150:
        return jsonify({
            "success": False,
            "message": "Company name cannot exceed 150 characters."
        }), 400

    if not logo_file:
        return jsonify({
            "success": False,
            "message": "Company logo is required."
        }), 400

    logo_url, error = save_logo(logo_file)

    if error:
        return jsonify({
            "success": False,
            "message": error
        }), 400

    try:

        partner = Partner(
            company_name=company_name,
            logo_url=logo_url,
            is_published=True,
            created_at=datetime.utcnow()
        )

        db.session.add(partner)

        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Partner added successfully.",
            "partner": partner_data(partner)
        }), 201

    except Exception as e:

        db.session.rollback()

        delete_logo_file(logo_url)

        current_app.logger.exception(
            "Partner creation failed"
        )

        return jsonify({
            "success": False,
            "message": "Failed to add partner."
        }), 500


# ============================================
# 4. ADMIN - UPDATE PARTNER
# ============================================

@partner_bp.route(
    "/admin/partners/<int:partner_id>",
    methods=["PUT"]
)
@jwt_required()
@super_admin_required
def update_partner(partner_id):

    partner = db.session.get(
        Partner,
        partner_id
    )

    if not partner:
        return jsonify({
            "success": False,
            "message": "Partner not found."
        }), 404

    company_name = request.form.get("company_name")

    if company_name is not None:

        company_name = company_name.strip()

        if not company_name:
            return jsonify({
                "success": False,
                "message": "Company name cannot be empty."
            }), 400

        if len(company_name) > 150:
            return jsonify({
                "success": False,
                "message": "Company name cannot exceed 150 characters."
            }), 400

    published_value = request.form.get("is_published")

    if published_value is not None:

        published_value = published_value.lower()

        if published_value not in ["true", "false", "1", "0"]:
            return jsonify({
                "success": False,
                "message": "Invalid published status."
            }), 400

    new_logo_url = None

    if "logo" in request.files:

        new_logo_url, error = save_logo(
            request.files["logo"]
        )

        if error:
            return jsonify({
                "success": False,
                "message": error
            }), 400

    old_logo_url = partner.logo_url

    try:

        if company_name is not None:
            partner.company_name = company_name

        if published_value is not None:
            partner.is_published = (
                published_value in ["true", "1"]
            )

        if new_logo_url:
            partner.logo_url = new_logo_url

        db.session.commit()

        if new_logo_url:
            delete_logo_file(old_logo_url)

        return jsonify({
            "success": True,
            "message": "Partner updated successfully.",
            "partner": partner_data(partner)
        }), 200

    except Exception:

        db.session.rollback()

        if new_logo_url:
            delete_logo_file(new_logo_url)

        current_app.logger.exception(
            "Partner update failed"
        )

        return jsonify({
            "success": False,
            "message": "Failed to update partner."
        }), 500


# ============================================
# 5. ADMIN - DELETE PARTNER
# ============================================

@partner_bp.route(
    "/admin/partners/<int:partner_id>",
    methods=["DELETE"]
)
@jwt_required()
@super_admin_required
def delete_partner(partner_id):

    partner = db.session.get(
        Partner,
        partner_id
    )

    if not partner:
        return jsonify({
            "success": False,
            "message": "Partner not found."
        }), 404

    logo_url = partner.logo_url

    try:

        db.session.delete(partner)

        db.session.commit()

        delete_logo_file(logo_url)

        return jsonify({
            "success": True,
            "message": "Partner deleted successfully."
        }), 200

    except Exception:

        db.session.rollback()

        current_app.logger.exception(
            "Partner deletion failed"
        )

        return jsonify({
            "success": False,
            "message": "Failed to delete partner."
        }), 500
