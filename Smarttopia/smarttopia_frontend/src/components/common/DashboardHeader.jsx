import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Menu, User, Search, Bell, HelpCircle, ChevronDown } from "lucide-react";
import API from "../../services/api";

function DashboardHeader({
    breadcrumb = "Dashboard",
    title = "Dashboard",
    profileName = "Administrator",
    profileRole = "Admin",
    profileIcon: ProfileIcon = User,
    onMenuClick,
    searchQuery = "",
    onSearchChange
}) {
    const navigate = useNavigate();
    const initial = (profileName || "A").charAt(0).toUpperCase();
    const isSuperAdmin = localStorage.getItem("user_role") === "super_admin";
    const [unreadCount, setUnreadCount] = useState(0);
    const [notifications, setNotifications] = useState([]);
    const [notifOpen, setNotifOpen] = useState(false);

    const fetchNotifications = () => {
        if (!localStorage.getItem("access_token")) return;
        API.get("/user-notifications/unread-count")
            .then((res) => setUnreadCount(res.data?.unread_count || 0))
            .catch(() => {});
        API.get("/user-notifications")
            .then((res) => setNotifications(res.data?.notifications || []))
            .catch(() => {});
    };

    useEffect(() => {
        fetchNotifications();
    }, []);

    const handleMarkAllRead = async () => {
        try {
            await API.post("/user-notifications/read-all");
            setUnreadCount(0);
            setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
        } catch {}
    };

    const handleOpenNotification = async (notif) => {
        try {
            if (!notif.is_read) {
                await API.post(`/user-notifications/${notif.id}/read`);
                setUnreadCount((c) => Math.max(0, c - 1));
                setNotifications((prev) =>
                    prev.map((n) => (n.id === notif.id ? { ...n, is_read: true } : n))
                );
            }
        } catch {}
        setNotifOpen(false);
        if (notif.action_url && notif.action_url.startsWith("/")) {
            navigate(notif.action_url);
        }
    };

    return (
        <header className="admin-topbar">
            <div className="admin-topbar-left">
                <button
                    type="button"
                    className="admin-menu-toggle"
                    onClick={onMenuClick}
                    aria-label="Open navigation menu"
                >
                    <Menu size={20} />
                </button>

                <div className="admin-topbar-search">
                    <Search size={16} className="admin-search-icon" />
                    <input
                        type="text"
                        placeholder="Search universities, courses, students..."
                        value={searchQuery}
                        onChange={(e) => onSearchChange && onSearchChange(e.target.value)}
                        aria-label="Search dashboard"
                    />
                    <span className="admin-search-shortcut">Ctrl + K</span>
                </div>
            </div>

            <div className="admin-topbar-right">
                <div style={{ position: "relative" }}>
                    <button
                        type="button"
                        className="admin-topbar-icon-btn"
                        title="Notifications"
                        aria-label="Notifications"
                        onClick={() => setNotifOpen((prev) => !prev)}
                    >
                        <Bell size={18} />
                        {unreadCount > 0 && (
                            <span style={{
                                position: "absolute",
                                top: "-4px",
                                right: "-4px",
                                minWidth: "18px",
                                height: "18px",
                                borderRadius: "999px",
                                background: "#ef4444",
                                color: "#ffffff",
                                fontSize: "10px",
                                fontWeight: 700,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                padding: "0 4px"
                            }}>
                                {unreadCount}
                            </span>
                        )}
                    </button>

                    {notifOpen && (
                        <div style={{
                            position: "absolute",
                            right: 0,
                            top: "46px",
                            width: "320px",
                            background: "#ffffff",
                            border: "1px solid #e2e8f0",
                            borderRadius: "12px",
                            boxShadow: "0 12px 30px rgba(15, 23, 42, 0.12)",
                            zIndex: 1200,
                            overflow: "hidden"
                        }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 14px", borderBottom: "1px solid #f1f5f9" }}>
                                <strong style={{ fontSize: "13.5px", color: "#0f172a" }}>Enquiry Notifications</strong>
                                {unreadCount > 0 && (
                                    <button
                                        type="button"
                                        onClick={handleMarkAllRead}
                                        style={{ border: "none", background: "transparent", color: "#166ef3", fontSize: "12px", fontWeight: 600, cursor: "pointer" }}
                                    >
                                        Mark All as Read
                                    </button>
                                )}
                            </div>
                            <div style={{ maxHeight: "280px", overflowY: "auto" }}>
                                {notifications.length === 0 ? (
                                    <div style={{ padding: "20px", textAlign: "center", fontSize: "13px", color: "#64748b" }}>
                                        No enquiries yet.
                                    </div>
                                ) : (
                                    notifications.slice(0, 8).map((n) => (
                                        <div
                                            key={n.id}
                                            onClick={() => handleOpenNotification(n)}
                                            style={{
                                                padding: "10px 14px",
                                                borderBottom: "1px solid #f1f5f9",
                                                cursor: "pointer",
                                                background: n.is_read ? "#ffffff" : "#eff6ff"
                                            }}
                                        >
                                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2px" }}>
                                                <strong style={{ fontSize: "13px", color: "#0f172a" }}>{n.title || "Notification"}</strong>
                                                {!n.is_read && <span style={{ width: "7px", height: "7px", borderRadius: "50%", background: "#166ef3" }} />}
                                            </div>
                                            <div style={{ fontSize: "12.5px", color: "#475569", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                                {n.message}
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    )}
                </div>

                <button
                    type="button"
                    className="admin-topbar-icon-btn"
                    title="Help & Documentation"
                    aria-label="Help"
                >
                    <HelpCircle size={18} />
                </button>

                <div className="admin-topbar-divider" />

                <div className="admin-topbar-profile">
                    <div className="admin-topbar-avatar">
                        {profileName ? initial : <ProfileIcon size={18} />}
                    </div>

                    <div className="admin-topbar-profile-info">
                        <strong>{profileName}</strong>
                        <span>{profileRole}</span>
                    </div>

                    <ChevronDown size={15} className="admin-topbar-chevron" />
                </div>
            </div>
        </header>
    );
}

export default DashboardHeader;
