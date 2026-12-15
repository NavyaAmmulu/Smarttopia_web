import { jsPDF } from "jspdf";

// Certificate PDF ni browser lo generate chesi download chestundi.
export function downloadCertificate({
    studentName,
    courseName,
    issuedAt,
    certificateNumber
}) {
    const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
    const W = 297;
    const H = 210;
    const center = { align: "center" };

    const issued = issuedAt
        ? new Date(issuedAt).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "long",
            year: "numeric"
        })
        : "";

    // Borders
    doc.setDrawColor(37, 99, 235);
    doc.setLineWidth(2);
    doc.rect(10, 10, W - 20, H - 20);
    doc.setLineWidth(0.4);
    doc.rect(15, 15, W - 30, H - 30);

    // Company name
    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.setTextColor(37, 99, 235);
    doc.text("SMARTTOPIA EDUTECH", W / 2, 38, center);

    // Title
    doc.setFont("times", "bold");
    doc.setFontSize(40);
    doc.setTextColor(23, 37, 84);
    doc.text("Certificate of Completion", W / 2, 62, center);

    // Intro
    doc.setFont("helvetica", "normal");
    doc.setFontSize(14);
    doc.setTextColor(71, 85, 105);
    doc.text("This is to certify that", W / 2, 82, center);

    // Student name
    doc.setFont("times", "bolditalic");
    doc.setFontSize(34);
    doc.setTextColor(23, 37, 84);
    doc.text(studentName || "Student", W / 2, 102, center);

    doc.setDrawColor(148, 163, 184);
    doc.setLineWidth(0.3);
    doc.line(75, 108, W - 75, 108);

    // Course
    doc.setFont("helvetica", "normal");
    doc.setFontSize(14);
    doc.setTextColor(71, 85, 105);
    doc.text("has successfully completed the course", W / 2, 122, center);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.setTextColor(37, 99, 235);
    const courseLines = doc.splitTextToSize(courseName || "", 220);
    doc.text(courseLines, W / 2, 136, center);

    // Date
    doc.setFont("helvetica", "normal");
    doc.setFontSize(13);
    doc.setTextColor(71, 85, 105);
    doc.text(`Issued on ${issued}`, W / 2, 165, center);

    // Verification details
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text(`Certificate ID: ${certificateNumber}`, W / 2, 184, center);
    doc.text(
        `Verify at: ${window.location.origin}/verify/${certificateNumber}`,
        W / 2,
        190,
        center
    );

    const safeName = (courseName || "course")
        .replace(/[^a-z0-9]+/gi, "-")
        .replace(/^-|-$/g, "");

    doc.save(`Smarttopia-Certificate-${safeName}.pdf`);
}
