"""Does art_missing's artwork reach the files? Read-only on the real output.

art_missing fetches covers for exactly the tracks cascade found no album for,
and writes cache/art_extra.json. write_tags resolves art through
art_index[cascade.cover_url] only. If those two never meet, the stage is doing
work nothing collects.

Maps output back to source through the MUZZI_SOURCE_FILE tag write_tags
stamps on every file, rather than guessing at renamed filenames.
"""
import json
import os

import mutagen
from mutagen.id3 import ID3
from mutagen.mp4 import MP4

LIB = "/home/silver/Desktop/Muzzi"
OUT = os.path.join(LIB, "output", "_all")


def load(n):
    with open(os.path.join(LIB, "cache", n + ".json"), encoding="utf-8") as fh:
        return json.load(fh)


extra = load("art_extra")
casc = load("cascade")
found = {p for p, v in extra.items() if v.get("status") == "found"}
print(f"art_missing found artwork for {len(found)} tracks")
no_cover = {p for p in found
            if not ((casc.get(p) or {}).get("facts") or {}).get("cover_url")}
print(f"  of those, cascade has no cover_url: {len(no_cover)}")
print("  (write_tags looks up art_index[cover_url] and nothing else)\n")

# source basename -> has art in the shipped file
shipped = {}
for root, _, files in os.walk(OUT):
    for fn in files:
        ext = os.path.splitext(fn)[1].lower()
        if ext not in (".mp3", ".m4a"):
            continue
        p = os.path.join(root, fn)
        try:
            if ext == ".mp3":
                t = ID3(p)
                src = None
                for k in t.keys():
                    if k == "TXXX:MUZZI_SOURCE_FILE":
                        src = str(t[k].text[0])
                has_art = any(k.startswith("APIC") for k in t.keys())
            else:
                t = MP4(p).tags or {}
                raw = t.get("----:com.apple.iTunes:MUZZI_SOURCE_FILE")
                src = raw[0].decode() if raw else None
                has_art = "covr" in t
        except Exception:
            continue
        if src:
            shipped[src] = has_art

print(f"shipped files carrying a MUZZI_SOURCE_FILE tag: {len(shipped)}")

names = {os.path.basename(p) for p in no_cover}
present = [n for n in names if n in shipped]
with_art = [n for n in present if shipped[n]]
print(f"\nof the {len(no_cover)} tracks art_missing fetched art for:")
print(f"  actually shipped          : {len(present)}")
print(f"  and carry embedded art    : {len(with_art)}")
print(f"  shipped with NO art       : {len(present) - len(with_art)}")
