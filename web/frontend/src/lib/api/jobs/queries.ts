import apiClient from "@/lib/api/api-base";
import {
  zJobList,
  zJobPlan,
  zJobStarted,
  zOptionsResponse,
  zThresholdPreview,
  type JobList,
  type JobPlan,
  type JobStarted,
  type OptionsResponse,
  type ThresholdPreview,
} from "@/lib/api/types";

export interface IJobRequest {
  roots: string[];
  options: Record<string, boolean>;
  rounds?: number;
}

export async function getOptions(): Promise<OptionsResponse> {
  const res = await apiClient.get("/api/jobs/options");
  return zOptionsResponse.parse(res.data);
}

export async function getThresholds(auto: number): Promise<ThresholdPreview> {
  const res = await apiClient.get("/api/jobs/thresholds", { params: { auto } });
  return zThresholdPreview.parse(res.data);
}

export async function getJobs(): Promise<JobList> {
  const res = await apiClient.get("/api/jobs");
  return zJobList.parse(res.data);
}

export async function planJob(body: IJobRequest): Promise<JobPlan> {
  const res = await apiClient.post("/api/jobs/plan", body);
  return zJobPlan.parse(res.data);
}

export async function startJob(body: IJobRequest): Promise<JobStarted> {
  const res = await apiClient.post("/api/jobs", body);
  return zJobStarted.parse(res.data);
}
