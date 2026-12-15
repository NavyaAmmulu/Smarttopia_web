import React from "react";
import {
    GraduationCap,
    ShieldCheck,
    LogOut,
    X,
    ArrowRight
} from "lucide-react";

function DashboardSidebar({
    title = "EduTech Private Limited",
    menuItems = [],
    accountItems = [],
    userName = "Administrator",
    userRole = "Admin",
    userIcon: UserIcon = ShieldCheck,
    sidebarOpen = false,
    setSidebarOpen = () => {},
    onLogout,
    promoTitle = "Grow with Smarttopia",
    promoDescription = "Manage courses, students, and university partnerships.",
    promoButtonText = "Explore Courses",
    onPromoClick
}) {
    const handleNavigation = (callback) => {
        if (callback) {
            callback();
        }
        setSidebarOpen(false);
    };

    return (
        <>
            {sidebarOpen && (
                <div
                    className="admin-sidebar-overlay"
                    onClick={() => setSidebarOpen(false)}
                />
            )}

            <aside
                className={`admin-sidebar ${sidebarOpen ? "sidebar-open" : ""}`}
            >
                <div className="admin-sidebar-brand">
                    <img
                        src="/smarttopia-logo.png"
                        alt="Smarttopia"
                        className="admin-brand-logo-img"
                    />

                    <div className="admin-brand-text">
                        <h2>Smarttopia</h2>
                        <span>{title}</span>
                    </div>

                    <button
                        type="button"
                        className="admin-sidebar-close"
                        onClick={() => setSidebarOpen(false)}
                        aria-label="Close sidebar"
                    >
                        <X size={20} />
                    </button>
                </div>

                <div className="admin-sidebar-scroll">
                    <nav className="admin-sidebar-nav" aria-label="Main navigation">
                        {menuItems.map((item, idx) => {
                            const Icon = item.icon;
                            return (
                                <button
                                    key={idx}
                                    type="button"
                                    className={`admin-nav-item ${item.active ? "active" : ""}`}
                                    onClick={() => handleNavigation(item.onClick)}
                                >
                                    {Icon && <Icon size={18} />}
                                    <span>{item.label}</span>
                                </button>
                            );
                        })}
                    </nav>

                    {accountItems.length > 0 && (
                        <div className="admin-sidebar-group">
                            <span className="admin-sidebar-label">ACCOUNT</span>
                            <nav className="admin-sidebar-nav" aria-label="Account navigation">
                                {accountItems.map((item, idx) => {
                                    const Icon = item.icon;
                                    return (
                                        <button
                                            key={idx}
                                            type="button"
                                            className={`admin-nav-item ${item.active ? "active" : ""}`}
                                            onClick={() => handleNavigation(item.onClick)}
                                        >
                                            {Icon && <Icon size={18} />}
                                            <span>{item.label}</span>
                                        </button>
                                    );
                                })}
                            </nav>
                        </div>
                    )}
                </div>

                <div className="admin-sidebar-footer">
                    {onPromoClick && (
                        <div className="admin-sidebar-promo">
                            <div className="admin-promo-icon">
                                <GraduationCap size={20} />
                            </div>
                            <h4>{promoTitle}</h4>
                            <p>{promoDescription}</p>
                            <button
                                type="button"
                                className="admin-promo-btn"
                                onClick={() => handleNavigation(onPromoClick)}
                            >
                                <span>{promoButtonText}</span>
                                <ArrowRight size={14} />
                            </button>
                        </div>
                    )}

                    <button
                        type="button"
                        className="admin-logout-btn"
                        onClick={onLogout}
                    >
                        <LogOut size={17} />
                        <span>Logout</span>
                    </button>
                </div>
            </aside>
        </>
    );
}

export default DashboardSidebar;
