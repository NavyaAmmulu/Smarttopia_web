import html
import re

EMAIL_REGEX = re.compile(
    r"^(?=.{3,254}$)"
    r"[A-Za-z0-9](?:[A-Za-z0-9._%+-]{0,62}[A-Za-z0-9])?"
    r"@"
    r"(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+"
    r"[A-Za-z]{2,63}$"
)

_CONTROL_CHARS_NO_NEWLINE = re.compile(r"[\x00-\x1f\x7f]")
_CONTROL_CHARS_ALLOW_NEWLINE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")


def normalize_email(email: str) -> str:
    """Return trimmed, lowercase email string or empty string if invalid type."""
    if not isinstance(email, str):
        return ""
    return email.strip().lower()


def is_valid_email(email: str) -> bool:
    """Validate email syntax strictly and block CRLF/header-injection chars."""
    if not isinstance(email, str):
        return False
    if any(ch in email for ch in ("\r", "\n", "\x00")):
        return False
    normalized = email.strip()
    if not normalized or len(normalized) > 254 or ".." in normalized:
        return False
    return bool(EMAIL_REGEX.match(normalized))


def sanitize_header_value(value: str, max_length: int = 255) -> str:
    """Strip CR/LF and control characters from strings placed in email headers."""
    if not isinstance(value, str):
        return ""
    cleaned = _CONTROL_CHARS_NO_NEWLINE.sub(" ", value)
    cleaned = " ".join(cleaned.split())
    return cleaned[:max_length].strip()


def sanitize_text(
    value: str,
    max_length: int = 2000,
    allow_newlines: bool = False,
) -> str:
    """Remove dangerous control characters and normalize user input safely."""
    if not isinstance(value, str):
        return ""

    if allow_newlines:
        cleaned = value.replace("\r\n", "\n").replace("\r", "\n")
        cleaned = _CONTROL_CHARS_ALLOW_NEWLINE.sub("", cleaned)
        lines = [line.rstrip() for line in cleaned.split("\n")]
        cleaned = "\n".join(lines).strip()
    else:
        cleaned = _CONTROL_CHARS_NO_NEWLINE.sub(" ", value)
        cleaned = " ".join(cleaned.split()).strip()

    if max_length and len(cleaned) > max_length:
        cleaned = cleaned[:max_length].strip()

    return cleaned


def escape_html(value: str) -> str:
    """HTML-escape untrusted values before inserting into HTML templates."""
    if value is None:
        return ""
    return html.escape(str(value), quote=True)


def mask_email(email: str) -> str:
    """Mask email local-part for safe structured logging."""
    if not isinstance(email, str) or "@" not in email:
        return "***"
    local, domain = email.split("@", 1)
    if len(local) <= 2:
        masked_local = local[:1] + "***"
    else:
        masked_local = local[:2] + "***"
    return f"{masked_local}@{domain}"
