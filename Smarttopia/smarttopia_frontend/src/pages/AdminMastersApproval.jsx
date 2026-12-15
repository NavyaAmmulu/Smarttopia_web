import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, CheckCircle2, XCircle } from "lucide-react";
import API from "../services/api";
import { approveMasterProgram, rejectMasterProgram } from "../services/mastersApi";

function AdminMastersApproval() {
    const navigate = useNavigate();
    const [programs, setPrograms] = useState([]);
    const [msg, setMsg] = useState("");

    useEffect(() => {
        API.get("/admin/master-programs")
            .then((r) => setPrograms(r.data?.programs || []))
            .catch(() => setPrograms([]));
    }, []);

    const handleApprove = async (id) => {
        await approveMasterProgram(id);
        setPrograms((prev) => prev.map((p) => (p.id === id ? { ...p, status: "published" } : p)));
        setMsg("Program approved and published.");
    };

    const handleReject = async (id) => {
        const reason = window.prompt("Rejection reason:") || "Rejected by admin";
        await rejectMasterProgram(id, reason);
        setPrograms((prev) => prev.map((p) => (p.id === id ? { ...p, status: "rejected" } : p)));
        setMsg("Program rejected.");
    };

    return (
        <div style={{ minHeight: "100vh", background: "#f5f7fb", padding: "28px 24px", fontFamily: "Inter, Segoe UI, sans-serif" }}>
            <div style={{ maxWidth: "1150px", margin: "0 auto" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "22px" }}>
                    <button type="button" onClick={() => navigate(-1)} style={{ display: "inline-flex", alignItems: "center", gap: "6px", padding: "8px 14px", borderRadius: "10px", border: "1px solid #e2e8f0", background: "#fff", cursor: "pointer", fontWeight: 600 }}>
                        <ArrowLeft size={16} /> Back
                    </button>
                    <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 800, color: "#0f172a" }}>Master's Program Approval</h1>
                </div>

                {msg && <div style={{ marginBottom: "14px", padding: "10px 14px", borderRadius: "10px", background: "#f0fdf4", color: "#15803d", fontWeight: 600 }}>{msg}</div>}

                <div style={{ display: "grid", gap: "12px" }}>
                    {programs.length === 0 ? (
                        <div style={{ background: "#fff", borderRadius: "14px", border: "1px solid #e2e8f0", padding: "32px", textAlign: "center", color: "#64748b" }}>
                            No Master's programs submitted yet.
                        </div>
                    ) : (
                        programs.map((p) => (
                            <div key={p.id} style={{ background: "#fff", borderRadius: "12px", border: "1px solid #e2e8f0", padding: "16px 20px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
                                <div>
                                    <strong style={{ fontSize: "16px", color: "#0f172a" }}>{p.program_name} ({p.degree_type})</strong>
                                    <div style={{ fontSize: "13px", color: "#64748b" }}>
                                        {p.university_name} • {p.duration_years} Year • {p.study_mode} • Status: <strong>{p.status}</strong>
                                    </div>
                                </div>
                                <div style={{ display: "flex", gap: "8px" }}>
                                    {p.status !== "published" && (
                                        <button type="button" onClick={() => handleApprove(p.id)} style={{ display: "inline-flex", alignItems: "center", gap: "5px", padding: "7px 14px", borderRadius: "8px", border: "none", background: "#16a34a", color: "#fff", fontWeight: 600, cursor: "pointer" }}>
                                            <CheckCircle2 size={14} /> Approve & Publish
                                        </button>
                                    )}
                                    {p.status !== "rejected" && (
                                        <button type="button" onClick={() => handleReject(p.id)} style={{ display: "inline-flex", alignItems: "center", gap: "5px", padding: "7px 14px", borderRadius: "8px", border: "1px solid #fecaca", background: "#fef2f2", color: "#dc2626", fontWeight: 600, cursor: "pointer" }}>
                                            <XCircle size={14} /> Reject
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
}

export default AdminMastersApproval;
