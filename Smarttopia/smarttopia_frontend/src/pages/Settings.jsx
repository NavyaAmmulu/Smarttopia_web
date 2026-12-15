import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";

import {
    ArrowLeft,
    Lock,
    Save,
    GraduationCap,
    ShieldCheck,
    Eye,
    EyeOff,
    CheckCircle,
    AlertCircle,
    KeyRound
} from "lucide-react";

import API from "../services/api";
import "./Settings.css";

function Settings() {

    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        old_password: "",
        new_password: "",
        confirm_password: ""
    });

    const [showPassword, setShowPassword] = useState({
        old: false,
        new: false,
        confirm: false
    });

    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    // HANDLE INPUT CHANGE
    const handleChange = (e) => {

        const { name, value } = e.target;

        setFormData(prev => ({
            ...prev,
            [name]: value
        }));

        setMessage("");
        setError("");

    };

    // TOGGLE PASSWORD VISIBILITY
    const togglePassword = (field) => {

        setShowPassword(prev => ({
            ...prev,
            [field]: !prev[field]
        }));

    };

    // CHANGE PASSWORD
    const handleSubmit = async (e) => {

        e.preventDefault();

        setMessage("");
        setError("");

        if (formData.new_password !== formData.confirm_password) {

            setError("New passwords do not match.");
            return;

        }

        if (formData.new_password.length < 8) {

            setError("Password must contain at least 8 characters.");
            return;

        }

        if (formData.old_password === formData.new_password) {

            setError("New password must be different from current password.");
            return;

        }

        const token = localStorage.getItem("access_token");

        if (!token) {

            navigate("/login");
            return;

        }

        setLoading(true);

        try {

            const response = await API.put(
                "/change-password",
                {
                    old_password: formData.old_password,
                    new_password: formData.new_password
                },
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            setMessage(
                response.data.message ||
                "Password updated successfully!"
            );

            setFormData({
                old_password: "",
                new_password: "",
                confirm_password: ""
            });

            setShowPassword({
                old: false,
                new: false,
                confirm: false
            });

        } catch (err) {

            console.error("Change Password Error:", err);

            if (err.response?.status === 401) {

                localStorage.removeItem("access_token");
                localStorage.removeItem("user_role");
                localStorage.removeItem("user_id");
                localStorage.removeItem("user_name");

                navigate("/login");

            } else {

                setError(
                    err.response?.data?.message ||
                    "Unable to change password."
                );

            }

        } finally {

            setLoading(false);

        }

    };

    return (

        <div className="settings-page">

            {/* HEADER */}

            <header className="settings-header">

                <div className="settings-header-top">

                    <Link to="/dashboard" className="settings-back">

                        <ArrowLeft size={19} />

                        Dashboard

                    </Link>

                    <div className="settings-brand">

                        <GraduationCap size={25} />

                        <span>Smarttopia</span>

                    </div>

                </div>

                <div className="settings-header-content">

                    <span className="settings-eyebrow">
                        ACCOUNT MANAGEMENT
                    </span>

                    <h1>Account Settings</h1>

                    <p>
                        Manage your account security and keep
                        your learning account protected.
                    </p>

                </div>

            </header>

            {/* MAIN */}

            <main className="settings-main">

                <div className="settings-layout">

                    {/* SIDEBAR */}

                    <aside className="settings-sidebar">

                        <div className="settings-sidebar-icon">

                            <ShieldCheck size={38} />

                        </div>

                        <h2>Account Security</h2>

                        <p>
                            Protect your Smarttopia account by
                            keeping your password secure.
                        </p>

                        <div className="settings-sidebar-divider"></div>

                        <div className="settings-security-info">

                            <div>
                                <CheckCircle size={17} />
                                <span>Secure Password</span>
                            </div>

                            <div>
                                <Lock size={17} />
                                <span>Account Protection</span>
                            </div>

                            <div>
                                <KeyRound size={17} />
                                <span>Password Management</span>
                            </div>

                        </div>

                    </aside>

                    {/* PASSWORD CARD */}

                    <section className="settings-card">

                        <div className="settings-heading">

                            <div>

                                <h2>Change Password</h2>

                                <p>
                                    Update your password to keep
                                    your account secure.
                                </p>

                            </div>

                            <div className="settings-icon">

                                <Lock size={25} />

                            </div>

                        </div>

                        {/* SUCCESS */}

                        {message && (

                            <div className="settings-success">

                                <CheckCircle size={19} />

                                <span>{message}</span>

                            </div>

                        )}

                        {/* ERROR */}

                        {error && (

                            <div className="settings-error">

                                <AlertCircle size={19} />

                                <span>{error}</span>

                            </div>

                        )}

                        <form onSubmit={handleSubmit}>

                            {/* CURRENT PASSWORD */}

                            <div className="settings-field">

                                <label htmlFor="old-password">
                                    Current Password
                                </label>

                                <div className="settings-input">

                                    <Lock size={18} />

                                    <input
                                        id="old-password"
                                        type={
                                            showPassword.old
                                                ? "text"
                                                : "password"
                                        }
                                        name="old_password"
                                        value={formData.old_password}
                                        onChange={handleChange}
                                        placeholder="Enter current password"
                                        autoComplete="current-password"
                                        required
                                    />

                                    <button
                                        type="button"
                                        className="password-toggle"
                                        onClick={() => togglePassword("old")}
                                        aria-label="Toggle current password visibility"
                                    >

                                        {showPassword.old
                                            ? <EyeOff size={18} />
                                            : <Eye size={18} />}

                                    </button>

                                </div>

                            </div>

                            {/* NEW PASSWORD */}

                            <div className="settings-field">

                                <label htmlFor="new-password">
                                    New Password
                                </label>

                                <div className="settings-input">

                                    <Lock size={18} />

                                    <input
                                        id="new-password"
                                        type={
                                            showPassword.new
                                                ? "text"
                                                : "password"
                                        }
                                        name="new_password"
                                        value={formData.new_password}
                                        onChange={handleChange}
                                        placeholder="Enter new password"
                                        autoComplete="new-password"
                                        minLength={8}
                                        required
                                    />

                                    <button
                                        type="button"
                                        className="password-toggle"
                                        onClick={() => togglePassword("new")}
                                        aria-label="Toggle new password visibility"
                                    >

                                        {showPassword.new
                                            ? <EyeOff size={18} />
                                            : <Eye size={18} />}

                                    </button>

                                </div>

                            </div>

                            {/* CONFIRM PASSWORD */}

                            <div className="settings-field">

                                <label htmlFor="confirm-password">
                                    Confirm New Password
                                </label>

                                <div className="settings-input">

                                    <Lock size={18} />

                                    <input
                                        id="confirm-password"
                                        type={
                                            showPassword.confirm
                                                ? "text"
                                                : "password"
                                        }
                                        name="confirm_password"
                                        value={formData.confirm_password}
                                        onChange={handleChange}
                                        placeholder="Confirm new password"
                                        autoComplete="new-password"
                                        minLength={8}
                                        required
                                    />

                                    <button
                                        type="button"
                                        className="password-toggle"
                                        onClick={() => togglePassword("confirm")}
                                        aria-label="Toggle confirm password visibility"
                                    >

                                        {showPassword.confirm
                                            ? <EyeOff size={18} />
                                            : <Eye size={18} />}

                                    </button>

                                </div>

                            </div>

                            {/* PASSWORD INFO */}

                            <div className="settings-password-note">

                                <ShieldCheck size={18} />

                                <div>

                                    <strong>Password Requirements</strong>

                                    <p>
                                        Your new password must contain
                                        at least 8 characters.
                                    </p>

                                </div>

                            </div>

                            {/* ACTION */}

                            <div className="settings-actions">

                                <button
                                    type="button"
                                    className="settings-cancel-btn"
                                    onClick={() => navigate("/dashboard")}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="settings-save-btn"
                                    disabled={loading}
                                >

                                    <Save size={17} />

                                    {loading
                                        ? "Updating..."
                                        : "Update Password"}

                                </button>

                            </div>

                        </form>

                    </section>

                </div>

                {/* FOOTER */}

                <footer className="settings-footer">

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

export default Settings;