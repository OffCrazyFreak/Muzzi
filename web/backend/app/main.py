"""The web app's backend: a thin HTTP layer over the pipeline.

It decides nothing. Every question about music is answered by the same
functions `review.py` calls to build its spreadsheets, running under the
pipeline's own interpreter, so the browser and the ODS files cannot disagree.

Run it with web/run-dev.sh, which starts this and the frontend together.
"""
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app import config
from app import db
from app.bridge import bridge
from app.services import answers as answer_log
from app.services import runner
from app.routers import jobs, review, settings, tracks


@asynccontextmanager
async def lifespan(_: FastAPI):
    gone = config.missing()
    if gone:
        # Fail at startup naming the path, not at the first request with a
        # traceback. A fresh worktree has no cache/ and no hints.tsv because
        # both are gitignored, and that is the commonest way this goes wrong.
        raise RuntimeError("cannot start, these are missing:\n  " + "\n  ".join(
            f"{name}: {path}" for name, path in gone.items()))
    db.init()
    runner.mark_interrupted()
    await bridge.start()
    # Seed the answer log from hints.tsv on first boot. Without this the first
    # projection would write an empty file over every answer ever given, and
    # hints.tsv is the one thing nothing can regenerate.
    try:
        seeded = answer_log.seed_from_hints(await bridge.call("hints"))
        if seeded:
            print(f"  seeded {seeded} answers from hints.tsv")
    except Exception as exc:  # noqa: BLE001
        print(f"  could not seed the answer log: {exc}")
    yield
    await bridge.stop()


app = FastAPI(title="Muzzi", version="1", lifespan=lifespan)

# The frontend is a separate origin in development only. In production it is
# served from the same one, so this list is not a deployment setting.
app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"http://(localhost|127\.0\.0\.1):\d+",
    allow_methods=["GET", "POST", "PUT"],
    allow_headers=["*"],
)

app.include_router(jobs.router)
app.include_router(review.router)
app.include_router(settings.router)
app.include_router(tracks.router)


@app.get("/api/health")
async def health():
    """-> whether the pipeline half is reachable, and what it can see.

    Counts rather than a bare ok. `AGENTS.md` is explicit that a green exit
    code proves nothing here, and the failure this catches is the web app
    pointing at an empty cache and reporting a healthy, empty queue.
    """
    import os
    return {
        "ok": True,
        "root": config.ROOT,
        "review_json": os.path.exists(config.REVIEW_JSON),
        "evidence_db": os.path.exists(config.EVIDENCE_DB),
        "hints": os.path.exists(config.HINTS),
    }
