import importlib.util
import unittest
from pathlib import Path

SPEC = importlib.util.spec_from_file_location(
    "check_ferry_operator_sources",
    Path(__file__).with_name("check-ferry-operator-sources.py"),
)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


class OfficialSourceTriageTests(unittest.TestCase):
    def test_rejects_non_https(self):
        result = MODULE.fetch_page("http://example.com")
        self.assertEqual(result["error"], "non_https_source")
        self.assertIsNone(result["status"])

    def test_report_keeps_candidate_only_status(self):
        source = {
            "sourceData": {"ferryCandidates": {"snapshot": "test"}},
            "routes": [{
                "candidateId": "route-a",
                "name": "港A〜港B",
                "operator": "事業者",
                "ports": [{"name": "港A"}, {"name": "港B"}],
                "operatorSourceUrls": [],
            }],
        }
        report = MODULE.build_report(source)
        self.assertEqual(report["summary"]["candidateRouteCount"], 1)
        self.assertEqual(report["summary"]["uniqueOfficialSourceUrlCount"], 0)
        self.assertEqual(report["routes"][0]["assessment"], "candidate_only_not_verified")
        self.assertEqual(report["summary"]["statusCountsByRouteSource"]["no_https_source"], 1)


if __name__ == "__main__":
    unittest.main()
