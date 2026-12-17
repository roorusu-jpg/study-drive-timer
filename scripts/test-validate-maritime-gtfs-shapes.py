import importlib.util
import unittest
from pathlib import Path

SPEC = importlib.util.spec_from_file_location(
    "validate_maritime_gtfs_shapes",
    Path(__file__).with_name("validate-maritime-gtfs-shapes.py"),
)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


class MaritimeShapesValidationTests(unittest.TestCase):
    def test_accepts_ordered_japan_route_and_matching_trip(self):
        shapes = [
            {"shape_id": "route-a", "shape_pt_lat": "35.0", "shape_pt_lon": "139.0", "shape_pt_sequence": "1"},
            {"shape_id": "route-a", "shape_pt_lat": "35.1", "shape_pt_lon": "139.1", "shape_pt_sequence": "2"},
            {"shape_id": "route-a", "shape_pt_lat": "35.2", "shape_pt_lon": "139.2", "shape_pt_sequence": "3"},
        ]
        trips = [{"trip_id": "trip-a", "shape_id": "route-a"}]
        result = MODULE.validate_rows(shapes, trips)
        self.assertTrue(result["valid"], result["errors"])
        self.assertEqual(result["summary"]["shapeCount"], 1)
        self.assertEqual(result["summary"]["shapePointCount"], 3)
        self.assertFalse(result["summary"]["coordinatesIncludedInReport"])

    def test_rejects_duplicate_sequence(self):
        shapes = [
            {"shape_id": "route-a", "shape_pt_lat": "35.0", "shape_pt_lon": "139.0", "shape_pt_sequence": "1"},
            {"shape_id": "route-a", "shape_pt_lat": "35.1", "shape_pt_lon": "139.1", "shape_pt_sequence": "1"},
        ]
        result = MODULE.validate_rows(shapes, [{"shape_id": "route-a"}])
        self.assertFalse(result["valid"])
        self.assertTrue(any("duplicate sequence" in error for error in result["errors"]))

    def test_rejects_coordinates_outside_japan_bounds(self):
        shapes = [
            {"shape_id": "route-a", "shape_pt_lat": "10", "shape_pt_lon": "139", "shape_pt_sequence": "1"},
            {"shape_id": "route-a", "shape_pt_lat": "11", "shape_pt_lon": "140", "shape_pt_sequence": "2"},
        ]
        result = MODULE.validate_rows(shapes, [{"shape_id": "route-a"}])
        self.assertFalse(result["valid"])
        self.assertTrue(any("outside configured Japan bounds" in error for error in result["errors"]))

    def test_rejects_trip_reference_without_shape(self):
        shapes = [
            {"shape_id": "route-a", "shape_pt_lat": "35.0", "shape_pt_lon": "139.0", "shape_pt_sequence": "1"},
            {"shape_id": "route-a", "shape_pt_lat": "35.1", "shape_pt_lon": "139.1", "shape_pt_sequence": "2"},
        ]
        result = MODULE.validate_rows(shapes, [{"shape_id": "route-b"}])
        self.assertFalse(result["valid"])
        self.assertTrue(any("absent from shapes.txt" in error for error in result["errors"]))

    def test_rejects_single_point_shape(self):
        shapes = [
            {"shape_id": "route-a", "shape_pt_lat": "35.0", "shape_pt_lon": "139.0", "shape_pt_sequence": "1"},
        ]
        result = MODULE.validate_rows(shapes, [{"shape_id": "route-a"}])
        self.assertFalse(result["valid"])
        self.assertTrue(any("fewer than two points" in error for error in result["errors"]))


if __name__ == "__main__":
    unittest.main()
