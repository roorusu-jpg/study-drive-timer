import importlib.util
import unittest
from pathlib import Path

SPEC = importlib.util.spec_from_file_location(
    "merge_results", Path(__file__).with_name("merge-road-snapped-results.py")
)
module = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(module)


class MergeRoadSnappedTests(unittest.TestCase):
    def setUp(self):
        self.base = {
            "sourceVersion": "v1", "municipalityCount": 3,
            "municipalities": [{"id": "A"},],
            "unresolved": [{"id": "B"}, {"id": "C"}],
        }
        self.retry = {
            "sourceVersion": "v1", "municipalityCount": 2,
            "municipalities": [{"id": "B"}],
            "unresolved": [{"id": "C"}],
        }

    def test_merges_success_and_preserves_remaining_unresolved(self):
        result = module.merge(self.base, self.retry)
        self.assertEqual({m["id"] for m in result["municipalities"]}, {"A", "B"})
        self.assertEqual([m["id"] for m in result["unresolved"]], ["C"])
        self.assertEqual(result["roadSnappedMunicipalityCount"], 2)
        self.assertEqual(result["unresolvedMunicipalityCount"], 1)

    def test_rejects_retry_ids_not_in_base_unresolved(self):
        retry = dict(self.retry)
        retry["municipalities"] = [{"id": "Z"}]
        with self.assertRaises(ValueError):
            module.merge(self.base, retry)

    def test_rejects_incomplete_retry_coverage(self):
        retry = dict(self.retry)
        retry["unresolved"] = []
        with self.assertRaises(ValueError):
            module.merge(self.base, retry)


if __name__ == "__main__":
    unittest.main()
