/** What the pipeline will actually read. Mirrors `pipeline/sources.py`'s
 *  AUDIO set, so a folder of photos does not eat the 50 track budget before a
 *  single song is counted. */
export const AUDIO_EXTENSIONS = [
  ".mp3",
  ".m4a",
  ".flac",
  ".opus",
  ".ogg",
  ".wav",
];

/** Per job, matching the plan. A larger batch is not refused silently: the
 *  caller says out loud that it took the first fifty. */
export const MAX_TRACKS = 50;

export type Intake =
  | { kind: "url"; url: string; service: string }
  | { kind: "search"; text: string }
  | { kind: "path"; path: string }
  | { kind: "empty" };

const SERVICES: [RegExp, string][] = [
  [/youtu\.?be|youtube\.com/i, "YouTube"],
  [/soundcloud\.com/i, "SoundCloud"],
  [/bandcamp\.com/i, "Bandcamp"],
  [/deezer\.com/i, "Deezer"],
  [/audiomack\.com/i, "Audiomack"],
];

/** Work out what somebody just pasted, so there is no mode to pick wrong.
 *
 * A path is recognised before a search because "/media/silver/Music" is not a
 * song title, and typing one is how you point Muzzi at a real library.
 */
export function detect(value: string): Intake {
  const text = value.trim();
  if (!text) return { kind: "empty" };
  if (/^https?:\/\//i.test(text)) {
    const found = SERVICES.find(([pattern]) => pattern.test(text));
    return { kind: "url", url: text, service: found ? found[1] : "a link" };
  }
  if (text.startsWith("/") || /^[A-Za-z]:[\\/]/.test(text)) {
    return { kind: "path", path: text };
  }
  return { kind: "search", text };
}

export function isAudio(name: string) {
  const lower = name.toLowerCase();
  return AUDIO_EXTENSIONS.some((extension) => lower.endsWith(extension));
}

/** Audio files only, first `MAX_TRACKS` by name, and how many were left. */
export function takeAudio(files: File[]) {
  const audio = files
    .filter((file) => isAudio(file.name))
    .sort((a, b) => a.name.localeCompare(b.name));
  return {
    taken: audio.slice(0, MAX_TRACKS),
    skippedNonAudio: files.length - audio.length,
    overflow: Math.max(0, audio.length - MAX_TRACKS),
  };
}
