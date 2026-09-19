"use client";

import { useEffect, useState } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useParsedHint } from "@/lib/api/review/hooks";
import { isVerdict, READS_AS } from "@/app/review/typings/verdict";

interface IHintFieldProps {
  value: string;
  onChange: (value: string) => void;
  id?: string;
}

/** The free-text answer, with the pipeline's own reading shown underneath.
 *
 * The whole grammar is accepted, unchanged, because 1758 existing answers are
 * written in it. What is new is the echo: issue #63 is a bare word that became
 * a title at confidence 1.0, and 28 tracks shipped as `Adele - redownload`
 * with nobody asked to look at them. A note is a perfectly good answer, it
 * just should not be a surprise.
 */
export default function HintField({ value, onChange, id }: IHintFieldProps) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), 250);
    return () => clearTimeout(timer);
  }, [value]);

  const { data } = useParsedHint(debounced);
  const verdict = data?.verdict ?? null;
  const payload = data?.payload;
  const inputId = id ?? "hint";

  return (
    <div className="space-y-1.5">
      <Label htmlFor={inputId}>Your answer</Label>
      <Input
        id={inputId}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="y, n, drop, a link, trim=n, intro=7.5, or artist: X; title: Y"
        autoComplete="off"
        spellCheck={false}
      />
      <p className="text-xs" aria-live="polite">
        {value.trim().length === 0 ? (
          <span className="text-muted-foreground">
            Leave it blank to change nothing.
          </span>
        ) : isVerdict(verdict) ? (
          <span>
            <span className="text-foreground font-medium">
              Read as {verdict}
              {payload !== null && payload !== undefined && payload !== true
                ? `: ${String(payload)}`
                : ""}
            </span>{" "}
            <span className="text-muted-foreground">{READS_AS[verdict]}</span>
          </span>
        ) : (
          <span className="text-muted-foreground">Reading it…</span>
        )}
      </p>
    </div>
  );
}
