import React, { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";

import {
    ArrowLeft,
    BookOpen,
    ChartNoAxesColumnIncreasing,
    GraduationCap,
    CheckCircle,
    PlayCircle,
    Target,
    ArrowRight,
    TrendingUp,
    Award
} from "lucide-react";

import API from "../services/api";
import "./MyProgress.css";

function MyProgress() {

    const navigate = useNavigate();

    const [courses, setCourses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        fetchProgress();
    }, []);

    // FETCH COURSE PROGRESS
    const fetchProgress = async () => {

        const token = localStorage.getItem("access_token");

        if (!token) {
            navigate("/login");
            return;
        }

        try {

            const response = await API.get("/my-course-progress", {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            setCourses(response.data.courses || []);

        } catch (err) {

            console.error("Progress Error:", err);

            if (err.response?.status === 401) {

                localStorage.removeItem("access_token");
                localStorage.removeItem("user_role");
                localStorage.removeItem("user_id");
                localStorage.removeItem("user_name");

                navigate("/login");

            } else {

                setError(
                    err.response?.data?.message ||
                    "Unable to load your progress."
                );

            }

        } finally {

            setLoading(false);

        }

    };

    // CALCULATE STATISTICS

    const completedCourses = courses.filter(
        course => Number(course.progress_percentage) >= 100
    ).length;

    const totalCompletedLessons = courses.reduce(
        (total, course) =>
            total + (Number(course.completed_lessons) || 0),
        0
    );

    const totalLessons = courses.reduce(
        (total, course) =>
            total + (Number(course.total_lessons) || 0),
        0
    );

    // Calculate overall progress based on total lessons
    const averageProgress = totalLessons > 0
        ? Math.round((totalCompletedLessons / totalLessons) * 100)
        : 0;



    // LOADING
    if (loading) {

        return (

            <div className="progress-loading">

                <div className="progress-loader"></div>

                <h3>Loading Your Progress...</h3>

                <p>Preparing your learning statistics.</p>

            </div>

        );

    }

    return (

        <div className="my-progress-page">

            {/* HEADER */}

            <header className="progress-header">

                <div className="progress-header-top">

                    <Link to="/dashboard" className="back-link">
                        <ArrowLeft size={19} />
                        Dashboard
                    </Link>

                    <div className="progress-brand">
                        <GraduationCap size={25} />
                        <span>Smarttopia</span>
                    </div>

                </div>

                <div className="progress-heading-content">

                    <span className="progress-eyebrow">
                        YOUR LEARNING JOURNEY
                    </span>

                    <h1>My Learning Progress</h1>

                    <p>
                        Track your achievements, monitor your progress,
                        and keep moving towards your learning goals.
                    </p>

                </div>

            </header>

            {/* MAIN CONTENT */}

            <main className="progress-main">

                {/* ERROR */}

                {error && (

                    <div className="progress-error">
                        {error}
                    </div>

                )}

                {!error && (

                    <>

                        {/* SUMMARY CARDS */}

                        <section className="progress-summary-grid">

                            <div className="progress-summary-card">

                                <div className="summary-icon summary-blue">
                                    <BookOpen size={24} />
                                </div>

                                <div>
                                    <h2>{courses.length}</h2>
                                    <p>Enrolled Courses</p>
                                </div>

                            </div>

                            <div className="progress-summary-card">

                                <div className="summary-icon summary-green">
                                    <CheckCircle size={24} />
                                </div>

                                <div>
                                    <h2>{completedCourses}</h2>
                                    <p>Completed Courses</p>
                                </div>

                            </div>

                            <div className="progress-summary-card">

                                <div className="summary-icon summary-purple">
                                    <PlayCircle size={24} />
                                </div>

                                <div>
                                    <h2>{totalCompletedLessons}</h2>
                                    <p>Completed Lessons</p>
                                </div>

                            </div>

                            <div className="progress-summary-card">

                                <div className="summary-icon summary-orange">
                                    <Target size={24} />
                                </div>

                                <div>
                                    <h2>{averageProgress}%</h2>
                                    <p>Average Progress</p>
                                </div>

                            </div>

                        </section>

                        {/* OVERALL PROGRESS */}

                        {courses.length > 0 && (

                            <section className="overall-progress-card">

                                <div className="overall-progress-content">

                                    <div>

                                        <span>YOUR OVERALL PERFORMANCE</span>

                                        <h2>
                                            Keep up the great work!
                                        </h2>

                                        <p>
                                            You have completed {totalCompletedLessons}
                                            {" "}out of {totalLessons} lessons
                                            across your enrolled courses.
                                        </p>

                                    </div>

                                    <div className="overall-progress-circle">

                                        <div className="overall-circle-inner">

                                            <strong>{averageProgress}%</strong>

                                            <span>Average</span>

                                        </div>

                                    </div>

                                </div>

                                <div className="overall-progress-track">

                                    <div
                                        className="overall-progress-fill"
                                        style={{
                                            width: `${averageProgress}%`
                                        }}
                                    ></div>

                                </div>

                            </section>

                        )}

                        {/* COURSE PROGRESS */}

                        <section className="progress-course-section">

                            <div className="progress-section-heading">

                                <div>

                                    <span>YOUR COURSES</span>

                                    <h2>Course Progress</h2>

                                    <p>
                                        Monitor your progress in each enrolled course.
                                    </p>

                                </div>

                                <div className="progress-course-count">
                                    {courses.length} Courses
                                </div>

                            </div>

                            {/* EMPTY STATE */}

                            {courses.length === 0 ? (

                                <div className="progress-empty">

                                    <div className="progress-empty-icon">
                                        <BookOpen size={40} />
                                    </div>

                                    <h3>No Progress Available</h3>

                                    <p>
                                        You haven't enrolled in any courses yet.
                                        Explore courses and start learning today.
                                    </p>

                                    <button
                                        onClick={() => navigate("/courses")}
                                    >
                                        Browse Courses
                                        <ArrowRight size={17} />
                                    </button>

                                </div>

                            ) : (

                                <div className="progress-course-list">

                                    {courses.map((course) => {

                                        const percentage = Math.min(
                                            100,
                                            Math.max(
                                                0,
                                                Number(course.progress_percentage) || 0
                                            )
                                        );

                                        const completed = Number(
                                            course.completed_lessons
                                        ) || 0;

                                        const total = Number(
                                            course.total_lessons
                                        ) || 0;

                                        const isCompleted = percentage >= 100;

                                        return (

                                            <div
                                                className="progress-course-card"
                                                key={course.course_id}
                                            >

                                                {/* COURSE HEADER */}

                                                <div className="progress-course-top">

                                                    <div className="progress-course-icon">
                                                        <BookOpen size={25} />
                                                    </div>

                                                    <span
                                                        className={
                                                            isCompleted
                                                                ? "progress-status completed"
                                                                : "progress-status in-progress"
                                                        }
                                                    >

                                                        {isCompleted
                                                            ? "Completed"
                                                            : "In Progress"}

                                                    </span>

                                                </div>

                                                {/* COURSE INFO */}

                                                <div className="progress-course-info">

                                                    <h3>{course.course_name}</h3>

                                                    <p>
                                                        Track your learning
                                                        and complete the remaining lessons.
                                                    </p>

                                                </div>

                                                {/* PROGRESS */}

                                                <div className="progress-percentage-row">

                                                    <span>Course Completion</span>

                                                    <strong>{percentage}%</strong>

                                                </div>

                                                <div className="progress-track">

                                                    <div
                                                        className="progress-indicator"
                                                        style={{
                                                            width: `${percentage}%`
                                                        }}
                                                    ></div>

                                                </div>

                                                {/* LESSON DETAILS */}

                                                <div className="progress-details">

                                                    <div>

                                                        <CheckCircle size={16} />

                                                        <span>
                                                            {completed} Completed
                                                        </span>

                                                    </div>

                                                    <div>

                                                        <BookOpen size={16} />

                                                        <span>
                                                            {total} Total Lessons
                                                        </span>

                                                    </div>

                                                </div>

                                                {/* ACTION */}

                                                <button
                                                    className="progress-continue-btn"
                                                    onClick={() =>
                                                        navigate(
                                                            `/courses/${course.course_id}/lessons`
                                                        )
                                                    }
                                                >

                                                    {isCompleted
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

                        {/* MOTIVATION CARD */}

                        {courses.length > 0 && (

                            <section className="progress-motivation">

                                <div className="motivation-icon">
                                    <TrendingUp size={25} />
                                </div>

                                <div>

                                    <h3>Every lesson brings you closer to success!</h3>

                                    <p>
                                        Stay consistent, complete your lessons,
                                        and celebrate every achievement.
                                    </p>

                                </div>

                                <Award
                                    size={32}
                                    className="motivation-decoration"
                                />

                            </section>

                        )}

                    </>

                )}

                {/* FOOTER */}

                <footer className="progress-footer">

                    <span>
                        © 2026 Smarttopia EduTech. All rights reserved.
                    </span>

                    <Link to="/dashboard">
                        Back to Dashboard
                    </Link>

                </footer>

            </main>

        </div>

    );

}

export default MyProgress;