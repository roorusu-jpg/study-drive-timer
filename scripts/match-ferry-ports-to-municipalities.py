#!/usr/bin/env python3
"""Match OSM-derived ferry candidate port coordinates to MLIT N03 polygons.

Output is an external research report only. It is not an app route manifest.
Port points often sit just offshore, so exact containment and nearby boundary
candidates are reported separately. Nearby candidates are never auto-assigned.
"""
from __future__ import annotations

import argparse
import json
import math
from pathlib import Path

from shapely.geometry import Point, shape
from shapely.ops import nearest_points, transform
from shapely.strtree import STRtree

NEARBY_LIMIT_METERS = 5000.0
SEARCH_BUFFER_DEGREES = 0.12
METERS_PER_DEGREE_LAT = 110574.0
METERS_PER_DEGREE_LON_EQUATOR = 111320.0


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


def local_distance_to_polygon_meters(lon: float, lat: float, polygon):
    """Approximate local metric distance, suitable only for candidate screening."""
    cos_lat = max(0.01, math.cos(math.radians(lat)))

    def project(x, y, z=None):
        px = (x - lon) * METERS_PER_DEGREE_LON_EQUATOR * cos_lat
        py = (y - lat) * METERS_PER_DEGREE_LAT
        return (px, py) if z is None else (px, py, z)

    projected = transform(project, polygon)
    origin = Point(0.0, 0.0)
    nearest = nearest_points(origin, projected)[1]
    return float(origin.distance(nearest))


def match_point(tree, geometries, metadata, lon: float, lat: float):
    point = Point(lon, lat)
    exact_matches = []
    for raw_index in tree.query(point):
        index = int(raw_index)
        if geometries[index].covers(point):
            exact_matches.append(metadata[index])

    if exact_matches:
        return exact_matches, []

    nearby = []
    search_area = point.buffer(SEARCH_BUFFER_DEGREES)
    for raw_index in tree.query(search_area):
        index = int(raw_index)
        distance = local_distance_to_polygon_meters(lon, lat, geometries[index])
        if distance <= NEARBY_LIMIT_METERS:
            nearby.append({
                **metadata[index],
                "approximateDistanceMeters": round(distance),
                "matchMethod": "nearby_boundary_candidate_only",
            })

    nearby.sort(key=lambda item: (item["approximateDistanceMeters"], item["municipalityId"]))
    return [], nearby[:3]


def build_report(candidate_data: dict, boundary_path: str):
    tree, geometries, metadata = build_matcher(boundary_path)
    unique_ports = {}
    route_port_refs = []

    for route in candidate_data.get("candidates", []):
        refs = []
        for port in route.get("ports", []):
            lat = float(port["lat"])
            lon = float(port["lon"])
            key = (str(port.get("name") or ""), round(lat, 6), round(lon, 6))
            if key not in unique_ports:
                exact, nearby = match_point(tree, geometries, metadata, lon, lat)
                unique_ports[key] = {
                    "portKey": f"p{len(unique_ports) + 1:04d}",
                    "name": key[0],
                    "lat": lat,
                    "lon": lon,
                    "municipalityMatches": exact,
                    "nearbyMunicipalityCandidates": nearby,
                    "matchStatus": "exact_polygon_match" if exact else (
                        "nearby_candidates_only" if nearby else "no_candidate_within_5km"
                    ),
                    "requiresOfficialPortReview": True,
                }
            refs.append(unique_ports[key]["portKey"])
        route_port_refs.append((route, refs))

    ports_by_key = {item["portKey"]: item for item in unique_ports.values()}
    exact_ports = [p for p in unique_ports.values() if p["municipalityMatches"]]
    nearby_ports = [p for p in unique_ports.values() if p["nearbyMunicipalityCandidates"]]
    unresolved_ports = [p for p in unique_ports.values() if not p["municipalityMatches"] and not p["nearbyMunicipalityCandidates"]]
    exact_municipality_ids = sorted({
        m["municipalityId"]
        for port in exact_ports
        for m in port["municipalityMatches"]
    })
    candidate_municipality_ids = sorted({
        m["municipalityId"]
        for port in unique_ports.values()
        for m in (port["municipalityMatches"] + port["nearbyMunicipalityCandidates"])
    })

    route_records = []
    route_status_counts = {
        "all_ports_exactly_matched": 0,
        "all_ports_have_exact_or_nearby_candidate": 0,
        "some_ports_without_candidate": 0,
        "no_ports_have_candidate": 0,
    }
    for route, port_keys in route_port_refs:
        route_ports = [ports_by_key[key] for key in port_keys]
        candidate_count = sum(bool(p["municipalityMatches"] or p["nearbyMunicipalityCandidates"]) for p in route_ports)
        exact_count = sum(bool(p["municipalityMatches"]) for p in route_ports)
        if route_ports and exact_count == len(route_ports):
            status = "all_ports_exactly_matched"
            route_status_counts["all_ports_exactly_matched"] += 1
        elif route_ports and candidate_count == len(route_ports):
            status = "all_ports_have_exact_or_nearby_candidate"
            route_status_counts["all_ports_have_exact_or_nearby_candidate"] += 1
        elif candidate_count:
            status = "some_ports_without_candidate"
            route_status_counts["some_ports_without_candidate"] += 1
        else:
            status = "no_ports_have_candidate"
            route_status_counts["no_ports_have_candidate"] += 1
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
        "schemaVersion": 2,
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
            "exactMethod": "Shapely covers against MLIT N03 municipality polygons",
            "nearbyMethod": "local equirectangular nearest-boundary estimate",
            "nearbyLimitMeters": NEARBY_LIMIT_METERS,
            "nearbyCandidatesAreAssignments": False,
            "nearbyFallback": "candidate suggestions only; never auto-assign",
            "boundaryAmbiguity": "all exact covering municipalities are retained",
            "note": "A polygon match is a spatial candidate only; it does not verify official port jurisdiction, current service, route direction, or ship track. Nearby distances are approximate and for screening only.",
        },
        "summary": {
            "candidateRouteCount": len(route_records),
            "uniquePortCount": len(unique_ports),
            "exactPolygonPortCount": len(exact_ports),
            "nearbyCandidatePortCount": len(nearby_ports),
            "unresolvedPortCount": len(unresolved_ports),
            "exactMatchedMunicipalityCount": len(exact_municipality_ids),
            "allCandidateMunicipalityCount": len(candidate_municipality_ids),
            "routePortMatchStatus": route_status_counts,
        },
        "exactMatchedMunicipalityIds": exact_municipality_ids,
        "allCandidateMunicipalityIds": candidate_municipality_ids,
        "routes": route_records,
        "unresolvedPorts": unresolved_ports,
        "licenseNotice": "This research report includes OSM-derived port coordinates and must be treated as ODbL-derived. Keep outside the app bundle until attribution and share-alike obligations are reviewed. MLIT boundary data is separately attributed under CC BY 4.0.",
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--candidates", required=True)
    parser.add_argument("--boundaries", required=True)
    parser.add_argument("--output", required=True)
    args = parser.parse_args()

    report = build_report(load_json(args.candidates), args.boundaries)
    output = Path(args.output)
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(report, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(json.dumps(report["summary"], ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
