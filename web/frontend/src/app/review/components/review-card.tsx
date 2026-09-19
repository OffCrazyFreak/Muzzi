"use client";

import { useState } from "react";

import AnswerBar from "@/app/review/components/answer-bar";
import CardHeader from "@/app/review/components/card-header";
import EvidencePanel from "@/app/review/components/evidence-panel";
import MeasuredStrip from "@/app/review/components/measured-strip";
import TrackWaveform from "@/app/review/components/track-waveform";
import type { IQuickAnswer } from "@/app/review/utils/quick-answers";
import { Separator } from "@/components/ui/separator";
import type { ReviewRow } from "@/lib/api/types";

interface IReviewCardProps {
  row: ReviewRow;
  groupKey: string;
  position: number;
  total: number;
  onAnswer: (hint: string) => void;
  saving: boolean;
  quick: IQuickAnswer[];
}

/** Everything known about one track, in the order you need it.
 *
 * Your file first, because the question is always "is this that", and the
 * measured values sit with it because they describe this audio rather than
 * some catalogue's idea of it. Then the evidence, then the answer.
 */
export default function ReviewCard({
  row,
  groupKey,
  position,
  total,
  onAnswer,
  saving,
  quick,
}: IReviewCardProps) {
  // Seeded from the answer on file and reset by remounting rather than by an
  // effect: the caller keys this card by the row and its answer.
  const [hint, setHint] = useState(row.answered ?? "");
  const isIntro = groupKey === "intro";
  const reasons = row.reasons ?? [];
  const flags = row.flags ?? [];

  return (
    <article className="bg-card rounded-lg border">
      <CardHeader row={row} position={position} total={total} />

      <div className="space-y-3 px-4 py-4">
        <div>
          <h2 className="break-anywhere font-mono text-sm font-medium">
            {row.file}
          </h2>
          {row.proposed_artist || row.proposed_title ? (
            <p className="text-muted-foreground mt-1 text-sm">
              proposed:{" "}
              <span className="text-foreground">
                {row.proposed_artist} - {row.proposed_title}
              </span>
              {row.proposed_album ? ` · ${row.proposed_album}` : ""}
              {row.proposed_year ? ` · ${row.proposed_year}` : ""}
            </p>
          ) : (
            <p className="text-dissent mt-1 text-sm">
              Nothing was found anywhere. Paste a link.
            </p>
          )}
        </div>

        <MeasuredStrip row={row} />

        <TrackWaveform
          key={row.path}
          src={`/api/tracks/audio?path=${encodeURIComponent(row.path)}`}
          markSeconds={isIntro ? row.intro_secs : null}
          onSeek={
            isIntro ? (seconds) => setHint(`intro=${seconds}`) : undefined
          }
        />

        {reasons.length > 0 || flags.length > 0 ? (
          <ul className="text-muted-foreground space-y-1 text-xs">
            {reasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
            {flags.map((flag) => (
              <li key={flag} className="text-dissent">
                {flag}
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <Separator />
      <EvidencePanel row={row} />
      <Separator />

      <AnswerBar
        hint={hint}
        onHintChange={setHint}
        quick={quick}
        onSave={() => onAnswer(hint)}
        saving={saving}
        unchanged={hint === (row.answered ?? "")}
        fieldId={`hint-${position}`}
      />
    </article>
  );
}
