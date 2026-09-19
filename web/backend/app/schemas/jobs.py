"""The shapes the job endpoints return."""
from pydantic import BaseModel


class Toggle(BaseModel):
    key: str
    label: str
    default: bool
    # False when nothing in the CLI honours this yet. The UI renders it
    # disabled with the reason rather than hiding it, so the panel stays an
    # inventory of what Muzzi does rather than of what this screen wired up.
    supported: bool
    detail: str


class OptionGroup(BaseModel):
    key: str
    label: str
    note: str
    defaults: str
    toggles: list[Toggle]


class OptionsResponse(BaseModel):
    groups: list[OptionGroup]
    presets: list[str]


class TierCounts(BaseModel):
    total: int
    auto: int
    review: int
    suspect: int
    auto_thresh: float
    review_thresh: float


class ThresholdPreview(BaseModel):
    now: TierCounts
    nearby: list[TierCounts]
    # Every confidence in the library, so the UI can draw the distribution
    # rather than infer its shape from three sampled points.
    histogram: list[int]


class Job(BaseModel):
    id: str
    kind: str
    roots: str
    state: str
    started_at: float
    ended_at: float | None = None
    exit_code: int | None = None


class JobList(BaseModel):
    jobs: list[Job]
    running: bool


class JobPlan(BaseModel):
    stages: list[str]
    flags: list[str]
    raw: str


class JobStarted(BaseModel):
    id: str
