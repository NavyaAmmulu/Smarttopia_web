import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Search, Award, BookOpen, Users, Clock } from "lucide-react";

export default function HeroSection() {
  const navigate = useNavigate();
  const [searchText, setSearchText] = useState("");

  const handleSearch = (event) => {
    event.preventDefault();
    const value = searchText.trim();
    navigate(value ? `/courses?search=${encodeURIComponent(value)}` : "/courses");
  };

  return (
    <section className="st-hero">
      <div className="st-hero-glow st-hero-glow-left" />
      <div className="st-hero-glow st-hero-glow-right" />

      <div className="st-hero-inner">
        <div className="st-hero-copy">
          <span className="st-hero-eyebrow">
            <span className="st-live-dot" />
            SMARTTOPIA EDUTECH
          </span>

          <h1>
            Enhance your Skills for a <span>Brighter Future</span>
          </h1>

          <p>
            Discover popular courses to enhance your skills and advance your
            career—from technology and business to creative arts and personal
            development.
          </p>

          <form className="st-hero-search" onSubmit={handleSearch}>
            <Search size={19} aria-hidden="true" />
            <input
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              placeholder="What do you want to learn?"
              aria-label="Search courses"
            />
            <button type="submit" aria-label="Search courses">
              <Search size={18} />
            </button>
          </form>

          <div className="st-hero-actions">
            <button className="st-primary-btn" onClick={() => navigate("/courses")}>
              Explore Courses <ArrowRight size={17} />
            </button>
            <button className="st-text-btn" onClick={() => navigate("/register")}>
              Join for Free
            </button>
          </div>
        </div>

        <div className="st-hero-art" aria-label="Smarttopia online learning">
          <div className="st-hero-photo-wrap">
            <img
              className="st-hero-photo"
              src="https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1000&q=85"
              alt="Learners studying together with a laptop"
            />
            <div className="st-photo-overlay" />
          </div>

          <div className="st-float-card st-float-certified">
            <span className="st-float-icon"><Award size={22} /></span>
            <span><strong>150K+</strong><small>Certified learners</small></span>
          </div>
          <div className="st-float-card st-float-hours">
            <span className="st-float-icon"><BookOpen size={22} /></span>
            <span><strong>135+ Hours</strong><small>Courses & videos</small></span>
          </div>
          <div className="st-float-card st-float-community">
            <span className="st-float-icon"><Users size={22} /></span>
            <span><strong>200K+</strong><small>Students learning</small></span>
          </div>
          <div className="st-hero-mini-stat">
            <Clock size={15} /> Learn at your own pace
          </div>
        </div>
      </div>
    </section>
  );
}
