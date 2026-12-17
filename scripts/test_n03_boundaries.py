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
  <ksj:N03_001>大阪府</ksj:N03_001><ksj:N03_003>大阪市</ksj:N03_003>
  <ksj:N03_004>大阪市</ksj:N03_004><ksj:wardName>中央区</ksj:wardName><ksj:N03_007>27102</ksj:N03_007>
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
        assert data["featureCount"] == 1
        assert len(data["features"]) == 1
        first = data["features"][0]
        assert first["properties"]["id"] == "12212"
        assert first["geometry"]["type"] == "MultiPolygon"
        exterior = first["geometry"]["coordinates"][0][0]
        hole = first["geometry"]["coordinates"][0][1]
        assert exterior[0] == [140.1, 35.7], exterior[0]
        assert hole[0] == [140.12, 35.72], hole[0]
        assert exterior[0] == exterior[-1]
        assert not output.with_suffix(".geojson.tmp").exists()

        paired_archive = Path(temp) / "paired-fixture.zip"
        paired_output = Path(temp) / "paired-boundaries.geojson"
        main_gml = """<?xml version="1.0" encoding="UTF-8"?>
        <gml:FeatureCollection xmlns:gml="http://www.opengis.net/gml/3.2"
         xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:ksj="https://example.invalid/ksj">
         <gml:featureMember><ksj:AdministrativeBoundary>
          <ksj:prefectureName>北海道</ksj:prefectureName>
          <ksj:municipalityName>札幌市</ksj:municipalityName>
          <ksj:administrativeAreaCode>01101</ksj:administrativeAreaCode>
          <gml:bounds xlink:href="#sf0"/>
         </ksj:AdministrativeBoundary></gml:featureMember>
        </gml:FeatureCollection>"""
        geometry_gml = """<?xml version="1.0" encoding="UTF-8"?>
        <gml:FeatureCollection xmlns:gml="http://www.opengis.net/gml/3.2"
         xmlns:xlink="http://www.w3.org/1999/xlink">
         <gml:Curve gml:id="cvbase0"><gml:segments><gml:LineStringSegment>
          <gml:posList>43.0 141.0 43.0 141.1 43.1 141.1 43.0 141.0</gml:posList>
         </gml:LineStringSegment></gml:segments></gml:Curve>
         <gml:OrientableCurve gml:id="_cv0_0" orientation="+">
          <gml:baseCurve xlink:href="#cvbase0"/>
         </gml:OrientableCurve>
         <gml:Surface gml:id="sf0"><gml:patches><gml:PolygonPatch>
          <gml:exterior><gml:Ring><gml:curveMember xlink:href="#_cv0_0"/></gml:Ring></gml:exterior>
         </gml:PolygonPatch></gml:patches></gml:Surface>
        </gml:FeatureCollection>"""
        with zipfile.ZipFile(paired_archive, "w", compression=zipfile.ZIP_DEFLATED) as zf:
            zf.writestr("N03-20260101_01.xml", main_gml)
            zf.writestr("N03-20260101_01_subprefectures.xml", geometry_gml)
        subprocess.run([sys.executable, str(extractor), str(paired_archive), str(paired_output)], check=True)
        paired_data = json.loads(paired_output.read_text(encoding="utf-8"))
        assert paired_data["municipalityCount"] == 1
        paired_ring = paired_data["features"][0]["geometry"]["coordinates"][0][0]
        assert paired_ring[0] == [141.0, 43.0], paired_ring[0]
        assert paired_ring[0] == paired_ring[-1]
    print("N03 boundary GeoJSON fixture test passed")


if __name__ == "__main__":
    main()
