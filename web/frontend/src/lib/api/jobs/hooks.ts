"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { JOB_QUERY_KEYS } from "@/lib/api/jobs/keys";
import {
  getJobs,
  getOptions,
  getThresholds,
  planJob,
  startJob,
  type IJobRequest,
} from "@/lib/api/jobs/queries";

export function useJobOptions() {
  return useQuery({
    queryKey: JOB_QUERY_KEYS.options,
    queryFn: getOptions,
    staleTime: Infinity,
  });
}

export function useThresholdPreview(auto: number) {
  return useQuery({
    queryKey: JOB_QUERY_KEYS.thresholds(auto),
    queryFn: () => getThresholds(auto),
    staleTime: 60_000,
  });
}

export function useJobs() {
  return useQuery({
    queryKey: JOB_QUERY_KEYS.list,
    queryFn: getJobs,
    // A run takes hours, so this is the heartbeat that notices it ended when
    // nothing else is watching. Cheap: one row out of SQLite.
    refetchInterval: 10_000,
  });
}

export function usePlanJob() {
  return useMutation({ mutationFn: (body: IJobRequest) => planJob(body) });
}

export function useStartJob() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: IJobRequest) => startJob(body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: JOB_QUERY_KEYS.all });
    },
    onError: (error) => {
      toast.error("Could not start the run", {
        description:
          error instanceof Error ? error.message : "The backend refused it.",
      });
    },
  });
}
