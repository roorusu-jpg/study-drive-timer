#!/usr/bin/env python3
"""Snap municipality interior candidates to car-accessible roads via ORS.

Makes one hosted Snap request for the candidate set (max 5,000 locations).
Usage: ORS_API_KEY=... python scripts/snap-municipality-candidates.py candidates.json boundaries.geojson output.json
"""
import json
import os
import sys
import urllib.error
import urllib.request
from pathlib import Path
from shapely.geometry import Point, shape

API_URL = "https://api.heigit.org/openrouteservice/v2/snap/driving-car/json"
SNAP_RADIUS_METERS = 350
MAX_LOCATIONS_PER_REQUEST = 5000


def build_request(candidate_data):
    records = candidate_data.get("municipalities")
    if not isinstance(records, list) or not records:
        raise ValueError("municipalities が空、または配列ではありません")
    flat, seen_ids = [], set()
    for municipality in records:
        code = municipality.get("id")
        if not isinstance(code, str) or not code or code in seen_ids:
            raise ValueError(f"自治体コードが空または重複しています: {code}")
        seen_ids.add(code)
        candidates = municipality.get("candidates")
        if not isinstance(candidates, list) or not candidates:
            raise ValueError(f"候補地点がありません: {code}")
        for candidate in sorted(candidates, key=lambda item: item["rank"]):
            lat, lon = candidate.get("lat"), candidate.get("lon")
            if not isinstance(lat, (int, float)) or not isinstance(lon, (int, float)):
                raise ValueError(f"候補座標が不正です: {code}")
            if not (20 <= lat <= 50 and 120 <= lon <= 155):
                raise ValueError(f"候補座標が日本の想定範囲外です: {code}")
            flat.append({"municipalityId": code, "rank": candidate["rank"], "lat": lat, "lon": lon})
    if len(flat) > MAX_LOCATIONS_PER_REQUEST:
        raise ValueError(f"候補地点がAPI上限を超えています: {len(flat)} > {MAX_LOCATIONS_PER_REQUEST}")
    return flat


def select_snapped_points(candidate_data, boundary_data, flat_candidates, snap_response,
                          max_snap_meters=SNAP_RADIUS_METERS):
    boundary_by_id = {}
    for feature in boundary_data.get("features", []):
        code = feature.get("properties", {}).get("id")
        if code in boundary_by_id:
            raise ValueError(f"境界データの自治体コードが重複しています: {code}")
        boundary_by_id[code] = shape(feature["geometry"])
    municipality_by_id = {item["id"]: item for item in candidate_data["municipalities"]}
    if set(boundary_by_id) != set(municipality_by_id):
        raise ValueError("候補データと境界データの自治体コード集合が一致しません")
    locations = snap_response.get("locations")
    if not isinstance(locations, list) or len(locations) != len(flat_candidates):
        raise ValueError("Snap APIの応答件数がリクエストと一致しません")

    chosen, rejected = {}, {code: [] for code in municipality_by_id}
    for source, result in zip(flat_candidates, locations):
        code = source["municipalityId"]
        if result is None:
            rejected[code].append({"rank": source["rank"], "reason": "no_car_road_within_snap_radius"})
            continue
        location, distance = result.get("location"), result.get("snapped_distance")
        if (not isinstance(location, list) or len(location) != 2 or
                not all(isinstance(v, (int, float)) for v in location) or
                not isinstance(distance, (int, float)) or distance < 0 or distance > max_snap_meters):
            rejected[code].append({"rank": source["rank"], "reason": "invalid_or_excessive_snap_distance"})
            continue
        lon, lat = location
        if not boundary_by_id[code].covers(Point(lon, lat)):
            rejected[code].append({"rank": source["rank"], "reason": "snapped_point_outside_municipality"})
            continue
        candidate = {
            "id": code, "name": municipality_by_id[code]["name"],
            "prefecture": municipality_by_id[code]["prefecture"],
            "prefectureCode": municipality_by_id[code]["prefectureCode"],
            "lat": lat, "lon": lon, "sourceCandidateRank": source["rank"],
            "snapDistanceMeters": round(float(distance), 2),
            "transport": "driving-car-road",
        }
        previous = chosen.get(code)
        if previous is None or candidate["sourceCandidateRank"] < previous["sourceCandidateRank"]:
            chosen[code] = candidate

    unresolved = []
    for code, municipality in municipality_by_id.items():
        if code not in chosen:
            unresolved.append({
                "id": code, "name": municipality["name"], "prefecture": municipality["prefecture"],
                "rejectedCandidates": rejected[code],
                "reason": "no_candidate_snapped_to_a_car_road_inside_its_municipality",
            })
    ordered = [chosen[code] for code in municipality_by_id if code in chosen]
    return {
        "schemaVersion": 1, "sourceVersion": candidate_data.get("sourceVersion"),
        "roadNetworkProvider": "openrouteservice / OpenStreetMap", "roadProfile": "driving-car",
        "snapRadiusMeters": max_snap_meters,
        "attribution": "© openrouteservice.org by HeiGIT | Map data © OpenStreetMap contributors",
        "startLocation": candidate_data.get("startLocation"),
        "municipalityCount": len(municipality_by_id),
        "roadSnappedMunicipalityCount": len(ordered),
        "unresolvedMunicipalityCount": len(unresolved),
        "municipalities": ordered, "unresolved": unresolved,
        "routingStatus": "all_municipalities_road_snapped" if not unresolved else "partial_road_snapping",
        "warning": "道路への吸着結果です。全国の訪問順、道路経路形状、フェリー区間はまだ未生成です。",
    }


def call_snap_api(api_key, flat_candidates):
    payload = {"locations": [[item["lon"], item["lat"]] for item in flat_candidates],
               "radius": SNAP_RADIUS_METERS}
    request = urllib.request.Request(
        API_URL, data=json.dumps(payload).encode("utf-8"),
        headers={"Authorization": api_key, "Content-Type": "application/json", "Accept": "application/json"},
        method="POST")
    try:
        with urllib.request.urlopen(request, timeout=300) as response:
            return json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as error:
        detail = error.read().decode("utf-8", errors="replace")[:1000]
        raise RuntimeError(f"OpenRouteService Snap API HTTP {error.code}: {detail}") from error


def main():
    if len(sys.argv) != 4:
        raise SystemExit("Usage: ORS_API_KEY=... python scripts/snap-municipality-candidates.py <candidates.json> <boundaries.geojson> <output.json>")
    api_key = os.environ.get("ORS_API_KEY", "").strip()
    if not api_key:
        raise SystemExit("ORS_API_KEY 環境変数が必要です。APIキーをソースコードやGitに保存しないでください。")
    candidate_path, boundary_path, output_path = map(Path, sys.argv[1:])
    candidate_data = json.loads(candidate_path.read_text(encoding="utf-8"))
    boundary_data = json.loads(boundary_path.read_text(encoding="utf-8"))
    flat = build_request(candidate_data)
    print(f"Snap APIへ {len(flat)} 候補地点を1回のリクエストで送信します", flush=True)
    response = call_snap_api(api_key, flat)
    output = select_snapped_points(candidate_data, boundary_data, flat, response)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    temporary = output_path.with_suffix(output_path.suffix + ".tmp")
    temporary.write_text(json.dumps(output, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    temporary.replace(output_path)
    print(json.dumps({
        "output": str(output_path), "candidateCount": len(flat),
        "roadSnappedMunicipalityCount": output["roadSnappedMunicipalityCount"],
        "unresolvedMunicipalityCount": output["unresolvedMunicipalityCount"],
        "routingStatus": output["routingStatus"],
    }, ensure_ascii=False))
    if output["unresolvedMunicipalityCount"]:
        print("未解決の自治体があるため、全国ルート生成へは進めません。", file=sys.stderr)
        raise SystemExit(3)


if __name__ == "__main__":
    main()
