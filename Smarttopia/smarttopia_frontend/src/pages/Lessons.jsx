import React, { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
    BookOpen,
    PlayCircle,
    ArrowLeft,
    CheckCircle,
    Lock,
    Clock,
    ChevronLeft,
    ChevronRight,
    CirclePlay
} from "lucide-react";

import API from "../services/api";
import "./Lessons.css";

function Lessons() {
    const { id } = useParams();
    const navigate = useNavigate();

    const [lessons, setLessons] = useState([]);
    const [courseName, setCourseName] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [completedLessons, setCompletedLessons] = useState([]);
    const [savedPositions, setSavedPositions] = useState({});
    const [videoProgress, setVideoProgress] = useState({});
    const [activeIndex, setActiveIndex] = useState(0);
    const [completing, setCompleting] = useState(false);

    const playersRef = useRef({});
    const timersRef = useRef({});
    const lastSavedRef = useRef({});
    const savedPositionsRef = useRef({});
    const videoRef = useRef(null);

    const activeLesson = lessons[activeIndex];

    // YouTube video ID
    const getYouTubeVideoId = (url) => {
        if (!url) return null;

        const match = url.match(
            /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&?/]+)/
        );

        return match ? match[1] : null;
    };

    // Load YouTube API
    const loadYouTubeAPI = () => {
        return new Promise((resolve) => {
            if (window.YT && window.YT.Player) {
                resolve();
                return;
            }

            const previousCallback =
                window.onYouTubeIframeAPIReady;

            window.onYouTubeIframeAPIReady = () => {
                if (previousCallback) {
                    previousCallback();
                }

                resolve();
            };

            if (!document.getElementById("youtube-iframe-api")) {
                const script = document.createElement("script");

                script.id = "youtube-iframe-api";
                script.src = "https://www.youtube.com/iframe_api";

                document.body.appendChild(script);
            }
        });
    };

    // Save watch position
    const saveWatchPosition = async (lessonId, position) => {
        const token = localStorage.getItem("access_token");

        if (!token) return;

        try {
            await API.put(
                `/lessons/${lessonId}/watch-progress`,
                {
                    last_position_seconds: position
                },
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            setSavedPositions((prev) => ({
                ...prev,
                [lessonId]: position
            }));

            savedPositionsRef.current[lessonId] = position;

        } catch (error) {
            console.error(
                "Watch Position Error:",
                error.response?.data || error
            );
        }
    };

    // Fetch lessons
    useEffect(() => {
        const fetchLessons = async () => {
            const token = localStorage.getItem("access_token");
            const role = localStorage.getItem("user_role");

            if (!token) {
                navigate(`/login?course_id=${id}`);
                return;
            }

            if (role !== "student") {
                navigate("/login");
                return;
            }

            setLoading(true);
            setError("");

            try {
                const [lessonsResponse, coursesResponse] =
                    await Promise.all([
                        API.get(`/courses/${id}/lessons`, {
                            headers: {
                                Authorization: `Bearer ${token}`
                            }
                        }),
                        API.get("/courses")
                    ]);

                const lessonData =
                    lessonsResponse.data.lessons ||
                    lessonsResponse.data;

                const validLessons = Array.isArray(lessonData)
                    ? lessonData
                    : [];

                const positionResponses = await Promise.all(
                    validLessons.map(async (lesson) => {
                        try {
                            const response = await API.get(
                                `/lessons/${lesson.id}/watch-progress`,
                                {
                                    headers: {
                                        Authorization: `Bearer ${token}`
                                    }
                                }
                            );

                            return {
                                lessonId: lesson.id,
                                position:
                                    Number(
                                        response.data.last_position_seconds
                                    ) || 0,
                                completed: response.data.is_completed
                            };

                        } catch (error) {
                            console.error(
                                "Position Fetch Error:",
                                error.response?.data || error
                            );

                            return {
                                lessonId: lesson.id,
                                position: 0,
                                completed: false
                            };
                        }
                    })
                );

                const positions = {};
                const completed = [];

                positionResponses.forEach((item) => {
                    positions[item.lessonId] = item.position;

                    if (item.completed) {
                        completed.push(item.lessonId);
                    }
                });

                savedPositionsRef.current = positions;

                setSavedPositions(positions);
                setCompletedLessons(completed);
                setLessons(validLessons);

                // Course name
                const courseData = Array.isArray(coursesResponse.data)
                    ? coursesResponse.data
                    : coursesResponse.data.courses || [];

                const selectedCourse = courseData.find(
                    (course) => String(course.id) === String(id)
                );

                setCourseName(
                    selectedCourse?.title ||
                    selectedCourse?.name ||
                    selectedCourse?.course_name ||
                    "Course Lessons"
                );

                // Open first incomplete unlocked lesson
                const firstIncomplete = validLessons.findIndex(
                    (lesson, index) =>
                        !completed.includes(lesson.id) &&
                        (index === 0 ||
                            completed.includes(validLessons[index - 1].id))
                );

                setActiveIndex(
                    firstIncomplete >= 0 ? firstIncomplete : 0
                );

            } catch (err) {
                console.error(
                    "Lessons Error:",
                    err.response?.data || err
                );

                setError(
                    err.response?.data?.message ||
                    "Unable to load lessons."
                );

            } finally {
                setLoading(false);
            }
        };

        fetchLessons();

    }, [id, navigate]);

    // Active lesson YouTube player
    useEffect(() => {
        if (!activeLesson) return;

        const videoId = getYouTubeVideoId(activeLesson.video_url);

        if (!videoId) return;

        let cancelled = false;

        const initializePlayer = async () => {
            await loadYouTubeAPI();

            if (cancelled) return;

            const elementId = `youtube-player-${activeLesson.id}`;

            const element = document.getElementById(elementId);

            if (!element) return;

            if (playersRef.current[activeLesson.id]) {
                return;
            }

            playersRef.current[activeLesson.id] =
                new window.YT.Player(elementId, {
                    videoId,
                    width: "100%",
                    height: "100%",

                    playerVars: {
                        origin: window.location.origin,
                        rel: 0
                    },

                    events: {
                        onReady: (event) => {
                            const savedPosition =
                                savedPositionsRef.current[
                                    activeLesson.id
                                ] || 0;

                            if (savedPosition > 0) {
                                event.target.seekTo(
                                    savedPosition,
                                    true
                                );
                            }
                        },

                        onStateChange: (event) => {
                            const lessonId = activeLesson.id;

                            if (
                                event.data ===
                                window.YT.PlayerState.PLAYING
                            ) {
                                clearInterval(
                                    timersRef.current[lessonId]
                                );

                                timersRef.current[lessonId] =
                                    setInterval(() => {
                                        const player =
                                            playersRef.current[lessonId];

                                        if (!player) return;

                                        const currentTime =
                                            player.getCurrentTime();

                                        const duration =
                                            player.getDuration();

                                        if (duration > 0) {
                                            setVideoProgress((prev) => ({
                                                ...prev,
                                                [lessonId]:
                                                    Math.min(
                                                        100,
                                                        (currentTime /
                                                            duration) * 100
                                                    )
                                            }));
                                        }

                                        const lastSaved =
                                            lastSavedRef.current[
                                                lessonId
                                            ] || 0;

                                        if (
                                            currentTime - lastSaved >= 5
                                        ) {
                                            lastSavedRef.current[
                                                lessonId
                                            ] = currentTime;

                                            saveWatchPosition(
                                                lessonId,
                                                currentTime
                                            );
                                        }

                                    }, 1000);

                            } else {
                                clearInterval(
                                    timersRef.current[lessonId]
                                );

                                const player =
                                    playersRef.current[lessonId];

                                if (player) {
                                    const currentTime =
                                        player.getCurrentTime();

                                    lastSavedRef.current[lessonId] =
                                        currentTime;

                                    saveWatchPosition(
                                        lessonId,
                                        currentTime
                                    );

                                    if (
                                        event.data ===
                                        window.YT.PlayerState.ENDED
                                    ) {
                                        setVideoProgress((prev) => ({
                                            ...prev,
                                            [lessonId]: 100
                                        }));
                                    }
                                }
                            }
                        }
                    }
                });
        };

        initializePlayer();

        return () => {
            cancelled = true;

            clearInterval(
                timersRef.current[activeLesson.id]
            );

            const player =
                playersRef.current[activeLesson.id];

            if (player) {
                try {
                    player.destroy();
                } catch (error) {
                    console.error(error);
                }

                delete playersRef.current[activeLesson.id];
            }

        };

    }, [activeLesson]);

    // Unlock logic
    const isLessonUnlocked = (index) => {
        if (index === 0) return true;

        return completedLessons.includes(
            lessons[index - 1]?.id
        );
    };

    // Select lesson
    const selectLesson = (index) => {
        if (!isLessonUnlocked(index)) {
            alert("Please complete the previous lesson first.");
            return;
        }

        setActiveIndex(index);
    };

    // Normal video progress
    const handleVideoProgress = (event) => {
        const video = event.currentTarget;

        const lessonId = activeLesson.id;

        const currentTime = video.currentTime;
        const duration = video.duration;

        if (duration > 0) {
            setVideoProgress((prev) => ({
                ...prev,
                [lessonId]: Math.min(
                    100,
                    (currentTime / duration) * 100
                )
            }));
        }

        const lastSaved =
            lastSavedRef.current[lessonId] || 0;

        if (currentTime - lastSaved >= 5) {
            lastSavedRef.current[lessonId] = currentTime;

            saveWatchPosition(lessonId, currentTime);
        }
    };

    // Normal video resume
    const handleVideoReady = (event) => {
        const video = event.currentTarget;

        const savedPosition =
            savedPositionsRef.current[activeLesson.id] || 0;

        if (
            savedPosition > 0 &&
            savedPosition < video.duration
        ) {
            video.currentTime = savedPosition;
        }
    };

    // Save on pause
    const handleVideoPause = (event) => {
        const currentTime = event.currentTarget.currentTime;

        const lessonId = activeLesson.id;

        lastSavedRef.current[lessonId] = currentTime;

        saveWatchPosition(lessonId, currentTime);
    };

    // Complete lesson
    const handleCompleteLesson = async () => {
        if (!activeLesson) return;

        const lessonId = activeLesson.id;

        const progress = videoProgress[lessonId] || 0;

        if (
            activeLesson.video_url &&
            progress < 70
        ) {
            alert("Please watch at least 70% of the video.");
            return;
        }

        const token = localStorage.getItem("access_token");

        setCompleting(true);

        try {
            const response = await API.post(
                `/lessons/${lessonId}/complete`,
                {},
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            setCompletedLessons((prev) =>
                prev.includes(lessonId)
                    ? prev
                    : [...prev, lessonId]
            );

            alert(
                response.data.message ||
                "Lesson completed successfully!"
            );

        } catch (err) {
            console.error(
                "Complete Lesson Error:",
                err.response?.data || err
            );

            alert(
                err.response?.data?.message ||
                "Unable to complete lesson."
            );

        } finally {
            setCompleting(false);
        }
    };

    // Overall progress
    const overallProgress =
        lessons.length > 0
            ? Math.round(
                (completedLessons.length / lessons.length) * 100
            )
            : 0;

    if (loading) {
        return (
            <div className="lessons-loading">
                <div className="lessons-spinner"></div>
                <h3>Loading your lessons...</h3>
            </div>
        );
    }

    if (error) {
        return (
            <div className="lessons-error">
                <h2>{error}</h2>

                <button onClick={() => navigate(`/courses/${id}`)}>
                    Back to Course
                </button>
            </div>
        );
    }

    if (lessons.length === 0) {
        return (
            <div className="lessons-container">
                <div className="lessons-empty">
                    <BookOpen size={50} />
                    <h2>No Lessons Available</h2>
                    <p>This course does not have any lessons yet.</p>

                    <button
                        onClick={() => navigate(`/courses/${id}`)}
                    >
                        Back to Course
                    </button>
                </div>
            </div>
        );
    }

    const currentProgress =
        videoProgress[activeLesson.id] || 0;

    const isCompleted =
        completedLessons.includes(activeLesson.id);

    const canComplete =
        !activeLesson.video_url || currentProgress >= 70;

    return (
        <div className="lessons-container">

            {/* TOP HEADER */}

            <div className="lessons-topbar">

                <button
                    className="back-button"
                    onClick={() => navigate(`/courses/${id}`)}
                >
                    <ArrowLeft size={18} />
                    Back to Course
                </button>

                <div className="lessons-course-heading">
                    <h1>{courseName}</h1>
                    <p>Continue your learning journey</p>
                </div>

            </div>

            {/* OVERALL PROGRESS */}

            <div className="course-progress-card">

                <div className="progress-heading">
                    <div>
                        <span>YOUR COURSE PROGRESS</span>

                        <h3>
                            {completedLessons.length} of {lessons.length} lessons completed
                        </h3>
                    </div>

                    <strong>{overallProgress}%</strong>
                </div>

                <div className="overall-progress-track">
                    <div
                        className="overall-progress-fill"
                        style={{
                            width: `${overallProgress}%`
                        }}
                    ></div>
                </div>

            </div>

            {/* MAIN LAYOUT */}

            <div className="lessons-layout">

                {/* SIDEBAR */}

                <aside className="lessons-sidebar">

                    <div className="sidebar-heading">
                        <BookOpen size={21} />

                        <div>
                            <h3>Course Content</h3>
                            <span>{lessons.length} Lessons</span>
                        </div>
                    </div>

                    <div className="sidebar-lesson-list">

                        {lessons.map((lesson, index) => {
                            const completed =
                                completedLessons.includes(lesson.id);

                            const unlocked =
                                isLessonUnlocked(index);

                            const selected =
                                activeIndex === index;

                            return (
                                <button
                                    key={lesson.id}
                                    className={`sidebar-lesson ${
                                        selected ? "active" : ""
                                    } ${
                                        completed ? "completed" : ""
                                    } ${
                                        !unlocked ? "locked" : ""
                                    }`}
                                    onClick={() => selectLesson(index)}
                                    disabled={!unlocked}
                                >

                                    <span className="sidebar-lesson-icon">

                                        {completed ? (
                                            <CheckCircle size={20} />
                                        ) : !unlocked ? (
                                            <Lock size={18} />
                                        ) : (
                                            <PlayCircle size={20} />
                                        )}

                                    </span>

                                    <span className="sidebar-lesson-text">
                                        <strong>
                                            {lesson.title || lesson.name}
                                        </strong>

                                        <small>
                                            Lesson {index + 1}
                                        </small>
                                    </span>

                                    {selected && (
                                        <span className="active-indicator"></span>
                                    )}

                                </button>
                            );
                        })}

                    </div>

                </aside>

                {/* MAIN LESSON */}

                <main className="lesson-main">

                    <div className="active-lesson-heading">

                        <div>
                            <span className="lesson-label">
                                LESSON {activeIndex + 1}
                            </span>

                            <h2>
                                {activeLesson.title || activeLesson.name}
                            </h2>
                        </div>

                        {isCompleted && (
                            <span className="completed-badge">
                                <CheckCircle size={16} />
                                Completed
                            </span>
                        )}

                    </div>

                    {/* VIDEO */}

                    {activeLesson.video_url ? (

                        <div className="lesson-video-wrapper">

                            {getYouTubeVideoId(activeLesson.video_url) ? (

                                <div
                                    className="youtube-player-container"
                                    id={`youtube-player-${activeLesson.id}`}
                                ></div>

                            ) : (

                                <video
                                    ref={videoRef}
                                    key={activeLesson.id}
                                    controls
                                    playsInline
                                    src={activeLesson.video_url}
                                    onLoadedMetadata={handleVideoReady}
                                    onTimeUpdate={handleVideoProgress}
                                    onPause={handleVideoPause}
                                    onEnded={() => {
                                        setVideoProgress((prev) => ({
                                            ...prev,
                                            [activeLesson.id]: 100
                                        }));
                                    }}
                                >
                                    Your browser does not support video playback.
                                </video>

                            )}

                        </div>

                    ) : (

                        <div className="lesson-no-video">
                            <BookOpen size={55} />
                            <h3>Reading Material</h3>
                            <p>Study the lesson content below.</p>
                        </div>

                    )}

                    {/* VIDEO PROGRESS */}

                    {activeLesson.video_url && (

                        <div className="video-progress-card">

                            <div className="video-progress-heading">
                                <span>Video Progress</span>
                                <strong>
                                    {Math.round(currentProgress)}%
                                </strong>
                            </div>

                            <div className="video-progress-track">
                                <div
                                    className="video-progress-fill"
                                    style={{
                                        width: `${currentProgress}%`
                                    }}
                                ></div>
                            </div>

                            <small>
                                Watch at least 70% to complete this lesson.
                            </small>

                        </div>

                    )}

                    {/* DESCRIPTION */}

                    <div className="lesson-description-card">

                        <h3>About this lesson</h3>

                        <p>
                            {activeLesson.description ||
                                "No description available."}
                        </p>

                        {activeLesson.content && (
                            <>
                                <h3>Lesson Content</h3>

                                <div className="lesson-content">
                                    {activeLesson.content}
                                </div>
                            </>
                        )}

                        {activeLesson.duration && (
                            <div className="lesson-duration">
                                <Clock size={17} />
                                Duration: {activeLesson.duration}
                            </div>
                        )}

                    </div>

                    {/* COMPLETE BUTTON */}

                    <div className="lesson-completion-area">

                        <button
                            className={`complete-button ${
                                isCompleted ? "completed-button" : ""
                            }`}
                            onClick={handleCompleteLesson}
                            disabled={
                                isCompleted ||
                                !canComplete ||
                                completing
                            }
                        >

                            {completing
                                ? "Saving..."
                                : isCompleted
                                    ? "Lesson Completed ✓"
                                    : !canComplete
                                        ? "Watch 70% to Complete"
                                        : "Mark Lesson as Complete"}

                        </button>

                    </div>

                    {/* PREVIOUS / NEXT */}

                    <div className="lesson-navigation">

                        <button
                            className="previous-lesson-button"
                            disabled={activeIndex === 0}
                            onClick={() =>
                                selectLesson(activeIndex - 1)
                            }
                        >
                            <ChevronLeft size={19} />
                            Previous Lesson
                        </button>

                        <button
                            className="next-lesson-button"
                            disabled={
                                activeIndex === lessons.length - 1 ||
                                !completedLessons.includes(activeLesson.id)
                            }
                            onClick={() =>
                                selectLesson(activeIndex + 1)
                            }
                        >
                            Next Lesson
                            <ChevronRight size={19} />
                        </button>

                    </div>

                </main>

            </div>

        </div>
    );
}

export default Lessons;