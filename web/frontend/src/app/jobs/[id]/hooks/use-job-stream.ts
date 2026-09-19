"use client";

import { useEffect, useState } from "react";

export interface IStageState {
  stage: string;
  state: "running" | "done" | "failed";
  seconds?: number;
}

export interface IJobStream {
  stages: IStageState[];
  lines: string[];
  finished: { state: string; exit_code: number | null; seconds: number } | null;
}

/** Follow a run over SSE.
 *
 * The stream replays the log from the beginning before it tails, so opening
 * this page an hour in shows the hour that already happened. That is the whole
 * reason the backend writes the log to disk rather than only to the socket:
 * closing the tab must not lose what the run did.
 */
export function useJobStream(jobId: string): IJobStream {
  const [stages, setStages] = useState<IStageState[]>([]);
  const [lines, setLines] = useState<string[]>([]);
  const [finished, setFinished] = useState<IJobStream["finished"]>(null);

  useEffect(() => {
    const source = new EventSource(`/api/jobs/${jobId}/events`);

    source.addEventListener("stage", (event) => {
      const data = JSON.parse((event as MessageEvent).data) as IStageState;
      setStages((previous) => {
        const next = previous.filter((s) => s.stage !== data.stage);
        return [...next, data];
      });
    });

    source.addEventListener("log", (event) => {
      const { line } = JSON.parse((event as MessageEvent).data);
      // Bounded. A three hour pass writes tens of thousands of lines and the
      // browser is not the place to keep them; the file on disk is.
      setLines((previous) => [...previous.slice(-400), line]);
    });

    source.addEventListener("finished", (event) => {
      setFinished(JSON.parse((event as MessageEvent).data));
      source.close();
    });

    return () => source.close();
  }, [jobId]);

  return { stages, lines, finished };
}
