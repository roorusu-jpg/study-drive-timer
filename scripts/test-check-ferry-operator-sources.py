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

    def test_strips_query_and_fragment_from_report_url(self):
        self.assertEqual(
            MODULE.safe_display_url("https://example.com/航路?a=secret#frag"),
            "https://example.com/航路",
        )

    def test_encodes_unicode_url_for_request(self):
        result = MODULE.request_url("https://example.com/航路表.pdf?x=日本")
        self.assertIn("%E8%88%AA%E8%B7%AF", result)
        self.assertIn("%E6%97%A5%E6%9C%AC", result)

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
        self.assertEqual(report["summary"]["uniqueSourceUrlCount"], 0)
        self.assertEqual(report["routes"][0]["assessment"], "candidate_only_not_verified")
        self.assertEqual(report["summary"]["routeSourceStatusCounts"]["no_https_source"], 1)


if __name__ == "__main__":
    unittest.main()
