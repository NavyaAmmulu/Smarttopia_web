import React, { useEffect, useState } from "react";

import {
    ResponsiveContainer,
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip
} from "recharts";

import {
    GraduationCap,
    ShieldCheck,
    UserPlus,
    BookOpen,
    TrendingUp
} from "lucide-react";

import API from "../../services/api";
import "./UniversityAnalytics.css";

function UniversityAnalytics() {

    const currentDate = new Date();

    const [universityData, setUniversityData] = useState([]);
    const [universityLoading, setUniversityLoading] = useState(false);
    const [universityError, setUniversityError] = useState("");

    const [universityPeriod, setUniversityPeriod] = useState("year");

    const [universityMonth, setUniversityMonth] = useState(
        currentDate.getMonth() + 1
    );

    const [universityYear, setUniversityYear] = useState(
        currentDate.getFullYear()
    );

    // UNIVERSITY DROPDOWN
    const [universities, setUniversities] = useState([]);
    const [selectedUniversityId, setSelectedUniversityId] = useState("");

    // COURSE DROPDOWN
    const [courses, setCourses] = useState([]);
    const [selectedCourseId, setSelectedCourseId] = useState("");
    const [coursesLoading, setCoursesLoading] = useState(false);

    const [universitySummary, setUniversitySummary] = useState({
        total_universities: 0,
        active_universities: 0,
        period_registrations: 0,
        total_courses: 0,
        period_courses: 0
    });

    // =====================================
    // FETCH ALL UNIVERSITIES
    // =====================================

    const fetchUniversities = async () => {

        try {

            const response = await API.get(
                "/super-admin/university-analytics/universities"
            );

            setUniversities(
                response.data.universities || []
            );

        } catch (error) {

            console.error(
                "University Dropdown Error:",
                error.response?.data || error
            );

        }

    };

    // =====================================
    // FETCH COURSES
    // =====================================

    const fetchCourses = async (universityId = "") => {

        try {

            setCoursesLoading(true);

            const response = await API.get(
                "/super-admin/university-analytics/courses",
                {
                    params: universityId
                        ? { university_id: universityId }
                        : {}
                }
            );

            setCourses(response.data.courses || []);

        } catch (error) {

            console.error(
                "Course Dropdown Error:",
                error.response?.data || error
            );

            setCourses([]);

        } finally {

            setCoursesLoading(false);

        }

    };

    // =====================================
    // FETCH UNIVERSITY ANALYTICS
    // =====================================

    const fetchUniversityAnalytics = async (
        period = universityPeriod,
        month = universityMonth,
        year = universityYear,
        universityId = selectedUniversityId,
        courseId = selectedCourseId
    ) => {

        try {

            setUniversityLoading(true);
            setUniversityError("");

            const params = {
                period,
                month,
                year
            };

            if (universityId) {
                params.university_id = universityId;
            }

            if (courseId) {
                params.course_id = courseId;
            }

            const response = await API.get(
                "/super-admin/university-analytics",
                { params }
            );

            const data = response.data;

            setUniversityData(data.chart_data || []);

            setUniversitySummary({
                total_universities:
                    data.summary?.total_universities || 0,

                active_universities:
                    data.summary?.active_universities || 0,

                period_registrations:
                    data.summary?.period_registrations || 0,

                total_courses:
                    data.summary?.total_courses || 0,

                period_courses:
                    data.summary?.period_courses || 0
            });

        } catch (error) {

            console.error(
                "University Analytics Error:",
                error.response?.data || error
            );

            setUniversityError(
                error.response?.data?.message ||
                "Unable to load university analytics."
            );

        } finally {

            setUniversityLoading(false);

        }

    };

    // =====================================
    // INITIAL API CALLS
    // =====================================

    useEffect(() => {

        fetchUniversities();
        fetchCourses();
        fetchUniversityAnalytics();

    }, []);

    // =====================================
    // UNIVERSITY SELECTION
    // =====================================

    const handleUniversityChange = async (e) => {

        const universityId = e.target.value;

        setSelectedUniversityId(universityId);

        // Reset previously selected course
        setSelectedCourseId("");

        // Load courses for selected university
        await fetchCourses(universityId);

        // Update graph
        fetchUniversityAnalytics(
            universityPeriod,
            universityMonth,
            universityYear,
            universityId,
            ""
        );

    };

    // =====================================
    // COURSE SELECTION
    // =====================================

    const handleCourseChange = (e) => {

        const courseId = e.target.value;

        setSelectedCourseId(courseId);

        // If a specific course is selected under All Universities,
        // automatically select its university.
        if (courseId && !selectedUniversityId) {

            const selectedCourse = courses.find(
                course => String(course.id) === courseId
            );

            if (selectedCourse) {

                const universityId = String(
                    selectedCourse.university_id
                );

                setSelectedUniversityId(universityId);

                fetchCourses(universityId);

                fetchUniversityAnalytics(
                    universityPeriod,
                    universityMonth,
                    universityYear,
                    universityId,
                    courseId
                );

                return;

            }

        }

        fetchUniversityAnalytics(
            universityPeriod,
            universityMonth,
            universityYear,
            selectedUniversityId,
            courseId
        );

    };

    // =====================================
    // PERIOD FILTER
    // =====================================

    const handlePeriodChange = (period) => {

        setUniversityPeriod(period);

        let month = universityMonth;
        let year = universityYear;

        if (period === "month") {

            month = currentDate.getMonth() + 1;
            year = currentDate.getFullYear();

            setUniversityMonth(month);
            setUniversityYear(year);

        }

        if (period === "year") {

            year = currentDate.getFullYear();

            setUniversityYear(year);

        }

        fetchUniversityAnalytics(
            period,
            month,
            year
        );

    };

    // =====================================
    // MONTH CHANGE
    // =====================================

    const handleMonthChange = (e) => {

        const month = Number(e.target.value);

        setUniversityMonth(month);
        setUniversityPeriod("month");

        fetchUniversityAnalytics(
            "month",
            month,
            universityYear
        );

    };

    // =====================================
    // YEAR CHANGE
    // =====================================

    const handleYearChange = (e) => {

        const year = Number(e.target.value);

        setUniversityYear(year);

        const period =
            universityPeriod === "month"
                ? "month"
                : "year";

        setUniversityPeriod(period);

        fetchUniversityAnalytics(
            period,
            universityMonth,
            year
        );

    };

    return (

        <section className="super-university-section">

            {/* HEADER */}

            <div className="super-university-header">

                <div>
                    <h2>
                        <GraduationCap
                            size={24}
                            style={{
                                display: "inline",
                                marginRight: "9px",
                                verticalAlign: "middle"
                            }}
                        />
                        University Analytics
                    </h2>

                    <p>
                        Monitor university registrations and course uploads.
                    </p>
                </div>

                <span className="super-university-badge">
                    <TrendingUp size={15} />
                    Analytics
                </span>

            </div>

            {/* PERIOD FILTERS */}

            <div className="university-filter-container">

                <div className="university-filter-buttons">

                    {[
                        { label: "Today", value: "today" },
                        { label: "This Week", value: "week" },
                        { label: "This Month", value: "month" },
                        { label: "Yearly", value: "year" }
                    ].map((filter) => (

                        <button
                            key={filter.value}
                            className={
                                universityPeriod === filter.value
                                    ? "university-filter-btn active"
                                    : "university-filter-btn"
                            }
                            onClick={() => handlePeriodChange(filter.value)}
                        >
                            {filter.label}
                        </button>

                    ))}

                </div>

                {/* MONTH AND YEAR */}

                <div className="university-select-group">

                    <select
                        value={universityMonth}
                        onChange={handleMonthChange}
                    >
                        {[
                            "January", "February", "March",
                            "April", "May", "June",
                            "July", "August", "September",
                            "October", "November", "December"
                        ].map((month, index) => (

                            <option key={index} value={index + 1}>
                                {month}
                            </option>

                        ))}
                    </select>

                    <select
                        value={universityYear}
                        onChange={handleYearChange}
                    >
                        {Array.from(
                            { length: 7 },
                            (_, index) =>
                                currentDate.getFullYear() - index
                        ).map((year) => (

                            <option key={year} value={year}>
                                {year}
                            </option>

                        ))}
                    </select>

                </div>

            </div>

            {/* UNIVERSITY AND COURSE DROPDOWNS */}

            <div className="university-extra-filters">

                {/* UNIVERSITY DROPDOWN */}

                <select
                    value={selectedUniversityId}
                    onChange={handleUniversityChange}
                >

                    <option value="">
                        All Universities
                    </option>

                    {universities.map((university) => (

                        <option
                            key={university.id}
                            value={university.id}
                        >
                            {university.name}
                        </option>

                    ))}

                </select>

                {/* COURSE DROPDOWN */}

                <select
                    value={selectedCourseId}
                    onChange={handleCourseChange}
                    disabled={coursesLoading}
                >

                    <option value="">
                        {coursesLoading
                            ? "Loading Courses..."
                            : "All Courses"}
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

            {/* SUMMARY CARDS */}

            <div className="university-summary-grid">

                <div className="university-summary-card total">

                    <div className="university-summary-icon">
                        <GraduationCap size={23} />
                    </div>

                    <span>Total Universities</span>

                    <strong>
                        {universityLoading
                            ? "..."
                            : Number(
                                universitySummary.total_universities
                            ).toLocaleString("en-IN")}
                    </strong>

                    <small>Registered university accounts</small>

                </div>

                <div className="university-summary-card active">

                    <div className="university-summary-icon">
                        <ShieldCheck size={23} />
                    </div>

                    <span>Active Universities</span>

                    <strong>
                        {universityLoading
                            ? "..."
                            : Number(
                                universitySummary.active_universities
                            ).toLocaleString("en-IN")}
                    </strong>

                    <small>Currently active accounts</small>

                </div>

                <div className="university-summary-card registrations">

                    <div className="university-summary-icon">
                        <UserPlus size={23} />
                    </div>

                    <span>New Registrations</span>

                    <strong>
                        {universityLoading
                            ? "..."
                            : Number(
                                universitySummary.period_registrations
                            ).toLocaleString("en-IN")}
                    </strong>

                    <small>Registrations in selected period</small>

                </div>

                <div className="university-summary-card courses">

                    <div className="university-summary-icon">
                        <BookOpen size={23} />
                    </div>

                    <span>Total University Courses</span>

                    <strong>
                        {universityLoading
                            ? "..."
                            : Number(
                                universitySummary.total_courses
                            ).toLocaleString("en-IN")}
                    </strong>

                    <small>Courses uploaded by universities</small>

                </div>

                <div className="university-summary-card uploads">

                    <div className="university-summary-icon">
                        <TrendingUp size={23} />
                    </div>

                    <span>Period Course Uploads</span>

                    <strong>
                        {universityLoading
                            ? "..."
                            : Number(
                                universitySummary.period_courses
                            ).toLocaleString("en-IN")}
                    </strong>

                    <small>Uploads in selected period</small>

                </div>

            </div>

            {/* ANALYTICS CHART */}

            <div className="super-university-chart">

                <div className="super-university-chart-heading">

                    <div>
                        <h3>University Growth Overview</h3>

                        <p>
                            Compare new registrations and course uploads.
                        </p>
                    </div>

                </div>

                {universityLoading ? (

                    <div className="super-university-loading">
                        Loading university analytics...
                    </div>

                ) : universityError ? (

                    <div className="super-university-error">
                        {universityError}
                    </div>

                ) : universityData.length === 0 ? (

                    <div className="super-university-empty">
                        No university analytics data available.
                    </div>

                ) : (

                    <ResponsiveContainer width="100%" height={340}>

                        <LineChart
                            data={universityData}
                            margin={{
                                top: 20,
                                right: 25,
                                left: 5,
                                bottom: 10
                            }}
                        >

                            <CartesianGrid
                                strokeDasharray="3 3"
                                vertical={false}
                            />

                            <XAxis
                                dataKey="label"
                                tick={{ fontSize: 12 }}
                                tickLine={false}
                            />

                            <YAxis
                                allowDecimals={false}
                                tick={{ fontSize: 12 }}
                                tickLine={false}
                                axisLine={false}
                            />

                            <Tooltip
                                formatter={(value, name) => [
                                    Number(value).toLocaleString("en-IN"),
                                    name
                                ]}
                            />

                            <Line
                                type="monotone"
                                dataKey="registrations"
                                name="University Registrations"
                                stroke="#4f46e5"
                                strokeWidth={3}
                                dot={{ r: 4 }}
                                activeDot={{ r: 7 }}
                            />

                            <Line
                                type="monotone"
                                dataKey="courses"
                                name="Course Uploads"
                                stroke="#0d9488"
                                strokeWidth={3}
                                dot={{ r: 4 }}
                                activeDot={{ r: 7 }}
                            />

                        </LineChart>

                    </ResponsiveContainer>

                )}

            </div>

        </section>

    );

}

export default UniversityAnalytics;