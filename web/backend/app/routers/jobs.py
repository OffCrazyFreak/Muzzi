"""Starting a pipeline run, and watching one."""
import os

from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from app import config
from app.schemas import jobs as schema
from app.services import options as options_service
from app.services import runner, thresholds

router = APIRouter(prefix="/api/jobs", tags=["jobs"])


class JobRequest(BaseModel):
    roots: list[str] = Field(default_factory=list)
    options: dict[str, bool] = Field(default_factory=dict)
    # 1, not 3. run.py's own default is one pass, and it says plainly that a
    # second gains nothing on an already enriched library: it is for the next
    # import, where most tracks are unresolved and a better name has somewhere
    # to go.
    rounds: int = 1
    workers: int | None = None


@router.get("/options", response_model=schema.OptionsResponse)
def describe_options():
    """-> the panel as data, including which switches do nothing yet."""
    return options_service.describe()


@router.get("/thresholds", response_model=schema.ThresholdPreview)
def threshold_preview(auto: float = thresholds.AUTO,
                      review: float = thresholds.REVIEW):
    return thresholds.preview(auto, review)


@router.post("/plan", response_model=schema.JobPlan)
async def plan(body: JobRequest):
    """-> the stages this would run, without running any of them."""
    _check_roots(body.roots)
    return await runner.plan(body.roots, body.options)


@router.post("", response_model=schema.JobStarted)
async def start(body: JobRequest):
    _check_roots(body.roots)
    try:
        job_id = await runner.start(body.roots, body.options, body.rounds,
                                    body.workers)
    except RuntimeError as exc:
        # 409, not 500: another run is going, which is a state the caller can
        # do something about rather than a fault.
        raise HTTPException(409, str(exc)) from exc
    return {"id": job_id}


@router.get("", response_model=schema.JobList)
def history():
    return {"jobs": runner.history(), "running": runner.running()}


@router.get("/{job_id}", response_model=schema.Job)
def one(job_id: str):
    job = runner.get(job_id)
    if not job:
        raise HTTPException(404, "no such job")
    return job


@router.get("/{job_id}/events")
async def events(job_id: str):
    if not runner.get(job_id):
        raise HTTPException(404, "no such job")
    return StreamingResponse(
        runner.events(job_id), media_type="text/event-stream",
        # Without this a reverse proxy buffers the stream and the progress
        # view stays empty until the run ends, which is the one moment it is
        # no longer useful.
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})


def _check_roots(roots):
    """Refuse a run against a folder that is not there.

    Named here rather than left to run.py so the browser gets a 400 with the
    path in it, instead of a job that exists, fails immediately, and has to be
    read out of a log.
    """
    if not roots:
        return
    missing = [r for r in roots if not os.path.isdir(r)]
    if missing:
        raise HTTPException(400, f"not a folder: {', '.join(missing)}")
    # A run whose root resolves inside the checkout would write the caches of
    # whichever checkout that is. AGENTS.md forbids it explicitly.
    inside = [r for r in roots
              if os.path.abspath(r).startswith(config.ROOT + os.sep)]
    if inside:
        raise HTTPException(
            400, f"that path is inside the checkout: {', '.join(inside)}. "
                 "Point at your music, not at Muzzi's own folders.")
