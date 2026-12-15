import API from "./api";

// --------------------------------------------------
// GET STUDENT ENROLLED COURSES
// --------------------------------------------------

export async function getCourses() {
    try {

        const res = await API.get("/ai/courses");

        return res.data.courses || [];

    } catch (error) {

        console.error("AI Courses API:", error);

        throw new Error(
            error.response?.data?.message ||
            "Unable to load your enrolled courses."
        );
    }
}


// --------------------------------------------------
// AI SERVER HEALTH
// --------------------------------------------------

export async function checkServerHealth() {
    try {

        const res = await API.get("/ai/health");

        return res.data;

    } catch (error) {

        return {
            status: "offline",
            mode: "demo",
            model: "smarttopia-demo-engine"
        };
    }
}


// --------------------------------------------------
// AI CHAT
// --------------------------------------------------

export async function sendMessage(
    message,
    subject,
    mode = "chat",
    history = [],
    studentLevel = "Beginner"
) {

    try {

        const res = await API.post("/ai/chat", {
            message,
            subject,
            mode,
            history,
            studentLevel
        });

        return {
            ...res.data,
            response: res.data.response || res.data.reply
        };

    } catch (error) {

        console.error("AI Chat API:", error);

        throw new Error(
            error.response?.data?.message ||
            "Unable to connect to Smarttopia AI."
        );
    }
}


// --------------------------------------------------
// GENERATE AI QUIZ
// --------------------------------------------------

export async function generateQuiz(
    subject,
    topic,
    difficulty = "Beginner",
    questionCount = 5,
    types = ["mcq", "tf", "code"]
) {

    try {

        const res = await API.post(
            "/ai/quiz/generate",
            {
                subject,
                topic,
                difficulty,
                questionCount,
                types
            }
        );

        return res.data;

    } catch (error) {

        console.error("AI Quiz API:", error);

        throw new Error(
            error.response?.data?.message ||
            "Unable to generate quiz."
        );
    }
}


// --------------------------------------------------
// GENERATE AI ASSIGNMENT
// --------------------------------------------------

export async function generateAssignment(
    subject,
    topic,
    level = "Intermediate",
    difficulty = "Medium",
    type = "Coding"
) {

    try {

        const res = await API.post(
            "/ai/assignment/generate",
            {
                subject,
                topic,
                level,
                difficulty,
                type
            }
        );

        return res.data;

    } catch (error) {

        console.error("AI Assignment API:", error);

        throw new Error(
            error.response?.data?.message ||
            "Unable to generate assignment."
        );
    }
}


// --------------------------------------------------
// EVALUATE ASSIGNMENT
// --------------------------------------------------

export async function evaluateAssignment(
    assignmentTitle,
    studentSubmission,
    evaluationCriteria
) {

    try {

        const res = await API.post(
            "/ai/assignment/evaluate",
            {
                assignmentTitle,
                studentSubmission,
                evaluationCriteria
            }
        );

        return res.data;

    } catch (error) {

        console.error("AI Evaluation API:", error);

        throw new Error(
            error.response?.data?.message ||
            "Unable to evaluate assignment."
        );
    }
}


// --------------------------------------------------
// VERIFY GEMINI API KEY
// --------------------------------------------------

export async function verifyApiKey(apiKey, model) {

    try {

        const res = await API.post(
            "/ai/settings/verify-key",
            {
                apiKey,
                model
            }
        );

        return res.data;

    } catch (error) {

        console.error("Gemini API verification:", error);

        throw new Error(
            error.response?.data?.message ||
            "Unable to verify Gemini API key."
        );
    }
}