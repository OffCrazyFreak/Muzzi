export const JOB_QUERY_KEYS = {
  all: ["jobs"] as const,
  list: ["jobs", "list"] as const,
  one: (id: string) => ["jobs", id] as const,
  options: ["jobs", "options"] as const,
  thresholds: (auto: number) => ["jobs", "thresholds", auto] as const,
};
