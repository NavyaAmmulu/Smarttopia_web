import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, BarChart3 } from "lucide-react";
import API from "../services/api";

function UniversityMastersAnalytics() {
    const navigate = useNavigate();
    const [stats, setStats] = useState(null);
    const [error, setError] = useState("");

    useEffect(() => {
        API.get("/university/masters-analytics")
            .then((r) => setStats(r.data))
            .catch((e) => setError(e.response?.data?.message || "Unable to load analytics."));
    }, []);

    return (
        <div style={{ minHeight: "100vh", background: "#f5f7fb", padding: "28px 24px", fontFamily: "Inter, Segoe UI, sans-serif" }}>
            <div style={{ maxWidth: "1100px", margin: "0 auto" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "22px" }}>
                    <button type="button" onClick={() => navigate("/university-masters")} style={{ display: "inline-flex", alignItems: "center", gap: "6px", padding: "8px 14px", borderRadius: "10px", border: "1px solid #e2e8f0", background: "#fff", cursor: "pointer", fontWeight: 600 }}>
                        <ArrowLeft size={16} /> Back
                    </button>
                    <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 800, color: "#0f172a", display: "flex", alignItems: "center", gap: "8px" }}>
                        <BarChart3 size={22} color="#166ef3" /> Master's Program Analytics
                    </h1>
                </div>

                {error && <div style={{ padding: "12px", borderRadius: "10px", background: "#fef2f2", color: "#dc2626", marginBottom: "16px" }}>{error}</div>}

                {stats && (
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "16px" }}>
                        {[
                            { label: "Total Programs", val: stats.total_programs },
                            { label: "Published Programs", val: stats.published_programs },
                            { label: "Total Applications", val: stats.total_applications },
                            { label: "Pending Applications", val: stats.pending_applications },
                            { label: "Confirmed Enrollments", val: stats.confirmed_enrollments },
                            { label: "Confirmed Revenue", val: stats.confirmed_revenue },
                        ].map((c, idx) => (
                            <div key={idx} style={{ background: "#fff", borderRadius: "14px", border: "1px solid #e2e8f0", padding: "18px" }}>
                                <div style={{ fontSize: "13px", color: "#64748b", fontWeight: 600 }}>{c.label}</div>
                                <div style={{ fontSize: "26px", fontWeight: 800, color: "#0f172a", marginTop: "6px" }}>{c.val}</div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

export default UniversityMastersAnalytics;
