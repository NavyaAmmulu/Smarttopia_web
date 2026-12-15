import React from "react";
import { useNavigate } from "react-router-dom";
import {
  CheckCircle2,
  ArrowRight,
  GraduationCap,
  Award,
  TrendingUp,
} from "lucide-react";

function AboutSection() {
  const navigate = useNavigate();

  return (
    <section
      id="about"
      className="relative overflow-hidden bg-slate-950 px-5 py-16 sm:px-8 lg:px-12 lg:py-24"
    >
      {/* Subtle background glow */}
      <div className="pointer-events-none absolute -left-40 top-0 h-96 w-96 rounded-full bg-blue-600/20 blur-3xl" />
      <div className="pointer-events-none absolute -right-40 bottom-0 h-96 w-96 rounded-full bg-indigo-600/20 blur-3xl" />

      <div className="relative mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-2 lg:gap-16">
        {/* Left Content */}
        <div>
          <span className="inline-flex rounded-full border border-blue-400/30 bg-blue-400/10 px-4 py-1.5 text-xs font-extrabold tracking-widest text-blue-300 uppercase">
            About Smarttopia
          </span>

          <h2 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
            Empowering learners for a{" "}
            <span className="bg-gradient-to-r from-blue-400 to-indigo-300 bg-clip-text text-transparent">
              better tomorrow
            </span>
          </h2>

          <p className="mt-5 max-w-xl text-base leading-7 text-slate-300 sm:leading-8">
            Smarttopia EduTech aims to make quality education accessible,
            practical, and career-aligned. Our platform helps learners explore
            university and industry courses, master skills with AI support,
            and earn verifiable credentials.
          </p>

          {/* Highlights */}
          <div className="mt-8 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {[
              "Accessible Learning",
              "Practical Skills",
              "Career Development",
              "Continuous Growth",
            ].map((item) => (
              <div key={item} className="flex items-center gap-2.5">
                <CheckCircle2 size={18} className="shrink-0 text-blue-400" />
                <span className="text-sm font-semibold text-slate-200">
                  {item}
                </span>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => navigate("/register")}
            className="mt-9 inline-flex cursor-pointer items-center gap-2.5 rounded-xl bg-blue-600 px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-950/40 transition-all duration-200 hover:-translate-y-0.5 hover:bg-blue-500"
          >
            Join Smarttopia
            <ArrowRight size={17} />
          </button>
        </div>

        {/* Right Visual */}
        <div className="relative mx-auto w-full max-w-lg">
          <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-blue-500/15 via-indigo-500/15 to-slate-900 p-8 shadow-2xl sm:p-10">
            <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full border border-white/10" />
            <div className="absolute -right-8 -top-8 h-40 w-40 rounded-full border border-white/10" />

            <div className="relative flex flex-col items-center justify-center py-6 text-center">
              <div className="flex h-28 w-28 items-center justify-center rounded-3xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-xl sm:h-32 sm:w-32">
                <GraduationCap size={72} strokeWidth={1.5} />
              </div>

              <h3 className="mt-7 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                Learn. Grow. Succeed.
              </h3>

              <p className="mt-3 max-w-xs text-sm leading-6 text-slate-300">
                Discover your potential and build the skills that move your
                future forward.
              </p>

              {/* Inline milestone pills for clean mobile & desktop alignment */}
              <div className="mt-7 grid w-full grid-cols-2 gap-3 text-left">
                <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-slate-900/70 p-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300">
                    <Award size={20} />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-extrabold text-white">
                      Keep Growing
                    </p>
                    <p className="truncate text-[11px] text-slate-400">
                      Every skill matters
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-slate-900/70 p-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-400/15 text-emerald-300">
                    <TrendingUp size={20} />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-extrabold text-white">
                      Move Forward
                    </p>
                    <p className="truncate text-[11px] text-slate-400">
                      Build your future
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default AboutSection;
