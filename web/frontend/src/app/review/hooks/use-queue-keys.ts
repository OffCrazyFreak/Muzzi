"use client";

import { useEffect } from "react";

interface IQueueKeys {
  onPrevious: () => void;
  onNext: () => void;
  onAnswer: (hint: string) => void;
  /** The quick answers for this queue, in the order their number keys map. */
  quick: { label: string; hint: string }[];
}

/** Move and answer without the mouse.
 *
 * j and k as well as the arrows, because anyone working a queue of a hundred
 * rows already has their hand there. Number keys answer, in the same order the
 * buttons appear, so the button row doubles as the legend.
 *
 * Nothing fires while a text field has focus: the hint box takes the whole
 * answer grammar, and `n` is a letter in it before it is a shortcut.
 */
export function useQueueKeys({
  onPrevious,
  onNext,
  onAnswer,
  quick,
}: IQueueKeys) {
  useEffect(() => {
    function handle(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      if (event.key === "j" || event.key === "ArrowDown") {
        event.preventDefault();
        onNext();
        return;
      }
      if (event.key === "k" || event.key === "ArrowUp") {
        event.preventDefault();
        onPrevious();
        return;
      }
      const index = Number(event.key) - 1;
      if (Number.isInteger(index) && index >= 0 && index < quick.length) {
        event.preventDefault();
        onAnswer(quick[index].hint);
      }
    }

    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, [onPrevious, onNext, onAnswer, quick]);
}
