"use client";

import { Music } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import IntakePickers from "@/app/(root)/components/intake-pickers";
import OptionsPanel from "@/app/(root)/components/options-panel";
import { useFileIntake } from "@/app/(root)/hooks/use-file-intake";
import { detect } from "@/app/(root)/utils/intake";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useStartJob } from "@/lib/api/jobs/hooks";
import { cn } from "@/lib/utils";

const HINT: Record<string, string> = {
  url: "Recognised {service}.",
  path: "A folder on this machine. Read-only.",
  search: "Will be searched as artist and title.",
};

/** One field that works out what you gave it, and the whole panel is a drop
 *  target. No mode to pick wrong.
 */
export default function HeroInput() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [options, setOptions] = useState<Record<string, boolean>>({});
  const [preset, setPreset] = useState("everything");
  const { files, dragging, accept, dropHandlers } = useFileIntake();
  const start = useStartJob();

  const intake = detect(value);

  function go() {
    if (intake.kind === "path") {
      start.mutate(
        { roots: [intake.path], options },
        { onSuccess: (job) => router.push(`/jobs/${job.id}`) },
      );
      return;
    }
    // Deliberately not pretending. Fetching a link and uploading both need
    // intake the backend does not have yet, and a button that looks like it
    // works and does nothing is worse than one that says so.
    toast.info("Not built yet", {
      description:
        "Fetching a link and uploading are the next piece of work. A folder path on this machine runs today.",
    });
  }

  return (
    <div
      {...dropHandlers}
      className={cn(
        "bg-card rounded-lg border p-4 transition-colors",
        dragging && "border-primary bg-accent",
      )}
    >
      <label htmlFor="intake" className="text-sm font-medium">
        Paste a link, or drop your music here
      </label>

      <div className="mt-2 flex gap-2">
        <Input
          id="intake"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => event.key === "Enter" && go()}
          placeholder="https://youtu.be/... or /media/you/Music"
          autoComplete="off"
          spellCheck={false}
        />
        <Button
          onClick={go}
          disabled={intake.kind === "empty" || start.isPending}
        >
          {start.isPending ? "Starting…" : "Go"}
        </Button>
      </div>

      <p
        className="text-muted-foreground mt-1.5 h-4 text-xs"
        aria-live="polite"
      >
        {intake.kind !== "empty"
          ? HINT[intake.kind].replace(
              "{service}",
              intake.kind === "url" ? intake.service : "",
            )
          : null}
      </p>

      <div className="mt-3">
        <IntakePickers onFiles={accept} />
      </div>

      {files.length > 0 ? (
        <p className="text-measured mt-2 flex items-center gap-1.5 text-xs">
          <Music aria-hidden className="size-3.5" />
          <span className="tnum">{files.length}</span> tracks selected
        </p>
      ) : null}

      <div className="mt-3 border-t pt-1">
        <OptionsPanel
          value={options}
          onChange={setOptions}
          preset={preset}
          onPreset={setPreset}
        />
      </div>
    </div>
  );
}
