# MOTION Japan road graph pipeline

This directory builds a **private, locally hosted Valhalla routing graph** from a versioned Geofabrik Japan OSM PBF, then generates real road polylines for the ordered municipality visit points.

The pipeline is intentionally separate from the React app and Render production service. It does not run during a frontend build and does not call a public demo routing server.

## Requirements

- Docker Engine + Docker Compose
- A workstation/server with several GB of free disk space beyond the input PBF; nationwide graph generation can require substantial RAM and disk.
- A versioned Japan PBF from [Geofabrik Japan](https://download.geofabrik.de/asia/japan/).
- Node.js 20 or later for the batch route generator.

Geofabrik's current nationwide extract is approximately 2.4 GB. Download a dated snapshot rather than relying on a moving `latest` file so the generated route can be reproduced. Keep the PBF filename/date and its published checksum with the resulting manifest metadata.

## 1. Download a dated OSM snapshot and build the graph

A bootstrap script downloads a dated Geofabrik extract, verifies its published MD5 checksum, starts the local Valhalla container, and waits for its status endpoint. From the repository root:

```sh
bash routing/valhalla/build-japan-graph.sh 261209
```

`261209` is the 2026-12-09 snapshot, selected as a fixed reproducible input rather than the moving `latest` file. You can pass another six-digit `YYMMDD` snapshot that exists in Geofabrik's archive. The input is approximately 2.4 GB; graph construction needs additional free disk space and can take a long time. Make sure Docker is installed and has enough memory/disk allocated before starting.

The script stores the PBF and generated Valhalla files under `routing/valhalla/data/`, which is ignored by Git. It refuses to mix a second PBF snapshot into the same data directory. To inspect progress or diagnose a timeout:

```sh
cd routing/valhalla
docker compose logs -f valhalla
```

Do not commit the PBF, checksum, Valhalla graph tiles, or generated route data to Git.

## 2. Build and start the local graph

The compose service mounts `./data` into Valhalla's `/custom_files`. Place exactly one selected Japan PBF in that directory, then run:

```sh
docker compose up -d
docker compose logs -f valhalla
```

The scripted Valhalla image detects local PBF input, builds graph tiles and starts its HTTP service. The first build can take a long time. Wait until the container is healthy:

```sh
curl http://127.0.0.1:8002/status
```

The port is bound to loopback only. Do not expose this development routing service directly to the public internet.

## 3. Prepare visit points

Create `data/visit-points.json` using the canonical municipality catalog and a separately reviewed visit-point dataset:

```json
{
  "sourceVersion": "MLIT-N03-2026-01-01",
  "roadDatasetVersion": "Geofabrik Japan YYYY-MM-DD",
  "startLocation": {
    "id": "TOKYO_STATION",
    "name": "東京駅",
    "lat": 35.6812,
    "lon": 139.7671
  },
  "municipalities": [
    {
      "id": "official-five-digit-code",
      "name": "sample municipality",
      "prefectureCode": "01",
      "lat": 43.0,
      "lon": 141.0
    }
  ]
}
```

The coordinates above are illustrative only. Real visit points must be generated from municipality polygons and snapped to a legal drivable road. Do not use municipality centroids as final visit points without checking the snap distance and whether the snapped road is actually inside the intended municipality.

The municipality array is the exact visit order. Its order must be selected using the road graph and checked for disconnected components; do not sort it by straight-line distance.

## 3.5 Prepare all municipality candidate points

The municipality extraction workflow now joins the official catalog and the polygon-interior candidate set into a routing-preparation artifact:

```sh
node routing/valhalla/build-visit-point-candidates.mjs \
  data/generated/municipalities.json \
  data/generated/municipality-visit-candidates.json \
  routing/valhalla/data/visit-point-candidates.json
```

The output contains every municipality exactly once, Tokyo Station as the fixed start/end anchor, and up to five interior candidates for each municipality's largest disconnected polygon components. It validates source-version equality, ID-set equality, candidate ranks, and Japan coordinate bounds.

**Important:** these are still polygon-interior candidates, not road-snapped points. The artifact explicitly marks `routingStatus: candidates_not_road_snapped`. A subsequent road-graph stage must:
1. Snap each candidate to a legal automobile edge using the built road graph.
2. Check the snapped coordinate against the corresponding municipality polygon (using the boundary GeoJSON, which is a build-time-only input).
3. Reject candidates with excessive snap distance or a snapped point outside the municipality.
4. Choose a reachable candidate for each municipality and produce a road-network-based visit order.
5. Only then create the ordered `visit-points.json` consumed by the leg generator below.

The extraction workflow publishes this small candidate artifact alongside the source catalog, boundaries, and original candidate data. It does not publish the 409 MB boundary GeoJSON to the browser.

## 4. Generate road legs

From the repository root, run:

```sh
node routing/valhalla/build-routed-legs.mjs \
  routing/valhalla/data/visit-points.json \
  routing/valhalla/data/routed-legs.json
```

The generator calls only the local Valhalla service at `127.0.0.1:8002`, one leg at a time. It requests automobile costing, checks that Valhalla returned a route, checks snapped endpoints against a configurable maximum snap distance, decodes the returned polyline6, and writes explicit road geometry and measured distance.

Optional environment variables:

- `VALHALLA_URL`: defaults to `http://127.0.0.1:8002`
- `MAX_SNAP_METERS`: defaults to `1500`; legs exceeding it fail instead of silently snapping far away.
- `ROUTE_PAUSE_MS`: defaults to `100`; delay between local requests.

If a pair cannot be connected by a legal road route, generation stops with the pair IDs. It never substitutes a straight line. Disconnected islands must be handled as a separately researched, explicitly identified ferry leg; do not relabel an arbitrary failed route as a ferry.

## 5. Validate and assemble the app manifest

After the canonical catalog and routed legs have been reviewed:

```sh
npm run build:national-route -- \
  data/municipalities.json \
  routing/valhalla/data/routed-legs.json \
  public/data/national-route.json
```

The manifest validator requires every municipality exactly once, Tokyo Station at both ends, and one validated road/ferry leg per route interval. The resulting manifest should be stored as a versioned build artifact, not generated in a browser session.

## 6. Attribution and licensing

OpenStreetMap data is licensed under the ODbL. Any public-facing map or derived database must include appropriate OpenStreetMap attribution and comply with ODbL obligations. Display a visible credit such as **© OpenStreetMap contributors** and review the ODbL requirements before publishing derived datasets.

Source: https://www.openstreetmap.org/copyright

Geofabrik download page and dataset metadata: https://download.geofabrik.de/asia/japan/

Valhalla Docker documentation: https://github.com/valhalla/valhalla/blob/master/docker/README.md

## Important limitations / acceptance gates

- This creates the road graph and routes **between supplied visit points**. It does not yet produce the official municipality catalog, choose valid visit points, optimize the nationwide visit order, or identify ferry services.
- A successful HTTP status is not proof that all Japan roads are connected or that every municipality is covered.
- Before using the output in MOTION, independently verify every snapped point is within its municipality, all roads are legal for cars, the visit order includes every municipality once, all island crossings are explicitly modeled, and the final leg returns to Tokyo Station.
- Never enable the route in the app until the full manifest passes the existing route-engine validator and representative mainland/island cases have been reviewed.
- Do not upload the PBF or graph tiles to GitHub or the frontend's static assets.

### Explicit ship-route input

If a particular consecutive pair is connected by a documented passenger ship or ferry service, add an `explicitShipLegs` object to the visit-points file. The key must be the exact ordered pair `FROM_ID->TO_ID`:

```json
{
  "explicitFerryLegs": {
    "island-code-a->island-code-b": {
      "shipRouteId": "operator-or-route-reference",
      "distanceMeters": 12345,
      "evidence": "Reviewed official ferry timetable/route source and terminal pair"
    }
  }
}
```

The example values are placeholders, not a real ship service. A real route geometry array is mandatory; port-to-port straight lines are not accepted. The generator measures distance from the supplied geometry and skips road routing only for the exact declared pair; every other pair must return a drivable road route or generation stops.


## 7. Compact delivery for the browser

The route-generation pipeline stores each road leg as `geometryPolyline6` rather than thousands of `{lat,lon}` JSON objects. The app can decode it only for the active leg.

After assembling and validating the full manifest, split it into small chunks and create gzip copies:

```sh
npm run pack:national-route -- public/data/national-route.json public/data/national-route 40
```

This writes:
- `index.json`: route version, municipality labels, and a small chunk directory.
- `chunk-0000.json`, etc.: 40 route legs per chunk by default.
- Matching `.json.gz` files: high-compression transfer copies.

Publish the generated directory as static assets at `/data/national-route/`. The browser helper `src/nationalRoute/loader.js` fetches the index once, downloads only the chunk containing the requested leg, uses gzip decompression where supported, and keeps at most three chunks in its small LRU cache. It falls back to the uncompressed JSON file if gzip streaming is unavailable.

The national road graph and raw PBF remain build-time-only inputs; they are never shipped to the browser. The browser receives only the validated route geometry required for driving. Do not put the graph tiles or PBF in `public/`.


## 3.6 Hosted road snapping with OpenRouteService (free-tier preparation)

The official MLIT candidate artifact currently contains 1,727 municipalities and 3,908 polygon-interior candidate points. The public OpenRouteService Snap endpoint documents a maximum of 5,000 locations per request, so this candidate set fits in one request. The script below uses the `driving-car` profile and a 350 m search radius, then checks every returned snapped coordinate against its own municipality polygon. A point snapped outside its municipality is rejected; a municipality with no valid candidate remains unresolved and blocks route generation.

Install the Python geometry dependency and run locally:

```sh
python -m pip install shapely==2.1.2
export ORS_API_KEY='your-key-in-environment-only'
python scripts/snap-municipality-candidates.py \
  data/generated/visit-point-candidates.json \
  data/generated/municipality-boundaries.geojson \
  data/generated/road-snapped-municipalities.json
unset ORS_API_KEY
```

Do not paste the key into chat, source code, a committed file, terminal screenshots, or an artifact. If this is later run in GitHub Actions, store it only as a repository Actions secret and expose it only to the single step that needs it. No key is currently configured and no external Snap API request has been made by this project.

The endpoint's documented per-request maximum is 5,000 locations. The hosted service may also enforce plan quotas and rate limits; check the current account dashboard before running. The script deliberately makes one request and does not retry automatically. OpenRouteService documents a 350 m hosted snapping radius and returns `null` when no suitable road is found. The result is only a set of road-snapped municipality access points; it is **not** a national visit order, road itinerary, or ferry plan.

Required attribution for displayed/derived results: **© openrouteservice.org by HeiGIT | Map data © OpenStreetMap contributors**. OpenRouteService API results are subject to its current terms and CC-BY 4.0 license. Review the live terms and hosted restrictions before reuse:
- https://giscience.github.io/openrouteservice/api-reference/endpoints/snapping/
- https://giscience.github.io/openrouteservice/hosted-api-restrictions
- https://giscience.github.io/openrouteservice/v9.10.0/frequently-asked-questions
- https://openrouteservice.org/terms-of-service/

After snapping, the next stage must calculate road-network distances in bounded batches, choose and validate a nationwide municipality order, and explicitly document ferry crossings. It must not assume disconnected islands are connected by roads.
