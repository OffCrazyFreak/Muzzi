"use client";

import type { ReviewRow } from "@/lib/api/types";

interface IMeasuredStripProps {
  row: ReviewRow;
}

/** The values the waveform produced, kept visually apart from the claimed ones.
 *
 * These are the only figures on the card that cannot be wrong about which file
 * they describe: the pipeline measured them from this audio rather than
 * looking them up. That is why they are written in the measured colour and the
 * proposed name above is not, and why the card shows them even on a row where
 * nothing at all was identified.
 */
export default function MeasuredStrip({ row }: IMeasuredStripProps) {
  const items = [
    row.bpm ? { label: "BPM", value: row.bpm.toFixed(1) } : null,
    row.key ? { label: "key", value: row.key } : null,
    row.quality ? { label: "quality", value: row.quality } : null,
    row.intro_secs
      ? { label: "intro", value: `${row.intro_secs.toFixed(2)}s` }
      : null,
    row.intro_group ? { label: "group", value: `#${row.intro_group}` } : null,
  ].filter((item) => item !== null);

  if (items.length === 0) return null;

  return (
    <dl className="flex flex-wrap gap-x-4 gap-y-1">
      {items.map((item) => (
        <div key={item.label} className="flex items-baseline gap-1.5">
          <dt className="text-muted-foreground text-[0.6875rem] tracking-wide uppercase">
            {item.label}
          </dt>
          <dd className="tnum text-measured text-sm font-medium">
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
