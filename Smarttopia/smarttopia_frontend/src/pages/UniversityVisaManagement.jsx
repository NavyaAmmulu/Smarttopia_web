import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Globe } from "lucide-react";
import API from "../services/api";

function UniversityVisaManagement() {
    const navigate = useNavigate();
    const [students, setStudents] = useState([]);
    const [msg, setMsg] = useState("");

    useEffect(() => {
        API.get("/university/international-students")
            .then((r) => setStudents(r.data?.students || []))
            .catch(() => setStudents([]));
    }, []);

    const handleUpdateStatus = async (caseId, visa_status) => {
        await API.put(`/university/international-students/${caseId}/visa-status`, { visa_status });
        setStudents((prev) => prev.map((s) => (s.case_id === caseId ? { ...s, visa_status } : s)));
        setMsg("Visa status updated.");
    };

    return (
        <div style={{ minHeight: "100vh", background: "#f5f7fb", padding: "28px 24px", fontFamily: "Inter, Segoe UI, sans-serif" }}>
            <div style={{ maxWidth: "1100px", margin: "0 auto" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "22px" }}>
                    <button type="button" onClick={() => navigate("/university-masters")} style={{ display: "inline-flex", alignItems: "center", gap: "6px", padding: "8px 14px", borderRadius: "10px", border: "1px solid #e2e8f0", background: "#fff", cursor: "pointer", fontWeight: 600 }}>
                        <ArrowLeft size={16} /> Back
                    </button>
                    <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 800, color: "#0f172a", display: "flex", alignItems: "center", gap: "8px" }}>
                        <Globe size={22} color="#16a34a" /> International Students & Visa Tracking
                    </h1>
                </div>

                {msg && <div style={{ marginBottom: "14px", padding: "10px 14px", borderRadius: "10px", background: "#f0fdf4", color: "#15803d", fontWeight: 600 }}>{msg}</div>}

                <div style={{ background: "#fff", borderRadius: "14px", border: "1px solid #e2e8f0", overflowX: "auto" }}>
                    {students.length === 0 ? (
                        <div style={{ padding: "32px", textAlign: "center", color: "#64748b" }}>No international students enrolled yet.</div>
                    ) : (
                        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13.5px" }}>
                            <thead>
                                <tr style={{ borderBottom: "1px solid #e2e8f0", color: "#64748b", textAlign: "left" }}>
                                    <th style={{ padding: "12px 14px" }}>Student</th>
                                    <th style={{ padding: "12px 14px" }}>Program</th>
                                    <th style={{ padding: "12px 14px" }}>Destination</th>
                                    <th style={{ padding: "12px 14px" }}>Study Mode</th>
                                    <th style={{ padding: "12px 14px" }}>Visa Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {students.map((s) => (
                                    <tr key={s.case_id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                                        <td style={{ padding: "12px 14px", fontWeight: 600 }}>{s.student_name}</td>
                                        <td style={{ padding: "12px 14px" }}>{s.program_name}</td>
                                        <td style={{ padding: "12px 14px" }}>{s.destination_country || "—"}</td>
                                        <td style={{ padding: "12px 14px" }}>{s.study_mode}</td>
                                        <td style={{ padding: "12px 14px" }}>
                                            <select
                                                value={s.visa_status}
                                                onChange={(e) => handleUpdateStatus(s.case_id, e.target.value)}
                                                style={{ padding: "6px 10px", borderRadius: "8px", border: "1px solid #cbd5e1" }}
                                            >
                                                <option value="not_started">Not Started</option>
                                                <option value="documents_preparing">Documents Being Prepared</option>
                                                <option value="university_docs_issued">University Documents Issued</option>
                                                <option value="submitted">Visa Application Submitted</option>
                                                <option value="decision_pending">Decision Pending</option>
                                                <option value="approved">Approved</option>
                                                <option value="refused">Refused</option>
                                            </select>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>
        </div>
    );
}

export default UniversityVisaManagement;
