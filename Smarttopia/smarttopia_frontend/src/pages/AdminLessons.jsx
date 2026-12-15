import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import AdminPageHeader from "../components/common/AdminPageHeader";
import AdminDataState from "../components/common/AdminDataState";
import {
    Plus,
    Edit,
    Trash2,
    X,
    BookOpen,
    Search,
    Clock,
    CheckCircle,
    Eye,
    RefreshCw,
    Video,
    Upload,
    Layers
} from "lucide-react";

import API from "../services/api";
import "./AdminLessons.css";

const initialForm = {
    title: "",
    description: "",
    content: "",
    video_url: "",
    duration: "",
    order: 1
};

function AdminLessons() {

    const navigate = useNavigate();

    const [searchParams] = useSearchParams();

    const requestedCourseId = searchParams.get("course_id");

    const role = localStorage.getItem("user_role");

    const isAdmin =
        role === "admin" ||
        role === "super_admin" ||
        role === "university";

    const dashboardPath =
        role === "university"
            ? "/university-dashboard"
            : role === "super_admin"
                ? "/super-admin-dashboard"
                : "/admin-dashboard";

    const [courses, setCourses] = useState([]);
    const [selectedCourse, setSelectedCourse] = useState("");

    const [lessons, setLessons] = useState([]);
    const [form, setForm] = useState(initialForm);

    const [editingId, setEditingId] = useState(null);
    const [showForm, setShowForm] = useState(false);

    const [selectedVideo, setSelectedVideo] = useState(null);

    const [search, setSearch] = useState("");

    const [loadingCourses, setLoadingCourses] = useState(true);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);

    const [deletingId, setDeletingId] = useState(null);
    const [publishingId, setPublishingId] = useState(null);

    const [error, setError] = useState("");

    const token = localStorage.getItem("access_token");

    const authConfig = {
        headers: {
            Authorization: `Bearer ${token}`
        }
    };

    // LOAD COURSES
    const fetchCourses = async () => {

        setLoadingCourses(true);

        try {

            const response = await API.get(
                role === "university"
                    ? "/university/courses"
                    : "/admin/courses",
                authConfig
            );

            const courseList = response.data.courses || [];

            setCourses(courseList);

            if (courseList.length > 0) {

                const selected = courseList.find(
                    (course) =>
                        String(course.id) === String(requestedCourseId)
                );

                setSelectedCourse(
                    selected
                        ? String(selected.id)
                        : String(courseList[0].id)
                );

            } else {

                setSelectedCourse("");
                setLessons([]);

            }

        } catch (error) {

            console.error(
                "Courses Error:",
                error.response?.data || error
            );

            alert(
                error.response?.data?.message ||
                error.response?.data?.msg ||
                "Unable to load courses."
            );

        } finally {

            setLoadingCourses(false);

        }

    };

    // LOAD LESSONS
    const fetchLessons = async (courseId) => {

        if (!courseId) {
            setLessons([]);
            return;
        }

        setLoading(true);
        setError("");

        try {

            const response = await API.get(
                `/courses/${courseId}/lessons`,
                authConfig
            );

            setLessons(response.data.lessons || []);

        } catch (error) {

            console.error(
                "Lessons Error:",
                error.response?.data || error
            );

            setError(
                error.response?.data?.message ||
                error.response?.data?.msg ||
                "Unable to load lessons."
            );

            setLessons([]);

        } finally {

            setLoading(false);

        }

    };

    useEffect(() => {
        fetchCourses();
    }, []);

    useEffect(() => {

        if (selectedCourse) {

            fetchLessons(selectedCourse);

            setShowForm(false);
            setEditingId(null);
            setForm(initialForm);
            setSelectedVideo(null);
            setSearch("");

        } else {

            setLessons([]);

        }

    }, [selectedCourse]);

    // HANDLE INPUT CHANGE
    const handleChange = (e) => {

        const { name, value } = e.target;

        setForm((prev) => ({
            ...prev,
            [name]: value
        }));

    };

    // OPEN ADD FORM
    const openAddForm = () => {

        setEditingId(null);

        setForm({
            ...initialForm,
            order: lessons.length + 1
        });

        setSelectedVideo(null);
        setShowForm(true);

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });

    };

    // OPEN EDIT FORM
    const openEditForm = (lesson) => {

        setEditingId(lesson.id);

        setForm({
            title: lesson.title || "",
            description: lesson.description || "",
            content: lesson.content || "",
            video_url: lesson.video_url || "",
            duration: lesson.duration || "",
            order: lesson.order || 1
        });

        setSelectedVideo(null);
        setShowForm(true);

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });

    };

    // CLOSE FORM
    const closeForm = () => {

        if (saving) return;

        setShowForm(false);
        setEditingId(null);
        setForm(initialForm);
        setSelectedVideo(null);

    };

    // ADD OR UPDATE LESSON
    const handleSubmit = async (e) => {

        e.preventDefault();

        if (!selectedCourse) {
            alert("Please select a course.");
            return;
        }

        if (!form.title.trim()) {
            alert("Please enter lesson title.");
            return;
        }

        if (Number(form.order) < 1) {
            alert("Lesson order must be at least 1.");
            return;
        }

        setSaving(true);

        try {

            const lessonData = {
                ...form,
                title: form.title.trim(),
                description: form.description.trim(),
                content: form.content.trim(),
                video_url: form.video_url.trim(),
                duration: form.duration.trim(),
                order: Number(form.order)
            };

            let lessonId = editingId;
            let response;

            if (editingId) {

                response = await API.put(
                    `/lessons/${editingId}`,
                    lessonData,
                    authConfig
                );

            } else {

                response = await API.post(
                    `/courses/${selectedCourse}/lessons`,
                    lessonData,
                    authConfig
                );

                lessonId = response.data.lesson_id;

            }

            // VIDEO UPLOAD
            if (selectedVideo) {

                if (!lessonId) {

                    throw new Error(
                        "Lesson saved, but lesson ID was not returned. Video upload could not continue."
                    );

                }

                const formData = new FormData();

                formData.append("video", selectedVideo);

                await API.post(
                    `/lessons/${lessonId}/upload-video`,
                    formData,
                    authConfig
                );

            }

            alert(
                selectedVideo
                    ? "Lesson saved and video uploaded successfully!"
                    : response.data.message ||
                    "Lesson saved successfully!"
            );

            setShowForm(false);
            setEditingId(null);
            setForm(initialForm);
            setSelectedVideo(null);

            await fetchLessons(selectedCourse);

        } catch (error) {

            console.error(
                "Save Lesson Error:",
                error.response?.data || error
            );

            alert(
                error.response?.data?.message ||
                error.response?.data?.msg ||
                error.message ||
                "Unable to save lesson or upload video."
            );

        } finally {

            setSaving(false);

        }

    };

    // PUBLISH / UNPUBLISH - ADMIN ONLY
    const togglePublish = async (lesson) => {

        if (!isAdmin) return;

        setPublishingId(lesson.id);

        try {

            const response = await API.put(
                `/lessons/${lesson.id}`,
                {
                    is_published: !lesson.is_published
                },
                authConfig
            );

            alert(
                response.data.message ||
                "Lesson status updated successfully."
            );

            await fetchLessons(selectedCourse);

        } catch (error) {

            console.error(
                "Publish Error:",
                error.response?.data || error
            );

            alert(
                error.response?.data?.message ||
                error.response?.data?.msg ||
                "Unable to update lesson status."
            );

        } finally {

            setPublishingId(null);

        }

    };

    // DELETE LESSON
    const handleDelete = async (lessonId) => {

        const confirmDelete = window.confirm(
            "Are you sure you want to delete this lesson?"
        );

        if (!confirmDelete) return;

        setDeletingId(lessonId);

        try {

            const response = await API.delete(
                `/lessons/${lessonId}`,
                authConfig
            );

            alert(
                response.data.message ||
                "Lesson deleted successfully."
            );

            await fetchLessons(selectedCourse);

        } catch (error) {

            console.error(
                "Delete Lesson Error:",
                error.response?.data || error
            );

            alert(
                error.response?.data?.message ||
                error.response?.data?.msg ||
                "Unable to delete lesson."
            );

        } finally {

            setDeletingId(null);

        }

    };

    // SEARCH LESSONS
    const normalize = (value) =>
        String(value || "")
            .normalize("NFKC")
            .toLowerCase()
            .replace(/[^a-z0-9]/g, "");

    const filteredLessons = lessons.filter((lesson) => {

        const searchText = normalize(search);

        const lessonText = normalize(
            `${lesson.title} ${lesson.description || ""} ${lesson.duration || ""}`
        );

        return lessonText.includes(searchText);

    });

    const publishedCount = lessons.filter(
        (lesson) => lesson.is_published
    ).length;

    const unpublishedCount = lessons.length - publishedCount;

    const currentCourse = courses.find(
        (course) => String(course.id) === String(selectedCourse)
    );

    return (

        <div className="admin-lessons-page">

            {/* HEADER */}

            <AdminPageHeader
                title="Lesson Management"
                description="Create, organize and manage course lessons."
                headingIcon={BookOpen}
                headingIconClassName="al-heading-icon"
                headingIconSize={25}
                headerClassName="al-header"
                headingClassName="al-header-left"
                buttonClassName="al-back-btn"
                dashboardPath={dashboardPath}
            />

            {/* COURSE SELECTION */}

            <section className="al-course-selector">

                <div className="al-selector-info">

                    <span>SELECT COURSE</span>

                    <h2>Manage Course Content</h2>

                    <p>
                        Choose a course to view and manage its lessons.
                    </p>

                </div>

                <div className="al-select-box">

                    <BookOpen size={20} />

                    <select
                        value={selectedCourse}
                        onChange={(e) =>
                            setSelectedCourse(e.target.value)
                        }
                        disabled={
                            loadingCourses ||
                            courses.length === 0
                        }
                    >

                        <option value="">
                            {loadingCourses
                                ? "Loading courses..."
                                : "Select Course"}
                        </option>

                        {courses.map((course) => (

                            <option
                                key={course.id}
                                value={course.id}
                            >
                                {course.title}
                            </option>

                        ))}

                    </select>

                </div>

            </section>

            {/* STATISTICS */}

            <section className="al-stats">

                <div className="al-stat-card">

                    <div className="al-stat-icon blue">
                        <Layers size={22} />
                    </div>

                    <div>
                        <span>Total Lessons</span>
                        <h2>{lessons.length}</h2>
                    </div>

                </div>

                <div className="al-stat-card">

                    <div className="al-stat-icon green">
                        <CheckCircle size={22} />
                    </div>

                    <div>
                        <span>Published</span>
                        <h2>{publishedCount}</h2>
                    </div>

                </div>

                <div className="al-stat-card">

                    <div className="al-stat-icon orange">
                        <Eye size={22} />
                    </div>

                    <div>
                        <span>Unpublished</span>
                        <h2>{unpublishedCount}</h2>
                    </div>

                </div>

                <div className="al-stat-card">

                    <div className="al-stat-icon purple">
                        <Search size={22} />
                    </div>

                    <div>
                        <span>Search Results</span>
                        <h2>{filteredLessons.length}</h2>
                    </div>

                </div>

            </section>

            {/* TOOLBAR */}

            <section className="al-toolbar">

                <div>

                    <h2>Course Lessons</h2>

                    <p>
                        {currentCourse
                            ? `Lessons for ${currentCourse.title}`
                            : "Select a course to manage lessons."}
                    </p>

                </div>

                <div className="al-toolbar-actions">

                    <div className="al-search">

                        <Search size={18} />

                        <input
                            type="text"
                            placeholder="Search lessons..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            disabled={!selectedCourse}
                        />

                        {search && (

                            <button
                                type="button"
                                onClick={() => setSearch("")}
                                aria-label="Clear search"
                            >
                                <X size={16} />
                            </button>

                        )}

                    </div>

                    <button
                        className="al-refresh-btn"
                        onClick={() => fetchLessons(selectedCourse)}
                        disabled={!selectedCourse || loading}
                        title="Refresh lessons"
                    >
                        <RefreshCw
                            size={18}
                            className={loading ? "al-spinning" : ""}
                        />
                    </button>

                    <button
                        className="al-add-btn"
                        onClick={openAddForm}
                        disabled={!selectedCourse}
                    >
                        <Plus size={18} />
                        Add Lesson
                    </button>

                </div>

            </section>

            {/* ADD / EDIT FORM */}

            {showForm && (

                <section className="al-form-container">

                    <div className="al-form-header">

                        <div>

                            <span>LESSON DETAILS</span>

                            <h2>
                                {editingId
                                    ? "Edit Lesson"
                                    : "Create New Lesson"}
                            </h2>

                            <p>
                                Add lesson information and video resources.
                            </p>

                        </div>

                        <button
                            type="button"
                            className="al-close-btn"
                            onClick={closeForm}
                            disabled={saving}
                            aria-label="Close form"
                        >
                            <X size={22} />
                        </button>

                    </div>

                    <form onSubmit={handleSubmit}>

                        <div className="al-form-grid">

                            <div className="al-form-group">

                                <label>Lesson Title *</label>

                                <input
                                    name="title"
                                    placeholder="Example: Introduction to Python"
                                    value={form.title}
                                    onChange={handleChange}
                                    required
                                />

                            </div>

                            <div className="al-form-group">

                                <label>Duration</label>

                                <input
                                    name="duration"
                                    placeholder="Example: 30 minutes"
                                    value={form.duration}
                                    onChange={handleChange}
                                />

                            </div>

                            <div className="al-form-group">

                                <label>Lesson Order *</label>

                                <input
                                    name="order"
                                    type="number"
                                    min="1"
                                    value={form.order}
                                    onChange={handleChange}
                                    required
                                />

                            </div>

                            <div className="al-form-group">

                                <label>Video URL</label>

                                <input
                                    name="video_url"
                                    placeholder="Enter video URL"
                                    value={form.video_url}
                                    onChange={handleChange}
                                />

                            </div>

                            <div className="al-form-group al-full-width">

                                <label>
                                    <Upload size={16} />
                                    Upload Video From Device
                                </label>

                                <div className="al-upload-box">

                                    <input
                                        type="file"
                                        accept="video/mp4,video/webm,video/ogg,video/quicktime"
                                        onChange={(e) =>
                                            setSelectedVideo(
                                                e.target.files[0] || null
                                            )
                                        }
                                    />

                                    {selectedVideo && (

                                        <div className="al-selected-video">

                                            <Video size={18} />

                                            <span>
                                                {selectedVideo.name}
                                            </span>

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setSelectedVideo(null)
                                                }
                                                aria-label="Remove selected video"
                                            >
                                                <X size={17} />
                                            </button>

                                        </div>

                                    )}

                                </div>

                                <small>
                                    Select an MP4, WebM, OGG or MOV video file.
                                </small>

                            </div>

                            <div className="al-form-group al-full-width">

                                <label>Lesson Description</label>

                                <textarea
                                    name="description"
                                    placeholder="Write a short lesson description..."
                                    value={form.description}
                                    onChange={handleChange}
                                    rows="3"
                                />

                            </div>

                            <div className="al-form-group al-full-width">

                                <label>Lesson Content</label>

                                <textarea
                                    name="content"
                                    placeholder="Enter lesson learning content..."
                                    value={form.content}
                                    onChange={handleChange}
                                    rows="6"
                                />

                            </div>

                        </div>

                        <div className="al-form-actions">

                            <button
                                type="button"
                                className="al-cancel-btn"
                                onClick={closeForm}
                                disabled={saving}
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                className="al-save-btn"
                                disabled={saving}
                            >

                                {saving ? (

                                    <>
                                        <RefreshCw
                                            size={17}
                                            className="al-spinning"
                                        />
                                        Saving...
                                    </>

                                ) : (

                                    <>
                                        <Plus size={17} />

                                        {editingId
                                            ? "Update Lesson"
                                            : "Create Lesson"}
                                    </>

                                )}

                            </button>

                        </div>

                    </form>

                </section>

            )}

            {/* LESSONS LIST */}

            {/* LESSONS LIST */}

            <section className="al-list-section">

                <div className="al-list-header">

                    <div>

                        <h2>Lesson Library</h2>

                        <p>
                            {filteredLessons.length} lesson
                            {filteredLessons.length !== 1 ? "s" : ""} found
                        </p>

                    </div>

                    {currentCourse && (

                        <span className="al-course-label">
                            {currentCourse.title}
                        </span>

                    )}

                </div>

                {loadingCourses ? (

                    <AdminDataState
                        type="loading"
                        className="al-loading"
                        icon={RefreshCw}
                        iconClassName="al-spinning"
                        message="Loading courses..."
                    />

                ) : courses.length === 0 ? (

                    <AdminDataState
                        type="empty"
                        className="al-empty"
                        icon={BookOpen}
                        title="No courses available"
                        description="Create a course before adding lessons."
                        actionLabel="Manage Courses"
                        onAction={() => navigate("/admin-courses")}
                    />

                ) : loading ? (

                    <AdminDataState
                        type="loading"
                        className="al-loading"
                        icon={RefreshCw}
                        iconClassName="al-spinning"
                        message="Loading lessons..."
                    />

                ) : error ? (

                    <AdminDataState
                        type="error"
                        className="al-error"
                        message={error}
                        actionLabel="Try Again"
                        onAction={() => fetchLessons(selectedCourse)}
                    />

                ) : filteredLessons.length === 0 ? (

                    <AdminDataState
                        type="empty"
                        className="al-empty"
                        icon={BookOpen}
                        title={
                            search
                                ? "No matching lessons found"
                                : "No lessons available"
                        }
                        description={
                            search
                                ? "Try a different search term."
                                : "Start adding lessons to this course."
                        }
                        actionLabel={
                            search
                                ? "Clear Search"
                                : "Add First Lesson"
                        }
                        onAction={
                            search
                                ? () => setSearch("")
                                : openAddForm
                        }
                        actionIcon={search ? undefined : Plus}
                    />

                ) : (

                    <div className="al-lessons-list">

                        {filteredLessons.map((lesson) => (

                            <article
                                className="al-lesson-card"
                                key={lesson.id}
                            >

                                <div className="al-lesson-number">
                                    {lesson.order}
                                </div>

                                <div className="al-lesson-details">

                                    <div className="al-lesson-title-row">

                                        <h3>{lesson.title}</h3>

                                        <span
                                            className={`al-status ${lesson.is_published
                                                ? "published"
                                                : "unpublished"
                                                }`}
                                        >
                                            {lesson.is_published
                                                ? "Published"
                                                : "Unpublished"}
                                        </span>

                                    </div>

                                    <p>
                                        {lesson.description ||
                                            "No description available."}
                                    </p>

                                    <div className="al-lesson-meta">

                                        <span>
                                            <Clock size={15} />
                                            {lesson.duration || "Duration N/A"}
                                        </span>

                                        <span>
                                            <BookOpen size={15} />
                                            Lesson {lesson.order}
                                        </span>

                                        <span>
                                            <Video size={15} />
                                            {lesson.video_url
                                                ? "Video available"
                                                : "No video URL"}
                                        </span>

                                    </div>

                                </div>

                                <div className="al-lesson-actions">

                                    {isAdmin && (

                                        <button
                                            className={`al-publish-btn ${lesson.is_published
                                                ? "unpublish"
                                                : "publish"
                                                }`}
                                            onClick={() => togglePublish(lesson)}
                                            disabled={
                                                publishingId === lesson.id
                                            }
                                        >

                                            {publishingId === lesson.id ? (

                                                <RefreshCw
                                                    size={15}
                                                    className="al-spinning"
                                                />

                                            ) : (

                                                lesson.is_published
                                                    ? "Unpublish"
                                                    : "Publish"

                                            )}

                                        </button>

                                    )}

                                    <button
                                        className="al-edit-btn"
                                        onClick={() => openEditForm(lesson)}
                                    >
                                        <Edit size={16} />
                                        Edit
                                    </button>

                                    <button
                                        className="al-delete-btn"
                                        onClick={() => handleDelete(lesson.id)}
                                        disabled={
                                            deletingId === lesson.id
                                        }
                                    >

                                        {deletingId === lesson.id ? (

                                            <RefreshCw
                                                size={16}
                                                className="al-spinning"
                                            />

                                        ) : (

                                            <Trash2 size={16} />

                                        )}

                                        Delete

                                    </button>

                                </div>

                            </article>

                        ))}

                    </div>

                )}

            </section>

            {/* FOOTER */}

            <footer className="al-footer">
                © {new Date().getFullYear()} Smarttopia EduTech.
                Lesson Management.
            </footer>

        </div>

    );

}

export default AdminLessons;