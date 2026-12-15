from datetime import timedelta
import logging
import os
from pathlib import Path
from urllib.parse import urlparse

from dotenv import dotenv_values

from utils.validators import is_valid_email

BACKEND_DIR = Path(__file__).resolve().parent
PROJECT_ROOT_DIR = BACKEND_DIR.parent

_PLACEHOLDER_PREFIXES = (
    "replace-with",
    "your_",
    "your-",
    "changeme",
    "change-me",
    "example",
)


def load_env_files():
    """Load non-empty env vars from backend .env and project-root .env without overriding OS env."""
    if os.getenv("SMARTTOPIA_SKIP_DOTENV") == "1":
        return

    candidate_paths = [
        BACKEND_DIR / ".env",
        PROJECT_ROOT_DIR / ".env",
    ]

    for env_path in candidate_paths:
        if not env_path.is_file():
            continue
        values = dotenv_values(env_path)
        for key, value in values.items():
            if not key or value is None:
                continue
            stripped = str(value).strip()
            if not stripped:
                continue
            # Preserve real OS env vars and non-empty values already loaded
            if not os.environ.get(key):
                os.environ[key] = stripped


load_env_files()


def _as_bool(name: str, default: bool = False) -> bool:
    raw = os.getenv(name)
    if raw is None or raw.strip() == "":
        return default
    return raw.strip().lower() in {"1", "true", "yes", "on"}


def _as_int(name: str, default: int) -> int:
    raw = os.getenv(name)
    if raw is None or raw.strip() == "":
        return default
    try:
        return int(raw.strip())
    except ValueError as exc:
        raise RuntimeError(f"Environment variable {name} must be an integer, got '{raw}'.") from exc


def _as_float(name: str, default: float) -> float:
    raw = os.getenv(name)
    if raw is None or raw.strip() == "":
        return default
    try:
        return float(raw.strip())
    except ValueError as exc:
        raise RuntimeError(f"Environment variable {name} must be a number, got '{raw}'.") from exc


def _as_list(name: str, default: str = "") -> list[str]:
    raw = os.getenv(name, default)
    return [item.strip() for item in raw.split(",") if item.strip()]


def _looks_like_placeholder(value: str | None) -> bool:
    if not value:
        return True
    lowered = value.strip().lower()
    return any(lowered.startswith(prefix) for prefix in _PLACEHOLDER_PREFIXES)


class Config:
    """Application configuration sourced strictly from environment variables."""

    # Core Flask & JWT Security
    FLASK_ENV = os.getenv("FLASK_ENV", "development").strip().lower()
    FLASK_DEBUG = _as_bool("FLASK_DEBUG", FLASK_ENV != "production")
    HOST = os.getenv("HOST", "127.0.0.1").strip()
    PORT = _as_int("PORT", 5000)

    SECRET_KEY = os.getenv("SECRET_KEY", "").strip()
    JWT_SECRET_KEY = (
        os.getenv("JWT_SECRET_KEY", "").strip() or os.getenv("SECRET_KEY", "").strip()
    )
    JWT_ACCESS_TOKEN_HOURS = _as_int("JWT_ACCESS_TOKEN_HOURS", 24)
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(hours=JWT_ACCESS_TOKEN_HOURS)

    # Database
    SQLALCHEMY_DATABASE_URI = os.getenv("DATABASE_URL", "").strip()
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    # App & CORS
    APP_NAME = os.getenv("APP_NAME", "Smarttopia EduTech").strip()
    FRONTEND_URL = os.getenv("FRONTEND_URL", "").strip().rstrip("/")
    CORS_ORIGINS = _as_list(
        "CORS_ORIGINS",
        "*",
    )
    MAX_CONTENT_LENGTH_MB = _as_int("MAX_CONTENT_LENGTH_MB", 10)
    MAX_CONTENT_LENGTH = MAX_CONTENT_LENGTH_MB * 1024 * 1024
    TRUSTED_PROXIES = _as_int("TRUSTED_PROXIES", 0)

    # Razorpay
    RAZORPAY_KEY_ID = os.getenv("RAZORPAY_KEY_ID", "").strip()
    RAZORPAY_KEY_SECRET = os.getenv("RAZORPAY_KEY_SECRET", "").strip()

    # Gemini AI & Chatbot
    GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
    GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite").strip()
    CHATBOT_MODEL = (
        os.getenv("CHATBOT_MODEL", "").strip() or GEMINI_MODEL
    )
    CHATBOT_TIMEOUT_MS = _as_int("CHATBOT_TIMEOUT_MS", 25000)
    CHATBOT_MAX_TOKENS = _as_int("CHATBOT_MAX_TOKENS", 600)
    CHATBOT_TEMPERATURE = _as_float("CHATBOT_TEMPERATURE", 0.4)

    # Gmail API Email Integration
    GMAIL_CLIENT_ID = os.getenv("GMAIL_CLIENT_ID", "").strip()
    GMAIL_CLIENT_SECRET = os.getenv("GMAIL_CLIENT_SECRET", "").strip()
    GMAIL_REFRESH_TOKEN = os.getenv("GMAIL_REFRESH_TOKEN", "").strip()
    GMAIL_SENDER_EMAIL = os.getenv("GMAIL_SENDER_EMAIL", "").strip()
    
    # SMTP Email Integration
    SMTP_ENABLED = _as_bool("SMTP_ENABLED", True)
    SMTP_HOST = os.getenv("SMTP_HOST", "").strip()
    SMTP_PORT = _as_int("SMTP_PORT", 587)
    SMTP_USE_TLS = _as_bool("SMTP_USE_TLS", True)
    SMTP_USE_SSL = _as_bool("SMTP_USE_SSL", False)
    SMTP_USERNAME = os.getenv("SMTP_USERNAME", "").strip()
    SMTP_PASSWORD = os.getenv("SMTP_PASSWORD", "").strip()
    SMTP_FROM_EMAIL = (
        os.getenv("SMTP_FROM_EMAIL", "").strip() or SMTP_USERNAME
    )
    SMTP_FROM_NAME = os.getenv("SMTP_FROM_NAME", "Smarttopia EduTech").strip()
    ADMIN_EMAIL = os.getenv("ADMIN_EMAIL", "").strip()
    SUPPORT_EMAIL = (
    os.getenv("SUPPORT_EMAIL", "").strip()
    or ADMIN_EMAIL
    or SMTP_FROM_EMAIL
    or GMAIL_SENDER_EMAIL
    )
    SMTP_TIMEOUT = _as_int("SMTP_TIMEOUT", 10)
    SMTP_MAX_RETRIES = _as_int("SMTP_MAX_RETRIES", 3)
    SMTP_RETRY_DELAY = _as_float("SMTP_RETRY_DELAY", 1.0)

    # Startup Validation Strictness
    REQUIRE_SMTP = _as_bool("REQUIRE_SMTP", False)
    REQUIRE_GEMINI = _as_bool("REQUIRE_GEMINI", False)

    # Rate Limiting
    CHATBOT_RATE_LIMIT_MAX = _as_int("CHATBOT_RATE_LIMIT_MAX", 20)
    CHATBOT_RATE_LIMIT_WINDOW = _as_int("CHATBOT_RATE_LIMIT_WINDOW", 60)
    CONTACT_RATE_LIMIT_MAX = _as_int("CONTACT_RATE_LIMIT_MAX", 5)
    CONTACT_RATE_LIMIT_WINDOW = _as_int("CONTACT_RATE_LIMIT_WINDOW", 600)
    AUTH_RATE_LIMIT_MAX = _as_int("AUTH_RATE_LIMIT_MAX", 10)
    AUTH_RATE_LIMIT_WINDOW = _as_int("AUTH_RATE_LIMIT_WINDOW", 300)
    AI_TUTOR_RATE_LIMIT_MAX = _as_int("AI_TUTOR_RATE_LIMIT_MAX", 30)
    AI_TUTOR_RATE_LIMIT_WINDOW = _as_int("AI_TUTOR_RATE_LIMIT_WINDOW", 60)


def validate_config(cfg: dict, logger: logging.Logger | None = None):
    """Validate required and optional environment configuration at application startup."""
    log = logger or logging.getLogger(__name__)
    errors: list[str] = []
    warnings: list[str] = []

    is_production = str(cfg.get("FLASK_ENV", "development")).lower() == "production"
    is_testing = bool(cfg.get("TESTING", False))

    # 1. Core Required Variables
    secret_key = cfg.get("SECRET_KEY", "")
    if not secret_key or _looks_like_placeholder(secret_key):
        errors.append("SECRET_KEY is missing or uses a placeholder value.")
    elif is_production and len(secret_key) < 32:
        errors.append("SECRET_KEY must be at least 32 characters in production.")

    jwt_secret = cfg.get("JWT_SECRET_KEY", "")
    if not jwt_secret or _looks_like_placeholder(jwt_secret):
        errors.append("JWT_SECRET_KEY is missing or uses a placeholder value.")
    elif is_production and len(jwt_secret) < 32:
        errors.append("JWT_SECRET_KEY must be at least 32 characters in production.")

    db_url = cfg.get("SQLALCHEMY_DATABASE_URI", "")
    if not db_url or _looks_like_placeholder(db_url):
        errors.append("DATABASE_URL is missing or uses a placeholder value.")
    else:
        parsed_db = urlparse(db_url)
        if not parsed_db.scheme:
            errors.append("DATABASE_URL is not a valid database connection URI.")

    # 2. CORS Validation
    cors_origins = cfg.get("CORS_ORIGINS") or []
    if not cors_origins:
        warnings.append("CORS_ORIGINS is empty; cross-origin API requests will be blocked.")
    elif is_production and "*" in cors_origins:
        errors.append("CORS_ORIGINS cannot contain wildcard '*' in production.")

    # 3. Chatbot / Gemini Validation
    gemini_key = cfg.get("GEMINI_API_KEY", "")
    if not gemini_key or _looks_like_placeholder(gemini_key):
        msg = "GEMINI_API_KEY is not configured; AI tutor and chatbot will return fallback responses."
        if cfg.get("REQUIRE_GEMINI"):
            errors.append(msg)
        else:
            warnings.append(msg)

    timeout_ms = int(cfg.get("CHATBOT_TIMEOUT_MS", 25000) or 0)
    if timeout_ms < 1000 or timeout_ms > 120000:
        errors.append("CHATBOT_TIMEOUT_MS must be between 1000 and 120000.")

    max_tokens = int(cfg.get("CHATBOT_MAX_TOKENS", 600) or 0)
    if max_tokens < 50 or max_tokens > 8192:
        errors.append("CHATBOT_MAX_TOKENS must be between 50 and 8192.")

    # 4. SMTP Validation
    smtp_enabled = bool(cfg.get("SMTP_ENABLED", True))
    smtp_host = cfg.get("SMTP_HOST", "")
    smtp_port = int(cfg.get("SMTP_PORT", 587) or 0)
    smtp_use_tls = bool(cfg.get("SMTP_USE_TLS", True))
    smtp_use_ssl = bool(cfg.get("SMTP_USE_SSL", False))
    smtp_user = cfg.get("SMTP_USERNAME", "")
    smtp_pass = cfg.get("SMTP_PASSWORD", "")
    smtp_from = cfg.get("SMTP_FROM_EMAIL", "")
    admin_email = cfg.get("ADMIN_EMAIL", "")

    if smtp_port < 1 or smtp_port > 65535:
        errors.append("SMTP_PORT must be between 1 and 65535.")

    if smtp_use_tls and smtp_use_ssl:
        errors.append("SMTP_USE_TLS and SMTP_USE_SSL cannot both be true.")

    if int(cfg.get("SMTP_TIMEOUT", 10) or 0) < 1:
        errors.append("SMTP_TIMEOUT must be at least 1 second.")

    if int(cfg.get("SMTP_MAX_RETRIES", 3) or 0) < 1:
        errors.append("SMTP_MAX_RETRIES must be at least 1.")

    if smtp_from and not is_valid_email(smtp_from):
        errors.append("SMTP_FROM_EMAIL is not a valid email address.")

    if admin_email and not is_valid_email(admin_email):
        errors.append("ADMIN_EMAIL is not a valid email address.")

    smtp_ready = bool(
        smtp_enabled
        and smtp_host
        and not _looks_like_placeholder(smtp_host)
        and smtp_from
        and is_valid_email(smtp_from)
        and (not smtp_user or (smtp_pass and not _looks_like_placeholder(smtp_pass)))
    )

    if smtp_enabled and not smtp_ready and not is_testing:
        msg = (
            "SMTP credentials are incomplete (SMTP_HOST, SMTP_USERNAME/SMTP_PASSWORD, "
            "or SMTP_FROM_EMAIL missing). Emails will be skipped gracefully."
        )
        if cfg.get("REQUIRE_SMTP"):
            errors.append(msg)
        else:
            warnings.append(msg)

    if smtp_enabled and smtp_ready and not admin_email:
        warnings.append(
            "ADMIN_EMAIL is not set; contact enquiry admin notifications will fall back to SMTP_FROM_EMAIL."
        )

    for warning in warnings:
        log.warning("Config validation warning: %s", warning)

    if errors:
        raise RuntimeError(
            "Invalid environment configuration:\n - " + "\n - ".join(errors)
        )

    return {
        "smtp_configured": smtp_ready,
        "gemini_configured": bool(gemini_key and not _looks_like_placeholder(gemini_key)),
    }
