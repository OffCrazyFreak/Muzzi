"use client";

import { cn } from "@/lib/utils";
import type { EvidenceField } from "@/lib/api/types";

interface IAgreementBarProps {
  field: EvidenceField;
}

// Sources that measured the audio or read the file, as opposed to sources that
// looked the name up. The distinction is the pipeline's central one: a value
// derived from the waveform cannot be wrong about which file it describes, and
// a value a tag claimed frequently is.
const LOCAL = new Set(["seed", "filename", "tags", "analysis", "whisper"]);

function sourceTone(source: string) {
  if (source === "human") return "border-agree/40 bg-agree-soft text-agree";
  if (LOCAL.has(source))
    return "border-claimed/30 bg-claimed-soft text-claimed";
  return "border-measured/30 bg-measured-soft text-measured";
}

/** One field, with every value a source gave for it.
 *
 * The point is that consensus and dissent read as a shape before you read any
 * text: one row means everyone agreed, two rows mean they did not, and the
 * chips say who held which. Counting is by family rather than by source
 * because Cover Art Archive is MusicBrainz, so two of them agreeing is one
 * opinion held twice.
 */
export default function AgreementBar({ field }: IAgreementBarProps) {
  return (
    <div className="grid grid-cols-[5.5rem_1fr] gap-x-3 gap-y-1.5 py-2">
      <div className="pt-1 text-xs font-medium tracking-wide text-muted-foreground uppercase">
        {field.field}
      </div>
      <div className="space-y-1.5">
        {field.values.map((value, index) => (
          <div
            key={value.value}
            className={cn(
              "flex flex-wrap items-baseline gap-x-3 gap-y-1 rounded-md px-2 py-1.5",
              field.contested && index === 0 && "bg-agree-soft/60",
              field.contested && index > 0 && "bg-dissent-soft/60",
            )}
          >
            <span className="text-sm font-medium break-anywhere">
              {value.value}
            </span>
            <span className="flex flex-wrap gap-1">
              {value.sources.map((source) => (
                <span
                  key={source}
                  className={cn(
                    "rounded border px-1.5 py-0.5 text-[0.6875rem] leading-none",
                    sourceTone(source),
                  )}
                >
                  {source}
                </span>
              ))}
            </span>
            {field.contested ? (
              <span className="tnum text-[0.6875rem] text-muted-foreground">
                {value.families.length}{" "}
                {value.families.length === 1 ? "family" : "families"}
              </span>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}
