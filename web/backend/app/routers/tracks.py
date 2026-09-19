"""Serving the source audio, read-only and seekable.

Deciding between an original and a remix means hearing them, and hearing them
means scrubbing rather than waiting. That needs range requests: without a 206,
the browser downloads the whole file before it will let you move the playhead.

Sources are read-only to every stage and they are read-only here too. Nothing
in this module opens a file for writing.
"""
import json
import os

from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import FileResponse, Response

from app import config

router = APIRouter(prefix="/api/tracks", tags=["tracks"])

MIME = {".mp3": "audio/mpeg", ".m4a": "audio/mp4", ".flac": "audio/flac",
        ".opus": "audio/opus", ".ogg": "audio/ogg", ".wav": "audio/wav"}

_allowed: set[str] = set()


def allowed_paths():
    """-> the source paths this pipeline knows about.

    An allowlist rather than a prefix check. The roots are wherever the user
    pointed the pipeline, so there is no single parent to contain them, and
    `..` normalisation against a moving root is the kind of guard that is
    correct until somebody adds a second root. A path the pipeline has never
    recorded is not a track and will not be served.
    """
    global _allowed
    if _allowed:
        return _allowed
    try:
        with open(config.REVIEW_JSON, encoding="utf-8") as fh:
            _allowed = {r["path"] for r in json.load(fh) if r.get("path")}
    except (OSError, ValueError, KeyError):
        _allowed = set()
    return _allowed


@router.get("/audio")
def audio(path: str, request: Request):
    if path not in allowed_paths():
        raise HTTPException(404, "not a track this pipeline knows about")
    if not os.path.exists(path):
        # The library lives on another partition, so this is usually an
        # unmounted drive rather than a deleted file. Saying which it is saves
        # the next twenty minutes.
        raise HTTPException(410, "the file is gone; is the drive mounted?")

    media = MIME.get(os.path.splitext(path)[1].lower(), "application/octet-stream")
    size = os.path.getsize(path)
    rng = request.headers.get("range")
    if not rng or not rng.startswith("bytes="):
        return FileResponse(path, media_type=media,
                            headers={"Accept-Ranges": "bytes"})

    first, _, last = rng.removeprefix("bytes=").partition("-")
    try:
        start = int(first) if first else 0
        end = int(last) if last else size - 1
    except ValueError:
        raise HTTPException(416, "bad range") from None
    end = min(end, size - 1)
    if start > end or start >= size:
        return Response(status_code=416,
                        headers={"Content-Range": f"bytes */{size}"})

    with open(path, "rb") as fh:
        fh.seek(start)
        chunk = fh.read(end - start + 1)
    return Response(chunk, status_code=206, media_type=media, headers={
        "Content-Range": f"bytes {start}-{end}/{size}",
        "Accept-Ranges": "bytes",
        "Content-Length": str(len(chunk)),
    })
