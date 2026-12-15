import React, { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
    User, Mail, ShieldCheck, Lock, Save, ArrowLeft
} from "lucide-react";

import API from "../services/api";
import "./AdminProfile.css";

function AdminProfile() {
    const navigate = useNavigate();

    const [profile, setProfile] = useState({
        name: "",
        email: "",
        role: ""
    });

    const [passwordData, setPasswordData] = useState({
        old_password: "",
        new_password: "",
        confirm_password: ""
    });

    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);

    const token = localStorage.getItem("access_token");

    const config = {
        headers: {
            Authorization: `Bearer ${token}`
        }
    };

    useEffect(() => {
        if (!token) {
            navigate("/admin-login");
            return;
        }

        fetchProfile();
    }, []);

    const fetchProfile = async () => {
        try {
            const response = await API.get("/profile", config);
            const user = response.data.user || response.data;

            setProfile({
                name: user.name || "",
                email: user.email || "",
                role: user.role || localStorage.getItem("user_role") || ""
            });
        } catch (err) {
            console.error("Profile Error:", err);
            setError("Unable to load profile.");
        } finally {
            setLoading(false);
        }
    };

    const handleProfileChange = (e) => {
        setProfile({
            ...profile,
            [e.target.name]: e.target.value
        });
    };

    const handleProfileSubmit = async (e) => {
        e.preventDefault();
        setMessage("");
        setError("");

        try {
            const response = await API.put(
                "/update-profile",
                {
                    name: profile.name,
                    email: profile.email
                },
                config
            );

            const updatedUser = response.data.user || response.data;

            setProfile({
                name: updatedUser.name || profile.name,
                email: updatedUser.email || profile.email,
                role: updatedUser.role || profile.role
            });

            localStorage.setItem("user_name", updatedUser.name || profile.name);

            setMessage("Profile updated successfully!");
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to update profile."
            );
        }
    };

    const handlePasswordChange = (e) => {
        setPasswordData({
            ...passwordData,
            [e.target.name]: e.target.value
        });
    };

    const handlePasswordSubmit = async (e) => {
        e.preventDefault();
        setMessage("");
        setError("");

        if (passwordData.new_password !== passwordData.confirm_password) {
            setError("New password and confirm password do not match.");
            return;
        }

        if (passwordData.new_password.length < 8) {
            setError("Password must contain at least 8 characters.");
            return;
        }

        try {
            const response = await API.put(
                "/change-password",
                {
                    old_password: passwordData.old_password,
                    new_password: passwordData.new_password
                },
                config
            );

            setMessage(response.data.message || "Password changed successfully!");

            setPasswordData({
                old_password: "",
                new_password: "",
                confirm_password: ""
            });
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to change password."
            );
        }
    };

    if (loading) {
        return <h2 style={{ padding: "30px" }}>Loading Profile...</h2>;
    }

    return (
        <div className="admin-profile-page">

            <Link
                to={
                    profile.role === "super_admin"
                        ? "/super-admin-dashboard"
                        : "/admin-dashboard"
                }
                className="admin-profile-back"
            >
                <ArrowLeft size={20} /> Dashboard
            </Link>

            <h1>My Profile</h1>
            <p>Manage your administrator account.</p>

            {message && (
                <div className="admin-profile-success">{message}</div>
            )}

            {error && (
                <div className="admin-profile-error">{error}</div>
            )}

            <div className="admin-profile-card">

                <div className="admin-profile-heading">
                    <User size={30} />
                    <div>
                        <h2>Personal Information</h2>
                        <p>Update your account details.</p>
                    </div>
                </div>

                <form onSubmit={handleProfileSubmit}>

                    <label>Name</label>
                    <div className="admin-profile-input">
                        <User size={19} />
                        <input
                            type="text"
                            name="name"
                            value={profile.name}
                            onChange={handleProfileChange}
                            required
                        />
                    </div>

                    <label>Email</label>
                    <div className="admin-profile-input">
                        <Mail size={19} />
                        <input
                            type="email"
                            name="email"
                            value={profile.email}
                            onChange={handleProfileChange}
                            required
                        />
                    </div>

                    <label>Role</label>
                    <div className="admin-profile-input">
                        <ShieldCheck size={19} />
                        <input
                            value={profile.role.replace("_", " ").toUpperCase()}
                            readOnly
                        />
                    </div>

                    <button type="submit">
                        <Save size={18} /> Save Profile
                    </button>

                </form>
            </div>

            <div className="admin-profile-card">

                <div className="admin-profile-heading">
                    <Lock size={30} />
                    <div>
                        <h2>Change Password</h2>
                        <p>Keep your administrator account secure.</p>
                    </div>
                </div>

                <form onSubmit={handlePasswordSubmit}>

                    <label>Current Password</label>
                    <input
                        type="password"
                        name="old_password"
                        value={passwordData.old_password}
                        onChange={handlePasswordChange}
                        required
                    />

                    <label>New Password</label>
                    <input
                        type="password"
                        name="new_password"
                        value={passwordData.new_password}
                        onChange={handlePasswordChange}
                        minLength="8"
                        required
                    />

                    <label>Confirm New Password</label>
                    <input
                        type="password"
                        name="confirm_password"
                        value={passwordData.confirm_password}
                        onChange={handlePasswordChange}
                        required
                    />

                    <button type="submit">
                        <Lock size={18} /> Change Password
                    </button>

                </form>
            </div>

        </div>
    );
}

export default AdminProfile;