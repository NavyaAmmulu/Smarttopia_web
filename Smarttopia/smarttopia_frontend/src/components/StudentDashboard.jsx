import React, { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";

import {
    BookOpen,
    GraduationCap,
    LogOut,
    User,
    Users,
    LayoutDashboard,
    Award,
    Menu,
    X,
    Bell,
    Search,
    PlayCircle,
    ArrowRight,
    Target,
    TrendingUp,
    Sparkles,
    ChartNoAxesColumnIncreasing,
    Settings,
    Receipt
} from "lucide-react";

import API from "../services/api";
import "./Dashboard.css";


function StudentDashboard() {

    const navigate = useNavigate();

    const [profile, setProfile] = useState(null);
    const [enrollments, setEnrollments] = useState([]);
    const [progress, setProgress] = useState([]);
    const [completedLessons, setCompletedLessons] = useState(0);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [searchTerm, setSearchTerm] = useState("");
    const [sidebarOpen, setSidebarOpen] = useState(false);


    // FETCH DASHBOARD DATA

    useEffect(() => {
        fetchDashboardData();
    }, []);


    const fetchDashboardData = async () => {

        const token = localStorage.getItem("access_token");

        if (!token) {
            navigate("/login");
            return;
        }

        const config = {
            headers: {
                Authorization: `Bearer ${token}`
            }
        };

        try {

            const [
                profileRes,
                enrollmentRes,
                progressRes,
                courseProgressRes
            ] = await Promise.all([

                API.get("/profile", config),

                API.get("/my-enrollments", config),

                API.get("/my-progress", config),

                API.get("/my-course-progress", config)

            ]);

            setProfile(profileRes.data);

            setEnrollments(
                enrollmentRes.data.enrollments || []
            );

            setCompletedLessons(
                progressRes.data.total_completed_lessons || 0
            );

            setProgress(
                courseProgressRes.data.courses || []
            );

        } catch (err) {

            console.error("Dashboard Error:", err);

            if (err.response?.status === 401) {

                localStorage.removeItem("access_token");
                localStorage.removeItem("user_role");
                localStorage.removeItem("user_id");
                localStorage.removeItem("user_name");

                navigate("/login");

            } else {

                setError("Unable to load dashboard data.");

            }

        } finally {

            setLoading(false);

        }

    };


    // LOGOUT

    const handleLogout = () => {

        localStorage.removeItem("access_token");
        localStorage.removeItem("user_role");
        localStorage.removeItem("user_id");
        localStorage.removeItem("user_name");

        navigate("/login");

    };


    // CONTINUE LEARNING

    const handleContinueLearning = (courseId) => {

        navigate(`/courses/${courseId}/lessons`);

    };


    // CLOSE MOBILE SIDEBAR

    const closeSidebar = () => {
        setSidebarOpen(false);
    };


    // LOADING

    if (loading) {

        return (

            <div className="dashboard-loading">

                <div className="dashboard-loader"></div>

                <h3>Loading your learning dashboard...</h3>

                <p>Please wait a moment.</p>

            </div>

        );

    }


    // ERROR

    if (error) {

        return (

            <div className="dashboard-error">

                <BookOpen size={45} />

                <h2>Something went wrong</h2>

                <p>{error}</p>

                <button onClick={() => window.location.reload()}>
                    Try Again
                </button>

            </div>

        );

    }


    // STATISTICS

    const completedCourses = progress.filter(
        course => Number(course.progress_percentage) >= 100
    ).length;


    const filteredEnrollments = enrollments.filter(course =>

        course.course_name
            ?.toLowerCase()
            .includes(searchTerm.toLowerCase())

    );


    const studentName = profile?.name || "Student";

    const firstName = studentName.split(" ")[0];


    return (

        <div className="dashboard-container">

            {/* MOBILE OVERLAY */}

            {sidebarOpen && (

                <div
                    className="dashboard-overlay"
                    onClick={closeSidebar}
                ></div>

            )}


            {/* SIDEBAR */}

            <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>

                <div className="dashboard-sidebar-top">

                    <Link to="/" className="dashboard-logo">

                        <div className="dashboard-logo-icon">
                            <GraduationCap size={27} />
                        </div>

                        <span>Smarttopia</span>

                    </Link>


                    <button
                        className="sidebar-close-btn"
                        onClick={closeSidebar}
                    >
                        <X size={22} />
                    </button>

                </div>


                <p className="sidebar-heading">LEARNING MENU</p>


                <nav className="sidebar-nav">

                    <Link
                        to="/dashboard"
                        className="sidebar-link active"
                        onClick={closeSidebar}
                    >
                        <LayoutDashboard size={20} />
                        <span>Dashboard</span>
                    </Link>


                    <Link
                        to="/dashboard#my-courses"
                        className="sidebar-link"
                        onClick={closeSidebar}
                    >
                        <BookOpen size={20} />
                        <span>My Courses</span>
                    </Link>

                    <Link
                        to="/community"
                        className="sidebar-link"
                        onClick={closeSidebar}
                    >
                        <Users size={20} />
                        <span>Community</span>
                    </Link>

                    <Link
                        to="/student-masters"
                        className="sidebar-link"
                        onClick={closeSidebar}
                    >
                        <GraduationCap size={20} />
                        <span>Global Degree</span>
                    </Link>

                    <Link
                        to="/student-degree-documents"
                        className="sidebar-link"
                        onClick={closeSidebar}
                    >
                        <BookOpen size={20} />
                        <span>My Documents</span>
                    </Link>

                    <Link
                        to="/student-pre-departure"
                        className="sidebar-link"
                        onClick={closeSidebar}
                    >
                        <Award size={20} />
                        <span>Pre-Departure</span>
                    </Link>


                    <Link
                        to="/courses"
                        className="sidebar-link"
                        onClick={closeSidebar}
                    >
                        <GraduationCap size={20} />
                        <span>Browse Courses</span>
                    </Link>


                    <Link
                        to="/my-progress"
                        className="sidebar-link"
                        onClick={closeSidebar}
                    >
                        <ChartNoAxesColumnIncreasing size={20} />
                        <span>My Progress</span>
                    </Link>


                    <Link
                        to="/my-certificates"
                        className="sidebar-link"
                        onClick={closeSidebar}
                    >
                        <Award size={20} />
                        <span>My Certificates</span>
                    </Link>

                                        <Link
                        to="/payment-history"
                        className="sidebar-link"
                        onClick={closeSidebar}
                    >
                        <Receipt size={20} />
                        <span>Payment History</span>
                    </Link>


                    <Link
                        to="/profile"
                        className="sidebar-link"
                        onClick={closeSidebar}
                    >
                        <User size={20} />
                        <span>My Profile</span>
                    </Link>

                </nav>


                <div className="sidebar-bottom">

                    <p className="sidebar-heading">PREFERENCES</p>


                    <Link
                        to="/settings"
                        className="sidebar-link"
                        onClick={closeSidebar}
                    >
                        <Settings size={20} />
                        <span>Settings</span>
                    </Link>


                    <button
                        className="sidebar-link logout-btn"
                        onClick={handleLogout}
                    >
                        <LogOut size={20} />
                        <span>Logout</span>
                    </button>


                    <div className="sidebar-user-card">

                        <div className="sidebar-user-avatar">
                            {studentName.charAt(0).toUpperCase()}
                        </div>

                        <div>
                            <h4>{studentName}</h4>
                            <span>Student Account</span>
                        </div>

                    </div>

                </div>

            </aside>


            {/* MAIN CONTENT */}

            <main className="dashboard-main">

                {/* HEADER */}

                <header className="dashboard-header">

                    <div className="dashboard-header-left">

                        <button
                            className="mobile-menu-btn"
                            onClick={() => setSidebarOpen(true)}
                        >
                            <Menu size={23} />
                        </button>

                        <div>

                            <span className="dashboard-welcome-label">
                                STUDENT DASHBOARD
                            </span>

                            <h2>
                                Welcome back, {firstName}!
                            </h2>

                            <p>
                                Continue learning and achieve your goals.
                            </p>

                        </div>

                    </div>


                    <div className="header-actions">

                        <button
                            className="notification-btn"
                            title="Notifications"
                        >
                            <Bell size={21} />
                        </button>

                        <div className="profile-avatar">
                            {studentName.charAt(0).toUpperCase()}
                        </div>

                    </div>

                </header>


                {/* WELCOME BANNER */}

                <section className="dashboard-banner">

                    <div className="dashboard-banner-content">

                        <div className="banner-tag">
                            <Sparkles size={15} />
                            YOUR LEARNING SPACE
                        </div>

                        <h1>
                            Keep learning.
                            <br />
                            Keep growing.
                        </h1>

                        <p>
                            Every lesson takes you one step closer
                            to your career goals. Continue where you left off.
                        </p>

                        <button
                            onClick={() => navigate("/courses")}
                            className="banner-button"
                        >
                            Explore Courses
                            <ArrowRight size={17} />
                        </button>

                    </div>


                    <div className="dashboard-banner-decoration">
                        <GraduationCap size={190} />
                    </div>

                </section>


                {/* SEARCH */}

                <div className="dashboard-search-wrapper">

                    <div className="dashboard-search">

                        <Search size={20} />

                        <input
                            type="text"
                            placeholder="Search your enrolled courses..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />


                        {searchTerm && (

                            <button
                                onClick={() => setSearchTerm("")}
                            >
                                <X size={17} />
                            </button>

                        )}

                    </div>

                </div>


                {/* STATISTICS */}

                <section className="dashboard-stats">

                    <div
                        className="dashboard-stat-card stat-blue clickable-card"
                        onClick={() => navigate("/dashboard#my-courses")}
                    >

                        <div className="stat-icon">
                            <BookOpen size={23} />
                        </div>

                        <div>
                            <h3>{enrollments.length}</h3>
                            <p>Enrolled Courses</p>
                        </div>

                        <ArrowRight className="stat-arrow" size={19} />

                    </div>


                    <div
                        className="dashboard-stat-card stat-green clickable-card"
                        onClick={() => navigate("/my-progress")}
                    >

                        <div className="stat-icon">
                            <GraduationCap size={23} />
                        </div>

                        <div>
                            <h3>{completedCourses}</h3>
                            <p>Completed Courses</p>
                        </div>

                        <ArrowRight className="stat-arrow" size={19} />

                    </div>


                    <div
                        className="dashboard-stat-card stat-purple clickable-card"
                        onClick={() => navigate("/my-progress")}
                    >

                        <div className="stat-icon">
                            <PlayCircle size={23} />
                        </div>

                        <div>
                            <h3>{completedLessons}</h3>
                            <p>Completed Lessons</p>
                        </div>

                        <ArrowRight className="stat-arrow" size={19} />

                    </div>

                </section>


                {/* MY COURSES */}

                <section
                    className="my-courses-section"
                    id="my-courses"
                >

                    <div className="section-heading">

                        <div>

                            <span>YOUR LEARNING</span>

                            <h2>My Courses</h2>

                            <p>
                                Pick up right where you left off.
                            </p>

                        </div>


                        <Link
                            to="/courses"
                            className="view-all-courses"
                        >
                            Explore More
                            <ArrowRight size={17} />
                        </Link>

                    </div>


                    {/* EMPTY COURSES */}

                    {enrollments.length === 0 ? (

                        <div className="empty-courses">

                            <div className="empty-courses-icon">
                                <BookOpen size={38} />
                            </div>

                            <h3>Start Your Learning Journey</h3>

                            <p>
                                You haven't enrolled in any courses yet.
                                Explore our courses and begin learning today.
                            </p>

                            <button
                                onClick={() => navigate("/courses")}
                                className="continue-learning-btn"
                            >
                                Explore Courses
                                <ArrowRight size={17} />
                            </button>

                        </div>

                    ) : filteredEnrollments.length === 0 ? (

                        <div className="empty-courses">

                            <div className="empty-courses-icon">
                                <Search size={35} />
                            </div>

                            <h3>No Matching Courses</h3>

                            <p>
                                Try searching with another course name.
                            </p>

                        </div>

                    ) : (

                        <div className="enrolled-courses">

                            {filteredEnrollments.map(course => {

                                const courseProgress = progress.find(
                                    item =>
                                        String(item.course_id) ===
                                        String(course.course_id)
                                );


                                const percentage = Math.min(
                                    100,
                                    Math.max(
                                        0,
                                        Number(
                                            courseProgress?.progress_percentage || 0
                                        )
                                    )
                                );


                                return (

                                    <div
                                        className="enrolled-course-card"
                                        key={course.enrollment_id}
                                    >

                                        <div className="course-card-top">

                                            <div className="course-card-icon">
                                                <BookOpen size={26} />
                                            </div>

                                            <span className="course-status">
                                                {percentage >= 100
                                                    ? "Completed"
                                                    : "In Progress"}
                                            </span>

                                        </div>


                                        <h3>{course.course_name}</h3>


                                        <p className="course-card-description">
                                            Continue your learning journey
                                            and improve your skills.
                                        </p>


                                        <div className="course-progress-info">

                                            <span>Course Progress</span>

                                            <strong>{percentage}%</strong>

                                        </div>


                                        <div className="progress-bar">

                                            <div
                                                className="progress-fill"
                                                style={{
                                                    width: `${percentage}%`
                                                }}
                                            ></div>

                                        </div>


                                        <button
                                            className="continue-learning-btn"
                                            onClick={() =>
                                                handleContinueLearning(
                                                    course.course_id
                                                )
                                            }
                                        >

                                            {percentage >= 100
                                                ? "Review Course"
                                                : "Continue Learning"}

                                            <ArrowRight size={17} />

                                        </button>

                                    </div>

                                );

                            })}

                        </div>

                    )}

                </section>


                {/* LEARNING TIPS */}

                <section className="dashboard-learning-tip">

                    <div className="learning-tip-icon">
                        <Target size={25} />
                    </div>

                    <div>

                        <h3>Keep your learning momentum going!</h3>

                        <p>
                            Set aside a little time each day to complete
                            lessons and make steady progress.
                        </p>

                    </div>

                    <TrendingUp size={28} className="learning-tip-arrow" />

                </section>


                {/* FOOTER */}

                <footer className="dashboard-footer">

                    <p>
                        © 2026 Smarttopia EduTech. All rights reserved.
                    </p>

                    <span>
                        Learn. Grow. Achieve.
                    </span>

                </footer>

            </main>

        </div>

    );

}

export default StudentDashboard;