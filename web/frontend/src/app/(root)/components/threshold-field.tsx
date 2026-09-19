"use client";

import { useState } from "react";

import ThresholdChart from "@/app/(root)/components/threshold-chart";
import { Label } from "@/components/ui/label";
import { useThresholdPreview } from "@/lib/api/jobs/hooks";

/** The auto-accept bar, and what moving it costs.
 *
 * Today you set 0.90, run the pipeline, and find out afterwards how many rows
 * you gave yourself. The counts come out of the last run's review.json, so
 * this costs nothing and runs nothing.
 */
export default function ThresholdField() {
  const [auto, setAuto] = useState(0.9);
  const { data } = useThresholdPreview(auto);

  return (
    <fieldset className="space-y-2">
      <legend className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
        Auto-accept bar
      </legend>
      <p className="text-muted-foreground text-xs">
        Above this, nobody is asked and the tags are written.
      </p>

      {data ? <ThresholdChart preview={data} auto={auto} /> : null}

      <div className="flex items-center gap-3">
        <Label htmlFor="auto-thresh" className="sr-only">
          Auto-accept threshold
        </Label>
        <input
          id="auto-thresh"
          type="range"
          min={0.5}
          max={0.99}
          step={0.01}
          value={auto}
          onChange={(event) => setAuto(Number(event.target.value))}
          className="accent-primary flex-1"
        />
        <span className="tnum w-12 text-right text-sm">{auto.toFixed(2)}</span>
      </div>

      {data ? (
        <p className="text-muted-foreground text-xs" aria-live="polite">
          <span className="tnum text-agree">{data.now.auto}</span> auto,{" "}
          <span className="tnum text-foreground">{data.now.review}</span> to
          review, <span className="tnum text-dissent">{data.now.suspect}</span>{" "}
          with no identity tags.
        </p>
      ) : null}
    </fieldset>
  );
}
