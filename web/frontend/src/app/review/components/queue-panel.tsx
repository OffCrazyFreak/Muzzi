"use client";

import QueueList from "@/app/review/components/queue-list";
import type { IQuickAnswer } from "@/app/review/utils/quick-answers";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import type { ReviewRow } from "@/lib/api/types";

interface IQueuePanelProps {
  rows: ReviewRow[];
  groupKey: string;
  activeFile: string | null;
  selected: Set<string>;
  quick: IQuickAnswer[];
  saving: boolean;
  onSelect: (file: string) => void;
  onToggle: (file: string) => void;
  onSelectAll: (all: boolean) => void;
  onBulk: (hint: string) => void;
}

/** The list, and the bar that acts on a selection of it.
 *
 * The bar only appears once something is ticked, because a row of disabled
 * buttons above every queue is a permanent reminder of an action you are not
 * taking. Only the first two quick answers are offered in bulk: a bulk action
 * you cannot read off the button is how three hundred considered answers get
 * overwritten in one click.
 */
export default function QueuePanel({
  rows,
  groupKey,
  activeFile,
  selected,
  quick,
  saving,
  onSelect,
  onToggle,
  onSelectAll,
  onBulk,
}: IQueuePanelProps) {
  const allSelected = rows.length > 0 && selected.size === rows.length;

  return (
    <aside className="bg-card flex max-h-[78vh] flex-col overflow-hidden rounded-lg border">
      <div className="flex items-center gap-2 border-b px-2 py-1.5">
        <Checkbox
          checked={allSelected}
          aria-label="Select every row"
          onCheckedChange={(checked) => onSelectAll(Boolean(checked))}
        />
        <span className="tnum text-muted-foreground text-xs" aria-live="polite">
          {selected.size > 0
            ? `${selected.size} selected`
            : `${rows.length} rows`}
        </span>
        {selected.size > 0
          ? quick.slice(0, 2).map((action) => (
              <Button
                key={action.hint}
                type="button"
                size="sm"
                variant="outline"
                className="h-7 px-2 text-xs"
                disabled={saving}
                onClick={() => onBulk(action.hint)}
              >
                {action.label}
              </Button>
            ))
          : null}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <QueueList
          rows={rows}
          groupKey={groupKey}
          activeFile={activeFile}
          selected={selected}
          onSelect={onSelect}
          onToggle={onToggle}
        />
      </div>
    </aside>
  );
}
