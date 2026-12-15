import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";

import {
    GraduationCap,
    User,
    Mail,
    Lock,
    Eye,
    EyeOff,
    ArrowRight,
    BookOpen,
    ShieldCheck,
    Sparkles
} from "lucide-react";

import API from "../services/api";
import "./Register.css";

function Register() {

    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        name: "",
        email: "",
        password: ""
    });

    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");
    const [messageType, setMessageType] = useState("");

    // INPUT CHANGE
    const handleChange = (e) => {

        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });

        setMessage("");
        setMessageType("");

    };

    // FORM SUBMISSION
    const handleSubmit = async (e) => {

        e.preventDefault();

        setMessage("");
        setMessageType("");

        const name = formData.name.trim();
        const email = formData.email.trim();

        if (!name || !email || !formData.password) {

            setMessage("Please fill in all fields.");
            setMessageType("error");

            return;

        }

        if (name.length < 3) {

            setMessage("Name must contain at least 3 characters.");
            setMessageType("error");

            return;

        }

        setLoading(true);

        try {

            const response = await API.post("/register", {
                name,
                email,
                password: formData.password
            });

            setMessage(
                response.data.message || "Registration successful!"
            );

            setMessageType("success");

            // REDIRECT TO LOGIN
            setTimeout(() => {
                navigate("/login");
            }, 1500);

        } catch (error) {

            console.error("Registration error:", error);

            setMessage(
                error.response?.data?.message ||
                error.response?.data?.error ||
                "Registration failed. Please try again."
            );

            setMessageType("error");

        } finally {

            setLoading(false);

        }

    };

    return (

        <div className="register-page">

            <div className="register-container">

                {/* LEFT BRAND SECTION */}

                <section className="register-left">

                    <div
                        className="register-brand"
                        onClick={() => navigate("/")}
                    >

                        <div className="register-brand-icon">
                            <GraduationCap size={32} />
                        </div>

                        <h2>Smarttopia</h2>

                    </div>

                    <div className="register-left-content">

                        <div className="register-tagline">
                            <Sparkles size={15} />
                            START YOUR JOURNEY
                        </div>

                        <h1>
                            Invest in Your
                            <span> Future Today.</span>
                        </h1>

                        <p>
                            Create your Smarttopia account and start
                            exploring courses, developing new skills,
                            and achieving your career goals.
                        </p>

                        <div className="register-benefits">

                            <div>

                                <div className="register-benefit-icon">
                                    <BookOpen size={21} />
                                </div>

                                <div>
                                    <h3>Explore Courses</h3>
                                    <span>
                                        Discover learning opportunities.
                                    </span>
                                </div>

                            </div>

                            <div>

                                <div className="register-benefit-icon">
                                    <User size={21} />
                                </div>

                                <div>
                                    <h3>Track Your Progress</h3>
                                    <span>
                                        Monitor your learning journey.
                                    </span>
                                </div>

                            </div>

                            <div>

                                <div className="register-benefit-icon">
                                    <ShieldCheck size={21} />
                                </div>

                                <div>
                                    <h3>Learn with Confidence</h3>
                                    <span>
                                        Build your skills step by step.
                                    </span>
                                </div>

                            </div>

                        </div>

                    </div>

                    <div className="register-left-footer">
                        © 2026 Smarttopia EduTech
                    </div>

                    <div className="register-decoration">
                        <GraduationCap size={180} />
                    </div>

                </section>

                {/* RIGHT REGISTER SECTION */}

                <section className="register-right">

                    <div className="register-form-wrapper">

                        <div className="register-mobile-logo">
                            <GraduationCap size={32} />
                            <h2>Smarttopia</h2>
                        </div>

                        <div className="register-heading">

                            <span>GET STARTED</span>

                            <h1>Create Your Account</h1>

                            <p>
                                Join Smarttopia and begin your learning journey.
                            </p>

                        </div>

                        <form onSubmit={handleSubmit}>

                            {/* FULL NAME */}

                            <div className="register-input-group">

                                <label htmlFor="register-name">
                                    Full Name
                                </label>

                                <div className="register-input-box">

                                    <User size={19} />

                                    <input
                                        id="register-name"
                                        type="text"
                                        name="name"
                                        placeholder="Enter your full name"
                                        value={formData.name}
                                        onChange={handleChange}
                                        autoComplete="name"
                                        required
                                    />

                                </div>

                            </div>

                            {/* EMAIL */}

                            <div className="register-input-group">

                                <label htmlFor="register-email">
                                    Email Address
                                </label>

                                <div className="register-input-box">

                                    <Mail size={19} />

                                    <input
                                        id="register-email"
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

                            <div className="register-input-group">

                                <label htmlFor="register-password">
                                    Password
                                </label>

                                <div className="register-input-box">

                                    <Lock size={19} />

                                    <input
                                        id="register-password"
                                        type={
                                            showPassword
                                                ? "text"
                                                : "password"
                                        }
                                        name="password"
                                        placeholder="Create a password"
                                        value={formData.password}
                                        onChange={handleChange}
                                        autoComplete="new-password"
                                        required
                                    />

                                    <button
                                        type="button"
                                        className="register-password-toggle"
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

                            {/* MESSAGE */}

                            {message && (

                                <div
                                    className={`register-message ${messageType}`}
                                    role="alert"
                                >
                                    {message}
                                </div>

                            )}

                            {/* REGISTER BUTTON */}

                            <button
                                type="submit"
                                className="register-submit-btn"
                                disabled={loading}
                            >

                                {loading ? (

                                    <>
                                        <span className="register-spinner"></span>
                                        Creating Account...
                                    </>

                                ) : (

                                    <>
                                        Create Account
                                        <ArrowRight size={19} />
                                    </>

                                )}

                            </button>

                        </form>

                        {/* LOGIN LINK */}

                        <div className="register-login-link">

                            <span>
                                Already have an account?
                            </span>

                            <Link to="/login">
                                Login
                            </Link>

                        </div>

                        <div className="register-divider">
                            <span>OR</span>
                        </div>

                        <button
                            className="register-home-link"
                            onClick={() => navigate("/")}
                        >
                            Back to Smarttopia Home
                        </button>

                        <div className="register-security-note">
                            <ShieldCheck size={16} />
                            Your account information is securely protected.
                        </div>

                    </div>

                </section>

            </div>

        </div>

    );

}

export default Register;