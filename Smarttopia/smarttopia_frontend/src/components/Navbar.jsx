import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
    Menu,
    X,
    Search,
    ChevronDown,
    BookOpen,
    Code2,
    Briefcase,
    Palette,
    Cog,
    HeartPulse,
    ShieldCheck,
    ArrowRight
} from "lucide-react";
import "./Navbar.css";

const LINKS = [
    ["Home", "/", true],
    ["Courses", "/courses", false],
    ["Global Degree", "/global-degree", false],
    ["About Us", "/about", false],
    ["Contact", "/contact", false]
];

const EXPLORE_CATEGORIES = [
    { label: "Tech & Data", query: "Tech & Data", desc: "Python, AI, Web & Cloud", icon: Code2 },
    { label: "Business", query: "Business", desc: "Management & Finance", icon: Briefcase },
    { label: "Design", query: "Design", desc: "UI/UX & Graphic Design", icon: Palette },
    { label: "Mechanics", query: "Mechanics", desc: "Core Engineering Skills", icon: Cog },
    { label: "Medical", query: "Medical", desc: "Healthcare & Pharmacy", icon: HeartPulse }
];

function Navbar() {
    const [menuOpen, setMenuOpen] = useState(false);
    const [exploreOpen, setExploreOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");

    const { pathname } = useLocation();
    const [prevPathname, setPrevPathname] = useState(pathname);
    const navigate = useNavigate();
    const exploreRef = useRef(null);

    // Close menus on route change without triggering effect-cascading renders
    if (prevPathname !== pathname) {
        setPrevPathname(pathname);
        setMenuOpen(false);
        setExploreOpen(false);
    }

    // Track scroll for subtle sticky elevation
    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 12);
        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, []);

    // Close Explore dropdown on outside click or Escape
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (exploreRef.current && !exploreRef.current.contains(e.target)) {
                setExploreOpen(false);
            }
        };
        const handleKeyDown = (e) => {
            if (e.key === "Escape") {
                setExploreOpen(false);
                setMenuOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        document.addEventListener("keydown", handleKeyDown);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, []);

    const isLoggedIn = Boolean(localStorage.getItem("access_token"));
    const userRole = localStorage.getItem("user_role") || localStorage.getItem("admin_role");
    const isAdmin = userRole === "admin" || userRole === "super_admin" || Boolean(localStorage.getItem("admin_role"));

    const getDashboardDestination = () => {
        if (userRole === "super_admin") return { to: "/super-admin-dashboard", label: "Super Admin" };
        if (isAdmin) return { to: "/admin-dashboard", label: "Admin Panel" };
        if (userRole === "university") return { to: "/university-dashboard", label: "University Panel" };
        if (userRole === "career_manager") return { to: "/career-manager-dashboard", label: "Career Panel" };
        return { to: "/student-home", label: "My Learning" };
    };

    const dashboardTarget = getDashboardDestination();

    const handleLogout = () => {
        [
            "access_token",
            "user_id",
            "user_name",
            "user_role",
            "admin_role"
        ].forEach((key) => localStorage.removeItem(key));

        setMenuOpen(false);
        navigate("/login");
    };

    const handleSearchSubmit = (e) => {
        e.preventDefault();
        const trimmed = searchQuery.trim();
        setMenuOpen(false);
        if (trimmed) {
            navigate(`/courses?search=${encodeURIComponent(trimmed)}`);
        } else {
            navigate("/courses");
        }
    };

    return (
        <header className={`site-nav ${scrolled ? "is-scrolled" : ""}`}>
            <div className="site-nav__container">
                <div className="site-nav__left">
                    <Link to="/" className="site-nav__logo">
                        <img
                            src="/smarttopia-logo.png"
                            alt="Smarttopia"
                            className="site-nav__brand-logo"
                        />
                    </Link>

                    {/* Explore Dropdown (Coursera-style) */}
                    <div className="site-nav__explore" ref={exploreRef}>
                        <button
                            type="button"
                            className={`site-nav__explore-btn ${exploreOpen ? "is-open" : ""}`}
                            onClick={() => setExploreOpen((prev) => !prev)}
                            aria-expanded={exploreOpen}
                            aria-haspopup="true"
                        >
                            Explore
                            <ChevronDown size={15} className="site-nav__chevron" />
                        </button>

                        {exploreOpen && (
                            <div className="site-nav__dropdown" role="menu">
                                <div className="site-nav__dropdown-header">
                                    <span>Browse by Subject</span>
                                    <Link to="/courses" onClick={() => setExploreOpen(false)}>
                                        View all <ArrowRight size={13} />
                                    </Link>
                                </div>

                                <div className="site-nav__dropdown-grid">
                                    {EXPLORE_CATEGORIES.map((cat) => {
                                        const Icon = cat.icon;
                                        return (
                                            <button
                                                key={cat.label}
                                                type="button"
                                                role="menuitem"
                                                className="site-nav__dropdown-item"
                                                onClick={() => {
                                                    setExploreOpen(false);
                                                    navigate(`/courses?search=${encodeURIComponent(cat.query)}`);
                                                }}
                                            >
                                                <span className="site-nav__dropdown-icon">
                                                    <Icon size={17} />
                                                </span>
                                                <span>
                                                    <strong>{cat.label}</strong>
                                                    <small>{cat.desc}</small>
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>

                                <div className="site-nav__dropdown-footer">
                                    <Link to="/verify" onClick={() => setExploreOpen(false)}>
                                        <ShieldCheck size={15} />
                                        Verify a Certificate
                                    </Link>
                                    <Link to="/courses" onClick={() => setExploreOpen(false)}>
                                        <BookOpen size={15} />
                                        Full Course Catalog
                                    </Link>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Compact Desktop Search */}
                    <form className="site-nav__search" onSubmit={handleSearchSubmit} role="search">
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="What do you want to learn?"
                            aria-label="Search courses"
                        />
                        <button type="submit" aria-label="Search">
                            <Search size={16} />
                        </button>
                    </form>
                </div>

                <nav className="site-nav__links" aria-label="Main">
                    {LINKS.map(([label, to, end]) => (
                        <NavLink key={to} to={to} end={end}>
                            {label}
                        </NavLink>
                    ))}
                </nav>

                <div className="site-nav__actions">
                    {isLoggedIn ? (
                        <>
                            <Link to={dashboardTarget.to} className="site-nav__login">
                                {dashboardTarget.label}
                            </Link>

                            <button
                                type="button"
                                className="site-nav__cta"
                                onClick={handleLogout}
                            >
                                Logout
                            </button>
                        </>
                    ) : (
                        <>
                            <Link to="/login" className="site-nav__login">
                                Log In
                            </Link>
                            <Link to="/register" className="site-nav__cta">
                                Join for Free
                            </Link>
                        </>
                    )}
                </div>

                <button
                    type="button"
                    className="site-nav__toggle"
                    onClick={() => setMenuOpen((prev) => !prev)}
                    aria-label={menuOpen ? "Close menu" : "Open menu"}
                    aria-expanded={menuOpen}
                >
                    {menuOpen ? <X size={22} /> : <Menu size={22} />}
                </button>
            </div>

            {/* Mobile Drawer */}
            {menuOpen && (
                <div className="site-nav__mobile-drawer">
                    <form className="site-nav__mobile-search" onSubmit={handleSearchSubmit} role="search">
                        <Search size={17} />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search courses, skills..."
                            aria-label="Search courses"
                        />
                        <button type="submit">Go</button>
                    </form>

                    <div className="site-nav__mobile-section">
                        <span className="site-nav__mobile-label">Navigation</span>
                        <div className="site-nav__mobile-links">
                            {LINKS.map(([label, to, end]) => (
                                <NavLink
                                    key={to}
                                    to={to}
                                    end={end}
                                    onClick={() => setMenuOpen(false)}
                                >
                                    {label}
                                </NavLink>
                            ))}
                            <Link to="/verify" onClick={() => setMenuOpen(false)}>
                                Verify Certificate
                            </Link>
                        </div>
                    </div>

                    <div className="site-nav__mobile-section">
                        <span className="site-nav__mobile-label">Popular Subjects</span>
                        <div className="site-nav__mobile-chips">
                            {EXPLORE_CATEGORIES.map((cat) => (
                                <button
                                    key={cat.label}
                                    type="button"
                                    onClick={() => {
                                        setMenuOpen(false);
                                        navigate(`/courses?search=${encodeURIComponent(cat.query)}`);
                                    }}
                                >
                                    {cat.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="site-nav__mobile-actions">
                        {isLoggedIn ? (
                            <>
                                <Link
                                    to={dashboardTarget.to}
                                    className="site-nav__mobile-secondary"
                                    onClick={() => setMenuOpen(false)}
                                >
                                    {dashboardTarget.label}
                                </Link>
                                <button
                                    type="button"
                                    className="site-nav__mobile-primary"
                                    onClick={handleLogout}
                                >
                                    Logout
                                </button>
                            </>
                        ) : (
                            <>
                                <Link
                                    to="/login"
                                    className="site-nav__mobile-secondary"
                                    onClick={() => setMenuOpen(false)}
                                >
                                    Log In
                                </Link>
                                <Link
                                    to="/register"
                                    className="site-nav__mobile-primary"
                                    onClick={() => setMenuOpen(false)}
                                >
                                    Join for Free
                                </Link>
                            </>
                        )}
                    </div>
                </div>
            )}
        </header>
    );
}

export default Navbar;
