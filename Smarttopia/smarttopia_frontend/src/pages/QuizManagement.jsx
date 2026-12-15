import React, { useEffect, useState } from "react";
import API from "../services/api";
import {
    BookOpen,
    Plus,
    Trash2,
    Save,
    ClipboardList
} from "lucide-react";

const QuizManagement = () => {

    const role =
        localStorage.getItem("user_role") ||
        localStorage.getItem("admin_role");

    const authConfig = {
        headers: {
            Authorization: `Bearer ${localStorage.getItem("access_token")}`
        }
    };

    const [courses, setCourses] = useState([]);
    const [quizzes, setQuizzes] = useState([]);
    const [lessons, setLessons] = useState([]);
    const [loadingLessons, setLoadingLessons] = useState(false);
    const [loading, setLoading] = useState(true);
    const [creating, setCreating] = useState(false);
    const [showForm, setShowForm] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [formData, setFormData] = useState({
    course_id: "",
    title: "",
    description: "",
    duration_minutes: 30,
    passing_marks: 0,

    questions_per_attempt: 0,
    randomize_questions: true,

    start_datetime: "",
    end_datetime: "",
    placement_type: "course_end",
    after_lesson_id: ""
});

    const [questions, setQuestions] = useState([
        {
            question_text: "",
            marks: 1,
            options: [
                { option_text: "", is_correct: true },
                { option_text: "", is_correct: false }
            ]
        }
    ]);

    // FETCH COURSES AND QUIZZES
    const fetchData = async () => {

        setLoading(true);
        setError("");

        try {

            const courseEndpoint =
                role === "university"
                    ? "/university/courses"
                    : "/admin/courses";

            const [courseResponse, quizResponse] = await Promise.all([

                API.get(courseEndpoint, authConfig),

                API.get("/admin/quizzes", authConfig)

            ]);

            setCourses(courseResponse.data.courses || []);
            setQuizzes(quizResponse.data.quizzes || []);

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Unable to load quiz management data."
            );

        } finally {

            setLoading(false);

        }

    };

    useEffect(() => {
        fetchData();
    }, []);

    // FETCH LESSONS WHEN COURSE CHANGES
    const handleCourseChange = async (courseId) => {

        setLessons([]);

        setFormData(prev => ({
            ...prev,
            course_id: courseId,
            after_lesson_id: ""
        }));

        if (!courseId) return;

        setLoadingLessons(true);
        setError("");

        try {

            const response = await API.get(
                `/courses/${courseId}/lessons`,
                authConfig
            );

            setLessons(response.data.lessons || []);

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Unable to load course lessons."
            );

        } finally {

            setLoadingLessons(false);

        }
    };

    // UPDATE QUESTION
    const updateQuestion = (questionIndex, field, value) => {

        const updated = [...questions];

        updated[questionIndex][field] = value;

        setQuestions(updated);

    };

    // UPDATE OPTION
    const updateOption = (
        questionIndex,
        optionIndex,
        field,
        value
    ) => {

        const updated = [...questions];

        if (field === "is_correct" && value === true) {

            updated[questionIndex].options.forEach((option) => {
                option.is_correct = false;
            });

        }

        updated[questionIndex].options[optionIndex][field] = value;

        setQuestions(updated);

    };

    // ADD QUESTION
    const addQuestion = () => {

        setQuestions([
            ...questions,
            {
                question_text: "",
                marks: 1,
                options: [
                    { option_text: "", is_correct: true },
                    { option_text: "", is_correct: false }
                ]
            }
        ]);

    };

    // REMOVE QUESTION
    const removeQuestion = (index) => {

        if (questions.length === 1) {
            alert("At least one question is required.");
            return;
        }

        setQuestions(
            questions.filter((_, i) => i !== index)
        );

    };

    // ADD OPTION
    const addOption = (questionIndex) => {

        const updated = [...questions];

        updated[questionIndex].options.push({
            option_text: "",
            is_correct: false
        });

        setQuestions(updated);

    };

    // REMOVE OPTION
    const removeOption = (questionIndex, optionIndex) => {

        const updated = [...questions];

        if (updated[questionIndex].options.length <= 2) {
            alert("Each question needs at least two options.");
            return;
        }

        updated[questionIndex].options.splice(optionIndex, 1);

        setQuestions(updated);

    };

    // CREATE QUIZ
    const handleCreateQuiz = async (e) => {

        e.preventDefault();

        setError("");
        setSuccess("");

        if (!formData.course_id) {
            setError("Please select a course.");
            return;
        }

        if (!formData.start_datetime || !formData.end_datetime) {
            setError("Please select quiz start and end date/time.");
            return;
        }

        if (new Date(formData.start_datetime) >= new Date(formData.end_datetime)) {
            setError("End date/time must be after start date/time.");
            return;
        }

        for (let i = 0; i < questions.length; i++) {

            const question = questions[i];

            if (!question.question_text.trim()) {
                setError(`Please enter Question ${i + 1}.`);
                return;
            }

            if (
                question.options.some(
                    option => !option.option_text.trim()
                )
            ) {
                setError(`Please complete all options in Question ${i + 1}.`);
                return;
            }

            const correctAnswers = question.options.filter(
                option => option.is_correct
            ).length;

            if (correctAnswers !== 1) {
                setError(`Question ${i + 1} must have exactly one correct answer.`);
                return;
            }

        }
        if (
            formData.placement_type === "after_lesson" &&
            !formData.after_lesson_id
        ) {
            setError("Please select a lesson for quiz placement.");
            return;
        }

        setCreating(true);



        try {

            const payload = {

                ...formData,

                course_id: Number(formData.course_id),

                placement_type: formData.placement_type,

                after_lesson_id:
                    formData.placement_type === "after_lesson"
                        ? Number(formData.after_lesson_id)
                        : null,

                duration_minutes: Number(formData.duration_minutes),

                passing_marks: Number(formData.passing_marks),

                start_datetime:
                    formData.start_datetime.replace("T", " ") + ":00",

                end_datetime:
                    formData.end_datetime.replace("T", " ") + ":00",

                questions: questions.map(question => ({

                    question_text: question.question_text.trim(),

                    marks: Number(question.marks),

                    options: question.options.map(option => ({

                        option_text: option.option_text.trim(),

                        is_correct: option.is_correct

                    }))

                }))

            };

            await API.post(
                "/admin/quizzes",
                payload,
                authConfig
            );

            setSuccess("Quiz created successfully!");

            setFormData({
    course_id: "",
    title: "",
    description: "",
    duration_minutes: 30,
    passing_marks: 0,

    questions_per_attempt: 0,
    randomize_questions: true,

    start_datetime: "",
    end_datetime: "",
    placement_type: "course_end",
    after_lesson_id: ""
});

            setLessons([]);

            setQuestions([
                {
                    question_text: "",
                    marks: 1,
                    options: [
                        { option_text: "", is_correct: true },
                        { option_text: "", is_correct: false }
                    ]
                }
            ]);

            setShowForm(false);

            await fetchData();

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Unable to create quiz."
            );

        } finally {

            setCreating(false);

        }

    };

    // PUBLISH / UNPUBLISH
    const handlePublish = async (quizId) => {

        try {

            await API.put(
                `/admin/quizzes/${quizId}/publish`,
                {},
                authConfig
            );

            await fetchData();

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Unable to update quiz status."
            );

        }

    };

    // DELETE QUIZ
    const handleDelete = async (quizId) => {

        if (!window.confirm("Are you sure you want to delete this quiz?")) {
            return;
        }

        try {

            await API.delete(
                `/admin/quizzes/${quizId}`,
                authConfig
            );

            setSuccess("Quiz deleted successfully!");

            await fetchData();

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Unable to delete quiz."
            );

        }

    };

    if (loading) {

        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50">
                <p className="text-lg font-semibold text-slate-600">
                    Loading Quiz Management...
                </p>
            </div>
        );

    }

    return (

        <div className="min-h-screen bg-slate-50 p-4 md:p-8">

            <div className="max-w-7xl mx-auto">

                {/* HEADER */}

                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">

                    <div>

                        <div className="flex items-center gap-3">

                            <div className="p-3 bg-blue-100 rounded-xl">
                                <ClipboardList className="text-blue-700" size={28} />
                            </div>

                            <h1 className="text-2xl md:text-3xl font-bold text-slate-800">
                                Quiz Management
                            </h1>

                        </div>

                        <p className="text-slate-500 mt-2">
                            Create and manage course quizzes and assessments.
                        </p>

                    </div>

                    <button
                        onClick={() => {
                            setShowForm(!showForm);
                            setError("");
                            setSuccess("");
                        }}
                        className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-semibold"
                    >
                        <Plus size={20} />
                        Create Quiz
                    </button>

                </div>

                {/* MESSAGES */}

                {error && (
                    <div className="mb-5 p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl">
                        {error}
                    </div>
                )}

                {success && (
                    <div className="mb-5 p-4 bg-green-50 border border-green-200 text-green-700 rounded-xl">
                        {success}
                    </div>
                )}

                {/* CREATE FORM */}

                {showForm && (

                    <form
                        onSubmit={handleCreateQuiz}
                        className="bg-white border border-slate-200 rounded-2xl p-5 md:p-8 mb-8 shadow-sm"
                    >

                        <h2 className="text-xl font-bold text-slate-800 mb-6">
                            Create New Quiz
                        </h2>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

                            <div className="md:col-span-2">

                                <label className="block text-sm font-semibold mb-2">
                                    Select Course
                                </label>

                                <select
                                    required
                                    value={formData.course_id}
                                    onChange={(e) => handleCourseChange(e.target.value)}
                                    className="w-full border border-slate-200 rounded-xl p-3"
                                >

                                    <option value="">
                                        Select a course
                                    </option>

                                    {courses.map(course => (

                                        <option key={course.id} value={course.id}>
                                            {course.title}
                                        </option>

                                    ))}

                                </select>

                            </div>

                            {/* QUIZ PLACEMENT */}

                            <div>

                                <label className="block text-sm font-semibold mb-2">
                                    Quiz Placement
                                </label>

                                <select
                                    value={formData.placement_type}
                                    onChange={(e) => {
                                        setFormData({
                                            ...formData,
                                            placement_type: e.target.value,
                                            after_lesson_id: ""
                                        });
                                    }}
                                    className="w-full border border-slate-200 rounded-xl p-3"
                                >

                                    <option value="course_end">
                                        At Course End
                                    </option>

                                    <option value="after_lesson">
                                        After a Lesson
                                    </option>

                                </select>

                            </div>

                            {/* SELECT LESSON */}

                            {formData.placement_type === "after_lesson" && (

                                <div>

                                    <label className="block text-sm font-semibold mb-2">
                                        Select Lesson
                                    </label>

                                    <select
                                        required
                                        value={formData.after_lesson_id}
                                        onChange={(e) => {
                                            setFormData({
                                                ...formData,
                                                after_lesson_id: e.target.value
                                            });
                                        }}
                                        className="w-full border border-slate-200 rounded-xl p-3"
                                    >

                                        <option value="">
                                            Select a lesson
                                        </option>

                                        {lessons.map(lesson => (

                                            <option key={lesson.id} value={lesson.id}>
                                                {lesson.title}
                                            </option>

                                        ))}

                                    </select>

                                    {loadingLessons && (
                                        <p className="text-sm text-blue-600 mt-2">
                                            Loading lessons...
                                        </p>
                                    )}

                                    {!loadingLessons && lessons.length === 0 && (
                                        <p className="text-sm text-red-500 mt-2">
                                            No lessons found for this course.
                                        </p>
                                    )}

                                </div>

                            )}

                            <div className="md:col-span-2">

                                <label className="block text-sm font-semibold mb-2">
                                    Quiz Title
                                </label>

                                <input
                                    required
                                    type="text"
                                    value={formData.title}
                                    onChange={(e) => setFormData({
                                        ...formData,
                                        title: e.target.value
                                    })}
                                    placeholder="Enter quiz title"
                                    className="w-full border border-slate-200 rounded-xl p-3"
                                />

                            </div>

                            <div className="md:col-span-2">

                                <label className="block text-sm font-semibold mb-2">
                                    Description
                                </label>

                                <textarea
                                    value={formData.description}
                                    onChange={(e) => setFormData({
                                        ...formData,
                                        description: e.target.value
                                    })}
                                    rows="3"
                                    className="w-full border border-slate-200 rounded-xl p-3"
                                />

                            </div>

                            <div>

                                <label className="block text-sm font-semibold mb-2">
                                    Duration (Minutes)
                                </label>

                                <input
                                    type="number"
                                    min="1"
                                    required
                                    value={formData.duration_minutes}
                                    onChange={(e) => setFormData({
                                        ...formData,
                                        duration_minutes: e.target.value
                                    })}
                                    className="w-full border border-slate-200 rounded-xl p-3"
                                />

                            </div>

                            <div>

                                <label className="block text-sm font-semibold mb-2">
                                    Passing Marks
                                </label>

                                <input
                                    type="number"
                                    min="0"
                                    required
                                    value={formData.passing_marks}
                                    onChange={(e) => setFormData({
                                        ...formData,
                                        passing_marks: e.target.value
                                    })}
                                    className="w-full border border-slate-200 rounded-xl p-3"
                                />

                            </div>

                            <div>
    <label className="block text-sm font-semibold mb-2">
        Questions Per Attempt
    </label>

    <input
        type="number"
        min="0"
        value={formData.questions_per_attempt}
        onChange={(e) => setFormData({
            ...formData,
            questions_per_attempt: e.target.value
        })}
        className="w-full border border-slate-200 rounded-xl p-3"
    />

    <p className="text-xs text-slate-500 mt-1">
        Enter 0 to include all questions from the question bank.
    </p>
</div>

<div>
    <label className="block text-sm font-semibold mb-2">
        Randomize Questions
    </label>

    <select
        value={String(formData.randomize_questions)}
        onChange={(e) => setFormData({
            ...formData,
            randomize_questions: e.target.value === "true"
        })}
        className="w-full border border-slate-200 rounded-xl p-3"
    >
        <option value="true">Enabled</option>
        <option value="false">Disabled</option>
    </select>

    <p className="text-xs text-slate-500 mt-1">
        When enabled, questions are selected randomly for each attempt.
    </p>
</div>

                            <div>

                                <label className="block text-sm font-semibold mb-2">
                                    Start Date & Time
                                </label>

                                <input
                                    type="datetime-local"
                                    required
                                    value={formData.start_datetime}
                                    onChange={(e) => setFormData({
                                        ...formData,
                                        start_datetime: e.target.value
                                    })}
                                    className="w-full border border-slate-200 rounded-xl p-3"
                                />

                            </div>

                            <div>

                                <label className="block text-sm font-semibold mb-2">
                                    End Date & Time
                                </label>

                                <input
                                    type="datetime-local"
                                    required
                                    value={formData.end_datetime}
                                    onChange={(e) => setFormData({
                                        ...formData,
                                        end_datetime: e.target.value
                                    })}
                                    className="w-full border border-slate-200 rounded-xl p-3"
                                />

                            </div>

                        </div>

                        {/* QUESTIONS */}

                        <div className="mt-10">

                            <div className="flex items-center justify-between mb-5">

                                <h3 className="text-lg font-bold text-slate-800">
                                    Quiz Questions
                                </h3>

                                <button
                                    type="button"
                                    onClick={addQuestion}
                                    className="flex items-center gap-2 text-blue-600 font-semibold"
                                >
                                    <Plus size={18} />
                                    Add Question
                                </button>

                            </div>

                            {questions.map((question, questionIndex) => (

                                <div
                                    key={questionIndex}
                                    className="border border-slate-200 rounded-xl p-5 mb-5 bg-slate-50"
                                >

                                    <div className="flex items-center justify-between mb-4">

                                        <h4 className="font-bold text-slate-700">
                                            Question {questionIndex + 1}
                                        </h4>

                                        <button
                                            type="button"
                                            onClick={() => removeQuestion(questionIndex)}
                                            className="text-red-600"
                                        >
                                            <Trash2 size={19} />
                                        </button>

                                    </div>

                                    <textarea
                                        required
                                        value={question.question_text}
                                        onChange={(e) => updateQuestion(
                                            questionIndex,
                                            "question_text",
                                            e.target.value
                                        )}
                                        placeholder="Enter question"
                                        rows="2"
                                        className="w-full border border-slate-200 rounded-xl p-3 bg-white"
                                    />

                                    <div className="mt-4">

                                        <label className="block text-sm font-semibold mb-2">
                                            Question Marks
                                        </label>

                                        <input
                                            type="number"
                                            min="1"
                                            required
                                            value={question.marks}
                                            onChange={(e) => updateQuestion(
                                                questionIndex,
                                                "marks",
                                                e.target.value
                                            )}
                                            className="w-full md:w-40 border border-slate-200 rounded-xl p-3 bg-white"
                                        />

                                    </div>

                                    <div className="mt-5">

                                        <div className="flex items-center justify-between mb-3">

                                            <h5 className="font-semibold text-slate-700">
                                                Answer Options
                                            </h5>

                                            <button
                                                type="button"
                                                onClick={() => addOption(questionIndex)}
                                                className="text-sm text-blue-600 font-semibold"
                                            >
                                                + Add Option
                                            </button>

                                        </div>

                                        {question.options.map((option, optionIndex) => (

                                            <div
                                                key={optionIndex}
                                                className="flex items-center gap-3 mb-3"
                                            >

                                                <input
                                                    type="radio"
                                                    name={`correct-${questionIndex}`}
                                                    checked={option.is_correct}
                                                    onChange={() => updateOption(
                                                        questionIndex,
                                                        optionIndex,
                                                        "is_correct",
                                                        true
                                                    )}
                                                    className="w-4 h-4"
                                                />

                                                <input
                                                    type="text"
                                                    required
                                                    value={option.option_text}
                                                    onChange={(e) => updateOption(
                                                        questionIndex,
                                                        optionIndex,
                                                        "option_text",
                                                        e.target.value
                                                    )}
                                                    placeholder={`Option ${optionIndex + 1}`}
                                                    className="flex-1 border border-slate-200 rounded-lg p-3 bg-white"
                                                />

                                                <button
                                                    type="button"
                                                    onClick={() => removeOption(
                                                        questionIndex,
                                                        optionIndex
                                                    )}
                                                    className="text-red-500"
                                                >
                                                    <Trash2 size={18} />
                                                </button>

                                            </div>

                                        ))}

                                        <p className="text-xs text-slate-500 mt-2">
                                            Select the radio button beside the correct answer.
                                        </p>

                                    </div>

                                </div>

                            ))}

                        </div>

                        <div className="flex flex-col md:flex-row gap-3 justify-end mt-8">

                            <button
                                type="button"
                                onClick={() => setShowForm(false)}
                                className="px-6 py-3 rounded-xl border border-slate-300 font-semibold"
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                disabled={creating}
                                className="flex items-center justify-center gap-2 px-7 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold disabled:opacity-50"
                            >
                                <Save size={18} />
                                {creating ? "Creating..." : "Create Quiz"}
                            </button>

                        </div>

                    </form>

                )}

                {/* QUIZ LIST */}

                <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">

                    <div className="p-5 border-b border-slate-200">

                        <h2 className="text-xl font-bold text-slate-800">
                            Existing Quizzes
                        </h2>

                        <p className="text-sm text-slate-500 mt-1">
                            Total Quizzes: {quizzes.length}
                        </p>

                    </div>

                    {quizzes.length === 0 ? (

                        <div className="text-center py-16">

                            <BookOpen size={45} className="mx-auto text-slate-300 mb-4" />

                            <h3 className="font-bold text-slate-700">
                                No Quizzes Found
                            </h3>

                            <p className="text-sm text-slate-500 mt-2">
                                Create your first course quiz.
                            </p>

                        </div>

                    ) : (

                        <div className="overflow-x-auto">

                            <table className="w-full text-left">

                                <thead className="bg-slate-50 text-slate-600 text-sm">

                                    <tr>
                                        <th className="p-4">Quiz</th>
                                        <th className="p-4">Questions</th>
                                        <th className="p-4">Questions Per Attempt</th>
<th className="p-4">Randomize</th>
                                        <th className="p-4">Duration</th>
                                        <th className="p-4">Placement</th>
                                        <th className="p-4">Marks</th>
                                        <th className="p-4">Status</th>
                                        <th className="p-4">Actions</th>
                                    </tr>

                                </thead>

                                <tbody>
                                    {quizzes.map(quiz => (
                                        <tr
                                            key={quiz.id}
                                            className="border-t border-slate-100"
                                        >
                                            {/* Quiz */}
                                            <td className="p-4">
                                                <p className="font-semibold text-slate-800">
                                                    {quiz.title}
                                                </p>

                                                <p className="text-xs text-slate-500">
                                                    Course ID: {quiz.course_id}
                                                </p>
                                            </td>

                                            {/* Questions */}
                                            <td className="p-4">
                                                {quiz.question_count}
                                            </td>

                                            {/* Questions Per Attempt */}
<td className="p-4">
    {quiz.questions_per_attempt === 0
        ? "All Questions"
        : quiz.questions_per_attempt}
</td>

{/* Randomize Questions */}
<td className="p-4">
    {quiz.randomize_questions ? "Enabled" : "Disabled"}
</td>

                                            {/* Duration */}
                                            <td className="p-4">
                                                {quiz.duration_minutes < 60
                                                    ? `${quiz.duration_minutes} minutes`
                                                    : quiz.duration_minutes % 60 === 0
                                                        ? `${quiz.duration_minutes / 60} hours`
                                                        : `${Math.floor(quiz.duration_minutes / 60)} hours ${quiz.duration_minutes % 60} minutes`
                                                }
                                            </td>

                                            {/* Placement */}
                                            <td className="p-4">
                                                <span className="text-sm font-medium text-slate-700">
                                                    {quiz.placement_type === "after_lesson"
                                                        ? `After: ${quiz.after_lesson_title || "Selected Lesson"}`
                                                        : "At Course End"}
                                                </span>
                                            </td>

                                            {/* Marks */}
                                            <td className="p-4">
                                                {quiz.total_marks}
                                            </td>

                                            {/* Status */}
                                            <td className="p-4">
                                                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${quiz.is_published
                                                        ? "bg-green-100 text-green-700"
                                                        : "bg-yellow-100 text-yellow-700"
                                                    }`}>
                                                    {quiz.is_published ? "Published" : "Draft"}
                                                </span>
                                            </td>

                                            {/* Actions */}
                                            <td className="p-4">
                                                <div className="flex items-center gap-2">
                                                    <button
                                                        onClick={() => handlePublish(quiz.id)}
                                                        className="px-3 py-2 rounded-lg bg-blue-50 text-blue-700 text-xs font-semibold"
                                                    >
                                                        {quiz.is_published ? "Unpublish" : "Publish"}
                                                    </button>

                                                    <button
                                                        onClick={() => handleDelete(quiz.id)}
                                                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                                                    >
                                                        <Trash2 size={17} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>

                            </table>

                        </div>

                    )}

                </div>

            </div>

        </div>

    );

};

export default QuizManagement;