import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";

import {
    ShieldCheck,
    Lock,
    Mail,
    Eye,
    EyeOff,
    ArrowLeft,
    GraduationCap,
    Shield,
    Users,
    BookOpen,
    AlertCircle
} from "lucide-react";

import API from "../services/api";
import OtpVerification from "../components/common/OtpVerification";
import "./AdminLogin.css";

function AdminLogin() {

    const navigate = useNavigate();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [otpState, setOtpState] = useState({
        required: false,
        otpToken: "",
        maskedEmail: ""
    });

    const completeAdminLogin = (data) => {
        const token = data.access_token;
        const user = data.user;

        if (!token || !user) {
            setError("Invalid login response from server.");
            return;
        }

        if (user.role !== "admin" && user.role !== "super_admin") {
            setError("Access denied. Administrator account required.");
            return;
        }

        localStorage.setItem("access_token", token);
        localStorage.setItem("user_id", user.id);
        localStorage.setItem("user_name", user.name);
        localStorage.setItem("user_role", user.role);
        localStorage.setItem("admin_role", user.role);

        if (user.role === "super_admin") {
            navigate("/super-admin-dashboard", { replace: true });
        } else {
            navigate("/admin-dashboard", { replace: true });
        }
    };

    const handleLogin = async (e) => {
    e.preventDefault();

    setLoading(true);
    setError("");

    try {
        const response = await API.post("/login", {
            email: email.trim(),
            password
        });

        const token = response.data.access_token;
        const user = response.data.user;

        if (!token || !user) {
            throw new Error("Invalid login response from server.");
        }

        if (
            user.role !== "admin" &&
            user.role !== "super_admin"
        ) {
            setError(
                "Access denied! An administrator account is required."
            );
            return;
        }

        // Store login details consistently
        localStorage.setItem("access_token", token);
        localStorage.setItem("user_id", user.id);
        localStorage.setItem("user_name", user.name);
        if (response.data?.otp_required) {
            setOtpState({
                required: true,
                otpToken: response.data.otp_token,
                maskedEmail: response.data.masked_email
            });
            return;
        }

        completeAdminLogin(response.data);

    } catch (err) {
        console.error("Admin Login Error:", err);

        localStorage.removeItem("access_token");
        localStorage.removeItem("user_id");
        localStorage.removeItem("user_name");
        localStorage.removeItem("user_role");
        localStorage.removeItem("admin_role");

        setError(
            err.response?.data?.message ||
            err.response?.data?.msg ||
            err.message ||
            "Invalid email or password. Please try again."
        );

    } finally {
        setLoading(false);
    }
};
    

    if (otpState.required) {
        return (
            <div className="admin-login-page" style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh", padding: "24px", background: "#f8fafc" }}>
                <OtpVerification
                    otpToken={otpState.otpToken}
                    maskedEmail={otpState.maskedEmail}
                    onSuccess={completeAdminLogin}
                    onBack={() => setOtpState({ required: false, otpToken: "", maskedEmail: "" })}
                />
            </div>
        );
    }

    return (

        <div className="admin-login-page">

            {/* LEFT BRANDING SECTION */}

            <section className="admin-login-left">

                <div className="admin-brand">

                    <GraduationCap size={30} />

                    <span>Smarttopia</span>

                </div>

                <div className="admin-left-content">

                    <div className="admin-security-icon">
                        <ShieldCheck size={48} />
                    </div>

                    <span className="admin-welcome-label">
                        ADMINISTRATION PORTAL
                    </span>

                    <h1>
                        Manage Learning.
                        <br />
                        Empower Growth.
                    </h1>

                    <p>
                        Welcome to the Smarttopia administration
                        portal. Manage courses, students, lessons
                        and learning activities from one place.
                    </p>

                    <div className="admin-feature-list">

                        <div className="admin-feature">

                            <div>
                                <BookOpen size={19} />
                            </div>

                            <span>Course Management</span>

                        </div>

                        <div className="admin-feature">

                            <div>
                                <Users size={19} />
                            </div>

                            <span>Student Management</span>

                        </div>

                        <div className="admin-feature">

                            <div>
                                <Shield size={19} />
                            </div>

                            <span>Secure Administration</span>

                        </div>

                    </div>

                </div>

                <div className="admin-left-footer">

                    © 2026 Smarttopia EduTech. All rights reserved.

                </div>

            </section>

            {/* RIGHT LOGIN SECTION */}

            <section className="admin-login-right">

                <Link to="/" className="admin-back-home">

                    <ArrowLeft size={17} />

                    Back to Home

                </Link>

                <div className="admin-login-card">

                    <div className="admin-login-mobile-brand">

                        <GraduationCap size={28} />

                        <span>Smarttopia</span>

                    </div>

                    <div className="admin-card-icon">

                        <ShieldCheck size={30} />

                    </div>

                    <span className="admin-card-label">
                        SECURE ACCESS
                    </span>

                    <h2>Admin Login</h2>

                    <p className="admin-card-description">
                        Sign in to access your administration dashboard.
                    </p>

                    <form onSubmit={handleLogin}>

                        {/* EMAIL */}

                        <div className="admin-form-group">

                            <label htmlFor="admin-email">
                                Email Address
                            </label>

                            <div className="admin-input-group">

                                <Mail size={19} />

                                <input
                                    id="admin-email"
                                    type="email"
                                    placeholder="Enter your admin email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    autoComplete="username"
                                    required
                                />

                            </div>

                        </div>

                        {/* PASSWORD */}

                        <div className="admin-form-group">

                            <label htmlFor="admin-password">
                                Password
                            </label>

                            <div className="admin-input-group">

                                <Lock size={19} />

                                <input
                                    id="admin-password"
                                    type={showPassword ? "text" : "password"}
                                    placeholder="Enter your password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    autoComplete="current-password"
                                    required
                                />

                                <button
                                    type="button"
                                    className="admin-password-toggle"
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
                                        ? <EyeOff size={18} />
                                        : <Eye size={18} />
                                    }

                                </button>

                            </div>

                        </div>

                        {/* ERROR */}

                        {error && (

                            <div className="admin-error">

                                <AlertCircle size={17} />

                                <span>{error}</span>

                            </div>

                        )}

                        {/* LOGIN BUTTON */}

                        <button
                            type="submit"
                            className="admin-login-button"
                            disabled={loading}
                        >

                            {loading ? (

                                <>
                                    <span className="admin-button-spinner"></span>
                                    Verifying...
                                </>

                            ) : (

                                <>
                                    <ShieldCheck size={18} />
                                    Login as Admin
                                </>

                            )}

                        </button>

                    </form>

                    {/* SECURITY NOTE */}

                    <div className="admin-security-note">

                        <Lock size={15} />

                        <span>
                            Secure access restricted to authorized administrators.
                        </span>

                    </div>

                </div>

                <p className="admin-login-bottom">
                    Smarttopia Admin Portal
                </p>

            </section>

        </div>

    );

}

export default AdminLogin;