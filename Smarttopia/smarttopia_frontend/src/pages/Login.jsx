import React, { useState } from "react";
import { useNavigate, Link, useSearchParams } from "react-router-dom";

import {
    GraduationCap,
    Mail,
    Lock,
    Eye,
    EyeOff,
    ArrowRight,
    ShieldCheck,
    BookOpen,
    Users,
    Sparkles
} from "lucide-react";

import API from "../services/api";
import OtpVerification from "../components/common/OtpVerification";
import "./Login.css";

function Login() {

    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    const courseId = searchParams.get("course_id");

    const [formData, setFormData] = useState({
        email: "",
        password: ""
    });

    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [otpState, setOtpState] = useState({
        required: false,
        otpToken: "",
        maskedEmail: ""
    });

    // HANDLE INPUT CHANGE
    const handleChange = (e) => {

        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });

        setError("");

    };

    // LOGIN SUBMISSION
    const completeLogin = (data) => {
        const token = data.access_token;
        const user = data.user;

        if (!token || !user) {
            setError("Invalid login response from server.");
            return;
        }

        localStorage.setItem("access_token", token);
        localStorage.setItem("user_id", user.id);
        localStorage.setItem("user_name", user.name);
        localStorage.setItem("user_role", user.role);

        if (user.role === "super_admin") {
            navigate("/super-admin-dashboard", { replace: true });
        } else if (user.role === "admin") {
            navigate("/admin-dashboard", { replace: true });
        } else if (user.role === "career_manager") {
            navigate("/career-manager-dashboard", { replace: true });
        } else if (user.role === "student") {
            if (courseId) {
                navigate(`/courses/${courseId}`, { replace: true });
            } else {
                navigate("/student-home", { replace: true });
            }
        } else if (user.role === "university") {
            navigate("/university-dashboard", { replace: true });
        } else {
            localStorage.removeItem("access_token");
            localStorage.removeItem("user_id");
            localStorage.removeItem("user_name");
            localStorage.removeItem("user_role");
            setError("Invalid user role.");
        }
    };

    const handleSubmit = async (e) => {

        e.preventDefault();

        setError("");

        const email = formData.email.trim();

        if (!email || !formData.password) {

            setError("Please enter email and password.");

            return;

        }

        setLoading(true);

        try {

            const response = await API.post("/login", {
                email,
                password: formData.password
            });

            if (response.data?.otp_required) {
                setOtpState({
                    required: true,
                    otpToken: response.data.otp_token,
                    maskedEmail: response.data.masked_email
                });
                return;
            }

            completeLogin(response.data);

    } catch (err) {

        console.error("Login error:", err);

        setError(
            err.response?.data?.message ||
            err.response?.data?.msg ||
            "Invalid email or password."
        );

    } finally {

        setLoading(false);

    }

};

    if (otpState.required) {
        return (
            <div className="login-page" style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh", padding: "24px", background: "#f8fafc" }}>
                <OtpVerification
                    otpToken={otpState.otpToken}
                    maskedEmail={otpState.maskedEmail}
                    onSuccess={completeLogin}
                    onBack={() => setOtpState({ required: false, otpToken: "", maskedEmail: "" })}
                />
            </div>
        );
    }

return (

    <div className="login-page">

        <div className="login-container">

            {/* LEFT BRAND SECTION */}

            <section className="login-left">

                <div
                    className="login-brand"
                    onClick={() => navigate("/")}
                >

                    <div className="login-brand-icon">
                        <GraduationCap size={32} />
                    </div>

                    <h2>Smarttopia</h2>

                </div>

                <div className="login-left-content">

                    <div className="login-tagline">
                        <Sparkles size={15} />
                        LEARN. GROW. ACHIEVE.
                    </div>

                    <h1>
                        Your Learning Journey
                        <span> Starts Here.</span>
                    </h1>

                    <p>
                        Discover new skills, explore professional
                        courses, and build a better future with
                        Smarttopia.
                    </p>

                    <div className="login-benefits">

                        <div>
                            <div className="login-benefit-icon">
                                <BookOpen size={21} />
                            </div>

                            <div>
                                <h3>Quality Courses</h3>
                                <span>
                                    Learn from structured course content.
                                </span>
                            </div>
                        </div>

                        <div>
                            <div className="login-benefit-icon">
                                <Users size={21} />
                            </div>

                            <div>
                                <h3>Learn at Your Pace</h3>
                                <span>
                                    Build skills with flexible learning.
                                </span>
                            </div>
                        </div>

                        <div>
                            <div className="login-benefit-icon">
                                <ShieldCheck size={21} />
                            </div>

                            <div>
                                <h3>Secure Learning</h3>
                                <span>
                                    Your learning journey in one place.
                                </span>
                            </div>
                        </div>

                    </div>

                </div>

                <div className="login-left-footer">
                    © 2026 Smarttopia EduTech
                </div>

                <div className="login-decoration">
                    <GraduationCap size={180} />
                </div>

            </section>

            {/* RIGHT LOGIN SECTION */}

            <section className="login-right">

                <div className="login-form-wrapper">

                    <div className="login-mobile-logo">
                        <GraduationCap size={32} />
                        <h2>Smarttopia</h2>
                    </div>

                    <div className="login-heading">

                        <span>WELCOME BACK</span>

                        <h1>Login to Your Account</h1>

                        <p>
                            Enter your details to continue learning.
                        </p>

                    </div>

                    {courseId && (

                        <div className="login-course-notice">
                            <BookOpen size={19} />

                            <span>
                                Login to continue to your selected course.
                            </span>

                        </div>

                    )}

                    <form onSubmit={handleSubmit}>

                        {/* EMAIL */}

                        <div className="login-input-group">

                            <label htmlFor="login-email">
                                Email Address
                            </label>

                            <div className="login-input-box">

                                <Mail size={19} />

                                <input
                                    id="login-email"
                                    type="email"
                                    name="email"
                                    placeholder="Enter your email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    autoComplete="email"
                                    required
                                />

                            </div>

                        </div>

                        {/* PASSWORD */}

                        <div className="login-input-group">

                            <label htmlFor="login-password">
                                Password
                            </label>

                            <div className="login-input-box">

                                <Lock size={19} />

                                <input
                                    id="login-password"
                                    type={
                                        showPassword
                                            ? "text"
                                            : "password"
                                    }
                                    name="password"
                                    placeholder="Enter your password"
                                    value={formData.password}
                                    onChange={handleChange}
                                    autoComplete="current-password"
                                    required
                                />

                                <button
                                    type="button"
                                    className="password-toggle"
                                    onClick={() =>
                                        setShowPassword(!showPassword)
                                    }
                                    aria-label={
                                        showPassword
                                            ? "Hide password"
                                            : "Show password"
                                    }
                                >

                                    {showPassword
                                        ? <EyeOff size={19} />
                                        : <Eye size={19} />
                                    }

                                </button>

                            </div>

                        </div>

                        {/* ERROR */}

                        {error && (

                            <div
                                className="login-error"
                                role="alert"
                            >
                                {error}
                            </div>

                        )}

                        {/* SUBMIT */}

                        <button
                            type="submit"
                            className="login-submit-btn"
                            disabled={loading}
                        >

                            {loading ? (

                                <>
                                    <span className="login-spinner"></span>
                                    Logging in...
                                </>

                            ) : (

                                <>
                                    Login to Continue
                                    <ArrowRight size={19} />
                                </>

                            )}

                        </button>

                    </form>

                    {/* REGISTER */}

                    <div className="login-register-link">

                        <span>
                            Don't have an account?
                        </span>

                        <Link to="/register">
                            Create Account
                        </Link>

                    </div>

                    <div className="login-divider">
                        <span>OR</span>
                    </div>

                    <button
                        className="login-home-link"
                        onClick={() => navigate("/")}
                    >
                        Back to Smarttopia Home
                    </button>

                    <div className="login-security-note">
                        <ShieldCheck size={16} />
                        Your account information is securely protected.
                    </div>

                </div>

            </section>

        </div>

    </div>

);

}

export default Login;