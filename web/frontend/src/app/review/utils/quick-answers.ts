export interface IQuickAnswer {
  label: string;
  hint: string;
}

/** The answers worth a button, per queue.
 *
 * Per queue because an intro row and an identity row ask different questions,
 * and offering `y` on both would mean two different things by the same key.
 * The order is the order the number keys map to, so the button row doubles as
 * the keyboard legend.
 */
export function quickAnswers(
  groupKey: string,
  introSeconds?: number | null,
): IQuickAnswer[] {
  if (groupKey === "intro") {
    return [
      { label: `Cut ${introSeconds?.toFixed(2) ?? "?"}s`, hint: "intro=y" },
      { label: "Keep it", hint: "intro=n" },
    ];
  }
  if (groupKey === "trim") {
    return [
      { label: "Trim it", hint: "trim=y" },
      { label: "Keep full length", hint: "trim=n" },
    ];
  }
  return [
    { label: "Confirm", hint: "y" },
    { label: "Reject", hint: "n" },
    { label: "Drop this copy", hint: "drop" },
    { label: "Fetch again", hint: "redownload" },
  ];
}
