import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    Award,
    BadgeCheck,
    ShieldX,
    Search,
    ArrowLeft
} from "lucide-react";

import API from "../services/api";
import "./AdminCertificates.css";

function AdminCertificates() {
    const [certificates, setCertificates] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState("all"); // all | valid | revoked
    const [actingId, setActingId] = useState(null);
    const [message, setMessage] = useState("");

    useEffect(() => {
        fetchCertificates();
    }, []);

    const fetchCertificates = async () => {
        try {
            const response = await API.get("/admin/certificates");

            setCertificates(response.data.certificates || []);

        } catch (error) {
            console.error("Certificates Error:", error);
            setMessage("Unable to load certificates.");

        } finally {
            setLoading(false);
        }
    };

    // Revoke leda restore
    const handleToggle = async (cert) => {
        const revoking = cert.is_valid;

        const sure = window.confirm(
            revoking
                ? `Revoke this certificate for ${cert.student_name}? It will stop verifying.`
                : `Restore this certificate for ${cert.student_name}?`
        );

        if (!sure) return;

        setActingId(cert.id);
        setMessage("");

        try {
            await API.put(
                `/admin/certificates/${cert.id}/${revoking ? "revoke" : "restore"}`
            );

            setCertificates((current) =>
                current.map((item) =>
                    item.id === cert.id
                        ? { ...item, is_valid: !revoking }
                        : item
                )
            );

            setMessage(
                revoking ? "Certificate revoked." : "Certificate restored."
            );

        } catch (error) {
            setMessage(
                error.response?.data?.message ||
                "Could not update the certificate."
            );

        } finally {
            setActingId(null);
        }
    };

    const formatDate = (date) => {
        if (!date) return "-";

        return new Date(date.replace(" ", "T")).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });
    };

    const validCount = certificates.filter((c) => c.is_valid).length;
    const revokedCount = certificates.length - validCount;

    const visible = certificates.filter((cert) => {
        if (filter === "valid" && !cert.is_valid) return false;
        if (filter === "revoked" && cert.is_valid) return false;

        return `${cert.student_name || ""} ${cert.student_email || ""} ${cert.course_name || ""} ${cert.certificate_number || ""}`
            .toLowerCase()
            .includes(search.toLowerCase());
    });

    return (
        <div className="admin-cert-page">

            <Link to="/admin-dashboard" className="admin-cert-back">
                <ArrowLeft size={18} /> Dashboard
            </Link>

            <div className="admin-cert-header">
                <h1>Certificates</h1>
                <p>View issued certificates and revoke or restore them.</p>
            </div>

            {/* Summary */}
            <div className="admin-cert-summary">

                <div className="admin-cert-card">
                    <Award size={28} />
                    <div>
                        <p>Total Certificates</p>
                        <h2>{certificates.length}</h2>
                    </div>
                </div>

                <div className="admin-cert-card">
                    <BadgeCheck size={28} />
                    <div>
                        <p>Valid</p>
                        <h2>{validCount}</h2>
                    </div>
                </div>

                <div className="admin-cert-card">
                    <ShieldX size={28} />
                    <div>
                        <p>Revoked</p>
                        <h2>{revokedCount}</h2>
                    </div>
                </div>

            </div>

            {/* Table */}
            <div className="admin-cert-section">

                <div className="admin-cert-toolbar">
                    <h2>Issued Certificates</h2>

                    <div className="admin-cert-tools">

                        <select
                            value={filter}
                            onChange={(e) => setFilter(e.target.value)}
                            aria-label="Filter certificates"
                        >
                            <option value="all">All</option>
                            <option value="valid">Valid</option>
                            <option value="revoked">Revoked</option>
                        </select>

                        <div className="admin-cert-search">
                            <Search size={18} />
                            <input
                                type="text"
                                placeholder="Search student, course or ID..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </div>

                    </div>
                </div>

                {message && <p className="admin-cert-message">{message}</p>}

                {loading ? (
                    <p className="admin-cert-empty">Loading certificates...</p>
                ) : visible.length === 0 ? (
                    <p className="admin-cert-empty">No certificates found.</p>
                ) : (
                    <div className="admin-cert-table-wrapper">

                        <table className="admin-cert-table">

                            <thead>
                                <tr>
                                    <th>Student</th>
                                    <th>Email</th>
                                    <th>Course</th>
                                    <th>Certificate ID</th>
                                    <th>Issued</th>
                                    <th>Status</th>
                                    <th>Action</th>
                                </tr>
                            </thead>

                            <tbody>
                                {visible.map((cert) => (
                                    <tr key={cert.id}>

                                        <td>{cert.student_name}</td>
                                        <td>{cert.student_email}</td>
                                        <td>{cert.course_name}</td>

                                        <td className="admin-cert-id">
                                            {cert.certificate_number}
                                        </td>

                                        <td>{formatDate(cert.issued_at)}</td>

                                        <td>
                                            <span
                                                className={
                                                    cert.is_valid
                                                        ? "admin-cert-badge valid"
                                                        : "admin-cert-badge revoked"
                                                }
                                            >
                                                {cert.is_valid ? "Valid" : "Revoked"}
                                            </span>
                                        </td>

                                        <td>
                                            <button
                                                className={
                                                    cert.is_valid
                                                        ? "admin-cert-btn danger"
                                                        : "admin-cert-btn"
                                                }
                                                onClick={() => handleToggle(cert)}
                                                disabled={actingId === cert.id}
                                            >
                                                {actingId === cert.id
                                                    ? "Please wait..."
                                                    : cert.is_valid
                                                        ? "Revoke"
                                                        : "Restore"}
                                            </button>
                                        </td>

                                    </tr>
                                ))}
                            </tbody>

                        </table>

                    </div>
                )}

            </div>

        </div>
    );
}

export default AdminCertificates;
