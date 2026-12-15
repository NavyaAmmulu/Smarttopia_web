import { useEffect, useState } from "react";
import {
  Sparkles,
  Brain,
  BookOpen,
  Trophy,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Loader2,
  ArrowRight,
} from "lucide-react";

import { getCourses, generateQuiz } from "../services/aiApi";

export default function AIQuizCenter() {
  const [courses, setCourses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState("");
  const [topic, setTopic] = useState("");
  const [difficulty, setDifficulty] = useState("Beginner");
  const [questionCount, setQuestionCount] = useState(5);

  const [quiz, setQuiz] = useState(null);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);

  const [loadingCourses, setLoadingCourses] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadCourses = async () => {
      try {
        const data = await getCourses();

        setCourses(data || []);

        if (data?.length > 0) {
          setSelectedCourse(String(data[0].id));
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoadingCourses(false);
      }
    };

    loadCourses();
  }, []);

  const handleGenerateQuiz = async () => {
    if (!selectedCourse) {
      setError("Please select an enrolled course.");
      return;
    }

    if (!topic.trim()) {
      setError("Please enter a quiz topic.");
      return;
    }

    try {
      setGenerating(true);
      setError("");

      setQuiz(null);
      setAnswers({});
      setSubmitted(false);

      const result = await generateQuiz(
        selectedCourse,
        topic.trim(),
        difficulty,
        Number(questionCount),
        ["mcq"]
      );

      if (!result.questions || !result.questions.length) {
        throw new Error("No questions were generated. Please try again.");
      }

      setQuiz(result);
    } catch (err) {
      setError(err.message || "Unable to generate quiz.");
    } finally {
      setGenerating(false);
    }
  };

  const handleAnswer = (questionId, option) => {
    if (submitted) return;

    setAnswers((previous) => ({
      ...previous,
      [questionId]: option,
    }));
  };

  const getScore = () => {
    if (!quiz) return 0;

    return quiz.questions.filter((question) => {
      const selectedAnswer = answers[question.id];

      return (
        String(selectedAnswer || "").trim().toLowerCase() ===
        String(question.correctAnswer || "").trim().toLowerCase()
      );
    }).length;
  };

  const handleSubmit = () => {
    if (!quiz) return;

    if (Object.keys(answers).length !== quiz.questions.length) {
      setError("Please answer all questions before submitting.");
      return;
    }

    setError("");
    setSubmitted(true);
  };

  const handleNewQuiz = () => {
    setQuiz(null);
    setAnswers({});
    setSubmitted(false);
    setTopic("");
    setError("");
  };

  const score = getScore();

  const percentage = quiz
    ? Math.round((score / quiz.questions.length) * 100)
    : 0;

  if (loadingCourses) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950">
        <Loader2 className="w-8 h-8 animate-spin text-violet-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 p-4 sm:p-6 lg:p-8">

      <div className="max-w-5xl mx-auto">

        {/* Header */}
        <div className="mb-8">

          <div className="flex items-center gap-3 mb-3">

            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center shadow-lg">
              <Brain className="w-6 h-6 text-white" />
            </div>

            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">
                AI Quiz Center
              </h1>

              <p className="text-sm text-gray-500 dark:text-gray-400">
                Test your knowledge with AI-generated quizzes.
              </p>
            </div>

          </div>

          <div className="flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            Powered by Smarttopia AI
          </div>

        </div>

        {/* Quiz Configuration */}
        {!quiz && (

          <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm p-5 sm:p-7">

            <div className="flex items-center gap-2 mb-6">

              <Sparkles className="w-5 h-5 text-violet-600" />

              <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                Create Your Quiz
              </h2>

            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">

              {/* Course */}
              <div>
                <label className="block text-sm font-semibold mb-2 text-gray-700 dark:text-gray-300">
                  Select Course
                </label>

                <select
                  value={selectedCourse}
                  onChange={(e) => setSelectedCourse(e.target.value)}
                  className="w-full p-3 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-violet-500"
                >
                  {courses.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.title || course.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Difficulty */}
              <div>
                <label className="block text-sm font-semibold mb-2 text-gray-700 dark:text-gray-300">
                  Difficulty Level
                </label>

                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value)}
                  className="w-full p-3 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-violet-500"
                >
                  <option>Beginner</option>
                  <option>Intermediate</option>
                  <option>Advanced</option>
                </select>
              </div>

              {/* Topic */}
              <div className="sm:col-span-2">

                <label className="block text-sm font-semibold mb-2 text-gray-700 dark:text-gray-300">
                  Quiz Topic
                </label>

                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="Example: Python Loops, Machine Learning, HTML..."
                  className="w-full p-3 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-violet-500"
                />

              </div>

              {/* Question Count */}
              <div>
                <label className="block text-sm font-semibold mb-2 text-gray-700 dark:text-gray-300">
                  Number of Questions
                </label>

                <select
                  value={questionCount}
                  onChange={(e) => setQuestionCount(e.target.value)}
                  className="w-full p-3 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-violet-500"
                >
                  <option value="5">5 Questions</option>
                  <option value="10">10 Questions</option>
                  <option value="15">15 Questions</option>
                  <option value="20">20 Questions</option>
                </select>
              </div>

              <div className="flex items-end">

                <button
                  onClick={handleGenerateQuiz}
                  disabled={generating || courses.length === 0}
                  className="w-full flex items-center justify-center gap-2 p-3 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white font-semibold shadow-lg disabled:opacity-50"
                >
                  {generating ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-5 h-5" />
                      Generate Quiz
                    </>
                  )}
                </button>

              </div>

            </div>

            {courses.length === 0 && (
              <p className="mt-4 text-sm text-amber-600">
                You need to enroll in a course before generating a quiz.
              </p>
            )}

          </div>

        )}

        {/* Error */}
        {error && (
          <div className="mt-5 p-4 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-sm text-red-600 dark:text-red-300">
            {error}
          </div>
        )}

        {/* Quiz Questions */}
        {quiz && (

          <div className="space-y-5">

            {/* Quiz Header */}
            <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 p-5">

              <div className="flex flex-wrap items-center justify-between gap-3">

                <div>
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                    {quiz.title || "Smarttopia Practice Quiz"}
                  </h2>

                  <p className="text-sm text-gray-500 mt-1">
                    {quiz.topic} • {quiz.difficulty}
                  </p>
                </div>

                <div className="px-4 py-2 rounded-xl bg-violet-50 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300 text-sm font-semibold">
                  {quiz.questions.length} Questions
                </div>

              </div>

            </div>

            {/* Score */}
            {submitted && (

              <div className="bg-gradient-to-r from-violet-600 to-indigo-600 rounded-2xl p-6 text-white">

                <div className="flex items-center gap-3">

                  <Trophy className="w-10 h-10" />

                  <div>
                    <p className="text-sm text-white/80">
                      Your Quiz Result
                    </p>

                    <h2 className="text-3xl font-bold">
                      {score} / {quiz.questions.length}
                    </h2>
                  </div>

                </div>

                <div className="mt-4">

                  <div className="flex justify-between text-sm mb-2">
                    <span>Performance</span>
                    <span>{percentage}%</span>
                  </div>

                  <div className="h-2 rounded-full bg-white/20 overflow-hidden">
                    <div
                      className="h-full bg-white rounded-full transition-all"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>

                </div>

                <p className="mt-4 text-sm text-white/90">
                  {percentage >= 80
                    ? "Excellent work! You have a strong understanding of this topic."
                    : percentage >= 50
                    ? "Good effort! Review the explanations to improve."
                    : "Keep practicing. Learning improves with every attempt."}
                </p>

              </div>

            )}

            {/* Questions */}
            {quiz.questions.map((question, index) => {

              const selectedAnswer = answers[question.id];

              const isCorrect =
                String(selectedAnswer || "").trim().toLowerCase() ===
                String(question.correctAnswer || "").trim().toLowerCase();

              return (

                <div
                  key={question.id || index}
                  className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 p-5 sm:p-6"
                >

                  <div className="flex items-start gap-3">

                    <span className="w-8 h-8 rounded-lg bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300 flex items-center justify-center font-bold text-sm flex-shrink-0">
                      {index + 1}
                    </span>

                    <h3 className="font-semibold text-gray-900 dark:text-white leading-relaxed">
                      {question.question}
                    </h3>

                  </div>

                  <div className="mt-5 space-y-3">

                    {(question.options || []).map((option, optionIndex) => {

                      const isSelected = selectedAnswer === option;

                      const isCorrectOption =
                        String(option).trim().toLowerCase() ===
                        String(question.correctAnswer || "").trim().toLowerCase();

                      let optionStyle =
                        "border-gray-200 dark:border-gray-700 hover:border-violet-400";

                      if (isSelected) {
                        optionStyle =
                          "border-violet-500 bg-violet-50 dark:bg-violet-950/40";
                      }

                      if (submitted && isCorrectOption) {
                        optionStyle =
                          "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30";
                      }

                      if (submitted && isSelected && !isCorrect) {
                        optionStyle =
                          "border-red-500 bg-red-50 dark:bg-red-950/30";
                      }

                      return (

                        <button
                          key={optionIndex}
                          onClick={() => handleAnswer(question.id, option)}
                          disabled={submitted}
                          className={`w-full text-left p-4 rounded-xl border transition-all text-sm text-gray-700 dark:text-gray-200 ${optionStyle} ${
                            !submitted ? "cursor-pointer" : "cursor-default"
                          }`}
                        >

                          <div className="flex items-center justify-between gap-3">

                            <span>{option}</span>

                            {submitted && isCorrectOption && (
                              <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                            )}

                            {submitted && isSelected && !isCorrect && (
                              <XCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
                            )}

                          </div>

                        </button>

                      );
                    })}

                  </div>

                  {/* Explanation */}
                  {submitted && (

                    <div className="mt-5 p-4 rounded-xl bg-blue-50 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900">

                      <p className="text-sm font-bold text-blue-800 dark:text-blue-300 mb-1">
                        Explanation
                      </p>

                      <p className="text-sm text-blue-700 dark:text-blue-200 leading-relaxed">
                        {question.explanation || "No explanation provided."}
                      </p>

                    </div>

                  )}

                </div>

              );
            })}

            {/* Submit / New Quiz */}
            <div className="flex flex-wrap gap-3">

              {!submitted ? (

                <button
                  onClick={handleSubmit}
                  className="flex-1 flex items-center justify-center gap-2 p-3 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-semibold"
                >
                  Submit Quiz
                  <ArrowRight className="w-5 h-5" />
                </button>

              ) : (

                <button
                  onClick={handleNewQuiz}
                  className="flex-1 flex items-center justify-center gap-2 p-3 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-semibold"
                >
                  <RefreshCw className="w-5 h-5" />
                  Create Another Quiz
                </button>

              )}

            </div>

          </div>

        )}

      </div>

    </div>
  );
}