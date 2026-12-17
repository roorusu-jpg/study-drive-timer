#!/usr/bin/env python3
"""Estimate how ferry candidate links could bridge disconnected road components.

Research only: no ferry geometry is routed, no candidate is accepted as active,
and no app route manifest is produced.
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path


class DisjointSet:
    def __init__(self, size: int):
        self.parent = list(range(size))
        self.count = size

    def find(self, value: int) -> int:
        while self.parent[value] != value:
            self.parent[value] = self.parent[self.parent[value]]
            value = self.parent[value]
        return value

    def union(self, left: int, right: int) -> bool:
        left_root = self.find(left)
        right_root = self.find(right)
        if left_root == right_root:
            return False
        self.parent[right_root] = left_root
        self.count -= 1
        return True


def road_component_index(visit_order: dict):
    components = []
    municipality_to_component = {}
    for prefecture in visit_order.get("prefectureBlocks", []):
        for segment in prefecture.get("segments", []):
            ids = [str(value) for value in segment.get("municipalityIds", [])]
            component_id = len(components)
            components.append({
                "componentId": component_id,
                "prefectureCode": str(prefecture.get("prefectureCode") or ""),
                "municipalityCount": len(ids),
                "municipalityIds": ids,
            })
            for municipality_id in ids:
                if municipality_id in municipality_to_component:
                    raise ValueError(f"duplicate municipality in road components: {municipality_id}")
                municipality_to_component[municipality_id] = component_id
    if not components:
        raise ValueError("visit-order artifact contains no road components")
    return components, municipality_to_component


def port_options(port: dict, include_nearby: bool):
    exact = sorted({
        str(item["municipalityId"])
        for item in port.get("municipalityMatches", [])
        if item.get("municipalityId") is not None
    })
    if not include_nearby:
        return exact
    nearby = sorted({
        str(item["municipalityId"])
        for item in port.get("nearbyMunicipalityCandidates", [])
        if item.get("municipalityId") is not None
    })
    return sorted(set(exact) | set(nearby))


def route_edges(route: dict, municipality_to_component: dict, include_nearby: bool):
    ports = route.get("ports", [])
    if len(ports) < 2:
        return [], []
    options = [port_options(port, include_nearby) for port in ports]
    if not all(options):
        return [], []
    edges = []
    for port_index, (left_ids, right_ids) in enumerate(zip(options, options[1:])):
        for left_id in left_ids:
            for right_id in right_ids:
                left_component = municipality_to_component.get(left_id)
                right_component = municipality_to_component.get(right_id)
                if left_component is None or right_component is None or left_component == right_component:
                    continue
                edges.append({
                    "fromMunicipalityId": left_id,
                    "toMunicipalityId": right_id,
                    "fromRoadComponentId": left_component,
                    "toRoadComponentId": right_component,
                    "betweenPortIndex": port_index,
                })
    return options, edges


def source_summary(source_report: dict | None):
    if not source_report:
        return {}
    return {
        "uniqueSourceUrlCount": source_report.get("summary", {}).get("uniqueSourceUrlCount"),
        "uniqueUrlStatusCounts": source_report.get("summary", {}).get("uniqueUrlStatusCounts"),
        "routesWithReachableSource": source_report.get("summary", {}).get("routes_with_reachable_source"),
        "routesWithPortNameTextMatch": source_report.get("summary", {}).get("routes_with_port_name_text_match"),
    }


def build_report(port_report: dict, visit_order: dict, source_report: dict | None = None):
    components, municipality_to_component = road_component_index(visit_order)
    component_count = len(components)
    exact_dsu = DisjointSet(component_count)
    candidate_dsu = DisjointSet(component_count)
    exact_cross_route_ids = set()
    candidate_cross_route_ids = set()
    route_details = []
    exact_link_count = 0
    candidate_link_count = 0

    for route in port_report.get("routes", []):
        exact_options, exact_edges = route_edges(route, municipality_to_component, False)
        candidate_options, candidate_edges = route_edges(route, municipality_to_component, True)

        for edge in exact_edges:
            exact_link_count += 1
            exact_dsu.union(edge["fromRoadComponentId"], edge["toRoadComponentId"])
            exact_cross_route_ids.add(route.get("candidateId"))
        for edge in candidate_edges:
            candidate_link_count += 1
            candidate_dsu.union(edge["fromRoadComponentId"], edge["toRoadComponentId"])
            candidate_cross_route_ids.add(route.get("candidateId"))

        if candidate_edges:
            route_details.append({
                "candidateId": route.get("candidateId"),
                "routeLabel": route.get("name"),
                "operatorLabel": route.get("operator"),
                "portMatchStatus": route.get("portMatchStatus"),
                "ports": [
                    {
                        "name": port.get("name"),
                        "exactMunicipalityIds": port_options(port, False),
                        "exactOrNearbyMunicipalityIds": port_options(port, True),
                    }
                    for port in route.get("ports", [])
                ],
                "exactCrossComponentLinkCount": len(exact_edges),
                "candidateCrossComponentLinkCount": len(candidate_edges),
                "candidateCrossComponentLinks": candidate_edges,
                "reviewStatus": "candidate_only_not_verified",
            })

    return {
        "schemaVersion": 1,
        "reportType": "ferry-road-component-bridge-research",
        "status": "research_only_not_for_app_use",
        "roadSource": {
            "sourceVersion": visit_order.get("sourceVersion"),
            "status": visit_order.get("status"),
            "profile": visit_order.get("profile"),
            "start": visit_order.get("start"),
        },
        "summary": {
            "roadComponentCountBeforeFerries": component_count,
            "exactOnlyCrossComponentLinkCount": exact_link_count,
            "exactOnlyRoutesWithCrossComponentLinks": len(exact_cross_route_ids),
            "componentsAfterTheoreticalExactOnlyLinks": exact_dsu.count,
            "componentsMergedByExactOnlyLinks": component_count - exact_dsu.count,
            "candidateCrossComponentLinkCount": candidate_link_count,
            "candidateRoutesWithCrossComponentLinks": len(candidate_cross_route_ids),
            "componentsAfterTheoreticalExactAndNearbyLinks": candidate_dsu.count,
            "componentsMergedByAllCandidateLinks": component_count - candidate_dsu.count,
            "warning": "These are graph-theory possibilities only. Port matches can be ambiguous, nearby matches are not assignments, and ferry candidates/OSM line geometry are not verified service or navigated vessel tracks. Do not use these counts as a drivable route.",
        },
        "sourceCheckSummary": source_summary(source_report),
        "roadComponents": [
            {k: v for k, v in component.items() if k != "municipalityIds"}
            for component in components
        ],
        "routesWithPotentialComponentBridges": route_details,
        "licenseNotice": "Derived from ODbL-based ferry candidate port data and MLIT N03-derived road component analysis. Keep as research-only outside the app route bundle pending license review.",
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--ports", required=True)
    parser.add_argument("--visit-order", required=True)
    parser.add_argument("--source-checks")
    parser.add_argument("--output", required=True)
    args = parser.parse_args()
    with open(args.ports, encoding="utf-8") as handle:
        port_report = json.load(handle)
    with open(args.visit_order, encoding="utf-8") as handle:
        visit_order = json.load(handle)
    source_report = None
    if args.source_checks:
        with open(args.source_checks, encoding="utf-8") as handle:
            source_report = json.load(handle)
    report = build_report(port_report, visit_order, source_report)
    output = Path(args.output)
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(report, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(json.dumps(report["summary"], ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
