#!/usr/bin/env python3
"""Create interior candidate points from official municipality boundary polygons.

These are routing candidates only, not approved visit points. Each candidate
is guaranteed to lie inside its source polygon. A later road-network step must
snap candidates to legal drivable roads and reject excessive snap distances.
"""
import json
import sys
from pathlib import Path

from shapely.geometry import shape


MAX_CANDIDATES_PER_MUNICIPALITY = 5


def main():
    if len(sys.argv) != 3:
        raise SystemExit(
            "Usage: python scripts/build-municipality-visit-candidates.py "
            "<municipality-boundaries.geojson> <municipalities.json> <output.json>"
        )
    boundary_path = Path(sys.argv[1])
    catalog_path = Path(sys.argv[2])
    output_path = Path(sys.argv[3]) if len(sys.argv) > 3 else None
    # Keep argument validation explicit; the documented interface is three paths.
    if output_path is None:
        raise SystemExit("output path is required")

    boundaries = json.loads(boundary_path.read_text(encoding="utf-8"))
    catalog = json.loads(catalog_path.read_text(encoding="utf-8"))
    expected = {item["id"]: item for item in catalog["municipalities"]}
    grouped = {code: [] for code in expected}

    for feature in boundaries.get("features", []):
        props = feature.get("properties", {})
        code = props.get("id")
        if code not in expected:
            raise ValueError(f"境界データに未登録の行政コードがあります: {code}")
        geom = shape(feature["geometry"])
        if geom.is_empty or not geom.is_valid:
            raise ValueError(f"不正または空の境界形状です: {code}")
        polygons = [geom] if geom.geom_type == "Polygon" else list(geom.geoms)
        for polygon in polygons:
            if polygon.geom_type != "Polygon" or polygon.is_empty or not polygon.is_valid:
                raise ValueError(f"不正なポリゴンです: {code}")
            point = polygon.representative_point()
            if not polygon.contains(point):
                raise ValueError(f"内部候補点がポリゴン外です: {code}")
            grouped[code].append({
                "areaSquareDegrees": polygon.area,
                "lat": point.y,
                "lon": point.x,
            })

    missing = sorted(code for code, parts in grouped.items() if not parts)
    if missing:
        raise ValueError(f"境界形状がない市区町村があります: {missing[:20]}")

    municipalities = []
    for code, item in expected.items():
        parts = sorted(grouped[code], key=lambda part: part["areaSquareDegrees"], reverse=True)
        candidates = []
        for rank, part in enumerate(parts[:MAX_CANDIDATES_PER_MUNICIPALITY], start=1):
            candidates.append({
                "rank": rank,
                "lat": round(part["lat"], 7),
                "lon": round(part["lon"], 7),
                "componentAreaSquareDegrees": round(part["areaSquareDegrees"], 12),
            })
        municipalities.append({
            "id": code,
            "name": item["name"],
            "prefecture": item["prefecture"],
            "candidates": candidates,
        })

    output = {
        "sourceVersion": boundaries.get("sourceVersion"),
        "candidatePolicy": "interior representative points of up to five largest polygon components per municipality",
        "maxCandidatesPerMunicipality": MAX_CANDIDATES_PER_MUNICIPALITY,
        "municipalityCount": len(municipalities),
        "municipalities": municipalities,
        "warning": "Candidates are not final route stops. Snap to the legal road graph and validate access before routing.",
    }
    output_path.parent.mkdir(parents=True, exist_ok=True)
    temporary = output_path.with_suffix(output_path.suffix + ".tmp")
    temporary.write_text(json.dumps(output, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    temporary.replace(output_path)
    print(json.dumps({
        "output": str(output_path),
        "municipalityCount": len(municipalities),
        "candidateCount": sum(len(item["candidates"]) for item in municipalities),
    }, ensure_ascii=False))


if __name__ == "__main__":
    main()
