/** The nine readings `review.parse_hint` can return.
 *
 * A feature-local type, not an API one: the endpoint returns a plain string
 * because the grammar belongs to the pipeline, not to the wire format. Kept as
 * a closed union so a verb added to the pipeline and not to this screen shows
 * up as a missing case rather than as a row that quietly explains nothing.
 */
export const VERDICTS = [
  "confirm",
  "reject",
  "drop",
  "refetch",
  "url",
  "trim",
  "intro",
  "override",
  "note",
] as const;

export type Verdict = (typeof VERDICTS)[number];

/** What each verdict will do, in the second person, because the point of
 *  showing the reading back is that you can tell when it is wrong. */
export const READS_AS: Record<Verdict, string> = {
  confirm: "Confirms the proposed name.",
  reject: "Rejects it. No identifying tags get written.",
  drop: "Drops this copy and keeps the other one.",
  refetch: "Fetches the file again from the best link found.",
  url: "Uses this link as the truth, and can replace the file.",
  trim: "Answers the silence question, not the identity one.",
  intro: "Answers the shared-intro question for this one file.",
  override: "Sets these fields by hand.",
  note: "Saved as a note. Nothing is changed by it.",
};

export function isVerdict(value: string | null | undefined): value is Verdict {
  return Boolean(value) && VERDICTS.includes(value as Verdict);
}
