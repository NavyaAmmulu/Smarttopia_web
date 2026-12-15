import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import {
    BookOpen,
    ArrowRight,
    GraduationCap,
    Search,
    SlidersHorizontal,
    Clock,
    IndianRupee,
    X
} from "lucide-react";

import API from "../services/api";
import "./Courses.css";

const categoryAliases = {
    "Tech & Data": [
        "Tech & Data",
        "Programming",
        "Python",
        "Java",
        "Web Development",
        "Data Science",
        "Artificial Intelligence",
        "AI",
        "Machine Learning",
        "Cloud Computing",
        "Cyber Security",
        "Software Development",
        "Developer",
        "Full Stack",
        "Full Stack Developer"
    ],
    Mechanics: [
        "Mechanics",
        "Mechanical",
        "Engineering"
    ],
    Business: [
        "Business",
        "Management",
        "Finance",
        "Marketing"
    ],
    Medical: [
        "Medical",
        "Healthcare",
        "Pharmacy"
    ],
    Design: [
        "Design",
        "Graphic Design",
        "UI/UX"
    ]
};

function Courses() {

    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    const isLoggedIn = Boolean(localStorage.getItem("access_token"));

    const userRole = localStorage.getItem("user_role");

    const isAdmin =
        userRole === "admin" ||
        userRole === "super_admin" ||
        Boolean(localStorage.getItem("admin_role"));


    const [courses, setCourses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [searchTerm, setSearchTerm] = useState(
        searchParams.get("search") || ""
    );

    const [selectedCategory, setSelectedCategory] = useState("All");
    const [selectedPrice, setSelectedPrice] = useState("All");
    const [sortBy, setSortBy] = useState("recommended");


    useEffect(() => {

        setSearchTerm(searchParams.get("search") || "");

    }, [searchParams]);


    useEffect(() => {

        const fetchCourses = async () => {

            try {

                const response = await API.get("/courses");

                const data = Array.isArray(response.data)
                    ? response.data
                    : response.data.courses || [];

                setCourses(data);

            } catch (err) {

                console.error("Courses fetching error:", err);

                setError("Unable to load courses. Please try again.");

            } finally {

                setLoading(false);

            }

        };

        fetchCourses();

    }, []);


    // GET UNIQUE CATEGORIES

    // GET MAIN CATEGORIES

    const categories = [
        "All",
        "Tech & Data",
        "Mechanics",
        "Business",
        "Medical",
        "Design"
    ];


    // SEARCH AND FILTER COURSES
    const filteredCourses = useMemo(() => {

        const query = searchTerm.trim().toLowerCase();

        const matchingCourses = courses.filter(course => {

            const title = String(
                course.title ||
                course.name ||
                course.course_name ||
                ""
            ).toLowerCase();

            const description = String(
                course.description || ""
            ).toLowerCase();

            const category = String(
                course.category || ""
            ).toLowerCase();

            const instructor = String(
                course.instructor || ""
            ).toLowerCase();


            // SEARCH CATEGORY ALIASES

            const searchCategoryGroup = Object.entries(categoryAliases)
                .find(([mainCategory, aliases]) =>
                    mainCategory.toLowerCase() === query ||
                    aliases.some(alias => alias.toLowerCase() === query)
                );

            const matchesCategorySearch = searchCategoryGroup
                ? searchCategoryGroup[1].some(
                    alias => alias.toLowerCase() === category
                )
                : category.includes(query);


            // SEARCH

            const matchesSearch =
                !query ||
                title.includes(query) ||
                description.includes(query) ||
                matchesCategorySearch ||
                instructor.includes(query);


            // CATEGORY FILTER

            const selectedAliases =
                selectedCategory === "All"
                    ? []
                    : categoryAliases[selectedCategory] || [selectedCategory];

            const matchesCategory =
                selectedCategory === "All" ||
                selectedAliases.some(
                    alias => alias.toLowerCase() === category
                );


            // PRICE FILTER

            const price = Number(course.price);

            const matchesPrice =
                selectedPrice === "All" ||
                (
                    selectedPrice === "Free" &&
                    course.price != null &&
                    price === 0
                ) ||
                (
                    selectedPrice === "Paid" &&
                    course.price != null &&
                    price > 0
                );


            return matchesSearch && matchesCategory && matchesPrice;

        });


        // SORT COURSES

        return [...matchingCourses].sort((a, b) => {

            if (sortBy === "price-low") {
                return Number(a.price || 0) - Number(b.price || 0);
            }

            if (sortBy === "price-high") {
                return Number(b.price || 0) - Number(a.price || 0);
            }

            if (sortBy === "title") {

                const titleA = String(
                    a.title || a.name || a.course_name || ""
                );

                const titleB = String(
                    b.title || b.name || b.course_name || ""
                );

                return titleA.localeCompare(titleB);
            }

            return 0;

        });

    }, [
        courses,
        searchTerm,
        selectedCategory,
        selectedPrice,
        sortBy
    ]);


    // COURSE NAVIGATION

    const handleCourseClick = (courseId) => {

        navigate(`/courses/${courseId}`);

    };


    // CLEAR FILTERS

    const clearFilters = () => {

        setSearchTerm("");
        setSelectedCategory("All");
        setSelectedPrice("All");
        setSortBy("recommended");

    };


    return (

        <div className="all-courses-page">


            {/* HEADER - ONLY FOR LOGGED IN USERS */}

            {isLoggedIn && (
                <header className="courses-header">

                    <div
                        className="courses-logo"
                        onClick={() => navigate("/")}
                    >
                        <GraduationCap size={34} />
                        <h2>Smarttopia</h2>
                    </div>

                    <div className="courses-header-actions">

                        <button
                            className="courses-home-btn"
                            onClick={() => navigate("/")}
                        >
                            Home
                        </button>

                        <button
                            className="courses-dashboard-btn"
                            onClick={() =>
                                navigate(
                                    isAdmin
                                        ? "/admin-dashboard"
                                        : "/dashboard"
                                )
                            }
                        >
                            {isAdmin ? "Admin Dashboard" : "My Learning"}
                        </button>

                    </div>

                </header>
            )}




            {/* HERO SECTION */}

            <section className="courses-hero">

                <div className="courses-hero-content">

                    <span className="courses-tagline">

                        <GraduationCap size={16} />

                        SMART LEARNING. BETTER FUTURE.

                    </span>


                    <h1>

                        Explore Courses.

                        <br />

                        <span>Build Your Future.</span>

                    </h1>


                    <p>

                        Discover courses, develop new skills, and take
                        the next step in your professional journey.

                    </p>


                    <div className="courses-hero-stats">

                        <div>

                            <BookOpen size={20} />

                            <span>{courses.length}+ Courses</span>

                        </div>


                        <div>

                            <GraduationCap size={20} />

                            <span>Learn at Your Pace</span>

                        </div>

                    </div>

                </div>

            </section>


            {/* MAIN CONTENT */}

            <section className="all-courses-content">


                <div className="courses-section-heading">

                    <div>

                        <span className="courses-small-heading">

                            FIND YOUR INTEREST

                        </span>


                        <h2>Discover Our Courses</h2>


                        <p>

                            Choose the right course and start learning today.

                        </p>

                    </div>


                    <div className="courses-count">

                        <BookOpen size={18} />

                        {filteredCourses.length} Courses

                    </div>

                </div>


                {/* SEARCH AND FILTERS */}

                <div className="courses-filter-container">


                    <div className="courses-search-box">

                        <Search size={20} />


                        <input
                            type="text"
                            placeholder="Search by course, category or instructor..."
                            value={searchTerm}
                            onChange={(e) =>
                                setSearchTerm(e.target.value)
                            }
                        />


                        {searchTerm && (

                            <button
                                onClick={() => setSearchTerm("")}
                                aria-label="Clear search"
                            >

                                <X size={17} />

                            </button>

                        )}

                    </div>


                    <div className="courses-filter-group">


                        {/* CATEGORY FILTER */}

                        <div className="courses-filter-item">

                            <SlidersHorizontal size={18} />


                            <select
                                value={selectedCategory}
                                onChange={(e) =>
                                    setSelectedCategory(e.target.value)
                                }
                            >

                                {categories.map(category => (

                                    <option
                                        key={category}
                                        value={category}
                                    >

                                        {category === "All"
                                            ? "All Categories"
                                            : category}

                                    </option>

                                ))}

                            </select>

                        </div>


                        {/* PRICE FILTER */}

                        <div className="courses-filter-item">

                            <IndianRupee size={18} />


                            <select
                                value={selectedPrice}
                                onChange={(e) =>
                                    setSelectedPrice(e.target.value)
                                }
                            >

                                <option value="All">
                                    All Prices
                                </option>

                                <option value="Free">
                                    Free
                                </option>

                                <option value="Paid">
                                    Paid
                                </option>

                            </select>

                        </div>


                        {/* SORT */}

                        <div className="courses-filter-item">

                            <SlidersHorizontal size={18} />


                            <select
                                value={sortBy}
                                onChange={(e) =>
                                    setSortBy(e.target.value)
                                }
                                aria-label="Sort courses"
                            >

                                <option value="recommended">
                                    Recommended
                                </option>

                                <option value="title">
                                    Name: A to Z
                                </option>

                                <option value="price-low">
                                    Price: Low to High
                                </option>

                                <option value="price-high">
                                    Price: High to Low
                                </option>

                            </select>

                        </div>


                        {/* CLEAR FILTERS */}

                        <button
                            className="clear-filters-btn"
                            onClick={clearFilters}
                        >

                            Clear Filters

                        </button>

                    </div>

                </div>


                {/* COURSE CARDS */}

                <div className="all-courses-container">


                    {loading ? (

                        <div className="courses-message">

                            <p>Loading courses...</p>

                        </div>

                    ) : error ? (

                        <div className="courses-message error-message">

                            {error}

                        </div>

                    ) : filteredCourses.length === 0 ? (

                        <div className="courses-message">

                            <BookOpen size={45} />

                            <h3>No Courses Found</h3>


                            <p>

                                Try changing your search or filters.

                            </p>


                            <button onClick={clearFilters}>

                                Clear Filters

                            </button>

                        </div>

                    ) : (

                        filteredCourses.map(course => {

                            const title =
                                course.title ||
                                course.name ||
                                course.course_name ||
                                "Untitled Course";

                            const image =
                                course.image_url || course.image;


                            return (

                                <div
                                    className="all-course-card"
                                    key={course.id}
                                >


                                    {/* IMAGE */}

                                    <div className="all-course-image">


                                        {image ? (

                                            <img
                                                src={image}
                                                alt={title}
                                            />

                                        ) : (

                                            <div className="course-image-placeholder">

                                                <BookOpen size={48} />

                                            </div>

                                        )}


                                        {course.category && (

                                            <span className="course-category-badge">

                                                {course.category}

                                            </span>

                                        )}

                                    </div>


                                    {/* CONTENT */}

                                    <div className="all-course-card-content">


                                        <h3>{title}</h3>


                                        <p className="course-description">

                                            {course.description ||
                                                "Explore this course and start learning."}

                                        </p>


                                        <div className="course-card-details">


                                            {course.duration && (

                                                <span>

                                                    <Clock size={16} />

                                                    {course.duration}

                                                </span>

                                            )}


                                            {course.price != null && (

                                                <span>

                                                    <IndianRupee size={16} />


                                                    {Number(course.price) === 0
                                                        ? "Free"
                                                        : course.price}

                                                </span>

                                            )}

                                        </div>


                                        <button
                                            className="explore-course-btn"
                                            onClick={() =>
                                                handleCourseClick(course.id)
                                            }
                                        >

                                            Explore Course

                                            <ArrowRight size={18} />

                                        </button>

                                    </div>

                                </div>

                            );

                        })

                    )}

                </div>

            </section>


            {/* FOOTER */}

            <footer className="courses-footer">

                <h3>Smarttopia</h3>


                <p>

                    Learn. Grow. Achieve.

                </p>


                <span>

                    © 2026 Smarttopia EduTech. All rights reserved.

                </span>

            </footer>

        </div>

    );

}

export default Courses;