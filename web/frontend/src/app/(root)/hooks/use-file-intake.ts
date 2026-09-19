"use client";

import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";

import { takeAudio } from "@/app/(root)/utils/intake";

/** Files arriving by drop or by picker, filtered and counted honestly.
 *
 * The drag counter is not fussiness: dragging over a child fires `dragleave`
 * on the parent, so a boolean flickers the whole panel while the pointer
 * moves. Counting enter and leave is the only thing that holds still.
 */
export function useFileIntake() {
  const [files, setFiles] = useState<File[]>([]);
  const [dragging, setDragging] = useState(false);
  const depth = useRef(0);

  const accept = useCallback((list: FileList | null) => {
    if (!list) return;
    const { taken, skippedNonAudio, overflow } = takeAudio(Array.from(list));
    setFiles(taken);

    if (taken.length === 0) {
      toast.error("No audio in that", {
        description: "Muzzi reads mp3, m4a, flac, opus, ogg and wav.",
      });
      return;
    }
    // Said out loud rather than truncated silently. A job that quietly does
    // the first fifty of two hundred is a job that looks finished.
    const notes = [
      overflow > 0 ? `${overflow} more left for a later run` : null,
      skippedNonAudio > 0 ? `${skippedNonAudio} non-audio files ignored` : null,
    ].filter(Boolean);
    toast.success(`${taken.length} tracks ready`, {
      description: notes.length > 0 ? notes.join(", ") : undefined,
    });
  }, []);

  const dropHandlers = {
    onDragEnter: (event: React.DragEvent) => {
      event.preventDefault();
      depth.current += 1;
      setDragging(true);
    },
    onDragOver: (event: React.DragEvent) => event.preventDefault(),
    onDragLeave: () => {
      depth.current -= 1;
      if (depth.current <= 0) setDragging(false);
    },
    onDrop: (event: React.DragEvent) => {
      event.preventDefault();
      depth.current = 0;
      setDragging(false);
      accept(event.dataTransfer.files);
    },
  };

  return { files, dragging, accept, dropHandlers };
}
