import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Users, Star, Clock3, BookOpen, ChevronLeft, ChevronRight } from "lucide-react";
import API from "../../services/api";

export default function FeaturedCourses() {
  const navigate = useNavigate();
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [offset, setOffset] = useState(0);

  useEffect(() => {
    let active = true;
    API.get("/courses")
      .then((response) => {
        const data = Array.isArray(response.data)
          ? response.data
          : response.data?.courses || [];
        if (active) setCourses(data);
      })
      .catch((err) => {
        console.error("Unable to load homepage courses:", err);
        if (active) setError(err.response?.data?.message || "Courses are temporarily unavailable.");
      })
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  const visibleCourses = courses.length
    ? Array.from({ length: Math.min(4, courses.length) }, (_, index) => courses[(offset + index) % courses.length])
    : [];

  const move = (direction) => {
    if (courses.length > 1) setOffset((current) => (current + direction + courses.length) % courses.length);
  };

  return (
    <section className="st-popular" id="courses">
      <div className="st-popular-inner">
        <div className="st-popular-intro">
          <span className="st-section-kicker">START LEARNING TODAY</span>
          <h2>Popular <span>Courses</span></h2>
          <p>Discover the most popular courses to enhance your skills.</p>
          <button className="st-view-all" onClick={() => navigate("/courses")}>
            View all courses <ArrowRight size={15} />
          </button>
          <div className="st-carousel-controls">
            <button onClick={() => move(-1)} aria-label="Previous courses"><ChevronLeft size={18} /></button>
            <button onClick={() => move(1)} aria-label="Next courses"><ChevronRight size={18} /></button>
          </div>
        </div>

        <div className="st-course-rail">
          {loading ? (
            [1, 2, 3].map((item) => <div className="st-course-skeleton" key={item} />)
          ) : error ? (
            <div className="st-course-message">{error}</div>
          ) : courses.length === 0 ? (
            <div className="st-course-message"><BookOpen size={24} /> New courses will be available soon.</div>
          ) : (
            visibleCourses.map((course, index) => {
              const title = course.title || course.name || course.course_name || "Featured course";
              return (
                <article className="st-course-card" key={`${course.id}-${index}`} onClick={() => navigate(`/courses/${course.id}`)}>
                  <div className="st-course-image">
                    {course.image_url || course.image ? (
                      <img src={course.image_url || course.image} alt={title} loading="lazy" />
                    ) : (
                      <div className="st-course-placeholder"><BookOpen size={42} /></div>
                    )}
                    <span>{course.category || "Development"}</span>
                  </div>
                  <div className="st-course-body">
                    <div className="st-course-level">
                      <span>{course.category || "Course"}</span>
                      <span>Level: <b>{course.level || "ALL LEVELS"}</b></span>
                    </div>
                    <h3>{title}</h3>
                    <p>{course.description || "Build practical skills with this guided learning program."}</p>
                    <div className="st-course-meta">
                      <span><Users size={14} /> 3000+</span>
                      <span><Star size={14} /> 4.5</span>
                      <span><Clock3 size={14} /> {course.duration || "Self paced"}</span>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}
