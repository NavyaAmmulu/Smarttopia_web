import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";

import {
    BookOpen,
    Clock,
    User,
    GraduationCap,
    ArrowLeft,
    PlayCircle,
    Award,
    CheckCircle,
    Users,
    Calendar,
    FileText,
    Lock,
    CreditCard,
    Star,
    ShieldCheck,
    Globe,
    BookMarked
} from "lucide-react";

import API from "../services/api";
import "./CourseDetails.css";

function CourseDetails() {

    const { id } = useParams();
    const navigate = useNavigate();

    const [course, setCourse] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [enrolling, setEnrolling] = useState(false);
    const [isEnrolled, setIsEnrolled] = useState(false);
    const [checkingEnrollment, setCheckingEnrollment] = useState(true);

    const [enrollMessage, setEnrollMessage] = useState("");

    // COUPON STATES
    const [couponCode, setCouponCode] = useState("");
    const [appliedCoupon, setAppliedCoupon] = useState(null);
    const [couponLoading, setCouponLoading] = useState(false);
    const [couponMessage, setCouponMessage] = useState("");

    const [quizzes, setQuizzes] = useState([]);
    const [quizLoading, setQuizLoading] = useState(true);

    const token = localStorage.getItem("access_token");
    const isLoggedIn = Boolean(token);

    // FETCH ALL COURSE INFORMATION
    useEffect(() => {

        fetchCourseDetails();
        checkEnrollment();
        fetchCourseQuizzes();

    }, [id]);

    // FETCH COURSE DETAILS
    const fetchCourseDetails = async () => {

        try {

            setLoading(true);
            setError("");

            const response = await API.get(`/courses/${id}`);

            setCourse(response.data.course || response.data);

        } catch (err) {

            console.error("Course details error:", err);

            setError("Unable to load course details.");

        } finally {

            setLoading(false);

        }

    };

    // CHECK ENROLLMENT
    const checkEnrollment = async () => {

        const currentToken = localStorage.getItem("access_token");

        setCheckingEnrollment(true);

        if (!currentToken) {

            setIsEnrolled(false);
            setCheckingEnrollment(false);

            return;

        }

        try {

            const response = await API.get("/my-enrollments", {
                headers: {
                    Authorization: `Bearer ${currentToken}`
                }
            });

            const enrollmentData = Array.isArray(response.data)
                ? response.data
                : response.data.enrollments || [];

            const enrolled = enrollmentData.some((item) => {

                const enrolledCourseId =
                    item.course_id ?? item.course?.id;

                return Number(enrolledCourseId) === Number(id);

            });

            setIsEnrolled(enrolled);

        } catch (err) {

            console.error("Enrollment checking error:", err);

            setIsEnrolled(false);

        } finally {

            setCheckingEnrollment(false);

        }

    };

    // FREE COURSE ENROLLMENT
    const handleEnroll = async () => {

        const currentToken = localStorage.getItem("access_token");

        if (!currentToken) {

            navigate(`/login?course_id=${id}`);

            return;

        }

        setEnrolling(true);
        setEnrollMessage("");

        try {

            const response = await API.post(
                "/enrollments",
                {
                    course_id: Number(id)
                },
                {
                    headers: {
                        Authorization: `Bearer ${currentToken}`
                    }
                }
            );

            setIsEnrolled(true);

            setEnrollMessage(
                response.data.message ||
                "Successfully enrolled in this course!"
            );

        } catch (err) {

            const message =
                err.response?.data?.message ||
                err.response?.data?.msg ||
                "Enrollment failed.";

            if (message.toLowerCase().includes("already")) {

                setIsEnrolled(true);

            }

            setEnrollMessage(message);

        } finally {

            setEnrolling(false);

        }

    };

    // APPLY COUPON
    const handleApplyCoupon = async () => {
        const currentToken = localStorage.getItem("access_token");

        if (!currentToken) {
            navigate(`/login?course_id=${id}`);
            return;
        }

        if (!couponCode.trim()) {
            setCouponMessage("Please enter a coupon code.");
            return;
        }

        try {
            setCouponLoading(true);
            setCouponMessage("");
            setAppliedCoupon(null);

            const response = await API.post(
                "/payments/validate-coupon",
                {
                    course_id: Number(id),
                    coupon_code: couponCode.trim().toUpperCase()
                },
                {
                    headers: {
                        Authorization: `Bearer ${currentToken}`
                    }
                }
            );

            setAppliedCoupon(response.data);

            setCouponMessage("Coupon applied successfully!");

        } catch (err) {
            setAppliedCoupon(null);

            setCouponMessage(
                err.response?.data?.message ||
                err.response?.data?.error ||
                "Invalid coupon code."
            );

        } finally {
            setCouponLoading(false);
        }
    };

    // LOAD RAZORPAY SCRIPT
    const loadRazorpay = () => {

        return new Promise((resolve) => {

            if (window.Razorpay) {

                resolve(true);

                return;

            }

            const script = document.createElement("script");

            script.src =
                "https://checkout.razorpay.com/v1/checkout.js";

            script.onload = () => resolve(true);

            script.onerror = () => resolve(false);

            document.body.appendChild(script);

        });

    };

    // PAID COURSE PAYMENT
    const handlePayment = async () => {

        const currentToken = localStorage.getItem("access_token");

        if (!currentToken) {

            navigate(`/login?course_id=${id}`);

            return;

        }

        const headers = {
            Authorization: `Bearer ${currentToken}`
        };

        setEnrolling(true);
        setEnrollMessage("");

        try {

            const loaded = await loadRazorpay();

            if (!loaded) {

                throw new Error(
                    "Unable to load payment window. Check your internet."
                );

            }

            const { data } = await API.post(
                "/payments/create-order",
                {
                    course_id: Number(id),
                    coupon_code: appliedCoupon?.coupon_code || null
                },
                {
                    headers
                }
            );

            const options = {

                key: data.key_id,

                amount: data.amount,

                currency: data.currency,

                order_id: data.order_id,

                name: "Smarttopia EduTech",

                description: data.course_title,

                theme: {
                    color: "#2563eb"
                },

                handler: async (response) => {

                    try {

                        await API.post(
                            "/payments/verify",
                            response,
                            { headers }
                        );

                        setIsEnrolled(true);

                        setEnrollMessage(
                            "Payment successful. You are enrolled!"
                        );

                    } catch (err) {

                        setEnrollMessage(
                            "Payment received but verification failed. Contact support with payment ID: " +
                            response.razorpay_payment_id
                        );

                    } finally {

                        setEnrolling(false);

                    }

                },

                modal: {

                    ondismiss: () => {

                        setEnrolling(false);

                    }

                }

            };

            const razorpay = new window.Razorpay(options);

            razorpay.on("payment.failed", (res) => {

                setEnrollMessage(
                    res.error?.description ||
                    "Payment failed. Please try again."
                );

                setEnrolling(false);

            });

            razorpay.open();

        } catch (err) {

            setEnrollMessage(
                err.response?.data?.message ||
                err.message ||
                "Payment could not be started."
            );

            setEnrolling(false);

        }

    };

    // FETCH COURSE QUIZZES
    const fetchCourseQuizzes = async () => {

        const currentToken = localStorage.getItem("access_token");

        if (!currentToken) {

            setQuizLoading(false);

            return;

        }

        try {

            setQuizLoading(true);

            const response = await API.get(
                `/courses/${id}/quizzes`,
                {
                    headers: {
                        Authorization: `Bearer ${currentToken}`
                    }
                }
            );

            setQuizzes(response.data.quizzes || []);

        } catch (err) {

            console.error("Quiz fetching error:", err);

            setQuizzes([]);

        } finally {

            setQuizLoading(false);

        }

    };

    // NAVIGATION FUNCTIONS
    const handleLessons = () => {

        navigate(`/courses/${id}/lessons`);

    };

    const handleAssignments = () => {

        navigate(`/courses/${id}/assignments`);

    };

    const handleBack = () => {

        navigate(-1);

    };

    // LOADING
    if (loading) {

        return (

            <div className="course-details-loading">

                <div className="course-loader"></div>

                <h3>Loading course details...</h3>

            </div>

        );

    }

    // ERROR
    if (error) {

        return (

            <div className="course-details-error">

                <BookOpen size={45} />

                <h2>{error}</h2>

                <button onClick={handleBack}>
                    Go Back
                </button>

            </div>

        );

    }

    if (!course) {

        return (

            <div className="course-details-error">

                <h2>Course not found.</h2>

                <button onClick={handleBack}>
                    Go Back
                </button>

            </div>

        );

    }

    const isPaid = Number(course.price) > 0;

    const courseTitle =
        course.title || "Untitled Course";

    const courseDescription =
        course.description ||
        "Explore this course and develop your skills with Smarttopia.";

    const courseImage =
        course.image_url || course.image;

    return (

        <div className="course-details-page">



            {/* COURSE HERO */}

            <section className="cd-hero">

                <div className="cd-hero-inner">

                    <div className="cd-hero-left">

                        <button
                            className="cd-back-btn"
                            onClick={handleBack}
                        >
                            <ArrowLeft size={17} />
                            Back to Courses
                        </button>

                        <div className="cd-breadcrumb">

                            <span onClick={() => navigate("/")}>
                                Home
                            </span>

                            <span>/</span>

                            <span onClick={() => navigate("/courses")}>
                                Courses
                            </span>

                            <span>/</span>

                            <span>{courseTitle}</span>

                        </div>

                        <span className="cd-category-label">
                            <BookOpen size={15} />
                            {course.category || "General"}
                        </span>

                        <h1>{courseTitle}</h1>

                        <p className="cd-hero-description">
                            {courseDescription}
                        </p>

                        <div className="cd-hero-meta">

                            <div>
                                <User size={18} />
                                <span>
                                    {course.instructor || "Instructor"}
                                </span>
                            </div>

                            <div>
                                <GraduationCap size={18} />
                                <span>
                                    {course.level || "Beginner"}
                                </span>
                            </div>

                            <div>
                                <Clock size={18} />
                                <span>
                                    {course.duration || "Flexible Duration"}
                                </span>
                            </div>

                        </div>

                        <div className="cd-hero-buttons">

                            {checkingEnrollment ? (

                                <button
                                    className="cd-primary-btn"
                                    disabled
                                >
                                    Checking Enrollment...
                                </button>

                            ) : isEnrolled ? (

                                <button
                                    className="cd-primary-btn"
                                    onClick={handleLessons}
                                >
                                    <PlayCircle size={19} />
                                    Continue Learning
                                </button>

                            ) : (

                                <button
                                    className="cd-primary-btn"
                                    onClick={isPaid ? handlePayment : handleEnroll}
                                    disabled={enrolling}
                                >

                                    {enrolling ? (

                                        "Processing..."

                                    ) : !isLoggedIn ? (

                                        "Login to Enroll"

                                    ) : isPaid ? (

                                        <>
                                            <CreditCard size={18} />
                                            Pay ₹{course.price} & Enroll
                                        </>

                                    ) : (

                                        <>
                                            <GraduationCap size={19} />
                                            Enroll for Free
                                        </>

                                    )}

                                </button>

                            )}

                        </div>

                        {enrollMessage && (

                            <div className="cd-enroll-message">
                                {enrollMessage}
                            </div>

                        )}

                    </div>

                    {/* COURSE PREVIEW CARD */}

                    <div className="cd-preview-card">

                        <div className="cd-preview-image">

                            {courseImage ? (

                                <img
                                    src={courseImage}
                                    alt={courseTitle}
                                />

                            ) : (

                                <div className="cd-image-placeholder">
                                    <BookOpen size={75} />
                                </div>

                            )}

                            <div className="cd-preview-overlay">
                                <BookOpen size={35} />
                            </div>

                        </div>

                        <div className="cd-preview-content">

                            <div className="cd-price">

                                {isPaid ? (

                                    <>
                                        <span>₹{course.price}</span>
                                        <small>Course Price</small>
                                    </>

                                ) : (

                                    <>
                                        <span>Free</span>
                                        <small>Start learning today</small>
                                    </>

                                )}

                            </div>

                            {/* COUPON SECTION */}
                            {isPaid && !isEnrolled && (
                                <div className="my-5 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">

                                    <h3 className="mb-1 text-lg font-bold text-gray-900">
                                        Have a Coupon Code?
                                    </h3>

                                    <p className="mb-4 text-sm text-gray-500">
                                        Apply your coupon and save on this course.
                                    </p>

                                    <div className="flex flex-col gap-2 sm:flex-row">

                                        <input
                                            type="text"
                                            value={couponCode}
                                            onChange={(e) => {
                                                setCouponCode(e.target.value.toUpperCase());
                                                setAppliedCoupon(null);
                                                setCouponMessage("");
                                            }}
                                            placeholder="Enter coupon code"
                                            className="min-w-0 flex-1 rounded-xl border border-gray-300 px-4 py-3 text-sm font-semibold uppercase outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                                        />

                                        <button
                                            type="button"
                                            onClick={handleApplyCoupon}
                                            disabled={couponLoading || !couponCode.trim()}
                                            className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            {couponLoading ? "Applying..." : "Apply"}
                                        </button>

                                    </div>

                                    {couponMessage && (
                                        <p className={`mt-3 text-sm font-semibold ${appliedCoupon ? "text-green-600" : "text-red-600"
                                            }`}>
                                            {couponMessage}
                                        </p>
                                    )}

                                    {appliedCoupon && (
                                        <div className="mt-5 space-y-3 rounded-xl bg-green-50 p-4">

                                            <div className="flex justify-between text-sm">
                                                <span className="text-gray-600">Original Price</span>
                                                <span className="font-semibold text-gray-900">
                                                    ₹{Number(appliedCoupon.original_amount).toFixed(2)}
                                                </span>
                                            </div>

                                            <div className="flex justify-between text-sm">
                                                <span className="text-green-700">
                                                    Coupon Discount ({appliedCoupon.coupon_code})
                                                </span>
                                                <span className="font-bold text-green-700">
                                                    -₹{Number(appliedCoupon.discount_amount).toFixed(2)}
                                                </span>
                                            </div>

                                            <div className="border-t border-green-200 pt-3 flex justify-between">
                                                <span className="font-bold text-gray-900">
                                                    Final Price
                                                </span>
                                                <span className="text-xl font-extrabold text-green-700">
                                                    ₹{Number(appliedCoupon.final_amount).toFixed(2)}
                                                </span>
                                            </div>

                                        </div>
                                    )}

                                </div>
                            )}

                            <div className="cd-preview-divider"></div>

                            <div className="cd-includes">

                                <h3>This course includes</h3>

                                <div>
                                    <PlayCircle size={18} />
                                    <span>Course lessons</span>
                                </div>

                                <div>
                                    <Award size={18} />
                                    <span>Learning progress tracking</span>
                                </div>

                                <div>
                                    <FileText size={18} />
                                    <span>Assignments</span>
                                </div>

                                <div>
                                    <CheckCircle size={18} />
                                    <span>Course quizzes</span>
                                </div>

                            </div>

                            {isEnrolled && (

                                <div className="cd-enrolled-badge">
                                    <ShieldCheck size={17} />
                                    You are enrolled
                                </div>

                            )}

                        </div>

                    </div>

                </div>

            </section>

            {/* MAIN CONTENT */}

            <main className="cd-main-content">

                <div className="cd-content-left">

                    {/* COURSE OVERVIEW */}

                    <section className="cd-section">

                        <div className="cd-section-heading">

                            <span>COURSE OVERVIEW</span>

                            <h2>About This Course</h2>

                        </div>

                        <p className="cd-overview-text">
                            {courseDescription}
                        </p>

                    </section>

                    {/* MEET YOUR INSTRUCTOR */}

                    {(course.instructor_profile || course.instructor) && (
                        <section className="cd-section">
                            <div className="cd-section-heading">
                                <span>INSTRUCTOR</span>
                                <h2>Meet Your Instructor</h2>
                            </div>

                            <div style={{ display: "flex", flexWrap: "wrap", gap: "20px", alignItems: "flex-start", background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "14px", padding: "20px" }}>
                                <img
                                    src={course.instructor_profile?.profile_photo || "/smarttopia-logo.png"}
                                    alt={course.instructor_profile?.full_name || course.instructor}
                                    style={{ width: "80px", height: "80px", borderRadius: "50%", objectFit: "cover", border: "2px solid #dbeafe", background: "#ffffff" }}
                                />
                                <div style={{ flex: 1, minWidth: "220px" }}>
                                    <h3 style={{ margin: "0 0 4px", fontSize: "19px", fontWeight: 700, color: "#0f172a" }}>
                                        {course.instructor_profile?.full_name || course.instructor}
                                    </h3>
                                    {course.instructor_profile?.professional_title && (
                                        <p style={{ margin: "0 0 8px", fontSize: "14px", fontWeight: 600, color: "#166ef3" }}>
                                            {course.instructor_profile.professional_title}
                                        </p>
                                    )}
                                    {course.instructor_profile?.about && (
                                        <p style={{ margin: "0 0 12px", fontSize: "14px", color: "#475569", lineHeight: 1.6 }}>
                                            {course.instructor_profile.about}
                                        </p>
                                    )}
                                    <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", fontSize: "13px", color: "#334155", marginBottom: "14px" }}>
                                        {course.instructor_profile?.qualifications && (
                                            <span><strong>Qualifications:</strong> {course.instructor_profile.qualifications}</span>
                                        )}
                                        {course.instructor_profile?.specialization && (
                                            <span><strong>Specialization:</strong> {course.instructor_profile.specialization}</span>
                                        )}
                                        {course.instructor_profile?.years_of_experience > 0 && (
                                            <span><strong>Experience:</strong> {course.instructor_profile.years_of_experience}+ years</span>
                                        )}
                                    </div>
                                    {course.instructor_profile?.id && (
                                        <button
                                            type="button"
                                            onClick={() => navigate(`/instructors/${course.instructor_profile.id}`)}
                                            style={{ padding: "8px 16px", borderRadius: "8px", border: "1px solid #166ef3", background: "#ffffff", color: "#166ef3", fontWeight: 600, fontSize: "13.5px", cursor: "pointer" }}
                                        >
                                            View Full Profile
                                        </button>
                                    )}
                                </div>
                            </div>
                        </section>
                    )}

                    {/* COURSE INFORMATION */}

                    <section className="cd-section">

                        <div className="cd-section-heading">

                            <span>COURSE INFORMATION</span>

                            <h2>What You Need to Know</h2>

                        </div>

                        <div className="cd-info-grid">

                            <div className="cd-info-card">

                                <div className="cd-info-icon">
                                    <User size={23} />
                                </div>

                                <div>
                                    <span>Instructor</span>
                                    <h3>
                                        {course.instructor || "Not specified"}
                                    </h3>
                                </div>

                            </div>

                            <div className="cd-info-card">

                                <div className="cd-info-icon">
                                    <BookOpen size={23} />
                                </div>

                                <div>
                                    <span>Category</span>
                                    <h3>
                                        {course.category || "General"}
                                    </h3>
                                </div>

                            </div>

                            <div className="cd-info-card">

                                <div className="cd-info-icon">
                                    <GraduationCap size={23} />
                                </div>

                                <div>
                                    <span>Level</span>
                                    <h3>
                                        {course.level || "Beginner"}
                                    </h3>
                                </div>

                            </div>

                            <div className="cd-info-card">

                                <div className="cd-info-icon">
                                    <Clock size={23} />
                                </div>

                                <div>
                                    <span>Duration</span>
                                    <h3>
                                        {course.duration || "Not specified"}
                                    </h3>
                                </div>

                            </div>

                            <div className="cd-info-card">

                                <div className="cd-info-icon">
                                    <CreditCard size={23} />
                                </div>

                                <div>
                                    <span>Course Fee</span>
                                    <h3>
                                        {isPaid ? `₹${course.price}` : "Free"}
                                    </h3>
                                </div>

                            </div>

                            <div className="cd-info-card">

                                <div className="cd-info-icon">
                                    <Globe size={23} />
                                </div>

                                <div>
                                    <span>Learning Mode</span>
                                    <h3>Online Learning</h3>
                                </div>

                            </div>

                        </div>

                    </section>

                    {/* LEARNING OUTCOMES */}

                    {Array.isArray(course.learning_outcomes) &&
                        course.learning_outcomes.length > 0 && (

                            <section className="cd-section">

                                <div className="cd-section-heading">

                                    <span>YOUR LEARNING JOURNEY</span>

                                    <h2>What You'll Learn</h2>

                                </div>

                                <div className="cd-outcomes-grid">

                                    {course.learning_outcomes.map((item, index) => (

                                        <div key={index}>
                                            <CheckCircle size={19} />
                                            <span>{item}</span>
                                        </div>

                                    ))}

                                </div>

                            </section>

                        )}

                    {/* QUIZZES */}

                    {isEnrolled && (

                        <section className="cd-section cd-quiz-section">

                            <div className="cd-section-heading">

                                <span>TEST YOUR KNOWLEDGE</span>

                                <h2>Course Quizzes</h2>

                                <p>
                                    Check your understanding through course assessments.
                                </p>

                            </div>

                            {!isLoggedIn ? (

                                <p>Please login to view quizzes.</p>

                            ) : quizLoading ? (

                                <div className="cd-empty-state">
                                    Loading quizzes...
                                </div>

                            ) : quizzes.length === 0 ? (

                                <div className="cd-empty-state">

                                    <BookOpen size={35} />

                                    <h3>No Quizzes Available</h3>

                                    <p>
                                        Quizzes will appear here when they are published.
                                    </p>

                                </div>

                            ) : (

                                <div className="cd-quiz-list">

                                    {quizzes.map((quiz) => (

                                        <div
                                            className="cd-quiz-card"
                                            key={quiz.id}
                                        >

                                            <div className="cd-quiz-icon">
                                                <FileText size={25} />
                                            </div>

                                            <div className="cd-quiz-info">

                                                <h3>{quiz.title}</h3>

                                                <p>
                                                    {quiz.description ||
                                                        "Test your knowledge with this quiz."}
                                                </p>

                                                <div className="cd-quiz-meta">

                                                    <span>
                                                        <Clock size={15} />
                                                        {quiz.duration_minutes} min
                                                    </span>

                                                    <span>
                                                        <Award size={15} />
                                                        {quiz.total_marks} marks
                                                    </span>

                                                    <span>
                                                        <BookOpen size={15} />
                                                        {quiz.question_count} questions
                                                    </span>

                                                </div>

                                                <span className="cd-quiz-status">
                                                    {quiz.availability_status}
                                                </span>

                                            </div>

                                            <button
                                                disabled={!quiz.can_attempt}
                                                onClick={() =>
                                                    navigate(`/quizzes/${quiz.id}`)
                                                }
                                            >

                                                {quiz.can_attempt
                                                    ? "Start Quiz"
                                                    : "Not Available"}

                                            </button>

                                        </div>

                                    ))}

                                </div>

                            )}

                        </section>

                    )}

                    {/* ASSIGNMENTS */}

                    {isEnrolled && (

                        <section className="cd-assignment-section">

                            <div className="cd-assignment-icon">
                                <FileText size={30} />
                            </div>

                            <div className="cd-assignment-content">

                                <h2>Course Assignments</h2>

                                <p>
                                    Practice what you learn and submit your assignments.
                                </p>

                            </div>

                            <button
                                onClick={handleAssignments}
                            >
                                View Assignments
                                <ArrowLeft size={17} />
                            </button>

                        </section>

                    )}

                </div>

                {/* RIGHT SIDEBAR */}

                <aside className="cd-sidebar">

                    <div className="cd-sidebar-card">

                        <h3>Start Your Learning Journey</h3>

                        <p>
                            Build your skills and move closer to your career goals.
                        </p>

                        {checkingEnrollment ? (

                            <button disabled>
                                Checking...
                            </button>

                        ) : isEnrolled ? (

                            <button onClick={handleLessons}>
                                <PlayCircle size={18} />
                                Continue Learning
                            </button>

                        ) : (

                            <button
                                onClick={isPaid ? handlePayment : handleEnroll}
                                disabled={enrolling}
                            >
                                {enrolling
                                    ? "Processing..."
                                    : isPaid
                                        ? `Pay ₹${course.price}`
                                        : "Enroll Now"}
                            </button>

                        )}

                        <div className="cd-sidebar-features">

                            <div>
                                <ShieldCheck size={18} />
                                <span>Secure learning platform</span>
                            </div>

                            <div>
                                <BookMarked size={18} />
                                <span>Structured course content</span>
                            </div>

                            <div>
                                <Award size={18} />
                                <span>Track your progress</span>
                            </div>

                        </div>

                    </div>

                </aside>

            </main>

            {/* FOOTER */}

            <footer className="cd-footer">

                <div className="cd-footer-logo">
                    <GraduationCap size={28} />
                    <h2>Smarttopia</h2>
                </div>

                <p>
                    Learn. Grow. Achieve.
                </p>

                <span>
                    © 2026 Smarttopia EduTech. All rights reserved.
                </span>

            </footer>

        </div>

    );

}

export default CourseDetails;