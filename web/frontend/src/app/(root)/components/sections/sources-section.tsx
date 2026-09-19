import SectionHeading from "@/app/(root)/components/section-heading";
import { sources } from "@/app/(root)/data/landing";

export default function SourcesSection() {
  return (
    <section id="sources">
      <SectionHeading
        eyebrow="who gets asked"
        title="Ten catalogues, and none of them trusted alone"
        body="A source that is down shrinks the count it has to agree against, rather than quietly abstaining into agreement."
      />
      <ul className="flex flex-wrap gap-2">
        {sources.map((source) => (
          <li
            key={source}
            className="text-muted-foreground rounded-md border px-2.5 py-1 font-mono text-xs"
          >
            {source}
          </li>
        ))}
      </ul>
    </section>
  );
}
