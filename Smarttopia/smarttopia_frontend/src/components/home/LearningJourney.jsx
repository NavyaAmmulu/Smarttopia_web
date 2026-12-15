import React from "react";
import { BookOpen, PlayCircle, Briefcase, Award } from "lucide-react";

const STEPS = [
  {
    num: "01",
    title: "Choose a Course",
    desc: "Find a subject or program that matches your learning goals and career ambitions.",
    icon: BookOpen,
    color: "bg-blue-600 text-white",
    numColor: "text-blue-100 group-hover:text-blue-200",
  },
  {
    num: "02",
    title: "Learn Step by Step",
    desc: "Watch video lessons, resume anytime, and track completion in your dashboard.",
    icon: PlayCircle,
    color: "bg-indigo-600 text-white",
    numColor: "text-indigo-100 group-hover:text-indigo-200",
  },
  {
    num: "03",
    title: "Practice Your Skills",
    desc: "Work through scheduled quizzes, AI practice assessments, and graded assignments.",
    icon: Briefcase,
    color: "bg-emerald-600 text-white",
    numColor: "text-emerald-100 group-hover:text-emerald-200",
  },
  {
    num: "04",
    title: "Show Your Achievement",
    desc: "Earn verifiable course certificates and unlock curated jobs and internships.",
    icon: Award,
    color: "bg-amber-500 text-white",
    numColor: "text-amber-100 group-hover:text-amber-200",
  },
];

function LearningJourney() {
  return (
    <section className="bg-white px-5 py-16 sm:px-8 lg:px-12 lg:py-24">
      <div className="mx-auto max-w-7xl">
        {/* Heading */}
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <span className="inline-flex rounded-full border border-blue-100 bg-blue-50 px-4 py-1.5 text-xs font-extrabold tracking-widest text-blue-700 uppercase">
            From Learning to Career
          </span>

          <h2 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-slate-950 sm:text-4xl">
            Learn. Practice.{" "}
            <span className="text-blue-600">Show your skills.</span>
          </h2>

          <p className="mx-auto mt-3.5 max-w-xl text-base leading-7 text-slate-600">
            A clear four-step journey that connects structured lessons with
            verifiable career outcomes.
          </p>
        </div>

        {/* Journey Steps */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.num}
                className="group relative rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition-all duration-300 hover:-translate-y-1.5 hover:border-blue-200 hover:shadow-xl"
              >
                <div className="mb-6 flex items-center justify-between">
                  <span
                    className={`text-4xl font-black transition-colors ${step.numColor}`}
                  >
                    {step.num}
                  </span>

                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-xl shadow-md transition-transform duration-300 group-hover:scale-105 ${step.color}`}
                  >
                    <Icon size={23} />
                  </div>
                </div>

                <h3 className="text-lg font-extrabold text-slate-900">
                  {step.title}
                </h3>

                <p className="mt-2.5 text-sm leading-6 text-slate-600">
                  {step.desc}
                </p>
              </div>
            );
          })}
        </div>

        {/* Bottom message */}
        <div className="mt-10 rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50 via-white to-indigo-50 px-6 py-5 text-center">
          <p className="text-sm font-bold text-slate-800 sm:text-base">
            Your learning journey starts with one step.{" "}
            <span className="text-blue-600">Take it with Smarttopia.</span>
          </p>
        </div>
      </div>
    </section>
  );
}

export default LearningJourney;
