import os
import uuid
from datetime import datetime

from flask import (
    Blueprint,
    request,
    jsonify,
    send_file,
    current_app
)

from flask_jwt_extended import jwt_required, get_jwt_identity
from werkzeug.utils import secure_filename

from extensions import db
from models.user import User
from models.personal_certificate import PersonalCertificate


personal_certificate_bp = Blueprint(
    'personal_certificate',
    __name__
)

ALLOWED_EXTENSIONS = {'pdf', 'jpg', 'jpeg', 'png'}

MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB


def get_student():
    user_id = int(get_jwt_identity())
    user = db.session.get(User, user_id)

    if not user or user.role != 'student':
        return None

    return user


def get_upload_folder():
    folder = os.path.join(
        current_app.root_path,
        'private_uploads',
        'personal_certificates'
    )

    os.makedirs(folder, exist_ok=True)

    return folder


def allowed_file(filename):
    return (
        '.' in filename
        and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS
    )


# ==========================================
# UPLOAD PERSONAL CERTIFICATE
# POST /personal-certificates
# ==========================================

@personal_certificate_bp.route(
    '/personal-certificates',
    methods=['POST']
)
@jwt_required()
def upload_personal_certificate():

    student = get_student()

    if not student:
        return jsonify({"message": "Student access only"}), 403

    certificate_name = request.form.get(
        'certificate_name', ''
    ).strip()

    issuing_organization = request.form.get(
        'issuing_organization', ''
    ).strip()

    issue_date_text = request.form.get(
        'issue_date', ''
    ).strip()

    file = request.files.get('certificate_file')

    if not certificate_name or not issuing_organization:
        return jsonify({
            "message": "Certificate name and issuing organization are required"
        }), 400

    if not file or not file.filename:
        return jsonify({
            "message": "Please select a certificate file"
        }), 400

    if not allowed_file(file.filename):
        return jsonify({
            "message": "Only PDF, JPG, JPEG and PNG files are allowed"
        }), 400

    # File size validation
    file.seek(0, os.SEEK_END)
    file_size = file.tell()
    file.seek(0)

    if file_size == 0:
        return jsonify({"message": "Selected file is empty"}), 400

    if file_size > MAX_FILE_SIZE:
        return jsonify({
            "message": "File size must not exceed 10 MB"
        }), 400

    issue_date = None

    if issue_date_text:
        try:
            issue_date = datetime.strptime(
                issue_date_text,
                '%Y-%m-%d'
            ).date()
        except ValueError:
            return jsonify({
                "message": "Invalid issue date. Use YYYY-MM-DD"
            }), 400

    original_name = secure_filename(file.filename)

    extension = original_name.rsplit('.', 1)[1].lower()

    stored_name = f"{uuid.uuid4().hex}.{extension}"

    upload_folder = get_upload_folder()

    file_path = os.path.join(upload_folder, stored_name)

    try:
        file.save(file_path)

        certificate = PersonalCertificate(
            user_id=student.id,
            certificate_name=certificate_name,
            issuing_organization=issuing_organization,
            issue_date=issue_date,
            original_file_name=original_name,
            stored_file_name=stored_name,
            file_path=file_path,
            mime_type=file.mimetype
        )

        db.session.add(certificate)
        db.session.commit()

        return jsonify({
            "message": "Personal certificate uploaded successfully",
            "certificate": {
                "id": certificate.id,
                "certificate_name": certificate.certificate_name,
                "issuing_organization": certificate.issuing_organization,
                "issue_date": (
                    certificate.issue_date.isoformat()
                    if certificate.issue_date else None
                )
            }
        }), 201

    except Exception as error:
        db.session.rollback()

        if os.path.exists(file_path):
            os.remove(file_path)

        current_app.logger.exception(
            "Personal certificate upload failed"
        )

        return jsonify({
            "message": "Certificate upload failed"
        }), 500


# ==========================================
# GET MY PERSONAL CERTIFICATES
# GET /personal-certificates
# ==========================================

@personal_certificate_bp.route(
    '/personal-certificates',
    methods=['GET']
)
@jwt_required()
def get_personal_certificates():

    student = get_student()

    if not student:
        return jsonify({"message": "Student access only"}), 403

    certificates = PersonalCertificate.query.filter_by(
        user_id=student.id
    ).order_by(
        PersonalCertificate.created_at.desc()
    ).all()

    result = []

    for certificate in certificates:
        result.append({
            "id": certificate.id,
            "certificate_name": certificate.certificate_name,
            "issuing_organization": certificate.issuing_organization,
            "issue_date": (
                certificate.issue_date.isoformat()
                if certificate.issue_date else None
            ),
            "file_name": certificate.original_file_name,
            "mime_type": certificate.mime_type,
            "created_at": certificate.created_at.isoformat(),
            "download_url": (
                f"/api/personal-certificates/{certificate.id}/download"
            )
        })

    return jsonify({
        "personal_certificates": result
    }), 200


# ==========================================
# DOWNLOAD PERSONAL CERTIFICATE
# GET /personal-certificates/<id>/download
# ==========================================

@personal_certificate_bp.route(
    '/personal-certificates/<int:certificate_id>/download',
    methods=['GET']
)
@jwt_required()
def download_personal_certificate(certificate_id):

    student = get_student()

    if not student:
        return jsonify({"message": "Student access only"}), 403

    certificate = PersonalCertificate.query.filter_by(
        id=certificate_id,
        user_id=student.id
    ).first()

    if not certificate:
        return jsonify({
            "message": "Certificate not found"
        }), 404

    if not os.path.isfile(certificate.file_path):
        return jsonify({
            "message": "Certificate file not found"
        }), 404

    return send_file(
        certificate.file_path,
        as_attachment=True,
        download_name=certificate.original_file_name
    )


# ==========================================
# DELETE PERSONAL CERTIFICATE
# DELETE /personal-certificates/<id>
# ==========================================

@personal_certificate_bp.route(
    '/personal-certificates/<int:certificate_id>',
    methods=['DELETE']
)
@jwt_required()
def delete_personal_certificate(certificate_id):

    student = get_student()

    if not student:
        return jsonify({"message": "Student access only"}), 403

    certificate = PersonalCertificate.query.filter_by(
        id=certificate_id,
        user_id=student.id
    ).first()

    if not certificate:
        return jsonify({
            "message": "Certificate not found"
        }), 404

    file_path = certificate.file_path

    try:
        db.session.delete(certificate)
        db.session.commit()

        if os.path.isfile(file_path):
            os.remove(file_path)

        return jsonify({
            "message": "Personal certificate deleted successfully"
        }), 200

    except Exception:
        db.session.rollback()

        current_app.logger.exception(
            "Personal certificate deletion failed"
        )

        return jsonify({
            "message": "Certificate deletion failed"
        }), 500