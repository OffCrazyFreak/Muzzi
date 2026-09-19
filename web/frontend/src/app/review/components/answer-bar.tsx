"use client";

import HintField from "@/app/review/components/hint-field";
import type { IQuickAnswer } from "@/app/review/utils/quick-answers";
import { Button } from "@/components/ui/button";

interface IAnswerBarProps {
  hint: string;
  onHintChange: (hint: string) => void;
  quick: IQuickAnswer[];
  onSave: () => void;
  saving: boolean;
  unchanged: boolean;
  fieldId: string;
}

/** The free-text answer, the shortcuts, and the save.
 *
 * The number on each button is the key that fires it, so the button row is
 * also the keyboard legend rather than a thing you have to be told about.
 */
export default function AnswerBar({
  hint,
  onHintChange,
  quick,
  onSave,
  saving,
  unchanged,
  fieldId,
}: IAnswerBarProps) {
  return (
    <footer className="space-y-3 px-4 py-4">
      <HintField value={hint} onChange={onHintChange} id={fieldId} />
      <div className="flex flex-wrap gap-2">
        {quick.map((answer, index) => (
          <Button
            key={answer.hint}
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onHintChange(answer.hint)}
          >
            {answer.label}
            <kbd className="text-muted-foreground ml-1.5 font-mono text-[0.625rem]">
              {index + 1}
            </kbd>
          </Button>
        ))}
        <Button
          type="button"
          size="sm"
          className="ml-auto"
          disabled={saving || unchanged}
          onClick={onSave}
        >
          {saving ? "Saving…" : "Save answer"}
        </Button>
      </div>
    </footer>
  );
}
