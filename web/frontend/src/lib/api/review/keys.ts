export const REVIEW_QUERY_KEYS = {
  all: ["review"] as const,
  queue: ["review", "queue"] as const,
  evidence: (path: string) => ["review", "evidence", path] as const,
  parse: (hint: string) => ["review", "parse", hint] as const,
};
