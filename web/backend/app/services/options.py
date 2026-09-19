"""Every switch the options panel offers, and what it actually does.

One table, so adding a toggle is one row rather than an edit in four files.

The honest part is `mechanism`. It says which of five things a switch is:

  skip:a,b        off adds `--skip a b`. Stops those stages running.
  off:--flag      off adds that run.py flag.
  on:--flag=v     on adds `--flag v`. Repeated values merge into one flag.
  template:VALUE  off sets `--name-template VALUE`.
  unsupported     nothing can honestly do this. Rendered disabled, with the
                  reason shown, rather than left out.

`unsupported` is deliberately visible. A panel that silently omits what it
cannot do reads as a complete inventory of what Muzzi writes, and it is not.

**`--skip` stops a stage running; it does not unwrite what that stage already
found.** Every stage is cache-backed and `write_tags` reads the caches, so
skipping `lyrics_fetch` stops new lookups while the sheets already in
`cache/lyrics.json` are still embedded. That is why the labels here say "look
up" rather than "write". A switch that reads as controlling the output and only
controls the lookup is the kind of quiet wrongness this project keeps finding
after the fact.

The three that stay unsupported are worth reading, because two of them look
easy. Turning off the identity tags or the measured ones would mean skipping a
write, and `write_tags` writes those frames when the fact is known and DELETES
them when it is not, on purpose: skipping instead of deleting is how a file
ended up carrying one song's name and another song's recording ID. So the
switch would not withhold a tag, it would ship whatever the download came
with, and the tags on downloaded files are the thing this pipeline exists to
replace. `A blank field beats a wrong one` cuts against the switch here, not
for it. Loudness is different and is therefore real: both carriers strip a
foreign ReplayGain outside the test that writes ours, so withholding ours
leaves none rather than somebody else's.
"""

# group, key, label, default, mechanism, detail
TOGGLES = [
    ("metadata", "identity", "Artist, title, album, year and ids", True,
     "unsupported", "off would keep the source file's own artist and album "
     "rather than write none, because write_tags deletes these frames when it "
     "has no fact and skipping the write leaves what was there"),
    ("metadata", "audio_measures", "BPM, key, Camelot, quality, cutoff", True,
     "unsupported", "same as identity: off would keep whatever BPM the "
     "download claimed instead of the measured one"),
    ("metadata", "loudness", "ReplayGain and LUFS", True,
     "off:--no-loudness", "off writes none and removes any the source "
     "carried, so the file ends with no ReplayGain rather than a foreign one"),
    ("metadata", "genres", "Look up genres", True,
     "skip:lastfm_tags,ncs", "off stops new lookups; genres already cached "
     "are still written"),
    ("metadata", "artwork", "Look up cover art", True,
     "skip:fetch_art", "off stops new downloads; art already in cache/art is "
     "still embedded"),
    ("metadata", "lyrics", "Look up lyrics", True,
     "skip:lyrics_fetch,verify_lyrics,lyric_align",
     "off stops new lookups; sheets already in cache/lyrics.json are still "
     "embedded and still written as .lrc"),
    ("metadata", "youtube", "Look up YouTube links", True,
     "skip:yt_links", "off stops new lookups; ids already resolved are still "
     "written"),

    ("files", "rename", "Rename to {artist} - {title}", True,
     "template:{source}", "off keeps the name the source file had. The tags "
     "are written either way"),
    ("files", "bpm_in_filename", "Put the BPM in the filename", False,
     "off:--no-bpm-in-filename",
     "BAM BAM.mp3 becomes BAM BAM [144 BPM].mp3. The BPM tag is written "
     "either way; this is the copy of it Samsung Music can show, having no "
     "BPM field of its own"),
    ("files", "lrc_sidecars", "Write .lrc files beside the audio", True,
     "off:--no-lrc", "Samsung Music reads only these and ignores embedded "
     "lyrics, so off means it shows no lyrics at all"),
    ("files", "mirror_folders", "Mirror the source folder layout", True,
     "off:--flat", "off puts every track in one output directory"),
    ("files", "playlists", "Write M3U playlists", True,
     "skip:export", "off skips the export stage, so playlists are not rebuilt"),
    ("files", "prune", "Remove output files no longer written", True,
     "off:--no-prune", "output/_all is a rebuild, not a pile. Off keeps "
     "leftovers, so a track since renamed or deduped stays as a second copy"),

    ("audio", "trim_silence", "Trim silence from both ends", False,
     "off:--no-trim", "measured on the source, so it is the same cut every "
     "run. Off copies every file whole"),
    ("audio", "cut_intros", "Cut a confirmed label intro", False,
     "off:--no-cut-intros", "only the openings you confirmed by ear in "
     "review, and only while the file on disk is still the one measured"),
    ("audio", "drop_duplicates", "Keep one copy per song", False,
     "off:--keep-duplicates", "the copy kept is chosen by measured spectral "
     "cutoff, not claimed bitrate. Off writes every copy"),

    ("giveback", "acoustid_submit", "Submit fingerprints to AcoustID", False,
     "on:--giveback=acoustid", "auto-accepted rows only, and it needs your "
     "own acoustid_user_key in settings, not the application key"),
    ("giveback", "lrclib_publish", "Publish lyrics to LRCLIB", False,
     "on:--giveback=lrclib", "auto-accepted rows only. Publishes the timed "
     "sheets this library made that LRCLIB did not have"),

    ("heavy", "verify_lyrics", "Check lyrics against the audio", True,
     "skip:verify_lyrics", "the slowest stage, about 4.3s a track"),
    ("heavy", "align_lyrics", "Time each lyric line", True,
     "skip:lyric_align", "word timestamps, slower again than verifying"),
    ("heavy", "transcribe", "Transcribe when nothing has the song", False,
     "unsupported", "Whisper mode B has not landed"),
]

GROUPS = [
    ("metadata", "Metadata", "A wrong tag, fixable by running again.", "on"),
    ("files", "Files and output", "A wrong name, or a deleted leftover.", "on"),
    ("audio", "Audio edits", "These change the bytes of the copy.", "off"),
    ("giveback", "Give back", "These send data to other people.", "off"),
    ("heavy", "Heavy", "Slow, and the first thing to turn off.", "mixed"),
]

PRESETS = {
    "everything": {},
    "tags-only": {"trim_silence": False, "drop_duplicates": False,
                  "verify_lyrics": False, "align_lyrics": False},
    "fast": {"verify_lyrics": False, "align_lyrics": False,
             "lyrics": False, "genres": False},
}

DEFAULTS = {key: default for _, key, _, default, _, _ in TOGGLES}
MECHANISM = {key: m for _, key, _, _, m, _ in TOGGLES}


def describe():
    """-> the panel, as data, so the UI renders it rather than restating it."""
    by_group = {}
    for group, key, label, default, mechanism, detail in TOGGLES:
        by_group.setdefault(group, []).append({
            "key": key, "label": label, "default": default,
            "supported": mechanism != "unsupported", "detail": detail,
        })
    return {
        "groups": [{"key": g, "label": label, "note": note, "defaults": d,
                    "toggles": by_group.get(g, [])}
                   for g, label, note, d in GROUPS],
        "presets": sorted(PRESETS),
    }
