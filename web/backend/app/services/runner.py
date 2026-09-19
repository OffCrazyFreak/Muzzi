"""Running the pipeline, and telling the browser what it is doing.

`run.py` is spawned exactly as the CLI spawns it, so Essentia keeps its own
interpreter and a stage that segfaults cannot take the web server with it.
Its stdout is written to `cache/jobs/<id>.log` as it arrives, and the SSE
endpoint replays that file before tailing it. That is what makes a job survive
the tab: the log on disk is the record, not the connection.

Jobs are serialised. Two concurrent Essentia passes at roughly 950 MB a worker
will exhaust memory, and every network stage queues behind the same
MusicBrainz allowance regardless, so a second concurrent run buys nothing and
costs the first one its RAM.
"""
import asyncio
import json
import os
import time
import uuid

from app import config, db
from app.services import job_log

_current: asyncio.subprocess.Process | None = None
_current_id: str | None = None


def running():
    return _current is not None and _current.returncode is None


async def plan(roots, options):
    """-> the stage plan, from `run.py --dry-run`, without running anything."""
    from app.services import argv as flags
    chosen = flags.for_run(options)
    argv = [config.PIPELINE_PY, config.RUN_PY, *roots, "--dry-run",
            "--no-sheets", *chosen]
    proc = await asyncio.create_subprocess_exec(
        *argv, cwd=config.ROOT, stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.STDOUT,
        env=dict(os.environ, PATH=f"{config.BIN}:{os.environ.get('PATH','')}"))
    out, _ = await proc.communicate()
    text = out.decode(errors="replace")
    return {"stages": job_log.stages_from_plan(text), "raw": text,
            "flags": chosen}


async def start(roots, options, rounds=1, workers=None):
    """Spawn a run and record it. -> the job id.

    Raises if one is already going, rather than queueing: a queue implies
    somebody is watching it, and v1 has one user in one tab.
    """
    global _current, _current_id
    if running():
        raise RuntimeError("a job is already running")

    from app.services import argv as flags
    job_id = uuid.uuid4().hex[:12]
    # --no-sheets because this app is the input surface. Leaving review/ to be
    # written would put a file on disk that load_hints reads back as though it
    # were a newer answer than the one just given here.
    argv = [config.PIPELINE_PY, config.RUN_PY, *roots, "--no-sheets",
            *flags.for_run(options)]
    if rounds and rounds > 1:
        argv += ["--rounds", str(rounds)]
    if workers:
        argv += ["-j", str(workers)]

    os.makedirs(config.JOB_LOGS, exist_ok=True)
    log = os.path.join(config.JOB_LOGS, f"{job_id}.log")
    handle = open(log, "wb", buffering=0)
    proc = await asyncio.create_subprocess_exec(
        *argv, cwd=config.ROOT, stdout=handle, stderr=asyncio.subprocess.STDOUT,
        env=dict(os.environ, PATH=f"{config.BIN}:{os.environ.get('PATH','')}"))
    _current, _current_id = proc, job_id

    conn = db.connect()
    try:
        conn.execute(
            "INSERT INTO job (id, kind, roots, options, argv, state, pid, "
            "started_at) VALUES (?,?,?,?,?,?,?,?)",
            (job_id, "folder", json.dumps(roots), json.dumps(options),
             json.dumps(argv), "running", proc.pid, time.time()))
        conn.commit()
    finally:
        conn.close()

    asyncio.create_task(_reap(job_id, proc, handle))
    return job_id


async def _reap(job_id, proc, handle):
    """Wait for the run and record how it ended, whoever is watching."""
    code = await proc.wait()
    handle.close()
    conn = db.connect()
    try:
        conn.execute(
            "UPDATE job SET state = ?, ended_at = ?, exit_code = ? WHERE id = ?",
            ("done" if code == 0 else "failed", time.time(), code, job_id))
        conn.commit()
    finally:
        conn.close()


def get(job_id):
    conn = db.connect()
    try:
        row = conn.execute("SELECT * FROM job WHERE id = ?", (job_id,)).fetchone()
    finally:
        conn.close()
    return dict(row) if row else None


def history(limit=50):
    conn = db.connect()
    try:
        rows = conn.execute(
            "SELECT * FROM job ORDER BY started_at DESC LIMIT ?",
            (limit,)).fetchall()
    finally:
        conn.close()
    return [dict(r) for r in rows]


def mark_interrupted():
    """Any job still marked running at startup died with the last process.

    Called once when the app boots. Without it a killed backend leaves a job
    that says `running` for ever, and the UI waits for a stream that nothing
    will ever write to again.
    """
    conn = db.connect()
    try:
        conn.execute("UPDATE job SET state = 'interrupted' WHERE state = 'running'")
        conn.commit()
    finally:
        conn.close()


async def events(job_id):
    """Yield SSE frames: replay the log from the start, then tail it.

    Replaying rather than resuming is the point. Reopening the tab has to show
    the whole run so far, and a two hour pass whose first ninety minutes are
    only in a closed EventSource is a progress view that lies about what
    happened.
    """
    path = os.path.join(config.JOB_LOGS, f"{job_id}.log")
    for _ in range(50):
        if os.path.exists(path):
            break
        await asyncio.sleep(0.1)
    if not os.path.exists(path):
        yield job_log.frame("error", {"message": "no log for that job"})
        return

    with open(path, encoding="utf-8", errors="replace") as fh:
        while True:
            line = fh.readline()
            if line:
                event = job_log.parse(line)
                if event:
                    yield job_log.frame(*event)
                continue
            job = get(job_id)
            if job and job["state"] != "running":
                yield job_log.frame("finished", {
                    "state": job["state"], "exit_code": job["exit_code"],
                    "seconds": round((job["ended_at"] or 0) - job["started_at"]),
                })
                return
            await asyncio.sleep(0.4)
