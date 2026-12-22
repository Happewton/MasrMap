#!/usr/bin/env python3
"""Write the audited coordinate corrections back into the source catalogues.

The shipped JavaScript was corrected by work/apply_fixes.py, but the Python
catalogues had not been updated. This script makes those corrections durable
so rebuilding places, cities and roads cannot silently restore old positions.
It is deliberately conservative: it only edits dict blocks whose ids are in
the audited correction tables and reports every id it could not find.
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "work"))
from apply_fixes import PLACES_FIX, CITIES_FIX, PLACES_REGION_MOVE, CITIES_REGION_MOVE  # noqa: E402

FILES = [
    ROOT / "build" / "make_places.py",
    ROOT / "build" / "places_a.py",
    ROOT / "build" / "places_b.py",
    ROOT / "build" / "cities.py",
]


def number(value: float) -> str:
    return ("%.8f" % value).rstrip("0").rstrip(".")


def update_blocks(text: str, fixes: dict[str, tuple[float, float]], region_moves: dict[str, str]) -> tuple[str, set[str], set[str]]:
    found: set[str] = set()
    missing_regions: set[str] = set()
    matches = list(re.finditer(r"dict\(id=(['\"])(.*?)\1", text, re.S))
    # Replace from the end towards the start so earlier match offsets remain
    # valid when a corrected coordinate changes the block length.
    for index in range(len(matches) - 1, -1, -1):
        match = matches[index]
        item_id = match.group(2)
        if item_id not in fixes and item_id not in region_moves:
            continue
        end = matches[index + 1].start() if index + 1 < len(matches) else len(text)
        block = text[match.start():end]
        if item_id in fixes:
            lon, lat = fixes[item_id]
            block, nlon = re.subn(r"\blon\s*=\s*-?\d+(?:\.\d+)?", "lon=" + number(lon), block, count=1)
            block, nlat = re.subn(r"\blat\s*=\s*-?\d+(?:\.\d+)?", "lat=" + number(lat), block, count=1)
            if nlon and nlat:
                found.add(item_id)
        if item_id in region_moves:
            old_region = region_moves[item_id]
            # Cities carry an explicit region field. Place catalogues are
            # nested by region and are handled by make_places.py instead.
            block, nregion = re.subn(r"\bregion\s*=\s*(['\"])[^'\"]+\1", "region=" + repr(old_region), block, count=1)
            if nregion:
                found.add(item_id)
            else:
                missing_regions.add(item_id)
        text = text[:match.start()] + block + text[end:]
    return text, found, missing_regions


def main() -> None:
    all_regions = dict(CITIES_REGION_MOVE)
    found: set[str] = set()
    missing: set[str] = set()
    for path in FILES:
        text = path.read_text(encoding="utf-8")
        # Place and city catalogues intentionally use different reference
        # points for shared names (for example Esna). Never merge these two
        # correction tables into one global coordinate mapping.
        fixes = CITIES_FIX if path.name == "cities.py" else PLACES_FIX
        # Place region moves are applied in merged_regions(), not by trying
        # to cut nested Python lists with regular expressions.
        regions = all_regions if path.name == "cities.py" else {}
        updated, yes, no = update_blocks(text, fixes, regions)
        if updated != text:
            path.write_text(updated, encoding="utf-8", newline="\n")
        found |= yes
        missing |= no
        print(f"{path.relative_to(ROOT)}: {len(yes)} audited blocks updated")
    expected = set(PLACES_FIX) | set(CITIES_FIX) | set(all_regions)
    # Some ids occur in both catalogues; a missing id in one file is fine if
    # it occurs in another. Report only ids absent from every source file.
    combined = "\n".join(p.read_text(encoding="utf-8") for p in FILES)
    absent = sorted(i for i in expected if f"id='{i}'" not in combined and f'id="{i}"' not in combined)
    print(f"Audited ids found: {len(found)}; absent from all catalogues: {absent}")
    if absent:
        raise SystemExit("Refusing to leave audited corrections unapplied: " + ", ".join(absent))


if __name__ == "__main__":
    main()
