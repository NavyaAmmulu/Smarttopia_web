import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import {
    BadgeCheck,
    ShieldX,
    GraduationCap,
    Search,
    ShieldCheck,
    Award,
    CalendarDays,
    FileBadge,
    ArrowLeft,
    AlertCircle,
    CheckCircle
} from "lucide-react";

import API from "../services/api";
import "./VerifyCertificate.css";

function VerifyCertificate() {

    const { number } = useParams();
    const navigate = useNavigate();

    const [input, setInput] = useState(number || "");
    const [result, setResult] = useState(null);
    const [status, setStatus] = useState("idle");

    useEffect(() => {

        setInput(number || "");

        if (!number) {

            setStatus("idle");
            setResult(null);

            return;

        }

        verify(number);

    }, [number]);

    // VERIFY CERTIFICATE
    const verify = async (certNumber) => {

        setStatus("loading");
        setResult(null);

        try {

            const response = await API.get(
                `/certificates/verify/${encodeURIComponent(certNumber)}`
            );

            setResult(response.data);
            setStatus("valid");

        } catch (err) {

            console.error("Certificate Verification Error:", err);

            setResult(null);

            if (err.response?.status === 404) {

                setStatus("invalid");

            } else {

                setStatus("error");

            }

        }

    };

    // SEARCH CERTIFICATE
    const handleSubmit = (e) => {

        e.preventDefault();

        const value = input.trim();

        if (value) {

            navigate(`/verify/${encodeURIComponent(value)}`);

        }

    };

    // DATE FORMAT
    const formatDate = (date) => {

        if (!date) return "Not available";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "Not available";
        }

        return parsedDate.toLocaleDateString("en-IN", {

            day: "numeric",

            month: "long",

            year: "numeric"

        });

    };

    return (

        <div className="verify-page">

            {/* HEADER */}

            <header className="verify-header">

                <div className="verify-header-inner">

                    <Link to="/" className="verify-brand">

                        <GraduationCap size={27} />

                        <span>Smarttopia</span>

                    </Link>

                    <Link to="/" className="verify-home-link">

                        <ArrowLeft size={16} />

                        Back to Home

                    </Link>

                </div>

            </header>

            {/* HERO */}

            <section className="verify-hero">

                <div className="verify-hero-icon">

                    <ShieldCheck size={35} />

                </div>

                <span className="verify-eyebrow">
                    SMARTTOPIA CREDENTIAL VERIFICATION
                </span>

                <h1>Verify Your Certificate</h1>

                <p>
                    Confirm the authenticity of a Smarttopia certificate.
                    Enter the certificate ID to check its verification status.
                </p>

            </section>

            {/* MAIN CONTENT */}

            <main className="verify-container">

                {/* SEARCH CARD */}

                <section className="verify-search-card">

                    <div className="verify-search-heading">

                        <div className="verify-search-icon">

                            <Search size={22} />

                        </div>

                        <div>

                            <h2>Certificate Verification</h2>

                            <p>
                                Enter the unique certificate ID below.
                            </p>

                        </div>

                    </div>

                    <form
                        className="verify-form"
                        onSubmit={handleSubmit}
                    >

                        <label htmlFor="certificate-id">
                            Certificate ID
                        </label>

                        <div className="verify-input-wrapper">

                            <FileBadge size={19} />

                            <input
                                id="certificate-id"
                                type="text"
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                placeholder="Enter certificate ID"
                                aria-label="Certificate ID"
                                required
                            />

                        </div>

                        <button
                            type="submit"
                            disabled={!input.trim() || status === "loading"}
                        >

                            <Search size={17} />

                            Verify Certificate

                        </button>

                    </form>

                    <div className="verify-search-note">

                        <ShieldCheck size={15} />

                        Certificate verification is available publicly.

                    </div>

                </section>

                {/* LOADING */}

                {status === "loading" && (

                    <div className="verify-loading">

                        <div className="verify-spinner"></div>

                        <h3>Verifying Certificate...</h3>

                        <p>
                            Please wait while we check the certificate details.
                        </p>

                    </div>

                )}

                {/* VALID RESULT */}

                {status === "valid" && result && (

                    <section className="verify-result verify-valid">

                        <div className="verify-result-top">

                            <div className="verify-result-icon">

                                <BadgeCheck size={34} />

                            </div>

                            <div>

                                <span className="verify-result-label">
                                    VERIFICATION SUCCESSFUL
                                </span>

                                <h2>Certificate is Valid</h2>

                                <p>
                                    This certificate has been successfully
                                    verified in Smarttopia records.
                                </p>

                            </div>

                        </div>

                        <div className="verify-valid-badge">

                            <CheckCircle size={16} />

                            Authentic Certificate

                        </div>

                        <div className="verify-divider"></div>

                        <h3 className="verify-details-title">
                            Certificate Details
                        </h3>

                        <div className="verify-details-grid">

                            <div className="verify-detail-item">

                                <div className="verify-detail-icon">
                                    <Award size={19} />
                                </div>

                                <div>

                                    <span>Student Name</span>

                                    <strong>
                                        {result.student_name || "Not available"}
                                    </strong>

                                </div>

                            </div>

                            <div className="verify-detail-item">

                                <div className="verify-detail-icon">
                                    <GraduationCap size={19} />
                                </div>

                                <div>

                                    <span>Course Completed</span>

                                    <strong>
                                        {result.course_name || "Not available"}
                                    </strong>

                                </div>

                            </div>

                            <div className="verify-detail-item">

                                <div className="verify-detail-icon">
                                    <CalendarDays size={19} />
                                </div>

                                <div>

                                    <span>Issue Date</span>

                                    <strong>
                                        {formatDate(result.issued_at)}
                                    </strong>

                                </div>

                            </div>

                            <div className="verify-detail-item">

                                <div className="verify-detail-icon">
                                    <FileBadge size={19} />
                                </div>

                                <div>

                                    <span>Certificate ID</span>

                                    <strong className="verify-id">
                                        {result.certificate_number}
                                    </strong>

                                </div>

                            </div>

                        </div>

                        <div className="verify-authenticity">

                            <ShieldCheck size={20} />

                            <div>

                                <strong>Verified by Smarttopia</strong>

                                <p>
                                    The certificate details match the
                                    available Smarttopia verification records.
                                </p>

                            </div>

                        </div>

                    </section>

                )}

                {/* INVALID RESULT */}

                {status === "invalid" && (

                    <section className="verify-result verify-invalid">

                        <div className="verify-invalid-icon">

                            <ShieldX size={35} />

                        </div>

                        <span className="verify-invalid-label">
                            VERIFICATION FAILED
                        </span>

                        <h2>Certificate Not Found</h2>

                        <p>
                            No valid certificate matches this ID.
                            Please check the certificate number and try again.
                        </p>

                        <div className="verify-invalid-note">

                            <AlertCircle size={17} />

                            <span>
                                Revoked certificates are also displayed
                                as not found.
                            </span>

                        </div>

                        <button
                            className="verify-retry-btn"
                            onClick={() => {
                                setInput("");
                                setResult(null);
                                setStatus("idle");
                                navigate("/verify");
                            }}
                        >

                            Try Another Certificate

                        </button>

                    </section>

                )}

                {/* ERROR */}

                {status === "error" && (

                    <section className="verify-result verify-error">

                        <AlertCircle size={35} />

                        <h2>Unable to Verify</h2>

                        <p>
                            We couldn't check the certificate right now.
                            Please try again later.
                        </p>

                        <button
                            className="verify-retry-btn"
                            onClick={() => number && verify(number)}
                        >
                            Try Again
                        </button>

                    </section>

                )}

                {/* INFORMATION */}

                <section className="verify-information">

                    <div className="verify-info-icon">

                        <ShieldCheck size={24} />

                    </div>

                    <div>

                        <h3>Why Verify a Certificate?</h3>

                        <p>
                            Certificate verification helps employers,
                            institutions and other organizations confirm
                            that a learning achievement is authentic.
                        </p>

                    </div>

                </section>

                {/* FOOTER LINKS */}

                <div className="verify-bottom-links">

                    <Link to="/courses">
                        Explore Courses
                    </Link>

                    <Link to="/login">
                        Student Login
                    </Link>

                    <Link to="/">
                        Home
                    </Link>

                </div>

            </main>

            {/* FOOTER */}

            <footer className="verify-footer">

                <div className="verify-footer-brand">

                    <GraduationCap size={20} />

                    <strong>Smarttopia</strong>

                </div>

                <p>
                    © 2026 Smarttopia EduTech. All rights reserved.
                </p>

            </footer>

        </div>

    );

}

export default VerifyCertificate;