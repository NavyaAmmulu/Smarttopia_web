import React from "react";
import { useNavigate } from "react-router-dom";

import {
  BookOpen,
  Award,
  BriefcaseBusiness,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";

function LearningOptions() {
  const navigate = useNavigate();

  return (
    <section
      id="learning-options"
      className="border-y border-slate-200/80 bg-slate-50 px-5 py-16 sm:px-8 lg:px-12 lg:py-24"
    >
      <div className="mx-auto max-w-7xl">
        {/* Heading */}
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <span className="inline-flex rounded-full border border-blue-100 bg-blue-50 px-4 py-1.5 text-xs font-extrabold tracking-widest text-blue-700 uppercase">
            Flexible Ways to Learn
          </span>

          <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
            Choose your{" "}
            <span className="text-blue-600">learning path</span>
          </h2>

          <p className="mx-auto mt-3.5 max-w-xl text-base leading-7 text-slate-600">
            Start with a single course or unlock broader career-focused programs
            designed for sustained growth.
          </p>
        </div>

        {/* Learning Cards */}
        <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-3">
          {/* Individual Courses */}
          <article className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-7 shadow-xs transition-all duration-300 hover:-translate-y-1.5 hover:border-blue-300 hover:shadow-xl">
            <span className="w-fit rounded-full bg-blue-50 px-3.5 py-1 text-[11px] font-extrabold tracking-wider text-blue-700 uppercase">
              Start Small
            </span>

            <div className="mt-6 flex h-13 w-13 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-md shadow-blue-600/20 transition-transform duration-300 group-hover:scale-105">
              <BookOpen size={26} />
            </div>

            <h3 className="mt-5 text-2xl font-extrabold text-slate-900">
              Individual Courses
            </h3>

            <p className="mt-3 text-sm leading-6 text-slate-600">
              Focus on one subject, build a specific skill, and learn at your
              own pace.
            </p>

            <div className="my-6 h-px bg-slate-100" />

            <ul className="flex-1 space-y-3.5">
              <li className="flex items-start gap-2.5 text-sm text-slate-700">
                <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-blue-600" />
                Structured course lessons
              </li>
              <li className="flex items-start gap-2.5 text-sm text-slate-700">
                <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-blue-600" />
                Practical learning activities
              </li>
              <li className="flex items-start gap-2.5 text-sm text-slate-700">
                <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-blue-600" />
                Course completion certificate, where offered
              </li>
            </ul>

            <button
              type="button"
              onClick={() => navigate("/courses")}
              className="mt-8 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-5 py-3.5 text-sm font-bold text-blue-700 transition hover:bg-blue-600 hover:text-white"
            >
              Explore Courses
              <ArrowRight size={16} />
            </button>
          </article>

          {/* Golden Pass */}
          <article className="group relative flex flex-col overflow-hidden rounded-2xl border-2 border-blue-600 bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-950 p-7 text-white shadow-2xl shadow-blue-950/15 transition-all duration-300 hover:-translate-y-1.5">
            <div className="absolute right-0 top-0 rounded-bl-xl bg-amber-400 px-4 py-1.5 text-[11px] font-extrabold tracking-wider text-slate-950 uppercase">
              All Access
            </div>

            <span className="w-fit rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-[11px] font-extrabold tracking-wider text-amber-300 uppercase">
              All-Access Program
            </span>

            <div className="mt-6 flex h-13 w-13 items-center justify-center rounded-2xl bg-amber-400 text-slate-950 shadow-md transition-transform duration-300 group-hover:scale-105">
              <Award size={26} />
            </div>

            <h3 className="mt-5 text-2xl font-extrabold text-white">
              Golden Pass
            </h3>

            <p className="mt-3 text-sm leading-6 text-slate-300">
              Explore Smarttopia&apos;s all-access learning option for learners
              who want to develop skills across multiple domains.
            </p>

            <div className="my-6 h-px bg-white/15" />

            <ul className="flex-1 space-y-3.5">
              <li className="flex items-start gap-2.5 text-sm text-slate-100">
                <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-amber-300" />
                Explore eligible learning programs
              </li>
              <li className="flex items-start gap-2.5 text-sm text-slate-100">
                <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-amber-300" />
                Build skills across technology domains
              </li>
              <li className="flex items-start gap-2.5 text-sm text-slate-100">
                <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-amber-300" />
                Review program access and terms
              </li>
            </ul>

            <button
              type="button"
              onClick={() => navigate("/about")}
              className="mt-8 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-3.5 text-sm font-extrabold text-slate-950 transition hover:bg-amber-300"
            >
              Know More
              <ArrowRight size={16} />
            </button>
          </article>

          {/* ProPacks */}
          <article className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-7 shadow-xs transition-all duration-300 hover:-translate-y-1.5 hover:border-indigo-300 hover:shadow-xl">
            <span className="w-fit rounded-full bg-indigo-50 px-3.5 py-1 text-[11px] font-extrabold tracking-wider text-indigo-700 uppercase">
              Career-Focused
            </span>

            <div className="mt-6 flex h-13 w-13 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-md shadow-indigo-600/20 transition-transform duration-300 group-hover:scale-105">
              <BriefcaseBusiness size={26} />
            </div>

            <h3 className="mt-5 text-2xl font-extrabold text-slate-900">
              ProPacks
            </h3>

            <p className="mt-3 text-sm leading-6 text-slate-600">
              Explore curated combinations such as MBA Lite, Tech Starter, and
              dual-specialization packs.
            </p>

            <div className="my-6 h-px bg-slate-100" />

            <ul className="flex-1 space-y-3.5">
              <li className="flex items-start gap-2.5 text-sm text-slate-700">
                <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-indigo-600" />
                Career-oriented combinations
              </li>
              <li className="flex items-start gap-2.5 text-sm text-slate-700">
                <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-indigo-600" />
                Focused skill development
              </li>
              <li className="flex items-start gap-2.5 text-sm text-slate-700">
                <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-indigo-600" />
                Program-specific benefits
              </li>
            </ul>

            <button
              type="button"
              onClick={() => navigate("/about")}
              className="mt-8 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-5 py-3.5 text-sm font-bold text-indigo-700 transition hover:bg-indigo-600 hover:text-white"
            >
              Explore ProPacks
              <ArrowRight size={16} />
            </button>
          </article>
        </div>

        {/* Note */}
        <p className="mx-auto mt-8 max-w-2xl text-center text-xs leading-6 text-slate-500">
          Program availability, fees, access duration, and certificate
          eligibility may vary. Check individual program details before
          enrolling.
        </p>
      </div>
    </section>
  );
}

export default LearningOptions;
