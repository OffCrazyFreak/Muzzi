"""What moving the auto-accept bar would cost, before you move it.

`review.py` tiers a row by comparing its score against two numbers: 0.90 to
auto-accept and 0.55 to be worth asking about. Today you set them, run the
pipeline, and find out afterwards how many rows you just gave yourself.

Counting is arithmetic over `cache/review.json`, so it costs nothing and runs
nothing. It is a preview of tiering, not of scoring: a hint still overrides
outright, and this cannot know what a source would say on a future run.
"""
import json

from app import config

# review.py's own defaults. Named here so the preview and the pipeline cannot
# drift apart silently; if these ever move, they move in one place.
AUTO = 0.90
REVIEW = 0.55


def _scores():
    with open(config.REVIEW_JSON, encoding="utf-8") as fh:
        return [r.get("confidence") or 0.0 for r in json.load(fh)]


def counts(auto=AUTO, review=REVIEW):
    """-> how many rows land in each tier at these two thresholds."""
    scores = _scores()
    auto_n = sum(1 for s in scores if s >= auto)
    review_n = sum(1 for s in scores if review <= s < auto)
    suspect_n = sum(1 for s in scores if s < review)
    return {"total": len(scores), "auto": auto_n, "review": review_n,
            "suspect": suspect_n, "auto_thresh": auto, "review_thresh": review}


# Twenty buckets across the whole range. Enough to show where a library piles
# up (this one stacks hard against 1.0) without turning the chart into noise.
BUCKETS = 20


def histogram():
    """-> how many tracks fall in each of BUCKETS bands from 0 to 1.

    The shape is the point. Two sampled thresholds tell you what moving the bar
    costs at those two places; the distribution tells you where the cliff is,
    which is the question actually being asked.
    """
    counts = [0] * BUCKETS
    for score in _scores():
        index = min(BUCKETS - 1, max(0, int(score * BUCKETS)))
        counts[index] += 1
    return counts


def preview(auto=AUTO, review=REVIEW):
    """-> the counts here, and at a step either side of the auto bar.

    Both neighbours, not just the stricter one. The question being asked is
    "what does moving this cost me", and it costs in both directions: tighter
    means more rows to answer, looser means more shipped without anyone
    looking.
    """
    return {
        "now": counts(auto, review),
        "nearby": [counts(round(auto + step, 2), review)
                   for step in (-0.05, 0.05) if 0 < auto + step < 1],
        "histogram": histogram(),
    }
