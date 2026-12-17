#!/usr/bin/env python3
"""Build a draft national municipality order and fetch real ORS road geometries.

Only road-connected segments are routed. Single-point components need no
Directions request. Disconnected components are deliberately NOT joined:
they remain marked for separately verified ferry/transfer planning.
"""
import json, math, os, sys, time, urllib.request, urllib.error
from pathlib import Path

MATRIX_MAX_CELLS = 3500
DIRECTIONS_MAX_WAYPOINTS = 50
MAX_ROUTE_METERS = 6_000_000
DIRECTIONS_URL = "https://api.openrouteservice.org/v2/directions/driving-car/json"
API_KEY_HEADER = "Authorization"


def path_cost(path, matrix):
    total = 0.0
    for a, b in zip(path, path[1:]):
        distance = matrix[a][b]
        if distance is None:
            return math.inf
        total += distance
    return total


def nearest_neighbor_two_opt(matrix, start):
    remaining = set(range(len(matrix)))
    remaining.remove(start)
    route = [start]
    while remaining:
        last = route[-1]
        reachable = [j for j in remaining if matrix[last][j] is not None]
        if not reachable:
            break
        nxt = min(reachable, key=lambda j: matrix[last][j])
        route.append(nxt)
        remaining.remove(nxt)
    for _ in range(6):
        improved = False
        best_cost = path_cost(route, matrix)
        for i in range(1, len(route) - 1):
            for j in range(i + 1, len(route)):
                candidate = route[:i] + list(reversed(route[i:j + 1])) + route[j + 1:]
                candidate_cost = path_cost(candidate, matrix)
                if candidate_cost + 0.01 < best_cost:
                    route, best_cost, improved = candidate, candidate_cost, True
        if not improved:
            break
    return route, sorted(remaining), path_cost(route, matrix)


def connected_components(matrix):
    seen, result = set(), []
    for start in range(len(matrix)):
        if start in seen:
            continue
        stack, component = [start], []
        seen.add(start)
        while stack:
            u = stack.pop()
            component.append(u)
            for v, distance in enumerate(matrix[u]):
                if distance is not None and v not in seen:
                    seen.add(v)
                    stack.append(v)
        result.append(component)
    return result


def haversine(a, b):
    radius = 6371000.0
    p1, p2 = math.radians(a["lat"]), math.radians(b["lat"])
    dp, dl = p2 - p1, math.radians(b["lon"] - a["lon"])
    h = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * radius * math.asin(math.sqrt(h))


def build_order(source, matrix_dir):
    municipalities = source["municipalities"]
    by_id = {m["id"]: m for m in municipalities}
    groups = {}
    for m in municipalities:
        groups.setdefault(m["prefectureCode"], []).append(m)
    hub_data = json.loads((matrix_dir / "prefecture-hub-matrix.json").read_text())
    hub_matrix = hub_data["distancesMeters"]
    hub_codes, hub_ids = hub_data["prefectureCodes"], hub_data["municipalityIds"]
    tokyo_index = hub_codes.index("13")
    prefecture_route, unvisited, hub_path_distance = nearest_neighbor_two_opt(hub_matrix, tokyo_index)
    if unvisited:
        raise ValueError(f"Unvisited prefecture hubs: {unvisited}")

    blocks, ordered_count = [], 0
    for pref_index in prefecture_route:
        pref_code = hub_codes[pref_index]
        payload = json.loads((matrix_dir / f"prefecture-{pref_code}.json").read_text())
        ids, matrix = payload["municipalityIds"], payload["distancesMeters"]
        id_to_index = {mid: i for i, mid in enumerate(ids)}
        components = connected_components(matrix)
        hub_id, hub_point = hub_ids[pref_index], by_id[hub_ids[pref_index]]
        component_records = []
        for component in components:
            members = [by_id[ids[i]] for i in component]
            member_ids = {m["id"] for m in members}
            if pref_code == "13" and "13101" in member_ids:
                start_id, priority = "13101", -1.0
            else:
                nearest = min(members, key=lambda m: haversine(hub_point, m))
                start_id, priority = nearest["id"], haversine(hub_point, nearest)
            submatrix = [[matrix[i][j] for j in component] for i in component]
            route, leftovers, distance = nearest_neighbor_two_opt(submatrix, component.index(id_to_index[start_id]))
            if leftovers or not math.isfinite(distance):
                raise ValueError(f"Could not order all nodes in prefecture {pref_code}, component {start_id}")
            ordered_ids = [ids[component[k]] for k in route]
            component_records.append({
                "componentSize": len(component),
                "startMunicipalityId": start_id,
                "municipalityIds": ordered_ids,
                "matrixRoadDistanceMeters": round(distance, 1),
                "_priority": priority
            })
        component_records.sort(key=lambda x: x["_priority"])
        for i, record in enumerate(component_records):
            record["requiresVerifiedFerryOrTransferBeforeNextSegment"] = i < len(component_records) - 1
            record.pop("_priority")
            ordered_count += record["componentSize"]
        blocks.append({
            "prefectureCode": pref_code,
            "prefectureHubMunicipalityId": hub_id,
            "segments": component_records,
            "segmentCount": len(component_records)
        })
    if ordered_count != len(municipalities):
        raise ValueError(f"Ordered {ordered_count} of {len(municipalities)} snapped municipalities")
    order = {
        "schemaVersion": 1,
        "sourceVersion": source["sourceVersion"],
        "status": "draft_order_with_road_geometry_pending_ferry_review",
        "provider": "openrouteservice",
        "profile": "driving-car",
        "start": {
            "name": "東京駅", "lat": 35.6812, "lon": 139.7671,
            "firstMunicipalityId": "13101", "firstMunicipalityName": by_id["13101"]["name"],
            "note": "東京駅から千代田区の道路スナップ地点まで実道路経路を取得する"
        },
        "municipalityCountOrdered": ordered_count,
        "prefectureOrder": [b["prefectureCode"] for b in blocks],
        "prefectureHubMatrixPathDistanceMeters": round(hub_path_distance, 1),
        "prefectureBlocks": blocks,
        "unresolvedMunicipalities": source.get("unresolved", []),
        "limitations": [
            "Approximate visit order generated from ORS driving-car distance matrices.",
            "67? road-connected components may be separated by null matrix distances; these are not connected by invented straight lines.",
            "All inter-component transfers require separately verified ferry or other legal transport evidence.",
            "This is not yet a complete nationwide navigable route."
        ]
    }
    return order, by_id


def route_chunks(points):
    if len(points) < 2:
        return []
    result = []
    start = 0
    while start < len(points) - 1:
        result.append(points[start:start + DIRECTIONS_MAX_WAYPOINTS])
        start += DIRECTIONS_MAX_WAYPOINTS - 1
    return result


def call_directions(points, key):
    body = json.dumps({
        "coordinates": [[p["lon"], p["lat"]] for p in points],
        "instructions": False,
        "geometry": True,
        "elevation": False,
        "units": "m"
    }).encode()
    req = urllib.request.Request(DIRECTIONS_URL, data=body, headers={
        API_KEY_HEADER: key,
        "Content-Type": "application/json",
        "Accept": "application/json"
    }, method="POST")
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=180) as response:
                data = json.loads(response.read().decode())
            routes = data.get("routes")
            if not routes or not isinstance(routes[0].get("geometry"), str):
                raise RuntimeError("ORS Directions response did not contain route geometry")
            summary = routes[0].get("summary", {})
            distance = summary.get("distance")
            if not isinstance(distance, (int, float)) or distance <= 0:
                raise RuntimeError("ORS Directions response has invalid distance")
            return {
                "geometry": routes[0]["geometry"],
                "distanceMeters": round(distance, 1),
                "durationSeconds": round(summary.get("duration", 0), 1),
                "waypointCount": len(points)
            }
        except urllib.error.HTTPError as e:
            detail = e.read().decode(errors="replace")[:1500]
            if e.code in (429, 500, 502, 503, 504) and attempt < 3:
                time.sleep(8 * (attempt + 1))
                continue
            raise RuntimeError(f"ORS Directions HTTP {e.code}: {detail}") from e
        except (TimeoutError, urllib.error.URLError):
            if attempt == 3:
                raise
            time.sleep(8 * (attempt + 1))


def build_geometry(order, by_id, outdir, key):
    geometry_segments = []
    total_calls = 0
    road_segments = 0
    for block in order["prefectureBlocks"]:
        pref_code = block["prefectureCode"]
        for segment_index, segment in enumerate(block["segments"]):
            ids = segment["municipalityIds"]
            if len(ids) < 2:
                geometry_segments.append({
                    "prefectureCode": pref_code,
                    "segmentIndex": segment_index,
                    "municipalityIds": ids,
                    "status": "single_point_no_road_leg",
                    "chunks": []
                })
                continue
            points = [by_id[mid] for mid in ids]
            is_tokyo_start = pref_code == "13" and ids[0] == "13101"
            if is_tokyo_start:
                points = [{"id": "TOKYO_STATION", "name": "東京駅", "lat": 35.6812, "lon": 139.7671}] + points
            chunks = route_chunks(points)
            chunk_results = []
            for chunk_index, chunk in enumerate(chunks):
                if len(chunk) > DIRECTIONS_MAX_WAYPOINTS:
                    raise ValueError("Directions waypoint limit exceeded")
                result = call_directions(chunk, key)
                total_calls += 1
                chunk_results.append({
                    "chunkIndex": chunk_index,
                    "fromId": chunk[0]["id"],
                    "toId": chunk[-1]["id"],
                    "waypointIds": [p["id"] for p in chunk],
                    **result
                })
                print(f"Directions {total_calls}: prefecture {pref_code}, segment {segment_index+1}, chunk {chunk_index+1}/{len(chunks)} OK", flush=True)
                time.sleep(1.2)
            geometry_segments.append({
                "prefectureCode": pref_code,
                "segmentIndex": segment_index,
                "municipalityIds": ids,
                "includesTokyoStationOrigin": is_tokyo_start,
                "status": "road_geometry_retrieved",
                "chunks": chunk_results
            })
            road_segments += 1
    return {
        "schemaVersion": 1,
        "provider": "openrouteservice",
        "profile": "driving-car",
        "attribution": "© openrouteservice.org by HeiGIT | Map data © OpenStreetMap contributors",
        "municipalityCountOrdered": order["municipalityCountOrdered"],
        "roadConnectedSegmentCount": road_segments,
        "geometryChunkCount": total_calls,
        "segments": geometry_segments,
        "unresolvedMunicipalities": order["unresolvedMunicipalities"],
        "status": "road_geometry_retrieved_ferry_review_pending",
        "limitations": [
            "Road geometries cover only road-connected segments.",
            "Disconnected components are not linked; no unverified ferry routes are invented.",
            "The three unresolved municipalities remain outside the 1,724 road-snapped set.",
            "The resulting geometry still needs ferry verification, continuity checks, and application integration."
        ]
    }


def main(source_file, matrix_dir, outdir):
    key = os.environ.get("ORS_API_KEY")
    if not key:
        raise SystemExit("ORS_API_KEY secret is missing")
    source = json.loads(Path(source_file).read_text(encoding="utf-8"))
    order, by_id = build_order(source, Path(matrix_dir))
    outdir.mkdir(parents=True, exist_ok=True)
    (outdir / "national-visit-order.json").write_text(json.dumps(order, ensure_ascii=False, separators=(",", ":")))
    geometry = build_geometry(order, by_id, outdir, key)
    (outdir / "national-road-geometry.json").write_text(json.dumps(geometry, ensure_ascii=False, separators=(",", ":")))
    print(json.dumps({
        "orderStatus": order["status"],
        "orderedMunicipalities": order["municipalityCountOrdered"],
        "firstMunicipality": order["start"]["firstMunicipalityName"],
        "directionsRequests": geometry["geometryChunkCount"],
        "roadConnectedSegments": geometry["roadConnectedSegmentCount"],
        "unresolvedMunicipalities": len(geometry["unresolvedMunicipalities"]),
        "status": geometry["status"]
    }, ensure_ascii=False))


if __name__ == "__main__":
    if len(sys.argv) != 4:
        raise SystemExit("Usage: build-national-road-geometry.py snapped.json matrix-dir output-dir")
    main(sys.argv[1], Path(sys.argv[2]), Path(sys.argv[3]))
