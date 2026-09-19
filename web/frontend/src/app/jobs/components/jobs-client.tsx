"use client";

import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useJobs } from "@/lib/api/jobs/hooks";
import { cn } from "@/lib/utils";

const TONE: Record<string, string> = {
  done: "border-agree/40 text-agree",
  failed: "border-dissent/40 text-dissent",
  interrupted: "border-dissent/40 text-dissent",
};

export default function JobsClient() {
  const { data, isLoading } = useJobs();

  if (isLoading) return <Skeleton className="h-32 w-full" />;
  if (!data || data.jobs.length === 0) {
    return (
      <p className="text-muted-foreground rounded-md border border-dashed p-8 text-center text-sm">
        No runs yet. Start one from the front page.
      </p>
    );
  }

  return (
    <ul className="divide-y rounded-md border">
      {data.jobs.map((job) => {
        const minutes = job.ended_at
          ? Math.round((job.ended_at - job.started_at) / 60)
          : null;
        return (
          <li key={job.id} className="flex flex-wrap items-center gap-3 p-3">
            <Link
              href={`/jobs/${job.id}`}
              className="hover:text-primary font-mono text-sm underline-offset-2 hover:underline"
            >
              {job.id}
            </Link>
            <Badge variant="outline" className={cn(TONE[job.state])}>
              {job.state}
            </Badge>
            {minutes !== null ? (
              <span className="tnum text-muted-foreground text-xs">
                {minutes} min
              </span>
            ) : null}
            <span className="text-muted-foreground truncate text-xs">
              {JSON.parse(job.roots).join(", ") || "input/"}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
