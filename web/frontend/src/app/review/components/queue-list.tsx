"use client";

import { confidenceTone, formatConfidence } from "@/app/review/utils/format";
import { Checkbox } from "@/components/ui/checkbox";
import type { ReviewRow } from "@/lib/api/types";
import { cn } from "@/lib/utils";

interface IQueueListProps {
  rows: ReviewRow[];
  groupKey: string;
  activeFile: string | null;
  selected: Set<string>;
  onSelect: (file: string) => void;
  onToggle: (file: string) => void;
}

/** The whole queue, always on screen.
 *
 * Not a mode you switch into. The reason the spreadsheets were tiring is that
 * you could see the list or the detail and never both, so every decision cost
 * a round trip. Here the list stays, the detail is beside it, and picking any
 * track is one click from anywhere in the queue.
 *
 * Dense on purpose: confidence, name and the answer already given, in one
 * line each, so a hundred rows are a scroll rather than a search.
 */
export default function QueueList({
  rows,
  groupKey,
  activeFile,
  selected,
  onSelect,
  onToggle,
}: IQueueListProps) {
  return (
    <ul className="divide-y">
      {rows.map((row) => {
        const active = row.file === activeFile;
        return (
          <li key={row.file}>
            <div
              className={cn(
                "hover:bg-accent/60 flex items-center gap-2 px-2 py-1.5",
                active && "bg-accent",
              )}
            >
              <Checkbox
                checked={selected.has(row.file)}
                onCheckedChange={() => onToggle(row.file)}
                aria-label={`Select ${row.file}`}
              />
              <button
                type="button"
                onClick={() => onSelect(row.file)}
                aria-current={active ? "true" : undefined}
                className="min-w-0 flex-1 text-left"
              >
                <span className="flex items-baseline gap-2">
                  <span
                    className={cn(
                      "tnum w-9 shrink-0 text-xs",
                      confidenceTone(row.confidence),
                    )}
                  >
                    {formatConfidence(row.confidence)}
                  </span>
                  <span className="truncate font-mono text-xs">{row.file}</span>
                </span>
                <span className="text-muted-foreground mt-0.5 flex items-baseline gap-2 pl-11 text-[0.6875rem]">
                  <span className="truncate">
                    {row.proposed_artist
                      ? `${row.proposed_artist} - ${row.proposed_title}`
                      : "nothing proposed"}
                  </span>
                  {groupKey === "intro" && row.intro_secs ? (
                    <span className="tnum text-measured shrink-0">
                      {row.intro_secs.toFixed(2)}s
                    </span>
                  ) : null}
                  {row.answered ? (
                    <span className="text-agree shrink-0 font-mono">
                      {row.answered}
                    </span>
                  ) : null}
                </span>
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
