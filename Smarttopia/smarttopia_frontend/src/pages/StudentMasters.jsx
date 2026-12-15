import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Globe, GraduationCap } from "lucide-react";
import { getMyDegreeApplications, getMyInternationalCase } from "../services/mastersApi";

function StudentMasters() {
    const navigate = useNavigate();
    const [applications, setApplications] = useState([]);
    const [intlCase, setIntlCase] = useState(null);

    useEffect(() => {
        getMyDegreeApplications().then((r) => setApplications(r.data?.applications || [])).catch(() => {});
        getMyInternationalCase().then((r) => setIntlCase(r.data?.case || null)).catch(() => {});
    }, []);

    return (
        <div style={{ minHeight: "100vh", background: "#f5f7fb", padding: "28px 24px", fontFamily: "Inter, Segoe UI, sans-serif" }}>
            <div style={{ maxWidth: "1040px", margin: "0 auto" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "22px" }}>
                    <button type="button" onClick={() => navigate("/dashboard")} style={{ display: "inline-flex", alignItems: "center", gap: "6px", padding: "8px 14px", borderRadius: "10px", border: "1px solid #e2e8f0", background: "#fff", cursor: "pointer", fontWeight: 600 }}>
                        <ArrowLeft size={16} /> Dashboard
                    </button>
                    <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 800, color: "#0f172a" }}>My Global Degree Journey</h1>
                </div>

                <div style={{ background: "#fff", borderRadius: "14px", border: "1px solid #e2e8f0", padding: "20px", marginBottom: "20px" }}>
                    <h3 style={{ margin: "0 0 12px", fontSize: "17px", fontWeight: 700, display: "flex", alignItems: "center", gap: "8px" }}>
                        <GraduationCap size={18} color="#166ef3" /> My Applications
                    </h3>
                    {applications.length === 0 ? (
                        <p style={{ color: "#64748b", fontSize: "14px", margin: 0 }}>No Master's applications yet. Explore programs on Global Degree.</p>
                    ) : (
                        applications.map((a) => (
                            <div key={a.id} style={{ padding: "10px 0", borderBottom: "1px solid #f1f5f9", display: "flex", justifyContent: "space-between" }}>
                                <strong>{a.application_number}</strong>
                                <span style={{ fontSize: "13px", fontWeight: 600, color: "#166ef3" }}>{a.status}</span>
                            </div>
                        ))
                    )}
                </div>

                {intlCase && (
                    <div style={{ background: "#fff", borderRadius: "14px", border: "1px solid #e2e8f0", padding: "20px" }}>
                        <h3 style={{ margin: "0 0 12px", fontSize: "17px", fontWeight: 700, display: "flex", alignItems: "center", gap: "8px" }}>
                            <Globe size={18} color="#16a34a" /> International Study & Visa Tracking
                        </h3>
                        <p style={{ margin: "0 0 6px", fontSize: "14px" }}><strong>Destination:</strong> {intlCase.destination_country || "International"}</p>
                        <p style={{ margin: "0 0 6px", fontSize: "14px" }}><strong>Study Mode:</strong> {intlCase.study_mode}</p>
                        {intlCase.study_mode !== "fully_online" && (
                            <>
                                <p style={{ margin: "0 0 6px", fontSize: "14px" }}><strong>Visa Status:</strong> {intlCase.visa_status}</p>
                                <p style={{ margin: 0, fontSize: "14px" }}><strong>Travel Status:</strong> {intlCase.travel_status}</p>
                            </>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}

export default StudentMasters;
