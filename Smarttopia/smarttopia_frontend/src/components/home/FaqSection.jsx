import { useState } from "react";
import { Link } from "react-router-dom";
import { PAGES } from "../../pages/info/pagesContent";
import { ArrowRight, ChevronDown, HelpCircle } from "lucide-react";

// Reuse the same questions from the Help Centre
const FAQS = PAGES["/help"].sections.slice(0, 5);

function FaqSection() {
  const [openIndex, setOpenIndex] = useState(0);

  const toggleItem = (index) => {
    setOpenIndex((prev) => (prev === index ? null : index));
  };

  return (
    <section
      className="border-t border-slate-200/80 bg-slate-50 px-5 py-16 sm:px-8 lg:px-12 lg:py-24"
      id="faq"
    >
      <div className="mx-auto max-w-4xl">
        {/* Heading */}
        <div className="mb-12 text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-4 py-1.5 text-xs font-extrabold tracking-widest text-blue-700 uppercase">
            <HelpCircle size={14} />
            Help Centre
          </span>

          <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
            Frequently asked{" "}
            <span className="text-blue-600">questions</span>
          </h2>

          <p className="mx-auto mt-3.5 max-w-xl text-base leading-7 text-slate-600">
            Find answers to common questions about Smarttopia, our courses,
            certificates, and your learning journey.
          </p>
        </div>

        {/* FAQ list */}
        <div className="space-y-3.5">
          {FAQS.map((item, index) => {
            const isOpen = openIndex === index;
            return (
              <div
                key={item.heading}
                className={`overflow-hidden rounded-2xl border bg-white transition-all duration-200 ${
                  isOpen
                    ? "border-blue-300 shadow-lg shadow-blue-950/5"
                    : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleItem(index)}
                  aria-expanded={isOpen}
                  className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left sm:px-6 sm:py-5"
                >
                  <span className="flex items-center gap-3.5">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold transition-colors ${
                        isOpen
                          ? "bg-blue-600 text-white"
                          : "bg-slate-100 text-blue-700"
                      }`}
                    >
                      {String(index + 1).padStart(2, "0")}
                    </span>

                    <span className="text-sm font-bold text-slate-900 sm:text-base">
                      {item.heading}
                    </span>
                  </span>

                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition-transform duration-200 ${
                      isOpen ? "rotate-180 bg-blue-50 text-blue-600" : ""
                    }`}
                  >
                    <ChevronDown size={18} />
                  </span>
                </button>

                {isOpen && (
                  <div className="border-t border-slate-100 px-5 pb-5 pt-3.5 sm:px-6 sm:pl-[4.25rem]">
                    <p className="text-sm leading-7 text-slate-600 sm:text-base">
                      {item.text}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Help Centre link */}
        <div className="mt-10 text-center">
          <p className="mb-4 text-sm text-slate-600">
            Still have questions? We&apos;re here to help.
          </p>

          <Link
            to="/help"
            className="inline-flex items-center gap-2.5 rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-bold text-white shadow-md shadow-blue-600/20 transition-all duration-200 hover:-translate-y-0.5 hover:bg-blue-700"
          >
            See All Questions
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </section>
  );
}

export default FaqSection;
