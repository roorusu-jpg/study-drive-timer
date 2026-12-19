# Maritime route pipeline

MOTION models the ship as a separate transport leg. The vehicle is not loaded onto a ship: the player changes to ship travel at the departure port, follows the published sea-route geometry, then resumes driving from the arrival port.

## Nationwide route manifest v2 (playback integrated; route data pending)

The national route now has a terminal-based multimodal manifest contract in [ROUTE-MANIFEST-V2.md](./ROUTE-MANIFEST-V2.md). It separates municipality visit nodes from port nodes, so a crossing can be represented as road-to-port, ship port-to-port, and port-to-road legs without falsely treating a port as a municipality visit.

The v2 validator, playback engine, session/timer layer, manifest loader, UI adapter, and MOTION screen integration are implemented in `src/nationalRoute/*-v2.js` and `src/App.jsx`. The older `src/nationalRoute/engine.js` and `routing/valhalla/build-routed-legs.mjs` remain v1-shaped; never pass a v2 manifest to those v1 tools. The UI accepts only a `status: ready` manifest with all 1,724 municipality visits (with 01698, 01700, and 13362 explicitly excluded), continuous road/ship legs, and zero unresolved transfers. No such complete manifest exists yet, so nationwide playback remains safely disabled.


## Data rules

A routable ship leg must contain all of the following:

- `transport: "ship"`
- `shipRouteId`: stable ID for the operator/service/port-pair route
- `geometryPolyline6`: at least two real route coordinates, encoded at precision 6
- `distanceMeters`: distance measured from that geometry
- `evidence`: a short description of the evidence reviewed
- `sourceUrl`: HTTPS link to the official operator or authoritative route source

The route engine validates the ship polyline and distance in the same way as a road leg. The active position can be interpolated along the ship polyline, so the map marker moves on the sea route while the ship leg is active. The route earns distance points continuously.

**Approved schematic fallback (user decision, 2026-12-17):** if a ferry's detailed shape cannot be obtained because access requires an unavailable API key or its terms do not permit publishing reusable geometry, a port-to-port straight segment may be used as an explicitly schematic map representation. This exception applies only to a confirmed ferry crossing between verified terminals; it must never be used for road legs, missing road routes, or speculative sea connections. Mark the leg with `geometryType: "schematic_port_chord"` and retain its official operator/timetable evidence. Do not describe the segment as the vessel's actual track.

For schematic legs, store the official published crossing duration separately as `scheduledDurationSeconds`. Playback/arrival timing must use that duration, not infer time from the straight-line length or a road speed. If the official source gives a range or seasonal timetable, record the selected timetable and its effective dates. If no reliable duration is published, leave the leg unresolved rather than inventing one. Keep `distanceMeters` equal to the measured schematic segment length and disclose that it is approximate; do not present it as the actual nautical distance.

The v2 playback engine exposes `advanceShipTimeV2(state, manifest, elapsedSeconds)` for this timing rule. It advances linearly along the schematic chord by `elapsedSeconds / scheduledDurationSeconds`, clamps at arrival, and keeps the ship separate from the player's car. The ordinary distance award remains based on the measured chord distance (1 km = 1 point), which is approximate for a schematic segment. The v2 engine/session/UI integration is covered by tests; actual playback still remains disabled until the complete validated nationwide manifest exists.

For a route input, use `explicitShipLegs` keyed by the exact ordered pair `FROM_ID->TO_ID`. Each entry must contain `shipRouteId`, `geometry` (an array of {lat,lon} points), `evidence`, and `sourceUrl`. For a verified operator/authoritative line, the builder encodes the reviewed geometry and measures its length. For the approved schematic exception, the geometry consists only of the verified departure and arrival port coordinates, with `geometryType: "schematic_port_chord"` and `scheduledDurationSeconds` recorded separately. A reported operator distance, if provided, is a cross-check only; it does not replace route geometry.

## Source review

### Useful official sources

- MLIT Project LINKS, *General Passenger Scheduled Route Business Data (FY2024)*: https://www.mlit.go.jp/links/open-data.html
  - The dataset page describes a sampled/partially anonymized administrative dataset. It is useful for sector context, but its route endpoints are partly concealed and it does **not** provide a complete national set of vessel track polylines. Do not use it as route geometry.
  - Dataset: https://www.geospatial.jp/ckan/dataset/links-ippanryokyakuteikikourojigyou-2024
  - Public Data License 1.0 applies; review the license and data quality notes before reuse.
- MLIT standard ferry/passenger route information format, Ver. 5.1.2 (published 2025-04-22, updated 2025-08-20): https://www.mlit.go.jp/maritime/maritime_tk3_000100.html
  - This is a data interchange standard for route operators, not itself a nationwide route geometry dataset.
- MLIT National Land Numerical Information, regular passenger routes (N09): https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N09.html
  - The available dataset is from 2012 and is marked non-commercial. It is not selected for the current app route.
- MLIT National Land Numerical Information, port-to-port maritime routes (S10a): https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-S10a-v1_2.html
  - This dataset is old (latest listed source year 2016) and its port-to-port line may represent a simplified connection, not the vessel's actual navigated track. It must not be used as an exact ship path without independent verification.

### Additional route-line candidate source reviewed

A public Japan ferry-map repository was reviewed as a possible geometry index:
- https://github.com/kametaro7/japan-ferry-map
- Its route records contain operator/source URLs, port coordinates, encoded route lines, and a `gsrc` field.
- Its README states that the line shapes are derived from OpenStreetMap ferry ways/relations where available, with other fallback methods (manual via-points, sea-route estimation, and straight segments).
- Therefore, only records explicitly marked `gsrc: "osm"` are eligible for further candidate review. Records marked `partial`, `approx`, `straight`, or `none` must be rejected.
- Even an OSM-derived ferry line is a mapped route representation, not an AIS track or proof of the vessel's exact navigated path. It may be used only as a candidate geometry after the operator's current route, port order, and service status are checked against official sources.
- The source repository attributes its line geometry and some port positions to OpenStreetMap contributors under ODbL. Any extracted or adapted OSM-derived geometry must retain attribution and comply with ODbL, including share-alike obligations for a derivative database. Do not copy the whole third-party route dataset into this project without a separate license review.
- The route-map project reports its own data snapshot as 2026-09; this is not a substitute for checking current service status.

The MLIT standard ferry/passenger format explicitly defines `shapes.txt` as the coordinates used to draw the actual navigated sea route and documents GeoJSON export. This is the preferred source when an operator can provide its shape data. A mapped OSM line is a secondary candidate, not equivalent to operator-provided shape data.

### Candidate extraction tool

`scripts/extract-osm-ferry-candidates.mjs` reads an externally downloaded `data/routes.js` from the ferry-map repository and extracts only candidate lines. It:
- accepts only `gsrc: "osm"`, domestic sea routes, active `longferry` / `ferry` / `passenger` services, non-loop routes, Japan-bounded ports, and routes with an HTTPS operator/source URL;
- rejects approximate, partial, straight, missing, suspended, sightseeing, waterbus, and international records;
- converts the source's precision-5 polylines to precision-6 for later review;
- labels every result `candidate_only_not_verified` and records ODbL attribution/licensing.

Run it with an external copy of the source file:
```sh
node scripts/extract-osm-ferry-candidates.mjs /path/to/routes.js /tmp/motion-ship-candidates-odbl.json
```
The generated JSON is ODbL-derived research material. Keep it outside the application repository and normal app data bundle until attribution and share-alike obligations have been reviewed. The extracted geometry is not an approved ship leg and must not be used directly in the game.

For the source snapshot updated 2026-09-13, the filters selected 301 of 585 route records (20 long-distance ferry, 149 ferry, 132 passenger). This is a candidate count, not a count of verified or usable crossings. The data must be refreshed and each candidate checked against its operator before use.

### Operator GTFS shape validation gate

`scripts/validate-maritime-gtfs-shapes.py` validates an operator-supplied standard-format ZIP as research input only. It checks:
- required `shapes.txt` fields and strictly increasing point sequence per shape;
- Japan-area coordinate bounds and at least two points per shape;
- non-empty `trips.txt.shape_id` references against available shapes;
- the first and last shape coordinates against the first and last scheduled stops in `stop_times.txt`, using `stops.txt` coordinates.

The terminal coordinate check uses a 0.5 km screening tolerance to allow for differences between a port's reference point and the actual berth/terminal coordinate. This is only a screening threshold, not proof that the geometry follows the vessel's true navigated track. Every route still requires manual review of operator evidence, stop order, current service status, data license, and geometry provenance.

Run the validator with:
```sh
python scripts/validate-maritime-gtfs-shapes.py /path/to/operator-feed.zip
```
The report contains counts and measured geometry length, but does not emit route coordinates. It never writes to the application manifest. Tests run in `.github/workflows/national-route-checks.yml`.

### Route networks confirmed for research

The following official pages confirm service networks or stops. They are evidence that a service exists, **not** proof that an exact ship track geometry has been obtained:

- Kagoshima prefecture ship routes (Mishima, Toshima, Tanegashima, Yakushima, Amami/Okinawa, Setouchi, Koshikijima, Nagashima): https://www.pref.kagoshima.jp/ac08/pr/gaiyou/kotu/ship.html
- Oki Kisen official timetable (Sakai-minato/Shichirui, Chibu, Nishinoshima, Ama, Okinoshima; includes inter-island connections): https://www.oki-kisen.co.jp/timetable/
- Tokyo island access guide (Izu Islands, Ogasawara): https://www.islandaccess.metro.tokyo.lg.jp/faq/101/
- MLIT maritime passenger/ferry operator information: https://www.mlit.go.jp/maritime/bosai_shipslink.html

## Current status

`route-catalog.json` is a research ledger only. Its confirmed service networks are not yet routable because exact, licensed, sufficiently detailed route geometries have not been imported and checked. Do not label a schematic port-to-port segment as the actual vessel track. A straight port-to-port segment is permitted only under the explicit schematic fallback policy above, for a verified active ferry crossing with an authoritative duration source. Do not use it for an unverified connection, a road segment, or an air route.

For each candidate crossing, review:
1. The service is currently operating and serves the required ports in the needed direction.
2. The route geometry comes from the operator or an authoritative, reusable geospatial source.
3. The geometry follows the published service path and uses Japan-bounded coordinates.
4. Its measured length is plausible against the operator's published distance or timetable.
5. The exact source URL, access date, license, and any route restrictions are recorded.

If detailed geometry cannot pass these checks but the ferry service, terminal pair, direction, and official duration are verified, the segment may use the explicitly labeled schematic fallback. If the service, terminals, direction, or duration cannot be verified, leave that municipality/route segment unresolved rather than fabricating a connection.

### Port matching and source-link triage

The research workflow adds:
- `scripts/match-ferry-ports-to-municipalities.py`: exact MLIT N03 polygon matches plus up to three nearby municipality candidates within an approximate 5 km screening radius. Nearby candidates are never assigned automatically.
- `scripts/check-ferry-operator-sources.py`: checks candidate source URL reachability and whether route/port labels appear in fetched page text. These URLs originate in the third-party candidate dataset; a reachable page or text match is not proof that the URL is an official operator source or that the service is currently operating.
- `scripts/analyze-ferry-road-component-bridges.py`: estimates whether exact-only and exact-plus-nearby port candidates could connect disconnected road components. It uses port order only; it does not use ferry geometry or create routable ship legs.

Latest research snapshot (2026-12-17):
- 301 ferry route candidates and 650 unique ports.
- 297 ports fall inside an MLIT municipality polygon; 334 additional ports have nearby municipality candidates; 19 remain unresolved.
- 234 municipalities appear among exact or nearby candidate matches.
- Of 446 unique source URLs, 411 returned HTTP 2xx in the latest sanitized triage; 35 could not be fetched successfully. 280 of 301 candidate routes had at least one reachable source page, and 222 had at least one port-name text match.
- These are screening statistics only. None of the 301 candidates is automatically approved by this workflow.

All reports are uploaded as short-lived research artifacts (7-day retention), not committed to the app bundle. URLs in the sanitized source report omit query strings and fragments. ODbL-derived port/candidate data remains research-only pending license review.

### Road-component bridge analysis

The existing road-only draft has 67 disconnected components. Candidate ferry endpoints suggest:
- Exact-polygon-only matches: 18 candidate routes contain cross-component links, producing 20 possible adjacent-port links and a theoretical reduction from 67 to 56 components.
- Exact plus nearby candidates: 110 candidate routes contain possible cross-component links, producing 266 possible adjacent-port links and a theoretical reduction from 67 to 29 components.

These reductions are graph-theory scenarios, not a connected route. The nearby-only edges are especially uncertain; all candidate services, directions, port assignments, and route geometries still require review. Do not interpret these figures as verified connections or use them to build the live route.



## Terminal evidence and v2 build pipeline

The terminal candidate registry, GTFS feed catalog, road-only port connector builder, GTFS importer, and strict v2 final gate are documented in [PIPELINE.md](./PIPELINE.md). Run `node scripts/terminal-route-pipeline.mjs validate-registry` to inspect terminal evidence; `--strict` intentionally fails until every terminal has verified coordinates and reuse terms. The pipeline does not activate a route or deploy to production.
