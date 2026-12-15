import React, { useState } from "react";
import { Award, BookOpen, Bot, Briefcase, Building2, CheckCircle2, GraduationCap, Handshake, Layers, Send, Users } from "lucide-react";
import API from "../services/api";

const SERVICES = [
    { title: "Online Courses", desc: "Self-paced, industry-aligned courses built with experts.", icon: BookOpen },
    { title: "Professional Certifications", desc: "Verified credentials that validate job-ready skills.", icon: Award },
    { title: "Bootcamps", desc: "Intensive cohort-based programs for rapid upskilling.", icon: Layers },
    { title: "University Partnerships", desc: "Global degree & credit-transfer academic alliances.", icon: Building2 },
    { title: "Corporate Training", desc: "Custom enterprise learning & workforce transformation.", icon: Briefcase },
    { title: "Internships", desc: "Real-world industry placements for emerging talent.", icon: GraduationCap },
    { title: "AI Learning", desc: "Personalized AI tutoring and adaptive study workflows.", icon: Bot },
    { title: "Student Community", desc: "Collaborative peer groups, events, and mentorship.", icon: Users },
];

function Collaborations() {
    const [form, setForm] = useState({
        full_name: "",
        email: "",
        phone: "",
        organization: "",
        designation: "",
        interested_service: "University Partnerships",
        collaboration_type: "Academic Partnership",
        proposal: "",
        website_url: "",
        agreed_terms: false,
    });
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setSuccess("");
        if (!form.agreed_terms) {
            setError("Please agree to the Terms and Privacy Policy.");
            return;
        }
        setSubmitting(true);
        try {
            const res = await API.post("/collaborations/submit", form);
            setSuccess(`Collaboration request submitted! Reference: ${res.data?.reference_code}`);
            setForm({
                full_name: "",
                email: "",
                phone: "",
                organization: "",
                designation: "",
                interested_service: "University Partnerships",
                collaboration_type: "Academic Partnership",
                proposal: "",
                website_url: "",
                agreed_terms: false,
            });
        } catch (err) {
            setError(err.response?.data?.message || "Failed to submit collaboration request.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", background: "#f8fafc", fontFamily: "Inter, Segoe UI, sans-serif" }}>
        

            <main style={{ flex: 1 }}>
                {/* HERO */}
                <section style={{ background: "linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)", color: "#ffffff", padding: "64px 20px", textAlign: "center" }}>
                    <div style={{ maxWidth: "820px", margin: "0 auto" }}>
                        <div style={{ display: "inline-flex", alignItems: "center", gap: "8px", padding: "6px 14px", borderRadius: "999px", background: "rgba(255,255,255,0.12)", fontSize: "13px", fontWeight: 600, marginBottom: "16px" }}>
                            <Handshake size={15} /> Smarttopia Partnerships
                        </div>
                        <h1 style={{ margin: "0 0 14px", fontSize: "36px", fontWeight: 800 }}>Let's Collaborate with Smarttopia!</h1>
                        <p style={{ margin: 0, fontSize: "16px", color: "#cbd5e1", lineHeight: 1.65 }}>
                            Partner with Smarttopia EduTech Private Limited to deliver world-class courses, global degrees, corporate training, and AI-powered learning experiences.
                        </p>
                    </div>
                </section>

                {/* RULES & WHY COLLABORATE */}
                <section style={{ maxWidth: "1160px", margin: "0 auto", padding: "40px 20px 20px", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "20px" }}>
                    <div style={{ background: "#ffffff", borderRadius: "16px", border: "1px solid #e2e8f0", padding: "24px" }}>
                        <h2 style={{ margin: "0 0 12px", fontSize: "20px", fontWeight: 800, color: "#0f172a" }}>Rules for Collaborating With Us</h2>
                        <ul style={{ margin: 0, paddingLeft: "18px", color: "#475569", fontSize: "14px", lineHeight: 1.8 }}>
                            <li>Provide accurate organization, contact, and proposal details.</li>
                            <li>Align with Smarttopia's quality, academic integrity, and learner-first standards.</li>
                            <li>Respect intellectual property and data privacy agreements.</li>
                            <li>All partnerships undergo review by Smarttopia administration.</li>
                        </ul>
                    </div>
                    <div style={{ background: "#ffffff", borderRadius: "16px", border: "1px solid #e2e8f0", padding: "24px" }}>
                        <h2 style={{ margin: "0 0 12px", fontSize: "20px", fontWeight: 800, color: "#0f172a" }}>Why Collaborate With Smarttopia?</h2>
                        <ul style={{ margin: 0, paddingLeft: "18px", color: "#475569", fontSize: "14px", lineHeight: 1.8 }}>
                            <li>Reach a growing global community of motivated learners.</li>
                            <li>Leverage AI-assisted learning, analytics, and verified certification.</li>
                            <li>Seamless university, corporate, and bootcamp delivery infrastructure.</li>
                            <li>Dedicated partnership support and transparent reporting.</li>
                        </ul>
                    </div>
                </section>

                {/* SERVICES */}
                <section style={{ maxWidth: "1160px", margin: "0 auto", padding: "24px 20px" }}>
                    <h2 style={{ margin: "0 0 18px", fontSize: "24px", fontWeight: 800, color: "#0f172a", textAlign: "center" }}>What Services Does Smarttopia Offer?</h2>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))", gap: "16px" }}>
                        {SERVICES.map((s) => {
                            const Icon = s.icon;
                            return (
                                <div key={s.title} style={{ background: "#ffffff", borderRadius: "14px", border: "1px solid #e2e8f0", padding: "20px", boxShadow: "0 2px 8px rgba(15, 23, 42, 0.04)" }}>
                                    <div style={{ width: "40px", height: "40px", borderRadius: "10px", background: "#eff6ff", color: "#166ef3", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "12px" }}>
                                        <Icon size={20} />
                                    </div>
                                    <h3 style={{ margin: "0 0 6px", fontSize: "16px", fontWeight: 700, color: "#0f172a" }}>{s.title}</h3>
                                    <p style={{ margin: 0, fontSize: "13.5px", color: "#64748b", lineHeight: 1.5 }}>{s.desc}</p>
                                </div>
                            );
                        })}
                    </div>
                </section>

                {/* FORM */}
                <section style={{ maxWidth: "820px", margin: "0 auto", padding: "28px 20px 64px" }}>
                    <form onSubmit={handleSubmit} style={{ background: "#ffffff", borderRadius: "16px", border: "1px solid #e2e8f0", padding: "28px", boxShadow: "0 8px 24px rgba(15, 23, 42, 0.05)" }}>
                        <h2 style={{ margin: "0 0 18px", fontSize: "22px", fontWeight: 800, color: "#0f172a" }}>Collaboration Request Form</h2>
                        {error && <div style={{ marginBottom: "14px", padding: "10px 14px", borderRadius: "8px", background: "#fef2f2", color: "#dc2626", fontWeight: 600, fontSize: "13.5px" }}>{error}</div>}
                        {success && <div style={{ marginBottom: "14px", padding: "10px 14px", borderRadius: "8px", background: "#f0fdf4", color: "#15803d", fontWeight: 600, fontSize: "13.5px", display: "flex", alignItems: "center", gap: "8px" }}><CheckCircle2 size={16} />{success}</div>}

                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "12px", marginBottom: "12px" }}>
                            <input required placeholder="Full Name *" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} style={{ padding: "10px 12px", borderRadius: "8px", border: "1px solid #cbd5e1" }} />
                            <input required type="email" placeholder="Email Address *" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} style={{ padding: "10px 12px", borderRadius: "8px", border: "1px solid #cbd5e1" }} />
                            <input required placeholder="Phone Number *" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} style={{ padding: "10px 12px", borderRadius: "8px", border: "1px solid #cbd5e1" }} />
                            <input required placeholder="Organization / Company Name *" value={form.organization} onChange={(e) => setForm({ ...form, organization: e.target.value })} style={{ padding: "10px 12px", borderRadius: "8px", border: "1px solid #cbd5e1" }} />
                            <input required placeholder="Designation *" value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} style={{ padding: "10px 12px", borderRadius: "8px", border: "1px solid #cbd5e1" }} />
                            <input placeholder="Website or LinkedIn URL (optional)" value={form.website_url} onChange={(e) => setForm({ ...form, website_url: e.target.value })} style={{ padding: "10px 12px", borderRadius: "8px", border: "1px solid #cbd5e1" }} />
                            <select value={form.interested_service} onChange={(e) => setForm({ ...form, interested_service: e.target.value })} style={{ padding: "10px 12px", borderRadius: "8px", border: "1px solid #cbd5e1" }}>
                                {SERVICES.map((s) => <option key={s.title} value={s.title}>{s.title}</option>)}
                            </select>
                            <select value={form.collaboration_type} onChange={(e) => setForm({ ...form, collaboration_type: e.target.value })} style={{ padding: "10px 12px", borderRadius: "8px", border: "1px solid #cbd5e1" }}>
                                <option value="Academic Partnership">Academic Partnership</option>
                                <option value="Corporate Training">Corporate Training</option>
                                <option value="Content / Instructor">Content / Instructor</option>
                                <option value="Internship / Hiring">Internship / Hiring</option>
                                <option value="Other">Other</option>
                            </select>
                        </div>

                        <textarea required rows={4} placeholder="Collaboration Proposal / Message *" value={form.proposal} onChange={(e) => setForm({ ...form, proposal: e.target.value })} style={{ width: "100%", padding: "10px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", marginBottom: "12px" }} />

                        <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13.5px", color: "#334155", marginBottom: "16px", cursor: "pointer" }}>
                            <input type="checkbox" checked={form.agreed_terms} onChange={(e) => setForm({ ...form, agreed_terms: e.target.checked })} />
                            <span>I agree to the Smarttopia Terms and Privacy Policy.</span>
                        </label>

                        <button type="submit" disabled={submitting} style={{ display: "inline-flex", alignItems: "center", gap: "8px", padding: "11px 22px", borderRadius: "10px", border: "none", background: "#166ef3", color: "#ffffff", fontWeight: 700, cursor: "pointer" }}>
                            <Send size={16} />
                            <span>{submitting ? "Submitting..." : "Submit Collaboration Request"}</span>
                        </button>
                    </form>
                </section>
            </main>

            
        </div>
    );
}

export default Collaborations;
