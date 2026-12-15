import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import CourseForm from "./CourseForm";
import {
    GraduationCap, LayoutDashboard, Users, BookOpen, BarChart3,ClipboardList,
    Settings, LogOut, Menu, X, Bell, IndianRupee, CheckCircle2,
    ArrowUpRight, CalendarDays, Wallet, ChevronRight, Plus,
    Pencil, Trash2, Eye, Zap, TrendingUp, Receipt, Globe
} from "lucide-react";
import API from "../services/api";
import "./UniversityDashboard.css";

function UniversityDashboard() {
    const navigate = useNavigate();

    const [courses, setCourses] = useState([]);
    const [university, setUniversity] = useState(null);
    const [loading, setLoading] = useState(true);
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [error, setError] = useState("");

    const [showAddCourse, setShowAddCourse] = useState(false);
    const [editingCourseId, setEditingCourseId] = useState(null);
    const [savingCourse, setSavingCourse] = useState(false);
    const [courseSuccess, setCourseSuccess] = useState("");
    const [courseError, setCourseError] = useState("");

    const [analytics, setAnalytics] = useState(null);
    const [enrollments, setEnrollments] = useState([]);
    const [analyticsLoading, setAnalyticsLoading] = useState(true);
    const [enrollmentsLoading, setEnrollmentsLoading] = useState(true);
    const [analyticsError, setAnalyticsError] = useState("");
    const [enrollmentError, setEnrollmentError] = useState("");
    const [chartPeriod, setChartPeriod] = useState("weekly");
    const [showAllEnrollments, setShowAllEnrollments] = useState(false);

    const [courseForm, setCourseForm] = useState({
        title: "", description: "", instructor: "", category: "",
        level: "", duration: "", price: "", image_url: ""
    });

    const canAccessMasters = university?.education_type === "masters_only" || university?.education_type === "both";

    const fetchUniversityCourses = async () => {
        try {
            const response = await API.get("/university/courses");
            setCourses(response.data.courses || []);
            setUniversity(response.data.university || null);
        } catch (err) {
            console.error("University Dashboard Error:", err);
            setError(err.response?.data?.message || "Unable to load university courses.");
        } finally {
            setLoading(false);
        }
    };

    const fetchAnalytics = async () => {
        try {
            setAnalyticsLoading(true);
            setAnalyticsError("");
            const response = await API.get("/university/analytics");
            setAnalytics(response.data);
        } catch (err) {
            console.error("University Analytics Error:", err);
            setAnalyticsError(err.response?.data?.message || "Unable to load revenue analytics.");
        } finally {
            setAnalyticsLoading(false);
        }
    };

    const fetchEnrollments = async () => {
        try {
            setEnrollmentsLoading(true);
            setEnrollmentError("");
            const response = await API.get("/university/enrollments");
            setEnrollments(response.data.enrollments || []);
        } catch (err) {
            console.error("University Enrollments Error:", err);
            setEnrollmentError(err.response?.data?.message || "Unable to load student enrollments.");
        } finally {
            setEnrollmentsLoading(false);
        }
    };

    useEffect(() => {
        fetchUniversityCourses();
        fetchAnalytics();
        fetchEnrollments();
    }, []);

    const formatCurrency = (amount) => new Intl.NumberFormat("en-IN", {
        style: "currency", currency: "INR", maximumFractionDigits: 0
    }).format(Number(amount || 0));

    const formatDate = (date) => {
        if (!date) return "-";
        return new Date(date).toLocaleDateString("en-IN", {
            day: "2-digit", month: "short", year: "numeric"
        });
    };

    const formatTimeAgo = (date) => {
        if (!date) return "";
        const elapsed = Math.max(0, Date.now() - new Date(date).getTime());
        const hours = Math.floor(elapsed / 3600000);
        if (hours < 1) return "Just now";
        if (hours < 24) return `${hours}h ago`;
        const days = Math.floor(hours / 24);
        return `${days}d ago`;
    };

    const handleLogout = () => {
        localStorage.removeItem("access_token");
        localStorage.removeItem("user_role");
        localStorage.removeItem("user_id");
        localStorage.removeItem("user_name");
        navigate("/login");
    };

    const scrollTo = (id) => {
        document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
        setSidebarOpen(false);
    };

    const handleCourseInput = (e) => {
        const { name, value } = e.target;
        setCourseForm((prev) => ({ ...prev, [name]: value }));
    };

    const resetCourseForm = () => {
        setCourseForm({
            title: "", description: "", instructor: "", category: "",
            level: "", duration: "", price: "", image_url: ""
        });
        setEditingCourseId(null);
    };

    const handleAddCourse = async (e) => {
        e.preventDefault();
        setCourseError("");
        setCourseSuccess("");

        if (!courseForm.title.trim() || !courseForm.description.trim()) {
            setCourseError("Course title and description are required.");
            return;
        }

        try {
            setSavingCourse(true);
            const payload = { ...courseForm, price: Number(courseForm.price || 0) };
            let response;

            if (editingCourseId) {
                response = await API.put(`/courses/${editingCourseId}`, payload);
            } else {
                response = await API.post("/courses", payload);
            }

            setCourseSuccess(response.data.message || (
                editingCourseId ? "Course updated successfully." : "Course created successfully."
            ));
            resetCourseForm();
            setShowAddCourse(false);
            await Promise.all([fetchUniversityCourses(), fetchAnalytics(), fetchEnrollments()]);
        } catch (err) {
            console.error("Course Save Error:", err);
            setCourseError(err.response?.data?.message || "Unable to save course.");
        } finally {
            setSavingCourse(false);
        }
    };

    const handleEditCourse = (course) => {
        setCourseError("");
        setCourseSuccess("");
        setCourseForm({
            title: course.title || "",
            description: course.description || "",
            instructor: course.instructor || "",
            category: course.category || "",
            level: course.level || "",
            duration: course.duration || "",
            price: course.price ?? "",
            image_url: course.image_url || ""
        });
        setEditingCourseId(course.id);
        setShowAddCourse(true);
        setTimeout(() => scrollTo("university-courses"), 0);
    };

    const handleDeleteCourse = async (courseId) => {
        if (!window.confirm("Are you sure you want to delete this course?")) return;
        try {
            setCourseError("");
            setCourseSuccess("");
            await API.delete(`/courses/${courseId}`);
            setCourseSuccess("Course deleted successfully.");
            await Promise.all([fetchUniversityCourses(), fetchAnalytics(), fetchEnrollments()]);
        } catch (err) {
            console.error("Course Delete Error:", err);
            setCourseError(err.response?.data?.message || "Unable to delete course.");
        }
    };

    const totalCourses = courses.length;
    const totalEnrollments = enrollments.length;
    const publishedCourses = courses.filter((course) => course.is_published).length;
    const totalRevenue = Number(analytics?.revenue?.total || 0);
    const successfulPayments = Number(analytics?.successful_payments || 0);
    const chartData = useMemo(() => {
        if (!analytics) return [];
        if (chartPeriod === "weekly") return analytics.weekly_analysis || [];
        if (chartPeriod === "monthly") return analytics.monthly_analysis || [];
        return analytics.yearly_analysis || [];
    }, [analytics, chartPeriod]);

    const maxChartValue = Math.max(...chartData.map((item) => Number(item.revenue || 0)), 1);
    const chartPoints = chartData.map((item, index) => {
        const width = 720;
        const height = 210;
        const x = chartData.length <= 1 ? width / 2 : 12 + (index * (width - 24)) / (chartData.length - 1);
        const y = height - 12 - (Number(item.revenue || 0) / maxChartValue) * (height - 34);
        return { x, y, item };
    });
    const linePoints = chartPoints.map((point) => `${point.x},${point.y}`).join(" ");
    const areaPoints = chartPoints.length
        ? `0,210 ${linePoints} 720,210`
        : "";

    const courseRevenue = analytics?.course_revenue || [];
    const maxCourseRevenue = Math.max(...courseRevenue.map((item) => Number(item.revenue || 0)), 1);
    const recentEnrollments = [...enrollments].slice(0, showAllEnrollments ? enrollments.length : 4);
    const initials = (university?.name || "University").trim().slice(0, 1).toUpperCase();

    return (
        <div className={`university-dashboard-layout ${sidebarOpen ? "university-sidebar-visible" : ""}`}>
            {sidebarOpen && <button className="university-mobile-overlay" aria-label="Close menu" onClick={() => setSidebarOpen(false)} />}

            <aside className="university-sidebar">
                <div className="university-brand">
                    <div className="university-brand-mark"><GraduationCap size={34} /></div>
                    <span>Smarttopia</span>
                </div>

                <div className="university-sidebar-menu">
                    <button className="university-nav-link active" onClick={() => scrollTo("university-overview")}>
                        <LayoutDashboard size={20} /><span>Dashboard</span>
                    </button>
                    <button className="university-nav-link" onClick={() => scrollTo("university-revenue")}>
                        <BarChart3 size={20} /><span>Revenue Analytics</span>
                    </button>
                    <button className="university-nav-link" onClick={() => scrollTo("university-enrollments")}>
                        <Users size={20} /><span>Student Enrollments</span>
                    </button>
                    <button className="university-nav-link" onClick={() => scrollTo("university-courses")}>
                        <BookOpen size={20} /><span>My Courses</span>
                    </button>

                    <button
                        className="university-nav-link"
                        onClick={() => {
                            navigate("/admin-lessons");
                            setSidebarOpen(false);
                        }}
                    >
                        <BookOpen size={20} />
                        <span>Lesson Management</span>
                    </button>

                    <button
    className="university-nav-link"
    onClick={() => {
        navigate("/quiz-management");
        setSidebarOpen(false);
    }}
>
    <ClipboardList size={20} />
    <span>Quiz Management</span>
</button>

<button
    className="university-nav-link"
    onClick={() => {
        navigate("/assignment-management");
        setSidebarOpen(false);
    }}
>
    <ClipboardList size={20} />
    <span>Assignment Management</span>
</button>

                    <button
                        className="university-nav-link"
                        onClick={() => {
                            navigate("/payment-history");
                            setSidebarOpen(false);
                        }}
                    >
                        <Receipt size={20} />
                        <span>Payment History</span>
                    </button>

                    {canAccessMasters && (
                        <>
                            <button
                                className="university-nav-link"
                                onClick={() => {
                                    navigate("/university-masters");
                                    setSidebarOpen(false);
                                }}
                            >
                                <GraduationCap size={20} />
                                <span>Master's Programs</span>
                            </button>
                            <button
                                className="university-nav-link"
                                onClick={() => {
                                    navigate("/university-masters-analytics");
                                    setSidebarOpen(false);
                                }}
                            >
                                <BarChart3 size={20} />
                                <span>Master's Analytics</span>
                            </button>
                            <button
                                className="university-nav-link"
                                onClick={() => {
                                    navigate("/university-visa");
                                    setSidebarOpen(false);
                                }}
                            >
                                <Globe size={20} />
                                <span>Visa Management</span>
                            </button>
                        </>
                    )}
                </div>

                <div className="university-sidebar-bottom">
                    <button className="university-nav-link" onClick={() => scrollTo("university-settings")}>
                        <Settings size={20} /><span>Settings</span>
                    </button>
                    <button className="university-nav-link university-logout" onClick={handleLogout}>
                        <LogOut size={20} /><span>Logout</span>
                    </button>
                    <div className="university-sidebar-promo">
                        <div>
                            <strong>Learn<br />Grow<br />Excel</strong>
                            <GraduationCap size={38} />
                        </div>
                        <BookOpen size={34} />
                    </div>
                    <div className="university-sidebar-account">
                        <div className="university-account-avatar">{initials}</div>
                        <div><strong>{university?.name || "University"}</strong><span>University Account</span></div>
                    </div>
                </div>
                <button className="university-sidebar-close" onClick={() => setSidebarOpen(false)} aria-label="Close sidebar"><X /></button>
            </aside>

            <main className="university-main">
                <header className="university-topbar">
                    <div className="university-topbar-title">
                        <button className="university-menu-button" onClick={() => setSidebarOpen(true)} aria-label="Open menu"><Menu /></button>
                        <h1>University Dashboard</h1>
                    </div>
                    <div className="university-topbar-actions">
                        <button className="university-notification" aria-label="Notifications"><Bell size={22} /><i /></button>
                        <div className="university-profile">
                            <div className="university-profile-avatar">{initials}</div>
                            <strong>{university?.name || "University"}</strong>
                            <ChevronRight size={16} />
                        </div>
                    </div>
                </header>

                <div className="university-content">
                    <section id="university-overview" className="university-welcome">
                        <div className="university-welcome-copy">
                            <span>SMARTTOPIA UNIVERSITY PANEL</span>
                            <h2>Welcome back,<br /><strong>{university?.name || "University"}!</strong></h2>
                            <p>Track your courses, revenue and student engagement.</p>
                        </div>
                        <div className="university-campus-art" aria-hidden="true">
                            <div className="campus-sun" />
                            <div className="campus-tree tree-one" /><div className="campus-tree tree-two" />
                            <div className="campus-building">
                                <div className="campus-roof" />
                                <div className="campus-dome" />
                                <div className="campus-columns"><i /><i /><i /><i /><i /></div>
                                <div className="campus-windows"><i /><i /><i /><i /><i /><i /></div>
                                <div className="campus-door" />
                            </div>
                            <div className="campus-ground" />
                        </div>
                    </section>

                    {(error || analyticsError || enrollmentError) && (
                        <div className="university-alert">{error || analyticsError || enrollmentError}</div>
                    )}

                    <section className="university-stat-grid">
                        <article className="university-stat-card stat-blue">
                            <div className="university-stat-icon"><BookOpen /></div>
                            <div><span>Total Courses</span><strong>{loading ? "..." : totalCourses}</strong><small><ArrowUpRight size={15} /> {publishedCourses} published courses</small></div>
                        </article>
                        <article className="university-stat-card stat-green">
                            <div className="university-stat-icon"><Users /></div>
                            <div><span>Total Enrollments</span><strong>{enrollmentsLoading ? "..." : totalEnrollments.toLocaleString("en-IN")}</strong><small><ArrowUpRight size={15} /> Across your courses</small></div>
                        </article>
                        <article className="university-stat-card stat-purple">
                            <div className="university-stat-icon"><IndianRupee /></div>
                            <div><span>Total Revenue</span><strong>{analyticsLoading ? "..." : formatCurrency(totalRevenue)}</strong><small><TrendingUp size={15} /> Successful paid revenue</small></div>
                        </article>
                        <article className="university-stat-card stat-orange">
                            <div className="university-stat-icon"><CheckCircle2 /></div>
                            <div><span>Successful Payments</span><strong>{analyticsLoading ? "..." : successfulPayments.toLocaleString("en-IN")}</strong><small><ArrowUpRight size={15} /> Payments completed</small></div>
                        </article>
                    </section>

                    <section className="university-dashboard-grid">
                        <article id="university-revenue" className="university-panel university-revenue-panel">
                            <div className="university-panel-heading">
                                <div className="university-heading-title"><BarChart3 /><h2>Revenue Overview</h2></div>
                                <div className="university-period-tabs">
                                    {["weekly", "monthly", "yearly"].map((period) => (
                                        <button key={period} className={chartPeriod === period ? "selected" : ""} onClick={() => setChartPeriod(period)}>
                                            {period.charAt(0).toUpperCase() + period.slice(1)}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div className="university-revenue-highlight">
                                <strong>{formatCurrency(chartPeriod === "weekly" ? analytics?.revenue?.weekly : chartPeriod === "monthly" ? analytics?.revenue?.monthly : analytics?.revenue?.yearly)}</strong>
                                <span><TrendingUp size={15} /> {chartPeriod === "weekly" ? "This Week Revenue" : chartPeriod === "monthly" ? "This Month Revenue" : "This Year Revenue"}</span>
                            </div>
                            {analyticsLoading ? <div className="university-chart-message">Loading revenue analytics...</div> :
                                analyticsError ? <div className="university-chart-message">{analyticsError}</div> :
                                    chartData.length === 0 ? <div className="university-chart-message">No revenue data available.</div> : (
                                        <div className="university-chart-wrap">
                                            <div className="university-chart-ylabels"><span>{formatCurrency(maxChartValue)}</span><span>{formatCurrency(maxChartValue * .66)}</span><span>{formatCurrency(maxChartValue * .33)}</span><span>₹0</span></div>
                                            <svg className="university-line-chart" viewBox="0 0 720 230" preserveAspectRatio="none" role="img" aria-label={`${chartPeriod} revenue chart`}>
                                                {[30, 90, 150, 210].map((y) => <line key={y} x1="0" y1={y} x2="720" y2={y} className="chart-grid-line" />)}
                                                <polygon points={areaPoints} className="chart-area" />
                                                <polyline points={linePoints} className="chart-line" />
                                                {chartPoints.map((point, index) => <circle key={index} cx={point.x} cy={point.y} r="6" className="chart-dot"><title>{formatCurrency(point.item.revenue)}</title></circle>)}
                                            </svg>
                                            <div className="university-chart-xlabels">
                                                {chartData.map((item, index) => <span key={index}>{item.date || item.month || item.year || `#${index + 1}`}</span>)}
                                            </div>
                                        </div>
                                    )}
                        </article>

                        <article className="university-panel university-course-revenue-panel">
                            <div className="university-panel-heading">
                                <div className="university-heading-title"><BookOpen /><h2>Course-wise Revenue</h2></div>
                                <button className="university-view-all" onClick={() => scrollTo("university-course-revenue")}>View All <ArrowUpRight size={15} /></button>
                            </div>
                            <div className="university-course-revenue-list">
                                {analyticsLoading ? <p className="university-empty">Loading courses...</p> :
                                    courseRevenue.length === 0 ? <p className="university-empty">No course revenue available.</p> :
                                        courseRevenue.slice(0, 4).map((course, index) => (
                                            <div className="university-course-revenue-item" key={course.course_id}>
                                                <div className={`university-course-thumb thumb-${index % 4}`}><BookOpen /></div>
                                                <div className="university-course-revenue-info">
                                                    <strong>{course.course_name}</strong>
                                                    <span>{Number(course.total_enrollments || 0).toLocaleString("en-IN")} Enrollments</span>
                                                    <div className="university-progress"><i style={{ width: `${Math.max(4, (Number(course.revenue || 0) / maxCourseRevenue) * 100)}%` }} /></div>
                                                </div>
                                                <b>{formatCurrency(course.revenue)}</b>
                                            </div>
                                        ))}
                            </div>
                        </article>

                        <article className="university-panel university-quick-stats-panel">
                            <div className="university-panel-heading">
                                <div className="university-heading-title"><Zap /><h2>Quick Stats</h2></div>
                            </div>
                            <div className="university-quick-stats">
                                <div><CalendarDays /><span>This Month</span><strong>{formatCurrency(analytics?.revenue?.monthly)}</strong></div>
                                <div><BarChart3 /><span>This Year</span><strong>{formatCurrency(analytics?.revenue?.yearly)}</strong></div>
                                <div><Wallet /><span>Total Revenue</span><strong>{formatCurrency(totalRevenue)}</strong></div>
                                <div><Users /><span>Total Students</span><strong>{enrollmentsLoading ? "..." : totalEnrollments.toLocaleString("en-IN")}</strong></div>
                            </div>
                        </article>

                        <article id="university-enrollments" className="university-panel university-recent-panel">
                            <div className="university-panel-heading">
                                <div className="university-heading-title"><Users /><h2>Recent Enrollments</h2></div>
                                <button className="university-view-all" onClick={() => setShowAllEnrollments((value) => !value)}>
                                    {showAllEnrollments ? "Show Less" : "View All"} <ArrowUpRight size={15} />
                                </button>
                            </div>
                            {enrollmentsLoading ? <p className="university-empty">Loading enrollments...</p> :
                                enrollmentError ? <p className="university-empty">{enrollmentError}</p> :
                                    recentEnrollments.length === 0 ? <p className="university-empty">No students enrolled yet.</p> : (
                                        <div className="university-recent-list">
                                            {recentEnrollments.map((enrollment, index) => (
                                                <div className="university-recent-row" key={enrollment.enrollment_id || index}>
                                                    <div className={`university-student-avatar student-${index % 4}`}>{(enrollment.student_name || "S").trim().slice(0, 1).toUpperCase()}</div>
                                                    <strong>{enrollment.student_name || "Student"}</strong>
                                                    <span>{enrollment.course_name || "Course"}</span>
                                                    <small>{formatTimeAgo(enrollment.enrolled_at) || formatDate(enrollment.enrolled_at)}</small>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                        </article>
                    </section>

                    <section id="university-course-revenue" className="university-panel university-full-panel">
                        <div className="university-panel-heading">
                            <div className="university-heading-title"><BookOpen /><h2>Course Revenue Details</h2></div>
                        </div>
                        <div className="university-table-scroll">
                            <table className="university-table">
                                <thead><tr><th>Course Name</th><th>Enrollments</th><th>Successful Payments</th><th>Revenue</th></tr></thead>
                                <tbody>
                                    {courseRevenue.length ? courseRevenue.map((course) => (
                                        <tr key={course.course_id}>
                                            <td>{course.course_name}</td><td>{course.total_enrollments || 0}</td>
                                            <td>{course.successful_payments ?? 0}</td><td>{formatCurrency(course.revenue)}</td>
                                        </tr>
                                    )) : <tr><td colSpan="4">No course revenue data available.</td></tr>}
                                </tbody>
                            </table>
                        </div>
                    </section>

                    <section id="university-courses" className="university-panel university-full-panel university-my-courses">
                        <div className="university-panel-heading">
                            <div className="university-heading-title"><BookOpen /><h2>My Courses</h2></div>
                            <button className="university-primary-button" onClick={() => { setCourseError(""); setCourseSuccess(""); resetCourseForm(); setShowAddCourse(true); }}>
                                <Plus size={17} /> Add New Course
                            </button>
                        </div>

                        {courseSuccess && <div className="university-success">{courseSuccess}</div>}
                        {courseError && <div className="university-alert">{courseError}</div>}
                        {showAddCourse && (
                            <div className="university-course-form-wrap">
                                <CourseForm form={courseForm} editingId={editingCourseId} saving={savingCourse}
                                    onChange={handleCourseInput} onSubmit={handleAddCourse}
                                    onCancel={() => { setShowAddCourse(false); resetCourseForm(); }} />
                            </div>
                        )}

                        {loading ? <p className="university-empty">Loading courses...</p> :
                            error ? <p className="university-empty">{error}</p> :
                                courses.length === 0 ? <p className="university-empty">You have not created any courses yet.</p> : (
                                    <div className="university-my-course-grid">
                                        {courses.map((course) => (
                                            <article className="university-my-course-card" key={course.id}>
                                                {course.image_url ? <img src={course.image_url} alt={course.title} /> : <div className="university-course-placeholder"><GraduationCap size={32} /></div>}
                                                <div className="university-my-course-content">
                                                    <h3>{course.title}</h3>
                                                    <p>{formatCurrency(course.price)}</p>
                                                    <span className={`university-course-status ${course.is_published ? "published" : "pending"}`}>
                                                        {course.is_published ? "Published" : "Pending Approval"}
                                                    </span>
                                                    <div className="university-course-actions">
                                                        <button onClick={() => handleEditCourse(course)}><Pencil size={15} /> Edit</button>
                                                        <button className="delete" onClick={() => handleDeleteCourse(course.id)}><Trash2 size={15} /> Delete</button>
                                                    </div>
                                                </div>
                                            </article>
                                        ))}
                                    </div>
                                )}
                    </section>

                    <div id="university-settings" className="university-footer">
                        <span>© 2026 Smarttopia EduTech. All rights reserved.</span>
                        <span>Built for better learning.</span>
                    </div>
                </div>
            </main>
        </div>
    );
}

export default UniversityDashboard;
