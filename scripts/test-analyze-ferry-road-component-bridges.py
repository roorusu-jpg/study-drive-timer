import importlib.util
import unittest
from pathlib import Path

SPEC = importlib.util.spec_from_file_location(
    "analyze_ferry_road_component_bridges",
    Path(__file__).with_name("analyze-ferry-road-component-bridges.py"),
)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


class FerryRoadBridgeAnalysisTests(unittest.TestCase):
    def test_exact_and_nearby_links_are_separated(self):
        visit_order = {
            "sourceVersion": "test",
            "prefectureBlocks": [
                {"prefectureCode": "01", "segments": [{"municipalityIds": ["A", "B"]}]},
                {"prefectureCode": "02", "segments": [{"municipalityIds": ["C"]}]},
                {"prefectureCode": "03", "segments": [{"municipalityIds": ["D"]}]},
            ],
        }
        port_report = {"routes": [{
            "candidateId": "route-1",
            "name": "A港〜C港",
            "operator": "operator",
            "portMatchStatus": "all_ports_have_exact_or_nearby_candidate",
            "ports": [
                {"name": "A港", "municipalityMatches": [{"municipalityId": "A"}],
                 "nearbyMunicipalityCandidates": []},
                {"name": "C港", "municipalityMatches": [],
                 "nearbyMunicipalityCandidates": [{"municipalityId": "C"}]},
            ],
        }]}
        report = MODULE.build_report(port_report, visit_order)
        summary = report["summary"]
        self.assertEqual(summary["roadComponentCountBeforeFerries"], 3)
        self.assertEqual(summary["exactOnlyRoutesWithCrossComponentLinks"], 0)
        self.assertEqual(summary["componentsAfterTheoreticalExactOnlyLinks"], 3)
        self.assertEqual(summary["candidateRoutesWithCrossComponentLinks"], 1)
        self.assertEqual(summary["componentsAfterTheoreticalExactAndNearbyLinks"], 2)

    def test_exact_route_merges_only_one_pair(self):
        visit_order = {"prefectureBlocks": [
            {"segments": [{"municipalityIds": ["A"]}]},
            {"segments": [{"municipalityIds": ["B"]}]},
            {"segments": [{"municipalityIds": ["C"]}]},
        ]}
        port_report = {"routes": [{
            "candidateId": "route-exact",
            "ports": [
                {"municipalityMatches": [{"municipalityId": "A"}], "nearbyMunicipalityCandidates": []},
                {"municipalityMatches": [{"municipalityId": "B"}], "nearbyMunicipalityCandidates": []},
            ],
        }]}
        report = MODULE.build_report(port_report, visit_order)
        self.assertEqual(report["summary"]["componentsAfterTheoreticalExactOnlyLinks"], 2)
        self.assertEqual(report["summary"]["componentsAfterTheoreticalExactAndNearbyLinks"], 2)


if __name__ == "__main__":
    unittest.main()
