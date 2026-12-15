import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    ArrowLeft,
    CheckCircle2,
    Edit2,
    Heart,
    MessageSquare,
    Plus,
    Send,
    ThumbsUp,
    Trash2
} from "lucide-react";
import API from "../services/api";
import {
    acceptAnswer,
    createComment,
    createCommunityPost,
    deleteCommunityPost,
    getCommunityPosts,
    getPostComments,
    toggleCommentVote,
    togglePostLike,
    updateCommunityPost,
    getStudyGroups,
    createStudyGroup,
    joinStudyGroup,
    leaveStudyGroup,
    getCommunityEvents,
    registerForEvent,
    cancelEventRegistration,
    getGroupMembers,
    toggleGroupModerator,
    removeGroupMember,
    getGroupPosts,
    createGroupPost,
    togglePinGroupPost,
    getCommunityResources,
    createCommunityResource,
    toggleSaveResource,
    getCommunityNotifications,
    markCommunityNotificationRead,
    getCommunityLeaderboard,
    getMyAchievements,
    getCommunityAnnouncements
} from "../services/communityApi";
import "./Community.css";

function Community() {
    const navigate = useNavigate();
    const token = localStorage.getItem("access_token");
    const role = localStorage.getItem("user_role");

    const [activeTab, setActiveTab] = useState("all");
    const [selectedCourseId, setSelectedCourseId] = useState("");
    const [enrolledCourses, setEnrolledCourses] = useState([]);

    const [posts, setPosts] = useState([]);
    const [page, setPage] = useState(1);
    const [hasNext, setHasNext] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    // Composer
    const [showComposer, setShowComposer] = useState(false);
    const [title, setTitle] = useState("");
    const [content, setContent] = useState("");
    const [postType, setPostType] = useState("discussion");
    const [postCourseId, setPostCourseId] = useState("");
    const [submitting, setSubmitting] = useState(false);

    // Edit post
    const [editingPostId, setEditingPostId] = useState(null);
    const [editTitle, setEditTitle] = useState("");
    const [editContent, setEditContent] = useState("");

    // Comments per post
    const [openCommentsPostId, setOpenCommentsPostId] = useState(null);
    const [commentsByPost, setCommentsByPost] = useState({});
    const [commentInput, setCommentInput] = useState("");
    const [replyToId, setReplyToId] = useState(null);

    // Study Groups & Events
    const [groups, setGroups] = useState([]);
    const [events, setEvents] = useState([]);
    const [showGroupForm, setShowGroupForm] = useState(false);
    const [groupForm, setGroupForm] = useState({ name: "", description: "", category: "Python Programming", group_type: "public" });
    const [activeGroup, setActiveGroup] = useState(null);
    const [groupMembers, setGroupMembers] = useState([]);
    const [groupPosts, setGroupPosts] = useState([]);
    const [groupPostForm, setGroupPostForm] = useState({ title: "", content: "" });

    // Part 4 & 5: Resources, Notifications, Leaderboard, Announcements
    const [resources, setResources] = useState([]);
    const [resForm, setResForm] = useState({ title: "", description: "", resource_type: "PDF Notes", resource_url: "" });
    const [notifications, setNotifications] = useState([]);
    const [leaderboard, setLeaderboard] = useState([]);
    const [achievements, setAchievements] = useState({ points: 0, badges: [] });
    const [announcements, setAnnouncements] = useState([]);

    useEffect(() => {
        if (!token || role !== "student") {
            navigate("/login", { replace: true });
            return;
        }
        API.get("/my-enrollments")
            .then((res) => {
                const list = res.data?.enrollments || [];
                const courses = list
                    .filter((e) => e.course_id || e.course)
                    .map((e) => e.course || { id: e.course_id, title: e.course_name || `Course #${e.course_id}` });
                setEnrolledCourses(courses);
            })
            .catch(() => setEnrolledCourses([]));
    }, [token, role, navigate]);

    const fetchPosts = async (targetPage = 1, append = false) => {
        setLoading(true);
        setError("");
        try {
            const params = { page: targetPage, per_page: 10 };
            if (activeTab === "qa") params.type = "question";
            if (activeTab === "mine") params.mine = "true";
            if (selectedCourseId) params.course_id = selectedCourseId;

            const res = await getCommunityPosts(params);
            const incoming = res.data?.posts || [];
            setPosts((prev) => (append ? [...prev, ...incoming] : incoming));
            setPage(res.data?.page || 1);
            setHasNext(Boolean(res.data?.has_next));
        } catch (err) {
            setError(err.response?.data?.message || "Failed to load community posts.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (token && role === "student") {
            getCommunityAnnouncements().then((r) => setAnnouncements(r.data?.announcements || [])).catch(() => {});
            if (activeTab === "groups") {
                getStudyGroups().then((r) => setGroups(r.data?.groups || [])).catch(() => {});
            } else if (activeTab === "events") {
                getCommunityEvents().then((r) => setEvents(r.data?.events || [])).catch(() => {});
            } else if (activeTab === "resources") {
                getCommunityResources().then((r) => setResources(r.data?.resources || [])).catch(() => {});
            } else if (activeTab === "notifications") {
                getCommunityNotifications().then((r) => setNotifications(r.data?.notifications || [])).catch(() => {});
            } else if (activeTab === "leaderboard") {
                getCommunityLeaderboard().then((r) => setLeaderboard(r.data?.leaderboard || [])).catch(() => {});
                getMyAchievements().then((r) => setAchievements(r.data || { points: 0, badges: [] })).catch(() => {});
            } else {
                fetchPosts(1, false);
            }
        }
    }, [activeTab, selectedCourseId]);

    const handleCreatePost = async (e) => {
        e.preventDefault();
        setError("");
        setSuccess("");
        if (!title.trim() || !content.trim()) {
            setError("Please enter both a title and content.");
            return;
        }
        setSubmitting(true);
        try {
            const res = await createCommunityPost({
                title: title.trim(),
                content: content.trim(),
                post_type: postType,
                course_id: postCourseId ? Number(postCourseId) : null,
            });
            if (res.data?.post) {
                setPosts((prev) => [res.data.post, ...prev]);
            }
            setTitle("");
            setContent("");
            setPostCourseId("");
            setShowComposer(false);
            setSuccess("Post published to the community!");
        } catch (err) {
            setError(err.response?.data?.message || "Unable to create post.");
        } finally {
            setSubmitting(false);
        }
    };

    const handleSaveEdit = async (postId) => {
        try {
            const res = await updateCommunityPost(postId, {
                title: editTitle.trim(),
                content: editContent.trim(),
            });
            if (res.data?.post) {
                setPosts((prev) => prev.map((p) => (p.id === postId ? res.data.post : p)));
            }
            setEditingPostId(null);
        } catch (err) {
            setError(err.response?.data?.message || "Unable to update post.");
        }
    };

    const handleDeletePost = async (postId) => {
        if (!window.confirm("Delete this post?")) return;
        try {
            await deleteCommunityPost(postId);
            setPosts((prev) => prev.filter((p) => p.id !== postId));
        } catch (err) {
            setError(err.response?.data?.message || "Unable to delete post.");
        }
    };

    const handleToggleLike = async (postId) => {
        try {
            const res = await togglePostLike(postId);
            setPosts((prev) =>
                prev.map((p) =>
                    p.id === postId
                        ? { ...p, liked_by_me: res.data.liked, like_count: res.data.like_count }
                        : p
                )
            );
        } catch {}
    };

    const loadComments = async (postId) => {
        if (openCommentsPostId === postId) {
            setOpenCommentsPostId(null);
            return;
        }
        setOpenCommentsPostId(postId);
        try {
            const res = await getPostComments(postId);
            setCommentsByPost((prev) => ({ ...prev, [postId]: res.data?.comments || [] }));
        } catch {}
    };

    const handleAddComment = async (postId) => {
        if (!commentInput.trim()) return;
        try {
            const res = await createComment(postId, {
                content: commentInput.trim(),
                parent_comment_id: replyToId,
            });
            if (res.data?.comment) {
                setCommentsByPost((prev) => ({
                    ...prev,
                    [postId]: [...(prev[postId] || []), res.data.comment],
                }));
                setPosts((prev) =>
                    prev.map((p) =>
                        p.id === postId ? { ...p, comment_count: (p.comment_count || 0) + 1 } : p
                    )
                );
            }
            setCommentInput("");
            setReplyToId(null);
        } catch (err) {
            setError(err.response?.data?.message || "Failed to post comment.");
        }
    };

    const handleVoteComment = async (postId, commentId) => {
        try {
            const res = await toggleCommentVote(commentId);
            setCommentsByPost((prev) => ({
                ...prev,
                [postId]: (prev[postId] || []).map((c) =>
                    c.id === commentId
                        ? { ...c, voted_by_me: res.data.voted, vote_count: res.data.vote_count }
                        : c
                ),
            }));
        } catch {}
    };

    const handleAcceptAnswer = async (postId, commentId) => {
        try {
            await acceptAnswer(postId, commentId);
            setCommentsByPost((prev) => ({
                ...prev,
                [postId]: (prev[postId] || []).map((c) => ({
                    ...c,
                    is_accepted_answer: c.id === commentId,
                })),
            }));
        } catch {}
    };

    return (
        <div className="comm-page">
            <header className="comm-header">
                <div className="comm-header-left">
                    <button type="button" className="comm-back-btn" onClick={() => navigate("/dashboard")}>
                        <ArrowLeft size={16} /> Dashboard
                    </button>
                    <div>
                        <h1>Smarttopia Community</h1>
                        <p>Learn Together. Share Knowledge. Grow Together.</p>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={() => setShowComposer((prev) => !prev)}
                    style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "8px",
                        padding: "10px 18px",
                        borderRadius: "10px",
                        border: "none",
                        background: "#166ef3",
                        color: "#ffffff",
                        fontWeight: 700,
                        fontSize: "13.5px",
                        cursor: "pointer"
                    }}
                >
                    <Plus size={16} /> New Post
                </button>
            </header>

            <div className="comm-tabs">
                {[
                    { id: "all", label: "All Posts" },
                    { id: "courses", label: "Course Discussions" },
                    { id: "qa", label: "Questions & Answers" },
                    { id: "groups", label: "Study Groups" },
                    { id: "events", label: "Events" },
                    { id: "resources", label: "Resources" },
                    { id: "notifications", label: "Notifications" },
                    { id: "leaderboard", label: "Leaderboard & Badges" },
                    { id: "mine", label: "My Posts" },
                ].map((tab) => (
                    <button
                        key={tab.id}
                        type="button"
                        className={`comm-tab ${activeTab === tab.id ? "active" : ""}`}
                        onClick={() => {
                            setActiveTab(tab.id);
                            if (tab.id !== "courses") setSelectedCourseId("");
                        }}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            <div className="comm-grid">
                {/* LEFT COLUMN */}
                <aside className="comm-card">
                    <h3 style={{ margin: "0 0 12px", fontSize: "14.5px", fontWeight: 700 }}>My Enrolled Courses</h3>
                    <button
                        type="button"
                        className={`comm-course-btn ${!selectedCourseId ? "active" : ""}`}
                        onClick={() => setSelectedCourseId("")}
                    >
                        All Community
                    </button>
                    {enrolledCourses.length === 0 ? (
                        <p style={{ fontSize: "12.5px", color: "#64748b", margin: "8px 0 0" }}>No enrolled courses yet.</p>
                    ) : (
                        enrolledCourses.map((c) => (
                            <button
                                key={c.id}
                                type="button"
                                className={`comm-course-btn ${String(selectedCourseId) === String(c.id) ? "active" : ""}`}
                                onClick={() => {
                                    setActiveTab("courses");
                                    setSelectedCourseId(c.id);
                                }}
                            >
                                {c.title}
                            </button>
                        ))
                    )}
                </aside>

                {/* CENTER COLUMN */}
                <main>
                    {announcements.length > 0 && (
                        <div style={{ marginBottom: "14px", padding: "12px 16px", borderRadius: "12px", background: "#eff6ff", border: "1px solid #bfdbfe" }}>
                            <strong style={{ color: "#1d4ed8", fontSize: "13.5px" }}>📢 {announcements[0].title}</strong>
                            <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#334155" }}>{announcements[0].message}</p>
                        </div>
                    )}
                    {error && (
                        <div style={{ marginBottom: "14px", padding: "12px 14px", borderRadius: "10px", background: "#fef2f2", border: "1px solid #fecaca", color: "#dc2626", fontSize: "13.5px", fontWeight: 600 }}>
                            {error}
                        </div>
                    )}
                    {success && (
                        <div style={{ marginBottom: "14px", padding: "12px 14px", borderRadius: "10px", background: "#f0fdf4", border: "1px solid #bbf7d0", color: "#15803d", fontSize: "13.5px", fontWeight: 600 }}>
                            {success}
                        </div>
                    )}

                    {showComposer && (
                        <form className="comm-card" style={{ marginBottom: "18px" }} onSubmit={handleCreatePost}>
                            <h3 style={{ margin: "0 0 12px", fontSize: "16px", fontWeight: 700 }}>Create a Post</h3>
                            <input
                                type="text"
                                placeholder="Post Title *"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                style={{ width: "100%", padding: "10px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", marginBottom: "10px", fontSize: "14px" }}
                            />
                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "10px" }}>
                                <select
                                    value={postType}
                                    onChange={(e) => setPostType(e.target.value)}
                                    style={{ padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px" }}
                                >
                                    <option value="discussion">Discussion</option>
                                    <option value="question">Question</option>
                                    <option value="project">Project</option>
                                    <option value="resource">Learning Resource</option>
                                </select>
                                <select
                                    value={postCourseId}
                                    onChange={(e) => setPostCourseId(e.target.value)}
                                    style={{ padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px" }}
                                >
                                    <option value="">General Community</option>
                                    {enrolledCourses.map((c) => (
                                        <option key={c.id} value={c.id}>{c.title}</option>
                                    ))}
                                </select>
                            </div>
                            <textarea
                                rows={4}
                                placeholder="Share your thoughts, question, or project..."
                                value={content}
                                onChange={(e) => setContent(e.target.value)}
                                style={{ width: "100%", padding: "10px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", marginBottom: "12px", fontSize: "14px" }}
                            />
                            <div style={{ display: "flex", gap: "10px" }}>
                                <button type="submit" disabled={submitting} style={{ padding: "9px 18px", borderRadius: "8px", border: "none", background: "#166ef3", color: "#fff", fontWeight: 600, cursor: "pointer" }}>
                                    {submitting ? "Posting..." : "Publish Post"}
                                </button>
                                <button type="button" onClick={() => setShowComposer(false)} style={{ padding: "9px 16px", borderRadius: "8px", border: "1px solid #cbd5e1", background: "#fff", cursor: "pointer" }}>
                                    Cancel
                                </button>
                            </div>
                        </form>
                    )}

                    {activeTab === "groups" ? (
                        <div>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
                                <h2 style={{ margin: 0, fontSize: "18px" }}>Study Groups</h2>
                                <button type="button" onClick={() => setShowGroupForm((s) => !s)} style={{ padding: "8px 14px", borderRadius: "8px", border: "none", background: "#166ef3", color: "#fff", fontWeight: 600, cursor: "pointer" }}>
                                    + Create Group
                                </button>
                            </div>
                            {showGroupForm && (
                                <form className="comm-card" style={{ marginBottom: "16px" }} onSubmit={async (e) => {
                                    e.preventDefault();
                                    try {
                                        await createStudyGroup(groupForm);
                                        setShowGroupForm(false);
                                        setGroupForm({ name: "", description: "", category: "Python Programming", group_type: "public" });
                                        const r = await getStudyGroups();
                                        setGroups(r.data?.groups || []);
                                        setSuccess("Study group created!");
                                    } catch (err) {
                                        setError(err.response?.data?.message || "Failed to create group.");
                                    }
                                }}>
                                    <input required placeholder="Group Name" value={groupForm.name} onChange={(e) => setGroupForm({ ...groupForm, name: e.target.value })} style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", marginBottom: "8px" }} />
                                    <textarea required rows={2} placeholder="Description" value={groupForm.description} onChange={(e) => setGroupForm({ ...groupForm, description: e.target.value })} style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", marginBottom: "8px" }} />
                                    <div style={{ display: "flex", gap: "8px", marginBottom: "10px" }}>
                                        <input placeholder="Category" value={groupForm.category} onChange={(e) => setGroupForm({ ...groupForm, category: e.target.value })} style={{ flex: 1, padding: "8px 12px", borderRadius: "8px", border: "1px solid #cbd5e1" }} />
                                        <select value={groupForm.group_type} onChange={(e) => setGroupForm({ ...groupForm, group_type: e.target.value })} style={{ padding: "8px 12px", borderRadius: "8px", border: "1px solid #cbd5e1" }}>
                                            <option value="public">Public</option>
                                            <option value="private">Private</option>
                                        </select>
                                    </div>
                                    <button type="submit" style={{ padding: "8px 16px", borderRadius: "8px", border: "none", background: "#166ef3", color: "#fff", fontWeight: 600, cursor: "pointer" }}>Save Group</button>
                                </form>
                            )}
                            {groups.length === 0 ? (
                                <div className="comm-card" style={{ textAlign: "center", color: "#64748b" }}>No study groups yet.</div>
                            ) : groups.map((g) => (
                                <div key={g.id} className="comm-post-card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px" }}>
                                    <div>
                                        <strong style={{ fontSize: "16px" }}>{g.name}</strong>
                                        <div style={{ fontSize: "13px", color: "#64748b" }}>{g.category} • {g.group_type} • {g.member_count} members</div>
                                        <p style={{ margin: "6px 0 0", fontSize: "13.5px", color: "#334155" }}>{g.description}</p>
                                    </div>
                                    {g.is_member ? (
                                        <div style={{ display: "flex", gap: "8px" }}>
                                            <button type="button" className="comm-action-btn" onClick={async () => {
                                                setActiveGroup(g);
                                                const [mRes, pRes] = await Promise.all([getGroupMembers(g.id), getGroupPosts(g.id)]);
                                                setGroupMembers(mRes.data?.members || []);
                                                setGroupPosts(pRes.data?.posts || []);
                                            }}>Open</button>
                                            {g.my_role !== "owner" && (
                                                <button type="button" className="comm-action-btn" onClick={async () => { await leaveStudyGroup(g.id); const r = await getStudyGroups(); setGroups(r.data?.groups || []); }}>Leave</button>
                                            )}
                                        </div>
                                    ) : (
                                        <button type="button" style={{ padding: "7px 14px", borderRadius: "8px", border: "none", background: "#166ef3", color: "#fff", fontWeight: 600, cursor: "pointer" }} onClick={async () => { await joinStudyGroup(g.id); const r = await getStudyGroups(); setGroups(r.data?.groups || []); }}>
                                            {g.group_type === "private" ? "Request Join" : "Join"}
                                        </button>
                                    )}
                                </div>
                            ))}
                            {activeGroup && (
                                <div className="comm-card" style={{ marginTop: "18px" }}>
                                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
                                        <h3 style={{ margin: 0 }}>{activeGroup.name} — Discussions & Members</h3>
                                        <button type="button" className="comm-action-btn" onClick={() => setActiveGroup(null)}>Close</button>
                                    </div>
                                    <form onSubmit={async (e) => {
                                        e.preventDefault();
                                        await createGroupPost(activeGroup.id, groupPostForm);
                                        setGroupPostForm({ title: "", content: "" });
                                        const pRes = await getGroupPosts(activeGroup.id);
                                        setGroupPosts(pRes.data?.posts || []);
                                    }} style={{ display: "grid", gap: "8px", marginBottom: "14px" }}>
                                        <input required placeholder="Discussion Title" value={groupPostForm.title} onChange={(e) => setGroupPostForm({ ...groupPostForm, title: e.target.value })} style={{ padding: "8px 10px", borderRadius: "8px", border: "1px solid #cbd5e1" }} />
                                        <textarea required rows={2} placeholder="Share with the group..." value={groupPostForm.content} onChange={(e) => setGroupPostForm({ ...groupPostForm, content: e.target.value })} style={{ padding: "8px 10px", borderRadius: "8px", border: "1px solid #cbd5e1" }} />
                                        <button type="submit" style={{ padding: "7px 14px", borderRadius: "8px", border: "none", background: "#166ef3", color: "#fff", fontWeight: 600, cursor: "pointer", width: "fit-content" }}>Post to Group</button>
                                    </form>
                                    {groupPosts.map((gp) => (
                                        <div key={gp.id} style={{ padding: "10px", border: "1px solid #e2e8f0", borderRadius: "8px", marginBottom: "8px", background: gp.is_pinned ? "#eff6ff" : "#fff" }}>
                                            <div style={{ display: "flex", justifyContent: "space-between" }}>
                                                <strong>{gp.is_pinned ? "📌 " : ""}{gp.title}</strong>
                                                {(activeGroup.my_role === "owner" || activeGroup.my_role === "moderator") && (
                                                    <button type="button" className="comm-action-btn" onClick={async () => { await togglePinGroupPost(gp.id); const pRes = await getGroupPosts(activeGroup.id); setGroupPosts(pRes.data?.posts || []); }}>
                                                        {gp.is_pinned ? "Unpin" : "Pin"}
                                                    </button>
                                                )}
                                            </div>
                                            <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#334155" }}>{gp.content}</p>
                                        </div>
                                    ))}
                                    <h4 style={{ margin: "14px 0 8px" }}>Members ({groupMembers.length})</h4>
                                    {groupMembers.map((m) => (
                                        <div key={m.user_id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 0", borderBottom: "1px solid #f1f5f9", fontSize: "13px" }}>
                                            <span><strong>{m.name}</strong> ({m.role})</span>
                                            {m.role !== "owner" && (activeGroup.my_role === "owner" || activeGroup.my_role === "moderator") && (
                                                <div style={{ display: "flex", gap: "6px" }}>
                                                    {activeGroup.my_role === "owner" && (
                                                        <button type="button" className="comm-action-btn" onClick={async () => { await toggleGroupModerator(activeGroup.id, m.user_id); const mRes = await getGroupMembers(activeGroup.id); setGroupMembers(mRes.data?.members || []); }}>
                                                            {m.role === "moderator" ? "Remove Mod" : "Make Mod"}
                                                        </button>
                                                    )}
                                                    <button type="button" className="comm-action-btn" onClick={async () => { await removeGroupMember(activeGroup.id, m.user_id); const mRes = await getGroupMembers(activeGroup.id); setGroupMembers(mRes.data?.members || []); }}>
                                                        Remove
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    ) : activeTab === "events" ? (
                        <div>
                            <h2 style={{ margin: "0 0 14px", fontSize: "18px" }}>Upcoming Events & Workshops</h2>
                            {events.length === 0 ? (
                                <div className="comm-card" style={{ textAlign: "center", color: "#64748b" }}>No upcoming events right now.</div>
                            ) : events.map((ev) => (
                                <div key={ev.id} className="comm-post-card">
                                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                                        <strong style={{ fontSize: "16px" }}>{ev.title}</strong>
                                        <span className="comm-badge">{ev.category}</span>
                                    </div>
                                    <div style={{ fontSize: "13px", color: "#64748b", marginBottom: "8px" }}>
                                        {ev.event_date} • {ev.start_time} - {ev.end_time} ({ev.timezone}) • {ev.mode}
                                    </div>
                                    <p style={{ margin: "0 0 10px", fontSize: "13.5px", color: "#334155" }}>{ev.description}</p>
                                    {ev.is_registered && ev.meeting_link && (
                                        <div style={{ marginBottom: "10px", fontSize: "13px", color: "#15803d", fontWeight: 600 }}>
                                            Meeting Link: <a href={ev.meeting_link} target="_blank" rel="noreferrer">{ev.meeting_link}</a>
                                        </div>
                                    )}
                                    {ev.is_registered ? (
                                        <button type="button" className="comm-action-btn" onClick={async () => { await cancelEventRegistration(ev.id); const r = await getCommunityEvents(); setEvents(r.data?.events || []); }}>
                                            Cancel Registration
                                        </button>
                                    ) : (
                                        <button type="button" style={{ padding: "7px 14px", borderRadius: "8px", border: "none", background: "#166ef3", color: "#fff", fontWeight: 600, cursor: "pointer" }} onClick={async () => { await registerForEvent(ev.id); const r = await getCommunityEvents(); setEvents(r.data?.events || []); }}>
                                            Register
                                        </button>
                                    )}
                                </div>
                            ))}
                            {activeGroup && (
                                <div className="comm-card" style={{ marginTop: "18px" }}>
                                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
                                        <h3 style={{ margin: 0 }}>{activeGroup.name} — Discussions & Members</h3>
                                        <button type="button" className="comm-action-btn" onClick={() => setActiveGroup(null)}>Close</button>
                                    </div>
                                    <form onSubmit={async (e) => {
                                        e.preventDefault();
                                        await createGroupPost(activeGroup.id, groupPostForm);
                                        setGroupPostForm({ title: "", content: "" });
                                        const pRes = await getGroupPosts(activeGroup.id);
                                        setGroupPosts(pRes.data?.posts || []);
                                    }} style={{ display: "grid", gap: "8px", marginBottom: "14px" }}>
                                        <input required placeholder="Discussion Title" value={groupPostForm.title} onChange={(e) => setGroupPostForm({ ...groupPostForm, title: e.target.value })} style={{ padding: "8px 10px", borderRadius: "8px", border: "1px solid #cbd5e1" }} />
                                        <textarea required rows={2} placeholder="Share with the group..." value={groupPostForm.content} onChange={(e) => setGroupPostForm({ ...groupPostForm, content: e.target.value })} style={{ padding: "8px 10px", borderRadius: "8px", border: "1px solid #cbd5e1" }} />
                                        <button type="submit" style={{ padding: "7px 14px", borderRadius: "8px", border: "none", background: "#166ef3", color: "#fff", fontWeight: 600, cursor: "pointer", width: "fit-content" }}>Post to Group</button>
                                    </form>
                                    {groupPosts.map((gp) => (
                                        <div key={gp.id} style={{ padding: "10px", border: "1px solid #e2e8f0", borderRadius: "8px", marginBottom: "8px", background: gp.is_pinned ? "#eff6ff" : "#fff" }}>
                                            <div style={{ display: "flex", justifyContent: "space-between" }}>
                                                <strong>{gp.is_pinned ? "📌 " : ""}{gp.title}</strong>
                                                {(activeGroup.my_role === "owner" || activeGroup.my_role === "moderator") && (
                                                    <button type="button" className="comm-action-btn" onClick={async () => { await togglePinGroupPost(gp.id); const pRes = await getGroupPosts(activeGroup.id); setGroupPosts(pRes.data?.posts || []); }}>
                                                        {gp.is_pinned ? "Unpin" : "Pin"}
                                                    </button>
                                                )}
                                            </div>
                                            <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#334155" }}>{gp.content}</p>
                                        </div>
                                    ))}
                                    <h4 style={{ margin: "14px 0 8px" }}>Members ({groupMembers.length})</h4>
                                    {groupMembers.map((m) => (
                                        <div key={m.user_id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 0", borderBottom: "1px solid #f1f5f9", fontSize: "13px" }}>
                                            <span><strong>{m.name}</strong> ({m.role})</span>
                                            {m.role !== "owner" && (activeGroup.my_role === "owner" || activeGroup.my_role === "moderator") && (
                                                <div style={{ display: "flex", gap: "6px" }}>
                                                    {activeGroup.my_role === "owner" && (
                                                        <button type="button" className="comm-action-btn" onClick={async () => { await toggleGroupModerator(activeGroup.id, m.user_id); const mRes = await getGroupMembers(activeGroup.id); setGroupMembers(mRes.data?.members || []); }}>
                                                            {m.role === "moderator" ? "Remove Mod" : "Make Mod"}
                                                        </button>
                                                    )}
                                                    <button type="button" className="comm-action-btn" onClick={async () => { await removeGroupMember(activeGroup.id, m.user_id); const mRes = await getGroupMembers(activeGroup.id); setGroupMembers(mRes.data?.members || []); }}>
                                                        Remove
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    ) : activeTab === "resources" ? (
                        <div>
                            <h2 style={{ margin: "0 0 14px", fontSize: "18px" }}>Community Resources</h2>
                            <form className="comm-card" style={{ marginBottom: "16px", display: "grid", gap: "8px" }} onSubmit={async (e) => {
                                e.preventDefault();
                                await createCommunityResource(resForm);
                                setResForm({ title: "", description: "", resource_type: "PDF Notes", resource_url: "" });
                                const r = await getCommunityResources();
                                setResources(r.data?.resources || []);
                                setSuccess("Resource shared!");
                            }}>
                                <input required placeholder="Resource Title" value={resForm.title} onChange={(e) => setResForm({ ...resForm, title: e.target.value })} style={{ padding: "8px 10px", borderRadius: "8px", border: "1px solid #cbd5e1" }} />
                                <input placeholder="Resource URL (https://...)" value={resForm.resource_url} onChange={(e) => setResForm({ ...resForm, resource_url: e.target.value })} style={{ padding: "8px 10px", borderRadius: "8px", border: "1px solid #cbd5e1" }} />
                                <textarea required rows={2} placeholder="Description" value={resForm.description} onChange={(e) => setResForm({ ...resForm, description: e.target.value })} style={{ padding: "8px 10px", borderRadius: "8px", border: "1px solid #cbd5e1" }} />
                                <button type="submit" style={{ padding: "8px 14px", borderRadius: "8px", border: "none", background: "#166ef3", color: "#fff", fontWeight: 600, cursor: "pointer", width: "fit-content" }}>Share Resource</button>
                            </form>
                            {resources.map((res) => (
                                <div key={res.id} className="comm-post-card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                    <div>
                                        <strong>{res.title}</strong> ({res.resource_type})
                                        <p style={{ margin: "4px 0", fontSize: "13px", color: "#475569" }}>{res.description}</p>
                                        {res.resource_url && <a href={res.resource_url} target="_blank" rel="noreferrer" style={{ fontSize: "12.5px", color: "#166ef3" }}>Open Resource</a>}
                                    </div>
                                    <button type="button" className="comm-action-btn" onClick={async () => { await toggleSaveResource(res.id); const r = await getCommunityResources(); setResources(r.data?.resources || []); }}>
                                        {res.is_saved ? "Saved" : "Save"}
                                    </button>
                                </div>
                            ))}
                        </div>
                    ) : activeTab === "notifications" ? (
                        <div className="comm-card">
                            <h2 style={{ margin: "0 0 14px", fontSize: "18px" }}>Community Notifications</h2>
                            {notifications.length === 0 ? <p style={{ color: "#64748b" }}>No notifications yet.</p> : notifications.map((n) => (
                                <div key={n.id} style={{ padding: "10px 0", borderBottom: "1px solid #f1f5f9", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                    <span style={{ fontSize: "13.5px", fontWeight: n.is_read ? 400 : 700 }}>{n.message}</span>
                                    {!n.is_read && <button type="button" className="comm-action-btn" onClick={async () => { await markCommunityNotificationRead(n.id); const r = await getCommunityNotifications(); setNotifications(r.data?.notifications || []); }}>Mark Read</button>}
                                </div>
                            ))}
                        </div>
                    ) : activeTab === "leaderboard" ? (
                        <div className="comm-card">
                            <h2 style={{ margin: "0 0 10px", fontSize: "18px" }}>Leaderboard & My Achievements</h2>
                            <p style={{ fontSize: "13.5px", color: "#166ef3", fontWeight: 700 }}>My Points: {achievements.points} • Badges: {achievements.badges?.length || 0}</p>
                            {leaderboard.map((row) => (
                                <div key={row.user_id} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid #f1f5f9", fontSize: "13.5px" }}>
                                    <span><strong>#{row.rank} {row.display_name}</strong></span>
                                    <span>{row.points} pts</span>
                                </div>
                            ))}
                        </div>
                    ) : loading && posts.length === 0 ? (
                        <div className="comm-card" style={{ textAlign: "center", color: "#64748b" }}>Loading community feed...</div>
                    ) : posts.length === 0 ? (
                        <div className="comm-card" style={{ textAlign: "center", color: "#64748b" }}>No posts yet. Start the conversation!</div>
                    ) : (
                        posts.map((post) => (
                            <article key={post.id} className="comm-post-card">
                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "10px", marginBottom: "10px" }}>
                                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                                        <div style={{ width: "36px", height: "36px", borderRadius: "50%", background: "#166ef3", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700 }}>
                                            {(post.author_name || "S").charAt(0).toUpperCase()}
                                        </div>
                                        <div>
                                            <strong style={{ display: "block", fontSize: "14px" }}>{post.author_name}</strong>
                                            <span style={{ fontSize: "12px", color: "#64748b" }}>
                                                {post.created_at ? new Date(post.created_at).toLocaleDateString() : ""}
                                                {post.course_title ? ` • ${post.course_title}` : ""}
                                            </span>
                                        </div>
                                    </div>
                                    <span className={`comm-badge ${post.post_type}`}>{post.post_type}</span>
                                </div>

                                {editingPostId === post.id ? (
                                    <div>
                                        <input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} style={{ width: "100%", padding: "8px", marginBottom: "8px", borderRadius: "6px", border: "1px solid #cbd5e1" }} />
                                        <textarea rows={3} value={editContent} onChange={(e) => setEditContent(e.target.value)} style={{ width: "100%", padding: "8px", marginBottom: "8px", borderRadius: "6px", border: "1px solid #cbd5e1" }} />
                                        <button type="button" onClick={() => handleSaveEdit(post.id)} style={{ marginRight: "8px", padding: "6px 12px", borderRadius: "6px", border: "none", background: "#166ef3", color: "#fff", cursor: "pointer" }}>Save</button>
                                        <button type="button" onClick={() => setEditingPostId(null)} style={{ padding: "6px 12px", borderRadius: "6px", border: "1px solid #cbd5e1", background: "#fff", cursor: "pointer" }}>Cancel</button>
                                    </div>
                                ) : (
                                    <>
                                        <h3 style={{ margin: "0 0 6px", fontSize: "17px", fontWeight: 700 }}>{post.title}</h3>
                                        <p style={{ margin: "0 0 14px", fontSize: "14px", color: "#334155", lineHeight: 1.6, whiteSpace: "pre-wrap" }}>{post.content}</p>
                                    </>
                                )}

                                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
                                    <button type="button" className={`comm-action-btn ${post.liked_by_me ? "liked" : ""}`} onClick={() => handleToggleLike(post.id)}>
                                        <Heart size={14} /> {post.like_count}
                                    </button>
                                    <button type="button" className="comm-action-btn" onClick={() => loadComments(post.id)}>
                                        <MessageSquare size={14} /> {post.comment_count} Comments
                                    </button>
                                    {post.is_owner && (
                                        <>
                                            <button type="button" className="comm-action-btn" onClick={() => { setEditingPostId(post.id); setEditTitle(post.title); setEditContent(post.content); }}>
                                                <Edit2 size={14} /> Edit
                                            </button>
                                            <button type="button" className="comm-action-btn" onClick={() => handleDeletePost(post.id)} style={{ color: "#dc2626" }}>
                                                <Trash2 size={14} /> Delete
                                            </button>
                                        </>
                                    )}
                                </div>

                                {openCommentsPostId === post.id && (
                                    <div style={{ marginTop: "14px", paddingTop: "14px", borderTop: "1px solid #f1f5f9" }}>
                                        {(commentsByPost[post.id] || []).map((c) => (
                                            <div key={c.id} style={{
                                                marginLeft: c.parent_comment_id ? "24px" : 0,
                                                padding: "10px 12px",
                                                borderRadius: "10px",
                                                background: c.is_accepted_answer ? "#f0fdf4" : "#f8fafc",
                                                border: c.is_accepted_answer ? "1px solid #86efac" : "1px solid #e2e8f0",
                                                marginBottom: "8px"
                                            }}>
                                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
                                                    <strong style={{ fontSize: "13px" }}>{c.author_name}</strong>
                                                    {c.is_accepted_answer && (
                                                        <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", fontSize: "11.5px", fontWeight: 700, color: "#15803d" }}>
                                                            <CheckCircle2 size={13} /> Accepted Answer
                                                        </span>
                                                    )}
                                                </div>
                                                <p style={{ margin: "0 0 8px", fontSize: "13.5px", color: "#334155" }}>{c.content}</p>
                                                <div style={{ display: "flex", gap: "8px" }}>
                                                    <button type="button" className="comm-action-btn" onClick={() => handleVoteComment(post.id, c.id)}>
                                                        <ThumbsUp size={12} /> {c.vote_count}
                                                    </button>
                                                    {!c.parent_comment_id && (
                                                        <button type="button" className="comm-action-btn" onClick={() => setReplyToId(c.id)}>
                                                            Reply
                                                        </button>
                                                    )}
                                                    {post.post_type === "question" && post.is_owner && !c.parent_comment_id && !c.is_accepted_answer && (
                                                        <button type="button" className="comm-action-btn" onClick={() => handleAcceptAnswer(post.id, c.id)} style={{ color: "#15803d" }}>
                                                            Accept Answer
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        ))}

                                        <div style={{ display: "flex", gap: "8px", marginTop: "10px" }}>
                                            <input
                                                type="text"
                                                placeholder={replyToId ? "Write a reply..." : "Write a comment or answer..."}
                                                value={commentInput}
                                                onChange={(e) => setCommentInput(e.target.value)}
                                                style={{ flex: 1, padding: "8px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px" }}
                                            />
                                            <button type="button" onClick={() => handleAddComment(post.id)} style={{ padding: "8px 14px", borderRadius: "8px", border: "none", background: "#166ef3", color: "#fff", cursor: "pointer" }}>
                                                <Send size={15} />
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </article>
                        ))
                    )}

                    {hasNext && (
                        <button
                            type="button"
                            onClick={() => fetchPosts(page + 1, true)}
                            style={{ width: "100%", padding: "10px", borderRadius: "10px", border: "1px solid #cbd5e1", background: "#ffffff", fontWeight: 600, cursor: "pointer" }}
                        >
                            Load More
                        </button>
                    )}
                </main>

                {/* RIGHT COLUMN */}
                <aside className="comm-card comm-right-col">
                    <h3 style={{ margin: "0 0 10px", fontSize: "14.5px", fontWeight: 700 }}>Community Guidelines</h3>
                    <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "13px", color: "#475569", lineHeight: 1.7 }}>
                        <li>Be respectful and supportive to fellow learners.</li>
                        <li>Share clear questions with context and code.</li>
                        <li>Upvote helpful answers and mark accepted solutions.</li>
                    </ul>
                </aside>
            </div>
        </div>
    );
}

export default Community;
