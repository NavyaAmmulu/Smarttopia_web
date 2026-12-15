import React, { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";

import {
    ArrowLeft,
    Award,
    Download,
    ExternalLink,
    GraduationCap,
    CheckCircle,
    ShieldCheck,
    BookOpen,
    FileBadge,
    Clock,
    AlertCircle,
    Upload,
    Trash2,
    FileText,
    Building2
} from "lucide-react";

import API from "../services/api";
import { downloadCertificate } from "../utils/certificatePdf";
import "./MyCertificates.css";

function MyCertificates() {
    const navigate = useNavigate();

    const [certificates, setCertificates] = useState([]);
    const [personalCertificates, setPersonalCertificates] = useState([]);
    const [courses, setCourses] = useState([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const [generatingId, setGeneratingId] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [deletingId, setDeletingId] = useState(null);

    const [certificateName, setCertificateName] = useState("");
    const [organization, setOrganization] = useState("");
    const [issueDate, setIssueDate] = useState("");
    const [certificateFile, setCertificateFile] = useState(null);

    useEffect(() => {
        loadData();
    }, []);

    // LOAD ALL CERTIFICATE DATA
    const loadData = async () => {
        const token = localStorage.getItem("access_token");

        if (!token) {
            navigate("/login");
            return;
        }

        try {
            const [certRes, progressRes, personalRes] = await Promise.all([
                API.get("/my-certificates"),
                API.get("/my-course-progress"),
                API.get("/personal-certificates")
            ]);

            setCertificates(certRes.data.certificates || []);
            setCourses(progressRes.data.courses || []);
            setPersonalCertificates(
                personalRes.data.personal_certificates || []
            );

            setError("");
        } catch (err) {
            console.error("Certificate Error:", err);

            if (err.response?.status === 401) {
                localStorage.removeItem("access_token");
                localStorage.removeItem("user_role");
                localStorage.removeItem("user_id");
                localStorage.removeItem("user_name");
                navigate("/login");
            } else {
                setError(
                    err.response?.data?.message ||
                    "Unable to load your certificates."
                );
            }
        } finally {
            setLoading(false);
        }
    };

    // CLAIMABLE COURSES
    const claimable = courses.filter((course) => {
        const alreadyGenerated = certificates.some(
            (cert) =>
                Number(cert.course_id) === Number(course.course_id)
        );

        return (
            Number(course.progress_percentage) >= 100 &&
            !alreadyGenerated
        );
    });

    // COURSE CERTIFICATE STATISTICS
    const validCertificates = certificates.filter(
        cert => cert.is_valid
    ).length;

    // GENERATE COURSE CERTIFICATE
    const handleGenerate = async (courseId) => {
        setGeneratingId(courseId);
        setMessage("");
        setError("");

        try {
            await API.post(
                `/certificates/courses/${courseId}/generate`
            );

            setMessage("Course certificate generated successfully.");
            await loadData();
        } catch (err) {
            console.error("Generate Certificate Error:", err);
            setError(
                err.response?.data?.message ||
                "Could not generate the certificate."
            );
        } finally {
            setGeneratingId(null);
        }
    };

    // DOWNLOAD COURSE CERTIFICATE PDF
    const handleDownload = (cert) => {
        try {
            downloadCertificate({
                studentName: cert.student_name,
                courseName: cert.course_name,
                issuedAt: cert.issued_at,
                certificateNumber: cert.certificate_number
            });
        } catch (err) {
            console.error("Certificate Download Error:", err);
            setError("Unable to download certificate.");
        }
    };

    // UPLOAD PERSONAL CERTIFICATE
    const handlePersonalUpload = async (e) => {
        e.preventDefault();

        setError("");
        setMessage("");

        if (!certificateName.trim() || !organization.trim()) {
            setError("Please enter certificate name and organization.");
            return;
        }

        if (!certificateFile) {
            setError("Please select a certificate file.");
            return;
        }

        const allowedTypes = [
            "application/pdf",
            "image/jpeg",
            "image/png"
        ];

        if (!allowedTypes.includes(certificateFile.type)) {
            setError("Only PDF, JPG, JPEG and PNG files are allowed.");
            return;
        }

        if (certificateFile.size > 10 * 1024 * 1024) {
            setError("File size must not exceed 10 MB.");
            return;
        }

        const formData = new FormData();

        formData.append("certificate_name", certificateName.trim());
        formData.append("issuing_organization", organization.trim());
        formData.append("issue_date", issueDate);
        formData.append("certificate_file", certificateFile);

        setUploading(true);

        try {
            await API.post("/personal-certificates", formData);

            setCertificateName("");
            setOrganization("");
            setIssueDate("");
            setCertificateFile(null);

            const fileInput = document.getElementById(
                "personal-certificate-file"
            );

            if (fileInput) {
                fileInput.value = "";
            }

            setMessage("Personal certificate uploaded successfully.");

            await loadData();
        } catch (err) {
            console.error("Personal Certificate Upload Error:", err);

            setError(
                err.response?.data?.message ||
                "Unable to upload personal certificate."
            );
        } finally {
            setUploading(false);
        }
    };

    // DOWNLOAD PERSONAL CERTIFICATE
    const handlePersonalDownload = async (cert) => {
        setError("");

        try {
            const response = await API.get(
                `/personal-certificates/${cert.id}/download`,
                {
                    responseType: "blob"
                }
            );

            const blob = new Blob([response.data], {
                type: cert.mime_type || "application/octet-stream"
            });

            const downloadUrl = window.URL.createObjectURL(blob);
            const link = document.createElement("a");

            link.href = downloadUrl;
            link.download = cert.file_name || "personal-certificate";

            document.body.appendChild(link);
            link.click();
            link.remove();

            window.URL.revokeObjectURL(downloadUrl);
        } catch (err) {
            console.error("Personal Certificate Download Error:", err);
            setError("Unable to download personal certificate.");
        }
    };

    // DELETE PERSONAL CERTIFICATE
    const handlePersonalDelete = async (cert) => {
        const confirmed = window.confirm(
            `Are you sure you want to delete "${cert.certificate_name}"?`
        );

        if (!confirmed) return;

        setDeletingId(cert.id);
        setError("");
        setMessage("");

        try {
            await API.delete(`/personal-certificates/${cert.id}`);

            setPersonalCertificates(prev =>
                prev.filter(item => item.id !== cert.id)
            );

            setMessage("Personal certificate deleted successfully.");
        } catch (err) {
            console.error("Delete Personal Certificate Error:", err);

            setError(
                err.response?.data?.message ||
                "Unable to delete certificate."
            );
        } finally {
            setDeletingId(null);
        }
    };

    if (loading) {
        return (
            <div className="cert-loading">
                <div className="cert-loader"></div>
                <h3>Loading Your Certificates...</h3>
                <p>Preparing your achievements.</p>
            </div>
        );
    }

    return (
        <div className="cert-page">

            {/* HEADER */}
            <header className="cert-header">
                <div className="cert-header-top">
                    <Link to="/dashboard" className="cert-back">
                        <ArrowLeft size={19} />
                        Dashboard
                    </Link>

                    <div className="cert-brand">
                        <GraduationCap size={25} />
                        <span>Smarttopia</span>
                    </div>
                </div>

                <div className="cert-heading-content">
                    <span className="cert-eyebrow">
                        YOUR ACHIEVEMENTS
                    </span>

                    <h1>My Certificates</h1>

                    <p>
                        Celebrate your learning achievements.
                        Upload personal certificates and download
                        your earned certificates.
                    </p>
                </div>
            </header>

            <main className="cert-main">

                {/* ALERTS */}
                {error && (
                    <div className="cert-alert cert-error">
                        <AlertCircle size={18} />
                        <span>{error}</span>
                    </div>
                )}

                {message && (
                    <div className="cert-alert cert-message">
                        <CheckCircle size={18} />
                        <span>{message}</span>
                    </div>
                )}

                {/* STATISTICS */}
                <section className="cert-stats">

                    <div className="cert-stat-card">
                        <div className="cert-stat-icon cert-blue">
                            <FileBadge size={24} />
                        </div>
                        <div>
                            <h2>
                                {certificates.length + personalCertificates.length}
                            </h2>
                            <p>Total Certificates</p>
                        </div>
                    </div>

                    <div className="cert-stat-card">
                        <div className="cert-stat-icon cert-green">
                            <ShieldCheck size={24} />
                        </div>
                        <div>
                            <h2>{validCertificates}</h2>
                            <p>Valid Course Certificates</p>
                        </div>
                    </div>

                    <div className="cert-stat-card">
                        <div className="cert-stat-icon cert-purple">
                            <BookOpen size={24} />
                        </div>
                        <div>
                            <h2>{claimable.length}</h2>
                            <p>Ready to Claim</p>
                        </div>
                    </div>

                </section>

                {/* PERSONAL CERTIFICATE UPLOAD */}
                <section className="cert-section">

                    <div className="cert-section-heading">
                        <div>
                            <span>YOUR PERSONAL ACHIEVEMENTS</span>
                            <h2>Upload Personal Certificate</h2>
                            <p>
                                Add certificates earned from internships,
                                workshops, hackathons, external courses
                                and other activities.
                            </p>
                        </div>

                        <div className="cert-heading-icon">
                            <Upload size={25} />
                        </div>
                    </div>

                    <form
                        className="personal-cert-form"
                        onSubmit={handlePersonalUpload}
                    >

                        <div className="personal-cert-form-grid">

                            <div className="personal-cert-field">
                                <label htmlFor="certificate-name">
                                    Certificate Name *
                                </label>

                                <input
                                    id="certificate-name"
                                    type="text"
                                    placeholder="Example: Python Programming Certificate"
                                    value={certificateName}
                                    onChange={e =>
                                        setCertificateName(e.target.value)
                                    }
                                    maxLength={200}
                                    required
                                />
                            </div>

                            <div className="personal-cert-field">
                                <label htmlFor="certificate-organization">
                                    Issuing Organization *
                                </label>

                                <input
                                    id="certificate-organization"
                                    type="text"
                                    placeholder="Example: Google, Microsoft, IIT"
                                    value={organization}
                                    onChange={e =>
                                        setOrganization(e.target.value)
                                    }
                                    maxLength={200}
                                    required
                                />
                            </div>

                            <div className="personal-cert-field">
                                <label htmlFor="certificate-date">
                                    Issue Date
                                </label>

                                <input
                                    id="certificate-date"
                                    type="date"
                                    value={issueDate}
                                    onChange={e =>
                                        setIssueDate(e.target.value)
                                    }
                                />
                            </div>

                            <div className="personal-cert-field">
                                <label htmlFor="personal-certificate-file">
                                    Certificate File *
                                </label>

                                <input
                                    id="personal-certificate-file"
                                    type="file"
                                    accept=".pdf,.jpg,.jpeg,.png"
                                    onChange={e =>
                                        setCertificateFile(
                                            e.target.files?.[0] || null
                                        )
                                    }
                                    required
                                />

                                <small>
                                    PDF, JPG, JPEG or PNG. Maximum 10 MB.
                                </small>
                            </div>

                        </div>

                        {certificateFile && (
                            <div className="personal-selected-file">
                                <FileText size={17} />
                                <span>{certificateFile.name}</span>
                            </div>
                        )}

                        <button
                            type="submit"
                            className="cert-btn personal-upload-btn"
                            disabled={uploading}
                        >
                            <Upload size={17} />
                            {uploading ? "Uploading..." : "Upload Certificate"}
                        </button>

                    </form>

                </section>

                {/* PERSONAL CERTIFICATE COLLECTION */}
                <section className="cert-section">

                    <div className="cert-section-heading">
                        <div>
                            <span>YOUR UPLOADED ACHIEVEMENTS</span>
                            <h2>My Personal Certificates</h2>
                            <p>
                                Certificates you have uploaded from
                                outside Smarttopia courses.
                            </p>
                        </div>

                        <div className="cert-heading-icon">
                            <FileBadge size={25} />
                        </div>
                    </div>

                    {personalCertificates.length === 0 ? (

                        <div className="cert-empty">
                            <div className="cert-empty-icon">
                                <Upload size={42} />
                            </div>

                            <h3>No Personal Certificates Yet</h3>

                            <p>
                                Upload your internship, workshop,
                                hackathon or other achievement certificates
                                using the form above.
                            </p>
                        </div>

                    ) : (

                        <div className="cert-grid">

                            {personalCertificates.map(cert => (

                                <div
                                    className="cert-card personal-cert-card"
                                    key={cert.id}
                                >

                                    <div className="cert-card-top">
                                        <div className="cert-award-icon">
                                            <FileBadge size={29} />
                                        </div>

                                        <span className="personal-cert-type">
                                            PERSONAL
                                        </span>
                                    </div>

                                    <div className="cert-card-content">
                                        <span className="cert-card-label">
                                            PERSONAL ACHIEVEMENT
                                        </span>

                                        <h3>{cert.certificate_name}</h3>

                                        <p className="personal-cert-organization">
                                            <Building2 size={15} />
                                            {cert.issuing_organization}
                                        </p>

                                        <p className="cert-meta">
                                            <Clock size={15} />
                                            {cert.issue_date
                                                ? `Issued on ${new Date(
                                                    cert.issue_date + "T00:00:00"
                                                ).toLocaleDateString("en-IN", {
                                                    day: "numeric",
                                                    month: "long",
                                                    year: "numeric"
                                                })}`
                                                : "Issue date not provided"}
                                        </p>
                                    </div>

                                    <div className="personal-cert-filename">
                                        <FileText size={16} />
                                        <span>{cert.file_name}</span>
                                    </div>

                                    <div className="personal-cert-actions">

                                        <button
                                            className="cert-btn"
                                            onClick={() =>
                                                handlePersonalDownload(cert)
                                            }
                                        >
                                            <Download size={16} />
                                            Download
                                        </button>

                                        <button
                                            className="personal-delete-btn"
                                            onClick={() =>
                                                handlePersonalDelete(cert)
                                            }
                                            disabled={deletingId === cert.id}
                                        >
                                            <Trash2 size={16} />
                                            {deletingId === cert.id
                                                ? "Deleting..."
                                                : "Delete"}
                                        </button>

                                    </div>

                                </div>

                            ))}

                        </div>

                    )}

                </section>

                {/* READY TO CLAIM */}
                {claimable.length > 0 && (
                    <section className="cert-section">

                        <div className="cert-section-heading">
                            <div>
                                <span>YOUR ACHIEVEMENTS</span>
                                <h2>Ready to Claim</h2>
                                <p>
                                    Congratulations! You have completed
                                    these courses and can claim your certificates.
                                </p>
                            </div>

                            <div className="cert-heading-icon">
                                <Award size={25} />
                            </div>
                        </div>

                        <div className="claim-list">
                            {claimable.map(course => (
                                <div
                                    className="claim-card"
                                    key={course.course_id}
                                >
                                    <div className="claim-course-info">
                                        <div className="claim-icon">
                                            <GraduationCap size={25} />
                                        </div>

                                        <div>
                                            <h3>{course.course_name}</h3>
                                            <p>
                                                <CheckCircle size={14} />
                                                All lessons completed
                                            </p>
                                        </div>
                                    </div>

                                    <button
                                        className="cert-btn claim-btn"
                                        onClick={() =>
                                            handleGenerate(course.course_id)
                                        }
                                        disabled={
                                            generatingId === course.course_id
                                        }
                                    >
                                        <Award size={17} />
                                        {generatingId === course.course_id
                                            ? "Generating..."
                                            : "Get Certificate"}
                                    </button>
                                </div>
                            ))}
                        </div>

                    </section>
                )}

                {/* SMARTTOPIA COURSE CERTIFICATES */}
                <section className="cert-section">

                    <div className="cert-section-heading">
                        <div>
                            <span>YOUR COLLECTION</span>
                            <h2>Smarttopia Course Certificates</h2>
                            <p>
                                View, download and verify certificates
                                earned by completing Smarttopia courses.
                            </p>
                        </div>

                        <div className="cert-heading-icon">
                            <GraduationCap size={25} />
                        </div>
                    </div>

                    {certificates.length === 0 ? (

                        <div className="cert-empty">
                            <div className="cert-empty-icon">
                                <Award size={45} />
                            </div>

                            <h3>No Course Certificates Yet</h3>

                            <p>
                                Complete all lessons in a course to earn
                                your first Smarttopia certificate.
                            </p>

                            <button
                                className="cert-btn"
                                onClick={() => navigate("/my-progress")}
                            >
                                <BookOpen size={17} />
                                View My Progress
                            </button>
                        </div>

                    ) : (

                        <div className="cert-grid">

                            {certificates.map(cert => (

                                <div className="cert-card" key={cert.id}>

                                    <div className="cert-card-top">
                                        <div className="cert-award-icon">
                                            <Award size={30} />
                                        </div>

                                        <span
                                            className={
                                                cert.is_valid
                                                    ? "cert-status valid"
                                                    : "cert-status revoked"
                                            }
                                        >
                                            {cert.is_valid ? "Valid" : "Revoked"}
                                        </span>
                                    </div>

                                    <div className="cert-card-content">
                                        <span className="cert-card-label">
                                            CERTIFICATE OF COMPLETION
                                        </span>

                                        <h3>{cert.course_name}</h3>

                                        <p className="cert-meta">
                                            <Clock size={15} />
                                            Issued on{" "}
                                            {new Date(
                                                cert.issued_at
                                            ).toLocaleDateString("en-IN", {
                                                day: "numeric",
                                                month: "long",
                                                year: "numeric"
                                            })}
                                        </p>
                                    </div>

                                    <div className="cert-number-box">
                                        <span>Certificate ID</span>
                                        <strong>{cert.certificate_number}</strong>
                                    </div>

                                    {cert.is_valid ? (

                                        <div className="cert-actions">
                                            <button
                                                className="cert-btn"
                                                onClick={() =>
                                                    handleDownload(cert)
                                                }
                                            >
                                                <Download size={16} />
                                                Download PDF
                                            </button>

                                            <Link
                                                className="cert-link"
                                                to={`/verify/${cert.certificate_number}`}
                                            >
                                                <ExternalLink size={16} />
                                                Verify Certificate
                                            </Link>
                                        </div>

                                    ) : (

                                        <div className="cert-revoked">
                                            <AlertCircle size={17} />
                                            <span>
                                                This certificate has been revoked
                                                and is no longer valid.
                                            </span>
                                        </div>

                                    )}

                                </div>

                            ))}

                        </div>

                    )}

                </section>

                {/* MOTIVATION */}
                <section className="cert-motivation">
                    <div className="cert-motivation-icon">
                        <GraduationCap size={27} />
                    </div>

                    <div>
                        <h3>Keep Learning. Keep Achieving.</h3>
                        <p>
                            Every completed course and personal achievement
                            is another step towards your professional growth.
                        </p>
                    </div>

                    <button onClick={() => navigate("/courses")}>
                        Explore Courses
                    </button>
                </section>

                {/* FOOTER */}
                <footer className="cert-footer">
                    <span>
                        © 2026 Smarttopia EduTech. All rights reserved.
                    </span>

                    <Link to="/dashboard">
                        Back to Dashboard
                    </Link>
                </footer>

            </main>
        </div>
    );
}

export default MyCertificates;