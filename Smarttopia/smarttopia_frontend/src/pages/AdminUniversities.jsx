import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
    ArrowLeft,
    GraduationCap,
    Building2,
    BookOpen,
    Search,
    X,
    RefreshCw,
    ChevronDown,
    ChevronUp,
    Mail,
    CheckCircle,
    XCircle,
    Clock,
    Image as ImageIcon
} from "lucide-react";

import API from "../services/api";
import CountryFlagSelect from "../components/common/CountryFlagSelect";
import "./AdminUniversities.css";

function AdminUniversities() {

    const navigate = useNavigate();

    const role = localStorage.getItem("user_role");
    const isSuperAdmin = role === "super_admin";

    const dashboardPath =
        isSuperAdmin
            ? "/super-admin-dashboard"
            : "/admin-dashboard";

    const token = localStorage.getItem("access_token");

    const authConfig = {
        headers: {
            Authorization: `Bearer ${token}`
        }
    };

    // STATES

    const [universities, setUniversities] = useState([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [search, setSearch] = useState("");
    const [expandedId, setExpandedId] = useState(null);

    const [totalUniversities, setTotalUniversities] = useState(0);

    // CREATE UNIVERSITY STATES

    const [showCreateForm, setShowCreateForm] = useState(false);
    const [creating, setCreating] = useState(false);
    const [logoFile, setLogoFile] = useState(null);
    const [logoPreview, setLogoPreview] = useState("");

    const [formData, setFormData] = useState({
        name: "",
        email: "",
        password: "",
        logo_url: "",
        education_type: "courses_only",
        country: ""
    });

    const backendURL = (
        API.defaults.baseURL || "http://127.0.0.1:5000/api"
    ).replace(/\/api\/?$/, "");

    // IMAGE URL

    const getImageURL = (url) => {

        if (!url) return "";

        if (url.startsWith("http")) {
            return url;
        }

        return `${backendURL}${url}`;
    };

    // FETCH UNIVERSITIES

    const fetchUniversities = async () => {

        setLoading(true);
        setError("");

        try {

            const response = await API.get(
                "/admin/universities",
                authConfig
            );

            const universityData =
                response.data.universities || [];

            setUniversities(universityData);

            setTotalUniversities(
                response.data.total_universities ||
                universityData.length
            );

        } catch (error) {

            console.error(
                "Universities Error:",
                error.response?.data || error
            );

            setError(
                error.response?.data?.message ||
                "Unable to load universities."
            );

        } finally {

            setLoading(false);

        }
    };


    // CREATE UNIVERSITY

    const handleCreateUniversity = async (e) => {

        e.preventDefault();

        if (!isSuperAdmin) return;

        setCreating(true);
        setError("");

        try {

            const universityData = new FormData();

            universityData.append("name", formData.name);
            universityData.append("email", formData.email);
            universityData.append("password", formData.password);
            universityData.append("logo_url", formData.logo_url);
            universityData.append("education_type", formData.education_type || "courses_only");
            if (formData.country) {
                universityData.append("country", formData.country);
                universityData.append("country_code", formData.country);
            }
            if (formData.country_name) {
                universityData.append("country_name", formData.country_name);
            }

            if (logoFile) {
                universityData.append("logo", logoFile);
            }

            await API.post(
                "/admin/universities",
                universityData,
                {
                    ...authConfig,
                    headers: {
                        ...authConfig.headers,
                        "Content-Type": undefined
                    }
                }
            );

            alert("University created successfully!");

            setFormData({
                name: "",
                email: "",
                password: "",
                logo_url: "",
        education_type: "courses_only",
        country: ""
            });

            setLogoFile(null);

            if (logoPreview) {
                URL.revokeObjectURL(logoPreview);
            }

            setLogoPreview("");

            setShowCreateForm(false);

            await fetchUniversities();

        } catch (error) {

            setError(
                error.response?.data?.message ||
                "Unable to create university."
            );

        } finally {

            setCreating(false);

        }
    };

    // LOAD UNIVERSITIES

    useEffect(() => {
        fetchUniversities();
    }, []);

    // SEARCH UNIVERSITIES

    const filteredUniversities = universities.filter(
        (university) => {

            const name = university.name || "";
            const email = university.email || "";

            const searchText = search.trim().toLowerCase();

            return (
                name.toLowerCase().includes(searchText) ||
                email.toLowerCase().includes(searchText)
            );
        }
    );

    // STATISTICS

    const activeUniversities = universities.filter(
        (university) => university.is_active
    ).length;

    const inactiveUniversities =
        universities.length - activeUniversities;

    const totalCourses = universities.reduce(
        (total, university) =>
            total + (university.total_courses || 0),
        0
    );

    // EXPAND UNIVERSITY

    const toggleUniversity = (universityId) => {

        setExpandedId(
            expandedId === universityId
                ? null
                : universityId
        );

    };

    // COURSE STATUS

    const getCourseStatus = (status) => {

        if (status === "approved") {
            return {
                label: "Approved",
                className: "au-approved",
                icon: <CheckCircle size={15} />
            };
        }

        if (status === "rejected") {
            return {
                label: "Rejected",
                className: "au-rejected",
                icon: <XCircle size={15} />
            };
        }

        return {
            label: "Pending",
            className: "au-pending",
            icon: <Clock size={15} />
        };
    };

    return (

        <div className="admin-universities-page">

            {/* HEADER */}

            <header className="au-header">

                <div className="au-header-left">

                    <div className="au-heading-icon">
                        <GraduationCap size={27} />
                    </div>

                    <div>
                        <h1>University Management</h1>

                        <p>
                            View registered universities and their uploaded courses.
                        </p>
                    </div>

                </div>

                <button
                    className="au-back-btn"
                    onClick={() => navigate(dashboardPath)}
                >
                    <ArrowLeft size={18} />
                    Dashboard
                </button>

            </header>

            {/* ADD UNIVERSITY BUTTON */}

            {isSuperAdmin && (

                <div className="flex justify-end mt-6 mb-4">

                    <button
                        type="button"
                        onClick={() => setShowCreateForm(!showCreateForm)}

                    >
                        {showCreateForm
                            ? "Close Form"
                            : "+ Add University"}
                    </button>

                </div>

            )}

            {/* CREATE UNIVERSITY FORM */}

            {isSuperAdmin && showCreateForm && (

                <div className="bg-gradient-to-br from-white via-white to-blue-50 rounded-2xl shadow-xl shadow-blue-100/50 border border-blue-100 p-8 mb-8">

                    <h2 className="text-xl font-bold text-gray-800 mb-5">
                        Create University Account
                    </h2>

                    <form
                        onSubmit={handleCreateUniversity}
                        className="grid grid-cols-1 md:grid-cols-2 gap-5"
                    >

                        {/* UNIVERSITY NAME */}

                        <div>

                            <label className="block text-sm font-semibold mb-2">
                                University Name *
                            </label>

                            <input
                                type="text"
                                required
                                value={formData.name}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        name: e.target.value
                                    })
                                }
                                placeholder="Enter university name"
                                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3.5 text-gray-800 placeholder-gray-400 outline-none transition-all duration-200 focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-100 hover:border-gray-300"
                            />

                        </div>

                        {/* COUNTRY (FLAG ONLY) */}

                        <div>
                            <label className="block text-sm font-semibold mb-2">
                                Country *
                            </label>
                            <CountryFlagSelect
                                value={formData.country}
                                onChange={(code, name) =>
                                    setFormData({
                                        ...formData,
                                        country: code,
                                        country_name: name || ""
                                    })
                                }
                            />
                        </div>

                        {/* UNIVERSITY EDUCATION TYPE */}

                        <div>
                            <label className="block text-sm font-semibold mb-2">
                                University Education Type *
                            </label>
                            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "10px" }}>
                                {[
                                    { value: "courses_only", title: "Only Courses", desc: "Manage skill & certificate courses only." },
                                    { value: "masters_only", title: "Only Master's Degree Programs", desc: "Manage Master's degree programs only." },
                                    { value: "both", title: "Both", desc: "Manage both Courses and Master's programs." }
                                ].map((opt) => {
                                    const active = (formData.education_type || "courses_only") === opt.value;
                                    return (
                                        <label
                                            key={opt.value}
                                            style={{
                                                display: "flex",
                                                alignItems: "flex-start",
                                                gap: "10px",
                                                padding: "12px",
                                                borderRadius: "12px",
                                                border: active ? "2px solid #166ef3" : "1px solid #e2e8f0",
                                                background: active ? "#eff6ff" : "#ffffff",
                                                cursor: "pointer"
                                            }}
                                        >
                                            <input
                                                type="radio"
                                                name="education_type"
                                                value={opt.value}
                                                checked={active}
                                                onChange={(e) => setFormData({ ...formData, education_type: e.target.value })}
                                                style={{ marginTop: "3px" }}
                                            />
                                            <div>
                                                <strong style={{ display: "block", fontSize: "13.5px", color: "#0f172a" }}>{opt.title}</strong>
                                                <span style={{ fontSize: "12px", color: "#64748b", lineHeight: 1.4 }}>{opt.desc}</span>
                                            </div>
                                        </label>
                                    );
                                })}
                            </div>
                        </div>

                        {/* UNIVERSITY EMAIL */}

                        <div>

                            <label className="block text-sm font-semibold mb-2">
                                University Email *
                            </label>

                            <input
                                type="email"
                                required
                                value={formData.email}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        email: e.target.value
                                    })
                                }
                                placeholder="university@example.com"
                                className="w-full border rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500"
                            />

                        </div>

                        {/* PASSWORD */}

                        <div>

                            <label className="block text-sm font-semibold mb-2">
                                Password *
                            </label>

                            <input
                                type="password"
                                required
                                minLength={8}
                                value={formData.password}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        password: e.target.value
                                    })
                                }
                                placeholder="Minimum 8 characters"
                                className="w-full border rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500"
                            />

                        </div>

                        {/* LOGO URL */}

                        <div>

                            <label className="block text-sm font-semibold mb-2">
                                University Logo URL
                            </label>

                            <input
                                type="url"
                                value={formData.logo_url}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        logo_url: e.target.value
                                    })
                                }
                                placeholder="https://example.com/logo.png"
                                className="w-full border rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500"
                            />
                            {/* UPLOAD LOGO IMAGE */}

                            <div className="mt-4">

                                <label className="block text-sm font-semibold mb-2 text-gray-700">
                                    Or Upload University Logo
                                </label>

                                <input
                                    type="file"
                                    accept="image/png,image/jpeg,image/jpg,image/webp"
                                    onChange={(e) => {
                                        const file = e.target.files[0];

                                        if (file) {
                                            setLogoFile(file);
                                            setLogoPreview(URL.createObjectURL(file));
                                        }

                                    }}
                                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-700 file:mr-4 file:rounded-lg file:border-0 file:bg-blue-600 file:px-4 file:py-2 file:text-white file:font-semibold hover:file:bg-blue-700"
                                />

                                <p className="text-xs text-gray-500 mt-2">
                                    Supported formats: PNG, JPG, JPEG, WEBP
                                </p>

                                {/* UNIVERSITY LOGO PREVIEW */}

                                {logoPreview && (
                                    <div className="mt-4 p-4 bg-white border border-blue-100 rounded-xl">

                                        <p className="text-sm font-semibold text-gray-700 mb-3">
                                            Logo Preview
                                        </p>

                                        <div className="flex items-center gap-4">

                                            <img
                                                src={logoPreview}
                                                alt="University Logo Preview"
                                                className="w-24 h-24 object-contain rounded-xl border border-gray-200 p-2 bg-white"
                                            />

                                            <button
                                                type="button"
                                                onClick={() => {
                                                    URL.revokeObjectURL(logoPreview);
                                                    setLogoPreview("");
                                                    setLogoFile(null);
                                                }}
                                                className="text-sm text-red-600 font-semibold hover:text-red-700"
                                            >
                                                Remove Logo
                                            </button>

                                        </div>

                                    </div>
                                )}

                            </div>

                        </div>

                        {/* SUBMIT BUTTON */}

                        <div className="md:col-span-2 flex justify-end">

                            <button
                                type="submit"
                                disabled={creating}
                                className="px-8 py-3.5 bg-gradient-to-r from-emerald-500 to-green-600 text-white rounded-xl font-bold shadow-lg shadow-green-200 hover:shadow-xl hover:scale-[1.02] active:scale-95 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {creating
                                    ? "Creating..."
                                    : "Create University"}
                            </button>

                        </div>

                    </form>

                </div>

            )}

            {/* STATISTICS */}

            <section className="au-stats">

                <div className="au-stat-card">

                    <div className="au-stat-icon blue">
                        <Building2 size={23} />
                    </div>

                    <div>
                        <span>Total Universities</span>
                        <h2>{totalUniversities}</h2>
                    </div>

                </div>

                <div className="au-stat-card">

                    <div className="au-stat-icon green">
                        <CheckCircle size={23} />
                    </div>

                    <div>
                        <span>Active Universities</span>
                        <h2>{activeUniversities}</h2>
                    </div>

                </div>

                <div className="au-stat-card">

                    <div className="au-stat-icon orange">
                        <XCircle size={23} />
                    </div>

                    <div>
                        <span>Inactive Universities</span>
                        <h2>{inactiveUniversities}</h2>
                    </div>

                </div>

                <div className="au-stat-card">

                    <div className="au-stat-icon purple">
                        <BookOpen size={23} />
                    </div>

                    <div>
                        <span>Total Courses</span>
                        <h2>{totalCourses}</h2>
                    </div>

                </div>

            </section>

            {/* TOOLBAR */}

            <section className="au-toolbar">

                <div>
                    <h2>Registered Universities</h2>

                    <p>
                        View university accounts and their courses.
                    </p>
                </div>

                <div className="au-toolbar-actions">

                    <div className="au-search">

                        <Search size={19} />

                        <input
                            type="text"
                            placeholder="Search university or email..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />

                        {search && (

                            <button
                                type="button"
                                onClick={() => setSearch("")}
                            >
                                <X size={17} />
                            </button>

                        )}

                    </div>

                    <button
                        className="au-refresh-btn"
                        onClick={fetchUniversities}
                        disabled={loading}
                        title="Refresh universities"
                    >
                        <RefreshCw
                            size={18}
                            className={loading ? "au-spinning" : ""}
                        />
                    </button>

                </div>

            </section>

            {/* UNIVERSITY LIST */}

            <section className="au-university-section">

                {loading ? (

                    <div className="au-loading">

                        <RefreshCw
                            size={32}
                            className="au-spinning"
                        />

                        <p>Loading universities...</p>

                    </div>

                ) : error ? (

                    <div className="au-error">

                        <p>{error}</p>

                        <button onClick={fetchUniversities}>
                            Try Again
                        </button>

                    </div>

                ) : filteredUniversities.length === 0 ? (

                    <div className="au-empty">

                        <div className="au-empty-icon">
                            <GraduationCap size={36} />
                        </div>

                        <h3>
                            {search
                                ? "No matching universities found"
                                : "No universities available"}
                        </h3>

                        <p>
                            {search
                                ? "Try another university name or email."
                                : "Registered university accounts will appear here."}
                        </p>

                    </div>

                ) : (

                    <div className="au-university-list">

                        {filteredUniversities.map((university) => {

                            const isExpanded =
                                expandedId === university.id;

                            const courses =
                                university.courses || [];

                            return (

                                <article
                                    className={`au-university-card ${isExpanded ? "expanded" : ""}`}
                                    key={university.id}
                                >

                                    {/* UNIVERSITY INFORMATION */}

                                    <div className="au-university-main">

                                        <div className="au-university-info">

                                            <div className="au-university-logo">

                                                {university.logo_url ? (

                                                    <img
                                                        src={getImageURL(
                                                            university.logo_url
                                                        )}
                                                        alt={university.name}
                                                        onError={(e) => {
                                                            e.currentTarget.style.display = "none";
                                                            e.currentTarget.nextSibling.style.display = "flex";
                                                        }}
                                                    />

                                                ) : null}

                                                <div
                                                    className="au-logo-placeholder"
                                                    style={{
                                                        display: university.logo_url
                                                            ? "none"
                                                            : "flex"
                                                    }}
                                                >
                                                    <ImageIcon size={31} />
                                                </div>

                                            </div>

                                            <div className="au-university-details">

                                                <h3>{university.name}</h3>

                                                <p>
                                                    <Mail size={15} />
                                                    {university.email || "Email not available"}
                                                </p>

                                                <div className="au-university-meta">

                                                    <span
                                                        className={`au-university-status ${university.is_active
                                                            ? "active"
                                                            : "inactive"
                                                            }`}
                                                    >
                                                        {university.is_active
                                                            ? "Active"
                                                            : "Inactive"}
                                                    </span>

                                                    <span className="au-course-count">
                                                        <BookOpen size={15} />
                                                        {university.total_courses || 0} Courses
                                                    </span>

                                                </div>

                                            </div>

                                        </div>

                                        <div className="au-university-actions">

                                            {isSuperAdmin && (
                                                <>
                                                    <button
                                                        className="au-edit-btn"
                                                        onClick={() => handleEditUniversity(university)}
                                                    >
                                                        Edit
                                                    </button>

                                                    <button
                                                        className="au-toggle-btn"
                                                        onClick={() => handleToggleUniversityStatus(university)}
                                                    >
                                                        {university.is_active ? "Deactivate" : "Activate"}
                                                    </button>
                                                </>
                                            )}

                                            <button
                                                className="au-view-btn"
                                                onClick={() => toggleUniversity(university.id)}
                                            >
                                                {isExpanded ? "Hide Courses" : "View Courses"}

                                                {isExpanded ? (
                                                    <ChevronUp size={18} />
                                                ) : (
                                                    <ChevronDown size={18} />
                                                )}
                                            </button>

                                        </div>

                                    </div>

                                    {/* EXPANDED COURSE DETAILS */}

                                    {isExpanded && (

                                        <div className="au-courses-container">

                                            <div className="au-courses-heading">

                                                <div>
                                                    <h4>
                                                        {university.name} - Courses
                                                    </h4>

                                                    <p>
                                                        Courses uploaded by this university.
                                                    </p>
                                                </div>

                                                <span>
                                                    {courses.length} Total
                                                </span>

                                            </div>

                                            {courses.length === 0 ? (

                                                <div className="au-no-courses">
                                                    <BookOpen size={30} />

                                                    <p>
                                                        This university has not uploaded any courses yet.
                                                    </p>
                                                </div>

                                            ) : (

                                                <div className="au-course-list">

                                                    {courses.map((course) => {

                                                        const status =
                                                            getCourseStatus(
                                                                course.approval_status
                                                            );

                                                        return (

                                                            <div
                                                                className="au-course-card"
                                                                key={course.id}
                                                            >

                                                                <div className="au-course-icon">
                                                                    <BookOpen size={23} />
                                                                </div>

                                                                <div className="au-course-details">

                                                                    <h5>
                                                                        {course.title}
                                                                    </h5>

                                                                    <div className="au-course-meta">

                                                                        <span>
                                                                            {course.category || "General"}
                                                                        </span>

                                                                        <span>
                                                                            {course.instructor || "Instructor not specified"}
                                                                        </span>

                                                                        <span>
                                                                            {course.duration || "Duration not specified"}
                                                                        </span>

                                                                    </div>

                                                                    <div className="au-course-bottom">

                                                                        <strong>
                                                                            ₹{Number(
                                                                                course.price || 0
                                                                            ).toLocaleString("en-IN")}
                                                                        </strong>

                                                                        <span
                                                                            className={`au-course-status ${status.className}`}
                                                                        >
                                                                            {status.icon}
                                                                            {status.label}
                                                                        </span>

                                                                        <span
                                                                            className={`au-publish-status ${course.is_published
                                                                                ? "published"
                                                                                : "unpublished"
                                                                                }`}
                                                                        >
                                                                            {course.is_published
                                                                                ? "Published"
                                                                                : "Unpublished"}
                                                                        </span>

                                                                    </div>

                                                                </div>

                                                            </div>

                                                        );

                                                    })}

                                                </div>

                                            )}

                                        </div>

                                    )}

                                </article>

                            );

                        })}

                    </div>

                )}

            </section>

            {/* FOOTER */}

            <footer className="au-footer">

                <p>
                    © {new Date().getFullYear()} Smarttopia EduTech.
                    University Management.
                </p>

            </footer>

        </div>

    );

}

export default AdminUniversities;