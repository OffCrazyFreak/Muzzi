# Muzzi

Takes a folder of messy music files and produces a folder of the same music
with correct, portable metadata: artist, title, album, year, BPM, key, genre,
cover art and synced lyrics, all written **inside the files**.

No library database. Everything that matters travels with the audio, so it
survives a copy to a phone. Built specifically to handle Croatian, Serbian and
Bosnian music, which MusicBrainz and Picard barely cover.

beets, Picard and wrtag all assume the catalogue knows your music. For this one
it does not, so Muzzi scores every match, sends what it cannot settle to a
review queue, remembers your answers permanently, and checks the audio against
the lyrics before it trusts a name. beets does the tag writing underneath.

Your source folders are never modified. Every stage writes to `cache/`, and
only the last stage writes audio -- as copies, into `output/_all`.

Licensed [AGPL-3.0](LICENSE).

---

## What it takes

```
input/             put your music folders here, or symlink them:
                       ln -s "/media/you/Data/Music/Mine" input/Mine
                   run.py with no arguments reads everything in here.
                   Sources stay read-only, exactly as when named on the
                   command line. Symlinks are resolved to their target, so
                   caches record the real path and survive a rename.
```

## What it produces

> Upgrading from a version that wrote `out/`? Rename the folder,
> `mv out output`, and point `config/config.yaml`'s `directory:` at
> `../output/_all`. Both are yours and gitignored, so nothing here can do it
> for you, and leaving the old tree in place means a second full copy that
> `--prune` cannot see: it only knows about the folder it was told to write.

```
output/_all/       one copy of every song, tagged, in the same subfolder
                   layout as your sources; a .lrc sidecar next to each
output/playlists/  .m3u by BPM band, decade, language, mood, quality, and
                   the hand-curated scenes; 15 tracks minimum, except
                   Language, which is kept whatever its size
review/            numbered spreadsheets, only what needs your eyes
hints.tsv          every answer you have ever given, kept permanently
```

---

## Target players

The output is aimed at Android. **Namida** sets the ceiling: it reads the most
metadata, so anything worth tagging is tagged the way it expects. **Samsung
Music** sets the floor: no BPM field, `.lrc` sidecars only, no webm. Every
other player (Poweramp, Musicolet, Retro Music, Symfonium, AIMP, YouTube Music
offline, stock OEM players) has to work too, so nothing here depends on one
app being installed.

That is why:

- Playlists use relative paths, which is what Namida and YouTube Music want.
  `export.py --absolute` adds a second set with absolute phone paths, for
  Poweramp and anything else that ignores relative ones.
- Filenames come out as `Artist - Title (ft. Other) [131 BPM].mp3`. The BPM is
  in the name because Samsung Music has no BPM field and won't show the tag.
  A feature marker is only read as one when it starts a word, so `Thrift Shop`
  and `Defeat The Night` keep their titles instead of losing them to an
  invented artist called `Shop`. The credit also stops where the next bracket
  starts, so `Heroes ft. Tove Lo (Bvrnout Remix)` credits `Tove Lo` and leaves
  the remix note on the title, instead of inventing an artist called
  `Tove Lo (Bvrnout Remix` with a bracket it never closes. A separator left
  stranded by a split on a different one is dropped, so `DJ Denial X & SHA` is
  two artists rather than `DJ Denial` and `& SHA`, while `+44` and `C++` keep
  their punctuation. Each performer is credited once.
- Lyrics are written twice: embedded (Namida and most players read this) and as
  a `.lrc` sidecar (Samsung Music reads **only** sidecars).
- A sheet has to be the right song *and* the right edit. Lyrics whose artist or
  title disagrees with the track are dropped; lyrics timed against a recording
  more than 2 seconds from yours keep their words but lose their timings, so
  you get plain text instead of subtitles that drift.

`AGENTS.md` has the rules that follow from this, for anyone changing the code.

---

## Requirements

- Linux (developed on Mint), Python 3.11 to 3.14. The pins in
  `requirements.txt` set the floor (numpy needs 3.11) and the ceiling (beets
  needs below 3.15). Built and verified on 3.12.
- `ffmpeg`, `yt-dlp`
- Node 22+ or Deno 2.3+, only for age-restricted YouTube videos: yt-dlp needs a
  JavaScript runtime to solve their challenge (`--js-runtimes node`, plus the
  `yt-dlp[default]` extra which brings the solver scripts)
- Everything else installs into a local venv; nothing touches system Python

Parallelism is detected at runtime from `os.cpu_count()` and available RAM, so
the same commands work on a laptop or a VPS. Override with `-j N`.

---

## First-time setup

```bash
cd Muzzi
python3 -m venv .venv
./.venv/bin/pip install -r requirements.txt

# Chromaprint fingerprinter
mkdir -p bin && curl -fsSL -o /tmp/fp.tgz \
  https://github.com/acoustid/chromaprint/releases/download/v1.5.1/chromaprint-fpcalc-1.5.1-linux-x86_64.tar.gz
tar xzf /tmp/fp.tgz -C /tmp && cp /tmp/chromaprint-fpcalc-*/fpcalc bin/ && chmod +x bin/fpcalc
```

### API keys

```bash
cp config/secrets.example.json config/secrets.json && chmod 600 config/secrets.json
cp config/config.example.yaml config/config.yaml
```

Fill both in. All free. Neither file is ever committed - both are in
`.gitignore`, and `config/config.yaml` matters as much as `secrets.json`
because beets has no indirection for the Discogs, Last.fm and Genius tokens
and takes them inline.

| Service | Needed for | Get one at |
|---|---|---|
| AcoustID | fingerprint lookups | acoustid.org/new-application |
| Discogs | ex-Yu / regional catalogue | discogs.com -> Settings -> Developers |
| Last.fm | cover art, genres | last.fm/api/account/create |
| Genius | lyrics (improves language detection) | genius.com/api-clients |

> AcoustID keys are **per application**. Do not reuse another project's key.

Also set `contact` in `secrets.json` - an email or a URL. MusicBrainz requires
a reachable contact in the User-Agent and throttles or blocks generic ones.
Left blank it falls back to this project's URL, which works but means you are
sharing an identity with everyone else who never set it.

YouTube Music, Deezer, iTunes, LRCLIB and Cover Art Archive need no key.

---

## Running it

```bash
./.venv/bin/python run.py "/path/to/music"
```

That's the whole thing. Point it at one folder or several; they get merged into
one output while keeping their subfolder structure.

```bash
run.py DIR --dry-run              # print the plan, do nothing
run.py DIR --from webmatch        # resume partway through
run.py DIR --skip verify_lyrics   # verify_lyrics is the slowest stage
run.py DIR -j 8
```

Some of what `write_tags` does is reachable from here too. Every one of these
is an opt-out, so a plain run does what it always did:

```bash
run.py DIR --no-trim              # copy every file whole
run.py DIR --no-cut-intros        # leave label bumpers in, confirmed or not
run.py DIR --keep-duplicates      # every copy of a song, not the better one
run.py DIR --no-loudness          # no ReplayGain or LUFS tags at all
run.py DIR --no-bpm-in-filename   # the tag stays, the [144 BPM] goes
run.py DIR --name-template "{source}"   # do not rename anything
run.py DIR --no-lrc --flat --no-prune
```

`--no-loudness` writes none and still removes any the source carried, so the
file ends with no ReplayGain rather than somebody else's. `--no-trim` moves a
file onto the straight-copy path instead of the ffmpeg one, so it also keeps a
few container fields of its own that a trimmed copy loses (`DESCRIPTION` and
`TRACKTOTAL` on the m4a measured here).

```bash
run.py DIR --giveback lrclib      # publish the timed sheets nobody had
run.py DIR --giveback acoustid lrclib
```

The only thing here that sends data anywhere, so it runs when it is named and
never otherwise. Auto-accepted rows only: a row still in review is one this
pipeline could not settle, and publishing a guess is somebody else's bad data.
AcoustID needs your own `acoustid_user_key`, not the application key.

Every stage is idempotent -- it reads its own cache and does only what's
missing. Interrupting and re-running costs nothing, which is also how you add
music later: point it at the new folder and it processes only what's new.

```bash
run.py DIR --rounds 4             # repeat until a pass learns nothing
```

Every fact learned is a better search key than the one that found it, and some
of them only exist after the pass that would have used them: `artist_names`
settles a canonical spelling *after* the searches ran, and searching for
`Joško Čagalj Jole` as `Jole` is a different question. `--rounds` repeats the pass until
one of them adds nothing, printing what each round changed. Repeating is cheap
because every stage is cache-backed, so a round with nothing to do is a round
of stages each saying so. `fingerprint`, `analyze` and `silence` run once
whatever it says: they read the waveform, and nothing discovered downstream
can change what they measure.

It is off by default, and worth being honest about why. Measured on this
library, a second round gains **nothing**: only 27 artists have a canonical
spelling that differs from the one searched with, only 4 of their tracks are
still missing anything the cascade supplies, and re-asking with the better
name found nothing new for any of them. That is what a library already
enriched over many runs looks like. The flag is for the next import, where
most tracks are unresolved and the feedback has somewhere to go.

Expect roughly 2-3 hours for ~2000 files on a normal desktop, most of it in
`verify_lyrics` (Whisper) and the 1-request-per-second MusicBrainz limit.

---

## How it works, end to end

Follow one file through. Say it arrives as `Zbog mene ne placi - PRLJAVO
KAZALISTE.mp3`, with no tags worth the name.

**1. It gets an acoustic fingerprint.** Chromaprint reduces the audio itself to
a signature. This is the only identifier that cannot lie: it survives
re-encoding, renaming and bad tags, and it is what lets two copies of a song be
recognised as one later.

**2. Two chains run at once, because they need nothing from each other.** One
asks the internet who this is: AcoustID by fingerprint, then MusicBrainz and
Discogs by name, then YouTube Music, Deezer and iTunes. The other reads the
waveform -- BPM from three engines, musical key, loudness, danceability, and
the spectral cutoff that says what the audio is *really* worth regardless of
what the bitrate claims. The second chain cannot be wrong about which file it
is describing, which is why its results are written for every track even when
nobody knows the song's name.

**3. Everything gets a confidence score, and the low ones become your queue.**
Not a report -- a decision. Each track carries explicit reasons ("artist
mismatch vs filename (similarity 0.38)"), and anything below the bar lands in
`review/`, worst first. Your answers are remembered in `hints.tsv` forever, so
the spreadsheets are disposable views rather than work you can lose.

**4. What was learned becomes new questions.** An artist and title buys a
Deezer lookup, which returns an ISRC, which unlocks exact lookups everywhere
else, which give an album, which gives a release group, which gives the
original year and the cover art. This loop keeps firing until a pass produces
nothing new. Meanwhile the lyrics are fetched and Whisper transcribes the audio
to check they match -- independent proof the file is the song we think it is.

**5. The library is made consistent with itself.** One spelling per artist
(Cyrillic transliterated, channel suffixes dropped, typos merged into the
confirmed spelling), one country per artist, one genre per track, and one copy
per song -- chosen on measured quality, or on length when the copies differ by
enough that one has an intro the other does not.

**6. Copies are written.** Originals are never touched. Every tag goes inside
the file, filenames get the BPM because Samsung Music has no BPM field, a
`.lrc` sidecar goes beside each track whose lyrics survived both gates (right
song, and timed for this edit) because Samsung Music reads only those, and the
playlists are built from the tags that were just written -- so what a playlist
says and what the player groups by cannot disagree.

Then `verify` reads the output back and reports what still needs you.

---

## The flow

```
1.  fingerprint
2.  tagseed -> intros
3.  identify -> textsearch          ║  analyze -> silence -> dedupe
4.  review
5.  from_filename -> review
6.  hints_resolve -> review
7.  webmatch -> review
8.  cascade -> fetch_art -> ...     ║  lyrics_fetch -> ... -> lyric_align
9.  review
10. artist_names -> origin -> lastfm_tags -> dedupe_names -> yt_links
11. write_tags -> export -> verify
12. giveback                        (only with --giveback)
```

The `║` pairs are run concurrently: one chain is network-bound and the other is
CPU-bound, so pairing them costs nothing and roughly halves wall clock.

**Identification is a cascade of increasingly desperate methods**, each only
seeing what the previous one failed on:

| Stage | Method |
|---|---|
| `fingerprint` | Chromaprint acoustic fingerprint per file |
| `identify` | fingerprint -> AcoustID -> MusicBrainz. Authoritative, but weak on Balkan music |
| `textsearch` | search MusicBrainz and Discogs by name |
| `tagseed` | scores *where* a name came from, so a "Lyrics Channel HD" artist tag doesn't outrank a filename. Incremental on size and mtime, so a file whose tags were rewritten is re-read and one that was not is not. Also records what the tags, the filename and the folder each say as three separate observations, in one family, so they can be read side by side without corroborating each other |
| `from_filename` | believe the filename, then ask MusicBrainz to confirm it |
| `webmatch` | YouTube Music, Deezer, iTunes, YouTube, SoundCloud |
| `hints_resolve` | turns links you paste into metadata, via yt-dlp. A wholly decorative bracketed group is removed whole, so `(Lyrics/Tekst)` cannot leave its slash behind, while `AC/DC` and `(Payphone Parody)` are kept. An upload year goes only when the title carried decoration too, so `Sarvagon 2015` survives, and a `\| NCS - Copyright Free Music` slogan is dropped. A pasted search is answered too, but its first result is scored below the auto bar and lands in review, because nobody picked it. A quoted left side followed by a description (`"This is my Biome" - A Minecraft Parody of ...`) is a title and a description, not an artist and a title, so the quoted part becomes the title and the artist comes from the uploader or from you |

**Analysis** is independent of all that, because it reads the waveform and
can't be wrong about which file it's describing:

| Stage | Produces |
|---|---|
| `analyze` | BPM (three engines), musical key -> Camelot, loudness and true peak (ffmpeg EBU R128), danceability, spectral cutoff |
| `dedupe` | files whose fingerprints match: the same recording twice |
| `intros` | which files open with the same recording as other files, for how long, and where the song actually starts. Proposes only: nothing is cut without an answer, because eight NCS tracks share an opening beat and none of them is a bumper |
| `silence` | how much dead air each file opens and ends with, and whether either is safe to cut. Measures the *source*, so the figures never change and trimming can never happen twice |
| `verify_lyrics` | Whisper transcribes the audio and compares it to the fetched lyrics -- independent proof the file is the song we think, plus language detection. Each score records a digest of the sheet it judged, so a track whose lyrics later change is re-scored and one whose lyrics did not is still skipped |
| `lyric_align` | how far each synced lyric sheet is out of step with its audio, by locating the opening lines in a word-timestamped transcript |

**Enrichment** turns what we learned into new search keys:

| Stage | Produces |
|---|---|
| `cascade` | fixpoint loop: each resolver declares what it needs and gives, and keeps firing until nothing new appears. `artist+title -> Deezer track -> ISRC -> exact lookups -> album -> release-group -> artwork` |
| `enrich_release` | years, from album + artist |
| `fetch_art` | downloads artwork, once per album |
| `lyrics_fetch` | LRCLIB first, preferring synced lyrics and choosing by duration match. When LRCLIB has nothing, YouTube Music and then Genius are asked, judged against the same name comparison, so no source gets a looser standard than another. A YouTube Music sheet whose own recording is more than 2 seconds from your file keeps its words and loses its timings here; an LRCLIB sheet carries its duration with it and is judged the same way later, by `write_tags` |
| `genres` | collapses multi-source genre soup into one canonical genre, and holds the whitelist that is the only vocabulary allowed to reach a file |
| `origin` | which country each artist is from, from Last.fm tags cross-checked against ISRC |
| `lastfm_tags` | community tags for every artist and track. Cached, so the ~20 minutes it takes happens once |
| `ncs` | the NoCopyrightSounds catalogue, for the genre it publishes about its own releases. Folder-triggered and genre-only: it never names an artist or a title, so an NCS-looking folder still cannot prove an NCS release |
| `scenes` | picks the ONE genre each track gets, most specific evidence first |

**Repair passes** (not part of `run.py`; run them when you want them):

| Stage | Does |
|---|---|
| `redownload` | re-fetches files whose audio is worse than their container claims, or that you asked for with `--requested`. Downloads into `redownloaded/`, keeps a candidate only if it is measurably better AND the same length, so "improve quality" can never quietly become "change the song". A link you gave for that exact file is used ahead of any search |
| `art_missing` | cover art for tracks with no album behind them -- bootleg remixes, regional uploads. Deezer/iTunes track search, then the YouTube thumbnail, then the artist photo |

**Deciding and writing:**

| Stage | Does |
|---|---|
| `review` | scores everything 0-1 with explicit reasons, applies your hints, sorts into auto / review / suspect, writes the spreadsheets |
| `artist_names` | one spelling per artist: Cyrillic to Latin, channel suffixes off, ALL CAPS down, and typos merged into the confirmed spelling |
| `dedupe_names` | duplicates fingerprinting can't see -- two YouTube uploads of one song are different recordings, so only the name pairs them |
| `yt_links` | which YouTube video each file came from, merged from every source that knows and tiered by how much it can be trusted |
| `write_tags` | copies to `output/_all` and writes every tag, plus `MUZZI_*` provenance stamps. `--prune` deletes output left over from an earlier build |
| `export` | playlists |
| `verify` | reads the output back and reports what needs attention |

`review` runs five times on purpose. It isn't a report, it's the function that
turns evidence into a decision, so it re-runs whenever new evidence arrives.

---

## The review workflow

The pipeline finishes and rebuilds `review/` from scratch, containing only what
it wasn't sure about. The sheets are numbered in the order worth working
through, and a sheet only exists if it has rows -- so an empty folder means
there is nothing left to answer.

| File | Contains | Answer with |
|---|---|---|
| `1 - needs a link.ods` | nothing found anywhere | a URL |
| `2 - confirm the name.ods` | a name was proposed but the filename disagrees | `y` or `n` |
| `3 - check the rest.ods` | everything else, least confident first | anything |
| `4 - trim and lyric timing.ods` | timing, not identity: a long quiet opening, a lyric sheet timed for another edit, or a tail cut a sheet contradicts | `trim=y` or `trim=n` |
| `5 - shared intros.ods` | the file opens with the same recording as other files, often a label bumper | `intro=y`, `intro=n`, or `intro=<seconds>` |
| `6 - confirm the youtube link.ods` | a video was found but not confidently enough to write it | a URL, `y`, or `n` |

Sheets 1 to 5 are written by `review`, the last by `yt_links`, and its number is
derived from how many the first stage writes rather than spelled out, so adding
one there cannot put two sheets under the same number again.

The YouTube sheet's answers go in its own **`link`** column, not `hint`: a bare
`y` in the hint column means the artist and title are right, which is a
different question. Those answers are kept in a `link` column in `hints.tsv`,
alongside the hints, and survive the sheets being rebuilt.

Three answers are understood there: a **URL**, which is used as given; **`n`**,
which stops the file being proposed again; and **`y`**, which means the link
already proposed is the right one. What the sheet proposed is recorded in
`cache/yt_proposed.json` at the moment it asks, because the sheet itself is
rebuilt from scratch every run: without that record a `y` would be an answer to
a question nothing had kept, which is exactly what it was until this was fixed.

The trim sheet's answers go in `hint`, as `trim=y` to cut or `trim=n` to keep
the file at full length. A `trim=n` pins both ends; a `trim=y` releases a cut
the pipeline declined to make on its own, including one a lyric sheet objected
to.

Every sheet carries three columns you do not fill in, all read out of the
evidence store:

- **`checked`** says what was already asked and what it said, counted in
  independence families rather than in sources: `artist: human agree;
  musicbrainz disagree`. Cover Art Archive agreeing with MusicBrainz is
  MusicBrainz agreeing with itself, so it is one voice, not two.
- **`on the file`** says what the file itself claims, spelled out as three
  separate things: `tags: (no artist) - Play Hard | filename: David Guetta -
  Play Hard (ft. Ne-Yo, Akon) | folder: Music Mine`. They are one family, so
  none of them corroborates another and none of them votes. The column exists
  because the pipeline used to fuse them before anything could look: the seed
  was `filename_artist or tag_artist` and the disagreement went with it.
- **`look here`** is a row of clickable links. The first ones open the exact
  record a source returned, built from the identifier it gave: the Deezer
  track, the MusicBrainz recording, every recording filed under that ISRC.
  The rest are searches on each catalogue, for when the answer is not in any
  of them yet.

**Your answers are kept in `hints.tsv`, not in the sheets.** Delete a sheet
whenever you like; the answers in it are already remembered, and an answer
given on a file you later delete as a duplicate moves onto the copy that
survives.

Fill in the **`hint`** column and re-run:

```bash
run.py DIR --from hints_resolve
```

### What you can put in the hint column

| You type | Meaning |
|---|---|
| `y` | the proposed artist and title are correct |
| `n` | wrong, discard the proposal |
| a YouTube URL | use this video's metadata |
| any other link | Audiomack, SoundCloud, Bandcamp -- anything yt-dlp supports |
| a search-results URL | the first result is used |
| `artist: X; title: Y` | type it yourself (`=` works too, as does `version:`) |
| `<url> (Blackbear is the artist)` | a note next to a link overrides the link |
| `drop` | you already have this song; leave this copy out |
| anything else | treated as a note: recorded, changes nothing |

That last row matters: unparseable text used to be written into the title tag,
which turned notes into song names. Anything you type outranks anything a
lookup produced, but only when it's unambiguous what you meant.

**A link that changes the song clears what the old match knew about it.** The
recording ID, album, year, release group and cover art on a proposal belong to
the song the fingerprint picked. When your link names a different song, they
are wrong about the new one, so they are cleared and rebuilt from the link's
own metadata rather than inherited. A link that only respells the same name
(`EDEN - circles` for `EDEN - Circles`) keeps them, judged on the artist and
title together at 0.92 similarity. Measured on the current library: of 93 rows
answered with a link, 46 were a different song and 47 were not.

The same boundary applies twice more. `cascade` records what it grew each
track's facts from and re-enriches a track whose row now names a different
song, instead of keeping the entry forever because the file path had not
changed. And `write_tags` deletes an identity tag it cannot vouch for rather
than skipping it: album, year, publisher, ISRC, track, disc and any
MusicBrainz identifier are written when known and removed when not, on every
container. Before that, a stale value on the source file outlived every
correction, because writing nothing left whatever was already there. On m4a
the track number goes in the native `trkn` atom, which is what players read,
rather than a freeform one almost nothing reads.

### Reading the confidence column

| Score | Meaning |
|---|---|
| `1.00` | you confirmed it, or it came from a link you gave |
| `0.90+` | auto-accepted: fingerprint match, or two catalogues agreeing |
| `0.80` | one catalogue confirmed it -- worth a glance |
| `0.70` | the filename, uncorroborated. Kept, deliberately below the bar |
| below | no identity tags written; the file keeps its original name |

The bar is high on purpose: a wrong artist is worse than a missing one.

---

## The web app

A browser front end for the same pipeline, under `web/`. It is a second view of
the review queue, not a replacement for anything: the queue it shows is built
by the same `review.py` functions that write the ODS files, so the two cannot
disagree, and answers go into `hints.tsv` in the grammar `parse_hint` already
accepts.

```bash
python3 -m venv web/backend/.venv
./web/backend/.venv/bin/pip install -r web/backend/requirements.txt
cd web/frontend && pnpm install && cd ../..

./web/run-dev.sh          # backend on :8765, frontend on :3000
```

What it adds over the spreadsheets:

- **The whole queue and the whole track, at once.** One split view rather than
  a list you leave to see a detail. Any track is one click, `j` and `k` move,
  the number keys answer, and `ctrl K` jumps straight to a track by name.
  Answering advances to the next row.
- **You can see the audio.** A waveform, so the boundary in `intro=7.5` is
  something you point at rather than time by ear. That queue is the largest
  one here: 106 rows against 30 for everything else combined.
- **You can see what each source said.** Every value in `cache/evidence.db`
  for artist, title, album and year, grouped by the value rather than by the
  source, contested fields first. One row means they agreed.
- **Bulk answers, and one undo.** Almost every answer ever given here is a
  bare `y`. A bulk confirm is one batch and therefore one undo.
- **It reads your hint back before saving it.** `redownload` says "read as
  refetch", not "read as note". Issue #63 shipped 28 tracks as
  `Adele - redownload` because nothing said so at the time.
- **The auto-accept bar, with the cost of moving it.** A histogram of every
  confidence in the library with the bar drawn across it. Measured here, 1653
  of 1723 tracks sit above 0.95, so the only move that changes anything is
  between 0.90 and 0.95.

Two processes, because they need two interpreters: the backend imports
`review.py`, which reaches beets, so it runs a worker under the pipeline's own
venv while the web process carries only fastapi. Point
`MUZZI_PIPELINE_PYTHON` at that interpreter if it is not at `.venv/bin/python`.

Types come from the backend. Pydantic models in `web/backend/app/schemas/` are
published as OpenAPI, and `pnpm generate:api` turns that into TypeScript types
and Zod schemas; every response is parsed rather than cast.

Answers are written to `cache/app.db` as an append-only log and merged into
`hints.tsv`, which stays the record. Undo writes back only the rows the undone
batch touched, so taking back three answers changes three lines and nothing
else.

**The spreadsheets stop being an input.** `load_hints` normally folds
`review/*.ods` in last, so a sheet beats `hints.tsv`, which is right when the
sheet is how you answered and wrong once the browser is. The web app passes
`sheets=False` everywhere and runs `run.py --no-sheets`, so with the GUI in use
nothing writes or reads `review/`. A plain CLI run is unchanged and still gets
its sheets; pass `--no-sheets` there too if you have stopped using them.

The landing page at `/` is static and server-rendered. `/review` is
`Disallow`ed in `robots.txt`, because it lists real filenames.

Eighteen of the twenty-one option switches drive a real `run.py` flag. The
three that do not are shown disabled with the reason, which is worth reading
for two of them: turning off the identity tags or the measured ones would mean
skipping a write, and `write_tags` writes those frames when it knows the fact
and deletes them when it does not. Skipping would leave whatever the download
claimed, so the switch would keep a wrong artist rather than write no artist.
Transcription is the third, and Whisper mode B has not landed.

**Not built yet.** Pasting a link or dropping files starts nothing: the intake
says so rather than pretending. A folder path on this machine runs today.

## Hand-maintained config

| File | For |
|---|---|
| `config/bpm_overrides.json` | per-track BPM corrections, so tag, filename and playlists can never disagree |
| `config/artist_aliases.json` | pinned artist spellings (`Joško Čagalj Jole` -> `Jole`) |
| `config/artist_overrides.json` | artist pins keyed by YouTube video id |
| `config/scenes.json` | the scenes no database has -- Croatian Trap, Croatian Trash, Ex-YU. An artist can belong to two |
| `config/config.yaml` | beets settings; the Discogs user token lives here, not in `secrets.json` |

`scenes.json`, `artist_aliases.json` and `artist_overrides.json` ship filled in,
because they are the part no API can give you and they are a working example of
each format. `bpm_overrides.json` does not: it is keyed by real filenames, so
publishing one is publishing a track listing. Copy
`config/bpm_overrides.example.json` and build your own.

---

## Design notes worth knowing

**ReplayGain, and why -14 LUFS.** These files span **24 dB** of loudness, from
-27.3 to -3.4 LUFS, median -9.7. That is what an un-normalized library sounds
like: `yt-dlp` fetches YouTube's original audio, and YouTube's own -14 LUFS
normalization is applied at playback and never written into the file. Without
ReplayGain, one track arrives at a comfortable level and the next is inaudible.

Every file therefore gets `REPLAYGAIN_TRACK_GAIN` and `REPLAYGAIN_TRACK_PEAK`,
plus album equivalents where an album is known, plus
`REPLAYGAIN_REFERENCE_LOUDNESS` so a later retag can tell which target produced
the numbers. The reference is **-14 LUFS**, not the ReplayGain 2.0 default of
-18. -18 was calibrated in 2001 against pre-loudness-war masters; against a
library whose median is -9.7 LUFS it attenuates almost everything by 8-9 dB.
Namida applies gain as a plain volume multiplier, so -18 LUFS puts the median
track at 35% of the volume slider. -14 puts it at 55%, and matches what
Spotify, YouTube, TIDAL and Amazon normalize to.

Gain is capped so the true peak after it cannot exceed **-1 dBTP** (EBU R128,
the same thing loudgain's `-k` does). This matters more at -14 than at -18:
lossy decoding routinely overshoots full scale here, peaks of 1.2 to 1.5 are
ordinary, and without the cap 80 files would clip outright.

Support matrix, per the rule in AGENTS.md:

| Player | What it does with these tags |
|---|---|
| **Namida** | Reads `REPLAYGAIN_TRACK_GAIN` in either case, on ID3 and MP4 alike, and prefers track gain over album gain. Applies it as a volume multiplier clamped to 1.0 on mobile and 1.3 on desktop. Ignores the peak tags. **On Android its default mode is `loudness_enhancer`, which uses an effect that can only amplify -- and 97% of these gains are negative, so it does nothing. Set ReplayGain to `volume` instead.** |
| **Samsung Music** | Ignores ReplayGain entirely. Harmless: it plays the file as it is, which is what it did before. |
| Generic Android (Poweramp, Musicolet, Retro Music, Symfonium, AIMP) | Symfonium and Poweramp honour the standard tags; the rest ignore them and play unchanged. Nothing depends on any of them. |
| VLC, foobar2000, mpv | Read the uppercase spelling, which is what is written. |
| Kodi, IDJC | Read **only** the lowercase spelling and will not see these. Known and accepted: neither is a target player. |

Uppercase is the ReplayGain 2.0 spelling and what loudgain writes by default,
so it is what is written here. FLAC and Ogg treat the name case-insensitively
and are unaffected either way.

**Loudness is measured by ffmpeg, not Essentia.** Every other measurement in
`analyze` comes off one mono Essentia decode. Loudness does not, for two
reasons. Essentia's `LoudnessEBUR128` only accepts a stereo signal, and handing
it the mono decode duplicated into both channels read this library **0.76 dB
quiet, sd 0.46** -- BS.1770 sums channel energies, so a downmix in both
channels loses up to 3 dB on wide mixes. And Essentia's `TruePeakDetector`
costs **13.3 s/track** against 15.5 s for the entire rest of the analysis,
while ffmpeg returns loudness and true peak together in about 1.9 s.
`pipeline/loudness.py` is that one measurement, imported by both `analyze.py`
and `tools/audit_truth.py` so the pipeline and the tool that grades it cannot
drift apart.

**Anything that edits an output file after tagging invalidates its
ReplayGain.** `cache/analysis.json` describes the *source* files; `write_tags`
copies those into `output/_all`. Re-encoding a copy, or otherwise touching its
audio, leaves the tags describing audio the file no longer contains.

Trimming silence is the exception, and it is worth naming because it looks
like the rule. Measured on six trimmed files with cuts of 0.5 to 4.7s,
integrated loudness moved 0.00 dB on all six and true peak moved 0.00 dB on
five and 0.10 on the sixth: BS.1770 gates silence out of the integrated
figure, and a region quiet enough to cut cannot hold the peak. The trim stage
therefore owes the loudness stage nothing. The same argument covers the tail,
which is cut by the same lossless frame-copy and is silent by the same
measurement.

`analyze.py --refresh-loudness` will **not** catch this, and cannot: it
re-measures the source, which did not change. Nor will `--force`. The check
that does catch it is `tools/audit_compare.py`, which measures `output/_all`
itself and reports the written gain against the real file. So a stage that
edits output audio owns re-tagging what it edited, and the audit is what proves
it did.

**Dead air comes off both ends, and a lyric sheet can veto the tail.** The
head keeps 0.04s and sends anything over 10s to be looked at, because a long
quiet opening is usually a quiet intro. The tail keeps 0.5s and has no such
ceiling, because a long quiet ending is dead air: measured across the library,
32% of files end with 3s or more, the worst with 35.9s, and the longest cases
are true digital silence rather than a fade. Both figures are measured on the
source with the same filter and the same thresholds, so they are comparable,
and both are stamped into the copy (`MUZZI_TRIM`, `MUZZI_TRIM_TAIL`) so a
changed policy re-makes the file instead of cutting it twice.

What guards the tail instead of a ceiling is the lyrics. If a synced sheet
still has a line sung inside the stretch about to be removed, two measurements
contradict each other and the one that deletes something does not win by
default. The pipeline settles what it can on its own: a sheet whose timings
were already refused contributes no timestamps to the output, so there is
nothing left to contradict. What it cannot settle goes to sheet 4 naming the
line and the second, where `trim=y` cuts it anyway and `trim=n` keeps the file
whole for good. Cutting the end moves no timestamp, so unlike the head this
needs no `.lrc` re-timing.

**A label bumper is cut from an answer, never from a measurement.** `intros`
finds files that open with the same recording as other files and proposes a
length; sheet 5 asks; `intro=y` cuts that one file, `intro=n` keeps it, and
`intro=7.5` cuts the length you timed yourself, on any file whether or not the
detector grouped it. Three things have to agree before a second comes off: a
shared opening was measured, you confirmed it, and the file on disk is still
the one that was measured, so an answer cannot survive onto a copy fetched
since. The length is not the shared run itself: that run stops at the last
fingerprint item both files agree on and so undershoots the boundary, and the
cut is snapped to the silent gap the bumper hands over across where there is
one. What comes off is stamped as `MUZZI_TRIM_INTRO` beside the total, so
answering `n` later re-makes the file whole rather than leaving a one-way door.

The same lyric veto guards the head, turned around. Sheets come from LRCLIB
and Deezer, timed to the commercial master, so a rip carrying a bumper lags its
own sheet by exactly the bumper and removing it is what puts the two back in
step: every timestamp lands after the cut and there is nothing to ask. The
conflict is a sheet already in step with the rip that still has words inside
the opening about to go, and the cut is refused there. An offset that was never
measured is not a conflict, because there is no second measurement to prefer.

The two answers do not expire the same way, which matters after a swap. An
`intro=y` disarms itself: it needs the measured length and a file whose size
and mtime still match the measurement, so a copy fetched since is not cut. A
length you typed has no such condition, deliberately, because it is the escape
hatch for openings the detector never grouped and there is nothing to match it
against. Change those rows to `intro=n` once a clean copy is in.

Cutting is lossless (`-c copy`, so the rest of the file is bit-identical), and
`redownload.py --intros` still looks for a clean copy first, which is the
better artifact where one exists. It accepts that copy at either the original
length or the original minus the bumper, and keeps the bandwidth bar the
`redownload` hint waives: a worse-sounding release with no intro is not an
improvement on a good rip with its intro removed.

`MUZZI_TRIM_INTRO` records how much of the head cut was a confirmed bumper: a
`TXXX` frame on ID3, a `----:com.apple.iTunes` freeform atom on MP4, written
only when there is a cut and deleted when there is not.

| player | what it does with `MUZZI_TRIM_INTRO` |
|---|---|
| Namida | ignores it, and plays a file that starts on the song |
| Samsung Music | ignores it, and reads the shifted `.lrc` sidecar as before |
| generic Android | ignores it |

Namida, Samsung Music and generic Android players all ignore it, so nothing
here depends on any of them reading it. It exists so a later run can tell a
file deliberately cut from a file that was always short. What those three see
instead is the audio: a stream copy that starts on the song, with the embedded
sheet and the sidecar shifted together by the same amount.

**BPM.** Three engines vote (Essentia RhythmExtractor2013 multifeature, degara,
PercivalBpmEstimator). Validated 20/20 within 4% against published values for
well-known tracks. On an octave disagreement the **lower** value wins, because
tempo-matching by feel is the point. Deezer publishes a tempo for about a third
of tracks; where it disagrees by something other than an octave it has been
right every time it could be checked by hand, so those are corrected outright.

**An ISRC is exact about the recording and not about the row that holds it.**
`Counting Stars` resolves to four MusicBrainz recordings under one ISRC, and
MusicBrainz documents no order for that list, so taking the first picked an
arbitrary one and picked a different one on different days. That is worse than
it sounds, because `recording_id` is the key the next lookup uses for album,
year, genres and the release group, and one of Bon Jovi's "It's My Life" ISRCs
resolves to a radio live session. The recording is therefore chosen: one that
agrees with the name already held, never one that is a different version of it,
and the MBID breaks the remaining tie so the same question gets the same answer
twice.

**Version markers are never crossed.** `Animals` and `Animals (Balkanik Remix)`
are two songs. Searches that strip `(Remix)`, `(Cover)` or `prod. by` to widen
a query get their results checked for the marker before anything is believed --
otherwise the catalogue confidently returns the original and you tag a cover as
the real thing.

**Duration is a tie-breaker, never a veto.** These files are YouTube rips with
intros the streaming single doesn't have. A 20-second gap is normal, and gating
on it threw away a third of the correct matches.

**The "better file" is chosen by measured spectral cutoff**, not by claimed
bitrate -- a file can claim 320kbps and be a 128kbps transcode. On this library
the old MP3 rips beat the newer YouTube AAC 315 times out of 322. Because
quality and identification are independent, the surviving copy inherits the
best identity in its duplicate group.

**Fingerprints are never truncated for keying.** 330 files here share only 321
distinct 52-character prefixes, so a prefix-keyed cache silently overwrites
other tracks' data.

**Downloads are m4a, not `bestaudio`.** yt-dlp's best audio for these tracks is
Opus in a `.webm` container. Samsung Music plays mp3, m4a, mp4, 3gp, 3ga, ogg,
oga, aac and flac -- not webm -- and Essentia cannot decode it either, so the
files would be both unplayable and unmeasurable. The Opus stream is ~136k
against AAC's ~130k; six kilobits is not worth a file that will not open on the
device this exists for.

**The YouTube link goes in the comment, but only when it is provenance.**
Namida links a local track to its video by reading a URL out of the comment
tag, which is why the 124 m4a files downloaded through it already worked -- the
comment survived because `write_tags` copies the file before tagging. So the
comment is where the link belongs, with one restriction: it is written only
when the link says where this audio *came from* (the file's own comment, a link
you typed, a redownload we kept). A link merely found by searching is a video
*of* the song, not the source of these bytes, so it goes to `TXXX:YOUTUBE_ID`
where a player will not act on it. `YOUTUBE_TRUST` says which kind it is.

ffmpeg is the reason MP3s had none of this. yt-dlp maps the video URL onto both
`purl` and `comment`, but ffmpeg writes `comment` into a `TXXX:comment` frame
on MP3 rather than a real `COMM`, and drops `purl` from m4a entirely -- so the
convention works on m4a and silently fails on MP3. Writing `COMM` directly with
mutagen is what fixes it.

**A link is never rejected for being the wrong length.** `redownload.py` vetoes
a candidate whose duration drifts more than 8 seconds, because there it stops
"improve quality" from becoming "change the song". Reused as a link filter that
same rule throws away 35 of the 171 links in `hints.tsv` -- a fifth of the
answers given by hand -- because these files are YouTube rips whose intros the
streaming single does not have. Origin evidence is therefore never
duration-checked; only a lone search result is, and with a 30-second window.

**Odesli was measured and dropped.** It looked like the obvious way to turn an
ISRC into a YouTube link. It answers by platform id (a bare ISRC is a 400), and
five lookups -- including mainstream tracks whose videos certainly exist --
returned no YouTube entity at all. MusicBrainz `url-rels` is the source that
does work: on a 24-recording sample, 3 carried a `free streaming` YouTube link.

**Artwork has to belong to the album the file is tagged with.** A cover and an
album name used to be written by adjacent lines that behaved differently:
`album` loses to the seed and to MusicBrainz, which both outrank Deezer, while
`cover_url` had no competing source and was written unconditionally. The track
then carried one record's name and another record's sleeve, and nothing
compared them.

It goes wrong where the catalogue is thinnest. Deezer substitutes a
compilation for an artist whose real albums it does not carry, so every song by
that artist matches into it and inherits its cover: four Toše Proeski tracks
with three different album tags all took the sleeve of a 36-track collection.
Across the library 23% of Balkan tracks with art shared an image with a track
whose album differed, against 15% of the rest, and every one arrived through a
text-matched streaming source. Cover Art Archive, keyed to a release MBID,
produced none.

Refusing a mismatched sleeve is not the same as going without it. `cover_url`
left unset is exactly what makes the Cover Art Archive resolver eligible, since
a resolver only fires while its output is still missing, so Deezer answering
first was what kept the authoritative source from ever being asked. On a
182-track sample the refusal moved 45 covers from Deezer to Cover Art Archive
and took cross-album sharing from 11 to 0, at a cost of 6 to 14 tracks that now
have no embedded art at all and are left to `art_missing`.

The same rule reaches the fallback search in `enrich`, which took result number
one with no comparison at all: the query issued for `CVIJA X TEODORA - NOKAUT`
read the artist as `Lyrics Video`, and its first hit was embedded and shared
with an unrelated Rasta track.

**Cover art is square, 600x600 JPEG.** Players crop or stretch anything else.
YouTube thumbnails are 16:9, so they are centre-cropped, and anything under
400px is discarded -- YouTube answers a missing `maxresdefault` with a grey
placeholder rather than a 404, so size is the only way to spot it.

**Essentia must not be used in threads or across a fork.** It segfaults in a
ThreadPoolExecutor and corrupts the heap when inherited by a forked worker
(`munmap_chunk(): invalid pointer`). Where it has to run concurrently, it runs
in genuinely separate interpreters.

**A hint that cannot be parsed is a note, not a title.** Free text used to
become the title tag, which turned "same as the one above, you didn't merge"
into a song name and lost three real titles entirely. The first fix only
caught the wordy half, text that read like prose or ran past eight words, so
a one-word instruction still became a title: 28 tracks shipped as
`Adele - redownload` at confidence 1.0, auto-accepted, never queued for
anyone to see. Bare text is now a note whatever its length. Across every
hint ever given here, all 31 bare hints were notes and none was a title. To
set a title on purpose, write `title: Beograd`.

Being a note is not the same as being ignored, and `redownload` is the case
that proved it. Written 28 times, it was correctly refused as a title and then
nothing else claimed it, so it sat in `hints.tsv` describing an instruction no
stage acted on. It is now its own answer: `redownload.py --requested` fetches
exactly those files, with no bandwidth bar, because you listened to them and
that is a better measurement of "this sounds wrong" than a spectral cutoff.
Several of the 28 measure well above the bar, one at 18.6 kHz, so the
quality-driven selection was never going to reach them.

**The duplicate keeper inherits the group's best identity.** The keeper is
chosen on audio quality, which is independent of how well a track is
identified -- so without this, confirming a match on the lower-quality copy
silently did nothing and the survivor shipped with no identity tags at all.

**`analyze` runs before `dedupe`, never after.** dedupe chooses which copy of a
song to keep by measured spectral cutoff, so running it against an
`analysis.json` that predates the newly-added files gives every new file no
quality figure at all -- and it loses by default. This kept the worse copy of
69 songs, including a 10.3kHz mp3 over a 15.7kHz replacement.

**The output folder is rebuilt, not appended to.** `output/_all` has no memory of
which build wrote what, so a file whose source later became a duplicate loser
stayed there forever and the library quietly grew a second copy of 59 songs.
`write_tags` now reports leftovers every run and `--prune` removes them. It
refuses to delete a leftover that is the only copy of its song: that means
something upstream dropped a track, and hiding it would be the worse failure.

**Non-MP3 files get the same tags as MP3s.** m4a is a quarter of this library.
The MP4 path used to write identity and BPM but not `QUALITY`, `MUZZI_SOURCE`
or the rest, and the "Check quality" and "Needs identification" playlists are
built by reading exactly those two tags -- so a quarter of the library could
never appear in them. Freeform MP4 atoms also hold raw bytes: `str()` on one
yields `b'hr'`, which is not a language code and produced a crate named after a
Python literal.

**One genre per track, most specific evidence first.** Players show a single
genre, so this is a ranking problem: hand-maintained scene first, then Last.fm
scene tags, then Discogs *styles*, then the Deezer genre as a floor. Discogs
styles are the specific ones -- it calls Grse and Vojko V "Trap" where Last.fm
has no trap tag for either. Nothing is invented: a track with no evidence gets
a blank genre, because a blank field beats a wrong one.

A Last.fm tag has to clear three bars before it becomes a genre: enough weight
to be more than one person, at least a quarter of that artist's top tag, and
used on at least three artists in the library. Without the last one, free text
produced genres called "5 Stars", "Brcko", "Gazda Paja" and "Glee". Nationality
is filtered out entirely -- "German" is not a genre, and "Serbian" says nothing
the Language crate does not.

**The vocabulary is a whitelist, and it is the last word.** Those bars still
let free text through, because the bottom two sources wrote whatever the API
answered: the Deezer genre and the shared-tag fallback between them produced
71 distinct genre strings, including "ballad", "club", "Rnb", "contemporary
r&b", "Dance" next to "dance" and "Pop" next to "pop". A blocklist has to
guess what an API will say next, which is why the old one had to name "Glee"
and "Gazda Paja" individually. `genres.GENRES` names the ~24 strings allowed
to reach a file instead, `genres._MERGE` folds the synonyms into them, and
`genres.allow()` is the single gate every source passes through. Anything it
cannot place produces no genre. The same list collapses five rap names into
Hip-Hop and drops the ampersand from genre names, because players split a
genre string on `&` and `/` and turned "R&B / Soul" into a genre called "R".

Scene names from `config/scenes.json` are deliberately *not* gated. That file
is hand-written, so it is already a whitelist, and gating it would mean a
scene you add there vanishes unless you remember to add it in a second place.

**Some scenes exist only as a list.** "Croatian Trap" and "Croatian Trash" are
things people book festivals around and record blogs catalogue, and nowhere in
any database. `config/scenes.json` holds them by hand. An artist can be in two:
Prljavo kazaliste are both Ex-YU and Croatian Trash, and ID3v2.4 lets one TCON
carry both values -- a player showing one genre takes the first, one showing
all gets both.

**Between two copies of a song, the shorter one wins.** Quality decides when
they are the same length, but past about fifteen seconds the difference is an
intro, an outro or a spoken channel tag rather than more song: "Prevarena" is
4:31 and 5:19, and the 5:19 is the official video with a long cold open. This
also means length alone no longer splits a group -- the fingerprint has already
said they are the same recording.

**"Croatian" and "Serbian" are artist origin, not language.** No language
detector will split BCMS, and it is right not to: it is one pluricentric
language, and every Balkan track here is tagged `hr`. Origin is a different
question and is answerable -- Last.fm tags artists by nationality, and the
ISRC we already hold names the label's country. So the crate says where the
artist is from, which is what makes it browsable; a Croatian artist singing in
English still lands in Croatian.

Last.fm is keyed by name and collides badly: "Rasta" returns a Belarusian
melodic death metal band, and our own MusicBrainz id for that artist points at
the same wrong band. A Last.fm answer is therefore only believed when it names
a Balkan country at all -- otherwise the name has landed on someone else and
the ISRC decides.

**Lyrics are matched on artist, not just title and length.** LRCLIB holds
several entries per title and ranking them by duration alone fetched JoelB's
"MAMBA" for Grse's and a Polish "Kawasaki" for Rasta's -- whole songs in the
wrong language, embedded as if they were right, and then used to decide the
track's language. Serbian and Croatian also transliterate foreign words
("Kawasaki" is filed as "Kavasaki"), so those spellings are tried before
giving up.

**Lyrics are not embedded when the audio argues against them.** An
instrumental with under three transcribed words still gets 4000 characters
offered to it, which is how NCS tracks shipped with someone else's words. A
mismatched artist alone is not disqualifying -- where a file's own tags said
"various", LRCLIB's answer was the correct one -- but a mismatch that
verification also fails to confirm is.

**Language comes from the lyrics, not from Whisper's guess.** Whisper reports a
language for anything, including silence, and reports it confidently -- ten
near-instrumental NCS tracks came back as Khmer at up to 0.84, which put a
`Language - km` playlist on the phone. Fetched lyrics are text a person wrote,
so detection on them is decisive where Whisper is not (two Colonia tracks it
called Khmer are Croatian at 0.9999). The transcript is used only when the
lyrics matched it and it holds enough distinct words to be evidence of
anything.

**A re-download must match what was asked for, and no video is used twice.**
A YouTube Music search for "Courtney Parker - Her Last Words" returned B-Mike's
"Baby Don't Cut" as its first hit. Nothing checked the result, so two unrelated
songs were both replaced by that one recording -- which made the files
byte-identical, chained the two songs into one duplicate group, and nearly
dropped one of them from the library entirely.

**Two songs can share a title and a running time.** Names are never enough to
merge on. dedupe checks length, tempo (allowing an octave), version markers and
the acoustic fingerprint: The Kid LAROI's "WITHOUT YOU" is 182.1s and Avicii's
"Without You" is 181.7s, and matching on filenames alone merged them. They are
93 and 134 BPM, and their fingerprints agree no better than chance.

dedupe.py compares fingerprints within +/-8 frames, which is why it cannot pair
two uploads of one song -- a different intro moves them much further apart. Over
a wide offset the same fingerprints separate cleanly: genuine duplicates here
score 0.02 to 0.44 bit-error, two different songs score 0.501, so 0.47 vetoes
the unrelated without splitting anything real.

**A link is worth a second attempt.** yt-dlp supports a site until the site
changes; its Audiomack extractor has returned 404 since that API moved, which
made a perfectly good link useless. When it fails, the page's OpenGraph and
schema.org metadata are read instead -- which is how "Daj mi snagu" was
resolved, duration and all. It reads only what a site states about itself in a
standard format: guessing at page layout would break at the next redesign,
which is the failure being worked around.

**A note is not an answer.** The sheets are read after `hints.tsv` so a fresh
answer overrides a stale one -- but that let "same as above, forgot to merge",
left in a sheet from before, throw away a link typed today. Free text can no
longer displace a real answer, in either direction.

**Playlists are rebuilt, not added to.** Same reasoning as the output folder: a
crate that stops existing leaves behind a stale `.m3u` that still lists real
files and looks entirely valid on the phone.

**A playlist needs 15 tracks, and has to be something the player cannot do
itself.** Genre playlists were built from the same `TCON` the player groups
by, so they could only ever repeat its own genre menu; only the hand-curated
scenes are worth a list, because nothing but `config/scenes.json` knows them.
The 15-track floor removes the rest of the noise, and `export` prints what it
pruned rather than pruning quietly, because a silent cap reads as "everything
is here". `Language` is exempt: Montenegrin and Macedonian are real
distinctions that happen to be small, and `Language - Other` is the catch-all
the tail already folds into.

**Analysis is keyed by fingerprint AND path.** Two files can share a
fingerprint and still both need measuring -- the same song downloaded into two
source folders, or an mp3 and an m4a of one master. Keyed on the fingerprint
alone, the second file had no analysis under its own path, so dedupe could not
measure it, could not drop it, and shipped the song twice under two names.

**Long jobs need `setsid`.** Backgrounding a stage as a child of the shell means
session teardown kills it mid-run.

---

## Layout

```
run.py                  the only entry point you need
pipeline/               one file per stage, each runnable alone
tools/                  standalone helpers (sample, snapshot, snapdiff,
                        relocate, explain)
config/                 keys and hand-maintained corrections
                        (config.yaml is yours and gitignored: if you
                        have one from before the rename, point its
                        `directory:` at ../output/_all)
cache/                  every stage's output; safe to delete, expensive to rebuild
output/_all             the result
output/playlists        .m3u playlists
review/                 numbered spreadsheets, only what needs your eyes
baseline/               frozen verification samples and before/after snapshots
hints.tsv               every answer you have ever given
```

Everything below `run.py` in that list is created at runtime and none of it is
in the repository - `cache/`, `output/`, `review/`, `hints.tsv`, the venv, the
`fpcalc` binary and the Whisper weights are all gitignored. A clone is the code
and the curated config, nothing else. That is deliberate: `hints.tsv` and the
tagged output describe a specific person's music library.

## Re-running

Re-running over the same sources gives the same output: every stage reads its
own cache and redoes only what is missing, and the decisions are deterministic
(verified by running them under different hash seeds).

Deleting `cache/` is a different matter. The pipeline would rebuild, but not
identically: it asks services whose answers change. Last.fm tags are edited,
Deezer adds releases, LRCLIB gains lyrics. The result would be as good or
better, not byte-for-byte the same. `hints.tsv` is the part that must survive --
it holds every answer you have given, and nothing can reproduce it.

Each `pipeline/*.py` runs standalone with `--help` and its docstring explains
what it does and why it does it that way.

## Verifying a change

One track is not evidence. A fix checked against the track that prompted it
cannot show the two things that actually go wrong: a fix that did nothing to
most of what it was meant to fix, and a fix that also changed something else.

Freeze a sample, snapshot it, change the code, snapshot it again, diff:

```bash
P=./.venv/bin/python
$P tools/sample.py --issue m4a-genres --add "artist:Rasta"  # freeze a 10%
$EDITOR baseline/m4a-genres/targets.txt                     # BEFORE the change
$P tools/snapshot.py --issue m4a-genres --label before
# ... make the change ...
$P tools/snapshot.py --issue m4a-genres --label after
$P tools/snapdiff.py --issue m4a-genres --by-cohort
```

`relocate.py` is for after you move your music. Fourteen caches are keyed by
absolute path, two of them hours of Whisper apiece, so a move without it
rebuilds all of that in silence: a cache miss is not an error, the stage
simply does the work again.

```bash
$P tools/relocate.py "/old/Music Mine=/new/Music Mine"          # reports
$P tools/relocate.py "/old/Music Mine=/new/Music Mine" --apply
```

`hints.tsv` needs nothing, being keyed by filename. `fingerprints.json` keys
on `path|size|mtime`, so use a move that preserves the modification time
(`mv` and `rsync -a` both do) and check that `fingerprint` then reports
everything cached.

`snapdiff.py` sorts every difference into **fixed** (declared and changed),
**missed** (declared and unchanged, so the fix did nothing), **collateral**
(changed and never declared) and **vanished** or **appeared** (no longer
written at all, or written now and not before). It exits non-zero on missed,
on collateral, on a target that resolves to no sampled track, and on an
undeclared appearance or disappearance. Declaring a track that a fix is meant
to drop marks the removal intended, so a dedupe fix does not report its own
success as a regression.

Declaring the targets first is what makes any of this possible: without an
intent to compare against, a diff can only say what moved, not whether it
should have.

`--by-cohort` splits every one of those counts twice: by artist locale
(Balkan or not, using the same `likely_balkan` heuristic the pipeline itself
uses, imported rather than reimplemented) and by container. A change can
improve the totals while making half the library worse, and these are the two
halves it happens on. m4a is a quarter of these files and the MP4 tag path has
silently written fewer tags than the MP3 one before; the Balkan tracks are the
ones MusicBrainz, Last.fm and every lyric database are thinnest on, so a new
source that helps the English-language half and does nothing for the rest
reads as an improvement until the split is visible.

It also counts **false auto-accepts**: rows that were tiered `auto`, meaning
the pipeline said it did not need you, and whose artist or title then moved.
That number is the one worth reading first. A track going to review is
annoying; a track shipping a wrong artist without anyone being asked is the
failure everything else here is arranged to prevent.

`--level cache` (the default) reads the stage caches and takes seconds.
`--level out` reads what actually landed in `output/_all`: filenames, tags, the
`.lrc` sidecar, artwork and playlist membership in both M3U forms. Build that
output for the sample alone, into a scratch directory, rather than rebuilding
the library:

```bash
$P pipeline/write_tags.py --only baseline/m4a-genres/paths.txt \
   --out /tmp/output/_all
$P tools/snapshot.py --issue m4a-genres --label before \
   --level out --out-dir /tmp/output/_all
```

`--out-dir` has to name the same scratch directory the subset was built into.
Left off, it defaults to `output/_all` beside this checkout, and the snapshot
records a build that has nothing to do with the one just made.

Pointed at the main checkout's `output/_all`, which every session shares,
`snapshot.py` refuses unless you pass `--allow-shared-read`. That check
recognises the shared output whether it sits inside the checkout or is a
symlink to another filesystem, so moving `output/` to a bigger partition does
not quietly switch the guard off.

`baseline/` is gitignored: it lists real filenames, so it describes the library
the same way `hints.tsv` does. Delete `baseline/<issue>/` when the issue is
closed.

---

## Timed lyrics, and where they come from

LRCLIB first. When it has nothing, or when what it has carries no timings, the
others are asked in this order:

| Source | Gives | Publishes a duration | Note |
|---|---|---|---|
| **LRCLIB** | timed | yes, for the sheet | Asked first; the only one whose duration belongs to the lyrics rather than to a recording |
| **Deezer** | timed | no | Asked by the exact track id the cascade already resolved, so it does no searching |
| **YouTube Music** | timed | yes, for its track | Carries the regional releases LRCLIB has never been given |
| **Genius** | words only | no | Untimed words still beat timed words belonging to a different song |

A source that publishes a duration has its timings dropped, keeping the words,
when that duration is more than two seconds from your file: the sheet was
timed against a different edit. A source that publishes none is judged on the
same rule later, by `write_tags`.

### Words and timings are scored apart

A lyric sheet answers two questions and they fail apart. *Are these this
song's words* is about the text; *were these timings written for this edit* is
about the numbers. A sheet can be the right song and still be timed against a
different master, and that is the common case rather than the odd one: the
median sheet here is 0.6s out, but 315 of 1178 are more than 2s out and one
was a 108-second sheet beside a 289-second file.

Answering them together is how good words come to certify bad timestamps, so
`pipeline/confidence.py` scores them separately and the words survive when
only the numbers fail. Both bars are 0.5, so a score reads the same way
whichever half it describes.

The scores are numbers rather than verdicts, which is the part that is new. A
sheet matched at 0.55 used to be the same thing as one matched at 1.00, and a
sheet timed 1.9s out the same as one timed exactly. A run now says how much of
what it wrote only just cleared:

```
    synced .lrc sidecars                82
    lyrics refused, wrong song           8
    timings refused, wrong edit         18   (words kept)
    words accepted below 0.80            1
    timings accepted below 0.80         16
    timings unjudged, no duration        1   (source publishes none)
```

The last line is its own state on purpose. Deezer publishes no duration for a
sheet, so its timings cannot be judged this way at all, and *not evidence of
wrong* is not the same as *evidence of right* even though both are written.

`write_tags` no longer holds its own copy of either rule. It asks
`confidence.py` for a score and compares it to that module's bar, so the
number a report shows and the boolean the gate applied cannot disagree.

**Escalating on absence alone was leaving timed lyrics on the table.** LRCLIB
answering with untimed words counts as an answer, so nothing else was ever
asked, and 196 entries stayed plain for good even where the same song exists
timed elsewhere. Measured on a frozen 160-track sample, asking again when the
answer has no timings gained 12 tracks: **8 Balkan and 4 not, 14% of that
cohort against 4% of the rest**, with nothing lost. Deezer supplied 11 of the
12.

When LRCLIB has already given words, only a *timed* answer is taken. Swapping
one set of untimed words for another changes the provenance and nothing else.

**Deezer needs an `arl` cookie** from a free account, in `deezer_arl`. It is
unofficial and it expires when you log out, which is precisely why it is
probed: an expired cookie leaves Deezer's public search working perfectly
while every lyric lookup returns nothing, and without a probe that reads as
"Deezer has no lyrics for your music". Without the cookie the source reports
itself unconfigured and the other two carry on.

Asking by track id rather than by search is the reason this one is safe.
NetEase was measured answering HTTP 200 with well-formed timed lyrics for a
completely unrelated song, and the only thing in its way was the name
comparison. Here there is no search step to go wrong. See `PLAN.md` for that
measurement.

## When a source is down

A source that is down does not say so. It returns nothing, and nothing is
exactly what a source with no entry for your song returns. Those are opposite
facts wearing the same clothes: one may be written down and believed for a
month, the other has to be retried within the hour.

```bash
./.venv/bin/python pipeline/health.py
```

Each source is asked one question whose answer is already known, once every
ten minutes, shared across the eight stages of a run. The probe checks the
**answer**, not the status code, because a status code proves nothing here:
Deezer returns 200 with an error object in the body, iTunes returns 200 with
zero results when it is throttling, and a captive portal returns 200 with a
login page.

Three things follow, and they are what the check is for:

- **A dead source shrinks the denominator.** Two catalogues agreeing out of
  two that were reachable is weaker evidence than two out of three, and if the
  one that was down is simply missing from the list it reads as the stronger
  case. `webmatch` records which sources it could ask, not only which
  answered.
- **Nothing a dead source failed to say is cached.** The lyric fetcher already
  separated "LRCLIB had nothing" from "LRCLIB could not be reached"; now every
  source does, and a source known to be down is not asked at all, so its
  absence is recorded the same way for every track instead of depending on
  which individual calls happened to time out.
- **A conclusion reached during an outage is provisional.** A cached
  `webmatch` entry used to settle the matter for good, so a track that scored
  0.80 while Deezer was refusing requests for ten minutes kept that score for
  ever, and the only way back was `--force` over the whole library. Those
  entries are re-asked instead.

A source nobody gave a key to is reported apart from one that is down: nothing
is wrong with it and nothing will come back. A source nobody wrote a probe for
keeps being asked, because it should be disabled by a decision and not by an
omission.

## Why a track says what it says

The stage caches hold conclusions: one artist, one album, one lyric sheet.
That is enough to tag a file and not enough to know how much to trust it,
because three catalogues agreeing and one catalogue answering alone look
identical once the losers have been thrown away.

`cache/evidence.db` keeps the answers instead. One row per source per
question, never collapsed:

```bash
./.venv/bin/python pipeline/evidence.py --backfill   # seed from the caches
./.venv/bin/python tools/explain.py "Colonia - Najbolje"
./.venv/bin/python tools/explain.py "Elitni Odredi" --field artist
```

`explain.py` finishes with the records the track resolved to, as URLs you can
open. They are built from the identifiers the sources returned, so they name
the exact track, album, recording and ISRC that answered, and the review sheets
link to the same ones.

`cascade` fills it as it runs, and it records the answers that **lost** as well
as the ones that won. That is not bookkeeping: a refusal is the disagreement.
When `Facts.put` declines a value because a weaker source said something
different, that refusal is the single most informative thing that happens in
there, and it was the one thing nothing kept. Two catalogues agreeing and one
catalogue answering alone leave identical entries in `cascade.json` once the
loser has been dropped.

```
Alexandra Stan - Lemonade.mp3   field: album
  Revelion Nostalgia 2025   deezer       [deezer]
  Lemonade                  musicbrainz  [musicbrainz]
cascade.json keeps only: 'Lemonade'
```

Deezer is answering with a compilation, which is the same substitution that
made cover art collapse. The right album won here, and nothing recorded that
there had been an argument.

Agreement is counted in **independence families**, not in sources. The Cover
Art Archive is MusicBrainz's own artwork store and AcoustID resolves to
MusicBrainz recordings, so neither corroborates MusicBrainz; YouTube Music is
YouTube's catalogue with better metadata, so an Art Track and its own video
are one upload seen twice. Counting endpoints instead of families is how
"three sources agree" comes to mean "one database was read three ways".

AcoustID is deliberately in two places at once. The fingerprint match is
evidence from the audio and owes nothing to any catalogue; the artist name it
returns came out of MusicBrainz. So the family says where the data came from
and a separate flag says whether it came from the audio, because one label per
source cannot say both.

A row also records **which question was asked**. A miss belongs to the query,
not to the song: Genius having nothing for `Djordje Balasevic` says nothing
about `Đorđe Balašević`, and when an alias turns up later that is a new
question rather than a settled absence. And an absence is not a failure: an
earlier lyric fetcher cached 132 failed requests as real answers, and every
one of those tracks was treated as having no lyrics from then on.

Nothing here decides anything, and no conclusion is written back, so a fact
that arrives later cannot leave a stale decision behind it.

### What the store is allowed to do to a score

```bash
./.venv/bin/python pipeline/confidence.py
```

`review` scores a match on how well one proposal fits the filename, which
answers "is this plausible" and cannot answer "did anything else agree". The
store answers the second, and for now it is allowed to do exactly one thing
with the answer: **lower** a score when an independent family contests the
proposed artist or title.

It never raises one. Agreement between independent families is real evidence
and will be worth something, but a score that goes up moves a track out of
review unseen, and the bar it would cross was calibrated against a scorer that
did not have this. Raising comes later, as a change that can be measured on
its own.

Three things are not a contest:

- **An answer you gave.** Your answer outranks any lookup by construction, so
  a catalogue disagreeing with it is not a reason to ask you again. Ranking on
  family count alone let two catalogues outvote a hand-given name, which
  marked 28 artists as contested where the only thing contesting them was a
  database arguing with the person who had already settled it.
- **The file's own tags, its name and its folder.** Those are one family, not
  three, because they descend from the same download name, and a download name
  disagreeing with a catalogue is the normal case rather than a dispute.
- **A family that also supports the winner.** One catalogue holding two
  pressings is not a second opinion.

`year` is deliberately excluded. Sources disagree about it constantly, because
a reissue date and an original release date are both true, and treating that
as a contradiction would send most of the library to review to answer a
question nobody asked.

On this library the rule currently fires on nothing at all: 1661 of 1723 rows
are already at confidence 1.00 because they were confirmed by hand, and none
of the 64 below that is contested. It is written for the next import rather
than this one.

## Giving it back

Everything here reads from free databases, so there is a stage that sends
something back. Nothing is submitted without `--submit`: the default prints
what would go and sends nothing, because a bad submission to a shared
database is not a bad run, it is somebody else's bad data.

```bash
./.venv/bin/python pipeline/giveback.py                     # what would go
./.venv/bin/python pipeline/giveback.py --acoustid --submit
./.venv/bin/python pipeline/giveback.py --lrclib --submit --limit 20
```

It is not part of `run.py` and is not meant to be. A full run is something
you do to your own files; this is something you do to someone else's
database, and it should take a decision each time.

**Auto-accepted rows only.** A row in review is one the pipeline could not
settle, and publishing a guess is worse than publishing nothing: a wrong
fingerprint-to-recording link is repeated back to everyone who fingerprints
that song afterwards. That leaves 1276 fingerprints with a confirmed
recording id for AcoustID.

**AcoustID** takes the fingerprint and the MusicBrainz recording it belongs
to, batched 50 at a time. It needs `acoustid_user_key` in
`config/secrets.json`, which is your key and a different thing from
`acoustid_key`: that one identifies Muzzi, this one identifies you as the
submitter. Without it the stage refuses rather than sending anonymously.

**LRCLIB** takes timed lyrics. Each sheet is checked against LRCLIB
immediately before it would be published, not while the list is being built,
so the dry run counts every eligible sheet and most of those turn out to be
ones LRCLIB already has: the check is what tells them apart, and it only runs
under `--submit`. Sampled over 40 tracks, 29 were already present and 4 were
genuinely missing, so roughly one sheet in eight is worth sending. That check
matters more than it sounds, because LRCLIB gates publishing on proof of work,
about 12 million SHA-256 hashes and some 7 seconds of one core per sheet, so
publishing blind would cost hours to add almost nothing. A check that cannot
reach LRCLIB leaves the sheet for the next run rather than retiring it.

**MusicBrainz is not here**, and that is measured rather than skipped. Its
API accepts tags, ratings, barcodes, ISRCs and collections, and the
documentation says in as many words that for most data additions you should
use the website instead. Correcting an artist name, which is the thing this
library actually learns, is not submittable at any endpoint. Of what the API
does take, this library has 2 ISRCs, no barcodes and no ratings, and its
genres are the Last.fm folksonomy that `genres.py` exists to clean up.
Pushing that back into a catalogue is the wrong direction.

## Auditing what was written

`pipeline/verify.py` reads tags only. To check a tag against the audio it
claims to describe, `tools/` decodes the finished library and compares:

```bash
# duration, bitrate and loudness, from ffprobe and ffmpeg
./.venv/bin/python tools/audit_truth.py output/_all cache/audit_truth.json
# spectral cutoff, through analyze.py's own code
./.venv/bin/python tools/audit_cutoff.py output/_all cache/audit_cutoff.json
# joins both against the written tags
./.venv/bin/python tools/audit_compare.py
```

They report and change nothing. `audit_cutoff.py` deliberately imports
`spectral_cutoff`, `grade_quality` and `real_bitrate` from
`pipeline/analyze.py` rather than reimplementing them, so it measures the
pipeline instead of a lookalike: an earlier copy of the bitrate read
reproduced the exact AAC bug the audit was meant to catch.

Count what comes back rather than the exit code. `audit_compare` reports the
files it could not measure before any mismatch line, because a run where
everything failed otherwise reads as a run where nothing was wrong.

`audit_truth.py` imports its loudness measurement from `pipeline/loudness.py`
for the same reason: it is the same ffmpeg call the analysis stage tags from,
so the audit checks a number rather than comparing two independent guesses at
it.

`verify.py` covers the cheap half of this. It reads tags only, so it cannot
tell whether a value matches the audio, but it fails the run when a file has no
`REPLAYGAIN_TRACK_GAIN` or carries an implausible one, and it reports how many
files lack a peak or name a different reference loudness.

If a container is found to misreport its bitrate, correct the cache without a
full re-analysis. Header only, no decoding, seconds rather than hours:

```bash
./.venv/bin/python -m pipeline.analyze --refresh-bitrate
```

`dedupe` consumes `bitrate_kbps`, so run this before any later dedupe.

The same shape exists for loudness, for entries cached before ffmpeg took over
the measurement:

```bash
./.venv/bin/python pipeline/analyze.py --refresh-loudness
```

It skips any entry that already holds a measured loudness, so it is safe to
re-run and a failed measurement is retried rather than frozen. It seeds from
`cache/audit_truth.json` wherever a previous audit already measured the output
file with the identical ffmpeg command, which costs nothing and is the only way
to reach tracks whose source folder has since been deleted. A basename claimed
by two cache entries is measured rather than seeded, because the seed is keyed
on basename and one of the two would otherwise take the other's numbers. `write_tags` consumes `loudness_lufs` and `true_peak`, so run
this before any later retag or every peak tag and clipping cap silently
does nothing.

---

## Contributing

Issues and pull requests are welcome. [CONTRIBUTING.md](CONTRIBUTING.md) has
the setup, what is most useful to work on, and the rules. `AGENTS.md` holds the
project conventions, for humans and coding agents alike. Security reports go
through [SECURITY.md](SECURITY.md), not a public issue.

---

## License

[GNU AGPL-3.0](LICENSE). Use it, change it, share it - but anything you
distribute built on it stays under the same license and keeps the attribution,
and that extends to running a modified version as a network service: users of
that service are entitled to its source.

The metadata this tool fetches is not covered by that. MusicBrainz, Discogs,
Last.fm, LRCLIB and Cover Art Archive each carry their own terms, and cover art
in particular is generally still under copyright - embedding it in your own
files is one thing, redistributing it is another.
