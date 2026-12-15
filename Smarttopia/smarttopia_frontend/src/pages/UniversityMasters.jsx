import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, BookOpen, CheckCircle2, Plus, Send } from "lucide-react";
import {
    createUniversityMasterProgram,
    getUniversityApplications,
    getUniversityMasterPrograms,
    issueUniversityOffer,
    submitUniversityMasterProgram
} from "../services/mastersApi";

function UniversityMasters() {
    const navigate = useNavigate();
    const [tab, setTab] = useState("programs");
    const [programs, setPrograms] = useState([]);
    const [applications, setApplications] = useState([]);
    const [error, setError] = useState("");
    const [msg, setMsg] = useState("");
    const [showForm, setShowForm] = useState(false);

    const [form, setForm] = useState({
        program_name: "",
        degree_type: "MSc",
        specialization: "",
        campus: "",
        description: "",
        duration_years: 2,
        study_mode: "online_offline",
        currency: "GBP",
        application_fee: 100,
        year1_tuition_fee: 8000,
        year2_tuition_fee: 10000,
        deposit_amount: 2000,
        intake: "Fall 2027"
    });

    const loadAll = () => {
        getUniversityMasterPrograms()
            .then((r) => setPrograms(r.data?.programs || []))
            .catch((e) => setError(e.response?.data?.message || "Access restricted."));
        getUniversityApplications()
            .then((r) => setApplications(r.data?.applications || []))
            .catch(() => {});
    };

    useEffect(() => {
        loadAll();
    }, []);

    const handleCreate = async (e) => {
        e.preventDefault();
        setError("");
        setMsg("");
        try {
            const res = await createUniversityMasterProgram(form);
            if (res.data?.program) {
                setPrograms((prev) => [res.data.program, ...prev]);
            }
            setShowForm(false);
            setMsg("Master's program created!");
        } catch (err) {
            setError(err.response?.data?.message || "Failed to create program.");
        }
    };

    const handleSubmitApproval = async (id) => {
        try {
            await submitUniversityMasterProgram(id);
            setPrograms((prev) => prev.map((p) => (p.id === id ? { ...p, status: "pending_approval" } : p)));
            setMsg("Program submitted for Admin approval.");
        } catch (err) {
            setError(err.response?.data?.message || "Failed to submit.");
        }
    };

    const handleIssueOffer = async (appId) => {
        try {
            await issueUniversityOffer(appId, { offer_type: "unconditional" });
            setApplications((prev) => prev.map((a) => (a.id === appId ? { ...a, status: "unconditional_offer" } : a)));
            setMsg("Offer issued!");
        } catch (err) {
            setError(err.response?.data?.message || "Failed to issue offer.");
        }
    };

    return (
        <div style={{ minHeight: "100vh", background: "#f5f7fb", padding: "28px 24px", fontFamily: "Inter, Segoe UI, sans-serif" }}>
            <div style={{ maxWidth: "1160px", margin: "0 auto" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px", flexWrap: "wrap", gap: "12px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                        <button type="button" onClick={() => navigate("/university-dashboard")} style={{ display: "inline-flex", alignItems: "center", gap: "6px", padding: "8px 14px", borderRadius: "10px", border: "1px solid #e2e8f0", background: "#fff", cursor: "pointer", fontWeight: 600 }}>
                            <ArrowLeft size={16} /> Dashboard
                        </button>
                        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 800, color: "#0f172a" }}>Master's Degree Management</h1>
                    </div>
                    <button type="button" onClick={() => setShowForm((s) => !s)} style={{ display: "inline-flex", alignItems: "center", gap: "6px", padding: "10px 18px", borderRadius: "10px", border: "none", background: "#166ef3", color: "#fff", fontWeight: 700, cursor: "pointer" }}>
                        <Plus size={16} /> Create Master's Program
                    </button>
                </div>

                {error && <div style={{ marginBottom: "14px", padding: "12px", borderRadius: "10px", background: "#fef2f2", color: "#dc2626", fontWeight: 600 }}>{error}</div>}
                {msg && <div style={{ marginBottom: "14px", padding: "12px", borderRadius: "10px", background: "#f0fdf4", color: "#15803d", fontWeight: 600 }}>{msg}</div>}

                <div style={{ display: "flex", gap: "8px", marginBottom: "18px" }}>
                    {["programs", "applications"].map((t) => (
                        <button key={t} type="button" onClick={() => setTab(t)} style={{ padding: "8px 16px", borderRadius: "10px", border: "1px solid #e2e8f0", background: tab === t ? "#166ef3" : "#fff", color: tab === t ? "#fff" : "#334155", fontWeight: 600, cursor: "pointer", textTransform: "capitalize" }}>
                            {t}
                        </button>
                    ))}
                </div>

                {showForm && (
                    <form onSubmit={handleCreate} style={{ background: "#fff", borderRadius: "14px", border: "1px solid #e2e8f0", padding: "20px", marginBottom: "20px", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "12px" }}>
                        <input required placeholder="Program Name *" value={form.program_name} onChange={(e) => setForm({ ...form, program_name: e.target.value })} style={{ padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1" }} />
                        <input required placeholder="Degree Type (e.g. MSc, MBA) *" value={form.degree_type} onChange={(e) => setForm({ ...form, degree_type: e.target.value })} style={{ padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1" }} />
                        <input placeholder="Specialization" value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })} style={{ padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1" }} />
                        <input placeholder="Campus" value={form.campus} onChange={(e) => setForm({ ...form, campus: e.target.value })} style={{ padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1" }} />
                        <select value={form.duration_years} onChange={(e) => {
                            const d = Number(e.target.value);
                            setForm({ ...form, duration_years: d, study_mode: d === 1 ? "fully_online" : "online_offline" });
                        }} style={{ padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1" }}>
                            <option value={1}>1 Year</option>
                            <option value={2}>2 Years</option>
                        </select>
                        <select value={form.study_mode} onChange={(e) => setForm({ ...form, study_mode: e.target.value })} style={{ padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1" }}>
                            <option value="fully_online">Fully Online</option>
                            <option value="fully_offline">Fully Offline</option>
                            {form.duration_years === 2 && <option value="online_offline">Online + Offline</option>}
                        </select>
                        <input placeholder="Currency (GBP, USD, EUR)" value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} style={{ padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1" }} />
                        <input type="number" min="0" placeholder="Deposit Amount" value={form.deposit_amount} onChange={(e) => setForm({ ...form, deposit_amount: Number(e.target.value) })} style={{ padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1" }} />
                        <textarea required rows={3} placeholder="Program Description *" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} style={{ gridColumn: "1 / -1", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1" }} />
                        <button type="submit" style={{ gridColumn: "1 / -1", padding: "10px", borderRadius: "10px", border: "none", background: "#166ef3", color: "#fff", fontWeight: 700, cursor: "pointer" }}>
                            Save Master's Program
                        </button>
                    </form>
                )}

                {tab === "programs" ? (
                    <div style={{ display: "grid", gap: "12px" }}>
                        {programs.map((p) => (
                            <div key={p.id} style={{ background: "#fff", borderRadius: "12px", border: "1px solid #e2e8f0", padding: "16px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
                                <div>
                                    <strong style={{ fontSize: "16px", color: "#0f172a" }}>{p.program_name} ({p.degree_type})</strong>
                                    <div style={{ fontSize: "13px", color: "#64748b" }}>{p.duration_years} Year • {p.study_mode} • Status: {p.status}</div>
                                </div>
                                {p.status === "draft" && (
                                    <button type="button" onClick={() => handleSubmitApproval(p.id)} style={{ display: "inline-flex", alignItems: "center", gap: "6px", padding: "7px 14px", borderRadius: "8px", border: "none", background: "#166ef3", color: "#fff", fontWeight: 600, cursor: "pointer" }}>
                                        <Send size={14} /> Submit for Approval
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                ) : (
                    <div style={{ display: "grid", gap: "12px" }}>
                        {applications.map((a) => (
                            <div key={a.id} style={{ background: "#fff", borderRadius: "12px", border: "1px solid #e2e8f0", padding: "16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                <div>
                                    <strong>{a.application_number}</strong>
                                    <div style={{ fontSize: "13px", color: "#64748b" }}>Status: {a.status}</div>
                                </div>
                                {a.status === "submitted" && (
                                    <button type="button" onClick={() => handleIssueOffer(a.id)} style={{ display: "inline-flex", alignItems: "center", gap: "6px", padding: "7px 14px", borderRadius: "8px", border: "none", background: "#16a34a", color: "#fff", fontWeight: 600, cursor: "pointer" }}>
                                        <CheckCircle2 size={14} /> Issue Offer
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

export default UniversityMasters;
