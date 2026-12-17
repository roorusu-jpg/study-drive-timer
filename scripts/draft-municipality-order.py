#!/usr/bin/env python3
"""Create a draft municipality ordering from ORS distance matrices.

This does not create route geometry. Disconnected road components remain separate
segments and must be joined only after ferry/transfer verification.
"""
import json, math, sys
from pathlib import Path


def path_cost(path, matrix):
    total = 0.0
    for a, b in zip(path, path[1:]):
        d = matrix[a][b]
        if d is None:
            return math.inf
        total += d
    return total


def nearest_neighbor_two_opt(matrix, start):
    n = len(matrix)
    route = [start]
    remaining = set(range(n))
    remaining.remove(start)
    while remaining:
        last = route[-1]
        reachable = [j for j in remaining if matrix[last][j] is not None]
        if not reachable:
            break
        nxt = min(reachable, key=lambda j: matrix[last][j])
        route.append(nxt)
        remaining.remove(nxt)
    # Directed-path 2-opt: evaluate the full reversed path because one-way
    # roads can make matrix[a][b] differ from matrix[b][a].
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
    n = len(matrix)
    seen, components = set(), []
    for start in range(n):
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
        components.append(component)
    return components


def haversine(a, b):
    r = 6371000.0
    p1, p2 = math.radians(a["lat"]), math.radians(b["lat"])
    dp = p2 - p1
    dl = math.radians(b["lon"] - a["lon"])
    h = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(h))


def main(source_path, matrix_dir, out_path):
    source = json.loads(Path(source_path).read_text(encoding="utf-8"))
    municipalities = source["municipalities"]
    by_id = {m["id"]: m for m in municipalities}
    by_pref = {}
    for m in municipalities:
        by_pref.setdefault(m["prefectureCode"], []).append(m)

    hub_data = json.loads((matrix_dir / "prefecture-hub-matrix.json").read_text())
    hub_matrix = hub_data["distancesMeters"]
    hub_codes = hub_data["prefectureCodes"]
    hub_ids = hub_data["municipalityIds"]
    tokyo_pref_index = hub_codes.index("13")
    pref_route, unvisited, pref_route_m = nearest_neighbor_two_opt(hub_matrix, tokyo_pref_index)
    if unvisited:
        raise ValueError(f"Unvisited prefecture hubs: {unvisited}")

    pref_blocks = []
    total_ordered = 0
    disconnected_segments = 0
    for pref_index in pref_route:
        pref_code = hub_codes[pref_index]
        matrix_payload = json.loads((matrix_dir / f"prefecture-{pref_code}.json").read_text())
        ids = matrix_payload["municipalityIds"]
        matrix = matrix_payload["distancesMeters"]
        id_to_index = {mid: i for i, mid in enumerate(ids)}
        comps = connected_components(matrix)
        hub_id = hub_ids[pref_index]
        hub_point = by_id[hub_id]
        start_id = "13102" if pref_code == "13" and "13102" in id_to_index else hub_id
        comp_records = []
        for comp in comps:
            members = [by_id[ids[i]] for i in comp]
            if start_id in [m["id"] for m in members]:
                comp_start_id = start_id
                priority = -1.0
            else:
                comp_start_id = min(members, key=lambda m: haversine(hub_point, m))["id"]
                priority = min(haversine(hub_point, m) for m in members)
            local_start = id_to_index[comp_start_id]
            submatrix = [[matrix[i][j] for j in comp] for i in comp]
            local_pos = comp.index(local_start)
            route_local, leftover, route_m = nearest_neighbor_two_opt(submatrix, local_pos)
            if leftover:
                raise ValueError(f"Component unexpectedly disconnected inside {pref_code}")
            ordered_ids = [ids[comp[k]] for k in route_local]
            comp_records.append({
                "componentSize": len(comp),
                "startMunicipalityId": comp_start_id,
                "municipalityIds": ordered_ids,
                "roadDistanceMetersWithinSegment": None if not math.isfinite(route_m) else round(route_m, 1),
                "requiresFerryOrTransferReviewBeforeNextSegment": False,
                "_priority": priority
            })
        comp_records.sort(key=lambda c: c["_priority"])
        for idx, block in enumerate(comp_records):
            block["requiresFerryOrTransferReviewBeforeNextSegment"] = idx < len(comp_records) - 1
            block.pop("_priority")
            disconnected_segments += 1
            total_ordered += block["componentSize"]
        pref_blocks.append({
            "prefectureCode": pref_code,
            "prefectureHubMunicipalityId": hub_id,
            "segments": comp_records,
            "segmentCount": len(comp_records),
            "hasDisconnectedRoadComponents": len(comp_records) > 1
        })

    unresolved = source.get("unresolved", [])
    output = {
        "schemaVersion": 1,
        "sourceVersion": source["sourceVersion"],
        "status": "draft_order_only_not_drivable_route",
        "provider": "openrouteservice",
        "profile": "driving-car",
        "start": {"name": "東京駅", "lat": 35.6812, "lon": 139.7671,
                  "firstMunicipalityId": "13102", "firstMunicipalityName": by_id["13102"]["name"],
                  "note": "東京駅から最初の道路スナップ地点への実際の道路経路は未取得"},
        "municipalityCountOrdered": total_ordered,
        "prefectureCount": len(pref_blocks),
        "prefectureOrder": [b["prefectureCode"] for b in pref_blocks],
        "prefectureHubMatrixPathDistanceMeters": round(pref_route_m, 1),
        "prefectureBlocks": pref_blocks,
        "unresolvedMunicipalities": unresolved,
        "limitations": [
            "This is an approximate visit-order draft, not a complete navigable route.",
            "Within each connected road component, order uses ORS driving-car distances and a nearest-neighbor plus 2-opt heuristic.",
            "Different road components have no ORS road connection; their order is only a geographic proximity heuristic and requires verified ferry or transfer planning.",
            "Prefecture order uses representative hub-to-hub road distances, not optimized prefecture-border transfer points.",
            "No turn-by-turn route geometries have been requested or generated.",
            "The three unresolved municipalities are excluded from the ordered 1,724 and must be handled separately."
        ]
    }
    if total_ordered != len(municipalities):
        raise ValueError(f"Ordered {total_ordered} of {len(municipalities)} municipalities")
    Path(out_path).write_text(json.dumps(output, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(json.dumps({
        "status": output["status"],
        "municipalityCountOrdered": total_ordered,
        "prefectureCount": len(pref_blocks),
        "prefectureOrder": output["prefectureOrder"],
        "disconnectedRoadSegments": disconnected_segments,
        "unresolvedMunicipalityCount": len(unresolved),
        "prefectureHubMatrixPathDistanceMeters": round(pref_route_m, 1)
    }, ensure_ascii=False))


if __name__ == "__main__":
    if len(sys.argv) != 4:
        raise SystemExit("Usage: draft-municipality-order.py snapped.json matrix-dir output.json")
    main(Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3]))
