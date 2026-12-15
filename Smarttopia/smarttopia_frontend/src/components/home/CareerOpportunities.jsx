import React from "react";
import { useNavigate } from "react-router-dom";
import { Briefcase, GraduationCap, Code, ArrowRight } from "lucide-react";

const TRACKS = [
  {
    title: "Internship Readiness",
    desc: "Develop practical knowledge and prepare for internship opportunities in your chosen field.",
    cta: "Build Your Skills",
    to: "/courses",
    icon: Briefcase,
    iconBox: "bg-blue-600 shadow-blue-600/20",
    btnClass: "bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white",
    borderHover: "hover:border-blue-300",
  },
  {
    title: "Job Preparation",
    desc: "Strengthen your technical knowledge and improve your confidence for future job opportunities.",
    cta: "Explore Courses",
    to: "/courses",
    icon: GraduationCap,
    iconBox: "bg-indigo-600 shadow-indigo-600/20",
    btnClass: "bg-indigo-50 text-indigo-700 hover:bg-indigo-600 hover:text-white",
    borderHover: "hover:border-indigo-300",
  },
  {
    title: "Real-World Projects",
    desc: "Apply what you learn through practical exercises, assignments, and project-based learning.",
    cta: "Start Learning",
    to: "/register",
    icon: Code,
    iconBox: "bg-emerald-600 shadow-emerald-600/20",
    btnClass: "bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white",
    borderHover: "hover:border-emerald-300",
  },
];

function CareerOpportunities() {
  const navigate = useNavigate();

  return (
    <section className="border-y border-slate-200/80 bg-slate-50 px-5 py-16 sm:px-8 lg:px-12 lg:py-22">
      <div className="mx-auto max-w-7xl">
        {/* Section Heading */}
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <span className="inline-flex items-center rounded-full border border-indigo-100 bg-indigo-50 px-4 py-1.5 text-xs font-extrabold tracking-widest text-indigo-700 uppercase">
            Build Your Career
          </span>

          <h2 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-slate-950 sm:text-4xl">
            Turn your skills into{" "}
            <span className="text-blue-600">real opportunities</span>
          </h2>

          <p className="mx-auto mt-3.5 max-w-xl text-base leading-7 text-slate-600">
            Learn practical skills, gain experience, and prepare yourself for
            the next step in your professional journey.
          </p>
        </div>

        {/* Career Cards */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {TRACKS.map((track) => {
            const Icon = track.icon;
            return (
              <div
                key={track.title}
                className={`group flex flex-col rounded-2xl border border-slate-200 bg-white p-7 shadow-xs transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl hover:shadow-slate-900/6 ${track.borderHover}`}
              >
                <div
                  className={`mb-6 flex h-14 w-14 items-center justify-center rounded-2xl text-white shadow-lg transition-transform duration-300 group-hover:scale-105 ${track.iconBox}`}
                >
                  <Icon size={27} />
                </div>

                <h3 className="text-xl font-extrabold text-slate-900">
                  {track.title}
                </h3>

                <p className="mt-3 flex-1 text-sm leading-7 text-slate-600">
                  {track.desc}
                </p>

                <button
                  type="button"
                  onClick={() => navigate(track.to)}
                  className={`mt-7 inline-flex w-fit cursor-pointer items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold transition-all duration-200 ${track.btnClass}`}
                >
                  {track.cta}
                  <ArrowRight
                    size={16}
                    className="transition-transform group-hover:translate-x-1"
                  />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default CareerOpportunities;
