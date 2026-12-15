import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, CheckSquare } from "lucide-react";
import API from "../services/api";

const CHECKLIST_ITEMS = [
    "Passport Validity",
    "University Admission Confirmation",
    "Visa Decision",
    "Tuition Deposit",
    "Accommodation",
    "Travel Booking",
    "Health Insurance",
    "University Orientation",
    "Emergency Contact",
    "Arrival Instructions"
];

function StudentPreDeparture() {
    const navigate = useNavigate();
    const [intlCase, setIntlCase] = useState(null);
    const [checklist, setChecklist] = useState({});
    const [msg, setMsg] = useState("");

    useEffect(() => {
        API.get("/international-students/my-case")
            .then((r) => {
                const c = r.data?.case;
                setIntlCase(c);
                if (c?.predeparture_status && c.predeparture_status.startsWith("{")) {
                    try {
                        setChecklist(JSON.parse(c.predeparture_status));
                    } catch {}
                }
            })
            .catch(() => {});
    }, []);

    const toggleItem = async (item) => {
        const next = { ...checklist, [item]: !checklist[item] };
        setChecklist(next);
        await API.put("/international-students/pre-departure", { checklist: next });
        setMsg("Checklist saved.");
    };

    const completedCount = CHECKLIST_ITEMS.filter((i) => checklist[i]).length;
    const pct = Math.round((completedCount / CHECKLIST_ITEMS.length) * 100);

    return (
        <div style={{ minHeight: "100vh", background: "#f5f7fb", padding: "28px 24px", fontFamily: "Inter, Segoe UI, sans-serif" }}>
            <div style={{ maxWidth: "820px", margin: "0 auto" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "22px" }}>
                    <button type="button" onClick={() => navigate("/student-masters")} style={{ display: "inline-flex", alignItems: "center", gap: "6px", padding: "8px 14px", borderRadius: "10px", border: "1px solid #e2e8f0", background: "#fff", cursor: "pointer", fontWeight: 600 }}>
                        <ArrowLeft size={16} /> Back
                    </button>
                    <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 800, color: "#0f172a" }}>Pre-Departure Checklist</h1>
                </div>

                {msg && <div style={{ marginBottom: "14px", padding: "10px 14px", borderRadius: "10px", background: "#f0fdf4", color: "#15803d", fontWeight: 600 }}>{msg}</div>}

                {!intlCase ? (
                    <div style={{ background: "#fff", borderRadius: "14px", border: "1px solid #e2e8f0", padding: "24px", color: "#64748b" }}>
                        No active Master's enrollment found.
                    </div>
                ) : intlCase.study_mode === "fully_online" ? (
                    <div style={{ background: "#fff", borderRadius: "14px", border: "1px solid #e2e8f0", padding: "24px", color: "#334155" }}>
                        Your program is <strong>Fully Online</strong>. No mandatory overseas travel or pre-departure checklist is required.
                    </div>
                ) : (
                    <div style={{ background: "#fff", borderRadius: "14px", border: "1px solid #e2e8f0", padding: "22px" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "14px" }}>
                            <strong>Completion: {pct}%</strong>
                            <span style={{ color: "#64748b", fontSize: "13px" }}>{completedCount} of {CHECKLIST_ITEMS.length} completed</span>
                        </div>
                        {CHECKLIST_ITEMS.map((item) => (
                            <label key={item} style={{ display: "flex", alignItems: "center", gap: "10px", padding: "10px 0", borderBottom: "1px solid #f1f5f9", cursor: "pointer" }}>
                                <input type="checkbox" checked={Boolean(checklist[item])} onChange={() => toggleItem(item)} />
                                <CheckSquare size={16} color={checklist[item] ? "#16a34a" : "#94a3b8"} />
                                <span style={{ fontSize: "14px", color: "#0f172a" }}>{item}</span>
                            </label>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

export default StudentPreDeparture;
