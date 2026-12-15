import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Award, BookOpen, Briefcase, CheckCircle2, Globe, GraduationCap } from "lucide-react";
import API from "../services/api";

function InstructorProfile() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [instructor, setInstructor] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        setLoading(true);
        API.get(`/instructors/${id}`)
            .then((res) => {
                setInstructor(res.data?.instructor || null);
                setError("");
            })
            .catch(() => {
                setError("Instructor profile not found.");
            })
            .finally(() => setLoading(false));
    }, [id]);

    if (loading) {
        return (
            <div style={{ padding: "60px 24px", textAlign: "center", fontFamily: "Inter, sans-serif", color: "#64748b" }}>
                Loading instructor profile...
            </div>
        );
    }

    if (error || !instructor) {
        return (
            <div style={{ padding: "60px 24px", textAlign: "center", fontFamily: "Inter, sans-serif" }}>
                <h2 style={{ color: "#0f172a" }}>{error || "Instructor not found"}</h2>
                <button
                    type="button"
                    onClick={() => navigate(-1)}
                    style={{ marginTop: "12px", padding: "10px 18px", borderRadius: "10px", border: "none", background: "#166ef3", color: "#fff", fontWeight: 600, cursor: "pointer" }}
                >
                    Go Back
                </button>
            </div>
        );
    }

    const skillsList = (instructor.skills || "").split(",").map((s) => s.trim()).filter(Boolean);
    const certList = (instructor.certifications || "").split(",").map((s) => s.trim()).filter(Boolean);

    return (
        <div style={{ minHeight: "100vh", background: "#f8fafc", padding: "32px 20px 60px", fontFamily: "Inter, Segoe UI, sans-serif" }}>
            <div style={{ maxWidth: "1040px", margin: "0 auto" }}>
                <button
                    type="button"
                    onClick={() => navigate(-1)}
                    style={{ display: "inline-flex", alignItems: "center", gap: "8px", border: "1px solid #e2e8f0", background: "#ffffff", color: "#334155", padding: "8px 14px", borderRadius: "10px", fontWeight: 600, fontSize: "13.5px", cursor: "pointer", marginBottom: "20px" }}
                >
                    <ArrowLeft size={16} />
                    <span>Back</span>
                </button>

                {/* Header Card */}
                <div style={{ background: "#ffffff", borderRadius: "16px", border: "1px solid #e2e8f0", padding: "28px", display: "flex", flexWrap: "wrap", gap: "24px", alignItems: "center", boxShadow: "0 4px 16px rgba(15, 23, 42, 0.04)", marginBottom: "24px" }}>
                    <img
                        src={instructor.profile_photo || "/smarttopia-logo.png"}
                        alt={instructor.full_name}
                        style={{ width: "110px", height: "110px", borderRadius: "50%", objectFit: "cover", border: "3px solid #dbeafe", background: "#eff6ff" }}
                    />
                    <div style={{ flex: 1, minWidth: "240px" }}>
                        <h1 style={{ margin: "0 0 6px", fontSize: "28px", fontWeight: 800, color: "#0f172a" }}>
                            {instructor.full_name}
                        </h1>
                        <p style={{ margin: "0 0 10px", fontSize: "16px", fontWeight: 600, color: "#166ef3" }}>
                            {instructor.professional_title || "Instructor"}
                            {instructor.university_name ? ` • ${instructor.university_name}` : ""}
                        </p>
                        {instructor.short_intro && (
                            <p style={{ margin: 0, fontSize: "14.5px", color: "#475569", lineHeight: 1.6 }}>
                                {instructor.short_intro}
                            </p>
                        )}
                        <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", marginTop: "14px", fontSize: "13px", color: "#334155" }}>
                            {instructor.specialization && (
                                <span style={{ background: "#eff6ff", color: "#1d4ed8", padding: "5px 12px", borderRadius: "999px", fontWeight: 600 }}>
                                    {instructor.specialization}
                                </span>
                            )}
                            <span style={{ background: "#f0fdf4", color: "#15803d", padding: "5px 12px", borderRadius: "999px", fontWeight: 600 }}>
                                {instructor.years_of_experience || 0}+ Years Experience
                            </span>
                            {instructor.languages_known && (
                                <span style={{ display: "inline-flex", alignItems: "center", gap: "5px", background: "#f8fafc", border: "1px solid #e2e8f0", padding: "5px 12px", borderRadius: "999px", fontWeight: 600 }}>
                                    <Globe size={14} /> {instructor.languages_known}
                                </span>
                            )}
                        </div>
                    </div>
                </div>

                {/* Details Grid */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "20px", marginBottom: "24px" }}>
                    <div style={{ background: "#ffffff", borderRadius: "14px", border: "1px solid #e2e8f0", padding: "22px" }}>
                        <h3 style={{ margin: "0 0 12px", fontSize: "17px", fontWeight: 700, color: "#0f172a", display: "flex", alignItems: "center", gap: "8px" }}>
                            <GraduationCap size={18} color="#166ef3" /> About & Qualifications
                        </h3>
                        <p style={{ margin: "0 0 12px", fontSize: "14px", color: "#475569", lineHeight: 1.65 }}>
                            {instructor.about || "Experienced educator dedicated to student success."}
                        </p>
                        {instructor.qualifications && (
                            <p style={{ margin: 0, fontSize: "13.5px", color: "#1e293b" }}>
                                <strong>Qualifications:</strong> {instructor.qualifications}
                            </p>
                        )}
                    </div>

                    <div style={{ background: "#ffffff", borderRadius: "14px", border: "1px solid #e2e8f0", padding: "22px" }}>
                        <h3 style={{ margin: "0 0 12px", fontSize: "17px", fontWeight: 700, color: "#0f172a", display: "flex", alignItems: "center", gap: "8px" }}>
                            <Briefcase size={18} color="#166ef3" /> Experience & Teaching Approach
                        </h3>
                        {instructor.work_experience && (
                            <p style={{ margin: "0 0 10px", fontSize: "14px", color: "#475569", lineHeight: 1.6 }}>
                                <strong>Work Experience:</strong> {instructor.work_experience}
                            </p>
                        )}
                        {instructor.teaching_experience && (
                            <p style={{ margin: "0 0 10px", fontSize: "14px", color: "#475569", lineHeight: 1.6 }}>
                                <strong>Teaching Experience:</strong> {instructor.teaching_experience}
                            </p>
                        )}
                        {instructor.teaching_approach && (
                            <p style={{ margin: 0, fontSize: "14px", color: "#475569", lineHeight: 1.6 }}>
                                <strong>Teaching Approach:</strong> {instructor.teaching_approach}
                            </p>
                        )}
                    </div>
                </div>

                {/* Skills & Certifications */}
                {(skillsList.length > 0 || certList.length > 0 || instructor.achievements) && (
                    <div style={{ background: "#ffffff", borderRadius: "14px", border: "1px solid #e2e8f0", padding: "22px", marginBottom: "24px" }}>
                        <h3 style={{ margin: "0 0 14px", fontSize: "17px", fontWeight: 700, color: "#0f172a", display: "flex", alignItems: "center", gap: "8px" }}>
                            <Award size={18} color="#166ef3" /> Skills, Certifications & Achievements
                        </h3>
                        {skillsList.length > 0 && (
                            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "14px" }}>
                                {skillsList.map((skill, idx) => (
                                    <span key={idx} style={{ background: "#f1f5f9", color: "#0f172a", padding: "5px 12px", borderRadius: "8px", fontSize: "13px", fontWeight: 600 }}>
                                        {skill}
                                    </span>
                                ))}
                            </div>
                        )}
                        {certList.length > 0 && (
                            <div style={{ display: "flex", flexDirection: "column", gap: "6px", marginBottom: "10px" }}>
                                {certList.map((cert, idx) => (
                                    <div key={idx} style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "14px", color: "#334155" }}>
                                        <CheckCircle2 size={15} color="#16a34a" />
                                        <span>{cert}</span>
                                    </div>
                                ))}
                            </div>
                        )}
                        {instructor.achievements && (
                            <p style={{ margin: "8px 0 0", fontSize: "14px", color: "#475569" }}>
                                <strong>Achievements:</strong> {instructor.achievements}
                            </p>
                        )}
                    </div>
                )}

                {/* Courses Taught */}
                <div style={{ background: "#ffffff", borderRadius: "14px", border: "1px solid #e2e8f0", padding: "22px" }}>
                    <h3 style={{ margin: "0 0 14px", fontSize: "17px", fontWeight: 700, color: "#0f172a", display: "flex", alignItems: "center", gap: "8px" }}>
                        <BookOpen size={18} color="#166ef3" /> Courses Taught
                    </h3>
                    {(!instructor.courses_taught || instructor.courses_taught.length === 0) ? (
                        <p style={{ margin: 0, fontSize: "14px", color: "#64748b" }}>No published courses yet.</p>
                    ) : (
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "14px" }}>
                            {instructor.courses_taught.map((course) => (
                                <div
                                    key={course.id}
                                    onClick={() => navigate(`/courses/${course.id}`)}
                                    style={{ border: "1px solid #e2e8f0", borderRadius: "12px", padding: "14px", cursor: "pointer", background: "#f8fafc" }}
                                >
                                    <strong style={{ display: "block", fontSize: "14.5px", color: "#0f172a", marginBottom: "4px" }}>{course.title}</strong>
                                    <span style={{ fontSize: "12.5px", color: "#64748b" }}>
                                        {course.category || "Course"} • {course.level || "All Levels"}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default InstructorProfile;
