"""Where everything is, derived from this file rather than the shell.

`pipeline/*.py` resolves its paths from its own location so a stage run from
anywhere still writes inside its own checkout. Several sessions work on this
repository at once and `cache/`, `review/` and `hints.tsv` are gitignored, so
there is exactly one of each per checkout and a relative path resolved against
the shell's cwd lands in whichever one you happened to be standing in. The web
process is long-lived and started by a script, which makes it more exposed to
that than any stage, not less.
"""
import os

# app/ -> backend/ -> web/ -> the checkout this file belongs to.
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", "..", ".."))

CACHE = os.path.join(ROOT, "cache")
REVIEW_DIR = os.path.join(ROOT, "review")
HINTS = os.path.join(ROOT, "hints.tsv")
OUTPUT = os.path.join(ROOT, "output")

REVIEW_JSON = os.path.join(CACHE, "review.json")
FINGERPRINTS = os.path.join(CACHE, "fingerprints.json")
APP_DB = os.path.join(CACHE, "app.db")
JOB_LOGS = os.path.join(CACHE, "jobs")
SECRETS = os.path.join(ROOT, "config", "secrets.json")
EVIDENCE_DB = os.path.join(CACHE, "evidence.db")
ANALYSIS = os.path.join(CACHE, "analysis.json")

# The pipeline's own interpreter, not ours. It carries essentia, beets and
# faster-whisper; the web venv carries fastapi and nothing that touches audio.
# Every call into the pipeline goes through this, so the two dependency sets
# never have to agree.
#
# Overridable because the interpreter and the code are separate concerns. A
# worktree has no `.venv` of its own (it is gitignored, so there is one per
# checkout and it lives in the main one), and a container puts it somewhere
# else again. The worker still resolves `pipeline/` from its own location, so
# pointing this at another checkout's interpreter borrows its dependencies
# without borrowing its code.
PIPELINE_PY = os.environ.get(
    "MUZZI_PIPELINE_PYTHON") or os.path.join(ROOT, ".venv", "bin", "python")
WORKER = os.path.join(ROOT, "web", "backend", "worker", "pipeline_worker.py")
RUN_PY = os.path.join(ROOT, "run.py")

# `fpcalc` lives here and run.py puts it on PATH for its children. A job
# spawned from the web process has to do the same or fingerprint fails.
BIN = os.path.join(ROOT, "bin")


def missing():
    """-> the paths a run needs that are not there yet.

    Reported at startup rather than at the first request. `cache/` and
    `hints.tsv` are gitignored, so a fresh worktree has neither, and the
    failure that produces is a 500 halfway through a review session rather
    than anything that names the cause.
    """
    wanted = {"pipeline interpreter": PIPELINE_PY, "worker": WORKER}
    return {name: path for name, path in wanted.items()
            if not os.path.exists(path)}
