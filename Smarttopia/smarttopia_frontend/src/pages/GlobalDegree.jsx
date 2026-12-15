import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { GraduationCap, Globe, Search, Calendar, BookOpen, ArrowRight } from "lucide-react";
import API from "../services/api";

function GlobalDegree() {
    const navigate = useNavigate();
    const [programs, setPrograms] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [countryFilter, setCountryFilter] = useState("");
    const [modeFilter, setModeFilter] = useState("");
    const [applyingId, setApplyingId] = useState(null);
    const [message, setMessage] = useState("");

    const fetchPrograms = () => {
        setLoading(true);
        const params = {};
        if (search.trim()) params.search = search.trim();
        if (countryFilter) params.country = countryFilter;
        if (modeFilter) params.study_mode = modeFilter;

        API.get("/global-degree/programs", { params })
            .then((res) => setPrograms(res.data?.programs || []))
            .catch(() => setPrograms([]))
            .finally(() => setLoading(false));
    };

    useEffect(() => {
        fetchPrograms();
    }, [countryFilter, modeFilter]);

    const handleApply = async (programId) => {
        const token = localStorage.getItem("access_token");
        const role = localStorage.getItem("user_role");
        if (!token || role !== "student") {
            navigate("/login");
            return;
        }
        setApplyingId(programId);
        setMessage("");
        try {
            const res = await API.post("/degree-applications", { program_id: programId, submit: true });
            setMessage(`Application submitted! Reference: ${res.data?.application?.application_number}`);
        } catch (err) {
            setMessage(err.response?.data?.message || "Unable to submit application.");
        } finally {
            setApplyingId(null);
        }
    };

    return (
        <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", background: "#f8fafc", fontFamily: "Inter, Segoe UI, sans-serif" }}>


            <main style={{ flex: 1, maxWidth: "1240px", width: "100%", margin: "0 auto", padding: "36px 20px 60px" }}>
                <div style={{ marginBottom: "28px", textAlign: "center" }}>
                    <h1 style={{ margin: "0 0 8px", fontSize: "32px", fontWeight: 800, color: "#0f172a" }}>
                        Global Degree Programs
                    </h1>
                    <p style={{ margin: 0, fontSize: "15.5px", color: "#64748b" }}>
                        Explore accredited international Master's Degree programs from partner universities.
                    </p>
                </div>

                <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", marginBottom: "24px", background: "#ffffff", padding: "16px", borderRadius: "14px", border: "1px solid #e2e8f0" }}>
                    <div style={{ flex: 1, minWidth: "220px", display: "flex", alignItems: "center", gap: "8px", border: "1px solid #cbd5e1", borderRadius: "10px", padding: "0 12px" }}>
                        <Search size={16} color="#94a3b8" />
                        <input
                            type="text"
                            placeholder="Search Master's programs..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && fetchPrograms()}
                            style={{ border: "none", outline: "none", width: "100%", padding: "10px 0", fontSize: "14px" }}
                        />
                    </div>
                    <select value={modeFilter} onChange={(e) => setModeFilter(e.target.value)} style={{ padding: "10px 14px", borderRadius: "10px", border: "1px solid #cbd5e1", fontSize: "14px" }}>
                        <option value="">All Study Modes</option>
                        <option value="fully_online">Fully Online</option>
                        <option value="fully_offline">Fully Offline</option>
                        <option value="online_offline">Online + Offline</option>
                    </select>
                    <button type="button" onClick={fetchPrograms} style={{ padding: "10px 20px", borderRadius: "10px", border: "none", background: "#166ef3", color: "#ffffff", fontWeight: 600, cursor: "pointer" }}>
                        Search
                    </button>
                </div>

                {message && (
                    <div style={{ marginBottom: "20px", padding: "12px 16px", borderRadius: "10px", background: "#eff6ff", border: "1px solid #bfdbfe", color: "#1d4ed8", fontWeight: 600 }}>
                        {message}
                    </div>
                )}

                {loading ? (
                    <div style={{ textAlign: "center", padding: "48px", color: "#64748b" }}>Loading Master's programs...</div>
                ) : programs.length === 0 ? (
                    <div style={{ textAlign: "center", padding: "48px", background: "#ffffff", borderRadius: "16px", border: "1px solid #e2e8f0", color: "#64748b" }}>
                        No published Master's Degree programs available yet.
                    </div>
                ) : (
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(330px, 1fr))", gap: "20px" }}>
                        {programs.map((p) => (
                            <article key={p.id} style={{ background: "#ffffff", borderRadius: "16px", border: "1px solid #e2e8f0", padding: "22px", display: "flex", flexDirection: "column", gap: "12px", boxShadow: "0 4px 12px rgba(15, 23, 42, 0.04)" }}>
                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                    <span style={{ fontSize: "12.5px", fontWeight: 700, color: "#166ef3", background: "#eff6ff", padding: "4px 10px", borderRadius: "999px" }}>
                                        {p.degree_type}
                                    </span>
                                    <span style={{ fontSize: "12.5px", color: "#64748b", display: "inline-flex", alignItems: "center", gap: "4px" }}>
                                        <Globe size={14} /> {p.country || "International"}
                                    </span>
                                </div>

                                <h3 style={{ margin: 0, fontSize: "18px", fontWeight: 800, color: "#0f172a" }}>{p.program_name}</h3>
                                <div style={{ fontSize: "13.5px", fontWeight: 600, color: "#475569" }}>{p.university_name}</div>

                                <div style={{ display: "flex", gap: "12px", fontSize: "12.5px", color: "#64748b", flexWrap: "wrap" }}>
                                    <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                                        <Calendar size={14} /> {p.duration_years} Year{p.duration_years > 1 ? "s" : ""}
                                    </span>
                                    <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                                        <BookOpen size={14} /> {p.study_mode.replace("_", " ")}
                                    </span>
                                </div>

                                <div style={{ marginTop: "auto", paddingTop: "12px", borderTop: "1px solid #f1f5f9", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                    <div>
                                        <div style={{ fontSize: "11.5px", color: "#64748b" }}>Total Tuition</div>
                                        <strong style={{ fontSize: "16px", color: "#0f172a" }}>{p.currency} {Number(p.total_fee || 0).toLocaleString()}</strong>
                                    </div>
                                    <button
                                        type="button"
                                        disabled={applyingId === p.id}
                                        onClick={() => handleApply(p.id)}
                                        style={{ display: "inline-flex", alignItems: "center", gap: "6px", padding: "9px 16px", borderRadius: "10px", border: "none", background: "#166ef3", color: "#ffffff", fontWeight: 600, fontSize: "13.5px", cursor: "pointer" }}
                                    >
                                        <span>{applyingId === p.id ? "Applying..." : "Apply Now"}</span>
                                        <ArrowRight size={15} />
                                    </button>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </main>


        </div>
    );
}

export default GlobalDegree;
