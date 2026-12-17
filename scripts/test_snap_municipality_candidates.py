import importlib.util
import unittest
from pathlib import Path
from shapely.geometry import mapping, box

SPEC = importlib.util.spec_from_file_location(
    "snap_candidates", Path(__file__).with_name("snap-municipality-candidates.py")
)
module = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(module)


class SnapCandidateTests(unittest.TestCase):
    def setUp(self):
        self.candidates = {
            "sourceVersion": "fixture-v1",
            "startLocation": {"id": "TOKYO_STATION", "lat": 35.6812, "lon": 139.7671},
            "municipalities": [
                {"id": "01100", "name": "札幌市", "prefecture": "北海道", "prefectureCode": "01",
                 "candidates": [{"rank": 1, "lat": 43.05, "lon": 141.35}, {"rank": 2, "lat": 43.06, "lon": 141.36}]},
                {"id": "01202", "name": "函館市", "prefecture": "北海道", "prefectureCode": "01",
                 "candidates": [{"rank": 1, "lat": 41.8, "lon": 140.7}]},
            ],
        }
        self.boundaries = {"features": [
            {"type": "Feature", "properties": {"id": "01100"}, "geometry": mapping(box(141.3, 43.0, 141.4, 43.1))},
            {"type": "Feature", "properties": {"id": "01202"}, "geometry": mapping(box(140.6, 41.7, 140.8, 41.9))},
        ]}
        self.flat = module.build_request(self.candidates)

    def test_selects_first_candidate_snapped_inside_boundary(self):
        response = {"locations": [
            {"location": [141.35, 43.05], "snapped_distance": 12.5},
            {"location": [141.36, 43.06], "snapped_distance": 4.0},
            {"location": [140.7, 41.8], "snapped_distance": 8.0},
        ]}
        result = module.select_snapped_points(self.candidates, self.boundaries, self.flat, response)
        self.assertEqual(result["roadSnappedMunicipalityCount"], 2)
        self.assertEqual(result["municipalities"][0]["sourceCandidateRank"], 1)
        self.assertEqual(result["routingStatus"], "all_municipalities_road_snapped")

    def test_rejects_snap_outside_its_municipality(self):
        response = {"locations": [
            {"location": [141.5, 43.05], "snapped_distance": 20.0}, None,
            {"location": [140.7, 41.8], "snapped_distance": 8.0},
        ]}
        result = module.select_snapped_points(self.candidates, self.boundaries, self.flat, response)
        self.assertEqual(result["roadSnappedMunicipalityCount"], 1)
        self.assertEqual(result["unresolvedMunicipalityCount"], 1)
        self.assertEqual(result["routingStatus"], "partial_road_snapping")

    def test_rejects_wrong_response_length(self):
        with self.assertRaises(ValueError):
            module.select_snapped_points(self.candidates, self.boundaries, self.flat, {"locations": []})

    def test_request_respects_5000_candidate_limit(self):
        data = {"municipalities": [{"id": "x", "candidates": [
            {"rank": i + 1, "lat": 35.0, "lon": 139.0} for i in range(5001)
        ]}]}
        with self.assertRaises(ValueError):
            module.build_request(data)


if __name__ == "__main__":
    unittest.main()
