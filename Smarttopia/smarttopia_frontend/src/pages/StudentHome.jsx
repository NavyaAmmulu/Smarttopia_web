import React, { useEffect, useState } from "react";
import {
  BookOpen,
  Search,
  Bell,
  UserCircle,
  LayoutDashboard,
  Moon,
  Sun,
  ArrowRight,
  BriefcaseBusiness,
  BrainCircuit,
  GraduationCap,
  FolderKanban,
  Award,
  Clock,
  Menu,
  X,
  TrendingUp,
} from "lucide-react";

import { Link, useNavigate } from "react-router-dom";
import API from "../services/api";
import "./StudentHome.css";
import Footer from "../components/Footer";
function StudentHome() {
  const navigate = useNavigate();

  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  const [darkMode, setDarkMode] = useState(
    localStorage.getItem("student_theme") === "dark"
  );

  const studentName =
    localStorage.getItem("user_name") || "Student";

  useEffect(() => {
    document.documentElement.setAttribute(
      "data-student-theme",
      darkMode ? "dark" : "light"
    );

    localStorage.setItem(
      "student_theme",
      darkMode ? "dark" : "light"
    );
  }, [darkMode]);

  useEffect(() => {
    loadCourses();
  }, []);

  const loadCourses = async () => {
    try {
      const response = await API.get("/courses");

      const data = Array.isArray(response.data)
        ? response.data
        : response.data?.courses || [];

      setCourses(data);
    } catch (error) {
      console.error("Student homepage courses error:", error);
      setCourses([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredCourses = courses.filter((course) =>
    course.title?.toLowerCase().includes(search.toLowerCase())
  );

  const logout = () => {
    [
      "access_token",
      "user_id",
      "user_name",
      "user_role",
      "admin_role",
    ].forEach((key) => localStorage.removeItem(key));

    navigate("/login");
  };

  return (
    <div className="student-home">

      {/* NAVBAR */}
      <header className="student-navbar">

        <Link to="/student-home" className="student-logo">
          <GraduationCap size={30} />
          <span>Smarttopia<span className="student-logo-dot">.</span></span>
        </Link>

        <nav className={`student-nav-links ${menuOpen ? "open" : ""}`}>
          <a href="#student-home-top">Home</a>
          <a href="#student-courses">Courses</a>
          <a href="#student-about">About</a>
          <a href="#student-resources">Resources</a>
          <a href="#student-contact">Contact</a>
        </nav>

        <div className="student-nav-actions">

          <button
            className="student-icon-button"
            onClick={() => navigate("/profile")}
            title="Profile"
          >
            <UserCircle size={21} />
          </button>

          <button
            className="student-icon-button"
            title="Notifications"
          >
            <Bell size={21} />
          </button>

          <button
            className="student-theme-button"
            onClick={() => setDarkMode(!darkMode)}
            title="Change theme"
          >
            {darkMode ? <Sun size={20} /> : <Moon size={20} />}
          </button>

          <Link to="/dashboard" className="student-dashboard-button">
            <LayoutDashboard size={17} />
            Dashboard
          </Link>

          <button className="student-logout" onClick={logout}>
            Logout
          </button>

        </div>

        <button
          className="student-mobile-menu"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? <X /> : <Menu />}
        </button>

      </header>


      <main id="student-home-top">

        {/* WELCOME HERO */}
        <section className="student-hero">

          <div className="student-hero-content">

            <span className="student-eyebrow">
              YOUR LEARNING JOURNEY STARTS HERE
            </span>

            <h1>
              Welcome back,
              <span> {studentName}!</span>
            </h1>

            <p>
              Learn new skills, explore opportunities, build projects
              and move closer to your career goals with Smarttopia.
            </p>

            <div className="student-hero-actions">
              <Link to="/courses" className="student-primary-button">
                Explore Courses <ArrowRight size={18} />
              </Link>

              <Link to="/dashboard" className="student-outline-button">
                Go to Dashboard
              </Link>
            </div>

          </div>

          <div className="student-hero-visual">
            <div className="student-hero-icon">
              <GraduationCap size={105} />
            </div>

            <div className="student-hero-floating student-float-one">
              <BookOpen size={22} />
              <span>Keep Learning</span>
            </div>

            <div className="student-hero-floating student-float-two">
              <TrendingUp size={22} />
              <span>Grow Every Day</span>
            </div>
          </div>

        </section>


        {/* RECOMMENDED COURSES */}
        <section className="student-section" id="student-courses">

          <div className="student-section-heading">
            <div>
              <span className="student-eyebrow">LEARN SOMETHING NEW</span>
              <h2>Recommended Courses</h2>
              <p>Explore courses and develop industry-ready skills.</p>
            </div>

            <Link to="/courses" className="student-text-link">
              View All Courses <ArrowRight size={17} />
            </Link>
          </div>

          <div className="student-course-search">
            <Search size={19} />
            <input
              type="text"
              placeholder="Search courses..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {loading ? (
            <p className="student-status-message">Loading courses...</p>
          ) : filteredCourses.length === 0 ? (
            <p className="student-status-message">
              No courses available.
            </p>
          ) : (
            <div className="student-course-list">

              {filteredCourses.slice(0, 4).map((course) => (
                <article className="student-course-row" key={course.id}>

                  <div className="student-course-icon">
                    <BookOpen size={30} />
                  </div>

                  <div className="student-course-info">
                    <h3>{course.title}</h3>

                    <p>{course.description}</p>

                    <div className="student-course-meta">
                      <span>{course.category || "General"}</span>
                      <span>{course.level || "All Levels"}</span>
                      <span>
                        <Clock size={14} />
                        {course.duration || "Self Paced"}
                      </span>
                    </div>
                  </div>

                  <button
                    className="student-course-button"
                    onClick={() => navigate(`/courses/${course.id}`)}
                  >
                    View Course <ArrowRight size={16} />
                  </button>

                </article>
              ))}

            </div>
          )}

        </section>


        {/* LEARNING PROGRESS */}
        <section className="student-progress-section">

          <div className="student-section-heading">
            <div>
              <span className="student-eyebrow">YOUR ACHIEVEMENTS</span>
              <h2>Learning Progress</h2>
              <p>Continue your learning journey and track your growth.</p>
            </div>

            <Link to="/my-progress" className="student-text-link">
              View Progress <ArrowRight size={17} />
            </Link>
          </div>

          <div className="student-progress-content">

            <div className="student-progress-circle">
              <span>--%</span>
              <small>Overall Progress</small>
            </div>

            <div className="student-progress-details">
              <h3>Your learning journey is in progress.</h3>

              <p>
                Your enrolled courses, completed lessons and pending
                lessons will be displayed here.
              </p>

              <Link to="/dashboard" className="student-primary-button">
                Continue Learning <ArrowRight size={18} />
              </Link>
            </div>

          </div>

        </section>


        {/* MY PORTFOLIO */}
        <section className="student-section" id="student-resources">

          <div className="student-section-heading">
            <div>
              <span className="student-eyebrow">SHOWCASE YOUR GROWTH</span>
              <h2>My Portfolio</h2>
              <p>
                Present your projects, academic details and achievements
                in one place.
              </p>
            </div>

            <Link to="/profile" className="student-text-link">
              My Profile <ArrowRight size={17} />
            </Link>
          </div>

          <div className="student-portfolio-list">

            <Link to="/profile" className="student-portfolio-row">
              <FolderKanban size={30} />
              <div>
                <h3>My Projects</h3>
                <p>Showcase your practical projects and skills.</p>
              </div>
              <ArrowRight />
            </Link>

            <Link to="/profile" className="student-portfolio-row">
              <GraduationCap size={30} />
              <div>
                <h3>Academic Details</h3>
                <p>Display your education and academic information.</p>
              </div>
              <ArrowRight />
            </Link>

            <Link to="/my-certificates" className="student-portfolio-row">
              <Award size={30} />
              <div>
                <h3>Certificates</h3>
                <p>Show your earned course certificates.</p>
              </div>
              <ArrowRight />
            </Link>

          </div>

        </section>


        {/* JOBS AND INTERNSHIPS */}
        <section className="student-jobs-section">

          <div className="student-jobs-content">
            <span className="student-eyebrow">BUILD YOUR CAREER</span>

            <h2>Jobs & Internships</h2>

            <p>
              Discover career opportunities, internships and roles
              that help you apply your skills in the real world.
            </p>

            <button
              className="student-primary-button"
              onClick={() => navigate("/jobs")}
            >
              Explore Opportunities <ArrowRight size={18} />
            </button>
          </div>

          <div className="student-jobs-icon">
            <BriefcaseBusiness size={85} />
          </div>

        </section>


        {/* AI LEARNING */}
        <section className="student-ai-section">

          <div className="student-ai-icon">
            <BrainCircuit size={75} />
          </div>

          <div className="student-ai-content">
            <span className="student-eyebrow">SMART LEARNING EXPERIENCE</span>

            <h2>Meet Smarttopia AI</h2>

            <p>
              Get learning guidance, understand course concepts,
              explore subjects and receive personalized learning support
              with Smarttopia AI.
            </p>

            <button
              className="student-ai-button"
              onClick={() => navigate("/ai-learning")}
            >
              Start AI Learning <ArrowRight size={18} />
            </button>
          </div>

        </section>


        {/* ABOUT */}
        <section className="student-about-section" id="student-about">
          <h2>Learn. Build. Achieve.</h2>
          <p>
            Smarttopia brings learning, practical skills and career
            development together to help students prepare for tomorrow.
          </p>
        </section>

      </main>

      <Footer/>
      

    </div>
  );
}

export default StudentHome;