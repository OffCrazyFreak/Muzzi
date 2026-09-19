"""`cache/app.db`: what the web app knows and the pipeline does not.

Two things live here, and neither belongs in the pipeline's own caches.

`answer_event` is the review answers, append-only. `hints.tsv` holds three
columns and cannot say which candidate you picked, that you wanted the file
fetched again, or when you decided. It also cannot be undone, because it holds
only the current state. This holds the history and projects the current state
back out to `hints.tsv` in exactly the form `review.parse_hint` accepts, so
every existing stage keeps working and the answer log stays a plain text file
anybody can open.

`job` is the runs, so a browser tab closing does not end a three hour pass.

Answers key on the **full** Chromaprint, never a prefix: `AGENTS.md` forbids
truncating one for a key because prefixes collide silently. Filenames are
recorded too, but as a projection target rather than as identity, because the
pipeline's own rule is that a filename never identifies a song.
"""
import os
import sqlite3

from app import config

SCHEMA = """
CREATE TABLE IF NOT EXISTS answer_event (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    fingerprint TEXT,
    file        TEXT    NOT NULL,
    hint        TEXT,
    link        TEXT,
    verdict     TEXT,
    payload     TEXT,
    duration    REAL,
    shown       TEXT,
    batch       TEXT    NOT NULL,
    undone      INTEGER NOT NULL DEFAULT 0,
    answered_at REAL    NOT NULL
);
CREATE INDEX IF NOT EXISTS answer_by_file  ON answer_event (file, id DESC);
CREATE INDEX IF NOT EXISTS answer_by_batch ON answer_event (batch);
CREATE INDEX IF NOT EXISTS answer_by_fp    ON answer_event (fingerprint);

CREATE TABLE IF NOT EXISTS job (
    id          TEXT PRIMARY KEY,
    kind        TEXT NOT NULL,
    roots       TEXT NOT NULL,
    options     TEXT NOT NULL,
    argv        TEXT NOT NULL,
    state       TEXT NOT NULL,
    pid         INTEGER,
    started_at  REAL NOT NULL,
    ended_at    REAL,
    exit_code   INTEGER
);
CREATE INDEX IF NOT EXISTS job_by_start ON job (started_at DESC);
"""


def connect():
    """-> a connection with WAL on and foreign keys enforced.

    WAL because the SSE stream reads job rows while the runner writes them, and
    the default journal makes the reader wait behind the writer. `check_same_thread`
    is off because FastAPI hands requests to a thread pool and a connection
    opened on one may be used from another.
    """
    os.makedirs(config.CACHE, exist_ok=True)
    conn = sqlite3.connect(config.APP_DB, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA foreign_keys=ON")
    return conn


def init():
    conn = connect()
    try:
        conn.executescript(SCHEMA)
        conn.commit()
    finally:
        conn.close()
