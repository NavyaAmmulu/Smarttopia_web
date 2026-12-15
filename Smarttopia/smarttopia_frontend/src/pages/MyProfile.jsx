import React, { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";

import {
    ArrowLeft,
    User,
    Mail,
    Save,
    GraduationCap,
    ShieldCheck,
    CheckCircle,
    AlertCircle
} from "lucide-react";

import API from "../services/api";
import "./MyProfile.css";

function MyProfile() {

    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        name: "",
        email: ""
    });

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const token = localStorage.getItem("access_token");

    useEffect(() => {

        if (!token) {
            navigate("/login");
            return;
        }

        fetchProfile();

    }, []);

    // FETCH PROFILE
    const fetchProfile = async () => {

        try {

            const response = await API.get("/profile", {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            setFormData({
                name: response.data.name || "",
                email: response.data.email || ""
            });

        } catch (err) {

            console.error("Profile Error:", err);

            if (err.response?.status === 401) {

                localStorage.removeItem("access_token");
                localStorage.removeItem("user_role");
                localStorage.removeItem("user_id");
                localStorage.removeItem("user_name");

                navigate("/login");

            } else {

                setError(
                    err.response?.data?.message ||
                    "Unable to load profile."
                );

            }

        } finally {

            setLoading(false);

        }

    };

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

    // UPDATE PROFILE
    const handleSubmit = async (e) => {

        e.preventDefault();

        setSaving(true);
        setMessage("");
        setError("");

        try {

            const response = await API.put(
                "/update-profile",
                formData,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const updatedUser = response.data.user;

            setFormData({
                name: updatedUser.name,
                email: updatedUser.email
            });

            localStorage.setItem(
                "user_name",
                updatedUser.name
            );

            setMessage("Profile updated successfully!");

        } catch (err) {

            console.error("Update Profile Error:", err);

            setError(
                err.response?.data?.message ||
                "Unable to update profile."
            );

        } finally {

            setSaving(false);

        }

    };

    // LOADING
    if (loading) {

        return (

            <div className="profile-loading">

                <div className="profile-loader"></div>

                <h3>Loading Your Profile...</h3>

                <p>Please wait while we fetch your details.</p>

            </div>

        );

    }

    return (

        <div className="my-profile-page">

            {/* HEADER */}

            <header className="profile-header">

                <div className="profile-header-top">

                    <Link to="/dashboard" className="profile-back">
                        <ArrowLeft size={19} />
                        Dashboard
                    </Link>

                    <div className="profile-brand">
                        <GraduationCap size={25} />
                        <span>Smarttopia</span>
                    </div>

                </div>

                <div className="profile-header-content">

                    <span className="profile-eyebrow">
                        ACCOUNT SETTINGS
                    </span>

                    <h1>My Profile</h1>

                    <p>
                        Manage your personal information and keep
                        your account details up to date.
                    </p>

                </div>

            </header>

            {/* MAIN */}

            <main className="profile-main">

                <div className="profile-layout">

                    {/* PROFILE SIDEBAR */}

                    <aside className="profile-sidebar">

                        <div className="profile-avatar">

                            <User size={43} />

                        </div>

                        <h2>{formData.name || "Student"}</h2>

                        <p className="profile-sidebar-email">
                            {formData.email}
                        </p>

                        <div className="profile-account-badge">

                            <ShieldCheck size={16} />

                            Student Account

                        </div>

                        <div className="profile-sidebar-divider"></div>

                        <div className="profile-sidebar-info">

                            <div>
                                <CheckCircle size={17} />
                                <span>Personal Information</span>
                            </div>

                            <div>
                                <ShieldCheck size={17} />
                                <span>Account Details</span>
                            </div>

                        </div>

                    </aside>

                    {/* PROFILE FORM */}

                    <section className="profile-form-card">

                        <div className="profile-form-heading">

                            <div>

                                <h2>Personal Information</h2>

                                <p>
                                    Update your name and email address.
                                </p>

                            </div>

                            <div className="profile-form-icon">
                                <User size={23} />
                            </div>

                        </div>

                        {/* SUCCESS MESSAGE */}

                        {message && (

                            <div className="profile-success">

                                <CheckCircle size={19} />

                                <span>{message}</span>

                            </div>

                        )}

                        {/* ERROR MESSAGE */}

                        {error && (

                            <div className="profile-error">

                                <AlertCircle size={19} />

                                <span>{error}</span>

                            </div>

                        )}

                        <form onSubmit={handleSubmit}>

                            {/* NAME */}

                            <div className="profile-field">

                                <label htmlFor="profile-name">
                                    Full Name
                                </label>

                                <div className="profile-input">

                                    <User size={19} />

                                    <input
                                        id="profile-name"
                                        type="text"
                                        name="name"
                                        value={formData.name}
                                        onChange={handleChange}
                                        placeholder="Enter your full name"
                                        required
                                    />

                                </div>

                            </div>

                            {/* EMAIL */}

                            <div className="profile-field">

                                <label htmlFor="profile-email">
                                    Email Address
                                </label>

                                <div className="profile-input">

                                    <Mail size={19} />

                                    <input
                                        id="profile-email"
                                        type="email"
                                        name="email"
                                        value={formData.email}
                                        onChange={handleChange}
                                        placeholder="Enter your email address"
                                        required
                                    />

                                </div>

                            </div>

                            {/* EMAIL INFO */}

                            <div className="profile-info-note">

                                <ShieldCheck size={17} />

                                <span>
                                    Keep your email address updated
                                    to manage your account.
                                </span>

                            </div>

                            {/* BUTTON */}

                            <div className="profile-form-actions">

                                <button
                                    type="button"
                                    className="profile-cancel-btn"
                                    onClick={() => navigate("/dashboard")}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="profile-save-btn"
                                    disabled={saving}
                                >

                                    <Save size={17} />

                                    {saving
                                        ? "Saving Changes..."
                                        : "Save Changes"}

                                </button>

                            </div>

                        </form>

                    </section>

                </div>

                {/* FOOTER */}

                <footer className="profile-footer">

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

export default MyProfile;