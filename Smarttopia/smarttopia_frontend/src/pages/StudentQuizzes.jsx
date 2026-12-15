import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import API from "../services/api";
import "./StudentQuizzes.css";

function StudentQuizzes() {

    const { id } = useParams();
    const navigate = useNavigate();

    const [quiz, setQuiz] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [selectedAnswers, setSelectedAnswers] = useState({});
    const [attemptId, setAttemptId] = useState(null);

    useEffect(() => {
        fetchQuiz();
    }, [id]);

    const fetchQuiz = async () => {

        try {

            setLoading(true);
            setError("");

            // Start Quiz
            const startResponse = await API.post(
                `/quizzes/${id}/start`
            );

            setAttemptId(startResponse.data.attempt_id);

            // Fetch Quiz Questions
            const response = await API.get(
                `/quizzes/${id}/questions`
            );

            setQuiz(response.data);

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Unable to load quiz."
            );

        } finally {

            setLoading(false);

        }

    };

    const handleAnswerChange = (questionId, optionId) => {

        setSelectedAnswers((previous) => ({
            ...previous,
            [questionId]: optionId
        }));

    };

    if (loading) {
        return <h2>Loading quiz...</h2>;
    }

    return (

        <div className="student-quiz-container">

            <button onClick={() => navigate(-1)}>
                Back
            </button>

            {error ? (

                <div className="quiz-error">
                    {error}
                </div>

            ) : quiz && (

                <div className="quiz-content">

                    <h1>{quiz.title}</h1>

                    <p>
                        Duration: {quiz.duration_minutes} minutes
                    </p>

                    <p>
                        Total Marks: {quiz.total_marks}
                    </p>

                    {quiz.questions?.map((question, index) => (

                        <div
                            className="quiz-question"
                            key={question.id}
                        >

                            <h3>
                                {index + 1}. {question.question_text}
                            </h3>

                            <p>
                                Marks: {question.marks}
                            </p>

                            {question.options?.map((option) => (

                                <label key={option.id}>

                                    <input
                                        type="radio"
                                        name={`question-${question.id}`}
                                        value={option.id}
                                        checked={
                                            selectedAnswers[question.id] === option.id
                                        }
                                        onChange={() =>
                                            handleAnswerChange(
                                                question.id,
                                                option.id
                                            )
                                        }
                                    />

                                    {option.option_text}

                                </label>

                            ))}

                        </div>

                    ))}

                </div>

            )}

        </div>

    );

}

export default StudentQuizzes;