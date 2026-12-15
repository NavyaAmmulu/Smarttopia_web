import React, { useState } from "react";
import { Plus, X, RefreshCw, Search, UserPlus } from "lucide-react";
import API from "../services/api";
import "../pages/AdminCourses.css";

function CourseForm({
    form,
    editingId,
    saving,
    instructors = [],
    onInstructorCreated,
    onChange,
    onSubmit,
    onCancel
}) {
    const [instSearch, setInstSearch] = useState("");
    const [showNewInst, setShowNewInst] = useState(false);
    const [creatingInst, setCreatingInst] = useState(false);
    const [instError, setInstError] = useState("");
    const [newInst, setNewInst] = useState({
        full_name: "",
        profile_photo: "",
        professional_title: "",
        qualifications: "",
        specialization: "",
        years_of_experience: "",
        about: "",
        skills: "",
        certifications: "",
        achievements: "",
        work_experience: "",
        languages_known: ""
    });

    const filteredInstructors = instructors.filter((inst) =>
        !instSearch.trim() ||
        (inst.full_name || "").toLowerCase().includes(instSearch.toLowerCase()) ||
        (inst.professional_title || "").toLowerCase().includes(instSearch.toLowerCase()) ||
        (inst.specialization || "").toLowerCase().includes(instSearch.toLowerCase())
    );

    const selectedInstructor = instructors.find(
        (inst) => String(inst.id) === String(form.instructor_id)
    );

    const handleCreateInstructor = async () => {
        setInstError("");
        if (!newInst.full_name.trim()) {
            setInstError("Instructor full name is required.");
            return;
        }
        setCreatingInst(true);
        try {
            const res = await API.post("/instructors", {
                ...newInst,
                years_of_experience: Number(newInst.years_of_experience || 0)
            });
            if (res.data?.instructor && onInstructorCreated) {
                onInstructorCreated(res.data.instructor);
            }
            setShowNewInst(false);
            setNewInst({
                full_name: "",
                profile_photo: "",
                professional_title: "",
                qualifications: "",
                specialization: "",
                years_of_experience: "",
                about: "",
                skills: "",
                certifications: "",
                achievements: "",
                work_experience: "",
                languages_known: ""
            });
        } catch (err) {
            setInstError(err.response?.data?.message || "Failed to create instructor.");
        } finally {
            setCreatingInst(false);
        }
    };
    return (
        <section className="ac-form-container">

            <div className="ac-form-header">

                <div>
                    <span className="ac-form-label">
                        COURSE DETAILS
                    </span>

                    <h2>
                        {editingId ? "Edit Course" : "Create New Course"}
                    </h2>

                    <p>Enter the course information below.</p>
                </div>

                <button
                    type="button"
                    className="ac-close-btn"
                    onClick={onCancel}
                    disabled={saving}
                >
                    <X size={22} />
                </button>

            </div>

            <form onSubmit={onSubmit}>

                <div className="ac-form-grid">

                    <div className="ac-form-group">
                        <label>Course Title *</label>
                        <input
                            name="title"
                            value={form.title}
                            onChange={onChange}
                            placeholder="Example: Python Programming"
                            required
                        />
                    </div>

                    <div className="ac-form-group" style={{ gridColumn: "1 / -1", background: "#f8fafc", padding: "16px", borderRadius: "12px", border: "1px solid #e2e8f0" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px", flexWrap: "wrap", gap: "8px" }}>
                            <label style={{ margin: 0, fontWeight: 700, color: "#0f172a" }}>Assign Instructor *</label>
                            <button
                                type="button"
                                onClick={() => setShowNewInst((prev) => !prev)}
                                style={{ display: "inline-flex", alignItems: "center", gap: "6px", padding: "6px 12px", borderRadius: "8px", border: "1px solid #166ef3", background: showNewInst ? "#166ef3" : "#ffffff", color: showNewInst ? "#ffffff" : "#166ef3", fontSize: "12.5px", fontWeight: 600, cursor: "pointer" }}
                            >
                                <UserPlus size={14} />
                                <span>{showNewInst ? "Select Existing Instructor" : "Add New Instructor"}</span>
                            </button>
                        </div>

                        {!showNewInst ? (
                            <>
                                <div style={{ display: "flex", alignItems: "center", gap: "8px", background: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "8px", padding: "0 10px", marginBottom: "10px" }}>
                                    <Search size={15} color="#94a3b8" />
                                    <input
                                        type="text"
                                        placeholder="Search instructors by name, title, or specialization..."
                                        value={instSearch}
                                        onChange={(e) => setInstSearch(e.target.value)}
                                        style={{ border: "none", outline: "none", width: "100%", padding: "8px 0", fontSize: "13.5px" }}
                                    />
                                </div>

                                <select
                                    name="instructor_id"
                                    value={form.instructor_id || ""}
                                    onChange={(e) => {
                                        onChange(e);
                                        const picked = instructors.find((i) => String(i.id) === e.target.value);
                                        if (picked) {
                                            onChange({ target: { name: "instructor", value: picked.full_name } });
                                        }
                                    }}
                                >
                                    <option value="">Select an Instructor</option>
                                    {filteredInstructors.map((inst) => (
                                        <option key={inst.id} value={inst.id}>
                                            {inst.full_name}{inst.professional_title ? ` — ${inst.professional_title}` : ""}
                                        </option>
                                    ))}
                                </select>

                                {selectedInstructor && (
                                    <div style={{ display: "flex", alignItems: "center", gap: "12px", marginTop: "12px", padding: "10px 12px", background: "#ffffff", borderRadius: "10px", border: "1px solid #dbeafe" }}>
                                        <img
                                            src={selectedInstructor.profile_photo || "/smarttopia-logo.png"}
                                            alt={selectedInstructor.full_name}
                                            style={{ width: "44px", height: "44px", borderRadius: "50%", objectFit: "cover" }}
                                        />
                                        <div>
                                            <strong style={{ display: "block", fontSize: "14px", color: "#0f172a" }}>{selectedInstructor.full_name}</strong>
                                            <span style={{ fontSize: "12.5px", color: "#64748b" }}>
                                                {selectedInstructor.professional_title || "Instructor"}
                                                {selectedInstructor.specialization ? ` • ${selectedInstructor.specialization}` : ""}
                                            </span>
                                        </div>
                                    </div>
                                )}
                            </>
                        ) : (
                            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "10px", marginTop: "8px" }}>
                                {instError && (
                                    <div style={{ gridColumn: "1 / -1", color: "#dc2626", fontSize: "13px", fontWeight: 600 }}>{instError}</div>
                                )}
                                <input placeholder="Full Name *" value={newInst.full_name} onChange={(e) => setNewInst({ ...newInst, full_name: e.target.value })} />
                                <input placeholder="Profile Photo URL" value={newInst.profile_photo} onChange={(e) => setNewInst({ ...newInst, profile_photo: e.target.value })} />
                                <input placeholder="Professional Designation" value={newInst.professional_title} onChange={(e) => setNewInst({ ...newInst, professional_title: e.target.value })} />
                                <input placeholder="Qualification (e.g. PhD, M.Tech)" value={newInst.qualifications} onChange={(e) => setNewInst({ ...newInst, qualifications: e.target.value })} />
                                <input placeholder="Specialization" value={newInst.specialization} onChange={(e) => setNewInst({ ...newInst, specialization: e.target.value })} />
                                <input type="number" min="0" placeholder="Years of Experience" value={newInst.years_of_experience} onChange={(e) => setNewInst({ ...newInst, years_of_experience: e.target.value })} />
                                <input placeholder="Skills (comma separated)" value={newInst.skills} onChange={(e) => setNewInst({ ...newInst, skills: e.target.value })} />
                                <input placeholder="Certifications (comma separated)" value={newInst.certifications} onChange={(e) => setNewInst({ ...newInst, certifications: e.target.value })} />
                                <input placeholder="Achievements" value={newInst.achievements} onChange={(e) => setNewInst({ ...newInst, achievements: e.target.value })} />
                                <input placeholder="Previous Work Experience" value={newInst.work_experience} onChange={(e) => setNewInst({ ...newInst, work_experience: e.target.value })} />
                                <input placeholder="Languages Known" value={newInst.languages_known} onChange={(e) => setNewInst({ ...newInst, languages_known: e.target.value })} />
                                <textarea style={{ gridColumn: "1 / -1" }} rows={2} placeholder="About / Professional Bio" value={newInst.about} onChange={(e) => setNewInst({ ...newInst, about: e.target.value })} />
                                <div style={{ gridColumn: "1 / -1" }}>
                                    <button
                                        type="button"
                                        disabled={creatingInst}
                                        onClick={handleCreateInstructor}
                                        style={{ padding: "8px 16px", borderRadius: "8px", border: "none", background: "#166ef3", color: "#ffffff", fontWeight: 600, cursor: "pointer" }}
                                    >
                                        {creatingInst ? "Saving Instructor..." : "Save & Assign Instructor"}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="ac-form-group">
                        <label>Course Category *</label>
                        <select
                            name="category"
                            value={form.category}
                            onChange={onChange}
                            required
                        >
                            <option value="">Select Category</option>
                            <option value="Tech & Data">Tech & Data</option>
                            <option value="Mechanics">Mechanics</option>
                            <option value="Business">Business</option>
                            <option value="Medical">Medical</option>
                            <option value="Design">Design</option>
                        </select>
                    </div>

                    <div className="ac-form-group">
                        <label>Course Level</label>
                        <select
                            name="level"
                            value={form.level}
                            onChange={onChange}
                        >
                            <option value="">Select Level</option>
                            <option value="Beginner">Beginner</option>
                            <option value="Intermediate">Intermediate</option>
                            <option value="Advanced">Advanced</option>
                        </select>
                    </div>

                    <div className="ac-form-group">
                        <label>Duration</label>
                        <input
                            name="duration"
                            value={form.duration}
                            onChange={onChange}
                            placeholder="Example: 3 months"
                        />
                    </div>

                    <div className="ac-form-group">
                        <label>Course Price (₹)</label>
                        <input
                            name="price"
                            type="number"
                            min="0"
                            step="0.01"
                            value={form.price}
                            onChange={onChange}
                        />
                    </div>

                    <div className="ac-form-group ac-full-width">
                        <label>Course Image URL</label>
                        <input
                            name="image_url"
                            type="url"
                            value={form.image_url}
                            onChange={onChange}
                            placeholder="https://example.com/course-image.jpg"
                        />
                    </div>

                    <div className="ac-form-group ac-full-width">
                        <label>Course Description *</label>
                        <textarea
                            name="description"
                            value={form.description}
                            onChange={onChange}
                            rows="5"
                            placeholder="Write a detailed course description..."
                            required
                        />
                    </div>

                </div>

                <div className="ac-form-actions">

                    <button
                        type="button"
                        className="ac-cancel-btn"
                        onClick={onCancel}
                        disabled={saving}
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        className="ac-save-btn"
                        disabled={saving}
                    >
                        {saving ? (
                            <>
                                <RefreshCw size={17} className="ac-spinning" />
                                Saving...
                            </>
                        ) : (
                            <>
                                <Plus size={18} />
                                {editingId ? "Update Course" : "Create Course"}
                            </>
                        )}
                    </button>

                </div>

            </form>

        </section>
    );
}

export default CourseForm;