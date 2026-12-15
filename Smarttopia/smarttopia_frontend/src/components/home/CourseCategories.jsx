import React from "react";
import { useNavigate } from "react-router-dom";
import { Code2, Wallet, Megaphone, Palette, BriefcaseBusiness, HeartPulse, ArrowUpRight } from "lucide-react";

const CATEGORIES = [
  { name: "Design & Development", description: "Build digital products and creative skills.", count: "Explore courses", query: "Design", icon: Palette, tone: "mint" },
  { name: "Finance Management", description: "Understand finance, accounting and business.", count: "Explore courses", query: "Finance", icon: Wallet, tone: "lavender" },
  { name: "Digital Marketing", description: "Grow brands with modern marketing skills.", count: "Explore courses", query: "Marketing", icon: Megaphone, tone: "peach" },
  { name: "Technology & Coding", description: "Learn programming, AI and data skills.", count: "Explore courses", query: "Technology", icon: Code2, tone: "blue" },
  { name: "Business & Management", description: "Develop leadership and management skills.", count: "Explore courses", query: "Business", icon: BriefcaseBusiness, tone: "yellow" },
  { name: "Healthcare", description: "Explore healthcare and life-science learning.", count: "Explore courses", query: "Medical", icon: HeartPulse, tone: "rose" },
];

export default function CourseCategories() {
  const navigate = useNavigate();
  return (
    <section className="st-categories">
      <div className="st-categories-inner">
        <div className="st-categories-heading">
          <div>
            <span className="st-section-kicker">LEARN SOMETHING NEW</span>
            <h2>Explore Courses by Categories</h2>
          </div>
          <button onClick={() => navigate("/courses")}>View All <ArrowUpRight size={16} /></button>
        </div>

        <div className="st-category-grid">
          {CATEGORIES.map(({ name, description, count, query, icon: Icon, tone }) => (
            <button
              className="st-category-card"
              key={name}
              onClick={() => navigate(`/courses?search=${encodeURIComponent(query)}`)}
            >
              <span className={`st-category-icon ${tone}`}><Icon size={30} strokeWidth={1.7} /></span>
              <span className="st-category-copy">
                <strong>{name}</strong>
                <small>{description}</small>
                <em>{count} <ArrowUpRight size={13} /></em>
              </span>
              <ArrowUpRight className="st-category-arrow" size={18} />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
