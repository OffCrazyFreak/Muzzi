"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo, useState } from "react";

import type { ReviewGroup, ReviewRow } from "@/lib/api/types";

/** Which queue, which track, and which rows are ticked.
 *
 * Lifted out of the screen because three pieces of state that change together
 * are one concern: switching queue has to clear the selection and the cursor,
 * and answering has to advance the cursor and clear the selection. Leaving
 * that inline is how one of the three gets forgotten.
 *
 * Queue and track live in the URL rather than in state. That is what makes the
 * command palette able to jump straight to a track, the back button behave,
 * and a link to one row worth sending to yourself.
 */
export function useReviewSelection(groups: ReviewGroup[]) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const groupKey = params.get("queue");
  const activeFile = params.get("file");
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const navigate = useCallback(
    (next: { queue?: string | null; file?: string | null }) => {
      const query = new URLSearchParams(params.toString());
      for (const [key, value] of Object.entries(next)) {
        if (value) query.set(key, value);
        else query.delete(key);
      }
      // Replace, not push: moving down a queue of a hundred rows should not
      // put a hundred entries in the back stack.
      router.replace(`${pathname}?${query}`, { scroll: false });
    },
    [router, pathname, params],
  );

  // Falls through to the first queue that has anything in it. Landing on an
  // empty tab reads as "nothing to do" when there are a hundred rows next door.
  const active = useMemo(
    () =>
      groups.find((group) => group.key === groupKey) ??
      groups.find((group) => group.count > 0) ??
      groups[0],
    [groups, groupKey],
  );

  const rows: ReviewRow[] = useMemo(() => active?.rows ?? [], [active]);
  const index = Math.max(
    0,
    rows.findIndex((row) => row.file === activeFile),
  );

  const setActiveFile = useCallback(
    (file: string) => navigate({ file }),
    [navigate],
  );

  const move = useCallback(
    (delta: number) => {
      if (rows.length === 0) return;
      const next = Math.min(Math.max(index + delta, 0), rows.length - 1);
      navigate({ file: rows[next].file });
    },
    [rows, index, navigate],
  );

  const chooseGroup = useCallback(
    (key: string) => {
      navigate({ queue: key, file: null });
      setSelected(new Set());
    },
    [navigate],
  );

  const toggle = useCallback((file: string) => {
    setSelected((previous) => {
      const next = new Set(previous);
      if (next.has(file)) next.delete(file);
      else next.add(file);
      return next;
    });
  }, []);

  const selectAll = useCallback(
    (all: boolean) =>
      setSelected(all ? new Set(rows.map((row) => row.file)) : new Set()),
    [rows],
  );

  return {
    active,
    rows,
    index,
    // A track is "opened" only when the URL names one. On a wide screen the
    // card is always shown anyway; on a phone this is what raises the sheet,
    // so defaulting to the first row must not raise it unasked.
    opened: Boolean(activeFile),
    close: () => navigate({ file: null }),
    row: rows[index],
    selected,
    setActiveFile,
    chooseGroup,
    move,
    toggle,
    selectAll,
    clearSelection: () => setSelected(new Set()),
  };
}
