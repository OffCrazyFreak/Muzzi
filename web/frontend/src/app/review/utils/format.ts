/** Seconds as m:ss.s, for a scrub bar and for an intro length you type.
 *
 * The tenth matters: `intro=7.5` is an answer and `intro=8` is a different
 * one, and the fingerprint locates a boundary to about a quarter of a second.
 */
export function formatSeconds(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00.0";
  const minutes = Math.floor(seconds / 60);
  const rest = seconds - minutes * 60;
  return `${minutes}:${rest.toFixed(1).padStart(4, "0")}`;
}

/** A confidence as the pipeline writes it, to two decimals.
 *
 * Never rounded to a percentage. The thresholds people tune against are 0.90
 * and 0.55, so showing 90% invites answering in a unit nothing accepts.
 */
export function formatConfidence(value: number) {
  return value.toFixed(2);
}

/** Which side of the auto-accept bar a row sits on.
 *
 * The bar is 0.90 and the review floor is 0.55, both from review.py's own
 * defaults. Below the floor nothing identifying is written at all, which is a
 * different thing from being asked about and worth colouring differently.
 */
export function confidenceTone(value: number) {
  if (value >= 0.9) return "text-agree";
  if (value >= 0.55) return "text-foreground";
  return "text-dissent";
}
