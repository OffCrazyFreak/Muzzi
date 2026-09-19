"""The queue, and the answers given to it."""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from app.bridge import WorkerError, bridge
from app.services import answers as answer_log
from app.schemas import review as schema
from app.services import candidates

router = APIRouter(prefix="/api/review", tags=["review"])

# The order the sheets are numbered in, which is the order worth working
# through: a row with no proposal at all cannot be confirmed, and a timing
# question is pointless until the identity is settled.
ORDER = ("unknown", "confirm", "verify", "trim", "intro")

LABEL = {
    "unknown": "Needs a link",
    "confirm": "Confirm the name",
    "verify": "Check the rest",
    "trim": "Trim and lyric timing",
    "intro": "Shared intros",
}


class Answer(BaseModel):
    file: str
    hint: str | None = None
    link: str | None = None
    # The source path, so the answer can be keyed on the track's fingerprint
    # as well as its filename. Optional because an imported hints file has
    # only the name, and an answer with no fingerprint is still an answer.
    path: str | None = None
    # What was on screen when this was answered, kept so a later audit can ask
    # what you were looking at rather than only what you decided.
    shown: dict | None = None


class AnswerBatch(BaseModel):
    answers: list[Answer]


@router.get("/queue", response_model=schema.ReviewQueue)
async def queue():
    """-> the groups, each with its rows, plus the answer already on file.

    Counts come back even for empty groups. A group that vanishes when it
    empties reads as "this question does not exist" rather than "nothing is
    waiting", and the difference matters when you are deciding whether the
    pipeline ran at all.
    """
    try:
        data = await bridge.call("queue")
    except WorkerError as exc:
        raise HTTPException(503, f"pipeline worker: {exc}") from exc
    hints = data["hints"]
    groups = []
    for key in ORDER:
        rows = data["groups"].get(key) or []
        for row in rows:
            row["answered"] = hints.get(row["file"]) or None
        groups.append({"key": key, "label": LABEL[key],
                       "count": len(rows), "rows": rows})
    return {"groups": groups, "total": sum(g["count"] for g in groups)}


@router.get("/evidence", response_model=schema.Evidence)
async def evidence(path: str):
    """-> what each source said about this track, grouped by value."""
    return {"fields": candidates.for_track(path)}


@router.post("/parse", response_model=schema.ParsedHint)
async def parse(body: dict):
    """-> how review.py will read this hint, before it is saved.

    The UI shows this back as you type. Issue #63 is why: a bare word became a
    title at confidence 1.0 and 28 tracks shipped wrong with nobody asked.
    """
    try:
        return await bridge.call("parse", hint=body.get("hint") or "")
    except WorkerError as exc:
        raise HTTPException(503, f"pipeline worker: {exc}") from exc


@router.post("/answers", response_model=schema.AnswerResult)
async def answers(batch: AnswerBatch):
    """Write answers to hints.tsv, the log nothing else can regenerate.

    Recorded in app.db first, then the whole current state is projected onto
    hints.tsv. Projection rather than append is what makes undo possible: undo
    marks the batch and re-projects, and the file that comes out is the file
    that would have come out had the batch never happened.

    Batched because the common case is bulk: measured on this library, almost
    every one of 1758 existing answers is a bare `y`. One request per row would
    rewrite the file three hundred times to record one decision, and one batch
    is one undo.
    """
    payload = [a.model_dump() for a in batch.answers]
    parsed = {}
    for answer in payload:
        hint = answer.get("hint") or ""
        if hint and hint not in parsed:
            try:
                parsed[hint] = await bridge.call("parse", hint=hint)
            except WorkerError:
                parsed[hint] = {}
    batch_id = answer_log.record(parsed, payload)
    try:
        result = await bridge.call("answer", answers=payload)
    except WorkerError as exc:
        raise HTTPException(503, f"pipeline worker: {exc}") from exc
    return {**result, "batch": batch_id}


@router.post("/undo", response_model=schema.UndoResult)
async def undo():
    """Take back the last batch of answers, however many rows it covered."""
    batch, count = answer_log.last_batch()
    if not batch or batch == "seed":
        raise HTTPException(400, "nothing to undo")
    answer_log.undo(batch)
    # Only the rows that batch touched, merged in, never a whole-file rebuild.
    # A rebuild from the log would revert rows the log happens to hold an old
    # answer for, which is every row it was seeded with.
    try:
        result = await bridge.call("answer", answers=answer_log.reverted(batch))
    except WorkerError as exc:
        raise HTTPException(503, f"pipeline worker: {exc}") from exc
    return {"undone": count, "total": result["total"]}
