"use client";

import { CheckCircle2, CircleDashed, Loader2, XCircle } from "lucide-react";

import { useJobStream } from "@/app/jobs/[id]/hooks/use-job-stream";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface IJobClientProps {
  jobId: string;
}

const ICON = {
  running: Loader2,
  done: CheckCircle2,
  failed: XCircle,
} as const;

export default function JobClient({ jobId }: IJobClientProps) {
  const { stages, lines, finished } = useJobStream(jobId);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <span className="font-mono text-sm">{jobId}</span>
        {finished ? (
          <Badge
            variant="outline"
            className={cn(
              finished.state === "done"
                ? "border-agree/40 text-agree"
                : "border-dissent/40 text-dissent",
            )}
          >
            {finished.state} in {Math.round(finished.seconds / 60)} min
          </Badge>
        ) : (
          <Badge variant="secondary">running</Badge>
        )}
      </div>

      <ol className="space-y-1">
        {stages.length === 0 ? (
          <li className="text-muted-foreground flex items-center gap-2 text-sm">
            <CircleDashed aria-hidden className="size-4" />
            Waiting for the first stage.
          </li>
        ) : null}
        {stages.map((stage) => {
          const Icon = ICON[stage.state];
          return (
            <li key={stage.stage} className="flex items-center gap-2 text-sm">
              <Icon
                aria-hidden
                className={cn(
                  "size-4",
                  stage.state === "running" && "text-measured animate-spin",
                  stage.state === "done" && "text-agree",
                  stage.state === "failed" && "text-dissent",
                )}
              />
              <span className="font-mono">{stage.stage}</span>
              {stage.seconds !== undefined ? (
                <span className="tnum text-muted-foreground text-xs">
                  {stage.seconds}s
                </span>
              ) : null}
              {stage.state === "failed" ? (
                <span className="text-dissent text-xs">
                  failed, the run carried on
                </span>
              ) : null}
            </li>
          );
        })}
      </ol>

      <details className="rounded-md border">
        <summary className="cursor-pointer px-3 py-2 text-sm">
          Output ({lines.length} lines kept)
        </summary>
        <pre className="bg-muted max-h-96 overflow-auto p-3 font-mono text-xs">
          {lines.join("\n")}
        </pre>
      </details>

      <p className="text-muted-foreground text-xs">
        Closing this tab does not stop the run. The whole log is on disk and
        this page replays it from the beginning when you come back.
      </p>
    </div>
  );
}
