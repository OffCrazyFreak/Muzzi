"use client";

import { useCallback, useMemo } from "react";

import QueuePanel from "@/app/review/components/queue-panel";
import QueueTabs from "@/app/review/components/queue-tabs";
import ReviewDetail from "@/app/review/components/review-detail";
import QueueEmpty from "@/app/review/components/queue-empty";
import BackendDown from "@/app/review/components/backend-down";
import { useQueueKeys } from "@/app/review/hooks/use-queue-keys";
import { useReviewSelection } from "@/app/review/hooks/use-review-selection";
import { quickAnswers } from "@/app/review/utils/quick-answers";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useReviewQueue,
  useSaveAnswers,
  useUndo,
} from "@/lib/api/review/hooks";
import type { IAnswer } from "@/lib/api/types";

/** The review screen: the whole queue on the left, the whole track on the
 *  right, and nothing hidden behind a mode.
 *
 * Composition only. Selection lives in a hook, the list and the card are their
 * own components, and this decides what happens when an answer is given.
 */
export default function ReviewClient() {
  const { data, isLoading, isError, error } = useReviewQueue();
  const save = useSaveAnswers();
  const undo = useUndo();

  const groups = useMemo(() => data?.groups ?? [], [data]);
  const queue = useReviewSelection(groups);
  const { active, rows, row, index } = queue;

  const quick = useMemo(
    () => quickAnswers(active?.key ?? "verify", row?.intro_secs),
    [active?.key, row?.intro_secs],
  );

  const answer = useCallback(
    (answers: IAnswer[], advance: boolean) => {
      if (answers.length === 0) return;
      save.mutate(answers);
      // Answering moves you on. A hundred rows is a hundred decisions, and
      // charging a second click for the next one is how an afternoon goes.
      if (advance) queue.move(1);
      queue.clearSelection();
    },
    [save, queue],
  );

  const answerCurrent = useCallback(
    (hint: string) =>
      row
        ? answer([{ file: row.file, hint, path: row.path }], true)
        : undefined,
    [row, answer],
  );

  useQueueKeys({
    onPrevious: () => queue.move(-1),
    onNext: () => queue.move(1),
    onAnswer: answerCurrent,
    quick,
  });

  if (isLoading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-[70vh] w-full" />
      </div>
    );
  }
  if (isError) return <BackendDown error={error} />;
  if (!active) return null;

  return (
    <div className="space-y-3">
      <QueueTabs
        groups={groups}
        activeKey={active.key}
        onChange={queue.chooseGroup}
        onUndo={() => undo.mutate()}
        undoing={undo.isPending}
      />

      {rows.length === 0 ? (
        <QueueEmpty />
      ) : (
        <div className="grid gap-3 lg:grid-cols-[22rem_1fr]">
          <QueuePanel
            rows={rows}
            groupKey={active.key}
            activeFile={row?.file ?? null}
            selected={queue.selected}
            quick={quick}
            saving={save.isPending}
            onSelect={queue.setActiveFile}
            onToggle={queue.toggle}
            onSelectAll={queue.selectAll}
            onBulk={(hint) =>
              answer(
                rows
                  .filter((item) => queue.selected.has(item.file))
                  .map((item) => ({ file: item.file, hint, path: item.path })),
                false,
              )
            }
          />

          {row ? (
            <ReviewDetail
              key={`${row.file}:${row.answered ?? ""}`}
              row={row}
              groupKey={active.key}
              position={index + 1}
              total={rows.length}
              saving={save.isPending}
              quick={quick}
              onAnswer={answerCurrent}
              open={queue.opened}
              onClose={queue.close}
            />
          ) : null}
        </div>
      )}
    </div>
  );
}
