import apiClient from "@/lib/api/api-base";
import {
  zAnswerResult,
  zEvidence,
  zParsedHint,
  zReviewQueue,
  zUndoResult,
  type AnswerResult,
  type Evidence,
  type IAnswer,
  type ParsedHint,
  type ReviewQueue,
  type UndoResult,
} from "@/lib/api/types";

/** Every response is parsed, not cast.
 *
 * The generated types say what the backend promised; the generated Zod says
 * what it actually sent. Both come from the same Pydantic models, so a field
 * that moves breaks the build and, if it somehow does not, breaks the parse
 * with the field named.
 */
export async function getQueue(): Promise<ReviewQueue> {
  const res = await apiClient.get("/api/review/queue");
  return zReviewQueue.parse(res.data);
}

export async function getEvidence(path: string): Promise<Evidence> {
  const res = await apiClient.get("/api/review/evidence", { params: { path } });
  return zEvidence.parse(res.data);
}

export async function parseHint(hint: string): Promise<ParsedHint> {
  const res = await apiClient.post("/api/review/parse", { hint });
  return zParsedHint.parse(res.data);
}

/** Save answers. Batched because bulk is the common case.
 *
 * Measured on this library, almost every one of 1758 existing answers is a
 * bare `y`. One request per row would rewrite hints.tsv three hundred times to
 * record one decision, and one batch is one undo.
 */
export async function saveAnswers(answers: IAnswer[]): Promise<AnswerResult> {
  const res = await apiClient.post("/api/review/answers", { answers });
  return zAnswerResult.parse(res.data);
}

/** Take back the last batch, however many rows it covered. */
export async function undoLast(): Promise<UndoResult> {
  const res = await apiClient.post("/api/review/undo");
  return zUndoResult.parse(res.data);
}
