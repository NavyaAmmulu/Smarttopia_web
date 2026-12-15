import React, { useEffect, useMemo, useState } from "react";
import {
    Users,
    UserPlus,
    Search,
    Edit,
    ShieldCheck,
    ShieldOff,
    Mail,
    BriefcaseBusiness,
    X,
    RefreshCw
} from "lucide-react";

import API from "../services/api";
import "./CareerManagerManagement.css";

function CareerManagerManagement() {
    const [careerManagers, setCareerManagers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [searchTerm, setSearchTerm] = useState("");

    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);

    const [success, setSuccess] = useState("");
    const [error, setError] = useState("");

    const [form, setForm] = useState({
        name: "",
        email: "",
        password: ""
    });

    // Fetch Career Managers
    const fetchCareerManagers = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await API.get("/career-managers");

            const data = response.data;

            const managers =
                Array.isArray(data) ? data :
                data.career_managers ||
                data.managers ||
                data.users ||
                [];

            setCareerManagers(managers);

        } catch (err) {
            console.error("Career Manager Fetch Error:", err);

            setError(
                err.response?.data?.message ||
                "Unable to load Career Managers."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCareerManagers();
    }, []);

    // Search
    const filteredManagers = useMemo(() => {
        return careerManagers.filter((manager) => {
            const search = searchTerm.toLowerCase();

            return (
                (manager.name || "").toLowerCase().includes(search) ||
                (manager.email || "").toLowerCase().includes(search)
            );
        });
    }, [careerManagers, searchTerm]);

    // Statistics
    const totalManagers = careerManagers.length;

    const activeManagers = careerManagers.filter(
        (manager) => manager.is_active
    ).length;

    const inactiveManagers = totalManagers - activeManagers;

    // Form input handler
    const handleChange = (e) => {
        setForm({
            ...form,
            [e.target.name]: e.target.value
        });
    };

    // Open Create Form
    const handleCreate = () => {
        setEditingId(null);

        setForm({
            name: "",
            email: "",
            password: ""
        });

        setError("");
        setSuccess("");
        setShowForm(true);
    };

    // Open Edit Form
    const handleEdit = (manager) => {
        setEditingId(manager.id);

        setForm({
            name: manager.name || "",
            email: manager.email || "",
            password: ""
        });

        setError("");
        setSuccess("");
        setShowForm(true);
    };

    // Create / Update Career Manager
    const handleSubmit = async (e) => {
        e.preventDefault();

        setError("");
        setSuccess("");

        if (!form.name.trim() || !form.email.trim()) {
            setError("Please enter name and email.");
            return;
        }

        if (!editingId && !form.password) {
            setError("Please enter a password.");
            return;
        }

        if (!editingId && form.password.length < 8) {
            setError("Password must contain at least 8 characters.");
            return;
        }

        if (editingId && form.password && form.password.length < 8) {
            setError("Password must contain at least 8 characters.");
            return;
        }

        try {
            setSaving(true);

            const payload = {
                name: form.name.trim(),
                email: form.email.trim()
            };

            if (form.password) {
                payload.password = form.password;
            }

            if (editingId) {
                await API.put(
                    `/career-managers/${editingId}`,
                    payload
                );

                setSuccess("Career Manager updated successfully!");
            } else {
                await API.post("/career-managers", payload);

                setSuccess("Career Manager created successfully!");
            }

            setShowForm(false);

            setForm({
                name: "",
                email: "",
                password: ""
            });

            setEditingId(null);

            await fetchCareerManagers();

        } catch (err) {
            console.error("Career Manager Save Error:", err);

            setError(
                err.response?.data?.message ||
                "Unable to save Career Manager."
            );
        } finally {
            setSaving(false);
        }
    };

    // Activate / Deactivate
    const handleToggleStatus = async (manager) => {
        const newStatus = !manager.is_active;

        const confirmed = window.confirm(
            `Are you sure you want to ${
                newStatus ? "activate" : "deactivate"
            } ${manager.name}?`
        );

        if (!confirmed) return;

        setError("");
        setSuccess("");

        try {
            await API.put(`/career-managers/${manager.id}`, {
                is_active: newStatus
            });

            setSuccess(
                `${manager.name} ${
                    newStatus ? "activated" : "deactivated"
                } successfully!`
            );

            await fetchCareerManagers();

        } catch (err) {
            console.error("Status Update Error:", err);

            setError(
                err.response?.data?.message ||
                "Unable to update account status."
            );
        }
    };

    return (
        <div className="cm-management-page">

            {/* Header */}
            <div className="cm-management-header">

                <div>
                    <span className="cm-management-label">
                        USER MANAGEMENT
                    </span>

                    <h1>Career Manager Management</h1>

                    <p>
                        Create, manage and control Career Manager accounts.
                    </p>
                </div>

                <button
                    className="cm-add-button"
                    onClick={handleCreate}
                >
                    <UserPlus size={18} />
                    Add Career Manager
                </button>

            </div>

            {/* Alerts */}
            {success && (
                <div className="cm-success-message">
                    {success}
                    <button onClick={() => setSuccess("")}>
                        <X size={16} />
                    </button>
                </div>
            )}

            {error && !showForm && (
                <div className="cm-error-message">
                    {error}
                    <button onClick={() => setError("")}>
                        <X size={16} />
                    </button>
                </div>
            )}

            {/* Statistics */}
            <div className="cm-management-stats">

                <div className="cm-management-stat-card">
                    <div className="cm-stat-icon purple">
                        <Users size={24} />
                    </div>

                    <div>
                        <p>Total Career Managers</p>
                        <h2>{totalManagers}</h2>
                    </div>
                </div>

                <div className="cm-management-stat-card">
                    <div className="cm-stat-icon green">
                        <ShieldCheck size={24} />
                    </div>

                    <div>
                        <p>Active Accounts</p>
                        <h2>{activeManagers}</h2>
                    </div>
                </div>

                <div className="cm-management-stat-card">
                    <div className="cm-stat-icon orange">
                        <ShieldOff size={24} />
                    </div>

                    <div>
                        <p>Inactive Accounts</p>
                        <h2>{inactiveManagers}</h2>
                    </div>
                </div>

            </div>

            {/* Table Section */}
            <div className="cm-management-table-section">

                <div className="cm-table-heading">

                    <div>
                        <h2>Career Managers</h2>
                        <p>Manage all registered Career Manager accounts.</p>
                    </div>

                    <button
                        className="cm-refresh-button"
                        onClick={fetchCareerManagers}
                        disabled={loading}
                    >
                        <RefreshCw size={16} />
                        Refresh
                    </button>

                </div>

                {/* Search */}
                <div className="cm-search-box">
                    <Search size={19} />

                    <input
                        type="text"
                        placeholder="Search by name or email..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>

                {/* Loading */}
                {loading ? (
                    <div className="cm-loading">
                        <RefreshCw size={24} className="cm-spin" />
                        <p>Loading Career Managers...</p>
                    </div>
                ) : filteredManagers.length === 0 ? (

                    <div className="cm-empty-state">
                        <BriefcaseBusiness size={42} />

                        <h3>No Career Managers Found</h3>

                        <p>
                            {searchTerm
                                ? "Try another search term."
                                : "Create your first Career Manager account."}
                        </p>
                    </div>

                ) : (

                    <div className="cm-management-table-wrapper">

                        <table className="cm-management-table">

                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Career Manager</th>
                                    <th>Email Address</th>
                                    <th>Role</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredManagers.map((manager) => (

                                    <tr key={manager.id}>

                                        <td>#{manager.id}</td>

                                        <td>
                                            <div className="cm-manager-name">
                                                <div className="cm-manager-avatar">
                                                    {(manager.name || "C")
                                                        .charAt(0)
                                                        .toUpperCase()}
                                                </div>

                                                <span>
                                                    {manager.name}
                                                </span>
                                            </div>
                                        </td>

                                        <td>
                                            <div className="cm-manager-email">
                                                <Mail size={15} />
                                                {manager.email}
                                            </div>
                                        </td>

                                        <td>
                                            <span className="cm-role-badge">
                                                Career Manager
                                            </span>
                                        </td>

                                        <td>
                                            <span
                                                className={`cm-status-badge ${
                                                    manager.is_active
                                                        ? "active"
                                                        : "inactive"
                                                }`}
                                            >
                                                {manager.is_active
                                                    ? "Active"
                                                    : "Inactive"}
                                            </span>
                                        </td>

                                        <td>
                                            <div className="cm-action-buttons">

                                                <button
                                                    className="cm-edit-button"
                                                    onClick={() =>
                                                        handleEdit(manager)
                                                    }
                                                    title="Edit"
                                                >
                                                    <Edit size={16} />
                                                </button>

                                                <button
                                                    className={
                                                        manager.is_active
                                                            ? "cm-deactivate-button"
                                                            : "cm-activate-button"
                                                    }
                                                    onClick={() =>
                                                        handleToggleStatus(manager)
                                                    }
                                                    title={
                                                        manager.is_active
                                                            ? "Deactivate"
                                                            : "Activate"
                                                    }
                                                >
                                                    {manager.is_active
                                                        ? <ShieldOff size={16} />
                                                        : <ShieldCheck size={16} />}
                                                </button>

                                            </div>
                                        </td>

                                    </tr>

                                ))}
                            </tbody>

                        </table>

                    </div>

                )}

                <div className="cm-table-footer">
                    Showing {filteredManagers.length} of {totalManagers} Career Managers
                </div>

            </div>

            {/* Create / Edit Modal */}
            {showForm && (

                <div
                    className="cm-modal-overlay"
                    onClick={() => {
                        if (!saving) setShowForm(false);
                    }}
                >

                    <div
                        className="cm-management-modal"
                        onClick={(e) => e.stopPropagation()}
                    >

                        <div className="cm-modal-header">

                            <div>
                                <h2>
                                    {editingId
                                        ? "Edit Career Manager"
                                        : "Create Career Manager"}
                                </h2>

                                <p>
                                    {editingId
                                        ? "Update Career Manager account details."
                                        : "Create a new Career Manager account."}
                                </p>
                            </div>

                            <button
                                onClick={() => setShowForm(false)}
                                disabled={saving}
                            >
                                <X size={21} />
                            </button>

                        </div>

                        {error && (
                            <div className="cm-error-message">
                                {error}
                            </div>
                        )}

                        <form
                            className="cm-management-form"
                            onSubmit={handleSubmit}
                        >

                            <div className="cm-form-group">
                                <label>Full Name *</label>

                                <input
                                    type="text"
                                    name="name"
                                    placeholder="Enter full name"
                                    value={form.name}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            <div className="cm-form-group">
                                <label>Email Address *</label>

                                <input
                                    type="email"
                                    name="email"
                                    placeholder="Enter email address"
                                    value={form.email}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            <div className="cm-form-group">
                                <label>
                                    Password {editingId ? "(Optional)" : "*"}
                                </label>

                                <input
                                    type="password"
                                    name="password"
                                    placeholder={
                                        editingId
                                            ? "Leave blank to keep current password"
                                            : "Minimum 8 characters"
                                    }
                                    value={form.password}
                                    onChange={handleChange}
                                    required={!editingId}
                                />
                            </div>

                            <div className="cm-form-note">
                                <ShieldCheck size={17} />

                                <span>
                                    Career Manager accounts will have access
                                    only to their own job and internship listings.
                                </span>
                            </div>

                            <div className="cm-modal-actions">

                                <button
                                    type="button"
                                    className="cm-cancel-button"
                                    onClick={() => setShowForm(false)}
                                    disabled={saving}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="cm-submit-button"
                                    disabled={saving}
                                >
                                    {saving
                                        ? "Saving..."
                                        : editingId
                                            ? "Update Career Manager"
                                            : "Create Career Manager"}
                                </button>

                            </div>

                        </form>

                    </div>

                </div>

            )}

        </div>
    );
}

export default CareerManagerManagement;