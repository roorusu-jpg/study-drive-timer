#!/usr/bin/env python3
import json
import tempfile
import unittest
from pathlib import Path

from shapely.geometry import mapping, Polygon

from match_ferry_ports_to_municipalities import build_report


class FerryPortMunicipalityMatchTests(unittest.TestCase):
    def test_exact_polygon_match_and_unmatched_port(self):
        with tempfile.TemporaryDirectory() as tmp:
            boundary_path = Path(tmp) / "boundaries.geojson"
            polygon = Polygon([(139.0, 35.0), (140.0, 35.0), (140.0, 36.0), (139.0, 36.0)])
            boundary_path.write_text(json.dumps({
                "type": "FeatureCollection",
                "features": [{
                    "type": "Feature",
                    "properties": {"id": "13101", "name": "千代田区", "prefecture": "東京都"},
                    "geometry": mapping(polygon),
                }],
            }), encoding="utf-8")

            candidates = {
                "source": {"license": "ODbL 1.0"},
                "candidates": [{
                    "candidateId": "route-1",
                    "name": "港A〜港B",
                    "service": "passenger",
                    "ports": [
                        {"name": "港A", "lat": 35.5, "lon": 139.5},
                        {"name": "港B", "lat": 37.0, "lon": 141.0},
                    ],
                    "operatorSourceUrls": ["https://operator.example/route"],
                }],
            }
            report = build_report(candidates, str(boundary_path))
            self.assertEqual(report["summary"]["candidateRouteCount"], 1)
            self.assertEqual(report["summary"]["uniquePortCount"], 2)
            self.assertEqual(report["summary"]["matchedPortCount"], 1)
            self.assertEqual(report["summary"]["unmatchedPortCount"], 1)
            self.assertEqual(report["matchedMunicipalityIds"], ["13101"])
            self.assertEqual(report["routes"][0]["portMatchStatus"], "some_ports_unmatched")
            self.assertTrue(report["routes"][0]["geometryNotIncluded"])
            self.assertEqual(report["routes"][0]["ports"][0]["municipalityMatches"][0]["municipalityId"], "13101")

    def test_shared_boundary_keeps_all_covering_municipalities(self):
        with tempfile.TemporaryDirectory() as tmp:
            boundary_path = Path(tmp) / "boundaries.geojson"
            features = []
            for code, name, polygon in [
                ("A", "左", Polygon([(0,0),(1,0),(1,1),(0,1)])),
                ("B", "右", Polygon([(1,0),(2,0),(2,1),(1,1)])),
            ]:
                features.append({"type":"Feature","properties":{"id":code,"name":name,"prefecture":"試験"},"geometry":mapping(polygon)})
            boundary_path.write_text(json.dumps({"type":"FeatureCollection","features":features}), encoding="utf-8")
            candidates = {"candidates":[{"candidateId":"r","ports":[{"name":"境界港","lat":0.5,"lon":1.0}]}]}
            report = build_report(candidates, str(boundary_path))
            ids = [m["municipalityId"] for m in report["routes"][0]["ports"][0]["municipalityMatches"]]
            self.assertEqual(set(ids), {"A", "B"})


if __name__ == "__main__":
    unittest.main()
