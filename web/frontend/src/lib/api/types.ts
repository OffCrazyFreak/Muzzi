/** The API's shapes, generated from the backend's own Pydantic models.
 *
 * Never hand-edited. `pnpm generate:api` rewrites `generated/` from the live
 * OpenAPI document, so a renamed field is a compile error here rather than an
 * `undefined` in the browser later. The Zod schemas beside the types come from
 * the same spec and are what actually validates a response at runtime: types
 * check what this code believes, the parse checks what the backend sent.
 *
 * Everything else in `lib/api/` is written by hand: query keys, services and
 * hooks, which are decisions rather than shapes.
 */
export type {
  ApiKeys,
  ApiKeyState,
  AnswerResult,
  Evidence,
  EvidenceField,
  EvidenceValue,
  HintsImported,
  Job,
  JobList,
  JobPlan,
  JobStarted,
  KeySaved,
  OptionGroup,
  OptionsResponse,
  ParsedHint,
  ReviewGroup,
  ReviewQueue,
  ReviewRow,
  ThresholdPreview,
  TierCounts,
  Toggle,
  UndoResult,
} from "@/lib/api/generated/types.gen";

export {
  zApiKeys,
  zAnswerResult,
  zEvidence,
  zHintsImported,
  zJobList,
  zJobPlan,
  zJobStarted,
  zKeySaved,
  zOptionsResponse,
  zParsedHint,
  zReviewQueue,
  zThresholdPreview,
  zUndoResult,
} from "@/lib/api/generated/zod.gen";

/** One answer being sent. Written by hand rather than generated because the
 *  request body carries `shown`, a free-form record of what was on screen,
 *  which OpenAPI can only describe as `object`. */
export interface IAnswer {
  file: string;
  hint?: string | null;
  link?: string | null;
  path?: string | null;
  shown?: Record<string, unknown> | null;
}
