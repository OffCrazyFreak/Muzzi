import SectionHeading from "@/app/(root)/components/section-heading";

/** The differentiator, so it gets the one worked example on the page.
 *  Real values from the evidence store, not invented ones. */
export default function DecideSection() {
  return (
    <section id="you-decide">
      <SectionHeading
        eyebrow="it asks instead of guessing"
        title="When two sources disagree, you see both"
        body="Most taggers pick a winner and throw the loser away. Muzzi keeps every answer, counts agreement in independent families, and shows you the disagreement that made it ask."
      />
      <div className="bg-card max-w-2xl rounded-lg border p-4">
        <p className="font-mono text-sm">
          Adele - If It Hadn&rsquo;t Been For Love.mp3
        </p>
        <dl className="mt-3 space-y-3 text-sm">
          <div className="grid grid-cols-[4.5rem_1fr] gap-3">
            <dt className="text-muted-foreground text-xs tracking-wide uppercase">
              album
            </dt>
            <dd className="space-y-1.5">
              <p className="bg-agree-soft rounded px-2 py-1">
                21 <span className="text-agree ml-1 text-xs">human</span>
              </p>
              <p className="bg-dissent-soft rounded px-2 py-1">
                Rolling in the Deep{" "}
                <span className="text-dissent ml-1 text-xs">musicbrainz</span>
              </p>
            </dd>
          </div>
          <div className="grid grid-cols-[4.5rem_1fr] gap-3">
            <dt className="text-muted-foreground text-xs tracking-wide uppercase">
              title
            </dt>
            <dd>
              <p className="rounded px-2 py-1">
                If It Hadn&rsquo;t Been for Love{" "}
                <span className="text-muted-foreground ml-1 text-xs">
                  human, local agree
                </span>
              </p>
            </dd>
          </div>
        </dl>
        <p className="text-muted-foreground mt-3 text-xs">
          One row means everyone agreed. Two mean they did not, and you pick.
        </p>
      </div>
    </section>
  );
}
