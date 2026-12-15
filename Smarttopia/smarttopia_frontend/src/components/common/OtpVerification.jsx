import React, { useEffect, useState } from "react";
import API from "../../services/api";

function OtpVerification({ otpToken, maskedEmail, onSuccess, onBack }) {
    const [activeOtpToken, setActiveOtpToken] = useState(otpToken);
    const [otp, setOtp] = useState("");
    const [loading, setLoading] = useState(false);
    const [resending, setResending] = useState(false);
    const [cooldown, setCooldown] = useState(60);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    useEffect(() => {
        if (cooldown <= 0) return;
        const timer = setInterval(() => {
            setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
        }, 1000);
        return () => clearInterval(timer);
    }, [cooldown]);

    const handleVerify = async (e) => {
        e.preventDefault();
        setError("");
        setSuccess("");

        const cleaned = otp.replace(/\D/g, "");
        if (cleaned.length !== 6) {
            setError("Please enter the 6-digit verification code.");
            return;
        }

        setLoading(true);
        try {
            const response = await API.post("/verify-otp", {
                otp_token: activeOtpToken,
                otp: cleaned,
            });
            setSuccess("Email verified! Redirecting...");
            onSuccess(response.data);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Invalid or expired OTP. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    const handleResend = async () => {
        if (cooldown > 0 || resending) return;
        setError("");
        setSuccess("");
        setResending(true);

        try {
            const response = await API.post("/resend-otp", {
                otp_token: activeOtpToken,
            });
            if (response.data?.otp_token) {
                setActiveOtpToken(response.data.otp_token);
            }
            setSuccess(response.data?.message || "A new OTP has been sent to your email.");
            setCooldown(60);
            setOtp("");
        } catch (err) {
            const retryAfter = err.response?.data?.retry_after;
            if (retryAfter) {
                setCooldown(retryAfter);
            }
            setError(
                err.response?.data?.message ||
                "Unable to resend OTP. Please try again."
            );
        } finally {
            setResending(false);
        }
    };

    return (
        <div style={{
            width: "100%",
            maxWidth: "420px",
            margin: "0 auto",
            padding: "32px 28px",
            background: "#ffffff",
            borderRadius: "16px",
            border: "1px solid #e2e8f0",
            boxShadow: "0 10px 30px rgba(15, 23, 42, 0.08)",
            textAlign: "center",
            fontFamily: "Inter, Segoe UI, sans-serif",
        }}>
            <img
                src="/smarttopia-logo.png"
                alt="Smarttopia"
                style={{ width: "52px", height: "52px", objectFit: "contain", margin: "0 auto 14px" }}
            />

            <h2 style={{ margin: "0 0 8px", fontSize: "22px", fontWeight: 800, color: "#0f172a" }}>
                Verify Your Email
            </h2>

            <p style={{ margin: "0 0 20px", fontSize: "14px", color: "#64748b", lineHeight: 1.5 }}>
                We sent a 6-digit verification code to{" "}
                <strong style={{ color: "#0f172a" }}>{maskedEmail || "your registered email"}</strong>.
            </p>

            {error && (
                <div style={{
                    marginBottom: "14px",
                    padding: "10px 12px",
                    borderRadius: "8px",
                    background: "#fef2f2",
                    border: "1px solid #fecaca",
                    color: "#dc2626",
                    fontSize: "13px",
                    fontWeight: 600,
                }}>
                    {error}
                </div>
            )}

            {success && (
                <div style={{
                    marginBottom: "14px",
                    padding: "10px 12px",
                    borderRadius: "8px",
                    background: "#f0fdf4",
                    border: "1px solid #bbf7d0",
                    color: "#15803d",
                    fontSize: "13px",
                    fontWeight: 600,
                }}>
                    {success}
                </div>
            )}

            <form onSubmit={handleVerify}>
                <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="Enter 6-digit OTP"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    style={{
                        width: "100%",
                        padding: "12px 14px",
                        fontSize: "20px",
                        fontWeight: 700,
                        letterSpacing: "8px",
                        textAlign: "center",
                        borderRadius: "10px",
                        border: "1px solid #cbd5e1",
                        outline: "none",
                        marginBottom: "16px",
                        color: "#0f172a",
                    }}
                    autoFocus
                />

                <button
                    type="submit"
                    disabled={loading}
                    style={{
                        width: "100%",
                        padding: "12px 16px",
                        borderRadius: "10px",
                        border: "none",
                        background: "#166ef3",
                        color: "#ffffff",
                        fontSize: "14.5px",
                        fontWeight: 700,
                        cursor: loading ? "not-allowed" : "pointer",
                        opacity: loading ? 0.7 : 1,
                    }}
                >
                    {loading ? "Verifying..." : "Verify & Continue"}
                </button>
            </form>

            <div style={{ marginTop: "16px", display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "13px" }}>
                <button
                    type="button"
                    onClick={handleResend}
                    disabled={cooldown > 0 || resending}
                    style={{
                        border: "none",
                        background: "transparent",
                        color: cooldown > 0 ? "#94a3b8" : "#166ef3",
                        fontWeight: 600,
                        cursor: cooldown > 0 ? "not-allowed" : "pointer",
                        padding: 0,
                    }}
                >
                    {resending
                        ? "Sending..."
                        : cooldown > 0
                            ? `Resend OTP (${cooldown}s)`
                            : "Resend OTP"}
                </button>

                {onBack && (
                    <button
                        type="button"
                        onClick={onBack}
                        style={{
                            border: "none",
                            background: "transparent",
                            color: "#64748b",
                            fontWeight: 600,
                            cursor: "pointer",
                            padding: 0,
                        }}
                    >
                        Back to Login
                    </button>
                )}
            </div>
        </div>
    );
}

export default OtpVerification;
