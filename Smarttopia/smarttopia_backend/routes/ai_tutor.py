import os
import json
import logging

from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity

from google import genai
from google.genai import types

from extensions import db
from models import Course
from models.enrollment import Enrollment
from utils.rate_limiter import rate_limit

logger = logging.getLogger(__name__)

ai_tutor_bp = Blueprint("ai_tutor", __name__)


def _get_model_name():
    try:
        return (
            current_app.config.get("GEMINI_MODEL")
            or os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")
        )
    except RuntimeError:
        return os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")


def _get_api_key():
    try:
        return (
            current_app.config.get("GEMINI_API_KEY")
            or os.getenv("GEMINI_API_KEY", "")
        )
    except RuntimeError:
        return os.getenv("GEMINI_API_KEY", "")


# --------------------------------------------------
# GEMINI CLIENT
# --------------------------------------------------

def create_gemini_client(api_key=None):

    key = api_key or _get_api_key()

    if not key:
        return None

    return genai.Client(
        api_key=key,
        http_options=types.HttpOptions(timeout=60000)
    )


def generate_ai_response(prompt, json_mode=False):

    client = create_gemini_client()

    if client is None:
        raise ValueError("Gemini API key is not configured.")

    config = None

    if json_mode:
        config = types.GenerateContentConfig(
            response_mime_type="application/json"
        )

    response = client.models.generate_content(
        model=_get_model_name(),
        contents=prompt,
        config=config
    )

    result = response.text

    if not result:
        raise ValueError("AI returned an empty response.")

    return result


def parse_ai_json(text):

    text = text.strip()

    if text.startswith("```"):
        text = text.replace("```json", "", 1)
        text = text.replace("```", "")

    return json.loads(text.strip())


# --------------------------------------------------
# STUDENT ENROLLED COURSE HELPER
# --------------------------------------------------

def get_student_enrolled_course(user_id, course_id):

    try:
        course_id = int(course_id)
    except (ValueError, TypeError):
        return None

    course = (
        db.session.query(Course)
        .join(
            Enrollment,
            Enrollment.course_id == Course.id
        )
        .filter(
            Enrollment.user_id == user_id,
            Enrollment.course_id == course_id,
            Enrollment.status == "active",
            Course.is_published.is_(True)
        )
        .first()
    )

    return course


# --------------------------------------------------
# 1. GET STUDENT ENROLLED COURSES
# --------------------------------------------------

@ai_tutor_bp.route("/ai/courses", methods=["GET"])
@jwt_required()
def get_ai_courses():
    try:
        user_id = get_jwt_identity()

        enrollments = (
            db.session.query(Enrollment, Course)
            .join(Course, Enrollment.course_id == Course.id)
            .filter(
                Enrollment.user_id == user_id,
                Enrollment.status == "active"
            )
            .order_by(Enrollment.enrolled_at.desc())
            .all()
        )

        course_list = []

        for enrollment, course in enrollments:
            course_list.append({
                "id": course.id,
                "name": course.title,
                "title": course.title,
                "description": course.description,
                "instructor": course.instructor,
                "category": course.category,
                "level": course.level,
                "duration": course.duration,
                "image_url": course.image_url,
                "enrollment_id": enrollment.id
            })

        return jsonify({
            "success": True,
            "courses": course_list,
            "total": len(course_list)
        }), 200

    except Exception:
        current_app.logger.exception("AI enrolled courses error")

        return jsonify({
            "success": False,
            "message": "Unable to load your enrolled courses."
        }), 500

# --------------------------------------------------
# 2. HEALTH CHECK
# --------------------------------------------------

@ai_tutor_bp.route("/ai/health", methods=["GET"])
def ai_health():

    model_name = _get_model_name()
    if not _get_api_key():

        return jsonify({
            "status": "offline",
            "mode": "demo",
            "model": model_name
        }), 200

    return jsonify({
        "status": "online",
        "mode": "ai",
        "model": model_name
    }), 200


# --------------------------------------------------
# 3. AI CHAT
# --------------------------------------------------

@ai_tutor_bp.route("/ai/chat", methods=["POST"])
@jwt_required()
@rate_limit("ai_tutor_chat", "AI_TUTOR_RATE_LIMIT_MAX", "AI_TUTOR_RATE_LIMIT_WINDOW", 30, 60)
def ai_chat():

    data = request.get_json(silent=True) or {}

    message = data.get("message", "")
    subject = data.get("subject")
    mode = data.get("mode", "chat")
    history = data.get("history", [])
    student_level = data.get("studentLevel", "Beginner")

    if not isinstance(message, str) or not message.strip():
        return jsonify({
            "success": False,
            "message": "Please enter a message."
        }), 400

    message = message.strip()

    if len(message) > 4000:
        return jsonify({
            "success": False,
            "message": "Message is too long."
        }), 400

    user_id = get_jwt_identity()

    # -----------------------------------------
    # GENERAL CHAT OR COURSE-SPECIFIC CHAT
    # -----------------------------------------

    subject_value = str(subject).strip().lower() if subject is not None else ""

    is_general_chat = subject_value in ["", "ai", "general"]

    enrolled_course = None

    if is_general_chat:

        subject_name = "General Chat"

    else:

        enrolled_course = get_student_enrolled_course(
            user_id,
            subject
        )

        if not enrolled_course:
            return jsonify({
                "success": False,
                "message": "You are not enrolled in this course. Please select one of your enrolled courses."
            }), 403

        subject_name = enrolled_course.title

    # -----------------------------------------
    # CONVERSATION HISTORY
    # -----------------------------------------

    conversation = []

    if isinstance(history, list):

        for item in history[-10:]:

            if not isinstance(item, dict):
                continue

            role = item.get("role")
            content = item.get("content", "")

            if role == "ai":
                role = "model"

            if role not in ["user", "model"]:
                continue

            if isinstance(content, str) and content.strip():

                conversation.append(
                    f"{role.upper()}: {content[:2000]}"
                )

    history_text = "\n".join(conversation)

    # -----------------------------------------
    # LEARNING MODES
    # -----------------------------------------

    if mode == "step-by-step":

        teaching_instruction = """
        Follow the Smarttopia 7-Step Teaching Framework:

        1. What is the concept?
        2. Why is it important?
        3. How does it work?
        4. Real-world example.
        5. Practical exercise with code if applicable.
        6. Knowledge check with questions.
        7. Summary and key takeaways.

        Explain each step clearly.
        """

    elif mode == "explain-code":

        teaching_instruction = """
        Explain code line by line.
        Describe what each line does.
        Explain important functions and variables.
        Include simple examples.
        """

    elif mode == "debug":

        teaching_instruction = """
        Help the student debug the problem.
        Identify possible errors.
        Explain why the error occurs.
        Provide corrected code where possible.
        Explain how to prevent similar errors.
        """

    elif mode == "simplify":

        teaching_instruction = """
        Explain the concept in very simple language.
        Avoid unnecessary technical words.
        Use everyday examples and analogies.
        """

    else:

        teaching_instruction = """
        Answer the student's question accurately.
        Explain concepts clearly.
        Give practical examples and code when useful.
        """

    # -----------------------------------------
    # COURSE CONTEXT
    # -----------------------------------------

    if is_general_chat:

        course_instruction = """
        This is General Chat.

        The student has not selected a specific course.

        Answer questions from general knowledge,
        programming, technology, education and other
        useful subjects.

        Do not require course enrollment.
        Do not assume the student is studying a particular course.
        """

    else:

        course_instruction = f"""
        The student's selected enrolled course is: {subject_name}.

        Keep explanations relevant to this course.
        Use examples related to the course wherever useful.
        """

    # -----------------------------------------
    # GEMINI PROMPT
    # -----------------------------------------

    prompt = f"""
    You are Smarttopia AI Tutor.

    Student Level: {student_level}

    Learning Mode: {mode}

    {course_instruction}

    Instructions:

    - Use simple and understandable English.
    - Respond in Telugu if the student asks in Telugu.
    - Support Telugu-English conversations.
    - Give accurate technical explanations.
    - Use Markdown formatting.
    - Provide code examples when relevant.
    - Never invent Smarttopia course fees or policies.
    - Do not claim to access private student account information.
    - Be friendly, professional and helpful.

    {teaching_instruction}

    Previous Conversation:

    {history_text}

    Student Question:

    {message}

    Respond as Smarttopia AI Tutor.
    """

    # -----------------------------------------
    # GENERATE AI RESPONSE
    # -----------------------------------------

    try:

        reply = generate_ai_response(prompt)

        return jsonify({
            "success": True,
            "response": reply,
            "reply": reply,
            "model": MODEL_NAME,
            "subject": enrolled_course.id if enrolled_course else "general",
            "subject_name": subject_name,
            "mode": mode
        }), 200

    except Exception:

        logger.exception("AI chat failed")

        return jsonify({
            "success": False,
            "message": "AI Tutor is temporarily unavailable. Please try again."
        }), 503

# --------------------------------------------------
# 4. GENERATE QUIZ
# --------------------------------------------------

@ai_tutor_bp.route("/ai/quiz/generate", methods=["POST"])
@jwt_required()
@rate_limit("ai_tutor_quiz", "AI_TUTOR_RATE_LIMIT_MAX", "AI_TUTOR_RATE_LIMIT_WINDOW", 30, 60)
def generate_quiz():

    data = request.get_json(silent=True) or {}

    subject = data.get("subject")
    topic = data.get("topic", "")
    difficulty = data.get("difficulty", "Beginner")
    question_count = data.get("questionCount", 5)
    question_types = data.get("types", ["mcq"])

    try:

        question_count = int(question_count)

    except (ValueError, TypeError):

        return jsonify({
            "success": False,
            "message": "Invalid question count."
        }), 400

    if not 1 <= question_count <= 20:

        return jsonify({
            "success": False,
            "message": "Question count must be between 1 and 20."
        }), 400

    if not isinstance(topic, str) or not topic.strip():

        return jsonify({
            "success": False,
            "message": "Please provide a quiz topic."
        }), 400

    # Verify enrollment
    user_id = get_jwt_identity()

    enrolled_course = get_student_enrolled_course(
        user_id,
        subject
    )

    if not enrolled_course:

        return jsonify({
            "success": False,
            "message": "You are not enrolled in this course."
        }), 403

    subject_name = enrolled_course.title

    prompt = f"""
    Generate a learning quiz in JSON format.

    Subject: {subject_name}

    Topic: {topic}

    Difficulty: {difficulty}

    Number of Questions: {question_count}

    Question Types: {question_types}

    Return this JSON structure:

    {{
        "title": "Quiz title",
        "subject": "{subject_name}",
        "topic": "{topic}",
        "difficulty": "{difficulty}",
        "questions": [
            {{
                "id": 1,
                "type": "mcq",
                "question": "Question text",
                "options": ["A", "B", "C", "D"],
                "correctAnswer": "Correct option",
                "explanation": "Explanation",
                "hint": "Helpful hint"
            }}
        ]
    }}

    Generate exactly the requested number of questions.
    Make sure correct answers are accurate.
    Return valid JSON only.
    """

    try:

        result = generate_ai_response(
            prompt,
            json_mode=True
        )

        quiz = parse_ai_json(result)

        if not isinstance(quiz.get("questions"), list):
            raise ValueError("Invalid quiz response.")

        if len(quiz["questions"]) != question_count:
            raise ValueError("Incorrect question count returned.")

        return jsonify({
            "success": True,
            **quiz
        }), 200

    except Exception:

        logger.exception("Quiz generation failed")

        return jsonify({
            "success": False,
            "message": "Unable to generate quiz right now."
        }), 503


# --------------------------------------------------
# 5. GENERATE ASSIGNMENT
# --------------------------------------------------

@ai_tutor_bp.route("/ai/assignment/generate", methods=["POST"])
@jwt_required()
@rate_limit("ai_tutor_assignment", "AI_TUTOR_RATE_LIMIT_MAX", "AI_TUTOR_RATE_LIMIT_WINDOW", 30, 60)
def generate_assignment():

    data = request.get_json(silent=True) or {}

    subject = data.get("subject")
    topic = data.get("topic", "")
    level = data.get("level", "Intermediate")
    difficulty = data.get("difficulty", "Medium")
    assignment_type = data.get("type", "Coding")

    if not isinstance(topic, str) or not topic.strip():

        return jsonify({
            "success": False,
            "message": "Please provide an assignment topic."
        }), 400

    # Verify enrollment
    user_id = get_jwt_identity()

    enrolled_course = get_student_enrolled_course(
        user_id,
        subject
    )

    if not enrolled_course:

        return jsonify({
            "success": False,
            "message": "You are not enrolled in this course."
        }), 403

    subject_name = enrolled_course.title

    prompt = f"""
    Generate a practical educational assignment.

    Subject: {subject_name}

    Topic: {topic}

    Student Level: {level}

    Difficulty: {difficulty}

    Assignment Type: {assignment_type}

    Return valid JSON only with this structure:

    {{
        "title": "Assignment title",
        "subject": "{subject_name}",
        "topic": "{topic}",
        "level": "{level}",
        "difficulty": "{difficulty}",
        "type": "{assignment_type}",
        "estimatedTime": "60 minutes",
        "objectives": [],
        "instructions": [],
        "deliverables": [],
        "starterCode": "",
        "hints": [],
        "evaluationCriteria": [
            {{
                "criterion": "Correctness",
                "points": 40
            }}
        ]
    }}

    Make the assignment practical and appropriate
    for the student level.

    Return JSON only.
    """

    try:

        result = generate_ai_response(
            prompt,
            json_mode=True
        )

        assignment = parse_ai_json(result)

        return jsonify({
            "success": True,
            **assignment
        }), 200

    except Exception:

        logger.exception("Assignment generation failed")

        return jsonify({
            "success": False,
            "message": "Unable to generate assignment right now."
        }), 503


# --------------------------------------------------
# 6. EVALUATE ASSIGNMENT
# --------------------------------------------------

@ai_tutor_bp.route("/ai/assignment/evaluate", methods=["POST"])
@jwt_required()
@rate_limit("ai_tutor_evaluate", "AI_TUTOR_RATE_LIMIT_MAX", "AI_TUTOR_RATE_LIMIT_WINDOW", 30, 60)
def evaluate_assignment():

    data = request.get_json(silent=True) or {}

    title = data.get("assignmentTitle", "")
    submission = data.get("studentSubmission", "")
    criteria = data.get("evaluationCriteria", [])

    if not isinstance(submission, str) or not submission.strip():

        return jsonify({
            "success": False,
            "message": "Please provide your assignment submission."
        }), 400

    prompt = f"""
    Evaluate this student's assignment fairly.

    Assignment: {title}

    Student Submission:

    {submission[:12000]}

    Evaluation Criteria:

    {json.dumps(criteria)[:4000]}

    Return valid JSON only:

    {{
        "score": 0,
        "grade": "A",
        "praise": "Positive feedback",
        "areasForImprovement": [],
        "lineByLineFeedback": "Detailed feedback",
        "nextSteps": "Recommended next steps"
    }}

    Give an honest score based on the submission.
    Do not give full marks automatically.
    """

    try:

        result = generate_ai_response(
            prompt,
            json_mode=True
        )

        evaluation = parse_ai_json(result)

        return jsonify({
            "success": True,
            **evaluation
        }), 200

    except Exception:

        logger.exception("Assignment evaluation failed")

        return jsonify({
            "success": False,
            "message": "Unable to evaluate assignment right now."
        }), 503


# --------------------------------------------------
# 7. VERIFY GEMINI API KEY
# --------------------------------------------------

@ai_tutor_bp.route("/ai/settings/verify-key", methods=["POST"])
@jwt_required()
@rate_limit("ai_tutor_verify", "AI_TUTOR_RATE_LIMIT_MAX", "AI_TUTOR_RATE_LIMIT_WINDOW", 10, 60)
def verify_gemini_key():

    data = request.get_json(silent=True) or {}

    api_key = data.get("apiKey", "")
    model = data.get("model") or _get_model_name()

    if not isinstance(api_key, str) or not api_key.strip():

        return jsonify({
            "success": False,
            "message": "API key is required."
        }), 400

    try:

        client = create_gemini_client(
            api_key.strip()
        )

        if client is None:

            return jsonify({
                "success": False,
                "message": "Invalid API key."
            }), 400

        response = client.models.generate_content(
            model=model,
            contents="Reply with the word OK."
        )

        if response.text:

            return jsonify({
                "success": True,
                "message": "API key verified successfully."
            }), 200

        return jsonify({
            "success": False,
            "message": "Unable to verify API key."
        }), 400

    except Exception:

        logger.exception(
            "Gemini key verification failed"
        )

        return jsonify({
            "success": False,
            "message": "Invalid API key or model unavailable."
        }), 400