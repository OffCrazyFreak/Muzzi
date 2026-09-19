"use client";

import { useWavesurfer } from "@wavesurfer/react";
import { useRef } from "react";

interface ITrackWaveformProps {
  src: string;
  /** Where the intro is measured to end, drawn as a line you can aim at. */
  markSeconds?: number | null;
  /** Called with a timestamp you picked off the waveform. */
  onSeek?: (seconds: number) => void;
}

/** The audio, drawn.
 *
 * The largest queue here is 106 shared intros answered as `intro=7.5`, and a
 * number you time by ear is a number you get wrong. The bumper and the song
 * look different, so the boundary is something you point at.
 *
 * wavesurfer fetches and decodes the whole file rather than streaming it, so
 * the range requests the plain player uses do not apply here. These files are
 * a few MB over localhost, which is the reason that is acceptable.
 */
export default function TrackWaveform({
  src,
  markSeconds,
  onSeek,
}: ITrackWaveformProps) {
  const container = useRef<HTMLDivElement>(null);

  const { wavesurfer, currentTime, isPlaying } = useWavesurfer({
    container,
    url: src,
    height: 64,
    waveColor: "oklch(0.45 0.03 266)",
    progressColor: "oklch(0.79 0.115 197)",
    cursorColor: "oklch(0.94 0.008 265)",
    cursorWidth: 1,
    barWidth: 2,
    barGap: 1,
    barRadius: 2,
    normalize: true,
  });

  const duration = wavesurfer?.getDuration() ?? 0;
  const markPercent =
    markSeconds && duration
      ? Math.min(100, (markSeconds / duration) * 100)
      : null;

  return (
    <div className="space-y-1.5">
      <div className="relative">
        <div ref={container} />
        {markPercent === null ? null : (
          <span
            aria-hidden
            className="bg-dissent pointer-events-none absolute inset-y-0 w-px"
            style={{ left: `${markPercent}%` }}
          />
        )}
      </div>
      <div className="flex items-center gap-2 text-xs">
        <button
          type="button"
          onClick={() => wavesurfer?.playPause()}
          className="hover:bg-accent rounded border px-2 py-1"
        >
          {isPlaying ? "Pause" : "Play"}
        </button>
        <button
          type="button"
          onClick={() => {
            wavesurfer?.seekTo(0);
            onSeek?.(0);
          }}
          className="hover:bg-accent rounded border px-2 py-1"
        >
          Back to start
        </button>
        <span className="tnum text-muted-foreground">
          {currentTime.toFixed(2)}s
          {duration ? ` / ${duration.toFixed(2)}s` : ""}
        </span>
        <button
          type="button"
          onClick={() => onSeek?.(Number(currentTime.toFixed(2)))}
          disabled={!currentTime}
          className="hover:bg-accent ml-auto rounded border px-2 py-1 disabled:opacity-50"
        >
          Cut here ({currentTime.toFixed(2)}s)
        </button>
      </div>
    </div>
  );
}
