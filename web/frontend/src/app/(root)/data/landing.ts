import type { LucideIcon } from "lucide-react";
import { Ear, FileAudio, Gauge, ScanLine, Search, Tags } from "lucide-react";

export interface IStep {
  icon: LucideIcon;
  title: string;
  body: string;
}

/** The cascade, in the order it actually runs, described by what it does
 *  rather than by the stage names. Six because that is how many distinct
 *  questions get asked, not because six reads well. */
export const steps: IStep[] = [
  {
    icon: ScanLine,
    title: "Fingerprint the audio",
    body: "Every file gets a Chromaprint, which identifies the recording itself. Filenames and existing tags are treated as hints from here on, never as truth.",
  },
  {
    icon: Search,
    title: "Ask the catalogues",
    body: "AcoustID, MusicBrainz, Discogs, Deezer, iTunes, Last.fm, YouTube Music and more. Each one only sees what the one before it failed on.",
  },
  {
    icon: Gauge,
    title: "Measure the waveform",
    body: "BPM from three engines with agreement as the gate, musical key, loudness, and the real spectral cutoff rather than the bitrate the header claims.",
  },
  {
    icon: Ear,
    title: "Find and check the lyrics",
    body: "Synced sheets from LRCLIB and elsewhere, then checked against the audio itself, so a sheet for a different edit does not ship as though it fit.",
  },
  {
    icon: FileAudio,
    title: "Ask you, but only when it has to",
    body: "When independent sources disagree and nothing settles it, the track goes to a review queue with what each source said and where to go and look.",
  },
  {
    icon: Tags,
    title: "Write it inside the files",
    body: "Tags, 600x600 artwork, embedded lyrics and an .lrc sidecar, written into copies. Your source folders are never touched.",
  },
];

export interface IFieldRow {
  field: string;
  namida: string;
  samsung: string;
  generic: string;
}

/** The support matrix, which is the thing no other tagger publishes.
 *  Namida sets the ceiling and Samsung Music sets the floor, so every row
 *  that degrades says what it degrades to. */
export const fieldRows: IFieldRow[] = [
  {
    field: "Artist, title, album, year",
    namida: "Full",
    samsung: "Full",
    generic: "Full",
  },
  {
    field: "Artwork, 600x600 JPEG",
    namida: "Embedded",
    samsung: "Embedded",
    generic: "Embedded",
  },
  {
    field: "Lyrics",
    namida: "Embedded",
    samsung: ".lrc sidecar only",
    generic: "Both written",
  },
  {
    field: "BPM",
    namida: "Tag",
    samsung: "No BPM field, so also in the filename",
    generic: "Tag",
  },
  {
    field: "Musical key and Camelot",
    namida: "Tag",
    samsung: "Ignored",
    generic: "Tag",
  },
  {
    field: "ReplayGain, -14 LUFS",
    namida: "Honoured",
    samsung: "Ignored",
    generic: "Honoured where supported",
  },
  {
    field: "Playlists",
    namida: "Relative M3U",
    samsung: "Relative M3U",
    generic: "Absolute variant too",
  },
];

export const sources = [
  "AcoustID",
  "MusicBrainz",
  "Cover Art Archive",
  "Discogs",
  "Deezer",
  "iTunes",
  "Last.fm",
  "LRCLIB",
  "Genius",
  "YouTube Music",
];

export interface IFaq {
  question: string;
  answer: string;
}

export const faqs: IFaq[] = [
  {
    question: "Does it change my original files?",
    answer:
      "No. Source folders are read-only to every stage. The tagged library is written as copies, so the worst case is that you delete the output and run it again.",
  },
  {
    question: "What happens when the sources disagree?",
    answer:
      "It asks you, and shows what each source said, counted in independent families rather than in raw sources. A wrong tag is worse than a missing one, so nothing is guessed.",
  },
  {
    question: "Why is a field blank?",
    answer:
      "Because nothing could confirm it. A blank field beats a wrong one, and an unparseable hint is recorded as a note rather than becoming a title.",
  },
  {
    question: "Does it work for music the big catalogues do not carry?",
    answer:
      "That is what it was built for. The library behind it is heavily Croatian, Serbian and Bosnian, which MusicBrainz covers thinly, so the measured half of the pipeline still describes a track even when no catalogue knows its name.",
  },
];
