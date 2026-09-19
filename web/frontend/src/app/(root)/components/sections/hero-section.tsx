import Link from "next/link";

import HeroInput from "@/app/(root)/components/hero-input";

import { Button } from "@/components/ui/button";

/** The hero is a thesis, and Muzzi's thesis is the transformation.
 *
 * So the hero is the transformation itself, shown on a real filename from the
 * library this was built for, rather than a headline claiming it happened. The
 * left column is what you have and the right is what you get, and the fields
 * on the right are coloured by where they came from: measured from the
 * waveform, or confirmed against catalogues.
 */
export default function HeroSection() {
  return (
    <section className="grid items-center gap-8 py-10 lg:grid-cols-[1.1fr_1fr] lg:py-16">
      <div>
        <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
          Correct metadata, <span className="text-measured">inside</span> your
          music files.
        </h1>
        <p className="text-muted-foreground mt-4 max-w-xl text-lg text-pretty">
          Muzzi identifies your music against ten catalogues, measures the audio
          itself, and writes the result into copies of your files. When the
          sources disagree it asks you, and shows what each one said.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild size="lg">
            <Link href="/review">Open the review queue</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <a href="#how-it-works">See how it works</a>
          </Button>
        </div>
        <p className="text-muted-foreground mt-3 text-sm">
          Local-first and open source. Your source folders are never written to.
        </p>
      </div>

      <div className="space-y-4">
        <HeroInput />
        <div className="bg-card rounded-lg border p-4 shadow-sm">
          <p className="text-muted-foreground font-mono text-xs">
            what you have
          </p>
          <p className="mt-1 font-mono text-sm break-anywhere">
            02. kendi - nadimak..m4a
          </p>

          <div
            aria-hidden
            className="text-muted-foreground my-3 text-center text-xs"
          >
            ↓
          </div>

          <p className="text-muted-foreground font-mono text-xs">
            what you get
          </p>
          <p className="mt-1 font-mono text-sm break-anywhere">
            Kendi - Nadimak [144 BPM].m4a
          </p>

          <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 border-t pt-3 text-sm">
            {[
              { label: "artist", value: "Kendi", tone: "agree" },
              { label: "title", value: "Nadimak", tone: "agree" },
              { label: "bpm", value: "144.0", tone: "measured" },
              { label: "key", value: "8A", tone: "measured" },
              { label: "cutoff", value: "20.1 kHz", tone: "measured" },
              { label: "lyrics", value: "synced", tone: "agree" },
            ].map((item) => (
              <div key={item.label} className="flex items-baseline gap-2">
                <dt className="text-muted-foreground w-14 shrink-0 text-[0.6875rem] tracking-wide uppercase">
                  {item.label}
                </dt>
                <dd
                  className={
                    item.tone === "measured"
                      ? "tnum text-measured font-medium"
                      : "text-foreground font-medium"
                  }
                >
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
          <p className="text-muted-foreground mt-3 text-xs">
            <span className="text-measured">Teal</span> values were measured
            from the audio. The rest were confirmed against catalogues that
            agreed.
          </p>
        </div>
      </div>
    </section>
  );
}
