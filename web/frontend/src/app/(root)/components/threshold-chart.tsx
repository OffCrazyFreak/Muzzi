"use client";

import { Bar, BarChart, Cell, ReferenceLine, XAxis } from "recharts";

import { ChartContainer, type ChartConfig } from "@/components/ui/chart";
import type { ThresholdPreview } from "@/lib/api/types";

interface IThresholdChartProps {
  preview: ThresholdPreview;
  auto: number;
}

const CONFIG = {
  tracks: { label: "Tracks", color: "var(--color-measured)" },
} satisfies ChartConfig;

/** Where your library actually sits, with the bar drawn across it.
 *
 * Two sampled thresholds tell you what moving the bar costs at two points.
 * The distribution tells you where the cliff is, which is the question being
 * asked. Measured here: 1653 of 1723 tracks sit above 0.95, so moving the bar
 * between 0.90 and 0.95 is the only move that changes anything at all.
 *
 * Bars right of the bar are shaded as auto-accepted, so the split is a shape
 * rather than two numbers to subtract.
 */
export default function ThresholdChart({
  preview,
  auto,
}: IThresholdChartProps) {
  const buckets = preview.histogram ?? [];
  const data = buckets.map((count, index) => ({
    from: index / buckets.length,
    tracks: count,
  }));

  return (
    <ChartContainer config={CONFIG} className="h-28 w-full">
      <BarChart data={data} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
        <XAxis
          dataKey="from"
          tickLine={false}
          axisLine={false}
          tickFormatter={(value: number) => value.toFixed(1)}
          ticks={[0, 0.25, 0.5, 0.75]}
          className="text-[0.625rem]"
        />
        <Bar dataKey="tracks" radius={2}>
          {data.map((entry) => (
            <Cell
              key={entry.from}
              fill={
                entry.from >= auto
                  ? "var(--color-agree)"
                  : "var(--color-claimed)"
              }
            />
          ))}
        </Bar>
        <ReferenceLine
          x={data.find((entry) => entry.from >= auto)?.from}
          stroke="var(--color-dissent)"
          strokeWidth={2}
        />
      </BarChart>
    </ChartContainer>
  );
}
