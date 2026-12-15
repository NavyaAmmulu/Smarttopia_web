import React, { useEffect, useMemo, useState } from "react";

import {
  Search,
  MapPin,
  BriefcaseBusiness,
  GraduationCap,
  ArrowRight,
  Building2,
  Filter,
  CalendarDays,
  Loader2,
  Lock,
  AlertCircle
} from "lucide-react";

import API from "../services/api";
import "./Jobs.css";

function Jobs() {

  const [opportunities, setOpportunities] = useState([]);

  const [search, setSearch] = useState("");
  const [activeType, setActiveType] = useState("All");
  const [activeCategory, setActiveCategory] = useState("All");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [eligibilityMessage, setEligibilityMessage] = useState("");

  // FETCH STUDENT JOBS
  const fetchJobs = async () => {

    setLoading(true);
    setError("");

    try {

      const response = await API.get("/student/jobs");

      const data = response.data;

      setOpportunities(data.jobs || []);

      setEligibilityMessage(
        data.jobs?.length === 0
          ? data.message || "No opportunities available yet."
          : ""
      );

    } catch (err) {

      console.error(
        "Student Jobs Error:",
        err.response?.data || err
      );

      if (err.response?.status === 401) {

        setError("Please login to view career opportunities.");

      } else if (err.response?.status === 403) {

        setError("Student access is required to view opportunities.");

      } else {

        setError(
          err.response?.data?.message ||
          "Unable to load jobs and internships."
        );

      }

    } finally {

      setLoading(false);

    }

  };

  useEffect(() => {
    fetchJobs();
  }, []);

  // DYNAMIC CATEGORIES
  const categories = useMemo(() => {

    const values = opportunities
      .map((job) => job.category)
      .filter(Boolean);

    return ["All", ...new Set(values)];

  }, [opportunities]);

  // FILTER OPPORTUNITIES
  const filteredOpportunities = useMemo(() => {

    return opportunities.filter((job) => {

      const searchText = search.toLowerCase();

      const type = job.listing_type === "internship"
        ? "Internship"
        : job.job_type || "Job";

      const matchesSearch =
        job.title?.toLowerCase().includes(searchText) ||
        job.company?.toLowerCase().includes(searchText) ||
        job.location?.toLowerCase().includes(searchText) ||
        job.category?.toLowerCase().includes(searchText) ||
        job.course_name?.toLowerCase().includes(searchText);

      const matchesType =
        activeType === "All" ||
        (activeType === "Job" && job.listing_type === "job") ||
        (activeType === "Internship" && job.listing_type === "internship") ||
        type === activeType;

      const matchesCategory =
        activeCategory === "All" ||
        job.category === activeCategory;

      return matchesSearch && matchesType && matchesCategory;

    });

  }, [opportunities, search, activeType, activeCategory]);

  // APPLY
  const handleApply = (job) => {

    if (!job.application_link) {
      alert("Application link is not available for this opportunity.");
      return;
    }

    window.open(
      job.application_link,
      "_blank",
      "noopener,noreferrer"
    );

  };

  // LOADING
  if (loading) {

    return (
      <div className="jobs-page">
        <div className="jobs-empty">
          <Loader2 size={40} className="animate-spin" />
          <h3>Loading opportunities...</h3>
          <p>Please wait while we find suitable jobs for you.</p>
        </div>
      </div>
    );

  }

  return (

    <div className="jobs-page">

      {/* HERO SECTION */}

      <section className="jobs-hero">

        <div className="jobs-hero-content">

          <span className="jobs-eyebrow">
            CAREER OPPORTUNITIES
          </span>

          <h1>
            Find Your Next
            <span> Opportunity</span>
          </h1>

          <p>
            Explore job opportunities and internships.
            Build your skills, gain experience and take
            the next step in your career journey.
          </p>

          <div className="jobs-hero-stats">

            <div>
              <BriefcaseBusiness size={21} />
              <span>Job Opportunities</span>
            </div>

            <div>
              <GraduationCap size={23} />
              <span>Internship Programs</span>
            </div>

          </div>

        </div>

        <div className="jobs-hero-visual">

          <div className="jobs-hero-icon">
            <BriefcaseBusiness size={90} />
          </div>

          <div className="jobs-floating-card">
            <GraduationCap size={22} />
            <span>Start Your Career</span>
          </div>

        </div>

      </section>

      {/* OPPORTUNITIES SECTION */}

      <section className="jobs-content">

        <div className="jobs-heading">

          <div>

            <span className="jobs-eyebrow">
              EXPLORE OPPORTUNITIES
            </span>

            <h2>Jobs & Internships</h2>

            <p>
              Discover opportunities connected to your completed courses.
            </p>

          </div>

        </div>

        {/* ERROR */}

        {error && (

          <div className="jobs-empty">

            <AlertCircle size={40} />

            <h3>Unable to load opportunities</h3>

            <p>{error}</p>

            <button onClick={fetchJobs}>
              Try Again
            </button>

          </div>

        )}

        {!error && (

          <>

            {/* SEARCH */}

            <div className="jobs-search-box">

              <Search size={21} />

              <input
                type="text"
                placeholder="Search job title, company, location or skill..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />

            </div>

            {/* TYPE FILTER */}

            <div className="jobs-filter-section">

              <div className="jobs-filter-label">
                <Filter size={18} />
                <span>Opportunity Type</span>
              </div>

              <div className="jobs-filter-buttons">

                {["All", "Job", "Internship", "Full-time", "Part-time"].map(
                  (type) => (

                    <button
                      key={type}
                      className={
                        activeType === type ? "active" : ""
                      }
                      onClick={() => setActiveType(type)}
                    >
                      {type}
                    </button>

                  )
                )}

              </div>

            </div>

            {/* CATEGORY FILTER */}

            <div className="jobs-category-section">

              <h3>Browse Categories</h3>

              <div className="jobs-category-buttons">

                {categories.map((category) => (

                  <button
                    key={category}
                    className={
                      activeCategory === category ? "active" : ""
                    }
                    onClick={() => setActiveCategory(category)}
                  >
                    {category}
                  </button>

                ))}

              </div>

            </div>

            {/* RESULTS */}

            <div className="jobs-results-heading">

              <h3>Available Opportunities</h3>

              <span>
                {filteredOpportunities.length} Results
              </span>

            </div>

            {/* JOB CARDS */}

            <div className="jobs-grid">

              {filteredOpportunities.length > 0 ? (

                filteredOpportunities.map((job) => (

                  <article className="jobs-card" key={job.id}>

                    <div className="jobs-card-top">

                      <div className="jobs-company-icon">
                        <Building2 size={25} />
                      </div>

                      <span className="jobs-featured">
                        {job.listing_type === "internship"
                          ? "Internship"
                          : "Job"}
                      </span>

                    </div>

                    <h3>{job.title}</h3>

                    <p className="jobs-company-name">
                      {job.company}
                    </p>

                    <p className="jobs-description">
                      {job.description}
                    </p>

                    <div className="jobs-meta">

                      <span>
                        <MapPin size={15} />
                        {job.location || "Location not specified"}
                      </span>

                      <span>
                        <BriefcaseBusiness size={15} />
                        {job.job_type || job.listing_type}
                      </span>

                      <span>
                        <GraduationCap size={15} />
                        {job.course_name}
                      </span>

                    </div>

                    <div className="jobs-card-footer">

                      <span className="jobs-category-tag">
                        {job.category || "General"}
                      </span>

                      <button
                        className="jobs-apply-button"
                        onClick={() => handleApply(job)}
                      >
                        Apply Now
                        <ArrowRight size={17} />
                      </button>

                    </div>

                  </article>

                ))

              ) : (

                <div className="jobs-empty">

                  {opportunities.length === 0 ? (
                    <Lock size={40} />
                  ) : (
                    <Search size={40} />
                  )}

                  <h3>
                    {opportunities.length === 0
                      ? "Career Opportunities Locked"
                      : "No opportunities found"}
                  </h3>

                  <p>
                    {opportunities.length === 0
                      ? eligibilityMessage
                      : "Try changing your search or filters."}
                  </p>

                  {opportunities.length > 0 && (

                    <button
                      onClick={() => {
                        setSearch("");
                        setActiveType("All");
                        setActiveCategory("All");
                      }}
                    >
                      Clear Filters
                    </button>

                  )}

                </div>

              )}

            </div>

          </>

        )}

      </section>

      {/* CAREER CTA */}

      <section className="jobs-cta">

        <div className="jobs-cta-icon">
          <CalendarDays size={42} />
        </div>

        <div>

          <h2>Build Your Career With Smarttopia</h2>

          <p>
            Keep learning, improve your skills and prepare
            yourself for exciting career opportunities.
          </p>

        </div>

      </section>

    </div>

  );

}

export default Jobs;