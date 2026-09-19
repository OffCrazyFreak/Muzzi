"""API keys, and the answer log as a file you can carry.

Keys go in and never come back out. The GET says which are set and which are
not, and nothing here ever returns a value: `config/secrets.json` holds live
credentials in plaintext today, and an endpoint that reads them back is one
misconfigured proxy away from publishing them.
"""
import json
import os
import time

from fastapi import APIRouter, HTTPException, UploadFile
from fastapi.responses import FileResponse
from pydantic import BaseModel

from app import config
from app.bridge import WorkerError, bridge
from app.schemas import settings as schema

router = APIRouter(prefix="/api/settings", tags=["settings"])

# What each key actually changes, so the setup screen can say which ones
# matter. Only acoustid_key alters behaviour outright: without it the
# fingerprint lookup is skipped and identification falls back to text search.
KEYS = {
    "contact": "Your email or a URL. MusicBrainz requires it in the "
               "User-Agent and will throttle a request without one.",
    "acoustid_key": "Fingerprint identification. Without it, tracks are "
                    "identified by text search alone.",
    "lastfm_api_key": "Genres and artist country.",
    "lastfm_shared_secret": "Paired with the Last.fm key.",
    "genius_access_token": "Lyrics, after LRCLIB and YouTube Music.",
    "discogs_token": "Releases MusicBrainz does not carry.",
}


class KeyUpdate(BaseModel):
    key: str
    value: str


def _load():
    try:
        with open(config.SECRETS, encoding="utf-8") as fh:
            return json.load(fh)
    except (OSError, ValueError):
        return {}


@router.get("/keys", response_model=schema.ApiKeys)
def keys():
    """-> which keys are set. Never their values."""
    have = _load()
    return {"keys": [{"key": key, "what": what,
                      "state": "set" if have.get(key) else "unset"}
                     for key, what in KEYS.items()]}


@router.put("/keys", response_model=schema.KeySaved)
def set_key(body: KeyUpdate):
    if body.key not in KEYS:
        raise HTTPException(400, f"unknown key: {body.key}")
    have = _load()
    if body.value:
        have[body.key] = body.value
    else:
        have.pop(body.key, None)
    os.makedirs(os.path.dirname(config.SECRETS), exist_ok=True)
    # Written through a temporary file in the same directory, then renamed.
    # A crash midway through a plain write leaves a truncated secrets file and
    # every source unauthenticated at once.
    tmp = config.SECRETS + ".tmp"
    with open(tmp, "w", encoding="utf-8") as fh:
        json.dump(have, fh, indent=2, ensure_ascii=False)
    os.replace(tmp, config.SECRETS)
    os.chmod(config.SECRETS, 0o600)
    return {"key": body.key, "state": "set" if body.value else "unset"}


@router.get("/hints/export")
def export_hints():
    """The answer log, as the file it already is.

    This is the backup path, and in a hosted version it is what an account
    would otherwise be for: take your answers with you, bring them back later.
    """
    if not os.path.exists(config.HINTS):
        raise HTTPException(404, "no hints.tsv yet")
    stamp = time.strftime("%Y-%m-%d")
    return FileResponse(config.HINTS, media_type="text/tab-separated-values",
                        filename=f"muzzi-hints-{stamp}.tsv")


@router.post("/hints/import", response_model=schema.HintsImported)
async def import_hints(file: UploadFile):
    """Merge an exported hints file into the answers already here.

    Merge, never replace. Replacing is how you lose every answer given since
    the export, and `hints.tsv` is the one file nothing can regenerate. A row
    for a file already answered wins, because the file being uploaded is the
    one the person is holding right now.
    """
    raw = (await file.read()).decode("utf-8", errors="replace")
    incoming = []
    for line in raw.splitlines():
        parts = line.split("\t")
        if len(parts) < 2 or parts[0] in ("file", ""):
            continue
        incoming.append({"file": parts[0], "hint": parts[1] or None,
                         "link": (parts[2] if len(parts) > 2 else "") or None})
    if not incoming:
        raise HTTPException(400, "no answers found in that file")
    try:
        result = await bridge.call("answer", answers=incoming)
    except WorkerError as exc:
        raise HTTPException(503, f"pipeline worker: {exc}") from exc
    return {"imported": len(incoming), "total": result["total"]}
