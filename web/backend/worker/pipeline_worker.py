#!/usr/bin/env python3
"""The pipeline half of the web app, spoken over stdin and stdout.

Runs under the pipeline's own interpreter, so it may import anything a stage
imports. The web process may not: `review.py` reaches `probe_match`, which
reaches beets, and installing beets beside fastapi would mean two copies of
most of the pipeline's dependency tree drifting apart.

One request per line of JSON in, one response per line of JSON out. Persistent
because `parse` is called while you type: a fresh interpreter per keystroke is
150ms of startup to answer a question that takes microseconds.

Nothing here decides anything. Every function is the one `review.py` already
calls to build its spreadsheets, so the queue the browser shows and the queue
the ODS files show are the same queue by construction rather than by two
implementations agreeing.

Answers are read with `sheets=False` throughout. `load_hints` normally folds
`review/*.ods` in last, so a fresh answer typed into a sheet beats a stale one
in hints.tsv. Once the browser is where answers are given that ordering
inverts: the sheet is the stale thing. Measured, answering three intro rows
here rewrote a fourth, unrelated row from a sheet that still said
`redownload`.
"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
sys.path.insert(0, ROOT)

from pipeline import review  # noqa: E402

REVIEW_JSON = os.path.join(ROOT, "cache", "review.json")


def _rows():
    with open(REVIEW_JSON, encoding="utf-8") as fh:
        return json.load(fh)


def op_queue(_):
    """-> every row a person is being asked about, grouped as the sheets are.

    `attach_dossier` is what puts the evidence links on a row, so the card and
    the spreadsheet offer the same places to go and look.
    """
    rows = _rows()
    groups = review.sheet_groups(rows)
    groups["intro"] = review.intro_rows(rows)
    groups["trim"] = review.timing_rows(rows)
    for name, items in groups.items():
        review.attach_dossier(items)
    return {"groups": {k: v for k, v in groups.items()},
            "hints": review.load_hints(sheets=False)}


def op_parse(req):
    """-> how `review.py` will read this hint, so the UI can say so first.

    Issue #63 is the reason this exists: a bare word became a title at
    confidence 1.0 and 28 tracks shipped as `Adele - redownload` with nobody
    asked. The grammar is unchanged; what is new is showing the reading back
    before the answer is saved.
    """
    verdict, payload = review.parse_hint(req.get("hint") or "")
    return {"verdict": verdict, "payload": payload}


def op_answer(req):
    """Record answers and rewrite hints.tsv.

    `save_hints` rewrites the file whole and re-emits the `link` column it does
    not itself produce. Answers are permanent and the spreadsheets are
    disposable views of them, so this writes the permanent half and lets the
    next `review` run rebuild the views.

    `replace` rebuilds the file from exactly what is given instead of merging.
    Undo needs it: taking back an answer means the row must be absent
    afterwards, and merging can only ever set a row or blank one it was told
    about.
    """
    if req.get("replace"):
        hints, links = {}, {}
    else:
        hints = review.load_hints(sheets=False)
        links = review.load_links()
    for item in req.get("answers") or []:
        name, hint = item.get("file"), item.get("hint")
        if not name:
            continue
        if hint:
            hints[name] = hint
        else:
            hints.pop(name, None)
        if item.get("link"):
            links[name] = item["link"]
    review.save_hints(hints, links)
    return {"saved": len(req.get("answers") or []), "total": len(hints)}


def op_hints(_):
    """-> every answer on file, as {filename: {hint, link}}.

    Read through review.py rather than by parsing the TSV here, so the two
    columns it re-emits and the orphan adoption it does are not reimplemented
    in a second place that can drift.
    """
    links = review.load_links()
    return {name: {"hint": hint, "link": links.get(name)}
            for name, hint in review.load_hints(sheets=False).items()}


OPS = {"queue": op_queue, "parse": op_parse, "answer": op_answer,
       "hints": op_hints}


def main():
    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        req = {}
        try:
            req = json.loads(line)
            out = {"id": req.get("id"), "ok": True,
                   "result": OPS[req["op"]](req)}
        except Exception as exc:  # noqa: BLE001
            # The web process cannot see this traceback, and a worker that
            # dies on one bad request takes the whole session's queue with it.
            # The id is echoed even on failure so the caller can stop waiting
            # for a reply that is never coming.
            out = {"id": req.get("id"), "ok": False,
                   "error": f"{type(exc).__name__}: {exc}"}
        # Length-prefixed, not newline-terminated. The queue for this library
        # is already past the 64KB a stream reader will take as one line, and
        # it grows with the library, so framing on a separator is a limit
        # waiting to be hit by whoever has the most music.
        body = json.dumps(out, default=str).encode()
        sys.stdout.buffer.write(f"{len(body)}\n".encode() + body)
        sys.stdout.buffer.flush()


if __name__ == "__main__":
    main()
