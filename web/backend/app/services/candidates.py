"""What each source actually said, grouped by the value it said.

`review.json` carries one proposal per row: the winner. The question a person
is being asked is which of several readings is right, and the readings that
lost are in `cache/evidence.db`, one row per source per field.

Measured on this library: 254 track/field pairs where two sources hold
different values, across 107 artists, 69 titles, 66 albums and 12 years. Those
are the rows worth a card.

Read-only, and opened per request rather than held: sqlite handles that fine
at this size, and a long-lived handle in an async process is a lock waiting to
outlive the request that took it.
"""
import os
import sqlite3

from app import config

# The fields a person adjudicates. Deliberately not every field in the store:
# nobody is being asked to choose between two `total_tracks`, and offering the
# choice implies the answer matters.
CONTESTED = ("artist", "title", "album", "year")


def _connect():
    if not os.path.exists(config.EVIDENCE_DB):
        return None
    return sqlite3.connect(f"file:{config.EVIDENCE_DB}?mode=ro", uri=True)


def for_track(path):
    """-> [{field, values: [{value, sources, families}]}], contested first.

    `families` is the count that matters, not `sources`. Cover Art Archive is
    MusicBrainz, so two of them agreeing is one opinion held twice; the store
    records the family precisely so agreement can be counted in independent
    units. A field where every source names one value is still returned, so
    the card can show what was confirmed as well as what is disputed.
    """
    conn = _connect()
    if conn is None:
        return []
    try:
        rows = conn.execute(
            "SELECT field, value, source, family FROM observation "
            "WHERE track_path = ? AND state = 'FOUND' AND value IS NOT NULL "
            f"AND field IN ({','.join('?' * len(CONTESTED))}) "
            "ORDER BY field, value, source",
            (path, *CONTESTED)).fetchall()
    finally:
        conn.close()

    by_field = {}
    for field, value, source, family in rows:
        by_field.setdefault(field, {}).setdefault(
            value, {"sources": [], "families": set()})
        entry = by_field[field][value]
        entry["sources"].append(source)
        entry["families"].add(family)

    out = []
    for field in CONTESTED:
        values = by_field.get(field)
        if not values:
            continue
        ranked = sorted(
            ({"value": v, "sources": e["sources"],
              "families": sorted(e["families"])} for v, e in values.items()),
            # Most independent families first, then most sources, then
            # alphabetically so two runs over one track agree.
            key=lambda x: (-len(x["families"]), -len(x["sources"]), x["value"]))
        out.append({"field": field, "contested": len(ranked) > 1,
                    "values": ranked})
    # A field two sources disagree about is the reason the row is in the queue,
    # so it goes first regardless of which field it is.
    return sorted(out, key=lambda f: not f["contested"])
