import logging
import os
import re

from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS

from config import Config, validate_config
from extensions import bcrypt, db, jwt

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)

CORS(
    app,
    resources={r"/api/*": {"origins": [
        "https://luxury-kitsune-efd311.netlify.app",
        "https://6b214a7c4d36ace3b8529d5e--luxury-kitsune-efd311.netlify.app"
    ]}},
    supports_credentials=True
)
def _sync_login_otps_columns():
    """Safely add missing columns to an existing login_otps table without dropping data."""
    from sqlalchemy import inspect, text

    inspector = inspect(db.engine)
    if "login_otps" not in inspector.get_table_names():
        return

    existing_cols = {col["name"] for col in inspector.get_columns("login_otps")}
    migrations = {
        "used": "BOOLEAN NOT NULL DEFAULT 0",
        "is_used": "BOOLEAN NOT NULL DEFAULT 0",
        "attempts": "INT NOT NULL DEFAULT 0",
        "locked_until": "DATETIME NULL",
        "created_at": "DATETIME NULL",
    }

    with db.engine.begin() as conn:
        for col_name, col_def in migrations.items():
            if col_name not in existing_cols:
                conn.execute(text(f"ALTER TABLE login_otps ADD COLUMN {col_name} {col_def}"))

    if "universities" in inspector.get_table_names():
        uni_cols = {col["name"] for col in inspector.get_columns("universities")}
        with db.engine.begin() as conn:
            if "education_type" not in uni_cols:
                conn.execute(text("ALTER TABLE universities ADD COLUMN education_type VARCHAR(30) NOT NULL DEFAULT 'courses_only'"))
            if "country" not in uni_cols:
                conn.execute(text("ALTER TABLE universities ADD COLUMN country VARCHAR(10) NULL"))
            if "country_code" not in uni_cols:
                conn.execute(text("ALTER TABLE universities ADD COLUMN country_code VARCHAR(10) NULL"))
            if "country_name" not in uni_cols:
                conn.execute(text("ALTER TABLE universities ADD COLUMN country_name VARCHAR(100) NULL"))

    if "contact_enquiries" in inspector.get_table_names():
        enq_cols = {col["name"] for col in inspector.get_columns("contact_enquiries")}
        with db.engine.begin() as conn:
            if "phone" not in enq_cols:
                conn.execute(text("ALTER TABLE contact_enquiries ADD COLUMN phone VARCHAR(30) NULL"))
            if "is_read" not in enq_cols:
                conn.execute(text("ALTER TABLE contact_enquiries ADD COLUMN is_read BOOLEAN NOT NULL DEFAULT 0"))

    if "community_posts" in inspector.get_table_names():
        cp_cols = {col["name"] for col in inspector.get_columns("community_posts")}
        with db.engine.begin() as conn:
            if "group_id" not in cp_cols:
                conn.execute(text("ALTER TABLE community_posts ADD COLUMN group_id INT NULL"))
            if "is_pinned" not in cp_cols:
                conn.execute(text("ALTER TABLE community_posts ADD COLUMN is_pinned BOOLEAN NOT NULL DEFAULT 0"))


def _register_models():
    """Import all SQLAlchemy models so db.create_all() registers every table."""
    from models import ContactEnquiry, Course, Enrollment, Job, University, User  # noqa: F401
    from models.assignment import Assignment, AssignmentSubmission  # noqa: F401
    from models.certificate import Certificate  # noqa: F401
    from models.coupon import Coupon  # noqa: F401
    from models.lesson import Lesson  # noqa: F401
    from models.instructor import Instructor  # noqa: F401
    from models.community import (  # noqa: F401
        CommunityPost,
        CommunityComment,
        CommunityPostLike,
        CommunityCommentVote,
    )
    from models.masters import (  # noqa: F401
        MasterProgram,
        ProgramStudyStage,
        ProgramRequirement,
        DegreeApplication,
        ApplicationDocument,
        AdmissionOffer,
        DegreePayment,
        DegreeEnrollment,
        InternationalStudentCase,
        VisaDocument,
        ApplicationStatusHistory,
    )
    from models.notification import Notification  # noqa: F401
    from models.collaboration import CollaborationRequest  # noqa: F401
    from models.login_otp import LoginOTP  # noqa: F401
    from models.partner import Partner  # noqa: F401
    from models.payment import Payment  # noqa: F401
    from models.personal_certificate import PersonalCertificate  # noqa: F401
    from models.progress import Progress  # noqa: F401
    from models.quiz import Question, Quiz, QuizAnswer, QuizAttempt, QuizOption  # noqa: F401


def _register_blueprints(flask_app: Flask):
    from routes.admin import admin_bp
    from routes.instructor import instructor_bp
    from routes.community import community_bp
    from routes.community_ext import community_ext_bp
    from routes.masters import masters_bp
    from routes.notifications import notifications_bp
    from routes.collaboration import collaboration_bp
    from routes.ai_tutor import ai_tutor_bp
    from routes.assignment import assignment_bp
    from routes.auth import auth_bp
    from routes.career_manager import career_manager_bp
    from routes.certificate import certificate_bp
    from routes.chatbot import chatbot_bp
    from routes.contact import contact_bp
    from routes.coupons import coupon_bp
    from routes.course import course_bp
    from routes.enrollment import enrollment_bp
    from routes.jobs import jobs_bp
    from routes.lesson import lesson_bp
    from routes.partners import partner_bp
    from routes.payments import payment_bp
    from routes.personal_certificate import personal_certificate_bp
    from routes.progress import progress_bp
    from routes.quizzes import quiz_bp
    from routes.university import university_bp

    blueprints = [
        auth_bp,
        course_bp,
        enrollment_bp,
        lesson_bp,
        admin_bp,
        progress_bp,
        quiz_bp,
        assignment_bp,
        payment_bp,
        certificate_bp,
        chatbot_bp,
        contact_bp,
        partner_bp,
        ai_tutor_bp,
        university_bp,
        personal_certificate_bp,
        coupon_bp,
        career_manager_bp,
        jobs_bp,
        instructor_bp,
        community_bp,
        community_ext_bp,
        masters_bp,
        notifications_bp,
        collaboration_bp,
    ]
    for bp in blueprints:
        flask_app.register_blueprint(bp, url_prefix="/api")


def create_app(config_overrides: dict | None = None) -> Flask:
    flask_app = Flask(__name__)
    flask_app.config.from_object(Config)

    if config_overrides:
        flask_app.config.update(config_overrides)

    runtime_status = validate_config(flask_app.config, logger=flask_app.logger)
    flask_app.config["RUNTIME_STATUS"] = runtime_status

    flask_app.logger.info(
        "Startup config verified | env=%s | smtp_configured=%s | gemini_configured=%s",
        flask_app.config.get("FLASK_ENV"),
        runtime_status["smtp_configured"],
        runtime_status["gemini_configured"],
    )

    flask_app.config["UNIVERSITY_LOGO_UPLOAD_FOLDER"] = os.path.join(
        flask_app.root_path,
        "uploads",
        "university_logos",
    )
    os.makedirs(flask_app.config["UNIVERSITY_LOGO_UPLOAD_FOLDER"], exist_ok=True)

        # --------------------------------------------------
    # CORS CONFIGURATION
    # Allow ALL localhost and 127.0.0.1 ports
    # --------------------------------------------------

    local_origin_regex = re.compile(
        r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$"
    )

    configured_origins = flask_app.config.get("CORS_ORIGINS", [])

    if isinstance(configured_origins, str):
        configured_origins = [
            origin.strip()
            for origin in configured_origins.split(",")
            if origin.strip()
        ]

    cors_origins = [local_origin_regex]

    if configured_origins:
        if isinstance(configured_origins, (list, tuple)):
            cors_origins.extend(configured_origins)
        else:
            cors_origins.append(configured_origins)

    CORS(
        flask_app,
        resources={
            r"/api/*": {
                "origins": cors_origins,
                "methods": [
                    "GET",
                    "POST",
                    "PUT",
                    "PATCH",
                    "DELETE",
                    "OPTIONS"
                ],
                "allow_headers": [
                    "Content-Type",
                    "Authorization"
                ],
                "max_age": 600
            }
        },
        supports_credentials=False,
        always_send=False
    )

    db.init_app(flask_app)
    bcrypt.init_app(flask_app)
    jwt.init_app(flask_app)

    _register_models()
    _register_blueprints(flask_app)

    with flask_app.app_context():
        db.create_all()
        _sync_login_otps_columns()

    @flask_app.after_request
    def apply_security_headers(response):
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "SAMEORIGIN")
        response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
        response.headers.setdefault("Permissions-Policy", "geolocation=(), microphone=(self), camera=()")
        if request.path.startswith("/api/"):
            response.headers.setdefault("Cache-Control", "no-store")
        return response

    @flask_app.errorhandler(404)
    def handle_404(error):
        if request.path.startswith("/api/"):
            return jsonify({"success": False, "message": "Endpoint not found."}), 404
        return error

    @flask_app.errorhandler(405)
    def handle_405(error):
        if request.path.startswith("/api/"):
            return jsonify({"success": False, "message": "Method not allowed."}), 405
        return error

    @flask_app.errorhandler(413)
    def handle_413(_error):
        return jsonify({"success": False, "message": "Uploaded payload exceeds size limit."}), 413

    @flask_app.errorhandler(500)
    def handle_500(error):
        flask_app.logger.exception("Unhandled server error: %s", error)
        if request.path.startswith("/api/"):
            return jsonify({"success": False, "message": "Internal server error."}), 500
        return "Internal server error", 500

    @flask_app.route("/api/health", methods=["GET"])
    def api_health():
        status_info = flask_app.config.get("RUNTIME_STATUS", {})
        return jsonify({
            "success": True,
            "status": "ok",
            "app": flask_app.config.get("APP_NAME", "Smarttopia EduTech"),
            "smtp_configured": bool(status_info.get("smtp_configured")),
            "ai_configured": bool(status_info.get("gemini_configured")),
        }), 200

    @flask_app.route("/uploads/university_logos/<filename>")
    def university_logo(filename):
        return send_from_directory(
            flask_app.config["UNIVERSITY_LOGO_UPLOAD_FOLDER"],
            filename,
        )

    @flask_app.route("/")
    def home():
        return "Smarttopia Backend Running Successfully!"

    return flask_app


app = None if os.getenv("SMARTTOPIA_NO_AUTO_APP") == "1" else create_app()


if __name__ == "__main__":
    if app is None:
        app = create_app()
    app.run(
        host=app.config.get("HOST", "127.0.0.1"),
        port=int(app.config.get("PORT", 5000)),
        debug=bool(app.config.get("FLASK_DEBUG", False)),
    )
