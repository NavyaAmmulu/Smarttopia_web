import logging
import os
import threading
import time

from flask import Blueprint, current_app, jsonify, request
from google import genai
from google.genai import types

from utils.rate_limiter import rate_limit
from utils.validators import sanitize_text

logger = logging.getLogger(__name__)

chatbot_bp = Blueprint("chatbot", __name__)

SYSTEM_INSTRUCTION = """
You are Smarttopia AI Assistant.

Your responsibilities:
1. Help students understand Smarttopia courses and features.
2. Guide students with course selection and enrollment.
3. Help with lessons, quizzes, assignments and certificates.
4. Explain Python, Java, JavaScript, HTML, CSS, Django,
   Flask, databases and AI.
5. Support English, Telugu and Telugu-English conversations.

Rules:
- Understand the exact question before answering.
- Answer directly and stay on topic.
- Use simple English by default.
- Respond in Telugu if the student asks in Telugu.
- Keep normal answers within 3-5 sentences.
- Give detailed explanations only when requested.
- Use simple examples when helpful.
- Never invent Smarttopia course details, fees or policies.
- Never pretend to access student account information.
- Admit when you do not know something.

Your goal is to provide accurate, relevant and concise answers.
"""

FALLBACK_REPLY = (
    "I'm having trouble connecting to the AI service right now. "
    "You can browse our catalog on the Courses page, verify credentials on the Verify Certificate page, "
    "or reach our team anytime via the Contact Us page."
)

_client_lock = threading.Lock()
_client_cache = {"key": None, "timeout_ms": None, "client": None}


def _get_gemini_settings():
    api_key = str(
        current_app.config.get("GEMINI_API_KEY")
        or os.getenv("GEMINI_API_KEY")
        or ""
    ).strip()
    model_name = str(
        current_app.config.get("CHATBOT_MODEL")
        or current_app.config.get("GEMINI_MODEL")
        or os.getenv("CHATBOT_MODEL")
        or os.getenv("GEMINI_MODEL")
        or "gemini-3.5-flash-lite"
    ).strip()
    timeout_ms = int(current_app.config.get("CHATBOT_TIMEOUT_MS", 25000) or 25000)
    max_tokens = int(current_app.config.get("CHATBOT_MAX_TOKENS", 600) or 600)
    temperature = float(current_app.config.get("CHATBOT_TEMPERATURE", 0.4) or 0.4)
    return api_key, model_name, timeout_ms, max_tokens, temperature


def get_client():
    api_key, _, timeout_ms, _, _ = _get_gemini_settings()
    if not api_key:
        logger.error("GEMINI_API_KEY is missing")
        return None

    with _client_lock:
        if (
            _client_cache["client"] is None
            or _client_cache["key"] != api_key
            or _client_cache["timeout_ms"] != timeout_ms
        ):
            _client_cache["key"] = api_key
            _client_cache["timeout_ms"] = timeout_ms
            _client_cache["client"] = genai.Client(
                api_key=api_key,
                http_options=types.HttpOptions(timeout=timeout_ms),
            )
        return _client_cache["client"]


def build_contents(history, message):
    """Convert sanitized chat history + new message into role-based Gemini contents."""
    contents = []

    if isinstance(history, list):
        for item in history[-8:]:
            if not isinstance(item, dict):
                continue

            role = item.get("role")
            raw_content = item.get("content", "")

            if role not in ("user", "model"):
                continue

            content = sanitize_text(raw_content, max_length=1000, allow_newlines=True)
            if not content:
                continue

            contents.append(
                types.Content(
                    role=role,
                    parts=[types.Part.from_text(text=content)],
                )
            )

    while contents and contents[0].role != "user":
        contents.pop(0)

    contents.append(
        types.Content(
            role="user",
            parts=[types.Part.from_text(text=message)],
        )
    )

    return contents


def make_config(max_tokens: int, temperature: float, use_thinking_limit: bool = True):
    kwargs = dict(
        system_instruction=SYSTEM_INSTRUCTION,
        temperature=temperature,
        max_output_tokens=max_tokens,
    )

    if use_thinking_limit:
        kwargs["thinking_config"] = types.ThinkingConfig(thinking_budget=256)

    return types.GenerateContentConfig(**kwargs)


def call_gemini(client, model_name: str, contents, max_tokens: int, temperature: float):
    try:
        return client.models.generate_content(
            model=model_name,
            contents=contents,
            config=make_config(max_tokens, temperature, use_thinking_limit=True),
        )
    except Exception as exc:
        if "thinking" in str(exc).lower():
            logger.warning("thinking_config not supported for %s, retrying without it", model_name)
            return client.models.generate_content(
                model=model_name,
                contents=contents,
                config=make_config(max_tokens, temperature, use_thinking_limit=False),
            )
        raise


@chatbot_bp.route("/chatbot/health", methods=["GET"])
def chatbot_health():
    api_key, model_name, _, _, _ = _get_gemini_settings()
    return jsonify({
        "success": True,
        "status": "online" if bool(api_key) else "fallback",
        "configured": bool(api_key),
        "model": model_name,
    }), 200


@chatbot_bp.route("/chatbot/chat", methods=["POST"])
@rate_limit(
    scope="chatbot",
    limit_config_key="CHATBOT_RATE_LIMIT_MAX",
    window_config_key="CHATBOT_RATE_LIMIT_WINDOW",
    default_limit=20,
    default_window=60,
    message="You are sending messages too quickly. Please wait a moment and try again.",
)
def chatbot_chat():
    request_start = time.time()
    data = request.get_json(silent=True) or {}

    raw_message = data.get("message", "")
    history = data.get("history", [])

    if not isinstance(raw_message, str):
        return jsonify({
            "success": False,
            "message": "Invalid message format.",
        }), 400

    if history is not None and not isinstance(history, list):
        return jsonify({
            "success": False,
            "message": "Invalid chat history format.",
        }), 400

    message = sanitize_text(raw_message, max_length=2001, allow_newlines=True)
    if not message:
        return jsonify({
            "success": False,
            "message": "Please enter a message.",
        }), 400

    if len(message) > 2000:
        return jsonify({
            "success": False,
            "message": "Message is too long (maximum 2000 characters).",
        }), 400

    client = get_client()
    if client is None:
        return jsonify({
            "success": False,
            "message": "AI assistant is temporarily unavailable.",
            "fallback_reply": FALLBACK_REPLY,
        }), 503

    _, model_name, _, max_tokens, temperature = _get_gemini_settings()
    contents = build_contents(history, message)

    try:
        gemini_start = time.time()
        logger.info("Chatbot Gemini request started | model=%s", model_name)

        response = call_gemini(client, model_name, contents, max_tokens, temperature)
        reply = (response.text or "").strip() if response else ""

        logger.info(
            "Chatbot Gemini completed in %.2fs | total=%.2fs",
            time.time() - gemini_start,
            time.time() - request_start,
        )

        if not reply:
            logger.warning("Chatbot returned empty reply from model=%s", model_name)
            return jsonify({
                "success": False,
                "message": "AI returned an empty response. Please try again.",
                "fallback_reply": FALLBACK_REPLY,
            }), 503

        return jsonify({
            "success": True,
            "reply": reply,
        }), 200

    except Exception:
        logger.exception(
            "Chatbot Gemini API error after %.2fs",
            time.time() - request_start,
        )
        return jsonify({
            "success": False,
            "message": "AI assistant is temporarily unavailable. Please try again.",
            "fallback_reply": FALLBACK_REPLY,
        }), 503
