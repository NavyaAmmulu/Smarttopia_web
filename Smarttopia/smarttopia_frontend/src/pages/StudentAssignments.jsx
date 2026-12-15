import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import API from "../services/api";
import "./StudentAssignments.css";

function StudentAssignments() {
    const { id } = useParams();
    const navigate = useNavigate();

    const [assignments, setAssignments] = useState([]);
    const [answers, setAnswers] = useState({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [submitting, setSubmitting] = useState(null);
    const [mySubmissions, setMySubmissions] = useState([]);

    useEffect(() => {
        fetchAssignments();
    }, [id]);

    const fetchAssignments = async () => {
        try {
            setLoading(true);
            setError("");

            const [assignmentResponse, submissionResponse] =
                await Promise.all([
                    API.get(`/courses/${id}/assignments`),
                    API.get("/my-assignment-submissions")
                ]);

            setAssignments(assignmentResponse.data.assignments || []);
            setMySubmissions(submissionResponse.data.submissions || []);

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load assignments."
            );
        } finally {
            setLoading(false);
        }
    };



    const handleSubmit = async (assignmentId) => {
        const submissionText = answers[assignmentId];

        if (!submissionText?.trim()) {
            setMessage("Please enter your assignment answer.");
            return;
        }

        try {
            setSubmitting(assignmentId);
            setMessage("");

            const response = await API.post(
                `/assignments/${assignmentId}/submit`,
                {
                    submission_text: submissionText
                }
            );

            setMessage(response.data.message);

            const submissionResponse = await API.get("/my-assignment-submissions");
            setMySubmissions(submissionResponse.data.submissions || []);

            setAnswers((prev) => ({
                ...prev,
                [assignmentId]: ""
            }));
        } catch (err) {
            setMessage(
                err.response?.data?.message ||
                "Assignment submission failed."
            );
        } finally {
            setSubmitting(null);
        }
    };

    if (loading) {
        return (
            <div className="student-assignments-container student-assignments-loading">
                <h2>Loading assignments...</h2>
            </div>
        );
    }
    return (
        <div className="student-assignments-container">
            <button onClick={() => navigate(-1)}>
                Back
            </button>

            <h1>Course Assignments</h1>

            {message && <p>{message}</p>}
            {error && <p className="assignment-error">{error}</p>}

            {assignments.length === 0 ? (
                <p>No assignments available.</p>
            ) : (
                assignments.map((assignment) => (
                    <div className="assignment-card" key={assignment.id}>
                        <h2>{assignment.title}</h2>

                        <p>{assignment.description}</p>

                        <p>Total Marks: {assignment.total_marks}</p>

                        <p>Passing Marks: {assignment.passing_marks}</p>

                        <p>
                            Due Date: {assignment.due_datetime || "Not specified"}
                        </p>

                        {(() => {
                            const submission = mySubmissions.find(
                                (item) => item.assignment_id === assignment.id
                            );

                            if (submission) {
                                return (
                                    <div className="submission-status">
                                        <h3>Assignment Submitted</h3>
                                        <p>Status: {submission.status}</p>

                                        {submission.marks_obtained !== null && (
                                            <p>
                                                Marks: {submission.marks_obtained} / {assignment.total_marks}
                                            </p>
                                        )}

                                        {submission.feedback && (
                                            <p>Feedback: {submission.feedback}</p>
                                        )}
                                    </div>
                                );
                            }

                            return (
                                <>
                                    <textarea
                                        placeholder="Write your assignment answer..."
                                        value={answers[assignment.id] || ""}
                                        onChange={(e) =>
                                            setAnswers((prev) => ({
                                                ...prev,
                                                [assignment.id]: e.target.value
                                            }))
                                        }
                                    />

                                    <button
                                        onClick={() => handleSubmit(assignment.id)}
                                        disabled={submitting === assignment.id}
                                    >
                                        {submitting === assignment.id
                                            ? "Submitting..."
                                            : "Submit Assignment"}
                                    </button>
                                </>
                            );
                        })()}
                    </div>
                ))
            )}
        </div>
    );
}

export default StudentAssignments;