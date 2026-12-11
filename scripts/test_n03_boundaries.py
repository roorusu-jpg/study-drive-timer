#!/usr/bin/env python3
"""Synthetic fixture test for the N03 boundary-to-GeoJSON extractor."""
import json
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path

GML = """<?xml version="1.0" encoding="UTF-8"?>
<gml:FeatureCollection xmlns:gml="http://www.opengis.net/gml/3.2"
 xmlns:ksj="https://example.invalid/ksj">
 <gml:featureMember><ksj:AdministrativeBoundary>
  <ksj:N03_001>千葉県</ksj:N03_001><ksj:N03_004>佐倉市</ksj:N03_004><ksj:N03_007>12212</ksj:N03_007>
  <ksj:geometry><gml:MultiSurface><gml:surfaceMember><gml:Polygon>
   <gml:exterior><gml:LinearRing><gml:posList>35.7 140.1 35.7 140.2 35.8 140.2 35.7 140.1</gml:posList></gml:LinearRing></gml:exterior>
   <gml:interior><gml:LinearRing><gml:posList>35.72 140.12 35.72 140.13 35.73 140.13 35.72 140.12</gml:posList></gml:LinearRing></gml:interior>
  </gml:Polygon></gml:surfaceMember></gml:MultiSurface></ksj:geometry>
 </ksj:AdministrativeBoundary></gml:featureMember>
 <gml:featureMember><ksj:AdministrativeBoundary>
  <ksj:N03_001>千葉県</ksj:N03_001><ksj:N03_004>佐倉市</ksj:N03_004><ksj:N03_007>12212</ksj:N03_007>
  <ksj:geometry><gml:Polygon>
   <gml:exterior><gml:LinearRing><gml:posList>35.9 140.3 35.9 140.4 36.0 140.4 35.9 140.3</gml:posList></gml:LinearRing></gml:exterior>
  </gml:Polygon></ksj:geometry>
 </ksj:AdministrativeBoundary></gml:featureMember>
</gml:FeatureCollection>
"""


def main():
    root = Path(__file__).resolve().parents[1]
    extractor = root / "scripts" / "extract-municipality-boundaries.py"
    with tempfile.TemporaryDirectory() as temp:
        archive = Path(temp) / "fixture.zip"
        output = Path(temp) / "boundaries.geojson"
        with zipfile.ZipFile(archive, "w", compression=zipfile.ZIP_DEFLATED) as zf:
            zf.writestr("fixture.gml", GML)
        subprocess.run([sys.executable, str(extractor), str(archive), str(output)], check=True)
        data = json.loads(output.read_text(encoding="utf-8"))
        assert data["type"] == "FeatureCollection"
        assert data["municipalityCount"] == 1
        assert data["featureCount"] == 2
        assert len(data["features"]) == 2
        first = data["features"][0]
        assert first["properties"]["id"] == "12212"
        assert first["geometry"]["type"] == "MultiPolygon"
        exterior = first["geometry"]["coordinates"][0][0]
        hole = first["geometry"]["coordinates"][0][1]
        assert exterior[0] == [140.1, 35.7], exterior[0]
        assert hole[0] == [140.12, 35.72], hole[0]
        assert exterior[0] == exterior[-1]
        assert not output.with_suffix(".geojson.tmp").exists()
    print("N03 boundary GeoJSON fixture test passed")


if __name__ == "__main__":
    main()
