import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Download, Upload } from "lucide-react";
import API from "../services/api";

const DOC_TYPES = [
    "Passport",
    "10th Certificate",
    "12th Certificate",
    "Bachelor's Degree Certificate",
    "Bachelor's Marksheets",
    "IELTS / TOEFL",
    "Resume",
    "Statement of Purpose",
    "Recommendation Letters",
    "Other Required Documents"
];

function StudentDegreeDocuments() {
    const navigate = useNavigate();
    const [applications, setApplications] = useState([]);
    const [selectedAppId, setSelectedAppId] = useState("");
    const [documents, setDocuments] = useState([]);
    const [docType, setDocType] = useState("Passport");
    const [file, setFile] = useState(null);
    const [msg, setMsg] = useState("");
    const [error, setError] = useState("");

    useEffect(() => {
        API.get("/degree-applications/my")
            .then((r) => {
                const apps = r.data?.applications || [];
                setApplications(apps);
                if (apps.length > 0) setSelectedAppId(String(apps[0].id));
            })
            .catch(() => {});
    }, []);

    useEffect(() => {
        if (!selectedAppId) return;
        API.get(`/degree-applications/${selectedAppId}/documents`)
            .then((r) => setDocuments(r.data?.documents || []))
            .catch(() => setDocuments([]));
    }, [selectedAppId]);

    const handleUpload = async (e) => {
        e.preventDefault();
        setMsg("");
        setError("");
        if (!selectedAppId || !file) {
            setError("Please select an application and a file.");
            return;
        }
        const fd = new FormData();
        fd.append("document_type", docType);
        fd.append("file", file);
        try {
            const res = await API.post(`/degree-applications/${selectedAppId}/documents`, fd);
            if (res.data?.document) {
                setDocuments((prev) => [res.data.document, ...prev]);
            }
            setFile(null);
            setMsg("Document uploaded successfully.");
        } catch (err) {
            setError(err.response?.data?.message || "Upload failed.");
        }
    };

    const handleDownload = async (docId, filename) => {
        try {
            const res = await API.get(`/degree-documents/${docId}/download`, { responseType: "blob" });
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const a = document.createElement("a");
            a.href = url;
            a.download = filename || "document";
            a.click();
            window.URL.revokeObjectURL(url);
        } catch {
            setError("Unable to download document.");
        }
    };

    return (
        <div style={{ minHeight: "100vh", background: "#f5f7fb", padding: "28px 24px", fontFamily: "Inter, Segoe UI, sans-serif" }}>
            <div style={{ maxWidth: "960px", margin: "0 auto" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "22px" }}>
                    <button type="button" onClick={() => navigate("/student-masters")} style={{ display: "inline-flex", alignItems: "center", gap: "6px", padding: "8px 14px", borderRadius: "10px", border: "1px solid #e2e8f0", background: "#fff", cursor: "pointer", fontWeight: 600 }}>
                        <ArrowLeft size={16} /> Back
                    </button>
                    <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 800, color: "#0f172a" }}>My Degree Documents</h1>
                </div>

                {error && <div style={{ marginBottom: "14px", padding: "10px 14px", borderRadius: "10px", background: "#fef2f2", color: "#dc2626", fontWeight: 600 }}>{error}</div>}
                {msg && <div style={{ marginBottom: "14px", padding: "10px 14px", borderRadius: "10px", background: "#f0fdf4", color: "#15803d", fontWeight: 600 }}>{msg}</div>}

                <form onSubmit={handleUpload} style={{ background: "#fff", borderRadius: "14px", border: "1px solid #e2e8f0", padding: "20px", marginBottom: "20px", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "12px" }}>
                    <select value={selectedAppId} onChange={(e) => setSelectedAppId(e.target.value)} style={{ padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1" }}>
                        {applications.length === 0 ? <option value="">No applications</option> : applications.map((a) => <option key={a.id} value={a.id}>{a.application_number}</option>)}
                    </select>
                    <select value={docType} onChange={(e) => setDocType(e.target.value)} style={{ padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1" }}>
                        {DOC_TYPES.map((d) => <option key={d} value={d}>{d}</option>)}
                    </select>
                    <input type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={(e) => setFile(e.target.files?.[0] || null)} />
                    <button type="submit" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "6px", padding: "9px 16px", borderRadius: "8px", border: "none", background: "#166ef3", color: "#fff", fontWeight: 600, cursor: "pointer" }}>
                        <Upload size={15} /> Upload
                    </button>
                </form>

                <div style={{ background: "#fff", borderRadius: "14px", border: "1px solid #e2e8f0", padding: "20px" }}>
                    {documents.length === 0 ? (
                        <p style={{ color: "#64748b", margin: 0 }}>No documents uploaded for this application yet.</p>
                    ) : (
                        documents.map((d) => (
                            <div key={d.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: "1px solid #f1f5f9" }}>
                                <div>
                                    <strong>{d.document_type}</strong>
                                    <div style={{ fontSize: "12.5px", color: "#64748b" }}>{d.original_filename} • Status: {d.verification_status}</div>
                                </div>
                                <button type="button" onClick={() => handleDownload(d.id, d.original_filename)} style={{ display: "inline-flex", alignItems: "center", gap: "5px", padding: "6px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", background: "#fff", cursor: "pointer", fontSize: "12.5px", fontWeight: 600 }}>
                                    <Download size={14} /> Download
                                </button>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
}

export default StudentDegreeDocuments;
