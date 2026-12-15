import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
    Plus,
    Search,
    Edit,
    Trash2,
    ArrowLeft,
    X,
    Handshake,
    Building2,
    CheckCircle,
    Eye,
    RefreshCw,
    Image as ImageIcon
} from "lucide-react";

import API from "../services/api";
import "./AdminPartners.css";

function AdminPartners() {

    const navigate = useNavigate();

    const role = localStorage.getItem("user_role");

    const dashboardPath =
        role === "super_admin"
            ? "/super-admin-dashboard"
            : "/admin-dashboard";

    const token = localStorage.getItem("access_token");

    const authConfig = {
        headers: {
            Authorization: `Bearer ${token}`
        }
    };

    const [partners, setPartners] = useState([]);
    const [companyName, setCompanyName] = useState("");
    const [logo, setLogo] = useState(null);
    const [logoPreview, setLogoPreview] = useState("");

    const [editingId, setEditingId] = useState(null);
    const [showForm, setShowForm] = useState(false);

    const [search, setSearch] = useState("");

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [deletingId, setDeletingId] = useState(null);

    const [error, setError] = useState("");

    const backendURL = (
        API.defaults.baseURL || "http://127.0.0.1:5000/api"
    ).replace(/\/api\/?$/, "");

    // IMAGE URL
    const getImageURL = (url) => {
        if (!url) return "";
        if (url.startsWith("http")) return url;
        return `${backendURL}${url}`;
    };

    // FETCH PARTNERS
    const fetchPartners = async () => {

        setLoading(true);
        setError("");

        try {

            const response = await API.get(
                "/admin/partners",
                authConfig
            );

            setPartners(response.data.partners || []);

        } catch (error) {

            console.error(
                "Partners Error:",
                error.response?.data || error
            );

            setError(
                error.response?.data?.message ||
                "Unable to load partners."
            );

        } finally {

            setLoading(false);

        }
    };

    useEffect(() => {
        fetchPartners();
    }, []);

    // OPEN ADD FORM
    const openAddForm = () => {

        setEditingId(null);
        setCompanyName("");
        setLogo(null);
        setLogoPreview("");
        setError("");
        setShowForm(true);

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    };

    // OPEN EDIT FORM
    const openEditForm = (partner) => {

        setEditingId(partner.id);
        setCompanyName(partner.company_name || "");
        setLogo(null);
        setLogoPreview(getImageURL(partner.logo_url));
        setError("");
        setShowForm(true);

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    };

    // CLOSE FORM
    const closeForm = () => {

        if (saving) return;

        setShowForm(false);
        setEditingId(null);
        setCompanyName("");
        setLogo(null);
        setLogoPreview("");
    };

    // HANDLE LOGO CHANGE
    const handleLogoChange = (e) => {

        const file = e.target.files?.[0];

        if (!file) return;

        const allowedTypes = [
            "image/png",
            "image/jpeg",
            "image/webp"
        ];

        if (!allowedTypes.includes(file.type)) {
            alert("Only PNG, JPG, JPEG and WEBP images are allowed.");
            e.target.value = "";
            return;
        }

        setLogo(file);

        const previewURL = URL.createObjectURL(file);
        setLogoPreview(previewURL);
    };

    // CREATE / UPDATE PARTNER
    const handleSubmit = async (e) => {

        e.preventDefault();

        if (!companyName.trim()) {
            alert("Please enter company name.");
            return;
        }

        if (!editingId && !logo) {
            alert("Please select company logo.");
            return;
        }

        const formData = new FormData();

        formData.append("company_name", companyName.trim());

        if (logo) {
            formData.append("logo", logo);
        }

        setSaving(true);

        try {

            let response;

            if (editingId) {

                response = await API.put(
                    `/admin/partners/${editingId}`,
                    formData,
                    authConfig
                );

            } else {

                response = await API.post(
                    "/admin/partners",
                    formData,
                    authConfig
                );

            }

            alert(
                response.data.message ||
                "Partner saved successfully."
            );

            closeForm();
            await fetchPartners();

        } catch (error) {

            console.error(
                "Save Partner Error:",
                error.response?.data || error
            );

            alert(
                error.response?.data?.message ||
                "Unable to save partner."
            );

        } finally {

            setSaving(false);

        }
    };

    // PUBLISH / UNPUBLISH
    const handlePublish = async (partner) => {

        try {

            const formData = new FormData();

            formData.append(
                "is_published",
                String(!partner.is_published)
            );

            await API.put(
                `/admin/partners/${partner.id}`,
                formData,
                authConfig
            );

            await fetchPartners();

        } catch (error) {

            alert(
                error.response?.data?.message ||
                "Unable to update partner status."
            );

        }
    };

    // DELETE PARTNER
    const handleDelete = async (partner) => {

        const confirmDelete = window.confirm(
            `Are you sure you want to delete ${partner.company_name}?`
        );

        if (!confirmDelete) return;

        setDeletingId(partner.id);

        try {

            const response = await API.delete(
                `/admin/partners/${partner.id}`,
                authConfig
            );

            alert(
                response.data.message ||
                "Partner deleted successfully."
            );

            await fetchPartners();

        } catch (error) {

            alert(
                error.response?.data?.message ||
                "Unable to delete partner."
            );

        } finally {

            setDeletingId(null);

        }
    };

    // SEARCH
    const filteredPartners = partners.filter((partner) =>
        partner.company_name
            ?.toLowerCase()
            .includes(search.trim().toLowerCase())
    );

    const publishedCount = partners.filter(
        (partner) => partner.is_published
    ).length;

    const unpublishedCount = partners.length - publishedCount;

    return (

        <div className="admin-partners-page">

            {/* HEADER */}

            <header className="ap-header">

                <div className="ap-header-left">

                    <div className="ap-heading-icon">
                        <Handshake size={25} />
                    </div>

                    <div>
                        <h1>Partner Management</h1>
                        <p>
                            Add and manage Smarttopia partner companies.
                        </p>
                    </div>

                </div>

                <button
                    className="ap-back-btn"
                    onClick={() => navigate(dashboardPath)}
                >
                    <ArrowLeft size={18} />
                    Dashboard
                </button>

            </header>

            {/* STATISTICS */}

            <section className="ap-stats">

                <div className="ap-stat-card">
                    <div className="ap-stat-icon blue">
                        <Building2 size={22} />
                    </div>

                    <div>
                        <span>Total Partners</span>
                        <h2>{partners.length}</h2>
                    </div>
                </div>

                <div className="ap-stat-card">
                    <div className="ap-stat-icon green">
                        <CheckCircle size={22} />
                    </div>

                    <div>
                        <span>Published</span>
                        <h2>{publishedCount}</h2>
                    </div>
                </div>

                <div className="ap-stat-card">
                    <div className="ap-stat-icon orange">
                        <Eye size={22} />
                    </div>

                    <div>
                        <span>Unpublished</span>
                        <h2>{unpublishedCount}</h2>
                    </div>
                </div>

                <div className="ap-stat-card">
                    <div className="ap-stat-icon purple">
                        <Search size={22} />
                    </div>

                    <div>
                        <span>Search Results</span>
                        <h2>{filteredPartners.length}</h2>
                    </div>
                </div>

            </section>

            {/* TOOLBAR */}

            <section className="ap-toolbar">

                <div>
                    <h2>Partner Companies</h2>
                    <p>Manage company names and logos.</p>
                </div>

                <div className="ap-toolbar-actions">

                    <div className="ap-search">
                        <Search size={19} />

                        <input
                            type="text"
                            placeholder="Search company..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />

                        {search && (
                            <button
                                type="button"
                                onClick={() => setSearch("")}
                            >
                                <X size={17} />
                            </button>
                        )}
                    </div>

                    <button
                        className="ap-refresh-btn"
                        onClick={fetchPartners}
                        disabled={loading}
                        title="Refresh partners"
                    >
                        <RefreshCw
                            size={18}
                            className={loading ? "ap-spinning" : ""}
                        />
                    </button>

                    <button
                        className="ap-add-btn"
                        onClick={openAddForm}
                    >
                        <Plus size={19} />
                        Add Partner
                    </button>

                </div>

            </section>

            {/* ADD / EDIT FORM */}

            {showForm && (

                <section className="ap-form-container">

                    <div className="ap-form-header">

                        <div>
                            <span className="ap-form-label">
                                PARTNER DETAILS
                            </span>

                            <h2>
                                {editingId
                                    ? "Edit Partner"
                                    : "Add New Partner"}
                            </h2>

                            <p>
                                Enter company name and upload its logo.
                            </p>
                        </div>

                        <button
                            type="button"
                            className="ap-close-btn"
                            onClick={closeForm}
                            disabled={saving}
                        >
                            <X size={22} />
                        </button>

                    </div>

                    <form onSubmit={handleSubmit}>

                        <div className="ap-form-grid">

                            <div className="ap-form-group">
                                <label>Company Name *</label>

                                <input
                                    type="text"
                                    placeholder="Example: Google"
                                    value={companyName}
                                    onChange={(e) =>
                                        setCompanyName(e.target.value)
                                    }
                                    maxLength={150}
                                    required
                                />
                            </div>

                            <div className="ap-form-group">
                                <label>Company Logo *</label>

                                <input
                                    type="file"
                                    accept=".png,.jpg,.jpeg,.webp"
                                    onChange={handleLogoChange}
                                    required={!editingId}
                                />

                                <small>
                                    Accepted formats: PNG, JPG, JPEG, WEBP
                                </small>
                            </div>

                            {logoPreview && (

                                <div className="ap-logo-preview">
                                    <label>Logo Preview</label>

                                    <div>
                                        <img
                                            src={logoPreview}
                                            alt="Company logo preview"
                                        />
                                    </div>
                                </div>

                            )}

                        </div>

                        <div className="ap-form-actions">

                            <button
                                type="button"
                                className="ap-cancel-btn"
                                onClick={closeForm}
                                disabled={saving}
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                className="ap-save-btn"
                                disabled={saving}
                            >
                                {saving ? (
                                    <>
                                        <RefreshCw
                                            size={17}
                                            className="ap-spinning"
                                        />
                                        Saving...
                                    </>
                                ) : (
                                    <>
                                        <Plus size={18} />
                                        {editingId
                                            ? "Update Partner"
                                            : "Add Partner"}
                                    </>
                                )}
                            </button>

                        </div>

                    </form>

                </section>

            )}

            {/* PARTNER LIST */}

            <section className="ap-partner-section">

                <div className="ap-section-heading">
                    <div>
                        <h2>Partner Library</h2>
                        <p>
                            {filteredPartners.length} partner
                            {filteredPartners.length !== 1 ? "s" : ""} found
                        </p>
                    </div>
                </div>

                {loading ? (

                    <div className="ap-loading">
                        <RefreshCw
                            size={32}
                            className="ap-spinning"
                        />
                        <p>Loading partners...</p>
                    </div>

                ) : error ? (

                    <div className="ap-error">
                        <p>{error}</p>

                        <button onClick={fetchPartners}>
                            Try Again
                        </button>
                    </div>

                ) : filteredPartners.length === 0 ? (

                    <div className="ap-empty">

                        <div className="ap-empty-icon">
                            <Building2 size={35} />
                        </div>

                        <h3>
                            {search
                                ? "No matching partners found"
                                : "No partners available"}
                        </h3>

                        <p>
                            {search
                                ? "Try another company name."
                                : "Start by adding your first partner company."}
                        </p>

                        {!search && (
                            <button onClick={openAddForm}>
                                <Plus size={18} />
                                Add First Partner
                            </button>
                        )}

                    </div>

                ) : (

                    <div className="ap-partner-grid">

                        {filteredPartners.map((partner) => (

                            <article
                                className="ap-partner-card"
                                key={partner.id}
                            >

                                <div className="ap-partner-logo">

                                    {partner.logo_url ? (
                                        <img
                                            src={getImageURL(partner.logo_url)}
                                            alt={partner.company_name}
                                            onError={(e) => {
                                                e.currentTarget.style.display = "none";
                                                e.currentTarget.nextSibling.style.display = "flex";
                                            }}
                                        />
                                    ) : null}

                                    <div
                                        className="ap-logo-placeholder"
                                        style={{
                                            display: partner.logo_url
                                                ? "none"
                                                : "flex"
                                        }}
                                    >
                                        <ImageIcon size={35} />
                                        <span>No Logo</span>
                                    </div>

                                </div>

                                <div className="ap-partner-content">

                                    <h3>{partner.company_name}</h3>

                                    <span
                                        className={`ap-status-badge ${
                                            partner.is_published
                                                ? "published"
                                                : "unpublished"
                                        }`}
                                    >
                                        {partner.is_published
                                            ? "Published"
                                            : "Unpublished"}
                                    </span>

                                    <div className="ap-partner-actions">

                                        <button
                                            className="ap-edit-btn"
                                            onClick={() => openEditForm(partner)}
                                        >
                                            <Edit size={16} />
                                            Edit
                                        </button>

                                        <button
                                            className="ap-publish-btn"
                                            onClick={() => handlePublish(partner)}
                                        >
                                            {partner.is_published
                                                ? "Unpublish"
                                                : "Publish"}
                                        </button>

                                        <button
                                            className="ap-delete-btn"
                                            onClick={() => handleDelete(partner)}
                                            disabled={deletingId === partner.id}
                                        >
                                            {deletingId === partner.id ? (
                                                <RefreshCw
                                                    size={16}
                                                    className="ap-spinning"
                                                />
                                            ) : (
                                                <Trash2 size={16} />
                                            )}
                                            Delete
                                        </button>

                                    </div>

                                </div>

                            </article>

                        ))}

                    </div>

                )}

            </section>

            {/* FOOTER */}

            <footer className="ap-footer">
                <p>
                    © {new Date().getFullYear()} Smarttopia EduTech.
                    Partner Management.
                </p>
            </footer>

        </div>

    );

}

export default AdminPartners;