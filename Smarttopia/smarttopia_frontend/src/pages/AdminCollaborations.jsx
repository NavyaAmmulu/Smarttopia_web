import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Eye, Handshake, XCircle } from "lucide-react";
import API from "../services/api";

function AdminCollaborations() {
    const navigate = useNavigate();
    const [items, setItems] = useState([]);
    const [statusFilter, setStatusFilter] = useState("");
    const [serviceFilter, setServiceFilter] = useState("");
    const [selected, setSelected] = useState(null);
    const [notes, setNotes] = useState("");
    const [msg, setMsg] = useState("");

    const loadItems = () => {
        const params = {};
        if (statusFilter) params.status = statusFilter;
        if (serviceFilter) params.interested_service = serviceFilter;
        API.get("/admin/collaborations", { params })
            .then((r) => setItems(r.data?.collaborations || []))
            .catch(() => setItems([]));
    };

    useEffect(() => {
        loadItems();
    }, [statusFilter, serviceFilter]);

    const handleUpdate = async (id, status) => {
        const res = await API.patch(`/admin/collaborations/${id}`, { status, admin_notes: notes });
        const updated = res.data?.collaboration;
        if (updated) {
            setItems((prev) => prev.map((x) => (x.id === id ? updated : x)));
            if (selected?.id === id) setSelected(updated);
        }
        setMsg(`Request marked as ${status}.`);
    };

    return (
        <div style={{ minHeight: "100vh", background: "#f5f7fb", padding: "28px 24px", fontFamily: "Inter, Segoe UI, sans-serif" }}>
            <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px", flexWrap: "wrap", gap: "12px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                        <button type="button" onClick={() => navigate(-1)} style={{ display: "inline-flex", alignItems: "center", gap: "6px", padding: "8px 14px", borderRadius: "10px", border: "1px solid #e2e8f0", background: "#fff", cursor: "pointer", fontWeight: 600 }}>
                            <ArrowLeft size={16} /> Back
                        </button>
                        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 800, color: "#0f172a", display: "flex", alignItems: "center", gap: "8px" }}>
                            <Handshake size={22} color="#166ef3" /> Collaboration Requests
                        </h1>
                    </div>

                    <div style={{ display: "flex", gap: "10px" }}>
                        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ padding: "8px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", background: "#fff" }}>
                            <option value="">All Statuses</option>
                            <option value="pending">Pending</option>
                            <option value="in_review">In Review</option>
                            <option value="approved">Approved</option>
                            <option value="rejected">Rejected</option>
                        </select>
                        <select value={serviceFilter} onChange={(e) => setServiceFilter(e.target.value)} style={{ padding: "8px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", background: "#fff" }}>
                            <option value="">All Services</option>
                            <option value="Online Courses">Online Courses</option>
                            <option value="Professional Certifications">Professional Certifications</option>
                            <option value="Bootcamps">Bootcamps</option>
                            <option value="University Partnerships">University Partnerships</option>
                            <option value="Corporate Training">Corporate Training</option>
                            <option value="Internships">Internships</option>
                            <option value="AI Learning">AI Learning</option>
                            <option value="Student Community">Student Community</option>
                        </select>
                    </div>
                </div>

                {msg && <div style={{ marginBottom: "14px", padding: "10px 14px", borderRadius: "10px", background: "#f0fdf4", color: "#15803d", fontWeight: 600 }}>{msg}</div>}

                <div style={{ background: "#fff", borderRadius: "14px", border: "1px solid #e2e8f0", overflowX: "auto" }}>
                    {items.length === 0 ? (
                        <div style={{ padding: "32px", textAlign: "center", color: "#64748b" }}>No collaboration requests found.</div>
                    ) : (
                        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13.5px" }}>
                            <thead>
                                <tr style={{ borderBottom: "1px solid #e2e8f0", color: "#64748b", textAlign: "left" }}>
                                    <th style={{ padding: "12px 14px" }}>Applicant</th>
                                    <th style={{ padding: "12px 14px" }}>Organization</th>
                                    <th style={{ padding: "12px 14px" }}>Service</th>
                                    <th style={{ padding: "12px 14px" }}>Status</th>
                                    <th style={{ padding: "12px 14px" }}>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {items.map((item) => (
                                    <tr key={item.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                                        <td style={{ padding: "12px 14px" }}><strong>{item.full_name}</strong><div style={{ fontSize: "12px", color: "#64748b" }}>{item.email}</div></td>
                                        <td style={{ padding: "12px 14px" }}>{item.organization} ({item.designation})</td>
                                        <td style={{ padding: "12px 14px" }}>{item.interested_service}</td>
                                        <td style={{ padding: "12px 14px" }}>{item.status}</td>
                                        <td style={{ padding: "12px 14px", display: "flex", gap: "6px" }}>
                                            <button type="button" onClick={() => { setSelected(item); setNotes(item.admin_notes || ""); }} style={{ padding: "5px 10px", borderRadius: "6px", border: "1px solid #cbd5e1", background: "#fff", cursor: "pointer", fontSize: "12px" }}><Eye size={13} /> View</button>
                                            <button type="button" onClick={() => handleUpdate(item.id, "approved")} style={{ padding: "5px 10px", borderRadius: "6px", border: "1px solid #86efac", background: "#f0fdf4", color: "#15803d", cursor: "pointer", fontSize: "12px" }}><CheckCircle2 size={13} /> Approve</button>
                                            <button type="button" onClick={() => handleUpdate(item.id, "rejected")} style={{ padding: "5px 10px", borderRadius: "6px", border: "1px solid #fecaca", background: "#fef2f2", color: "#dc2626", cursor: "pointer", fontSize: "12px" }}><XCircle size={13} /> Reject</button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>

                {selected && (
                    <div style={{ marginTop: "20px", background: "#fff", borderRadius: "14px", border: "1px solid #e2e8f0", padding: "22px" }}>
                        <h3 style={{ margin: "0 0 8px" }}>{selected.full_name} — {selected.organization}</h3>
                        <p style={{ margin: "0 0 8px", fontSize: "13.5px", color: "#475569" }}>
                            {selected.email} • {selected.phone} • {selected.collaboration_type}
                        </p>
                        <p style={{ margin: "0 0 12px", fontSize: "14px", color: "#0f172a" }}>{selected.proposal}</p>
                        <textarea rows={2} placeholder="Internal Admin Notes..." value={notes} onChange={(e) => setNotes(e.target.value)} style={{ width: "100%", padding: "8px 10px", borderRadius: "8px", border: "1px solid #cbd5e1", marginBottom: "10px" }} />
                        <button type="button" onClick={() => handleUpdate(selected.id, selected.status)} style={{ padding: "8px 14px", borderRadius: "8px", border: "none", background: "#166ef3", color: "#fff", fontWeight: 600, cursor: "pointer" }}>
                            Save Notes
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}

export default AdminCollaborations;
