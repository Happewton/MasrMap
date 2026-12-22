#!/usr/bin/env python3
"""Independent source/content audit for the MasrMap unified basemap.

Writes build/basemap-source-report.json. Frame checks live in
build/validate_basemap.js; this script checks the things those checks cannot:
source corrections, route waypoints, derived anchors, topology and assets.
"""
from __future__ import annotations

import json
import math
import re
import sys
from collections import Counter
from pathlib import Path

from shapely.geometry import Point, Polygon

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "build"))
sys.path.insert(0, str(ROOT / "work"))
from canonical import AFFINE, project  # noqa: E402
from apply_fixes import PLACES_FIX, CITIES_FIX, PLACES_REGION_MOVE, CITIES_REGION_MOVE  # noqa: E402

NUM = re.compile(r"[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][-+]?\d+)?")


def load_js(relative: str):
    text = (ROOT / relative).read_text(encoding="utf-8")
    return json.loads(text[text.find("{"):text.rfind("}") + 1])


def rings_of(d: str):
    rings, current = [], []
    for command, body in re.findall(r"([MLZ])([^MLZ]*)", d or "", re.I):
        values = [float(v) for v in NUM.findall(body)]
        if len(values) % 2:
            raise ValueError("Odd coordinate count in SVG path")
        if command.upper() == "M":
            if len(current) >= 3:
                rings.append(current)
            current = []
            pairs = list(zip(values[0::2], values[1::2]))
            if pairs:
                current.append(pairs[0])
                current.extend(pairs[1:])
        elif command.upper() == "L":
            current.extend(zip(values[0::2], values[1::2]))
        elif command.upper() == "Z":
            if len(current) >= 3:
                if current[0] != current[-1]:
                    current.append(current[0])
                rings.append(current)
            current = []
        else:
            raise ValueError("Unsupported SVG command: " + command)
    if len(current) >= 3:
        rings.append(current)
    return rings


def ring_area(ring):
    return abs(sum(ring[i][0] * ring[(i + 1) % len(ring)][1] - ring[(i + 1) % len(ring)][0] * ring[i][1] for i in range(len(ring)))) / 2


def polygon_of(d: str):
    """Compose serialized rings with even-odd (XOR) semantics.

    build_data.polys_to_rings flattens MultiPolygon exteriors and holes into
    one ring list. Treating every ring after the first as a hole loses disjoint
    exterior geometry; XOR handles both disjoint shells and nested holes.
    """
    rings = rings_of(d)
    degenerate = sum(1 for ring in rings if len(ring) < 3 or ring_area(ring) <= 1e-8)
    result = Polygon()
    for ring in rings:
        if len(ring) < 3 or ring_area(ring) <= 1e-8:
            continue
        try:
            part = Polygon(ring)
            if not part.is_valid:
                part = part.buffer(0)
            if part.is_empty:
                continue
            result = result.symmetric_difference(part)
            if not result.is_valid:
                result = result.buffer(0)
        except Exception:
            continue
    return (None if result.is_empty else result), degenerate


def xy(lon, lat):
    x, y = project(lon, lat)
    return round(x, 2), round(y, 2)


def main():
    data = load_js("masrmap/data.js")
    places = load_js("masrmap/places.js")
    cities = load_js("masrmap/cities.js")
    roads = load_js("masrmap/roads.js")
    campaign_text = (ROOT / "masrmap/campaign-data.js").read_text(encoding="utf-8")
    campaign = json.loads(campaign_text[campaign_text.find("{"):campaign_text.rfind("}") + 1])

    report = {
        "geometry": {"id": "egy-artwork-800-v1", "affine": AFFINE, "legacyFieldsQuarantined": ["shippedD", "shippedC", "shippedBbox"]},
        "counts": {
            "governorates": len(data["governorates"]),
            "localities": sum(len(v) for v in data["localities"].values()),
            "places": len(places["items"]),
            "cities": len(cities["items"]),
            "roads": len(roads["routes"]),
            "people": len(campaign["PEOPLE"]),
            "trivia": len(campaign["TRIVIA"]),
            "provinces": len(campaign["PROVINCES"]),
        },
        "coordinateCorrections": {},
        "roadWaypoints": {},
        "legacyGeometry": {},
        "contentAssets": {},
        "regionConsistency": {},
    }

    # Every audited correction must survive in the shipped output, not only
    # in the scratch correction script.
    for label, payload, fixes in (("places", places, PLACES_FIX), ("cities", cities, CITIES_FIX)):
        by_id = {item["id"]: item for item in payload["items"]}
        mismatches = []
        for item_id, (lon, lat) in fixes.items():
            if item_id not in by_id:
                mismatches.append({"id": item_id, "issue": "missing"})
                continue
            expected = xy(lon, lat)
            actual = [by_id[item_id]["x"], by_id[item_id]["y"]]
            if any(abs(actual[i] - expected[i]) > 0.03 for i in (0, 1)):
                mismatches.append({"id": item_id, "expected": expected, "actual": actual})
        report["coordinateCorrections"][label] = {"checked": len(fixes), "mismatches": mismatches, "ok": not mismatches}

    for label, payload, moves in (("places", places, PLACES_REGION_MOVE), ("cities", cities, CITIES_REGION_MOVE)):
        by_id = {item["id"]: item for item in payload["items"]}
        wrong = [{"id": item_id, "expected": target, "actual": by_id.get(item_id, {}).get("region")} for item_id, target in moves.items() if by_id.get(item_id, {}).get("region") != target]
        report["coordinateCorrections"][label + "RegionMoves"] = {"checked": len(moves), "mismatches": wrong, "ok": not wrong}

    # A route via-city should have its corrected city coordinate on the
    # route. Extra hand-authored waypoints and non-city via values are
    # intentionally excluded from this check.
    city_by_id = {item["id"]: item for item in cities["items"]}
    route_mismatches = []
    route_checks = 0
    for route in roads["routes"]:
        points = route.get("pts") or []
        for via in route.get("via") or []:
            if via not in city_by_id:
                continue
            route_checks += 1
            city = city_by_id[via]
            if not any(math.hypot(point[0] - city["x"], point[1] - city["y"]) <= 0.6 for point in points):
                route_mismatches.append({"route": route["id"], "via": via, "city": [city["x"], city["y"]]})
    report["roadWaypoints"] = {"checked": route_checks, "mismatches": route_mismatches, "ok": not route_mismatches}

    # Derived-anchor and topology audit. These are reported, not silently
    # “fixed” by changing the playable polygons during a UI overhaul.
    anchor_outside = []
    anchor_far = []
    degenerate_records = []
    polygons = []
    locality_polys = {}
    for gov, records in data["localities"].items():
        for index, record in enumerate(records):
            poly, degenerate = polygon_of(record.get("d", ""))
            if degenerate:
                degenerate_records.append({"governorate": gov, "name": record.get("n"), "rings": degenerate})
            if poly is None or poly.is_empty:
                continue
            polygons.append((gov, record.get("n"), poly))
            locality_polys[(gov, index)] = poly
            c = record.get("c")
            if c and not poly.covers(Point(c)):
                anchor_outside.append({"governorate": gov, "name": record.get("n"), "c": c})
            if c:
                distance = poly.centroid.distance(Point(c))
                if distance > 50:
                    anchor_far.append({"governorate": gov, "name": record.get("n"), "distance": round(distance, 2)})
    for gov in data["governorates"]:
        poly, degenerate = polygon_of(gov.get("d", ""))
        if degenerate:
            degenerate_records.append({"governorate": gov["id"], "name": gov["id"], "rings": degenerate})
        if poly is not None and not poly.is_empty and gov.get("c"):
            if not poly.covers(Point(gov["c"])):
                anchor_outside.append({"governorate": gov["id"], "name": gov["id"], "c": gov["c"]})
            if poly.centroid.distance(Point(gov["c"])) > 50:
                anchor_far.append({"governorate": gov["id"], "name": gov["id"], "distance": round(poly.centroid.distance(Point(gov["c"])), 2)})

    # localParents are backdrop silhouettes, not extra playable pieces. Audit
    # child coverage against them separately from piece/piece overlaps.
    local_parent_coverage = []
    for gov, parent in (data.get("localParents") or {}).items():
        parent_poly, _ = polygon_of(parent.get("d", ""))
        if parent_poly is None or parent_poly.is_empty:
            continue
        for index, record in enumerate(data["localities"].get(gov) or []):
            child = locality_polys.get((gov, index))
            if child is None:
                continue
            outside = child.difference(parent_poly).area
            if outside > 0.01:
                local_parent_coverage.append({"governorate": gov, "name": record.get("n"), "outsideArea": round(outside, 4)})

    within_overlaps = []
    across_overlaps = []
    for i, (gov_a, name_a, poly_a) in enumerate(polygons):
        for gov_b, name_b, poly_b in polygons[i + 1:]:
            try:
                area = poly_a.intersection(poly_b).area
            except Exception:
                continue
            if area > 0.01:
                row = {"a": gov_a + "/" + name_a, "b": gov_b + "/" + name_b, "area": round(area, 4)}
                (within_overlaps if gov_a == gov_b else across_overlaps).append(row)
    report["legacyGeometry"] = {
        "anchorOutside": {"count": len(anchor_outside), "items": anchor_outside[:30]},
        "anchorFarFromCentroid": {"count": len(anchor_far), "items": anchor_far[:20]},
        "localParentCoverage": {"count": len(local_parent_coverage), "items": local_parent_coverage[:30]},
        "degenerateRecords": {"count": len(degenerate_records), "items": degenerate_records[:30]},
        "withinGovernorateOverlaps": {"count": len(within_overlaps), "overOneSquareUnit": sum(1 for x in within_overlaps if x["area"] > 1), "items": within_overlaps[:20]},
        "acrossGovernorateOverlaps": {"count": len(across_overlaps), "overOneSquareUnit": sum(1 for x in across_overlaps if x["area"] > 1), "items": across_overlaps[:20]},
        "note": "These are legacy source/derived-anchor findings. The campaign preserves the working playable paths and quarantines shippedD/shippedC; a shared-topology GIS rebuild is still required for a complete topological cleanup.",
    }

    faiyum = next(g for g in data["governorates"] if g["id"] == "faiyum")
    delta_members = data["regions"]["delta"]["gov"]
    report["regionConsistency"] = {
        "faiyum": {"governorateRegion": faiyum["region"], "deltaListContains": "faiyum" in delta_members, "campaignRegion": next(p["region"] for p in campaign["PROVINCES"] if p["id"] == "faiyum")},
        "note": "The legacy region membership is preserved and explicitly reported; campaign province.region follows the governorate record.",
    }

    missing_assets = []
    for person in campaign["PEOPLE"]:
        path = ROOT / "masrmap" / person.get("portrait", "")
        if not path.exists():
            missing_assets.append(str(path.relative_to(ROOT)))
    for province in campaign["PROVINCES"]:
        pid = province["id"]
        for suffix in ("animal", "tree", "flower", "activity", "scene"):
            path = ROOT / "masrmap/assets/regional" / f"{pid}-{suffix}.svg"
            if not path.exists():
                missing_assets.append(str(path.relative_to(ROOT)))
    report["contentAssets"] = {"people": len(campaign["PEOPLE"]), "provinces": len(campaign["PROVINCES"]), "missing": missing_assets, "ok": not missing_assets}

    # The Farafra feature and city/place records must not disagree after a
    # future rebuild either.
    feature = next((f for f in data["features"] if f["id"] == "farafra-oasis"), None)
    farafra_city = city_by_id.get("farafra-oasis")
    report["regionConsistency"]["farafraFeature"] = {
        "feature": [feature.get("cx"), feature.get("cy")] if feature else None,
        "city": [farafra_city.get("x"), farafra_city.get("y")] if farafra_city else None,
        "aligned": bool(feature and farafra_city and abs(feature["cx"] - farafra_city["x"]) <= 0.03 and abs(feature["cy"] - farafra_city["y"]) <= 0.03),
    }

    report["summary"] = {
        "coordinateCorrectionsOk": all(v.get("ok", True) for k, v in report["coordinateCorrections"].items()),
        "roadWaypointsOk": report["roadWaypoints"]["ok"],
        "assetsOk": report["contentAssets"]["ok"],
        "farafraAligned": report["regionConsistency"]["farafraFeature"]["aligned"],
        "legacyTopologyClean": not anchor_outside and not within_overlaps and not across_overlaps and not degenerate_records and not local_parent_coverage,
    }
    destination = ROOT / "build/basemap-source-report.json"
    destination.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(report["summary"], indent=2))
    print("Legacy geometry:", json.dumps({k: v.get("count", v.get("overOneSquareUnit", 0)) for k, v in report["legacyGeometry"].items() if isinstance(v, dict)}, ensure_ascii=False))
    print("Wrote", destination.relative_to(ROOT))


if __name__ == "__main__":
    main()
