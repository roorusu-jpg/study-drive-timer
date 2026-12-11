#!/usr/bin/env python3
"""Fixture test for municipality interior visit-candidate generation."""
import json
import subprocess
import sys
import tempfile
from pathlib import Path


def main():
    root = Path(__file__).resolve().parents[1]
    script = root / "scripts" / "build-municipality-visit-candidates.py"
    with tempfile.TemporaryDirectory() as temp:
        base = Path(temp)
        boundaries = base / "boundaries.geojson"
        catalog = base / "municipalities.json"
        output = base / "candidates.json"
        ring_a = [[139.0, 35.0], [139.1, 35.0], [139.1, 35.1], [139.0, 35.1], [139.0, 35.0]]
        ring_b = [[139.2, 35.0], [139.21, 35.0], [139.21, 35.01], [139.2, 35.01], [139.2, 35.0]]
        boundaries.write_text(json.dumps({
            "type": "FeatureCollection",
            "sourceVersion": "fixture",
            "features": [{
                "type": "Feature",
                "properties": {"id": "12212"},
                "geometry": {"type": "MultiPolygon", "coordinates": [[ring_a], [ring_b]]}
            }]
        }), encoding="utf-8")
        catalog.write_text(json.dumps({
            "municipalityCount": 1,
            "municipalities": [{"id": "12212", "name": "佐倉市", "prefecture": "千葉県"}]
        }), encoding="utf-8")
        subprocess.run([sys.executable, str(script), str(boundaries), str(catalog), str(output)], check=True)
        data = json.loads(output.read_text(encoding="utf-8"))
        assert data["municipalityCount"] == 1
        candidates = data["municipalities"][0]["candidates"]
        assert len(candidates) == 2
        assert candidates[0]["componentAreaSquareDegrees"] > candidates[1]["componentAreaSquareDegrees"]
        for candidate in candidates:
            assert 139.0 <= candidate["lon"] <= 139.21
            assert 35.0 <= candidate["lat"] <= 35.1
        assert "not final route stops" in data["warning"]
    print("Municipality visit-candidate fixture test passed")


if __name__ == "__main__":
    main()
