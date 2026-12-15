import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Calendar, CheckCircle2, Megaphone, ShieldAlert } from "lucide-react";
import API from "../services/api";
import { adminCancelEvent, adminCreateEvent, adminDismissReport, adminGetCommunityUsers, adminGetEventRegistrations, adminGetModerationHistory, adminModerateContent, adminReactivateCommunityUser, adminSuspendCommunityUser } from "../services/communityApi";

function AdminCommunity() {
    const navigate = useNavigate();
    const [analytics, setAnalytics] = useState(null);
    const [reports, setReports] = useState([]);
    const [annTitle, setAnnTitle] = useState("");
    const [annMessage, setAnnMessage] = useState("");
    const [statusMsg, setStatusMsg] = useState("");
    const [events, setEvents] = useState([]);
    const [eventForm, setEventForm] = useState({ title: "", description: "", category: "Workshop", event_date: "", start_time: "10:00", end_time: "12:00", mode: "online", meeting_link: "" });
    const [registrations, setRegistrations] = useState(null);
    const [modHistory, setModHistory] = useState([]);
    const [commUsers, setCommUsers] = useState([]);

    const loadData = () => {
        API.get("/community/admin/analytics").then((r) => setAnalytics(r.data)).catch(() => {});
        API.get("/community/admin/reports").then((r) => setReports(r.data?.reports || [])).catch(() => {});
        API.get("/community/events").then((r) => setEvents(r.data?.events || [])).catch(() => {});
        adminGetModerationHistory().then((r) => setModHistory(r.data?.history || [])).catch(() => {});
        adminGetCommunityUsers().then((r) => setCommUsers(r.data?.users || [])).catch(() => {});
    };

    useEffect(() => {
        loadData();
    }, []);

    const handleResolve = async (id) => {
        await API.post(`/community/admin/reports/${id}/resolve`);
        setReports((prev) => prev.map((r) => (r.id === id ? { ...r, status: "resolved" } : r)));
    };

    const handlePublishAnnouncement = async (e) => {
        e.preventDefault();
        if (!annTitle.trim() || !annMessage.trim()) return;
        await API.post("/community/admin/announcements", { title: annTitle.trim(), message: annMessage.trim() });
        setAnnTitle("");
        setAnnMessage("");
        setStatusMsg("Announcement published!");
    };

    return (
        <div style={{ minHeight: "100vh", background: "#f5f7fb", padding: "28px 24px", fontFamily: "Inter, Segoe UI, sans-serif" }}>
            <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "22px" }}>
                    <button type="button" onClick={() => navigate(-1)} style={{ display: "inline-flex", alignItems: "center", gap: "6px", padding: "8px 14px", borderRadius: "10px", border: "1px solid #e2e8f0", background: "#ffffff", cursor: "pointer", fontWeight: 600 }}>
                        <ArrowLeft size={16} /> Back
                    </button>
                    <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 800, color: "#0f172a" }}>Community Management & Analytics</h1>
                </div>

                {analytics && (
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: "14px", marginBottom: "24px" }}>
                        {[
                            { label: "Total Posts", val: analytics.total_posts },
                            { label: "Questions", val: analytics.total_questions },
                            { label: "Study Groups", val: analytics.total_groups },
                            { label: "Events", val: analytics.total_events },
                            { label: "Resources", val: analytics.total_resources },
                            { label: "Pending Reports", val: analytics.pending_reports },
                        ].map((item, idx) => (
                            <div key={idx} style={{ background: "#ffffff", borderRadius: "12px", border: "1px solid #e2e8f0", padding: "16px" }}>
                                <div style={{ fontSize: "12.5px", color: "#64748b", fontWeight: 600 }}>{item.label}</div>
                                <div style={{ fontSize: "24px", fontWeight: 800, color: "#0f172a", marginTop: "4px" }}>{item.val}</div>
                            </div>
                        ))}
                    </div>
                )}

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "20px" }}>
                    <div style={{ background: "#ffffff", borderRadius: "14px", border: "1px solid #e2e8f0", padding: "20px" }}>
                        <h3 style={{ margin: "0 0 14px", fontSize: "16px", fontWeight: 700, display: "flex", alignItems: "center", gap: "8px" }}>
                            <ShieldAlert size={18} color="#ef4444" /> Reported Content
                        </h3>
                        {reports.length === 0 ? (
                            <p style={{ color: "#64748b", fontSize: "13.5px" }}>No reports found.</p>
                        ) : (
                            reports.map((r) => (
                                <div key={r.id} style={{ padding: "10px 12px", border: "1px solid #f1f5f9", borderRadius: "10px", marginBottom: "8px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                    <div>
                                        <strong style={{ fontSize: "13.5px" }}>{r.content_type} #{r.content_id}</strong>
                                        <div style={{ fontSize: "12.5px", color: "#64748b" }}>{r.reason} • {r.status}</div>
                                    </div>
                                    {r.status === "pending" && (
                                        <div style={{ display: "flex", gap: "6px" }}>
                                            <button type="button" onClick={() => handleResolve(r.id)} style={{ display: "inline-flex", alignItems: "center", gap: "4px", padding: "5px 10px", borderRadius: "6px", border: "1px solid #86efac", background: "#f0fdf4", color: "#15803d", fontSize: "12px", fontWeight: 600, cursor: "pointer" }}>
                                                <CheckCircle2 size={13} /> Resolve
                                            </button>
                                            <button type="button" onClick={async () => { await adminDismissReport(r.id); loadData(); }} style={{ padding: "5px 10px", borderRadius: "6px", border: "1px solid #cbd5e1", background: "#fff", fontSize: "12px", fontWeight: 600, cursor: "pointer" }}>
                                                Dismiss
                                            </button>
                                            <button type="button" onClick={async () => { if (window.confirm("Remove this content?")) { await adminModerateContent(r.content_type, r.content_id, "remove"); loadData(); } }} style={{ padding: "5px 10px", borderRadius: "6px", border: "1px solid #fecaca", background: "#fef2f2", color: "#dc2626", fontSize: "12px", fontWeight: 600, cursor: "pointer" }}>
                                                Remove
                                            </button>
                                            <button type="button" onClick={async () => { await adminModerateContent(r.content_type, r.content_id, "restore"); loadData(); }} style={{ padding: "5px 10px", borderRadius: "6px", border: "1px solid #bfdbfe", background: "#eff6ff", color: "#1d4ed8", fontSize: "12px", fontWeight: 600, cursor: "pointer" }}>
                                                Restore
                                            </button>
                                        </div>
                                    )}
                                </div>
                            ))
                        )}
                    </div>

                    <form onSubmit={handlePublishAnnouncement} style={{ background: "#ffffff", borderRadius: "14px", border: "1px solid #e2e8f0", padding: "20px" }}>
                        <h3 style={{ margin: "0 0 14px", fontSize: "16px", fontWeight: 700, display: "flex", alignItems: "center", gap: "8px" }}>
                            <Megaphone size={18} color="#166ef3" /> Publish Official Announcement
                        </h3>
                        {statusMsg && <div style={{ marginBottom: "10px", color: "#15803d", fontSize: "13px", fontWeight: 600 }}>{statusMsg}</div>}
                        <input
                            type="text"
                            placeholder="Announcement Title"
                            value={annTitle}
                            onChange={(e) => setAnnTitle(e.target.value)}
                            style={{ width: "100%", padding: "10px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", marginBottom: "10px" }}
                        />
                        <textarea
                            rows={3}
                            placeholder="Announcement Message"
                            value={annMessage}
                            onChange={(e) => setAnnMessage(e.target.value)}
                            style={{ width: "100%", padding: "10px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", marginBottom: "12px" }}
                        />
                    <button type="submit" style={{ padding: "9px 18px", borderRadius: "8px", border: "none", background: "#166ef3", color: "#fff", fontWeight: 600, cursor: "pointer" }}>
                        Publish
                    </button>
                </form>
                </div>

                {/* EVENT MANAGEMENT */}
                <div style={{ marginTop: "24px", background: "#ffffff", borderRadius: "14px", border: "1px solid #e2e8f0", padding: "20px" }}>
                    <h3 style={{ margin: "0 0 14px", fontSize: "16px", fontWeight: 700, display: "flex", alignItems: "center", gap: "8px" }}>
                        <Calendar size={18} color="#166ef3" /> Community Events Management
                    </h3>
                    <form onSubmit={async (e) => {
                        e.preventDefault();
                        await adminCreateEvent(eventForm);
                        setEventForm({ title: "", description: "", category: "Workshop", event_date: "", start_time: "10:00", end_time: "12:00", mode: "online", meeting_link: "" });
                        loadData();
                        setStatusMsg("Event created!");
                    }} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "10px", marginBottom: "18px" }}>
                        <input required placeholder="Event Title" value={eventForm.title} onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })} style={{ padding: "8px 10px", borderRadius: "8px", border: "1px solid #cbd5e1" }} />
                        <input required type="date" value={eventForm.event_date} onChange={(e) => setEventForm({ ...eventForm, event_date: e.target.value })} style={{ padding: "8px 10px", borderRadius: "8px", border: "1px solid #cbd5e1" }} />
                        <input placeholder="Meeting Link" value={eventForm.meeting_link} onChange={(e) => setEventForm({ ...eventForm, meeting_link: e.target.value })} style={{ padding: "8px 10px", borderRadius: "8px", border: "1px solid #cbd5e1" }} />
                        <input required placeholder="Description" value={eventForm.description} onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })} style={{ padding: "8px 10px", borderRadius: "8px", border: "1px solid #cbd5e1" }} />
                        <button type="submit" style={{ padding: "8px 14px", borderRadius: "8px", border: "none", background: "#166ef3", color: "#fff", fontWeight: 600, cursor: "pointer" }}>Create Event</button>
                    </form>

                    {events.map((ev) => (
                        <div key={ev.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: "1px solid #f1f5f9", flexWrap: "wrap", gap: "8px" }}>
                            <div>
                                <strong>{ev.title}</strong> ({ev.status}) • {ev.registered_count} registered
                            </div>
                            <div style={{ display: "flex", gap: "8px" }}>
                                <button type="button" onClick={async () => { const r = await adminGetEventRegistrations(ev.id); setRegistrations(r.data?.registrations || []); }} style={{ padding: "5px 10px", borderRadius: "6px", border: "1px solid #cbd5e1", background: "#fff", cursor: "pointer", fontSize: "12px" }}>
                                    Registrations
                                </button>
                                {ev.status !== "cancelled" && (
                                    <button type="button" onClick={async () => { await adminCancelEvent(ev.id); loadData(); }} style={{ padding: "5px 10px", borderRadius: "6px", border: "1px solid #fecaca", background: "#fef2f2", color: "#dc2626", cursor: "pointer", fontSize: "12px" }}>
                                        Cancel
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}

                    {registrations && (
                        <div style={{ marginTop: "14px", padding: "12px", background: "#f8fafc", borderRadius: "8px" }}>
                            <strong>Registered Participants ({registrations.length}):</strong>
                            {registrations.map((r, i) => <div key={i} style={{ fontSize: "13px" }}>{r.name}</div>)}
                        </div>
                    )}
                </div>

                {/* MODERATION HISTORY */}
                <div style={{ marginTop: "24px", background: "#ffffff", borderRadius: "14px", border: "1px solid #e2e8f0", padding: "20px" }}>
                    <h3 style={{ margin: "0 0 12px", fontSize: "16px", fontWeight: 700 }}>Moderation History</h3>
                    {modHistory.length === 0 ? (
                        <p style={{ color: "#64748b", fontSize: "13.5px", margin: 0 }}>No moderation actions recorded yet.</p>
                    ) : (
                        modHistory.map((h) => (
                            <div key={h.id} style={{ padding: "8px 0", borderBottom: "1px solid #f1f5f9", fontSize: "13px", display: "flex", justifyContent: "space-between" }}>
                                <span><strong>{h.action_taken}</strong> — {h.reason} (Admin #{h.admin_id})</span>
                                <span style={{ color: "#64748b" }}>{h.created_at ? new Date(h.created_at).toLocaleString() : ""}</span>
                            </div>
                        ))
                    )}
                </div>

                {/* COMMUNITY USER MANAGEMENT */}
                <div style={{ marginTop: "24px", background: "#ffffff", borderRadius: "14px", border: "1px solid #e2e8f0", padding: "20px" }}>
                    <h3 style={{ margin: "0 0 12px", fontSize: "16px", fontWeight: 700 }}>Community User Management</h3>
                    {commUsers.length === 0 ? (
                        <p style={{ color: "#64748b", fontSize: "13.5px", margin: 0 }}>No students found.</p>
                    ) : (
                        commUsers.map((u) => (
                            <div key={u.id} style={{ padding: "8px 0", borderBottom: "1px solid #f1f5f9", fontSize: "13px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                <div>
                                    <strong>{u.name}</strong> • {u.is_suspended ? <span style={{ color: "#dc2626" }}>Suspended ({u.reason})</span> : <span style={{ color: "#15803d" }}>Active</span>}
                                </div>
                                {u.is_suspended ? (
                                    <button type="button" onClick={async () => { if (window.confirm(`Reactivate ${u.name}?`)) { await adminReactivateCommunityUser(u.id); loadData(); } }} style={{ padding: "5px 10px", borderRadius: "6px", border: "1px solid #86efac", background: "#f0fdf4", color: "#15803d", fontSize: "12px", fontWeight: 600, cursor: "pointer" }}>
                                        Reactivate
                                    </button>
                                ) : (
                                    <button type="button" onClick={async () => { const reason = window.prompt("Suspension reason:"); if (reason && window.confirm(`Suspend ${u.name} from Community?`)) { await adminSuspendCommunityUser(u.id, reason); loadData(); } }} style={{ padding: "5px 10px", borderRadius: "6px", border: "1px solid #fecaca", background: "#fef2f2", color: "#dc2626", fontSize: "12px", fontWeight: 600, cursor: "pointer" }}>
                                        Suspend
                                    </button>
                                )}
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
}

export default AdminCommunity;
