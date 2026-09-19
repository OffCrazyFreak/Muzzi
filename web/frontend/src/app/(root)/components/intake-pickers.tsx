"use client";

import { FolderOpen, Upload } from "lucide-react";
import { useRef } from "react";

import { MAX_TRACKS } from "@/app/(root)/utils/intake";
import { Button } from "@/components/ui/button";

interface IIntakePickersProps {
  onFiles: (list: FileList | null) => void;
}

/** The two things a text field cannot be.
 *
 * `webkitdirectory` has to live on a real file input, so folder picking is its
 * own button rather than something the paste field could absorb.
 */
export default function IntakePickers({ onFiles }: IIntakePickersProps) {
  const files = useRef<HTMLInputElement>(null);
  const folder = useRef<HTMLInputElement>(null);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        variant="outline"
        size="sm"
        onClick={() => files.current?.click()}
      >
        <Upload aria-hidden /> Choose files
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={() => folder.current?.click()}
      >
        <FolderOpen aria-hidden /> Choose a folder
      </Button>
      <span className="text-muted-foreground text-xs">
        up to {MAX_TRACKS} tracks at a time
      </span>

      <input
        ref={files}
        type="file"
        multiple
        accept="audio/*"
        className="sr-only"
        onChange={(event) => onFiles(event.target.files)}
      />
      <input
        ref={folder}
        type="file"
        multiple
        className="sr-only"
        // Not React props, so they are spread the way the DOM expects them.
        {...{ webkitdirectory: "", directory: "" }}
        onChange={(event) => onFiles(event.target.files)}
      />
    </div>
  );
}
