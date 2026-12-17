import importlib.util
import unittest
from pathlib import Path
from shapely.geometry import mapping, box

SPEC = importlib.util.spec_from_file_location(
    "refine_candidates", Path(__file__).with_name("refine-unresolved-municipality-candidates.py")
)
module = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(module)


class RefineCandidateTests(unittest.TestCase):
    def setUp(self):
        self.candidates = {
            "sourceVersion": "fixture-v1",
            "startLocation": {"id": "TOKYO_STATION", "lat": 35.6812, "lon": 139.7671},
            "municipalities": [
                {"id": "A", "name": "A市", "prefecture": "北海道", "prefectureCode": "01",
                 "candidates": [{"rank": 1, "lat": 43.05, "lon": 141.35}]},
                {"id": "B", "name": "B市", "prefecture": "青森県", "prefectureCode": "02",
                 "candidates": [{"rank": 1, "lat": 40.0, "lon": 140.0}]},
            ],
        }
        self.snapped = {"unresolved": [{"id": "A"}]}
        self.boundaries = {"features": [
            {"type": "Feature", "properties": {"id": "A"},
             "geometry": mapping(box(141.0, 43.0, 141.2, 43.2))},
            {"type": "Feature", "properties": {"id": "B"},
             "geometry": mapping(box(139.9, 39.9, 140.1, 40.1))},
        ]}

    def test_only_unresolved_municipalities_are_refined(self):
        result = module.refine(self.candidates, self.snapped, self.boundaries, max_extra=8)
        self.assertEqual([m["id"] for m in result["municipalities"]], ["A"])
        self.assertGreater(result["additionalCandidateCount"], 0)

    def test_all_added_candidates_are_inside_boundary_and_unique(self):
        result = module.refine(self.candidates, self.snapped, self.boundaries, max_extra=8)
        geom = box(141.0, 43.0, 141.2, 43.2)
        points = result["municipalities"][0]["candidates"]
        coords = [(p["lat"], p["lon"]) for p in points]
        self.assertEqual(len(coords), len(set(coords)))
        for lat, lon in coords:
            self.assertTrue(geom.covers(__import__("shapely").geometry.Point(lon, lat)))

    def test_rejects_missing_boundary(self):
        with self.assertRaises(ValueError):
            module.refine(self.candidates, self.snapped, {"features": []}, max_extra=8)


if __name__ == "__main__":
    unittest.main()
