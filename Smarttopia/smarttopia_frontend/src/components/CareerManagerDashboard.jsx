
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    BriefcaseBusiness,
    Plus,
    Pencil,
    Trash2,
    X,
    LayoutDashboard,
    RefreshCw,
    Building2,
    GraduationCap
} from "lucide-react";

import API from "../services/api";
import DashboardSidebar from "./common/DashboardSidebar";
import DashboardHeader from "./common/DashboardHeader";
import "./CareerManagerDashboard.css";

const initialForm = {
    course_id: "",
    listing_type: "job",
    title: "",
    company: "",
    location: "",
    job_type: "Full-time",
    category: "",
    description: "",
    application_link: "",
    is_published: false
};

function CareerManagerDashboard() {
    const navigate = useNavigate();

    const [jobs, setJobs] = useState([]);
    const [courses, setCourses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [form, setForm] = useState(initialForm);

    const managerName =
        localStorage.getItem("user_name") || "Career Manager";

    const handleLogout = () => {
        localStorage.removeItem("access_token");
        localStorage.removeItem("user_role");
        localStorage.removeItem("admin_role");
        navigate("/login");
    };

    const fetchData = async () => {
        setLoading(true);
        setError("");

        try {
            const [jobsResponse, coursesResponse] = await Promise.all([
                API.get("/career-manager/jobs"),
                API.get("/courses")
            ]);

            setJobs(Array.isArray(jobsResponse.data)
                ? jobsResponse.data
                : jobsResponse.data.jobs || []);

            const courseData = Array.isArray(coursesResponse.data)
                ? coursesResponse.data
                : coursesResponse.data.courses || [];

            setCourses(courseData);

        } catch (err) {
            console.error("Career Manager Dashboard:", err);
            setError(
                err.response?.data?.message ||
                "Unable to load dashboard data."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const openCreateForm = () => {
        setEditingId(null);
        setForm(initialForm);
        setError("");
        setSuccess("");
        setShowForm(true);
    };

    const openEditForm = (job) => {
        setEditingId(job.id);

        setForm({
            course_id: String(job.course_id),
            listing_type: job.listing_type,
            title: job.title || "",
            company: job.company || "",
            location: job.location || "",
            job_type: job.job_type || "Full-time",
            category: job.category || "",
            description: job.description || "",
            application_link: job.application_link || "",
            is_published: Boolean(job.is_published)
        });

        setError("");
        setSuccess("");
        setShowForm(true);
    };

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;

        setForm((previous) => ({
            ...previous,
            [name]: type === "checkbox" ? checked : value
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        setSaving(true);
        setError("");
        setSuccess("");

        try {
            const payload = {
                ...form,
                course_id: Number(form.course_id)
            };

            if (editingId) {
                await API.put(
                    `/career-manager/jobs/${editingId}`,
                    payload
                );
                setSuccess("Opportunity updated successfully.");
            } else {
                await API.post("/career-manager/jobs", payload);
                setSuccess("Opportunity created successfully.");
            }

            setShowForm(false);
            setForm(initialForm);
            setEditingId(null);

            await fetchData();

        } catch (err) {
            console.error("Save listing error:", err);

            setError(
                err.response?.data?.message ||
                "Unable to save opportunity."
            );
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (jobId) => {
        const confirmed = window.confirm(
            "Are you sure you want to delete this opportunity?"
        );

        if (!confirmed) return;

        try {
            await API.delete(`/career-manager/jobs/${jobId}`);
            setSuccess("Opportunity deleted successfully.");
            await fetchData();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to delete opportunity."
            );
        }
    };

    const totalJobs = jobs.filter(
        (job) => job.listing_type === "job"
    ).length;

    const totalInternships = jobs.filter(
        (job) => job.listing_type === "internship"
    ).length;

    const publishedCount = jobs.filter(
        (job) => job.is_published
    ).length;

    const menuItems = [
        {
            id: "overview",
            label: "Dashboard",
            icon: LayoutDashboard,
            active: true,
            onClick: () => window.scrollTo({ top: 0, behavior: "smooth" })
        },
        {
            id: "opportunities",
            label: "Jobs & Internships",
            icon: BriefcaseBusiness,
            onClick: () =>
                document.getElementById("career-listings")?.scrollIntoView({
                    behavior: "smooth"
                })
        }
    ];

    return (
        <div className="career-dashboard-layout">

            <DashboardSidebar
                title="CAREER MANAGEMENT"
                menuItems={menuItems}
                accountItems={[]}
                userName={managerName}
                userRole="Career Manager"
                userIcon={BriefcaseBusiness}
                sidebarOpen={sidebarOpen}
                setSidebarOpen={setSidebarOpen}
                onLogout={handleLogout}
            />

            <main className="career-main-content">

                <DashboardHeader
                    breadcrumb="Career Management / Overview"
                    title="Career Dashboard"
                    profileName={managerName}
                    profileRole="Career Manager"
                    profileIcon={BriefcaseBusiness}
                    onMenuClick={() => setSidebarOpen(true)}
                />

                <div className="career-dashboard-body">

                    <section className="career-welcome-banner">
                        <div>
                            <span>SMARTTOPIA CAREER MANAGEMENT</span>
                            <h1>Welcome to your Career Dashboard!</h1>
                            <p>
                                Manage job opportunities and internship
                                programs for eligible Smarttopia students.
                            </p>
                        </div>

                        <BriefcaseBusiness size={75} />
                    </section>

                    {error && (
                        <div className="career-alert error">
                            {error}
                        </div>
                    )}

                    {success && (
                        <div className="career-alert success">
                            {success}
                        </div>
                    )}

                    <section className="career-stats-grid">

                        <div className="career-stat-card">
                            <BriefcaseBusiness size={25} />
                            <span>Total Jobs</span>
                            <strong>{totalJobs}</strong>
                        </div>

                        <div className="career-stat-card">
                            <GraduationCap size={25} />
                            <span>Internships</span>
                            <strong>{totalInternships}</strong>
                        </div>

                        <div className="career-stat-card">
                            <Building2 size={25} />
                            <span>Published Listings</span>
                            <strong>{publishedCount}</strong>
                        </div>

                        <div className="career-stat-card">
                            <LayoutDashboard size={25} />
                            <span>Draft Listings</span>
                            <strong>{jobs.length - publishedCount}</strong>
                        </div>

                    </section>

                    <section
                        className="career-listings-section"
                        id="career-listings"
                    >
                        <div className="career-section-heading">
                            <div>
                                <h2>Manage Opportunities</h2>
                                <p>
                                    Create and manage your jobs and internships.
                                </p>
                            </div>

                            <div className="career-actions">
                                <button
                                    className="career-refresh-button"
                                    onClick={fetchData}
                                    type="button"
                                >
                                    <RefreshCw size={17} />
                                    Refresh
                                </button>

                                <button
                                    className="career-add-button"
                                    onClick={openCreateForm}
                                    type="button"
                                >
                                    <Plus size={18} />
                                    Add Opportunity
                                </button>
                            </div>
                        </div>

                        {loading ? (
                            <div className="career-empty-state">
                                Loading opportunities...
                            </div>
                        ) : jobs.length === 0 ? (
                            <div className="career-empty-state">
                                <BriefcaseBusiness size={42} />
                                <h3>No opportunities yet</h3>
                                <p>
                                    Create your first job or internship listing.
                                </p>
                                <button
                                    className="career-add-button"
                                    onClick={openCreateForm}
                                    type="button"
                                >
                                    <Plus size={18} />
                                    Create Listing
                                </button>
                            </div>
                        ) : (
                            <div className="career-table-wrapper">
                                <table className="career-table">
                                    <thead>
                                        <tr>
                                            <th>Opportunity</th>
                                            <th>Course</th>
                                            <th>Type</th>
                                            <th>Status</th>
                                            <th>Actions</th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {jobs.map((job) => (
                                            <tr key={job.id}>
                                                <td>
                                                    <strong>{job.title}</strong>
                                                    <span>{job.company}</span>
                                                </td>

                                                <td>{job.course_name || courses.find(
                                                    (course) =>
                                                        Number(course.id) ===
                                                        Number(job.course_id)
                                                )?.title || "Course"}</td>

                                                <td>
                                                    <span className="career-type-badge">
                                                        {job.listing_type}
                                                    </span>
                                                </td>

                                                <td>
                                                    <span className={
                                                        job.is_published
                                                            ? "career-status published"
                                                            : "career-status draft"
                                                    }>
                                                        {job.is_published
                                                            ? "Published"
                                                            : "Draft"}
                                                    </span>
                                                </td>

                                                <td>
                                                    <div className="career-row-actions">
                                                        <button
                                                            type="button"
                                                            title="Edit"
                                                            onClick={() =>
                                                                openEditForm(job)
                                                            }
                                                        >
                                                            <Pencil size={17} />
                                                        </button>

                                                        <button
                                                            type="button"
                                                            title="Delete"
                                                            onClick={() =>
                                                                handleDelete(job.id)
                                                            }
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
                    </section>

                </div>
            </main>

            {showForm && (
                <div className="career-modal-overlay">
                    <div className="career-modal">

                        <div className="career-modal-header">
                            <div>
                                <h2>
                                    {editingId
                                        ? "Edit Opportunity"
                                        : "Create Opportunity"}
                                </h2>
                                <p>
                                    Enter the opportunity details below.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => setShowForm(false)}
                            >
                                <X size={22} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit}>
                            <div className="career-form-grid">

                                <label>
                                    Opportunity Type *
                                    <select
                                        name="listing_type"
                                        value={form.listing_type}
                                        onChange={handleChange}
                                        required
                                    >
                                        <option value="job">Job</option>
                                        <option value="internship">
                                            Internship
                                        </option>
                                    </select>
                                </label>

                                <label>
                                    Associated Course *
                                    <select
                                        name="course_id"
                                        value={form.course_id}
                                        onChange={handleChange}
                                        required
                                    >
                                        <option value="">Select Course</option>
                                        {courses.map((course) => (
                                            <option
                                                key={course.id}
                                                value={course.id}
                                            >
                                                {course.title}
                                            </option>
                                        ))}
                                    </select>
                                </label>

                                <label>
                                    Job / Internship Title *
                                    <input
                                        name="title"
                                        value={form.title}
                                        onChange={handleChange}
                                        required
                                        placeholder="e.g. Python Developer"
                                    />
                                </label>

                                <label>
                                    Company *
                                    <input
                                        name="company"
                                        value={form.company}
                                        onChange={handleChange}
                                        required
                                        placeholder="Company name"
                                    />
                                </label>

                                <label>
                                    Location
                                    <input
                                        name="location"
                                        value={form.location}
                                        onChange={handleChange}
                                        placeholder="e.g. Hyderabad"
                                    />
                                </label>

                                <label>
                                    Job Type
                                    <select
                                        name="job_type"
                                        value={form.job_type}
                                        onChange={handleChange}
                                    >
                                        <option value="Full-time">Full-time</option>
                                        <option value="Part-time">Part-time</option>
                                        <option value="Remote">Remote</option>
                                        <option value="Hybrid">Hybrid</option>
                                        <option value="On-site">On-site</option>
                                        <option value="Internship">Internship</option>
                                    </select>
                                </label>

                                <label className="career-full-width">
                                    Category
                                    <input
                                        name="category"
                                        value={form.category}
                                        onChange={handleChange}
                                        placeholder="e.g. Software Development"
                                    />
                                </label>

                                <label className="career-full-width">
                                    Description *
                                    <textarea
                                        name="description"
                                        value={form.description}
                                        onChange={handleChange}
                                        required
                                        rows="5"
                                        placeholder="Describe the opportunity..."
                                    />
                                </label>

                                <label className="career-full-width">
                                    Application Link
                                    <input
                                        type="url"
                                        name="application_link"
                                        value={form.application_link}
                                        onChange={handleChange}
                                        placeholder="https://..."
                                    />
                                </label>

                                <label className="career-publish-option">
                                    <input
                                        type="checkbox"
                                        name="is_published"
                                        checked={form.is_published}
                                        onChange={handleChange}
                                    />
                                    Publish this opportunity
                                </label>

                            </div>

                            <div className="career-modal-actions">
                                <button
                                    type="button"
                                    className="career-cancel-button"
                                    onClick={() => setShowForm(false)}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="career-add-button"
                                    disabled={saving}
                                >
                                    {saving
                                        ? "Saving..."
                                        : editingId
                                            ? "Update Listing"
                                            : "Create Listing"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

        </div>
    );
}

export default CareerManagerDashboard;
