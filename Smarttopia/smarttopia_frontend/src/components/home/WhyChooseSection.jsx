import React from "react";
import { Code, Award, Briefcase, TrendingUp } from "lucide-react";

const PILLARS = [
  {
    title: "Practical Learning",
    desc: "Learn through real-world projects, structured lessons, and hands-on exercises that build job-ready competence.",
    icon: Code,
    accent: "bg-blue-50 text-blue-600 border-blue-100",
    bar: "bg-blue-600",
  },
  {
    title: "Verified Certificates",
    desc: "Earn shareable completion certificates with unique verification IDs that employers and institutions can trust.",
    icon: Award,
    accent: "bg-indigo-50 text-indigo-600 border-indigo-100",
    bar: "bg-indigo-600",
  },
  {
    title: "Career Readiness",
    desc: "Unlock curated jobs and internships connected to your courses once you demonstrate mastery.",
    icon: Briefcase,
    accent: "bg-emerald-50 text-emerald-600 border-emerald-100",
    bar: "bg-emerald-600",
  },
  {
    title: "Learn at Your Pace",
    desc: "Resume video lessons right where you left off, practice with quizzes, and track progress in your dashboard.",
    icon: TrendingUp,
    accent: "bg-amber-50 text-amber-600 border-amber-100",
    bar: "bg-amber-600",
  },
];

function WhyChooseSection() {
  return (
    <section className="bg-white px-5 py-16 sm:px-8 lg:px-12 lg:py-22">
      <div className="mx-auto max-w-7xl">
        {/* SECTION HEADING */}
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <span className="inline-flex items-center rounded-full border border-blue-100 bg-blue-50 px-4 py-1.5 text-xs font-extrabold tracking-widest text-blue-700 uppercase">
            Why Smarttopia
          </span>

          <h2 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-slate-950 sm:text-4xl">
            Invest in your career with{" "}
            <span className="text-blue-600">Smarttopia</span>
          </h2>

          <p className="mx-auto mt-3.5 max-w-xl text-base leading-7 text-slate-600">
            Get structured instruction, guided practice, and credentials built
            to help you move forward with confidence.
          </p>
        </div>

        {/* PILLAR CARDS */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {PILLARS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition-all duration-300 hover:-translate-y-1.5 hover:border-blue-200 hover:shadow-xl hover:shadow-blue-950/6 sm:p-7"
              >
                <div
                  className={`mb-5 flex h-13 w-13 items-center justify-center rounded-xl border ${item.accent} transition-transform duration-300 group-hover:scale-105`}
                >
                  <Icon size={25} />
                </div>

                <h3 className="text-lg font-extrabold text-slate-900">
                  {item.title}
                </h3>

                <p className="mt-2.5 flex-1 text-sm leading-6 text-slate-600">
                  {item.desc}
                </p>

                <div
                  className={`mt-6 h-1 w-9 rounded-full ${item.bar} transition-all duration-300 group-hover:w-16`}
                />
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default WhyChooseSection;
