#!/usr/bin/env python3
"""Regression test: disconnected municipality fragments each get a visit candidate."""
import json
import subprocess
import sys
import tempfile
from pathlib import Path

from shapely.geometry import Point, shape


ROOT = Path(__file__).resolve().parents[1]
BUILDER = ROOT / "scripts" / "build-municipality-visit-candidates.py"


def main():
    # Two separated islands/fragments belonging to one municipality.
    boundary = {
        "type": "FeatureCollection",
        "sourceVersion": "fixture",
        "features": [{
            "type": "Feature",
            "properties": {"id": "01234", "name": "分離自治体", "prefecture": "北海道"},
            "geometry": {
                "type": "MultiPolygon",
                "coordinates": [
                    [[[140.0, 43.0], [140.2, 43.0], [140.2, 43.2], [140.0, 43.2], [140.0, 43.0]]],
                    [[[141.0, 44.0], [141.01, 44.0], [141.01, 44.01], [141.0, 44.01], [141.0, 44.0]]],
                ],
            },
        }],
    }
    catalog = {
        "municipalityCount": 1,
        "municipalities": [{
            "id": "01234",
            "name": "分離自治体",
            "prefecture": "北海道",
            "prefectureCode": "01",
        }],
    }

    with tempfile.TemporaryDirectory() as directory:
        folder = Path(directory)
        boundary_path = folder / "boundaries.geojson"
        catalog_path = folder / "municipalities.json"
        output_path = folder / "candidates.json"
        boundary_path.write_text(json.dumps(boundary, ensure_ascii=False), encoding="utf-8")
        catalog_path.write_text(json.dumps(catalog, ensure_ascii=False), encoding="utf-8")

        subprocess.run(
            [sys.executable, str(BUILDER), str(boundary_path), str(catalog_path), str(output_path)],
            check=True,
            cwd=ROOT,
            capture_output=True,
            text=True,
        )
        result = json.loads(output_path.read_text(encoding="utf-8"))

    assert result["municipalityCount"] == 1
    item = result["municipalities"][0]
    assert item["id"] == "01234"
    assert len(item["candidates"]) == 2, item["candidates"]

    polygons = [shape({"type": "Polygon", "coordinates": coords}) for coords in boundary["features"][0]["geometry"]["coordinates"]]
    for candidate in item["candidates"]:
        point = Point(candidate["lon"], candidate["lat"])
        assert any(polygon.covers(point) for polygon in polygons), candidate

    # The two representative points must cover the two disconnected fragments.
    assert all(any(polygon.covers(Point(c["lon"], c["lat"])) for c in item["candidates"]) for polygon in polygons)
    print("Disconnected municipality fragment candidate test passed")


if __name__ == "__main__":
    main()
