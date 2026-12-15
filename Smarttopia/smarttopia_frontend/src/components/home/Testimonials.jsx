import { Quote, Star } from "lucide-react";
import { TESTIMONIALS } from "../../config/testimonials";

function Testimonials() {
  const validTestimonials = TESTIMONIALS.filter(
    (item) => item?.name?.trim() && item?.quote?.trim()
  );

  // Hide section when there are no non-empty testimonials
  if (validTestimonials.length === 0) return null;

  return (
    <section className="bg-slate-50 px-5 py-16 sm:px-8 lg:px-12 lg:py-24">
      <div className="mx-auto max-w-7xl">
        {/* Section heading */}
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <span className="inline-flex rounded-full border border-blue-100 bg-blue-50 px-4 py-1.5 text-xs font-extrabold tracking-widest text-blue-700 uppercase">
            Student Stories
          </span>

          <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
            What our learners <span className="text-blue-600">say</span>
          </h2>

          <p className="mx-auto mt-3.5 max-w-xl text-base leading-7 text-slate-600">
            Real experiences from learners building skills, growing their
            knowledge, and advancing toward their career goals with Smarttopia.
          </p>
        </div>

        {/* Testimonial cards */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {validTestimonials.map((item) => (
            <figure
              className="group flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-7 shadow-xs transition-all duration-300 hover:-translate-y-1.5 hover:border-blue-200 hover:shadow-xl"
              key={item.name}
            >
              <div className="mb-5 flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition-colors duration-300 group-hover:bg-blue-600 group-hover:text-white">
                  <Quote size={22} />
                </div>

                <div className="flex gap-1 text-amber-400">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star key={star} size={15} fill="currentColor" />
                  ))}
                </div>
              </div>

              <blockquote className="flex-1 text-sm leading-7 text-slate-700 sm:text-base">
                &ldquo;{item.quote}&rdquo;
              </blockquote>

              <figcaption className="mt-6 border-t border-slate-100 pt-5">
                <strong className="block text-base font-extrabold text-slate-900">
                  {item.name}
                </strong>

                {item.course?.trim() && (
                  <span className="mt-1 block text-xs font-semibold text-blue-600">
                    {item.course}
                  </span>
                )}
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

export default Testimonials;
