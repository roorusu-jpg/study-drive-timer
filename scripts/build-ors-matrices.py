#!/usr/bin/env python3
"""Build bounded ORS driving-car distance matrices for municipality visit ordering."""
import json, math, os, sys, time, urllib.request, urllib.error
from pathlib import Path

API = "https://api.heigit.org/openrouteservice/v2/matrix/driving-car"
MAX_CELLS = 3500
PAUSE_SECONDS = 1.0


def chunks(items, size):
    for i in range(0, len(items), size):
        yield items[i:i+size]


def choose_hub(municipalities):
    lat = sum(m["lat"] for m in municipalities) / len(municipalities)
    lon = sum(m["lon"] for m in municipalities) / len(municipalities)
    return min(municipalities, key=lambda m: (m["lat"]-lat)**2 + (m["lon"]-lon)**2)


def post_matrix(locations, source_indices, destination_indices, key):
    body = json.dumps({
        "locations": locations,
        "sources": source_indices,
        "destinations": destination_indices,
        "metrics": ["distance"],
        "units": "m"
    }).encode()
    req = urllib.request.Request(API, data=body, headers={
        "Authorization": key,
        "Content-Type": "application/json",
        "Accept": "application/json"
    }, method="POST")
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=120) as response:
                data = json.loads(response.read().decode())
            matrix = data.get("distances")
            if not isinstance(matrix, list) or len(matrix) != len(source_indices):
                raise RuntimeError("Unexpected ORS matrix row count")
            if any(not isinstance(row, list) or len(row) != len(destination_indices) for row in matrix):
                raise RuntimeError("Unexpected ORS matrix column count")
            return matrix
        except urllib.error.HTTPError as e:
            detail = e.read().decode(errors="replace")[:1000]
            if e.code in (429, 500, 502, 503, 504) and attempt < 3:
                time.sleep(5 * (attempt + 1))
                continue
            raise RuntimeError(f"ORS HTTP {e.code}: {detail}") from e
        except (TimeoutError, urllib.error.URLError):
            if attempt == 3:
                raise
            time.sleep(5 * (attempt + 1))


def run(data, outdir, key):
    municipalities = data["municipalities"]
    if len(municipalities) != data["roadSnappedMunicipalityCount"]:
        raise ValueError("Snapped municipality count mismatch")
    if len({m["id"] for m in municipalities}) != len(municipalities):
        raise ValueError("Duplicate municipality IDs")
    groups = {}
    for m in municipalities:
        groups.setdefault(m["prefectureCode"], []).append(m)
    for group in groups.values():
        group.sort(key=lambda m: m["id"])

    outdir.mkdir(parents=True, exist_ok=True)
    manifest = {
        "sourceVersion": data["sourceVersion"],
        "provider": "openrouteservice",
        "profile": "driving-car",
        "units": "m",
        "maxCellsPerRequest": MAX_CELLS,
        "municipalityCount": len(municipalities),
        "prefectureMatrices": [],
        "prefectureHubs": [],
        "hubMatrix": None,
        "failedRequests": []
    }
    request_no = 0
    total_requests = sum(math.ceil(len(g) / max(1, MAX_CELLS // len(g))) for g in groups.values()) + 1
    for pref_code, group in sorted(groups.items()):
        n = len(group)
        width = max(1, MAX_CELLS // n)
        all_coords = [[m["lon"], m["lat"]] for m in group]
        matrix = [[None] * n for _ in range(n)]
        for start in range(0, n, width):
            rows = list(range(start, min(start + width, n)))
            request_no += 1
            part = post_matrix(all_coords, rows, list(range(n)), key)
            for ri, row in enumerate(rows):
                matrix[row] = part[ri]
            print(f"prefecture {pref_code}: request {request_no}/{total_requests}", flush=True)
            time.sleep(PAUSE_SECONDS)
        payload = {
            "prefectureCode": pref_code,
            "municipalityIds": [m["id"] for m in group],
            "distancesMeters": matrix
        }
        (outdir / f"prefecture-{pref_code}.json").write_text(json.dumps(payload, separators=(",", ":")))
        manifest["prefectureMatrices"].append({"prefectureCode": pref_code, "municipalityCount": n, "requestCount": math.ceil(n / width), "file": f"prefecture-{pref_code}.json"})
        hub = choose_hub(group)
        manifest["prefectureHubs"].append({"prefectureCode": pref_code, "municipalityId": hub["id"], "name": hub["name"], "lat": hub["lat"], "lon": hub["lon"]})

    hubs = manifest["prefectureHubs"]
    hub_coords = [[h["lon"], h["lat"]] for h in hubs]
    hub_matrix = post_matrix(hub_coords, list(range(len(hubs))), list(range(len(hubs))), key)
    (outdir / "prefecture-hub-matrix.json").write_text(json.dumps({
        "prefectureCodes": [h["prefectureCode"] for h in hubs],
        "municipalityIds": [h["municipalityId"] for h in hubs],
        "distancesMeters": hub_matrix
    }, separators=(",", ":")))
    manifest["hubMatrix"] = {"prefectureCount": len(hubs), "requestCount": 1, "file": "prefecture-hub-matrix.json"}
    request_no += 1
    manifest["requestCount"] = request_no
    manifest["routingStatus"] = "matrix_distances_ready_for_approximate_ordering"
    manifest["limitations"] = [
        "Matrices contain road distances between snapped representative points only.",
        "Prefecture hubs are representative municipalities, not optimized border-transfer points.",
        "No full national visit order, turn-by-turn route geometry, or ferry validation is produced.",
        "Disconnected islands may return null distances and require explicit ferry planning."
    ]
    (outdir / "matrix-manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2))
    print(json.dumps({"requestCount": request_no, "municipalityCount": len(municipalities), "prefectureCount": len(groups), "routingStatus": manifest["routingStatus"]}, ensure_ascii=False))


if __name__ == "__main__":
    if len(sys.argv) != 3:
        raise SystemExit("Usage: build-ors-matrices.py snapped.json output-directory")
    api_key = os.environ.get("ORS_API_KEY")
    if not api_key:
        raise SystemExit("ORS_API_KEY secret is missing")
    source = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    run(source, Path(sys.argv[2]), api_key)
