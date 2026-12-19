#!/usr/bin/env python3
"""Build a draft national municipality order and fetch real ORS road geometries.

Only road-connected segments are routed. Single-point components need no
Directions request. Disconnected components are deliberately NOT joined:
they remain marked for separately verified ferry/transfer planning.
"""
import hashlib, json, math, os, sys, time, urllib.request, urllib.error
from pathlib import Path

MATRIX_MAX_CELLS = 3500
DIRECTIONS_MAX_WAYPOINTS = 50
MAX_ROUTE_METERS = 6_000_000
MAX_DIRECTIONS_REQUESTS = 250
DIRECTIONS_URL = "https://api.heigit.org/openrouteservice/v2/directions/driving-car/json"
API_KEY_HEADER = "Authorization"
ORS_RESULT_LICENSE = "CC-BY-4.0"
ORS_LICENSE_URL = "https://staging.openrouteservice.org/terms-of-service/"
ORS_ATTRIBUTION = "© openrouteservice.org by HeiGIT | Map data © OpenStreetMap contributors"
CHECKPOINT_SCHEMA_VERSION = 2

# Regional visit-order proposal based on the user's approved opening route.
# After Fukui, it continues through Kinki, the San'in coast, the Setouchi
# corridor, Shikoku, Kyushu/Okinawa, then central Japan and Kanto back toward
# Tokyo. Prefecture order is NOT transport evidence: every leg still needs
# real road geometry or a separately verified terminal-based ship transfer.
PREFERRED_PREFECTURE_SEQUENCE = [
    "12", "08", "07", "04", "03", "02", "01",
    "05", "06", "15", "16", "17", "18",
    "25", "26", "27", "29", "30", "28",
    "31", "32", "35", "34", "33",
    "37", "36", "39", "38",
    "40", "41", "42", "43", "44", "45", "46", "47",
    "24", "23", "21", "20", "19", "22", "14", "11", "10", "09", "13"
]


def is_tokyo_station_start_segment(prefecture_code, municipality_ids):
    """Only the Chiyoda segment begins at Tokyo Station before its first ward point."""
    return prefecture_code == "13" and bool(municipality_ids) and municipality_ids[0] == "13101"


EXPECTED_UNRESOLVED_MUNICIPALITY_IDS = {"01698", "01700", "13362"}
REQUIRED_TRANSFER_VISIT_MUNICIPALITY_IDS = ("13362", "13421")
BLOCKED_ORDINARY_PUBLIC_ROUTE_MUNICIPALITY_IDS = ("01698", "01700")


def validate_unresolved_municipalities(snapped_municipalities, unresolved_municipalities):
    """Keep the three known no-road-snap municipalities explicit in every draft."""
    snapped_ids = {item["id"] for item in snapped_municipalities}
    unresolved_ids = []
    for item in unresolved_municipalities:
        municipality_id = next(
            (item.get(key) for key in ("id", "municipalityId", "municipalityCode", "code") if item.get(key)),
            None
        )
        if municipality_id is None:
            raise ValueError("An unresolved municipality record has no recognized municipality ID")
        unresolved_ids.append(str(municipality_id).zfill(5))
    if len(unresolved_ids) != len(set(unresolved_ids)):
        raise ValueError("Duplicate unresolved municipality IDs")
    overlap = EXPECTED_UNRESOLVED_MUNICIPALITY_IDS & snapped_ids
    if overlap:
        raise ValueError(f"Known no-road-snap municipalities unexpectedly appear in snapped data: {sorted(overlap)}")
    missing = EXPECTED_UNRESOLVED_MUNICIPALITY_IDS - set(unresolved_ids)
    if missing:
        raise ValueError(f"Known no-road-snap municipalities were dropped from unresolved data: {sorted(missing)}")
    return unresolved_ids



def build_island_transfer_review(prefecture_blocks, by_id, unresolved_municipalities):
    """Expose island municipalities needing non-road transfer review without inventing legs."""
    ordered_ids = {
        municipality_id
        for block in prefecture_blocks
        for segment in block.get("segments", [])
        for municipality_id in segment.get("municipalityIds", [])
    }
    unresolved_by_id = {
        str(item.get("id", item.get("municipalityId", ""))).zfill(5): item
        for item in unresolved_municipalities
    }
    if "13362" not in by_id and "13362" not in unresolved_by_id:
        raise ValueError("Toshima Village (13362) is missing from both snapped and unresolved municipality data")
    review = []
    toshima = by_id.get("13362") or unresolved_by_id["13362"]
    review.append({
        "municipalityId": "13362",
        "municipalityName": toshima.get("name", "利島村"),
        "status": "required_visit_transfer_only",
        "presentInRoadVisitOrder": "13362" in ordered_ids,
        "playableTransferApproved": False,
        "playableVisitApproved": False,
        "transferModeCandidates": ["ship"],
        "gameVehicleMode": "ship_mode_not_loaded_aboard",
        "vehicleCarriageUsedByGame": False,
        "note": "Keep Toshima as a required municipality visit and never create a road leg to it. Official Shinshin Kisen evidence confirms scheduled Shimoda–Toshima ship service; although the operator separately offers date-dependent vehicle carriage, the game must use the user's ship-mode rule rather than loading the player's car aboard. Exact sailing, terminal coordinates, road connectors, and return sequence still require review."
    })
    if "13421" not in by_id:
        raise ValueError("Ogasawara Village (13421) is missing from snapped municipality data")
    ogasawara = by_id["13421"]
    review.append({
        "municipalityId": "13421",
        "municipalityName": ogasawara.get("name", "小笠原村"),
        "status": "required_visit_ferry_review",
        "presentInRoadVisitOrder": "13421" in ordered_ids,
        "playableTransferApproved": False,
        "playableVisitApproved": False,
        "transferModeCandidates": ["passenger_ship"],
        "vehicleTransportStatus": "passenger_service_only_vehicle_carriage_unverified",
        "note": "Use the Takeshiba–Futami Port passenger-ship candidate; the player's car must remain at the mainland terminal unless a separately evidenced vehicle transport option is approved. Confirm date-specific sailing, terminal connectors, island visit mode, and return leg before manifest integration."
    })
    for municipality_id, fallback_name in (("01698", "留別村"), ("01700", "蘂取村")):
        item = unresolved_by_id.get(municipality_id, {})
        review.append({
            "municipalityId": municipality_id,
            "municipalityName": item.get("name", fallback_name),
            "status": "blocked_from_ordinary_public_route",
            "presentInRoadVisitOrder": municipality_id in ordered_ids,
            "playableTransferApproved": False,
            "note": "Retain the administrative record, but do not invent an ordinary public road or ferry connection."
        })
    return review

def apply_preferred_prefecture_order(calculated_route, prefecture_codes):
    """Apply the requested regional itinerary while retaining every prefecture once."""
    codes = list(prefecture_codes)
    if len(codes) != len(set(codes)):
        raise ValueError("Duplicate prefecture codes in hub matrix")
    index_by_code = {code: i for i, code in enumerate(codes)}
    missing = [code for code in PREFERRED_PREFECTURE_SEQUENCE if code not in index_by_code]
    if missing:
        raise ValueError(f"Preferred itinerary prefectures missing from hub matrix: {missing}")
    preferred = [index_by_code[code] for code in PREFERRED_PREFECTURE_SEQUENCE]
    preferred_set = set(preferred)
    remainder = [i for i in calculated_route if i not in preferred_set]
    result = preferred + remainder
    if len(result) != len(codes) or set(result) != set(range(len(codes))):
        raise ValueError("Preferred itinerary did not preserve all prefectures exactly once")
    return result



def apply_hokkaido_visit_order(component_records):
    """Split matrix-connected ferry islands from Hokkaido mainland, then order visits."""
    records = [dict(record) for record in component_records]
    target_ids = {"01516", "01517", "01519", "01518"}
    locations = {}
    for record_index, record in enumerate(records):
        ids = list(record.get("municipalityIds", []))
        for municipality_id in ids:
            if municipality_id in target_ids:
                if municipality_id in locations:
                    raise ValueError(f"Duplicate Hokkaido itinerary municipality: {municipality_id}")
                locations[municipality_id] = record_index
    required = target_ids
    missing = required - set(locations)
    if missing:
        raise ValueError(f"Required Hokkaido itinerary municipalities missing: {sorted(missing)}")

    # The precomputed ORS matrix may include ferry connections. Its connected
    # component therefore cannot be treated as a road-only component. Remove
    # the three ferry-island municipalities from their matrix components and
    # represent them as explicit, separate road segments.
    island_ids = {"01517", "01519", "01518"}
    for record in records:
        original_ids = list(record.get("municipalityIds", []))
        kept_ids = [mid for mid in original_ids if mid not in island_ids]
        if kept_ids:
            if len(kept_ids) != len(original_ids):
                # The original matrix distance included ferry-connected nodes;
                # do not publish it as a road-only component distance.
                record["matrixRoadDistanceMeters"] = None
            record["municipalityIds"] = kept_ids
            record["componentSize"] = len(kept_ids)
            if record.get("startMunicipalityId") in island_ids or record.get("startMunicipalityId") not in kept_ids:
                record["startMunicipalityId"] = kept_ids[0]
        else:
            record["municipalityIds"] = []
            record["componentSize"] = 0

    records = [record for record in records if record.get("municipalityIds")]
    mainland_record = next(
        record for record in records if "01516" in record["municipalityIds"]
    )
    mainland_ids = list(mainland_record["municipalityIds"])
    mainland_ids.remove("01516")
    mainland_ids.append("01516")
    mainland_record["municipalityIds"] = mainland_ids
    mainland_record["componentSize"] = len(mainland_ids)
    mainland_record["startMunicipalityId"] = mainland_ids[0]

    rebun_record = {
        "componentSize": 1,
        "startMunicipalityId": "01517",
        "municipalityIds": ["01517"],
        "matrixRoadDistanceMeters": 0.0,
    }
    rishiri_record = {
        "componentSize": 2,
        "startMunicipalityId": "01519",
        "municipalityIds": ["01519", "01518"],
        "matrixRoadDistanceMeters": 0.0,
    }

    # Keep all other Hokkaido road components first, then mainland, Rebun,
    # and finally the Rishiri island road segment.
    others = [record for record in records if record is not mainland_record]
    return others + [mainland_record, rebun_record, rishiri_record]

def path_cost(path, matrix, return_to_start=False):
    total = 0.0
    for a, b in zip(path, path[1:]):
        distance = matrix[a][b]
        if distance is None:
            return math.inf
        total += distance
    if return_to_start and len(path) > 1:
        distance = matrix[path[-1]][path[0]]
        if distance is None:
            return math.inf
        total += distance
    return total


def nearest_neighbor_two_opt(matrix, start, return_to_start=False):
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
        best_cost = path_cost(route, matrix, return_to_start)
        for i in range(1, len(route) - 1):
            for j in range(i + 1, len(route)):
                candidate = route[:i] + list(reversed(route[i:j + 1])) + route[j + 1:]
                candidate_cost = path_cost(candidate, matrix, return_to_start)
                if candidate_cost + 0.01 < best_cost:
                    route, best_cost, improved = candidate, candidate_cost, True
        if not improved:
            break
    return route, sorted(remaining), path_cost(route, matrix, return_to_start)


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
    unresolved_municipalities = source.get("unresolved", [])
    validate_unresolved_municipalities(municipalities, unresolved_municipalities)
    groups = {}
    for m in municipalities:
        groups.setdefault(m["prefectureCode"], []).append(m)
    hub_data = json.loads((matrix_dir / "prefecture-hub-matrix.json").read_text())
    hub_matrix = hub_data["distancesMeters"]
    hub_codes, hub_ids = hub_data["prefectureCodes"], hub_data["municipalityIds"]
    tokyo_index = hub_codes.index("13")
    prefecture_route, unvisited, hub_path_distance = nearest_neighbor_two_opt(hub_matrix, tokyo_index, return_to_start=True)
    if unvisited:
        raise ValueError(f"Unvisited prefecture hubs: {unvisited}")
    if not math.isfinite(hub_path_distance):
        raise ValueError("The closed prefecture loop has no valid road-matrix return path")

    calculated_prefecture_route = list(prefecture_route)
    prefecture_route = apply_preferred_prefecture_order(calculated_prefecture_route, hub_codes)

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
        if pref_code == "01":
            component_records = apply_hokkaido_visit_order(component_records)
        for i, record in enumerate(component_records):
            record["requiresVerifiedFerryOrTransferBeforeNextSegment"] = i < len(component_records) - 1
            record.pop("_priority", None)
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
            "firstMunicipalityId": blocks[0]["segments"][0]["municipalityIds"][0],
            "firstMunicipalityName": by_id[blocks[0]["segments"][0]["municipalityIds"][0]]["name"],
            "note": "東京駅から指定された最初の訪問自治体まで実道路経路を取得する"
        },
        "municipalityCountOrdered": ordered_count,
        "prefectureOrder": [b["prefectureCode"] for b in blocks],
        "prefectureHubMatrixCycleDistanceMeters": None,
        "prefectureOrderPolicy": "user_preferred_regional_itinerary",
        "prefectureOrderNotes": [
            "Closed loop: Tokyo Station -> Chiba -> Ibaraki -> Pacific-side Tohoku -> Hokkaido -> verified ferry return to Aomori -> Sea-of-Japan side -> western Japan -> Shikoku -> Kyushu/Okinawa -> central Japan -> Kanagawa -> Saitama -> Gunma -> Tochigi -> Tokyo.",
            "Tokyo is deliberately the final prefecture block. Its mainland and island components must be traversed with verified road/ship transfers, then the final leg returns to Tokyo Station.",
            "Prefecture order is a visit preference only; it does not assert that consecutive prefecture hubs are road-connected.",
            "All sea crossings and road-disconnected components remain unresolved until terminal and service evidence is approved."
        ],
        "prefectureBlocks": blocks,
        "islandTransferReview": build_island_transfer_review(blocks, by_id, unresolved_municipalities),
        "requiredTransferVisitMunicipalityIds": list(REQUIRED_TRANSFER_VISIT_MUNICIPALITY_IDS),
        "blockedOrdinaryPublicRouteMunicipalityIds": list(BLOCKED_ORDINARY_PUBLIC_ROUTE_MUNICIPALITY_IDS),
        "unresolvedMunicipalities": unresolved_municipalities,
        "limitations": [
            "Closed-loop itinerary starts at Tokyo Station, visits all 47 prefectures exactly once, places Tokyo last, and requires a final verified return to Tokyo Station.",
            "The ordered road draft contains only snapped municipalities; unsnapped Toshima remains a required transfer-review item and is not yet counted as a playable visit.",
            "Road-disconnected components are not connected by invented straight lines.",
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


def call_directions(points, key, avoid_ferries=True):
    body = json.dumps({
        "coordinates": [[p["lon"], p["lat"]] for p in points],
        "instructions": False,
        "geometry": True,
        "elevation": False,
        "units": "m",
        "options": {"avoid_features": ["ferries"]} if avoid_ferries else {}
    }).encode()
    req = urllib.request.Request(DIRECTIONS_URL, data=body, headers={
        API_KEY_HEADER: key,
        "Content-Type": "application/json",
        "Accept": "application/json"
    }, method="POST")
    for attempt in range(2):
        try:
            with urllib.request.urlopen(req, timeout=35) as response:
                data = json.loads(response.read().decode())
            routes = data.get("routes")
            metadata = data.get("metadata", {})
            engine = metadata.get("engine", {}) if isinstance(metadata, dict) else {}
            road_dataset_version = engine.get("graph_date") if isinstance(engine, dict) else None
            attribution = metadata.get("attribution") if isinstance(metadata, dict) else None
            if not isinstance(road_dataset_version, str) or not road_dataset_version.strip() or road_dataset_version.strip().lower() == "unknown":
                raise RuntimeError("ORS Directions response did not identify its road graph version")
            if not isinstance(attribution, str) or not attribution.strip():
                raise RuntimeError("ORS Directions response did not provide attribution")
            if not routes or not isinstance(routes[0].get("geometry"), str):
                raise RuntimeError("ORS Directions response did not contain route geometry")
            summary = routes[0].get("summary", {})
            distance = summary.get("distance")
            duration = summary.get("duration")
            if not isinstance(distance, (int, float)) or distance <= 0:
                raise RuntimeError("ORS Directions response has invalid distance")
            if not isinstance(duration, (int, float)) or duration <= 0:
                raise RuntimeError("ORS Directions response has invalid duration")
            way_points = routes[0].get("way_points")
            if not isinstance(way_points, list) or len(way_points) != len(points):
                raise RuntimeError("ORS Directions response did not contain one way_points index per input waypoint")
            if any(not isinstance(v, int) for v in way_points) or way_points != sorted(way_points):
                raise RuntimeError("ORS Directions returned invalid waypoint indices")
            return {
                "geometry": routes[0]["geometry"],
                "wayPoints": way_points,
                "distanceMeters": round(distance, 1),
                "durationSeconds": round(duration, 1),
                "waypointCount": len(points),
                "roadDatasetVersion": road_dataset_version,
                "attribution": attribution
            }
        except urllib.error.HTTPError as e:
            detail = e.read().decode(errors="replace")[:1500]
            if e.code in (429, 500, 502, 503, 504) and attempt < 1:
                time.sleep(8 * (attempt + 1))
                continue
            raise RuntimeError(f"ORS Directions HTTP {e.code}: {detail}") from e
        except (TimeoutError, urllib.error.URLError):
            if attempt == 1:
                raise
            time.sleep(8 * (attempt + 1))


def decode_polyline6(encoded):
    index = 0
    lat = 0
    lon = 0
    points = []

    def read_delta():
        nonlocal index
        result = 0
        shift = 0
        while True:
            if index >= len(encoded):
                raise ValueError("truncated polyline6")
            value = ord(encoded[index]) - 63
            index += 1
            result |= (value & 0x1f) << shift
            shift += 5
            if value < 0x20:
                break
        return ~(result >> 1) if result & 1 else result >> 1

    while index < len(encoded):
        lat += read_delta()
        lon += read_delta()
        points.append({"lat": lat / 1_000_000, "lon": lon / 1_000_000})
    if len(points) < 2:
        raise ValueError("polyline6 has fewer than two points")
    return points


def encode_polyline6(points):
    result = []
    previous_lat = 0
    previous_lon = 0

    def append_delta(delta):
        value = delta << 1 if delta >= 0 else ~(delta << 1)
        while value >= 0x20:
            result.append(chr((0x20 | (value & 0x1f)) + 63))
            value >>= 5
        result.append(chr(value + 63))

    for point in points:
        lat = round(point["lat"] * 1_000_000)
        lon = round(point["lon"] * 1_000_000)
        append_delta(lat - previous_lat)
        append_delta(lon - previous_lon)
        previous_lat, previous_lon = lat, lon
    return "".join(result)


def measured_polyline_meters(points):
    return sum(haversine(a, b) for a, b in zip(points, points[1:]))


def split_waypoint_legs(points, result):
    geometry = decode_polyline6(result["geometry"])
    indices = result["wayPoints"]
    if len(indices) != len(points) or indices[0] < 0 or indices[-1] >= len(geometry):
        raise ValueError("waypoint indices do not align with the route geometry")
    legs = []
    shapes = []
    for i in range(len(points) - 1):
        start_index, end_index = indices[i], indices[i + 1]
        if end_index <= start_index:
            raise ValueError("route waypoint indices are not strictly increasing")
        shape = geometry[start_index:end_index + 1]
        distance = measured_polyline_meters(shape)
        if len(shape) < 2 or distance <= 0:
            raise ValueError("a waypoint pair has no usable road geometry")
        shapes.append((i, shape, distance))
    total_split_distance = sum(item[2] for item in shapes)
    route_duration = result.get("durationSeconds")
    if not isinstance(route_duration, (int, float)) or route_duration <= 0:
        raise ValueError("Directions durationSeconds must be positive to build timed road legs")
    if total_split_distance <= 0:
        raise ValueError("split road geometry has no measurable total distance")
    for i, shape, distance in shapes:
        legs.append({
            "fromMunicipalityId": points[i]["id"],
            "toMunicipalityId": points[i + 1]["id"],
            "transport": "road",
            "distanceMeters": round(distance, 1),
            "geometryPolyline6": encode_polyline6(shape),
            "estimatedDurationSeconds": round(route_duration * distance / total_split_distance, 2),
            "durationEstimate": {
                "provider": "openrouteservice",
                "profile": "driving-car",
                "method": "route_duration_proportional_to_split_road_distance"
            },
            "source": {
                "provider": "openrouteservice",
                "roadDatasetVersion": result["roadDatasetVersion"],
                "license": ORS_RESULT_LICENSE,
                "licenseUrl": ORS_LICENSE_URL,
                "attribution": result["attribution"],
                "sourceUrl": DIRECTIONS_URL,
                "accessedOn": time.strftime("%Y-%m-%d", time.gmtime()),
                "avoidFeatures": ["ferries"]
            }
        })
    return legs


def is_no_road_route_error(exc):
    message = str(exc)
    return "ORS Directions HTTP 404" in message and '"code":2009' in message


def route_road_sequence(points, key, budget, context, checkpoint=None, checkpoint_path=None, task_id=None):
    """Route road-only waypoints and persist every completed recursive subtask."""
    if len(points) < 2:
        return [], [], []
    if checkpoint is not None and task_id:
        cached = checkpoint["tasks"].get(task_id)
        if cached is not None:
            print(f"RESUME {task_id}: reused saved recursive result", flush=True)
            return cached["chunks"], cached["gaps"], cached["legs"]

    def persist(chunks, gaps, legs):
        if checkpoint is not None and checkpoint_path is not None and task_id:
            checkpoint["tasks"][task_id] = {"chunks": chunks, "gaps": gaps, "legs": legs}
            save_checkpoint(checkpoint_path, checkpoint)
            print(f"CHECKPOINT {task_id}: {len(legs)} road legs, {len(gaps)} unresolved transfers", flush=True)
        return chunks, gaps, legs
    if budget[0] >= MAX_DIRECTIONS_REQUESTS:
        raise RuntimeError(f"Directions request safety budget exceeded ({MAX_DIRECTIONS_REQUESTS})")
    budget[0] += 1
    started_at = time.monotonic()
    print(f"REQUEST {budget[0]}/{MAX_DIRECTIONS_REQUESTS}: {context} ({points[0]['id']} -> {points[-1]['id']}, {len(points)} waypoints)", flush=True)
    try:
        result = call_directions(points, key, avoid_ferries=True)
        elapsed = time.monotonic() - started_at
        print(f"RESPONSE {budget[0]}/{MAX_DIRECTIONS_REQUESTS}: {context} ({elapsed:.1f}s, {result['distanceMeters']:.0f}m)", flush=True)
        time.sleep(1.2)
        legs = split_waypoint_legs(points, result)
        chunk = {
            "context": context,
            "fromId": points[0]["id"],
            "toId": points[-1]["id"],
            "waypointIds": [p["id"] for p in points],
            **result
        }
        return persist([chunk], [], legs)
    except RuntimeError as exc:
        elapsed = time.monotonic() - started_at
        print(f"REQUEST ERROR {budget[0]}/{MAX_DIRECTIONS_REQUESTS}: {context} ({elapsed:.1f}s): {str(exc)[:240]}", flush=True)
        time.sleep(1.2)
        if not is_no_road_route_error(exc):
            raise
        if len(points) == 2:
            return persist([], [{
                "fromMunicipalityId": points[0]["id"],
                "toMunicipalityId": points[1]["id"],
                "status": "unresolved_requires_official_transfer_review",
                "reason": str(exc)[:500]
            }], [])
        midpoint = len(points) // 2
        left_chunks, left_gaps, left_legs = route_road_sequence(
            points[:midpoint + 1], key, budget, f"{context}:left",
            checkpoint, checkpoint_path, f"{task_id}:left" if task_id else None
        )
        right_chunks, right_gaps, right_legs = route_road_sequence(
            points[midpoint:], key, budget, f"{context}:right",
            checkpoint, checkpoint_path, f"{task_id}:right" if task_id else None
        )
        # Persist successful leaves and terminal gaps, not every aggregate
        # parent, to avoid duplicating large route payloads in the checkpoint.
        return (
            left_chunks + right_chunks,
            left_gaps + right_gaps,
            left_legs + right_legs
        )


def checkpoint_fingerprint(order):
    payload = {
        "geometryPipelineVersion": CHECKPOINT_SCHEMA_VERSION,
        "sourceVersion": order["sourceVersion"],
        "start": order["start"],
        "segments": [
            {"prefectureCode": block["prefectureCode"], "segments": [
                segment["municipalityIds"] for segment in block["segments"]
            ]}
            for block in order["prefectureBlocks"]
        ]
    }
    raw = json.dumps(payload, ensure_ascii=False, sort_keys=True, separators=(",", ":")).encode()
    return hashlib.sha256(raw).hexdigest()


def load_checkpoint(path, fingerprint):
    if not path.exists():
        return {"schemaVersion": CHECKPOINT_SCHEMA_VERSION, "fingerprint": fingerprint, "tasks": {}}
    data = json.loads(path.read_text(encoding="utf-8"))
    if data.get("schemaVersion") != CHECKPOINT_SCHEMA_VERSION or data.get("fingerprint") != fingerprint:
        raise ValueError("Checkpoint does not match this route order; refusing unsafe resume")
    if not isinstance(data.get("tasks"), dict):
        raise ValueError("Checkpoint task map is invalid")
    return data


def save_checkpoint(path, checkpoint):
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_suffix(path.suffix + ".tmp")
    temporary.write_text(json.dumps(checkpoint, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    temporary.replace(path)


def build_geometry(order, by_id, outdir, key):
    geometry_segments = []
    road_legs = []
    unresolved_transfers = []
    budget = [0]
    road_segments = 0
    ordered_segments = []
    checkpoint_path = outdir / "checkpoint.json"
    checkpoint = load_checkpoint(checkpoint_path, checkpoint_fingerprint(order))
    print(f"Checkpoint: {len(checkpoint['tasks'])} completed tasks will be reused", flush=True)

    def run_task(task_id, points, context):
        cached = checkpoint["tasks"].get(task_id)
        if cached is not None:
            print(f"RESUME {task_id}: reused saved result", flush=True)
            return cached
        print(f"START {task_id}: {points[0]['id']} -> {points[-1]['id']}", flush=True)
        chunks, gaps, legs = route_road_sequence(
            points, key, budget, context, checkpoint, checkpoint_path, task_id
        )
        result = {"chunks": chunks, "gaps": gaps, "legs": legs}
        checkpoint["tasks"][task_id] = result
        save_checkpoint(checkpoint_path, checkpoint)
        print(f"SAVED {task_id}: {len(legs)} road legs, {len(gaps)} unresolved transfers", flush=True)
        return result

    for block in order["prefectureBlocks"]:
        pref_code = block["prefectureCode"]
        for segment_index, segment in enumerate(block["segments"]):
            ids = segment["municipalityIds"]
            ordered_segments.append({
                "prefectureCode": pref_code,
                "segmentIndex": segment_index,
                "municipalityIds": ids
            })
            if len(ids) < 2:
                geometry_segments.append({
                    "prefectureCode": pref_code,
                    "segmentIndex": segment_index,
                    "municipalityIds": ids,
                    "status": "single_point_no_internal_road_leg",
                    "chunks": []
                })
                continue
            points = [by_id[mid] for mid in ids]
            # Tokyo is the final prefecture block in the approved itinerary.
            # Keep its ward geometry municipality-only; Tokyo Station is connected
            # to the first (Chiba) municipality by a separate start connector below.
            chunk_results = []
            for chunk_index, chunk in enumerate(route_chunks(points)):
                if len(chunk) > DIRECTIONS_MAX_WAYPOINTS:
                    raise ValueError("Directions waypoint limit exceeded")
                task_id = f"segment:{pref_code}:{segment_index}:chunk:{chunk_index}"
                if pref_code == "13":
                    # Do not reuse the old cached Tokyo chunk that included Tokyo Station.
                    task_id += ":ward-only-v2"
                result = run_task(
                    task_id, chunk,
                    f"prefecture:{pref_code}:segment:{segment_index}:chunk:{chunk_index}"
                )
                chunk_results.extend(result["chunks"])
                unresolved_transfers.extend(result["gaps"])
                road_legs.extend(result["legs"])
            geometry_segments.append({
                "prefectureCode": pref_code,
                "segmentIndex": segment_index,
                "municipalityIds": ids,
                "includesTokyoStationOrigin": False,
                "status": "road_geometry_retrieved_with_reviewed_breaks",
                "chunks": chunk_results
            })
            road_segments += 1

    ordered_ids = [mid for segment in ordered_segments for mid in segment["municipalityIds"]]
    if len(ordered_ids) != len(set(ordered_ids)):
        raise ValueError("The global segment order contains duplicate municipality IDs")

    if not ordered_ids:
        raise ValueError("The national visit order is empty; cannot connect Tokyo Station")

    # Tokyo Station is the actual route origin, while Tokyo wards are visited
    # at the end. Connect the origin to the first municipality in the itinerary
    # (currently Chiba), not to Chiyoda's ward record.
    first_id = ordered_ids[0]
    tokyo_station = {"id": "TOKYO_STATION", "name": "東京駅", "lat": 35.6812, "lon": 139.7671}
    start_task_id = f"connector:start:TOKYO_STATION->{first_id}"
    start_result = run_task(
        start_task_id, [tokyo_station, by_id[first_id]],
        f"route-start:TOKYO_STATION->{first_id}"
    )
    road_legs.extend(start_result["legs"])
    unresolved_transfers.extend(start_result["gaps"])

    connector_count = len(ordered_segments)
    for i in range(connector_count):
        current = ordered_segments[i]
        next_segment = ordered_segments[i + 1] if i + 1 < len(ordered_segments) else None
        from_id = current["municipalityIds"][-1]
        to_id = next_segment["municipalityIds"][0] if next_segment else "TOKYO_STATION"
        from_point = by_id[from_id]
        to_point = (by_id[to_id] if next_segment else
                    {"id": "TOKYO_STATION", "name": "東京駅", "lat": 35.6812, "lon": 139.7671})
        task_id = f"connector:{i}:{from_id}->{to_id}"
        result = run_task(task_id, [from_point, to_point], f"segment-connector:{i}:{from_id}->{to_id}")
        road_legs.extend(result["legs"])
        unresolved_transfers.extend(result["gaps"])
        if result["gaps"]:
            print(f"Connector {i+1}/{connector_count} {from_id}->{to_id} requires official transfer review", flush=True)

    road_pair_keys = {(leg["fromMunicipalityId"], leg["toMunicipalityId"]) for leg in road_legs}
    gap_pair_keys = {(gap["fromMunicipalityId"], gap["toMunicipalityId"]) for gap in unresolved_transfers}
    if len(road_legs) != len(road_pair_keys) or len(unresolved_transfers) != len(gap_pair_keys):
        raise ValueError("Duplicate road legs or unresolved transfer pairs were generated")
    expected_edges = list(zip(["TOKYO_STATION"] + ordered_ids, ordered_ids + ["TOKYO_STATION"]))
    covered_edges = road_pair_keys | gap_pair_keys
    missing_edges = [edge for edge in expected_edges if edge not in covered_edges]
    unexpected_edges = [edge for edge in covered_edges if edge not in set(expected_edges)]
    if missing_edges or unexpected_edges:
        raise ValueError(f"Route edge coverage mismatch: missing={missing_edges[:5]}, unexpected={unexpected_edges[:5]}")

    return {
        "schemaVersion": 2,
        "provider": "openrouteservice",
        "profile": "driving-car",
        "attribution": "© openrouteservice.org by HeiGIT | Map data © OpenStreetMap contributors",
        "municipalityCountOrdered": len(ordered_ids),
        "orderedMunicipalityIds": ordered_ids,
        "expectedClosedLoopLegCount": len(expected_edges),
        "roadLegCount": len(road_legs),
        "unresolvedTransferCount": len(unresolved_transfers),
        "directionsRequestCount": budget[0],
        "resumedTaskCount": len(checkpoint["tasks"]),
        "roadConnectedSegmentCount": road_segments,
        "segments": geometry_segments,
        "roadLegs": road_legs,
        "unresolvedTransfers": unresolved_transfers,
        "unresolvedMunicipalities": order["unresolvedMunicipalities"],
        "status": "road_legs_retrieved_transfer_review_pending" if unresolved_transfers else "road_legs_retrieved_unresolved_municipality_review_pending",
        "limitations": [
            "All road directions explicitly avoid ferry features; vehicles are never routed aboard ships.",
            "Waypoint geometry is split into individual municipality-to-municipality road legs.",
            "When a multi-waypoint request crosses a disconnected road gap, it is recursively split until the exact unresolved pair is isolated.",
            "Completed chunks and connectors are atomically checkpointed and reused on resume.",
            "Every unresolved pair requires independently verified official ferry/other transfer evidence; no sea route is inferred.",
            "The three municipalities without a valid road snap remain outside the 1,724-municipality ordered set.",
            "The route is not a complete nationwide manifest until every transfer and unresolved municipality is resolved."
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
    routed_legs = {
        "schemaVersion": 1,
        "routeVersion": "national-mlit-n03-2026-01-01-road-draft-v2",
        "roadDatasetVersion": "OpenStreetMap via openrouteservice / HeiGIT",
        "startLocation": {"id": "TOKYO_STATION", "name": "東京駅", "lat": 35.6812, "lon": 139.7671},
        "orderedMunicipalityIds": geometry["orderedMunicipalityIds"],
        "legs": geometry["roadLegs"],
        "unresolvedTransfers": geometry["unresolvedTransfers"],
        "unresolvedMunicipalities": geometry["unresolvedMunicipalities"],
        "status": geometry["status"]
    }
    (outdir / "national-routed-legs-draft.json").write_text(json.dumps(routed_legs, ensure_ascii=False, separators=(",", ":")))
    print(json.dumps({
        "orderStatus": order["status"],
        "orderedMunicipalities": order["municipalityCountOrdered"],
        "firstMunicipality": order["start"]["firstMunicipalityName"],
        "directionsRequests": geometry["directionsRequestCount"],
        "roadLegs": geometry["roadLegCount"],
        "unresolvedTransfers": geometry["unresolvedTransferCount"],
        "unresolvedMunicipalities": len(geometry["unresolvedMunicipalities"]),
        "status": geometry["status"]
    }, ensure_ascii=False))


if __name__ == "__main__":
    if len(sys.argv) != 4:
        raise SystemExit("Usage: build-national-road-geometry.py snapped.json matrix-dir output-dir")
    main(sys.argv[1], Path(sys.argv[2]), Path(sys.argv[3]))
