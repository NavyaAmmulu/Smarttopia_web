import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Eye, Mail, Search } from "lucide-react";
import API from "../services/api";

function AdminEnquiries() {
    const navigate = useNavigate();
    const [enquiries, setEnquiries] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [selected, setSelected] = useState(null);

    const fetchEnquiries = async () => {
        setLoading(true);
        try {
            const params = {};
            if (statusFilter !== "all") params.status = statusFilter;
            if (search.trim()) params.search = search.trim();
            const res = await API.get("/contact/enquiries", { params });
            setEnquiries(res.data?.enquiries || []);
        } catch {
            setEnquiries([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchEnquiries();
    }, [statusFilter]);

    const handleView = async (item) => {
        try {
            const res = await API.get(`/contact/enquiries/${item.id}`);
            const detail = res.data?.enquiry || item;
            setSelected(detail);
            setEnquiries((prev) =>
                prev.map((e) => (e.id === item.id ? { ...e, is_read: true } : e))
            );
        } catch {
            setSelected(item);
        }
    };

    const handleStatusChange = async (id, status) => {
        try {
            const res = await API.patch(`/contact/enquiries/${id}/status`, { status, is_read: true });
            const updated = res.data?.enquiry;
            if (updated) {
                setEnquiries((prev) => prev.map((e) => (e.id === id ? updated : e)));
                if (selected?.id === id) setSelected(updated);
            }
        } catch {}
    };

    return (
        <div style={{ minHeight: "100vh", background: "#f5f7fb", padding: "28px 24px", fontFamily: "Inter, Segoe UI, sans-serif" }}>
            <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px", flexWrap: "wrap", gap: "12px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                        <button
                            type="button"
                            onClick={() => navigate("/super-admin-dashboard")}
                            style={{ display: "inline-flex", alignItems: "center", gap: "6px", padding: "8px 14px", borderRadius: "10px", border: "1px solid #e2e8f0", background: "#ffffff", color: "#334155", fontWeight: 600, cursor: "pointer" }}
                        >
                            <ArrowLeft size={16} /> Back
                        </button>
                        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 800, color: "#0f172a" }}>Contact Enquiries</h1>
                    </div>

                    <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px", background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "0 12px" }}>
                            <Search size={15} color="#94a3b8" />
                            <input
                                type="text"
                                placeholder="Search enquiries..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                onKeyDown={(e) => e.key === "Enter" && fetchEnquiries()}
                                style={{ border: "none", outline: "none", padding: "9px 0", fontSize: "13.5px" }}
                            />
                        </div>
                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            style={{ padding: "9px 12px", borderRadius: "10px", border: "1px solid #e2e8f0", background: "#ffffff", fontSize: "13.5px", fontWeight: 600 }}
                        >
                            <option value="all">All Statuses</option>
                            <option value="new">New</option>
                            <option value="in_progress">In Progress</option>
                            <option value="resolved">Resolved</option>
                        </select>
                    </div>
                </div>

                <div style={{ background: "#ffffff", borderRadius: "14px", border: "1px solid #e2e8f0", overflowX: "auto" }}>
                    {loading ? (
                        <div style={{ padding: "32px", textAlign: "center", color: "#64748b" }}>Loading enquiries...</div>
                    ) : enquiries.length === 0 ? (
                        <div style={{ padding: "32px", textAlign: "center", color: "#64748b" }}>No enquiries found.</div>
                    ) : (
                        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13.5px" }}>
                            <thead>
                                <tr style={{ borderBottom: "1px solid #e2e8f0", color: "#64748b", textAlign: "left" }}>
                                    <th style={{ padding: "12px 14px" }}>Visitor Name</th>
                                    <th style={{ padding: "12px 14px" }}>Email</th>
                                    <th style={{ padding: "12px 14px" }}>Phone</th>
                                    <th style={{ padding: "12px 14px" }}>Subject</th>
                                    <th style={{ padding: "12px 14px" }}>Date</th>
                                    <th style={{ padding: "12px 14px" }}>Status</th>
                                    <th style={{ padding: "12px 14px" }}>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {enquiries.map((item) => (
                                    <tr key={item.id} style={{ borderBottom: "1px solid #f1f5f9", background: item.is_read ? "#ffffff" : "#f8fafc" }}>
                                        <td style={{ padding: "12px 14px", fontWeight: item.is_read ? 500 : 700 }}>{item.full_name || item.name}</td>
                                        <td style={{ padding: "12px 14px" }}>{item.email}</td>
                                        <td style={{ padding: "12px 14px" }}>{item.phone || "—"}</td>
                                        <td style={{ padding: "12px 14px" }}>{item.subject}</td>
                                        <td style={{ padding: "12px 14px" }}>{item.created_at ? new Date(item.created_at).toLocaleDateString() : "—"}</td>
                                        <td style={{ padding: "12px 14px" }}>
                                            <span style={{
                                                padding: "3px 10px",
                                                borderRadius: "999px",
                                                fontSize: "12px",
                                                fontWeight: 600,
                                                background: item.status === "resolved" ? "#dcfce7" : item.status === "in_progress" ? "#fef9c3" : "#dbeafe",
                                                color: item.status === "resolved" ? "#15803d" : item.status === "in_progress" ? "#a16207" : "#1d4ed8"
                                            }}>
                                                {item.status}
                                            </span>
                                        </td>
                                        <td style={{ padding: "12px 14px", display: "flex", gap: "6px" }}>
                                            <button type="button" onClick={() => handleView(item)} style={{ padding: "5px 10px", borderRadius: "6px", border: "1px solid #cbd5e1", background: "#ffffff", cursor: "pointer", fontSize: "12px", fontWeight: 600 }}>
                                                <Eye size={13} /> View
                                            </button>
                                            <button type="button" onClick={() => handleStatusChange(item.id, "in_progress")} style={{ padding: "5px 10px", borderRadius: "6px", border: "1px solid #fde047", background: "#fefce8", cursor: "pointer", fontSize: "12px", fontWeight: 600 }}>
                                                In Progress
                                            </button>
                                            <button type="button" onClick={() => handleStatusChange(item.id, "resolved")} style={{ padding: "5px 10px", borderRadius: "6px", border: "1px solid #86efac", background: "#f0fdf4", color: "#15803d", cursor: "pointer", fontSize: "12px", fontWeight: 600 }}>
                                                <CheckCircle2 size={13} /> Resolve
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>

                {selected && (
                    <div style={{ marginTop: "20px", background: "#ffffff", borderRadius: "14px", border: "1px solid #e2e8f0", padding: "22px" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                            <h3 style={{ margin: 0, fontSize: "18px", color: "#0f172a", display: "flex", alignItems: "center", gap: "8px" }}>
                                <Mail size={18} color="#166ef3" /> {selected.subject}
                            </h3>
                            <button type="button" onClick={() => setSelected(null)} style={{ border: "none", background: "transparent", color: "#64748b", cursor: "pointer", fontWeight: 600 }}>Close</button>
                        </div>
                        <p style={{ margin: "0 0 8px", fontSize: "13.5px", color: "#475569" }}>
                            <strong>From:</strong> {selected.full_name || selected.name} ({selected.email}{selected.phone ? `, ${selected.phone}` : ""})
                        </p>
                        <p style={{ margin: 0, fontSize: "14px", color: "#0f172a", lineHeight: 1.6, whiteSpace: "pre-wrap" }}>{selected.message}</p>
                    </div>
                )}
            </div>
        </div>
    );
}

export default AdminEnquiries;
