"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { REVIEW_QUERY_KEYS } from "@/lib/api/review/keys";
import {
  getEvidence,
  getQueue,
  parseHint,
  saveAnswers,
  undoLast,
} from "@/lib/api/review/queries";
import type { IAnswer } from "@/lib/api/types";

export function useReviewQueue({ enabled = true } = {}) {
  return useQuery({
    queryKey: REVIEW_QUERY_KEYS.queue,
    queryFn: getQueue,
    enabled,
    // The queue only changes when a stage runs or you answer something, and
    // both invalidate it explicitly. Refetching on focus would reorder rows
    // under the cursor mid-decision.
    refetchOnWindowFocus: false,
  });
}

export function useEvidence(path: string | null) {
  return useQuery({
    queryKey: REVIEW_QUERY_KEYS.evidence(path ?? ""),
    queryFn: () => getEvidence(path as string),
    enabled: Boolean(path),
    staleTime: 5 * 60 * 1000,
  });
}

/** How review.py will read what you typed, shown before it is saved.
 *
 * Issue #63 is why this exists: a bare word became a title at confidence 1.0
 * and 28 tracks shipped as `Adele - redownload` with nobody asked to look.
 */
export function useParsedHint(hint: string) {
  return useQuery({
    queryKey: REVIEW_QUERY_KEYS.parse(hint),
    queryFn: () => parseHint(hint),
    enabled: hint.trim().length > 0,
    staleTime: Infinity,
  });
}

export function useSaveAnswers() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (answers: IAnswer[]) => saveAnswers(answers),
    onSuccess: (result, answers) => {
      const n = answers.length;
      toast.success(n === 1 ? "Answer saved" : `${n} answers saved`, {
        description: `hints.tsv now holds ${result.total} answers.`,
      });
      queryClient.invalidateQueries({ queryKey: REVIEW_QUERY_KEYS.all });
    },
    onError: (error) => {
      toast.error("Could not save", {
        description:
          error instanceof Error
            ? error.message
            : "The pipeline did not answer.",
      });
    },
  });
}

export function useUndo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: undoLast,
    onSuccess: (result) => {
      toast.success(
        result.undone === 1
          ? "Answer taken back"
          : `${result.undone} answers taken back`,
        { description: `hints.tsv now holds ${result.total} answers.` },
      );
      queryClient.invalidateQueries({ queryKey: REVIEW_QUERY_KEYS.all });
    },
    onError: (error) => {
      toast.error("Nothing to undo", {
        description:
          error instanceof Error ? error.message : "No batch was found.",
      });
    },
  });
}
