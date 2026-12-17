#!/usr/bin/env python3
"""Match OSM-derived ferry candidate port coordinates to MLIT N03 municipality polygons.

Output is an external research report only. It is not an app route manifest.
Because the port coordinates originate in OSM-derived data, treat the report as
ODbL-derived and keep it out of the app bundle pending license review.
"""
from __future__ import annotations

import argparse
import json
from collections import defaultdict
from pathlib import Path

from shapely.geometry import Point, shape
from shapely.strtree import STRtree


def load_json(path: str):
    with open(path, encoding="utf-8") as handle:
        return json.load(handle)


def build_matcher(boundary_path: str):
    boundaries = load_json(boundary_path)
    features = boundaries.get("features")
    if not isinstance(features, list):
        raise ValueError("municipality boundary GeoJSON has no features array")

    geometries = []
    metadata = []
    for feature in features:
        props = feature.get("properties") or {}
        geom_data = feature.get("geometry")
        if not geom_data or not props.get("id"):
            continue
        geom = shape(geom_data)
        if geom.is_empty:
            continue
        geometries.append(geom)
        metadata.append({
            "municipalityId": str(props["id"]),
            "municipalityName": str(props.get("name") or ""),
            "prefecture": str(props.get("prefecture") or ""),
        })
    if not geometries:
        raise ValueError("no usable municipality boundary geometries")
    return STRtree(geometries), geometries, metadata


def match_point(tree, geometries, metadata, lon: float, lat: float):
    point = Point(lon, lat)
    matches = []
    for raw_index in tree.query(point):
        index = int(raw_index)
        if geometries[index].covers(point):
            matches.append(metadata[index])
    # Multiple matches can occur on shared boundary lines; preserve them rather
    # than arbitrarily assigning the port to one municipality.
    return matches


def build_report(candidate_data: dict, boundary_path: str):
    tree, geometries, metadata = build_matcher(boundary_path)
    unique_ports = {}
    route_port_refs = []

    for route in candidate_data.get("candidates", []):
        refs = []
        for port_index, port in enumerate(route.get("ports", [])):
            lat = float(port["lat"])
            lon = float(port["lon"])
            key = (str(port.get("name") or ""), round(lat, 6), round(lon, 6))
            if key not in unique_ports:
                matches = match_point(tree, geometries, metadata, lon, lat)
                unique_ports[key] = {
                    "portKey": f"p{len(unique_ports) + 1:04d}",
                    "name": key[0],
                    "lat": lat,
                    "lon": lon,
                    "municipalityMatches": matches,
                    "matchMethod": "MLIT N03 polygon covers port coordinate" if matches else "unmatched_exact_point",
                    "requiresOfficialPortReview": True,
                }
            refs.append(unique_ports[key]["portKey"])
        route_port_refs.append((route, refs))

    ports_by_key = {item["portKey"]: item for item in unique_ports.values()}
    matched_ports = [p for p in unique_ports.values() if p["municipalityMatches"]]
    unmatched_ports = [p for p in unique_ports.values() if not p["municipalityMatches"]]
    municipality_ids = sorted({
        m["municipalityId"]
        for port in matched_ports
        for m in port["municipalityMatches"]
    })

    route_records = []
    route_status_counts = {"all_ports_matched": 0, "some_ports_unmatched": 0, "no_ports_matched": 0}
    for route, port_keys in route_port_refs:
        route_ports = [ports_by_key[key] for key in port_keys]
        matched_count = sum(bool(p["municipalityMatches"]) for p in route_ports)
        if route_ports and matched_count == len(route_ports):
            status = "all_ports_have_polygon_match"
            route_status_counts["all_ports_matched"] += 1
        elif matched_count:
            status = "some_ports_unmatched"
            route_status_counts["some_ports_unmatched"] += 1
        else:
            status = "no_ports_matched"
            route_status_counts["no_ports_matched"] += 1
        route_records.append({
            "candidateId": route.get("candidateId"),
            "name": route.get("name"),
            "operator": route.get("operator"),
            "service": route.get("service"),
            "seasonal": bool(route.get("seasonal")),
            "reviewStatus": "candidate_only_not_verified",
            "operatorSourceUrls": route.get("operatorSourceUrls", []),
            "portKeysInPublishedOrder": port_keys,
            "ports": route_ports,
            "portMatchStatus": status,
            "geometryNotIncluded": True,
        })

    return {
        "schemaVersion": 1,
        "reportType": "ferry-port-to-municipality-research",
        "status": "research_only_not_for_app_use",
        "sourceData": {
            "ferryCandidates": candidate_data.get("source", {}),
            "municipalityBoundaries": {
                "sourceVersion": "MLIT-N03-2026-01-01",
                "license": "CC BY 4.0",
                "attribution": "出典：国土交通省 国土数値情報（行政区域データ、2026年1月1日時点）",
            },
        },
        "matchingPolicy": {
            "method": "exact point-in-polygon using Shapely covers",
            "nearbyFallback": False,
            "boundaryAmbiguity": "all covering municipalities are retained",
            "note": "A polygon match is a spatial candidate only; it does not verify the official port jurisdiction, current service, route direction, or ship track.",
        },
        "summary": {
            "candidateRouteCount": len(route_records),
            "uniquePortCount": len(unique_ports),
            "matchedPortCount": len(matched_ports),
            "unmatchedPortCount": len(unmatched_ports),
            "matchedMunicipalityCount": len(municipality_ids),
            "routePortMatchStatus": route_status_counts,
        },
        "matchedMunicipalityIds": municipality_ids,
        "routes": route_records,
        "unmatchedPorts": unmatched_ports,
        "licenseNotice": "This research report includes OSM-derived port coordinates and must be treated as ODbL-derived. Keep outside the app bundle until attribution and share-alike obligations are reviewed. MLIT boundary data is separately attributed under CC BY 4.0.",
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--candidates", required=True)
    parser.add_argument("--boundaries", required=True)
    parser.add_argument("--output", required=True)
    args = parser.parse_args()

    candidate_data = load_json(args.candidates)
    report = build_report(candidate_data, args.boundaries)
    output = Path(args.output)
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(report, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(json.dumps(report["summary"], ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
