import React from "react";
import { useNavigate } from "react-router-dom";
import {
  Sparkles,
  TrendingUp,
  ShieldCheck,
  BriefcaseBusiness,
  ArrowRight,
} from "lucide-react";

const PLATFORM_CAPABILITIES = [
  {
    title: "AI Tutor & Voice Learning",
    desc: "Ask questions in plain language, explore step-by-step explanations, debug code, and practice with AI-generated quizzes.",
    icon: Sparkles,
    badge: "AI Powered",
    tone: "bg-indigo-50 text-indigo-700 border-indigo-100",
    iconTone: "bg-indigo-600 text-white",
  },
  {
    title: "Smart Progress Tracking",
    desc: "Automatic lesson completion tracking, video resume playback, and per-course analytics keep you consistently on track.",
    icon: TrendingUp,
    badge: "Analytics",
    tone: "bg-blue-50 text-blue-700 border-blue-100",
    iconTone: "bg-blue-600 text-white",
  },
  {
    title: "Publicly Verifiable Certificates",
    desc: "Download instant PDF completion certificates backed by unique verification IDs and store personal credentials in one vault.",
    icon: ShieldCheck,
    badge: "Credentials",
    tone: "bg-emerald-50 text-emerald-700 border-emerald-100",
    iconTone: "bg-emerald-600 text-white",
    actionLabel: "Verify a Certificate",
    actionTo: "/verify",
  },
  {
    title: "Course-Linked Career Portal",
    desc: "Reach 90% course completion to unlock exclusive job and internship opportunities posted by Smarttopia Career Managers.",
    icon: BriefcaseBusiness,
    badge: "Careers",
    tone: "bg-amber-50 text-amber-800 border-amber-100",
    iconTone: "bg-amber-500 text-white",
  },
];

function FeaturesSection() {
  const navigate = useNavigate();

  return (
    <section
      id="features"
      className="border-t border-slate-200/80 bg-slate-50 px-5 py-16 sm:px-8 lg:px-12 lg:py-24"
    >
      <div className="mx-auto max-w-7xl">
        {/* Heading */}
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <span className="inline-flex rounded-full border border-blue-100 bg-blue-50 px-4 py-1.5 text-xs font-extrabold tracking-widest text-blue-700 uppercase">
            Platform Experience
          </span>

          <h2 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-slate-950 sm:text-4xl">
            Built for{" "}
            <span className="text-blue-600">modern learners</span>
          </h2>

          <p className="mx-auto mt-3.5 max-w-xl text-base leading-7 text-slate-600">
            Everything you need to master technical subjects, verify your
            achievements, and launch your career.
          </p>
        </div>

        {/* Capability Grid */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {PLATFORM_CAPABILITIES.map((cap) => {
            const Icon = cap.icon;
            return (
              <div
                key={cap.title}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-7 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl"
              >
                <div>
                  <div className="flex items-center justify-between gap-4">
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-xl shadow-sm transition-transform duration-300 group-hover:scale-105 ${cap.iconTone}`}
                    >
                      <Icon size={24} />
                    </div>

                    <span
                      className={`rounded-full border px-3 py-1 text-[11px] font-bold ${cap.tone}`}
                    >
                      {cap.badge}
                    </span>
                  </div>

                  <h3 className="mt-5 text-xl font-extrabold text-slate-900">
                    {cap.title}
                  </h3>

                  <p className="mt-2.5 text-sm leading-7 text-slate-600">
                    {cap.desc}
                  </p>
                </div>

                {cap.actionTo && (
                  <button
                    type="button"
                    onClick={() => navigate(cap.actionTo)}
                    className="mt-5 inline-flex w-fit cursor-pointer items-center gap-1.5 text-sm font-bold text-blue-600 transition hover:text-blue-800"
                  >
                    {cap.actionLabel}
                    <ArrowRight size={15} />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default FeaturesSection;
