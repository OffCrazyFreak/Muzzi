"""Reading a run's log back as events.

Separate from the runner because spawning a process and interpreting its
output are different jobs, and this half is the one with a format to get
right. `run_stage` prints three shapes and nothing else:

    [fingerprint] start
    [analyze] ok in 42s
    [enrich] FAILED rc=1 in 3s

Parsed rather than guessed at, so a change to that format shows up as a
progress view that stops moving rather than one that invents stages.
"""
import json
import re

_START = re.compile(r"^\s*\[([a-z_]+)\] start\s*$")
# `FAILED rc=1` carries a space, so the status group has to allow one. Without
# it the failure fell through to the generic log branch and the progress view
# left that stage spinning for ever.
_END = re.compile(r"^\s*\[([a-z_]+)\] (ok|FAILED rc=-?\d+) in (\d+)s\s*$")


def parse(line):
    """-> (event name, payload) for one log line, or None if it is blank."""
    match = _START.match(line)
    if match:
        return "stage", {"stage": match.group(1), "state": "running"}

    match = _END.match(line)
    if match:
        ok = match.group(2) == "ok"
        return "stage", {"stage": match.group(1),
                         "state": "done" if ok else "failed",
                         "seconds": int(match.group(3))}

    text = line.rstrip("\n")
    return ("log", {"line": text}) if text.strip() else None


def stages_from_plan(text):
    """-> the stage names in a `run.py --dry-run` plan, in order.

    The plan prints numbered serial phases and indented concurrent chains, both
    joined by arrows. Anything that is not a bare stage name is dropped rather
    than guessed at, so a new phase label cannot become a stage that never runs.
    """
    stages = []
    for line in text.splitlines():
        line = line.strip()
        if not line or line.startswith(("PLAN", "concurrently")):
            continue
        for part in line.split("->"):
            name = part.strip().lstrip("0123456789. ").strip()
            if name and re.fullmatch(r"[a-z_]+", name):
                stages.append(name)
    return stages


def frame(event, data):
    """-> one SSE frame. Named events, so the client listens rather than
    switches on a field inside a generic message."""
    return f"event: {event}\ndata: {json.dumps(data)}\n\n"
