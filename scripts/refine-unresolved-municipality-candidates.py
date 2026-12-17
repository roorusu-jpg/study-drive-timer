#!/usr/bin/env python3
"""Generate additional interior candidates for unresolved municipalities.

Uses polygon triangulation to spread candidate points across each municipality's
land components. This is candidate generation only; points are not road-snapped.
"""
import json
import sys
from pathlib import Path

from shapely.geometry import Point, shape
from shapely.ops import triangulate

MAX_EXTRA_PER_MUNICIPALITY = 25


def polygon_parts(geom):
    if geom.geom_type == "Polygon":
        return [geom]
    if geom.geom_type == "MultiPolygon":
        return list(geom.geoms)
    if geom.geom_type == "GeometryCollection":
        return [g for g in geom.geoms if g.geom_type == "Polygon"]
    raise ValueError(f"未対応の境界形状です: {geom.geom_type}")


def refine(candidates_data, snapped_data, boundaries_data, max_extra=MAX_EXTRA_PER_MUNICIPALITY):
    records = {m["id"]: m for m in candidates_data["municipalities"]}
    unresolved = {m["id"] for m in snapped_data.get("unresolved", [])}
    boundary_by_id = {}
    for feature in boundaries_data.get("features", []):
        code = feature.get("properties", {}).get("id")
        if code in unresolved:
            boundary_by_id[code] = shape(feature["geometry"])
    missing = unresolved - records.keys()
    if missing:
        raise ValueError(f"候補データに存在しない未解決自治体: {sorted(missing)[:10]}")
    if unresolved - boundary_by_id.keys():
        raise ValueError(f"境界データに存在しない未解決自治体: {sorted(unresolved - boundary_by_id.keys())[:10]}")

    output = []
    for code in sorted(unresolved):
        item = records[code]
        geom = boundary_by_id[code]
        existing = item.get("candidates", [])
        seen = {(round(c["lat"], 7), round(c["lon"], 7)) for c in existing}
        proposals = []
        # Triangulation yields spatially distributed interior samples; only
        # triangles fully covered by the municipality are accepted.
        for polygon in polygon_parts(geom):
            if polygon.is_empty or not polygon.is_valid:
                continue
            # Simplify complex administrative coastlines before triangulation
            # to avoid pathological runtime on very detailed island boundaries.
            # Every generated point is still checked against the original geometry.
            simplified = polygon.simplify(0.002, preserve_topology=True)
            work_polygon = simplified if simplified.is_valid and not simplified.is_empty else polygon
            for triangle in triangulate(work_polygon):
                if work_polygon.covers(triangle):
                    point = triangle.representative_point()
                    if not polygon.covers(point):
                        continue
                    key = (round(point.y, 7), round(point.x, 7))
                    if key not in seen:
                        seen.add(key)
                        proposals.append((triangle.area, point.y, point.x))
            # Guarantee at least one interior candidate for each polygon part.
            point = polygon.representative_point()
            key = (round(point.y, 7), round(point.x, 7))
            if key not in seen:
                seen.add(key)
                proposals.append((polygon.area, point.y, point.x))
        proposals.sort(key=lambda x: x[0], reverse=True)
        additions = []
        for _, lat, lon in proposals[:max_extra]:
            additions.append({
                "rank": len(existing) + len(additions) + 1,
                "lat": round(lat, 7),
                "lon": round(lon, 7),
            })
        output.append({
            "id": code,
            "name": item["name"],
            "prefecture": item["prefecture"],
            "prefectureCode": item.get("prefectureCode"),
            "candidates": existing + additions,
            "additionalCandidateCount": len(additions),
        })
    return {
        "schemaVersion": 1,
        "sourceVersion": candidates_data.get("sourceVersion"),
        "startLocation": candidates_data.get("startLocation"),
        "municipalityCount": len(output),
        "additionalCandidateCount": sum(x["additionalCandidateCount"] for x in output),
        "municipalities": output,
        "routingStatus": "refined_candidates_not_road_snapped",
        "warning": "追加候補は自治体ポリゴン内の点です。自動車道路への吸着・通行可能性・訪問順は未検証です。",
    }


def main():
    if len(sys.argv) != 5:
        raise SystemExit("Usage: python refine-unresolved-municipality-candidates.py candidates.json snapped.json boundaries.geojson output.json")
    candidates, snapped, boundaries = [
        json.loads(Path(p).read_text(encoding="utf-8")) for p in sys.argv[1:4]
    ]
    result = refine(candidates, snapped, boundaries)
    out = Path(sys.argv[4])
    out.parent.mkdir(parents=True, exist_ok=True)
    tmp = out.with_suffix(out.suffix + ".tmp")
    tmp.write_text(json.dumps(result, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    tmp.replace(out)
    print(json.dumps({
        "municipalityCount": result["municipalityCount"],
        "additionalCandidateCount": result["additionalCandidateCount"],
        "maxCandidatesPerMunicipality": max((len(m["candidates"]) for m in result["municipalities"]), default=0),
    }, ensure_ascii=False))


if __name__ == "__main__":
    main()
