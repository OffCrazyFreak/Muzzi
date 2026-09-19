"""Recording answers, projecting `hints.tsv`, and undoing the last batch.

The order matters and is the whole point: an answer is written to `app.db`
first, then the current state of every answer is projected onto `hints.tsv`.
Projection rather than append means undo needs no special case, because
undoing marks an event and re-projects, and the file that comes out is the
file that would have come out had the event never happened.

`hints.tsv` is rewritten by `review.save_hints`, not by hand, so the format
stays whatever `review.py` says it is rather than whatever this file thought
it was.
"""
import json
import os
import time
import uuid

from app import config, db

_fingerprints: dict[str, tuple[str, float]] | None = None


def fingerprint_for(path):
    """-> (chromaprint, duration) for a source path, or (None, None).

    The cache is keyed `path|size|mtime`, so the lookup splits on the first
    pipe rather than rebuilding the key: a file whose mtime moved since the
    fingerprint was taken is still that fingerprint's file, and rebuilding the
    key would silently miss it.

    The full fingerprint, never a prefix. `AGENTS.md` forbids truncating one
    for a key because prefixes collide, silently.
    """
    global _fingerprints
    if _fingerprints is None:
        _fingerprints = {}
        try:
            with open(config.FINGERPRINTS, encoding="utf-8") as fh:
                for key, value in json.load(fh).items():
                    real = value.get("path") or key.split("|", 1)[0]
                    if value.get("fingerprint"):
                        _fingerprints[real] = (value["fingerprint"],
                                               value.get("duration"))
        except (OSError, ValueError):
            _fingerprints = {}
    return _fingerprints.get(path) or (None, None)


def record(bridge_result_parse, answers):
    """Write one batch of answers and return its batch id.

    One batch is one undo. Confirming three hundred rows in the table is a
    single decision and has to be reversible as one, which is why the batch id
    is generated here rather than per answer.
    """
    batch = uuid.uuid4().hex
    now = time.time()
    conn = db.connect()
    try:
        for answer in answers:
            fingerprint, duration = fingerprint_for(answer.get("path") or "")
            parsed = bridge_result_parse.get(answer.get("hint") or "") or {}
            conn.execute(
                "INSERT INTO answer_event (fingerprint, file, hint, link, "
                "verdict, payload, duration, shown, batch, answered_at) "
                "VALUES (?,?,?,?,?,?,?,?,?,?)",
                (fingerprint, answer["file"], answer.get("hint"),
                 answer.get("link"), parsed.get("verdict"),
                 json.dumps(parsed.get("payload"), default=str),
                 duration, json.dumps(answer.get("shown") or {}), batch, now))
        conn.commit()
    finally:
        conn.close()
    return batch


def reverted(batch):
    """-> [{file, hint, link}] for the rows a batch touched, as they now stand.

    Only the rows that batch touched, never the whole file. Rebuilding
    hints.tsv from the log would be correct only if the log were a perfect
    mirror of it, and it cannot be: the log is seeded once and the file goes on
    being written by `review` runs. Measured, a full rebuild reverted an
    unrelated row to whatever the seed had captured months earlier.

    A file with no earlier standing answer comes back with `hint: None`, which
    is how the merge removes the row rather than leaving the undone answer.
    """
    conn = db.connect()
    try:
        files = [r["file"] for r in conn.execute(
            "SELECT DISTINCT file FROM answer_event WHERE batch = ?",
            (batch,))]
        out = []
        for name in files:
            row = conn.execute(
                "SELECT hint, link FROM answer_event WHERE file = ? "
                "AND undone = 0 ORDER BY id DESC LIMIT 1", (name,)).fetchone()
            out.append({"file": name,
                        "hint": row["hint"] if row else None,
                        "link": row["link"] if row else None})
        return out
    finally:
        conn.close()


def last_batch():
    """-> (batch id, how many answers, what they were) for the newest batch."""
    conn = db.connect()
    try:
        row = conn.execute(
            "SELECT batch, COUNT(*) n FROM answer_event WHERE undone = 0 "
            "GROUP BY batch ORDER BY MAX(id) DESC LIMIT 1").fetchone()
    finally:
        conn.close()
    return (row["batch"], row["n"]) if row else (None, 0)


def undo(batch):
    """Mark a batch undone. -> how many events it covered.

    Nothing is deleted. The event stays so a later audit can ask what was
    answered and then taken back, which is a different thing from never having
    been answered.
    """
    conn = db.connect()
    try:
        cur = conn.execute(
            "UPDATE answer_event SET undone = 1 WHERE batch = ? AND undone = 0",
            (batch,))
        conn.commit()
        return cur.rowcount
    finally:
        conn.close()


def seed_from_hints(existing):
    """Import the answers already in `hints.tsv` as the first batch.

    Run once, when the log is empty. Without it the first projection would
    write an empty `hints.tsv` over 1758 answers that nothing can regenerate,
    which is the single most destructive thing this app could do.
    """
    conn = db.connect()
    try:
        if conn.execute("SELECT 1 FROM answer_event LIMIT 1").fetchone():
            return 0
        now = time.time()
        conn.executemany(
            "INSERT INTO answer_event (fingerprint, file, hint, link, batch, "
            "answered_at) VALUES (NULL,?,?,?,'seed',?)",
            [(name, value.get("hint") if isinstance(value, dict) else value,
              value.get("link") if isinstance(value, dict) else None, now)
             for name, value in existing.items()])
        conn.commit()
        return len(existing)
    finally:
        conn.close()


def log_path(job_id):
    os.makedirs(config.JOB_LOGS, exist_ok=True)
    return os.path.join(config.JOB_LOGS, f"{job_id}.log")
