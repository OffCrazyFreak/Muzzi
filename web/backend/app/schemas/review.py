"""The shapes the review endpoints return.

These are the source of truth for the frontend's types: FastAPI publishes them
as OpenAPI and `@hey-api/openapi-ts` turns that into TypeScript types and Zod
schemas. Writing them by hand on both sides is how a renamed field becomes a
silent `undefined` in the browser three weeks later.

Optional is used honestly rather than defensively. `intro_secs` exists only on
a shared-intro row and `proposed_artist` is absent on a row nothing was found
for, which is exactly the row that needs a link.
"""
from pydantic import BaseModel, Field


class ReviewRow(BaseModel):
    file: str
    path: str
    confidence: float
    tier: str
    quality: str | None = None
    bpm: float | None = None
    key: str | None = None
    balkan: bool | None = None
    proposed_artist: str | None = None
    proposed_title: str | None = None
    proposed_album: str | None = None
    proposed_year: int | str | None = None
    reasons: list[str] = Field(default_factory=list)
    flags: list[str] = Field(default_factory=list)
    # "artist: discogs, human, local agree | title: ... agree", built by
    # review.py. Rendered as-is: it is already a sentence.
    checked: str | None = None
    # (label, url) pairs from links.dossier(), records before searches.
    links: list[tuple[str, str]] = Field(default_factory=list)
    source: str | None = None
    recording_id: str | None = None
    intro_group: int | None = None
    intro_secs: float | None = None
    # The answer already on file, so the card can show it back.
    answered: str | None = None


class ReviewGroup(BaseModel):
    key: str
    label: str
    count: int
    rows: list[ReviewRow]


class ReviewQueue(BaseModel):
    groups: list[ReviewGroup]
    total: int


class EvidenceValue(BaseModel):
    value: str
    sources: list[str]
    # Independence units. Cover Art Archive is MusicBrainz, so two of them
    # agreeing is one opinion held twice, and this is what says so.
    families: list[str]


class EvidenceField(BaseModel):
    field: str
    contested: bool
    values: list[EvidenceValue]


class Evidence(BaseModel):
    fields: list[EvidenceField]


class ParsedHint(BaseModel):
    """How review.parse_hint read what you typed, before it is saved."""
    verdict: str | None = None
    payload: str | float | bool | dict | None = None


class AnswerResult(BaseModel):
    saved: int
    total: int
    batch: str | None = None


class UndoResult(BaseModel):
    undone: int
    total: int
