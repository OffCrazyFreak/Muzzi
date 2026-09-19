# AGENTS.md

Muzzi turns a folder of messy music files into the same music with correct,
portable metadata written inside the files. Python, local-first, no server and
no library database. `CLAUDE.md` imports this file, so Claude Code and Codex
read the same instructions.

`web/` is a browser front end for the same pipeline. The pipeline itself is
unchanged by it: still local-first, still no library database, still driven by
`run.py`. The web app is a separate process that spawns `run.py` and reads its
caches, and it owns one SQLite file of its own (`cache/app.db`) for jobs and
the answer log. See the **Web app** section below.

Public repository under AGPL-3.0: the code is published, the library it
describes is not. See `README.md` for how to run it, `PLAN.md` for the
reasoning, `CONTRIBUTING.md` for the contributor-facing version of these rules.

## Before acting

- **Look it up first.** Before choosing a tool, format, library, API or
  approach, read the current docs. What a service supports goes stale, and
  that covers artwork, downloads, tag formats and player behaviour.
- **Never decide alone on anything irreversible.** Which copy of a song to
  keep, what counts as the same artist, anything that deletes. Ask, and wait
  for the answer.
- **"Report back" means report back.** When I ask you to investigate, present
  what you found and stop there. Any other task, run to the end.
- **Do the work yourself.** No subagents unless asked for them.

## Target players

The library is consumed on Android. Two players are the daily drivers:

- **Namida** sets the ceiling. Richest metadata support, so if a field is worth
  having, tag it the way Namida reads it.
- **Samsung Music** sets the floor. No BPM field, reads `.lrc` sidecars only
  (not embedded lyrics), plays mp3, m4a, mp4, 3gp, 3ga, ogg, oga, aac and flac
  but not webm.

Everything else (Poweramp, Musicolet, Retro Music, Symfonium, AIMP, YouTube
Music offline, stock OEM players) must still work. Not everyone uses Namida.

1. Tag for Namida, degrade for Samsung Music. Never pick a format only one of
   them understands when a format both understand exists.
2. No feature may depend on a single player. If Namida alone reads something,
   add a fallback everyone reads: embedded lyrics *and* an `.lrc` sidecar, a
   BPM tag *and* the BPM in the filename as `144 BPM`.
3. Prefer widely supported forms: standard ID3v2.3/2.4 frames over custom ones,
   one genre string, square 600x600 JPEG art, relative M3U paths.
4. When you add a tag or an output, state the support matrix in the commit or
   PR: what Namida does with it, what Samsung Music does with it, what a
   generic Android player does with it.

## Decisions already made

Settled. Implement them, do not relitigate them, and do not quietly invent a
different rule when the code is ambiguous.

- **Existing tags are hints, never truth.** Tags on downloaded files are
  frequently wrong. Use them to find a candidate, never to confirm one.
- **Never dedupe on filename.** Compare fingerprint, duration, lyrics and
  measured audio. A different fingerprint, duration or lyric sheet means a
  different song, whatever the names say.
- **One copy per song: the better file**, chosen by measured spectral cutoff
  rather than claimed bitrate. On a quality tie the shorter one wins, because
  past about fifteen seconds the difference is an intro, an outro or a spoken
  channel tag.
- **On BPM disagreement, take the lower value.**
- **Metadata lives inside the file**, and the output preserves the source
  subfolder structure.
- **A blank field beats a wrong one.** Never invent metadata, and an
  unparseable hint is a note, not a title.

## Never

- Write to a source folder. Sources are read-only. Stages write to `cache/`,
  `review` writes the spreadsheets in `review/`, `export` writes
  `output/playlists/`, and only `write_tags` writes audio, as copies into
  `output/_all`. Nothing else writes anywhere.
- Commit `hints.tsv`, `review/`, `cache/`, `output/`, `config/secrets.json`,
  `config/config.yaml`, or any audio, artwork or lyrics. They describe a
  personal library and are gitignored. `.gitignore` takes no inline comments:
  a trailing `# ...` becomes part of the pattern and the rule matches nothing.
- Run Essentia in a thread or across a fork. It segfaults and corrupts the
  heap. Give it a separate interpreter.
- Truncate a fingerprint to use as a cache key. Prefixes collide, silently.
- Run `dedupe` before `analyze`. dedupe picks the copy to keep by measured
  spectral cutoff, so it needs the current `analysis.json`.
- Cache a failed request as a real answer. `pipeline/health.py` asks each
  source one question whose answer is already known, once per run, and a
  source that cannot answer it is not asked about your music. A source that is
  down shrinks the quorum denominator rather than abstaining into agreement,
  and a conclusion reached while one was down is provisional until it is
  reachable again. Adding a source means adding a probe: one that checks the
  answer, not the status code, because Deezer returns 200 with an error body
  and iTunes returns 200 with no results when it is throttling.
- Hardcode parallelism. Derive it from CPU count and available RAM at runtime:
  this runs on a laptop and on a VPS.
- Poll with a pattern that matches your own process. `pgrep -f` and `pkill -f`
  match the shell running them, so the loop never exits and the kill can take
  you with it. Background the long job instead.
- Redraw a verification sample, or write `targets.txt`, after seeing results.
  A sample chosen to fit the answer is not a sample, and a target list written
  afterwards is a description of what happened rather than a test of it.
- Commit or push unless asked. When asked, include only that task's changes.

## Ask first

- Adding a dependency, an API, or a new pipeline stage.
- Changing a tag's format, or what a stage writes to `cache/`.
- A reading of the task that would lead to materially different work. Routine
  judgment calls are yours to make.

## Commands

```bash
./.venv/bin/python run.py "/path/to/music"
./.venv/bin/python run.py DIR --dry-run          # print the plan, do nothing
./.venv/bin/python run.py DIR --from webmatch --skip verify_lyrics
ruff check .                                     # what CI runs
```

Shell state does not persist between commands and the working directory
resets, so use absolute paths rather than relying on a previous `cd`.

Stages are idempotent and cache-backed, so re-running is the normal way to
work. It is not free: new files, an emptied cache and previously failed
requests all still cost time.

## The shared library is not yours

Several sessions work on this repository at once, each in its own worktree
under `.claude/worktrees/`. The branches are isolated. The library is not.

`cache/`, `output/`, `review/`, `features/`, `redownloaded/`, `models/`,
`hints.tsv`, `.venv/` and `bin/` are gitignored, so a worktree never gets its
own copy. There is exactly one of each, in the main checkout at the repository
root, and every session sees the same files. Nothing about them is
branch-scoped, and git will not warn you, because git is not watching them.

- **Never run anything with the main checkout as the working directory**, and
  never pass paths that resolve into it. `pipeline/*.py` derives its paths from
  the file's own location, so it stays inside your worktree; a bare
  `output/_all` or `cache/analysis.json` argument does not, and lands on the
  real library instead.
- **Never regenerate shared state to test a change.** Rewriting
  `analysis.json` while another session is testing `dedupe` makes both sets of
  results unattributable, and `dedupe` picks which copy of a song to keep from
  exactly that file. Rebuilding it as the task itself is a different thing and
  is allowed: announce it before you start, not after, so other sessions can
  stand clear. Keep a pre-change copy, and say which files and which fields you
  touched.
- **Read-only is fine.** Copy what you need into your worktree and work on the
  copy. Data flows in, never back out.
- **Never delete or prune shared state** to get a clean run. Someone else is
  mid-run in it. In particular, never run `git clean -xfd` in the main
  checkout: it deletes ignored files, which here means the caches, the whole
  of `output/`, and `hints.tsv`, the file holding every review answer ever
  given and the one thing nothing can regenerate. Use `git stash -u`, or a
  fresh worktree, when you need a clean tree.

If your change needs pipeline output to prove it works, build that output from
a handful of files inside your own worktree.

## Hit every surface

The most common defect here is a change that works on the path you tested and
is missing everywhere else. Before calling metadata work done, walk this list
and say which entries applied:

- **Containers.** m4a is a quarter of this library. The MP4 path has silently
  written fewer tags than the MP3 path before, which took two playlists with
  it. Freeform MP4 atoms also hold raw bytes, so `str()` on one gives `b'hr'`.
- **Both carriers.** Lyrics are embedded *and* an `.lrc` sidecar. BPM is a tag
  *and* part of the filename. Change one, change the other.
- **Both playlist forms.** Relative M3U, and the `--absolute` variant.
- **The reverse.** If a stage can add something, something has to be able to
  remove it. `output/_all` is rebuilt, not appended to, which is why
  `write_tags` reports leftovers and `--prune` exists. A one-way door is a bug.
- **The review queue.** A new field that a human must confirm needs a column in
  `review/`, a way to answer it, and a line in `hints.tsv`, or it is unusable.

## Web app

`web/frontend` is Next.js, `web/backend` is FastAPI. Two processes because they
need two interpreters: the backend imports `review.py`, which reaches beets, so
it runs a worker under the pipeline's venv while the web process itself carries
only fastapi. `MUZZI_PIPELINE_PYTHON` points at that interpreter.

### Rules that are not negotiable here

- **The pipeline is never imported into the web process.** It is spawned, the
  way the CLI spawns it, so Essentia keeps its own interpreter and a stage that
  segfaults cannot take the server with it.
- **Never reimplement a pipeline decision in TypeScript.** The queue comes from
  `review.sheet_groups`, the evidence links from `links.dossier`, the hint
  reading from `review.parse_hint`. A second copy of any of those drifts the
  first time somebody adds a verb.
- **`hints.tsv` is projected, never appended to by hand.** Answers are written
  to `cache/app.db` and the current state is projected onto `hints.tsv` through
  `review.save_hints`. That is what makes undo possible and what keeps the
  format whatever `review.py` says it is.
- **Seed before you project.** On first boot the answer log is seeded from
  `hints.tsv`. Without that, the first projection writes an empty file over
  every answer ever given.
- **Never rebuild `hints.tsv` from the answer log.** Undo writes back only the
  rows the undone batch touched. The log is seeded once and the file goes on
  being written by `review` runs, so a whole-file rebuild reverts rows to
  whatever the seed captured: measured, it put back a months-old `redownload`
  over a link.
- **The spreadsheets are not an input once the GUI is.** `load_hints` folds
  `review/*.ods` in last, so a sheet on disk beats `hints.tsv`. That is right
  when the sheet is how you answered and wrong when the browser is. Everything
  in `web/` passes `sheets=False`, and `run.py --no-sheets` (which the job
  runner always sets) stops them being written at all. A plain CLI run still
  gets its sheets.
- **`--skip` stops a stage running; it does not unwrite what that stage already
  found.** Every stage is cache-backed and `write_tags` reads the caches, so a
  toggle that skips `lyrics_fetch` still embeds the sheets already in
  `cache/lyrics.json`. That is why a switch is only wired to `--skip` when
  "stop looking this up" is what its label promises; anything that has to
  change the output is wired to a run.py flag instead.
- **A switch that cannot honestly do what its label says is marked
  unsupported** in `services/options.py`, and rendered disabled with the
  reason. Three are, and two of those look easy: turning off the identity tags
  or the measured ones would mean skipping a write, and `write_tags` writes
  those frames when it knows the fact and deletes them when it does not, on
  purpose. Skipping the write would ship whatever the download claimed rather
  than nothing, and a blank field beats a wrong one only when the field is
  actually blank.
- **`services/options.py` declares, `services/argv.py` translates.** The table
  is an inventory and the translation is the half that can be wrong where
  nobody sees it, so they are separate files. A toggle mapped to a flag run.py
  does not have kills the run at argparse; a toggle silently dropped produces a
  run that ignores you. Both the dry-run plan and the real start call
  `argv.for_run`, so the plan is a plan rather than an estimate.
- **Sources stay read-only.** `routers/tracks.py` serves audio from an
  allowlist built out of `review.json` and opens nothing for writing.
- **Never return a secret.** `GET /api/settings/keys` reports `set` or `unset`
  per key and never a value. The response model is the guarantee.

### Types come from the backend

Pydantic models in `web/backend/app/schemas/` are the source of truth. FastAPI
publishes them as OpenAPI and `pnpm generate:api` turns that into TypeScript
types and Zod schemas under `src/lib/api/generated/`, which is never
hand-edited. Every response is parsed with the generated Zod, not cast: the
types check what this code believes, the parse checks what the backend sent.

Everything else in `lib/api/` is written by hand, because query keys, services
and hooks are decisions rather than shapes.

### Conventions

- No `any`. Define the real type, or take `unknown` and narrow it.
- `I`-prefixed Props interfaces, in the component's own file. One component per
  file, default export. Hooks are named exports.
- `function name() {}`, not `const name = () => {}`, except inline callbacks.
- `import { useState } from "react"`, never `React.useState`.
- `components/ui/` is shadcn output. Ours live in `components/custom/`.
- Roughly 50 to 150 lines a file. Prefer one more file over one long one, and
  split by concern rather than to hit a number.
- Look in `utils/`, `hooks/` and the feature folder before writing a helper.
- Feature code lives in the feature folder under `src/app/<feature>/` with its
  own `components/`, `hooks/`, `utils/`, `typings/`. Shared code lives in
  `lib/`, `utils/`, `hooks/`, `constants/`, `typings/`.
- TanStack Query hooks sit next to their service in `lib/api/<domain>/` as
  `keys.ts`, `queries.ts`, `hooks.ts`. Feature composition hooks go in the
  feature's own `hooks/`.
- kebab-case filenames throughout.
- Comment the non-obvious decision, never the code. Every measured number that
  justifies a choice belongs in the comment that makes it.

### Libraries, and why each one is here

Match Disscount unless there is a reason not to. Present: Next 16, React 19,
Tailwind 4 (CSS-first, no config file), shadcn/ui, TanStack Query, TanStack
Virtual, react-hook-form with `@hookform/resolvers`, Zod, axios, sonner,
lucide, cmdk, vaul, motion, recharts, wavesurfer.js.

Deliberately absent: `better-auth`, `drizzle-orm`, `pg`, `kysely` (v3, when
there are accounts), `serwist` (offline means nothing for a localhost tool),
`@sentry/nextjs` (the landing page promises nothing leaves your machine),
`@openapitools/openapi-generator-cli` (needs a JVM and FastAPI's own docs
recommend Hey API instead).

### The design

Dark first, and not neutral black. Colour is functional, never decorative, and
four hues each mean exactly one thing: `measured` (the waveform produced it, so
it cannot be wrong about which file it describes), `claimed` (a tag asserted
it), `agree`, `dissent`. Numbers that get compared down a column are tabular
and monospaced. IBM Plex Sans and Mono.

### Flow

Two clicks to anything. The review screen is one persistent split view, not a
card mode and a table mode: the whole queue stays on the left and the whole
track is on the right, so picking any track is one click. Answering advances to
the next row. `j`/`k` and the arrows move, number keys answer, `ctrl K` opens a
palette that jumps straight to any track.

### Verifying

`pnpm exec tsc --noEmit`, `pnpm exec eslint src`, `pnpm exec prettier --check
src`, `pnpm build` for the frontend. `ruff check .` for the backend. None of
those prove behaviour: count artifacts. Say which commands you ran and which
you did not.

Never point the web app at the main checkout. Copy `cache/review.json`,
`cache/evidence.db` and `hints.tsv` into your worktree and work on the copy.

## Verifying

Smallest proof that the change works: run the one stage you touched against a
few files, and `ruff check .`. Do not run the whole pipeline to check one
stage, and never run it against the real library.

**Count artifacts, not exit codes.** Most defects that reached this library
were silent: nothing errored, a file was simply absent, doubled or mis-tagged.
Count the files, the tags, the playlist entries. There is no test suite, so a
green `ruff` never implies behaviour works. Say which commands you ran and
which you did not.

For a change to metadata across the library, one track is not evidence, and
neither is the track that prompted the fix. `tools/sample.py`,
`tools/snapshot.py` and `tools/snapdiff.py` diff a frozen 10% before and
after; `README.md` has the workflow. Declare the tracks you expect to change
before making it, and quote the `--by-cohort` counts in the PR: a total can
improve while m4a or the Balkan tracks get worse, and **false auto-accepts**
is the line to read first.

## Commits

Conventional, scoped to the pipeline stage or area:

```text
type(scope): Short summary in imperative mood

Changes:
- Specific change

Brief explanation of why the change was needed.
```

Add a `Notes:` section only when there is something a reviewer would otherwise
miss. Types: `fix`, `feat`, `docs`, `refactor`, `chore`, `style`, `perf`, `ci`,
`build`. Scopes match the stage or file where one exists: `identify`,
`analyze`, `dedupe`, `lyrics`, `export`, `write_tags`, `review`, `scenes`,
`agents`, `readme`, `deps`.

Never add a `Co-Authored-By` trailer. Use full 40-character SHAs when referring
to commits, and name the issues a commit or PR closes.

## Pull requests

- Never open a PR unless asked.
- Conventional title, same scopes: `fix(dedupe): keep the shorter copy`.
- Body: what changed, then why, then the support matrix if tags changed.
- One concern per PR. If the description says "also", split it.
- When babysitting: check for review comments newer than your last push, verify
  each bot finding against the source rather than trusting it, fix the real
  ones, and say plainly why you are dismissing the rest. Stay quiet when there
  is nothing new. Stop when the bots are green on the latest commit.

## How I want you to work

- Deliver what was asked, at the scope asked, and finish the whole task before
  handing back. If a better approach exists, say so in a sentence and carry on
  with the task as asked rather than quietly widening or narrowing it.
- Explain what you changed and why at the end. The why is the point.
- Keep the README current in the same change that alters behaviour, not
  afterwards.
- Clean up after yourself in the same session: scratch scripts, old
  spreadsheets, stale caches.
- Match a document's length to what it needs. No filler sections, no redundant
  summaries.
- Never use em dashes or en dashes, anywhere: chat, code comments, docs, commit
  messages, PR text. Use a comma, a colon, parentheses, or rewrite the line.
  CI enforces this for Markdown; the rest is on you.
- Markdown here is hard-wrapped at 79 columns. Match it, do not reflow a file
  you are editing.
- Estimates here have only ever moved one way. Give a range, not a number, and
  revise it before being asked.
