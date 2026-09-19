import SectionHeading from "@/app/(root)/components/section-heading";
import { steps } from "@/app/(root)/data/landing";

export default function HowItWorksSection() {
  return (
    <section id="how-it-works">
      <SectionHeading
        eyebrow="the cascade"
        title="Six questions, each asked only about what the last one missed"
        body="Every stage narrows the problem for the next, and the whole pass repeats until a round learns nothing new."
      />
      {/* Numbered because this genuinely is a sequence: step four cannot run
          before step two has produced a name to search lyrics for. */}
      <ol className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
        {steps.map((step, index) => (
          <li key={step.title} className="flex gap-3">
            <span
              aria-hidden
              className="text-measured tnum mt-0.5 text-sm font-semibold"
            >
              {String(index + 1).padStart(2, "0")}
            </span>
            <div>
              <h3 className="flex items-center gap-2 font-medium">
                <step.icon
                  aria-hidden
                  className="text-muted-foreground size-4"
                />
                {step.title}
              </h3>
              <p className="text-muted-foreground mt-1 text-sm">{step.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
