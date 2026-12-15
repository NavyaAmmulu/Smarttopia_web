import React, { useEffect, useState } from "react";
import {
    Plus,
    FileText,
    Edit,
    Trash2,
    Eye,
    X,
    Save,
    CheckCircle,
    Clock,
    Users,
    Award,
    LoaderCircle
} from "lucide-react";

import API from "../services/api";

const authConfig = {
    headers: {
        Authorization: `Bearer ${localStorage.getItem("access_token")}`
    }
};

const initialForm = {
    course_id: "",
    lesson_id: "",
    title: "",
    description: "",
    total_marks: 100,
    passing_marks: 40,
    due_datetime: ""
};

const AssignmentManagement = () => {

    const role = localStorage.getItem("user_role");

    const [courses, setCourses] = useState([]);
    const [assignments, setAssignments] = useState([]);
    const [submissions, setSubmissions] = useState([]);

    const [lessons, setLessons] = useState([]);
    const [lessonsLoading, setLessonsLoading] = useState(false);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);

    const [showSubmissions, setShowSubmissions] = useState(false);
    const [selectedAssignment, setSelectedAssignment] = useState(null);

    const [formData, setFormData] = useState(initialForm);

    const [gradingId, setGradingId] = useState(null);
    const [gradeData, setGradeData] = useState({
        marks_obtained: "",
        feedback: ""
    });

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    // =====================================
    // FETCH COURSES
    // =====================================

    const fetchCourses = async () => {
        try {
            const endpoint =
                role === "university"
                    ? "/university/courses"
                    : "/admin/courses";

            const response = await API.get(endpoint, authConfig);

            setCourses(response.data.courses || []);

        } catch (err) {
            console.error("Courses error:", err);
        }
    };

    // =====================================
    // FETCH COURSE LESSONS
    // =====================================

    const fetchLessons = async (courseId) => {
        if (!courseId) {
            setLessons([]);
            return;
        }

        setLessonsLoading(true);

        try {
            const response = await API.get(
                `/courses/${courseId}/lessons`,
                authConfig
            );

            setLessons(response.data.lessons || []);

        } catch (err) {
            console.error("Lessons error:", err);
            setLessons([]);
        } finally {
            setLessonsLoading(false);
        }
    };

    // =====================================
    // FETCH ASSIGNMENTS
    // =====================================

    const fetchAssignments = async () => {
        try {
            const response = await API.get(
                "/admin/assignments",
                authConfig
            );

            setAssignments(response.data.assignments || []);

        } catch (err) {
            console.error("Assignments error:", err);
            setError(
                err.response?.data?.message ||
                "Failed to load assignments."
            );
        }
    };

    // =====================================
    // INITIAL LOAD
    // =====================================

    const loadData = async () => {
        setLoading(true);

        await Promise.all([
            fetchCourses(),
            fetchAssignments()
        ]);

        setLoading(false);
    };

    useEffect(() => {
        loadData();
    }, []);

    useEffect(() => {
        if (formData.course_id) {
            fetchLessons(formData.course_id);
        } else {
            setLessons([]);
        }
    }, [formData.course_id]);

    // =====================================
    // FORM INPUT
    // =====================================

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    // =====================================
    // CREATE / UPDATE ASSIGNMENT
    // =====================================

    const handleSave = async (e) => {
        e.preventDefault();

        setError("");
        setSuccess("");

        if (!formData.course_id && !editingId) {
            setError("Please select a course.");
            return;
        }

        if (!formData.title.trim()) {
            setError("Assignment title is required.");
            return;
        }

        if (
            Number(formData.total_marks) <= 0 ||
            Number(formData.passing_marks) < 0 ||
            Number(formData.passing_marks) > Number(formData.total_marks)
        ) {
            setError("Please enter valid assignment marks.");
            return;
        }

        const payload = {
            ...formData,
            course_id: Number(formData.course_id),
            lesson_id: formData.lesson_id
                ? Number(formData.lesson_id)
                : null,
            total_marks: Number(formData.total_marks),
            passing_marks: Number(formData.passing_marks),
            due_datetime: formData.due_datetime
                ? `${formData.due_datetime.replace("T", " ")}:00`
                : null
        };

        setSaving(true);

        try {

            if (editingId) {

                await API.put(
                    `/admin/assignments/${editingId}`,
                    payload,
                    authConfig
                );

                setSuccess("Assignment updated successfully!");

            } else {

                await API.post(
                    "/admin/assignments",
                    payload,
                    authConfig
                );

                setSuccess("Assignment created successfully!");

            }

            setShowForm(false);
            setEditingId(null);
            setFormData(initialForm);

            await fetchAssignments();

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Unable to save assignment."
            );

        } finally {
            setSaving(false);
        }
    };

    // =====================================
    // EDIT ASSIGNMENT
    // =====================================

    const handleEdit = (assignment) => {

        setEditingId(assignment.id);

        setFormData({
            course_id: assignment.course_id,
            lesson_id: assignment.lesson_id
                ? String(assignment.lesson_id)
                : "",
            title: assignment.title,
            description: assignment.description || "",
            total_marks: assignment.total_marks,
            passing_marks: assignment.passing_marks,
            due_datetime: assignment.due_datetime
                ? assignment.due_datetime.replace(" ", "T").slice(0, 16)
                : ""
        });

        setShowForm(true);
        setError("");
        setSuccess("");
    };

    // =====================================
    // PUBLISH / UNPUBLISH
    // =====================================

    const handlePublish = async (id) => {

        try {

            await API.put(
                `/admin/assignments/${id}/publish`,
                {},
                authConfig
            );

            setSuccess("Assignment status updated.");

            await fetchAssignments();

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Failed to update assignment status."
            );

        }
    };

    // =====================================
    // DELETE ASSIGNMENT
    // =====================================

    const handleDelete = async (id) => {

        const confirmed = window.confirm(
            "Are you sure you want to delete this assignment? All related submissions will also be deleted."
        );

        if (!confirmed) return;

        try {

            await API.delete(
                `/admin/assignments/${id}`,
                authConfig
            );

            setSuccess("Assignment deleted successfully.");

            await fetchAssignments();

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Failed to delete assignment."
            );

        }
    };

    // =====================================
    // VIEW SUBMISSIONS
    // =====================================

    const handleViewSubmissions = async (assignment) => {

        setSelectedAssignment(assignment);
        setShowSubmissions(true);
        setSubmissions([]);
        setError("");

        try {

            const response = await API.get(
                "/admin/assignment-submissions",
                authConfig
            );

            const allSubmissions =
                response.data.submissions || [];

            const filtered = allSubmissions.filter(
                item => item.assignment_id === assignment.id
            );

            setSubmissions(filtered);

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Failed to load submissions."
            );

        }
    };

    // =====================================
    // GRADE SUBMISSION
    // =====================================

    const handleGrade = async (submissionId) => {

        setError("");
        setSuccess("");

        if (
            gradeData.marks_obtained === "" ||
            Number(gradeData.marks_obtained) < 0 ||
            Number(gradeData.marks_obtained) >
            Number(selectedAssignment.total_marks)
        ) {
            setError("Please enter valid marks.");
            return;
        }

        try {

            await API.put(
                `/admin/assignment-submissions/${submissionId}/grade`,
                {
                    marks_obtained: Number(gradeData.marks_obtained),
                    feedback: gradeData.feedback
                },
                authConfig
            );

            setSuccess("Assignment graded successfully!");

            setGradingId(null);

            setGradeData({
                marks_obtained: "",
                feedback: ""
            });

            await handleViewSubmissions(selectedAssignment);

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Failed to grade assignment."
            );

        }
    };

    // =====================================
    // CLOSE FORM
    // =====================================

    const closeForm = () => {
        setShowForm(false);
        setEditingId(null);
        setFormData(initialForm);
        setError("");
    };

    // =====================================
    // LOADING
    // =====================================

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <LoaderCircle className="animate-spin text-blue-600" size={35} />
            </div>
        );
    }

    // =====================================
    // MAIN UI
    // =====================================

    return (

        <div className="min-h-screen bg-slate-50 p-4 md:p-8">

            <div className="max-w-7xl mx-auto">

                {/* HEADER */}

                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">

                    <div>
                        <h1 className="text-2xl md:text-3xl font-bold text-slate-800">
                            Assignment Management
                        </h1>

                        <p className="text-slate-500 mt-2">
                            Create, manage and evaluate course assignments.
                        </p>
                    </div>

                    <button
                        onClick={() => {
                            setEditingId(null);
                            setFormData(initialForm);
                            setShowForm(true);
                            setError("");
                        }}
                        className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-3 rounded-xl font-semibold"
                    >
                        <Plus size={20} />
                        Create Assignment
                    </button>

                </div>

                {/* ALERTS */}

                {error && (
                    <div className="mb-5 p-4 rounded-xl bg-red-50 text-red-700 border border-red-200">
                        {error}
                    </div>
                )}

                {success && (
                    <div className="mb-5 p-4 rounded-xl bg-green-50 text-green-700 border border-green-200">
                        {success}
                    </div>
                )}

                {/* STATISTICS */}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-8">

                    <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-slate-500">
                                    Total Assignments
                                </p>
                                <h2 className="text-3xl font-bold mt-2 text-slate-800">
                                    {assignments.length}
                                </h2>
                            </div>
                            <FileText className="text-blue-600" size={30} />
                        </div>
                    </div>

                    <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-slate-500">
                                    Published
                                </p>
                                <h2 className="text-3xl font-bold mt-2 text-green-600">
                                    {assignments.filter(a => a.is_published).length}
                                </h2>
                            </div>
                            <CheckCircle className="text-green-600" size={30} />
                        </div>
                    </div>

                    <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-slate-500">
                                    Drafts
                                </p>
                                <h2 className="text-3xl font-bold mt-2 text-yellow-600">
                                    {assignments.filter(a => !a.is_published).length}
                                </h2>
                            </div>
                            <Clock className="text-yellow-600" size={30} />
                        </div>
                    </div>

                </div>

                {/* ASSIGNMENT FORM */}

                {showForm && (

                    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 mb-8">

                        <div className="flex justify-between items-center mb-6">

                            <h2 className="text-xl font-bold text-slate-800">
                                {editingId ? "Edit Assignment" : "Create New Assignment"}
                            </h2>

                            <button onClick={closeForm}>
                                <X size={22} />
                            </button>

                        </div>

                        <form onSubmit={handleSave}>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

                                {!editingId && (
                                    <div className="md:col-span-2">
                                        <label className="block text-sm font-semibold text-slate-700 mb-2">
                                            Select Course *
                                        </label>

                                        <select
                                            name="course_id"
                                            value={formData.course_id}
                                            onChange={handleChange}
                                            required
                                            className="w-full border border-slate-300 rounded-xl p-3 outline-none focus:ring-2 focus:ring-blue-500"
                                        >
                                            <option value="">Choose Course</option>

                                            {courses.map(course => (
                                                <option key={course.id} value={course.id}>
                                                    {course.title || course.name || `Course ${course.id}`}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                )}

                                {/* SELECT LESSON */}

                                <div className="md:col-span-2">

                                    <label className="block text-sm font-semibold text-slate-700 mb-2">
                                        Select Lesson
                                    </label>

                                    <select
                                        name="lesson_id"
                                        value={formData.lesson_id}
                                        onChange={handleChange}
                                        disabled={!formData.course_id || lessonsLoading}
                                        className="w-full border border-slate-300 rounded-xl p-3 outline-none focus:ring-2 focus:ring-blue-500"
                                    >
                                        <option value="">
                                            {lessonsLoading
                                                ? "Loading lessons..."
                                                : !formData.course_id
                                                    ? "Select a course first"
                                                    : "Choose Lesson (Optional)"}
                                        </option>

                                        {lessons.map(lesson => (
                                            <option key={lesson.id} value={lesson.id}>
                                                {lesson.title}
                                            </option>
                                        ))}
                                    </select>

                                    <p className="text-xs text-slate-500 mt-2">
                                        Select the lesson after which students must complete this assignment.
                                    </p>

                                </div>

                                <div className="md:col-span-2">

                                    <label className="block text-sm font-semibold text-slate-700 mb-2">
                                        Assignment Title *
                                    </label>

                                    <input
                                        type="text"
                                        name="title"
                                        value={formData.title}
                                        onChange={handleChange}
                                        required
                                        placeholder="Enter assignment title"
                                        className="w-full border border-slate-300 rounded-xl p-3 outline-none focus:ring-2 focus:ring-blue-500"
                                    />

                                </div>

                                <div className="md:col-span-2">

                                    <label className="block text-sm font-semibold text-slate-700 mb-2">
                                        Description / Instructions
                                    </label>

                                    <textarea
                                        name="description"
                                        value={formData.description}
                                        onChange={handleChange}
                                        rows="4"
                                        placeholder="Enter assignment instructions..."
                                        className="w-full border border-slate-300 rounded-xl p-3 outline-none focus:ring-2 focus:ring-blue-500"
                                    />

                                </div>

                                <div>

                                    <label className="block text-sm font-semibold text-slate-700 mb-2">
                                        Total Marks *
                                    </label>

                                    <input
                                        type="number"
                                        name="total_marks"
                                        min="1"
                                        value={formData.total_marks}
                                        onChange={handleChange}
                                        required
                                        className="w-full border border-slate-300 rounded-xl p-3"
                                    />

                                </div>

                                <div>

                                    <label className="block text-sm font-semibold text-slate-700 mb-2">
                                        Passing Marks *
                                    </label>

                                    <input
                                        type="number"
                                        name="passing_marks"
                                        min="0"
                                        value={formData.passing_marks}
                                        onChange={handleChange}
                                        required
                                        className="w-full border border-slate-300 rounded-xl p-3"
                                    />

                                </div>

                                <div className="md:col-span-2">

                                    <label className="block text-sm font-semibold text-slate-700 mb-2">
                                        Submission Deadline
                                    </label>

                                    <input
                                        type="datetime-local"
                                        name="due_datetime"
                                        value={formData.due_datetime}
                                        onChange={handleChange}
                                        className="w-full border border-slate-300 rounded-xl p-3"
                                    />

                                </div>

                            </div>

                            <div className="flex justify-end gap-3 mt-6">

                                <button
                                    type="button"
                                    onClick={closeForm}
                                    className="px-5 py-3 rounded-xl border border-slate-300 text-slate-700"
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold disabled:opacity-50"
                                >
                                    <Save size={18} />
                                    {saving
                                        ? "Saving..."
                                        : editingId
                                            ? "Update Assignment"
                                            : "Create Assignment"
                                    }
                                </button>

                            </div>

                        </form>

                    </div>

                )}

                {/* ASSIGNMENT TABLE */}

                <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">

                    <div className="p-5 border-b border-slate-100">
                        <h2 className="text-lg font-bold text-slate-800">
                            All Assignments
                        </h2>
                    </div>

                    {assignments.length === 0 ? (

                        <div className="p-12 text-center">

                            <FileText className="mx-auto text-slate-300 mb-4" size={45} />

                            <h3 className="text-lg font-semibold text-slate-700">
                                No Assignments Yet
                            </h3>

                            <p className="text-slate-500 mt-2">
                                Create your first assignment to get started.
                            </p>

                        </div>

                    ) : (

                        <div className="overflow-x-auto">

                            <table className="w-full text-left min-w-[950px]">

                                <thead className="bg-slate-50">

                                    <tr className="text-sm text-slate-600">

                                        <th className="p-4">Assignment</th>
                                        <th className="p-4">Course ID</th>
                                        <th className="p-4">Lesson</th>
                                        <th className="p-4">Total Marks</th>
                                        <th className="p-4">Passing Marks</th>
                                        <th className="p-4">Deadline</th>
                                        <th className="p-4">Status</th>
                                        <th className="p-4">Actions</th>

                                    </tr>

                                </thead>

                                <tbody>

                                    {assignments.map(assignment => (

                                        <tr
                                            key={assignment.id}
                                            className="border-t border-slate-100"
                                        >

                                            <td className="p-4">
                                                <p className="font-semibold text-slate-800">
                                                    {assignment.title}
                                                </p>
                                                <p className="text-xs text-slate-500 mt-1">
                                                    ID: {assignment.id}
                                                </p>
                                            </td>

                                            <td className="p-4">
                                                {assignment.course_id}
                                            </td>

                                            <td className="p-4">
                                                <span className="text-sm font-medium text-slate-700">
                                                    {assignment.lesson_title || "Not assigned"}
                                                </span>
                                            </td>

                                            <td className="p-4">
                                                {assignment.total_marks}
                                            </td>

                                            <td className="p-4">
                                                {assignment.passing_marks}
                                            </td>

                                            <td className="p-4 text-sm text-slate-600">
                                                {assignment.due_datetime || "No deadline"}
                                            </td>

                                            <td className="p-4">

                                                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${assignment.is_published
                                                    ? "bg-green-100 text-green-700"
                                                    : "bg-yellow-100 text-yellow-700"
                                                    }`}>
                                                    {assignment.is_published ? "Published" : "Draft"}
                                                </span>

                                            </td>

                                            <td className="p-4">

                                                <div className="flex items-center gap-2">

                                                    <button
                                                        onClick={() => handleViewSubmissions(assignment)}
                                                        title="View Submissions"
                                                        className="p-2 rounded-lg text-purple-600 hover:bg-purple-50"
                                                    >
                                                        <Users size={18} />
                                                    </button>

                                                    <button
                                                        onClick={() => handleEdit(assignment)}
                                                        title="Edit"
                                                        className="p-2 rounded-lg text-blue-600 hover:bg-blue-50"
                                                    >
                                                        <Edit size={18} />
                                                    </button>

                                                    <button
                                                        onClick={() => handlePublish(assignment.id)}
                                                        title="Publish / Unpublish"
                                                        className="p-2 rounded-lg text-green-600 hover:bg-green-50"
                                                    >
                                                        <CheckCircle size={18} />
                                                    </button>

                                                    <button
                                                        onClick={() => handleDelete(assignment.id)}
                                                        title="Delete"
                                                        className="p-2 rounded-lg text-red-600 hover:bg-red-50"
                                                    >
                                                        <Trash2 size={18} />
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

                {/* SUBMISSIONS MODAL */}

                {showSubmissions && (

                    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">

                        <div className="bg-white rounded-2xl w-full max-w-5xl max-h-[90vh] overflow-y-auto">

                            <div className="p-5 border-b border-slate-200 flex justify-between items-center">

                                <div>
                                    <h2 className="text-xl font-bold text-slate-800">
                                        Student Submissions
                                    </h2>

                                    <p className="text-sm text-slate-500 mt-1">
                                        {selectedAssignment?.title}
                                    </p>
                                </div>

                                <button
                                    onClick={() => setShowSubmissions(false)}
                                    className="p-2 hover:bg-slate-100 rounded-lg"
                                >
                                    <X size={22} />
                                </button>

                            </div>

                            <div className="p-5">

                                {submissions.length === 0 ? (

                                    <div className="text-center py-12">
                                        <Users className="mx-auto text-slate-300 mb-3" size={40} />
                                        <p className="text-slate-500">
                                            No student submissions found.
                                        </p>
                                    </div>

                                ) : (

                                    <div className="space-y-5">

                                        {submissions.map(submission => (

                                            <div
                                                key={submission.submission_id}
                                                className="border border-slate-200 rounded-xl p-5"
                                            >

                                                <div className="flex flex-col md:flex-row md:justify-between gap-3">

                                                    <div>
                                                        <h3 className="font-bold text-slate-800">
                                                            {submission.student_name || `Student ${submission.student_id}`}
                                                        </h3>

                                                        <p className="text-sm text-slate-500">
                                                            {submission.student_email}
                                                        </p>

                                                        <p className="text-xs text-slate-400 mt-1">
                                                            Submitted: {submission.submitted_at || "N/A"}
                                                        </p>
                                                    </div>

                                                    <span className={`h-fit px-3 py-1 rounded-full text-xs font-semibold ${submission.status === "Graded"
                                                        ? "bg-green-100 text-green-700"
                                                        : "bg-blue-100 text-blue-700"
                                                        }`}>
                                                        {submission.status}
                                                    </span>

                                                </div>

                                                {submission.submission_text && (
                                                    <div className="mt-4 bg-slate-50 rounded-lg p-4">
                                                        <p className="text-xs font-semibold text-slate-500 mb-2">
                                                            SUBMISSION
                                                        </p>
                                                        <p className="text-sm text-slate-700 whitespace-pre-wrap">
                                                            {submission.submission_text}
                                                        </p>
                                                    </div>
                                                )}

                                                {submission.file_path && (
                                                    <div className="mt-3">
                                                        <a
                                                            href={submission.file_path}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="text-blue-600 text-sm underline"
                                                        >
                                                            View Submitted File
                                                        </a>
                                                    </div>
                                                )}

                                                {submission.status === "Graded" && (
                                                    <div className="mt-4 bg-green-50 rounded-lg p-4">
                                                        <p className="font-semibold text-green-800">
                                                            Marks: {submission.marks_obtained} / {selectedAssignment.total_marks}
                                                        </p>
                                                        {submission.feedback && (
                                                            <p className="text-sm text-green-700 mt-2">
                                                                Feedback: {submission.feedback}
                                                            </p>
                                                        )}
                                                    </div>
                                                )}

                                                {gradingId === submission.submission_id ? (

                                                    <div className="mt-5 border-t pt-4">

                                                        <h4 className="font-semibold text-slate-800 mb-3">
                                                            Evaluate Submission
                                                        </h4>

                                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                                                            <input
                                                                type="number"
                                                                min="0"
                                                                max={selectedAssignment.total_marks}
                                                                placeholder={`Marks (0 - ${selectedAssignment.total_marks})`}
                                                                value={gradeData.marks_obtained}
                                                                onChange={e => setGradeData({
                                                                    ...gradeData,
                                                                    marks_obtained: e.target.value
                                                                })}
                                                                className="border border-slate-300 rounded-xl p-3"
                                                            />

                                                            <input
                                                                type="text"
                                                                placeholder="Feedback for student"
                                                                value={gradeData.feedback}
                                                                onChange={e => setGradeData({
                                                                    ...gradeData,
                                                                    feedback: e.target.value
                                                                })}
                                                                className="border border-slate-300 rounded-xl p-3"
                                                            />

                                                        </div>

                                                        <div className="flex gap-3 mt-4">

                                                            <button
                                                                onClick={() => handleGrade(submission.submission_id)}
                                                                className="bg-blue-600 text-white px-5 py-2 rounded-lg"
                                                            >
                                                                Save Grade
                                                            </button>

                                                            <button
                                                                onClick={() => setGradingId(null)}
                                                                className="border px-5 py-2 rounded-lg"
                                                            >
                                                                Cancel
                                                            </button>

                                                        </div>

                                                    </div>

                                                ) : (

                                                    <button
                                                        onClick={() => {
                                                            setGradingId(submission.submission_id);
                                                            setGradeData({
                                                                marks_obtained: submission.marks_obtained ?? "",
                                                                feedback: submission.feedback || ""
                                                            });
                                                        }}
                                                        className="mt-4 flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-800"
                                                    >
                                                        <Award size={17} />
                                                        {submission.status === "Graded" ? "Update Grade" : "Grade Assignment"}
                                                    </button>

                                                )}

                                            </div>

                                        ))}

                                    </div>

                                )}

                            </div>

                        </div>

                    </div>

                )}

            </div>

        </div>

    );

};

export default AssignmentManagement;