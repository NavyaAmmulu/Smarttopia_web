import React from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, GraduationCap } from "lucide-react";

function FinalCTA() {
  const navigate = useNavigate();

  return (
    <section className="bg-white px-5 py-16 sm:px-8 lg:px-12 lg:py-22">
      <div className="relative mx-auto max-w-7xl overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-950 px-6 py-14 text-center shadow-2xl shadow-blue-950/15 sm:px-12 sm:py-16 lg:px-20 lg:py-20">
        {/* Subtle accents */}
        <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-blue-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 -right-20 h-72 w-72 rounded-full bg-indigo-500/25 blur-3xl" />

        <div className="relative mx-auto max-w-2xl">
          <span className="inline-flex rounded-full border border-blue-300/30 bg-white/10 px-4 py-1.5 text-xs font-extrabold tracking-widest text-blue-200 uppercase backdrop-blur-md">
            Start Your Journey
          </span>

          <h2 className="mt-6 text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
            Take the next step with{" "}
            <span className="bg-gradient-to-r from-blue-300 to-indigo-200 bg-clip-text text-transparent">
              Smarttopia
            </span>
          </h2>

          <p className="mx-auto mt-5 max-w-xl text-base leading-7 text-slate-300 sm:text-lg">
            Build job-ready skills, learn from structured courses, complete
            practical projects, and earn certificates you can verify anywhere.
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3.5 sm:flex-row">
            <button
              type="button"
              onClick={() => navigate("/courses")}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl bg-white px-7 py-3.5 text-sm font-extrabold text-blue-700 shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:bg-blue-50 sm:w-auto"
            >
              Explore Courses
              <ArrowRight size={17} />
            </button>

            <button
              type="button"
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl border border-white/25 bg-white/10 px-7 py-3.5 text-sm font-extrabold text-white backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/20 sm:w-auto"
              onClick={() => navigate("/register")}
            >
              Join for Free
              <GraduationCap size={18} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

export default FinalCTA;
