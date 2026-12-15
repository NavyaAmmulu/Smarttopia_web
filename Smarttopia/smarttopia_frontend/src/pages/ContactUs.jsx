import { useState } from "react";
import { Link } from "react-router-dom";
import { MapPin, Mail, Phone, CheckCircle2, AlertCircle, Send } from "lucide-react";
import API from "../services/api";
import { COMPANY, MAP_URL } from "../config/company";
import "./ContactUs.css";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function ContactUs() {
    const [form, setForm] = useState({
        name: "",
        email: "",
        subject: "",
        message: "",
        website: "" // Honeypot field for spam protection
    });
    const [submitting, setSubmitting] = useState(false);
    const [status, setStatus] = useState(null); // { type: "success" | "error", text: string, referenceCode?: string }

    const update = (field) => (e) => {
        setForm((prev) => ({ ...prev, [field]: e.target.value }));
        if (status) {
            setStatus(null);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submitting) return;

        const name = form.name.trim();
        const email = form.email.trim();
        const subject = form.subject.trim();
        const message = form.message.trim();

        if (name.length < 2) {
            setStatus({
                type: "error",
                text: "Please enter your name (at least 2 characters)."
            });
            return;
        }

        if (!EMAIL_PATTERN.test(email)) {
            setStatus({
                type: "error",
                text: "Please enter a valid email address."
            });
            return;
        }

        if (message.length < 10) {
            setStatus({
                type: "error",
                text: "Please enter a message of at least 10 characters."
            });
            return;
        }

        setSubmitting(true);
        setStatus(null);

        try {
            const response = await API.post("/contact", {
                name,
                email,
                subject: subject || "General Enquiry",
                message,
                website: form.website
            });

            const data = response.data || {};
            setStatus({
                type: "success",
                text:
                    data.message ||
                    "Thank you for reaching out! Your enquiry has been received.",
                referenceCode: data.reference_code
            });
            setForm({
                name: "",
                email: "",
                subject: "",
                message: "",
                website: ""
            });
        } catch (error) {
            setStatus({
                type: "error",
                text:
                    error.response?.data?.message ||
                    "Unable to send your message right now. Please try again shortly."
            });
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <main className="contact-page">
            <Link to="/" className="contact-back">Back to home</Link>

            <h1>Contact us</h1>
            <p className="contact-intro">
                We would love to hear from you. Reach us using the details below.
            </p>

            <div className="contact-grid">
                <section className="contact-card">
                    <h2>Our office</h2>

                    <a
                        className="contact-row"
                        href={MAP_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        <MapPin size={18} />
                        <span>
                            {COMPANY.name}
                            {COMPANY.address.map((line) => (
                                <span key={line}><br />{line}</span>
                            ))}
                        </span>
                    </a>

                    {COMPANY.email && (
                        <a className="contact-row" href={`mailto:${COMPANY.email}`}>
                            <Mail size={18} />
                            <span>{COMPANY.email}</span>
                        </a>
                    )}

                    {COMPANY.phone && (
                        <a
                            className="contact-row"
                            href={`tel:${COMPANY.phone.replace(/\s/g, "")}`}
                        >
                            <Phone size={18} />
                            <span>{COMPANY.phone}</span>
                        </a>
                    )}
                </section>

                <section className="contact-card">
                    <h2>Send a message</h2>

                    <form onSubmit={handleSubmit} noValidate>
                        <input
                            type="text"
                            name="website"
                            className="contact-honeypot"
                            value={form.website}
                            onChange={update("website")}
                            tabIndex={-1}
                            autoComplete="off"
                            aria-hidden="true"
                        />

                        <input
                            type="text"
                            name="name"
                            placeholder="Your name"
                            aria-label="Your name"
                            value={form.name}
                            onChange={update("name")}
                            maxLength={100}
                            required
                            disabled={submitting}
                        />

                        <input
                            type="email"
                            name="email"
                            placeholder="Your email"
                            aria-label="Your email"
                            value={form.email}
                            onChange={update("email")}
                            maxLength={254}
                            required
                            disabled={submitting}
                        />

                        <input
                            type="text"
                            name="subject"
                            placeholder="Subject (optional)"
                            aria-label="Subject"
                            value={form.subject}
                            onChange={update("subject")}
                            maxLength={150}
                            disabled={submitting}
                        />

                        <textarea
                            name="message"
                            rows="5"
                            placeholder="How can we help?"
                            aria-label="Your message"
                            value={form.message}
                            onChange={update("message")}
                            maxLength={3000}
                            required
                            disabled={submitting}
                        />

                        {status && (
                            <div
                                className={`contact-status contact-status--${status.type}`}
                                role={status.type === "error" ? "alert" : "status"}
                            >
                                {status.type === "success" ? (
                                    <CheckCircle2 size={18} />
                                ) : (
                                    <AlertCircle size={18} />
                                )}
                                <div>
                                    <span>{status.text}</span>
                                    {status.referenceCode && (
                                        <small>Reference ID: {status.referenceCode}</small>
                                    )}
                                </div>
                            </div>
                        )}

                        <button type="submit" disabled={submitting}>
                            <Send size={16} />
                            <span>{submitting ? "Sending message..." : "Send message"}</span>
                        </button>

                        <p className="contact-note">
                            We will send an acknowledgement email once your enquiry is submitted.
                        </p>
                    </form>
                </section>
            </div>
        </main>
    );
}

export default ContactUs;
