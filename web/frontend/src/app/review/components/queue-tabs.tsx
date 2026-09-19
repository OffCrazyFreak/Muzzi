"use client";

import { Undo2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { ReviewGroup } from "@/lib/api/types";

interface IQueueTabsProps {
  groups: ReviewGroup[];
  activeKey: string;
  onChange: (key: string) => void;
  onUndo: () => void;
  undoing: boolean;
}

/** The five queues, with their counts, and the one destructive escape hatch.
 *
 * Scrollable rather than truncated: measured at 375px the row is 731px wide,
 * and shortening "Trim and lyric timing" to fit would hide which queue it is.
 */
export default function QueueTabs({
  groups,
  activeKey,
  onChange,
  onUndo,
  undoing,
}: IQueueTabsProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <Tabs
        className="min-w-0 max-w-full overflow-x-auto"
        value={activeKey}
        onValueChange={onChange}
      >
        <TabsList>
          {groups.map((group) => (
            <TabsTrigger
              key={group.key}
              value={group.key}
              // The label and the count are separate elements, so without this
              // the tab announces as "Needs a link0".
              aria-label={`${group.label}, ${group.count} ${
                group.count === 1 ? "row" : "rows"
              }`}
            >
              {group.label}
              <span
                aria-hidden
                className="tnum text-muted-foreground ml-1.5 text-xs"
              >
                {group.count}
              </span>
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <Button
        type="button"
        size="sm"
        variant="ghost"
        onClick={onUndo}
        disabled={undoing}
      >
        <Undo2 aria-hidden /> Undo last
      </Button>
    </div>
  );
}
