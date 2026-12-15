import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import CourseForm from "../components/CourseForm";
import AdminPageHeader from "../components/common/AdminPageHeader";
import AdminDataState from "../components/common/AdminDataState";

import {
    Plus,
    Search,
    Edit,
    Trash2,
    X,
    BookOpen,
    CheckCircle,
    Clock,
    Image as ImageIcon,
    GraduationCap,
    RefreshCw,
    Layers,
    XCircle
} from "lucide-react";

import API from "../services/api";
import "./AdminCourses.css";

const initialForm = {
    title: "",
    description: "",
    instructor: "",
    instructor_id: "",
    category: "",
    level: "",
    duration: "",
    price: 0,
    image_url: ""
};

function AdminCourses() {

    const navigate = useNavigate();

    const role = localStorage.getItem("user_role");

    const isAdmin = role === "admin" || role === "super_admin";

    const [courses, setCourses] = useState([]);
    const [instructors, setInstructors] = useState([]);
    const [instructorSearch, setInstructorSearch] = useState("");
    const [form, setForm] = useState(initialForm);
    const [editingId, setEditingId] = useState(null);

    const [showForm, setShowForm] = useState(false);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");

    const [loading, setLoading] = useState(true);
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

    // FETCH COURSES
    const fetchCourses = async () => {

        setLoading(true);
        setError("");

        try {

            const response = await API.get(
                "/admin/courses",
                authConfig
            );

            setCourses(response.data.courses || []);

        } catch (error) {

            console.error(
                "Courses Error:",
                error.response?.data || error
            );

            setError(
                error.response?.data?.message ||
                error.response?.data?.msg ||
                "Unable to load courses. Please try again."
            );

        } finally {

            setLoading(false);

        }

    };

    useEffect(() => {
        fetchCourses();
        API.get("/instructors")
            .then((res) => {
                const list = res.data?.instructors || [];
                setInstructors(Array.isArray(list) ? list : []);
            })
            .catch(() => setInstructors([]));
    }, []);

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
        setForm(initialForm);

        setShowForm(true);
        setError("");

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });

    };

    // OPEN EDIT FORM
    const openEditForm = (course) => {

        setEditingId(course.id);

        setForm({
            title: course.title || "",
            description: course.description || "",
            instructor: course.instructor || "",
            category: course.category || "",
            level: course.level || "",
            duration: course.duration || "",
            price: course.price ?? 0,
            image_url: course.image_url || ""
        });

        setShowForm(true);
        setError("");

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });

    };

    // CLOSE FORM
    const closeForm = () => {

        if (saving) return;

        setShowForm(false);
        setForm(initialForm);
        setEditingId(null);

    };

    // CREATE OR UPDATE COURSE
    const handleSubmit = async (e) => {

        e.preventDefault();

        if (!form.title.trim()) {
            alert("Please enter course title.");
            return;
        }

        if (!form.description.trim()) {
            alert("Please enter course description.");
            return;
        }

        if (Number(form.price) < 0) {
            alert("Course price cannot be negative.");
            return;
        }

        setSaving(true);

        try {

            const courseData = {
                ...form,
                title: form.title.trim(),
                description: form.description.trim(),
                instructor: form.instructor.trim(),
                instructor_id: form.instructor_id ? Number(form.instructor_id) : null,
                category: form.category.trim(),
                level: form.level.trim(),
                duration: form.duration.trim(),
                image_url: form.image_url.trim(),
                price: Number(form.price)
            };

            if (editingId) {

                const response = await API.put(
                    `/courses/${editingId}`,
                    courseData,
                    authConfig
                );

                alert(
                    response.data.message ||
                    "Course updated successfully!"
                );

            } else {

                const response = await API.post(
                    "/courses",
                    courseData,
                    authConfig
                );

                alert(
                    response.data.message ||
                    "Course created successfully!"
                );

            }

            setShowForm(false);
            setForm(initialForm);
            setEditingId(null);

            await fetchCourses();

        } catch (error) {

            console.error(
                "Save Course Error:",
                error.response?.data || error
            );

            alert(
                error.response?.data?.message ||
                error.response?.data?.msg ||
                "Unable to save course."
            );

        } finally {

            setSaving(false);

        }

    };

    // DELETE COURSE
    const handleDelete = async (courseId) => {

        const confirmDelete = window.confirm(
            "Are you sure you want to delete this course?"
        );

        if (!confirmDelete) return;

        setDeletingId(courseId);

        try {

            const response = await API.delete(
                `/courses/${courseId}`,
                authConfig
            );

            alert(
                response.data.message ||
                "Course deleted successfully!"
            );

            await fetchCourses();

        } catch (error) {

            console.error(
                "Delete Course Error:",
                error.response?.data || error
            );

            alert(
                error.response?.data?.message ||
                error.response?.data?.msg ||
                "Unable to delete course."
            );

        } finally {

            setDeletingId(null);

        }

    };

    // APPROVE OR REJECT COURSE
    const handleApproval = async (course, status) => {

        if (!isAdmin) return;

        const actionText = status === "approved"
            ? "approve"
            : "reject";

        const confirmAction = window.confirm(
            `Are you sure you want to ${actionText} "${course.title}"?`
        );

        if (!confirmAction) return;

        setPublishingId(course.id);

        try {

            const response = await API.put(
                `/courses/${course.id}/publish`,
                {
                    status: status
                },
                authConfig
            );

            alert(
                response.data.message ||
                `Course ${actionText}d successfully!`
            );

            await fetchCourses();

        } catch (error) {

            console.error(
                "Course Approval Error:",
                error.response?.data || error
            );

            alert(
                error.response?.data?.message ||
                error.response?.data?.msg ||
                `Unable to ${actionText} course.`
            );

        } finally {

            setPublishingId(null);

        }

    };

    // NORMALIZE SEARCH
    const normalize = (value) =>
        String(value || "")
            .normalize("NFKC")
            .toLowerCase()
            .replace(/[^a-z0-9]/g, "");

    // GET COURSE APPROVAL STATUS
    const getCourseStatus = (course) => {

        if (course.approval_status) {
            return course.approval_status.toLowerCase();
        }

        return course.is_published
            ? "approved"
            : "pending";

    };

    // FILTER COURSES
    const filteredCourses = courses.filter((course) => {

        const searchText = normalize(search);

        const courseText = normalize(
            `${course.title} ${course.category || ""} ${course.instructor || ""} ${course.level || ""}`
        );

        const matchesSearch = courseText.includes(searchText);

        const courseStatus = getCourseStatus(course);

        const matchesStatus =
            statusFilter === "all" ||
            courseStatus === statusFilter;

        return matchesSearch && matchesStatus;

    });

    // COURSE STATISTICS
    const pendingCount = courses.filter(
        (course) => getCourseStatus(course) === "pending"
    ).length;

    const approvedCount = courses.filter(
        (course) => getCourseStatus(course) === "approved"
    ).length;

    const rejectedCount = courses.filter(
        (course) => getCourseStatus(course) === "rejected"
    ).length;

    const publishedCount = courses.filter(
        (course) => course.is_published
    ).length;

    // STATUS FILTER OPTIONS
    const filterOptions = [
        {
            label: "All Courses",
            value: "all",
            count: courses.length
        },
        {
            label: "Pending",
            value: "pending",
            count: pendingCount
        },
        {
            label: "Approved",
            value: "approved",
            count: approvedCount
        },
        {
            label: "Rejected",
            value: "rejected",
            count: rejectedCount
        }
    ];

    return (

        <div className="admin-courses-page">

            {/* HEADER */}

            <AdminPageHeader
                title="Course Management"
                description="Create, organize and manage Smarttopia courses."
                headingIcon={BookOpen}
                headingIconClassName="ac-heading-icon"
                headingIconSize={25}
                headerClassName="ac-header"
                headingClassName="ac-header-left"
                buttonClassName="ac-back-btn"
            />

            {/* STATISTICS */}

            <section className="ac-stats">

                <div className="ac-stat-card">
                    <div className="ac-stat-icon blue">
                        <BookOpen size={22} />
                    </div>

                    <div>
                        <span>Total Courses</span>
                        <h2>{courses.length}</h2>
                    </div>
                </div>

                <div className="ac-stat-card">
                    <div className="ac-stat-icon green">
                        <CheckCircle size={22} />
                    </div>

                    <div>
                        <span>Approved Courses</span>
                        <h2>{approvedCount}</h2>
                    </div>
                </div>

                <div className="ac-stat-card">
                    <div className="ac-stat-icon orange">
                        <Clock size={22} />
                    </div>

                    <div>
                        <span>Pending Approval</span>
                        <h2>{pendingCount}</h2>
                    </div>
                </div>

                <div className="ac-stat-card">
                    <div className="ac-stat-icon purple">
                        <XCircle size={22} />
                    </div>

                    <div>
                        <span>Rejected Courses</span>
                        <h2>{rejectedCount}</h2>
                    </div>
                </div>

            </section>

            {/* TOOLBAR */}

            <section className="ac-toolbar">

                <div>
                    <h2>All Courses</h2>
                    <p>Manage your learning content and course approvals.</p>
                </div>

                <div className="ac-toolbar-actions">

                    <div className="ac-search">

                        <Search size={19} />

                        <input
                            type="text"
                            placeholder="Search title, category, instructor..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />

                        {search && (
                            <button
                                type="button"
                                onClick={() => setSearch("")}
                                aria-label="Clear search"
                            >
                                <X size={17} />
                            </button>
                        )}

                    </div>

                    <button
                        className="ac-refresh-btn"
                        onClick={fetchCourses}
                        disabled={loading}
                        title="Refresh courses"
                    >
                        <RefreshCw
                            size={18}
                            className={loading ? "ac-spinning" : ""}
                        />
                    </button>

                    <button
                        className="ac-add-btn"
                        onClick={openAddForm}
                    >
                        <Plus size={19} />
                        Add Course
                    </button>

                </div>

            </section>

            {/* COURSE STATUS FILTERS */}

            <section className="ac-filter-section">

                <div className="ac-filter-buttons">

                    {filterOptions.map((option) => (

                        <button
                            key={option.value}
                            type="button"
                            className={`ac-filter-btn ${
                                statusFilter === option.value ? "active" : ""
                            }`}
                            onClick={() => setStatusFilter(option.value)}
                        >

                            {option.label}

                            <span className="ac-filter-count">
                                {option.count}
                            </span>

                        </button>

                    ))}

                </div>

            </section>

            {/* ADD / EDIT FORM */}

            {showForm && (
                <CourseForm
                    form={form}
                    editingId={editingId}
                    saving={saving}
                    instructors={instructors}
                    onInstructorCreated={(newInst) => {
                        setInstructors((prev) => [...prev, newInst]);
                        setForm((prev) => ({
                            ...prev,
                            instructor_id: newInst.id,
                            instructor: newInst.full_name
                        }));
                    }}
                    onChange={handleChange}
                    onSubmit={handleSubmit}
                    onCancel={closeForm}
                />
            )}

            {/* COURSE LIST */}

            <section className="ac-course-section">

                <div className="ac-course-section-heading">

                    <div>
                        <h2>Course Library</h2>

                        <p>
                            {filteredCourses.length} course
                            {filteredCourses.length !== 1 ? "s" : ""} found
                        </p>
                    </div>

                </div>

                {loading ? (

                    <AdminDataState
                        type="loading"
                        className="ac-loading"
                        icon={RefreshCw}
                        iconClassName="ac-spinning"
                        message="Loading courses..."
                    />

                ) : error ? (

                    <AdminDataState
                        type="error"
                        className="ac-error"
                        message={error}
                        actionLabel="Try Again"
                        onAction={fetchCourses}
                    />

                ) : filteredCourses.length === 0 ? (

                    <AdminDataState
                        type="empty"
                        className="ac-empty"
                        icon={BookOpen}
                        title={
                            search
                                ? "No matching courses found"
                                : "No courses available"
                        }
                        description={
                            search
                                ? "Try another search term or status filter."
                                : "Start building your course library by adding a course."
                        }
                        actionLabel={
                            search || statusFilter !== "all"
                                ? "Clear Filters"
                                : "Add First Course"
                        }
                        onAction={
                            search || statusFilter !== "all"
                                ? () => {
                                    setSearch("");
                                    setStatusFilter("all");
                                }
                                : openAddForm
                        }
                        actionIcon={
                            search || statusFilter !== "all"
                                ? undefined
                                : Plus
                        }
                    />

                ) : (

                    <div className="ac-course-grid">

                        {filteredCourses.map((course) => {

                            const courseStatus = getCourseStatus(course);

                            return (

                                <article
                                    className="ac-course-card"
                                    key={course.id}
                                >

                                    {/* COURSE IMAGE */}

                                    <div className="ac-course-image">

                                        {course.image_url ? (

                                            <img
                                                src={course.image_url}
                                                alt={course.title}
                                                onError={(e) => {
                                                    e.currentTarget.style.display = "none";

                                                    if (e.currentTarget.nextSibling) {
                                                        e.currentTarget.nextSibling.style.display = "flex";
                                                    }
                                                }}
                                            />

                                        ) : null}

                                        <div
                                            className="ac-image-placeholder"
                                            style={{
                                                display: course.image_url
                                                    ? "none"
                                                    : "flex"
                                            }}
                                        >
                                            <ImageIcon size={35} />
                                            <span>No Course Image</span>
                                        </div>

                                        {/* APPROVAL STATUS BADGE */}

                                        <span
                                            className={`ac-status-badge ${courseStatus}`}
                                        >
                                            {courseStatus === "approved" && (
                                                <>
                                                    <CheckCircle size={13} />
                                                    Approved
                                                </>
                                            )}

                                            {courseStatus === "pending" && (
                                                <>
                                                    <Clock size={13} />
                                                    Pending Approval
                                                </>
                                            )}

                                            {courseStatus === "rejected" && (
                                                <>
                                                    <XCircle size={13} />
                                                    Rejected
                                                </>
                                            )}

                                        </span>

                                    </div>

                                    {/* COURSE DETAILS */}

                                    <div className="ac-course-content">

                                        <div className="ac-course-category">
                                            {course.category || "General"}
                                        </div>

                                        <h3>{course.title}</h3>

                                        <p className="ac-course-description">
                                            {course.description ||
                                                "No description available."}
                                        </p>

                                        <div className="ac-course-meta">

                                            <div>
                                                <GraduationCap size={16} />
                                                <span>
                                                    {course.instructor || "Instructor N/A"}
                                                </span>
                                            </div>

                                            <div>
                                                <Layers size={16} />
                                                <span>
                                                    {course.level || "Level N/A"}
                                                </span>
                                            </div>

                                            <div>
                                                <Clock size={16} />
                                                <span>
                                                    {course.duration || "Duration N/A"}
                                                </span>
                                            </div>

                                        </div>

                                        <div className="ac-course-price">

                                            <span>Course Price</span>

                                            <strong>
                                                ₹{Number(course.price || 0).toLocaleString("en-IN")}
                                            </strong>

                                        </div>

                                        {/* EDIT / APPROVAL / DELETE ACTIONS */}

                                        <div className="ac-course-actions">

                                            <button
                                                className="ac-edit-btn"
                                                onClick={() => openEditForm(course)}
                                            >
                                                <Edit size={16} />
                                                Edit
                                            </button>

                                            {isAdmin && courseStatus === "pending" && (

                                                <>
                                                    <button
                                                        className="ac-approve-btn"
                                                        onClick={() =>
                                                            handleApproval(course, "approved")
                                                        }
                                                        disabled={publishingId === course.id}
                                                        title="Approve course"
                                                    >

                                                        {publishingId === course.id ? (
                                                            <RefreshCw
                                                                size={15}
                                                                className="ac-spinning"
                                                            />
                                                        ) : (
                                                            <CheckCircle size={15} />
                                                        )}

                                                        Approve

                                                    </button>

                                                    <button
                                                        className="ac-reject-btn"
                                                        onClick={() =>
                                                            handleApproval(course, "rejected")
                                                        }
                                                        disabled={publishingId === course.id}
                                                        title="Reject course"
                                                    >

                                                        <XCircle size={15} />
                                                        Reject

                                                    </button>
                                                </>

                                            )}

                                            <button
                                                className="ac-delete-btn"
                                                onClick={() => handleDelete(course.id)}
                                                disabled={deletingId === course.id}
                                            >

                                                {deletingId === course.id ? (
                                                    <RefreshCw
                                                        size={16}
                                                        className="ac-spinning"
                                                    />
                                                ) : (
                                                    <Trash2 size={16} />
                                                )}

                                                Delete

                                            </button>

                                        </div>

                                        <button
                                            className="ac-lessons-btn"
                                            onClick={() =>
                                                navigate(
                                                    `/admin-lessons?course_id=${course.id}`
                                                )
                                            }
                                        >
                                            <BookOpen size={17} />
                                            Manage Course Lessons
                                        </button>

                                    </div>

                                </article>

                            );

                        })}

                    </div>

                )}

            </section>

            {/* FOOTER */}

            <footer className="ac-footer">

                <p>
                    © {new Date().getFullYear()} Smarttopia EduTech.
                    Course Management.
                </p>

            </footer>

        </div>

    );

}

export default AdminCourses;