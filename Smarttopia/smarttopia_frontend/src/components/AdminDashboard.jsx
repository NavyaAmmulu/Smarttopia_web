import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import DashboardSidebar from "./common/DashboardSidebar";
import DashboardHeader from "./common/DashboardHeader";
import UniversityAnalytics from "../components/analytics/UniversityAnalytics";
import RevenueAnalytics from "../components/analytics/RevenueAnalytics";

import {
    Users,
    BookOpen,
    GraduationCap,
    ClipboardList,
    User,
    LayoutDashboard,
    Award,
    ArrowUpRight,
    ShieldCheck,
    BookMarked,
    UserPlus,
    Handshake,
    Shield,
    Plus,
    LoaderCircle,
    TrendingUp,
    TicketPercent,
    Receipt,
    BriefcaseBusiness,
    Calendar,
    Building2,
    Zap
} from "lucide-react";

import {
    ResponsiveContainer,
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    PieChart,
    Pie,
    Cell
} from "recharts";
import API from "../services/api";
import "./Dashboard.css";
import "./AdminDashboardV2.css";


function AdminDashboard({ isSuperAdmin = false }) {

    const navigate = useNavigate();

    const [stats, setStats] = useState({
        total_students: 0,
        total_courses: 0,
        total_lessons: 0,
        total_enrollments: 0,
        total_admins: 0,
        total_universities: 0,
        total_partners: 0,
        successful_payments: 0,
        total_revenue: 0
    });

    const [loading, setLoading] = useState(true);
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [dateRange, setDateRange] = useState("30d");
    const [recentCourses, setRecentCourses] = useState([]);
    const [recentEnrollments, setRecentEnrollments] = useState([]);
    const [recentUniversities, setRecentUniversities] = useState([]);

    // CREATE ADMIN STATES

    const [showCreateAdmin, setShowCreateAdmin] = useState(false);

    const [adminForm, setAdminForm] = useState({
        name: "",
        email: "",
        password: ""
    });

    const [creatingAdmin, setCreatingAdmin] = useState(false);
    const [adminSuccess, setAdminSuccess] = useState("");
    const [adminError, setAdminError] = useState("");

    // LOGOUT

    const handleLogout = () => {

        localStorage.removeItem("access_token");
        localStorage.removeItem("admin_role");
        localStorage.removeItem("user_role");
        localStorage.removeItem("user_id");
        localStorage.removeItem("user_name");

        navigate("/admin-login");

    };


    // FETCH DASHBOARD STATISTICS

    const fetchDashboardStats = async () => {

        const token = localStorage.getItem("access_token");

        if (!token) {
            navigate("/admin-login");
            return;
        }

        try {

            let dashboardData;

            // SUPER ADMIN API

            if (isSuperAdmin) {

                const response = await API.get(
                    "/super-admin/dashboard"
                );

                const data = response.data;

                dashboardData = {
                    total_students: data.users?.total_students || 0,
                    total_admins: data.users?.total_admins || 0,
                    total_universities: data.users?.total_universities || 0,
                    total_courses: data.courses?.total_courses || 0,
                    total_lessons: data.courses?.total_lessons || 0,
                    total_enrollments:
                        data.enrollments?.total_enrollments || 0,
                    total_partners: data.partners?.total_partners || 0,
                    successful_payments:
                        data.payments?.successful_payments || 0,
                    total_revenue: data.payments?.total_revenue || 0
                };

            } else {

                // NORMAL ADMIN API

                const response = await API.get("/admin/dashboard");

                dashboardData = response.data;

            }


            setStats({

                total_students: dashboardData.total_students || 0,
                total_courses: dashboardData.total_courses || 0,
                total_lessons: dashboardData.total_lessons || 0,
                total_enrollments: dashboardData.total_enrollments || 0,
                total_admins: dashboardData.total_admins || 0,
                total_universities: dashboardData.total_universities || 0,
                total_partners: dashboardData.total_partners || 0,
                successful_payments: dashboardData.successful_payments || 0,
                total_revenue: dashboardData.total_revenue || 0

            });

            const [coursesRes, enrollmentsRes, universitiesRes] = await Promise.allSettled([
                API.get("/admin/courses"),
                API.get("/admin/enrollments"),
                API.get("/admin/universities")
            ]);

            if (coursesRes.status === "fulfilled") {
                const list = coursesRes.value.data?.courses || coursesRes.value.data || [];
                setRecentCourses(Array.isArray(list) ? list : []);
            }

            if (enrollmentsRes.status === "fulfilled") {
                const list = enrollmentsRes.value.data?.enrollments || enrollmentsRes.value.data || [];
                setRecentEnrollments(Array.isArray(list) ? list : []);
            }

            if (universitiesRes.status === "fulfilled") {
                const list = universitiesRes.value.data?.universities || universitiesRes.value.data || [];
                setRecentUniversities(Array.isArray(list) ? list : []);
            }

        } catch (error) {

            console.error(
                "Dashboard Stats Error:",
                error.response?.data || error
            );

            if (error.response?.status === 401) {

                localStorage.removeItem("access_token");
                localStorage.removeItem("admin_role");
                localStorage.removeItem("user_role");

                navigate("/admin-login");

            }

        } finally {

            setLoading(false);

        }

    };


    // FETCH DASHBOARD DATA

    useEffect(() => {

        fetchDashboardStats();

    }, [isSuperAdmin]);


    // NAVIGATION

    const goTo = (path) => {
        navigate(path);
        setSidebarOpen(false);
    };


    // ADMIN MENU ITEMS

    const adminMenuItems = [

        {
            id: "dashboard",
            label: "Dashboard",
            icon: LayoutDashboard,
            active: true,
            onClick: () => goTo(
                isSuperAdmin
                    ? "/super-admin-dashboard"
                    : "/admin-dashboard"
            )
        },

        {
            id: "students",
            label: "Students",
            icon: Users,
            onClick: () => goTo("/admin-students")
        },

        {
            id: "courses",
            label: "Courses",
            icon: BookOpen,
            onClick: () => goTo("/admin-courses")
        },

        {
            id: "lessons",
            label: "Lessons",
            icon: BookMarked,
            onClick: () => goTo("/admin-lessons")
        },

        {
            id: "quizzes",
            label: "Quiz Management",
            icon: ClipboardList,
            onClick: () => goTo("/quiz-management")
        },

        {
            id: "assignments",
            label: "Assignment Management",
            icon: ClipboardList,
            onClick: () => goTo("/assignment-management")
        },

        {
            id: "enrollments",
            label: "Enrollments",
            icon: ClipboardList,
            onClick: () => goTo("/admin-enrollments")
        },



        {
            id: "certificates",
            label: "Certificates",
            icon: Award,
            onClick: () => goTo("/admin-certificates")
        },

        {
            id: "partners",
            label: "Partners",
            icon: Handshake,
            onClick: () => goTo("/admin-partners")
        },

        {
            id: "community",
            label: "Community Management",
            icon: Users,
            active: window.location.pathname === "/admin-community",
            onClick: () => goTo("/admin-community")
        },

        {
            id: "collaborations",
            label: "Collaborations",
            icon: Handshake,
            active: window.location.pathname === "/admin-collaborations",
            onClick: () => goTo("/admin-collaborations")
        },

        {
            id: "masters",
            label: "Master's Management",
            icon: GraduationCap,
            active: window.location.pathname === "/admin-masters",
            onClick: () => goTo("/admin-masters")
        },

        {
            id: "career-managers",
            label: "Career Manager Management",
            icon: BriefcaseBusiness,
            onClick: () => goTo("/career-manager-management")
        },



        ...(isSuperAdmin
            ? [
                {
                    id: "admin-management",
                    label: "Admin Management",
                    icon: Shield,
                    onClick: () => goTo("/admin-management")
                },
                {
                    id: "coupons",
                    label: "Coupons & Offers",
                    icon: TicketPercent,
                    onClick: () => goTo("/admin-coupons")
                },

                {
                    id: "payment-history",
                    label: "Payment History",
                    icon: Receipt,
                    onClick: () => goTo("/payment-history")
                }
            ]
            : [])

    ];


    const adminAccountItems = [

        {
            id: "profile",
            label: "My Profile",
            icon: User,
            onClick: () => goTo("/admin-profile")
        }

    ];


    // CREATE ADMIN INPUT HANDLER

    const handleAdminInput = (e) => {

        const { name, value } = e.target;

        setAdminForm((prev) => ({
            ...prev,
            [name]: value
        }));

    };


    // CREATE NEW ADMIN

    const handleCreateAdmin = async (e) => {

        e.preventDefault();

        setAdminError("");
        setAdminSuccess("");

        if (
            !adminForm.name.trim() ||
            !adminForm.email.trim() ||
            !adminForm.password.trim()
        ) {

            setAdminError("Please fill in all fields.");
            return;

        }

        if (adminForm.password.length < 8) {

            setAdminError(
                "Password must contain at least 8 characters."
            );

            return;

        }

        try {

            setCreatingAdmin(true);

            const token = localStorage.getItem("access_token");

            const response = await API.post(
                "/admin/create-admin",
                {
                    name: adminForm.name.trim(),
                    email: adminForm.email.trim().toLowerCase(),
                    password: adminForm.password
                },
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            setAdminSuccess(
                response.data.message || "Admin created successfully."
            );

            setAdminForm({
                name: "",
                email: "",
                password: ""
            });

            fetchDashboardStats();

            const [coursesRes, enrollmentsRes, universitiesRes] = await Promise.allSettled([
                API.get("/admin/courses"),
                API.get("/admin/enrollments"),
                API.get("/admin/universities")
            ]);

            if (coursesRes.status === "fulfilled") {
                const list = coursesRes.value.data?.courses || coursesRes.value.data || [];
                setRecentCourses(Array.isArray(list) ? list : []);
            }

            if (enrollmentsRes.status === "fulfilled") {
                const list = enrollmentsRes.value.data?.enrollments || enrollmentsRes.value.data || [];
                setRecentEnrollments(Array.isArray(list) ? list : []);
            }

            if (universitiesRes.status === "fulfilled") {
                const list = universitiesRes.value.data?.universities || universitiesRes.value.data || [];
                setRecentUniversities(Array.isArray(list) ? list : []);
            }

        } catch (error) {

            console.error(
                "Create Admin Error:",
                error.response?.data || error
            );

            setAdminError(
                error.response?.data?.message ||
                error.response?.data?.error ||
                "Unable to create admin. Please try again."
            );

        } finally {

            setCreatingAdmin(false);

        }

    };

    // CREATE CAREER MANAGER
    const handleCreateCareerManager = async (e) => {
        e.preventDefault();

        setCreatingCareerManager(true);
        setCareerManagerSuccess("");
        setCareerManagerError("");

        try {
            const response = await API.post("/career-managers", {
                name: careerManagerForm.name,
                email: careerManagerForm.email,
                password: careerManagerForm.password
            });

            setCareerManagerSuccess(
                response.data.message || "Career Manager created successfully"
            );

            setCareerManagerForm({
                name: "",
                email: "",
                password: ""
            });

            const [coursesRes, enrollmentsRes, universitiesRes] = await Promise.allSettled([
                API.get("/admin/courses"),
                API.get("/admin/enrollments"),
                API.get("/admin/universities")
            ]);

            if (coursesRes.status === "fulfilled") {
                const list = coursesRes.value.data?.courses || coursesRes.value.data || [];
                setRecentCourses(Array.isArray(list) ? list : []);
            }

            if (enrollmentsRes.status === "fulfilled") {
                const list = enrollmentsRes.value.data?.enrollments || enrollmentsRes.value.data || [];
                setRecentEnrollments(Array.isArray(list) ? list : []);
            }

            if (universitiesRes.status === "fulfilled") {
                const list = universitiesRes.value.data?.universities || universitiesRes.value.data || [];
                setRecentUniversities(Array.isArray(list) ? list : []);
            }

        } catch (error) {
            setCareerManagerError(
                error.response?.data?.message ||
                "Failed to create Career Manager"
            );
        } finally {
            setCreatingCareerManager(false);
        }
    };


    // STATISTICS CARDS

    const statCards = [

        {
            title: "Total Students",
            value: stats.total_students,
            icon: Users,
            description: "Registered learners",
            color: "blue",
            path: "/admin-students"
        },

        {
            title: "Total Universities",
            value: stats.total_universities,
            icon: GraduationCap,
            description: "Registered university accounts",
            color: "green",
            path: "/admin-universities"
        },

        {
            title: "Total Courses",
            value: stats.total_courses,
            icon: BookOpen,
            description: "Available courses",
            color: "purple",
            path: "/admin-courses"
        },

        {
            title: "Total Lessons",
            value: stats.total_lessons,
            icon: GraduationCap,
            description: "Learning materials",
            color: "green",
            path: "/admin-lessons"
        },

        {
            title: "Total Enrollments",
            value: stats.total_enrollments,
            icon: ClipboardList,
            description: "Student registrations",
            color: "orange",
            path: "/admin-enrollments"
        }

    ];


    // SUPER ADMIN EXTRA STATISTICS

    if (isSuperAdmin) {

        statCards.push(

            {
                title: "Total Admins",
                value: stats.total_admins,
                icon: Shield,
                description: "Platform administrators",
                color: "blue",
                path: "/admin-management"
            },

            {
                title: "Total Partners",
                value: stats.total_partners,
                icon: Handshake,
                description: "Registered platform partners",
                color: "green",
                path: "/admin-partners"
            },

            {
                title: "Successful Payments",
                value: stats.successful_payments,
                icon: ClipboardList,
                description: "Completed transactions",
                color: "orange",
                path: "/admin-enrollments"
            },

            {
                title: "Total Revenue",
                value: stats.total_revenue,
                icon: TrendingUp,
                description: "Revenue from paid transactions",
                color: "purple",
                path: "/admin-enrollments",
                isCurrency: true
            }

        );

    }


    // RENDER

    return (

        <div className="admin-dashboard-layout">

            {/* SIDEBAR */}

            <DashboardSidebar
                title="EduTech Private Limited"
                menuItems={adminMenuItems}
                accountItems={adminAccountItems}
                userName={
                    isSuperAdmin
                        ? "Super Administrator"
                        : "Administrator"
                }
                userRole={
                    isSuperAdmin
                        ? "Super Admin"
                        : "Admin"
                }
                userIcon={ShieldCheck}
                sidebarOpen={sidebarOpen}
                setSidebarOpen={setSidebarOpen}
                onLogout={handleLogout}
                promoTitle="Grow with Smarttopia"
                promoDescription="Manage courses, students, and university partnerships."
                promoButtonText="Manage Courses"
                onPromoClick={() => goTo("/admin-courses")}
            />


            {/* MAIN CONTENT */}

            <main className="admin-main-content">

                {/* HEADER */}

                <DashboardHeader
                    breadcrumb="Administration / Overview"
                    title="Dashboard"
                    profileName={localStorage.getItem("user_name") || (isSuperAdmin ? "Super Administrator" : "Administrator")}
                    profileRole={
                        isSuperAdmin
                            ? "Super Admin"
                            : "Admin"
                    }
                    profileIcon={User}
                    onMenuClick={() => setSidebarOpen(true)}
                    searchQuery={searchQuery}
                    onSearchChange={setSearchQuery}
                />


                {/* PAGE BODY */}

                <div className="admin-dashboard-body">

                    {/* WELCOME ROW */}

                    <section className="admin-welcome-row">
                        <div>
                            <h1>
                                Welcome back, {localStorage.getItem("user_name") || (isSuperAdmin ? "Super Admin" : "Admin")} 👋
                            </h1>
                            <p>
                                Smarttopia EduTech Private Limited – Platform Administration
                            </p>
                        </div>

                        <div className="admin-date-select">
                            <Calendar size={15} />
                            <select
                                value={dateRange}
                                onChange={(e) => setDateRange(e.target.value)}
                                aria-label="Select date range"
                            >
                                <option value="7d">Last 7 Days</option>
                                <option value="30d">Last 30 Days</option>
                                <option value="90d">Last 90 Days</option>
                                <option value="all">All Time</option>
                            </select>
                        </div>
                    </section>


                    {/* STATISTICS CARDS */}

                    <section className="admin-stats-grid">
                        {[
                            {
                                title: "Universities",
                                value: stats.total_universities,
                                description: "Partner Universities",
                                icon: Building2,
                                color: "blue",
                                path: "/admin-universities"
                            },
                            {
                                title: "Courses",
                                value: stats.total_courses,
                                description: "Total Courses on Platform",
                                icon: BookOpen,
                                color: "green",
                                path: "/admin-courses"
                            },
                            {
                                title: "Students",
                                value: stats.total_students,
                                description: "Total Registered Learners",
                                icon: Users,
                                color: "purple",
                                path: "/admin-students"
                            },
                            {
                                title: "Instructors",
                                value: stats.total_instructors ?? stats.total_partners ?? 0,
                                description: "University & Industry Faculty",
                                icon: GraduationCap,
                                color: "orange",
                                path: "/admin-partners"
                            }
                        ].map((card, index) => {
                            const Icon = card.icon;
                            return (
                                <div
                                    className={`admin-stat-card ${card.color}`}
                                    key={index}
                                    onClick={() => card.path && goTo(card.path)}
                                    role={card.path ? "button" : undefined}
                                    tabIndex={card.path ? 0 : -1}
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter" && card.path) {
                                            goTo(card.path);
                                        }
                                    }}
                                >
                                    <div className="admin-stat-icon">
                                        <Icon size={22} />
                                    </div>

                                    <div className="admin-stat-body">
                                        <h3>{card.title}</h3>
                                        <div className="admin-stat-number">
                                            {loading
                                                ? "..."
                                                : Number(card.value || 0).toLocaleString("en-IN")
                                            }
                                        </div>
                                        <p>{card.description}</p>
                                    </div>
                                </div>
                            );
                        })}
                    </section>


                    {/* 3-COLUMN ANALYTICS & QUICK ACTIONS */}

                    {(() => {
                        const monthMap = {};
                        recentEnrollments.forEach((en) => {
                            const rawDate = en.enrolled_at || en.created_at;
                            const d = rawDate ? new Date(rawDate) : null;
                            const label = d && !Number.isNaN(d.getTime())
                                ? d.toLocaleString("en-US", { month: "short" })
                                : "Current";
                            monthMap[label] = (monthMap[label] || 0) + 1;
                        });
                        const trendData = Object.entries(monthMap).map(([month, enrollments]) => ({
                            month,
                            enrollments
                        }));

                        const catMap = {};
                        recentCourses.forEach((c) => {
                            const cat = c.category || "General";
                            catMap[cat] = (catMap[cat] || 0) + 1;
                        });
                        const totalCoursesCount = recentCourses.length || stats.total_courses || 0;
                        const palette = ["#166ef3", "#22c55e", "#9333ea", "#facc15", "#94a3b8"];
                        const distData = Object.entries(catMap).map(([name, count], idx) => ({
                            name,
                            value: count,
                            pct: totalCoursesCount > 0 ? Math.round((count / totalCoursesCount) * 100) : 0,
                            color: palette[idx % palette.length]
                        }));

                        return (
                            <section className="admin-analytics-3col">
                                {/* A. Enrollments Trend */}
                                <div className="admin-card">
                                    <div className="admin-card-header">
                                        <h2 className="admin-card-title">Enrollments Trend</h2>
                                    </div>

                                    {trendData.length === 0 ? (
                                        <div className="admin-empty-state">
                                            {loading ? "Loading enrollment trend..." : "No enrollment history available."}
                                        </div>
                                    ) : (
                                        <div style={{ width: "100%", height: 210 }}>
                                            <ResponsiveContainer width="100%" height="100%">
                                                <LineChart data={trendData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                                                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                                                    <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
                                                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
                                                    <Tooltip />
                                                    <Line
                                                        type="monotone"
                                                        dataKey="enrollments"
                                                        stroke="#166ef3"
                                                        strokeWidth={2.5}
                                                        dot={{ r: 4, fill: "#166ef3", strokeWidth: 2, stroke: "#ffffff" }}
                                                        activeDot={{ r: 6 }}
                                                    />
                                                </LineChart>
                                            </ResponsiveContainer>
                                        </div>
                                    )}
                                </div>

                                {/* B. Course Distribution */}
                                <div className="admin-card">
                                    <div className="admin-card-header">
                                        <h2 className="admin-card-title">Course Distribution</h2>
                                    </div>

                                    {distData.length === 0 ? (
                                        <div className="admin-empty-state">
                                            {loading ? "Loading distribution..." : "No course categories available."}
                                        </div>
                                    ) : (
                                        <div className="admin-donut-wrap">
                                            <div className="admin-donut-chart-box">
                                                <ResponsiveContainer width="100%" height="100%">
                                                    <PieChart>
                                                        <Pie
                                                            data={distData}
                                                            dataKey="value"
                                                            nameKey="name"
                                                            cx="50%"
                                                            cy="50%"
                                                            innerRadius={48}
                                                            outerRadius={72}
                                                            paddingAngle={2}
                                                        >
                                                            {distData.map((entry, idx) => (
                                                                <Cell key={idx} fill={entry.color} />
                                                            ))}
                                                        </Pie>
                                                        <Tooltip />
                                                    </PieChart>
                                                </ResponsiveContainer>
                                                <div className="admin-donut-center">
                                                    <strong>{totalCoursesCount}</strong>
                                                    <span>Courses</span>
                                                </div>
                                            </div>

                                            <div className="admin-donut-legend">
                                                {distData.slice(0, 5).map((item, idx) => (
                                                    <div className="admin-legend-row" key={idx}>
                                                        <div className="admin-legend-left">
                                                            <span className="admin-legend-dot" style={{ background: item.color }} />
                                                            <span className="admin-legend-name">{item.name}</span>
                                                        </div>
                                                        <span className="admin-legend-pct">{item.pct}%</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* C. Quick Actions */}
                                <div className="admin-card">
                                    <div className="admin-card-header">
                                        <h2 className="admin-card-title">
                                            <Zap size={17} color="#166ef3" />
                                            <span>Quick Actions</span>
                                        </h2>
                                    </div>

                                    <div className="admin-quick-actions-list">
                                        <button
                                            type="button"
                                            className="admin-quick-btn primary"
                                            onClick={() => goTo("/admin-universities")}
                                        >
                                            <Building2 size={16} />
                                            <span>Add University</span>
                                        </button>

                                        <button
                                            type="button"
                                            className="admin-quick-btn"
                                            onClick={() => goTo("/admin-courses")}
                                        >
                                            <Plus size={16} />
                                            <span>Create New Course</span>
                                        </button>

                                        <button
                                            type="button"
                                            className="admin-quick-btn"
                                            onClick={() => isSuperAdmin ? setShowCreateAdmin(true) : goTo("/admin-students")}
                                        >
                                            <UserPlus size={16} />
                                            <span>Invite Instructor</span>
                                        </button>

                                        <button
                                            type="button"
                                            className="admin-quick-btn"
                                            onClick={() => goTo("/admin-partners")}
                                        >
                                            <Handshake size={16} />
                                            <span>Create Partnership</span>
                                        </button>
                                    </div>
                                </div>
                            </section>
                        );
                    })()}


                    {/* SUPER ADMIN ANALYTICS (PRESERVED) */}

                    {isSuperAdmin && (
                        <div className="admin-analytics-stack">
                            <RevenueAnalytics />
                            <UniversityAnalytics />
                        </div>
                    )}


                    {/* BOTTOM GRID: RECENT UNIVERSITIES & RECENT COURSES */}

                    <section className="admin-tables-grid">
                        <div className="admin-card">
                            <div className="admin-card-header">
                                <h2 className="admin-card-title">Recent Universities</h2>
                                <button
                                    type="button"
                                    className="admin-view-all-btn"
                                    onClick={() => goTo("/admin-universities")}
                                >
                                    <span>View All</span>
                                    <ArrowUpRight size={15} />
                                </button>
                            </div>

                            <div className="admin-table-wrap">
                                {recentUniversities.length === 0 ? (
                                    <div className="admin-empty-state">
                                        {loading ? "Loading universities..." : "No universities found."}
                                    </div>
                                ) : (
                                    <table className="admin-data-table">
                                        <thead>
                                            <tr>
                                                <th>University</th>
                                                <th>Country</th>
                                                <th>Courses</th>
                                                <th>Status</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {recentUniversities
                                                .filter((u) =>
                                                    !searchQuery.trim() ||
                                                    (u.name || u.university_name || "").toLowerCase().includes(searchQuery.toLowerCase())
                                                )
                                                .slice(0, 5)
                                                .map((uni, idx) => (
                                                    <tr key={uni.id || idx}>
                                                        <td><strong>{uni.name || uni.university_name || "University"}</strong></td>
                                                        <td>{uni.country || uni.location || "—"}</td>
                                                        <td>{uni.courses_count ?? uni.total_courses ?? "—"}</td>
                                                        <td>
                                                            <span className="admin-status-pill">
                                                                {uni.status || "Active"}
                                                            </span>
                                                        </td>
                                                    </tr>
                                                ))}
                                        </tbody>
                                    </table>
                                )}
                            </div>
                        </div>

                        <div className="admin-card">
                            <div className="admin-card-header">
                                <h2 className="admin-card-title">Recent Courses</h2>
                                <button
                                    type="button"
                                    className="admin-view-all-btn"
                                    onClick={() => goTo("/admin-courses")}
                                >
                                    <span>View All</span>
                                    <ArrowUpRight size={15} />
                                </button>
                            </div>

                            <div className="admin-table-wrap">
                                {recentCourses.length === 0 ? (
                                    <div className="admin-empty-state">
                                        {loading ? "Loading courses..." : "No courses found."}
                                    </div>
                                ) : (
                                    <table className="admin-data-table">
                                        <thead>
                                            <tr>
                                                <th>Course</th>
                                                <th>University</th>
                                                <th>Enrollments</th>
                                                <th>Status</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {recentCourses
                                                .filter((c) =>
                                                    !searchQuery.trim() ||
                                                    (c.title || c.name || "").toLowerCase().includes(searchQuery.toLowerCase())
                                                )
                                                .slice(0, 5)
                                                .map((course, idx) => (
                                                    <tr key={course.id || idx}>
                                                        <td><strong>{course.title || course.name || "Untitled Course"}</strong></td>
                                                        <td>{course.university_name || course.university || "Smarttopia"}</td>
                                                        <td>{course.enrollments_count ?? course.total_enrollments ?? "—"}</td>
                                                        <td>
                                                            <span className="admin-status-pill">
                                                                {course.status || "Published"}
                                                            </span>
                                                        </td>
                                                    </tr>
                                                ))}
                                        </tbody>
                                    </table>
                                )}
                            </div>
                        </div>
                    </section>


                    {/* SUPER ADMIN - CREATE ADMIN */}

                    {isSuperAdmin && (

                        <section className="create-admin-section">

                            <div className="create-admin-heading">

                                <UserPlus size={30} />

                                <div>
                                    <h2>Create New Admin</h2>

                                    <p>
                                        Add a new administrator to the Smarttopia platform.
                                    </p>
                                </div>

                            </div>


                            {adminSuccess && (
                                <div className="super-success">
                                    {adminSuccess}
                                </div>
                            )}


                            {adminError && (
                                <div className="super-error">
                                    {adminError}
                                </div>
                            )}


                            <form onSubmit={handleCreateAdmin}>

                                <label htmlFor="new-admin-name">
                                    Admin Name
                                </label>

                                <input
                                    id="new-admin-name"
                                    type="text"
                                    name="name"
                                    placeholder="Enter admin name"
                                    value={adminForm.name}
                                    onChange={handleAdminInput}
                                    required
                                />


                                <label htmlFor="new-admin-email">
                                    Email Address
                                </label>

                                <input
                                    id="new-admin-email"
                                    type="email"
                                    name="email"
                                    placeholder="Enter admin email"
                                    value={adminForm.email}
                                    onChange={handleAdminInput}
                                    required
                                />


                                <label htmlFor="new-admin-password">
                                    Password
                                </label>

                                <input
                                    id="new-admin-password"
                                    type="password"
                                    name="password"
                                    placeholder="Enter password (minimum 8 characters)"
                                    value={adminForm.password}
                                    onChange={handleAdminInput}
                                    minLength={8}
                                    required
                                />


                                <button
                                    type="submit"
                                    disabled={creatingAdmin}
                                >
                                    {creatingAdmin ? (
                                        <>
                                            <LoaderCircle
                                                size={18}
                                                className="admin-loading-icon"
                                            />
                                            Creating Admin...
                                        </>
                                    ) : (
                                        <>
                                            <Plus size={18} />
                                            Create Admin
                                        </>
                                    )}
                                </button>

                            </form>

                        </section>

                    )}



                    {/* FOOTER */}

                    <footer className="admin-dashboard-footer">

                        <span>
                            © 2026 Smarttopia EduTech. All rights reserved.
                        </span>

                        <span>
                            Built for better learning.
                        </span>

                    </footer>

                </div>

            </main>

        </div>

    );

}

export default AdminDashboard;