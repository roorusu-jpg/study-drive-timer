# MOTION National Road Route Rebuild

## Goal
Replace only the driving/route engine while preserving the existing MOTION features and player data.

## Features to preserve
- Manual study-time reports
- Study analytics and charts
- Car catalog/equipped car, aura, nameplate
- Exchange shop and collection
- Rankings
- How-to guide
- Community audio
- Car speed setting

## New driving rules
- One fixed nationwide route, shared by all players.
- Start at Tokyo Station.
- Visit every municipality in Japan in a deterministic order.
- Return to Tokyo Station and repeat.
- Use routable road geometry for every land leg; never animate along a straight chord as a road.
- Use an explicitly identified ferry/sea leg only for disconnected islands; label it separately.
- Award 1 point per 1 km actually travelled on the route. Persist fractional distance so sub-kilometre progress carries forward.
- Vehicle speed controls travel speed, not distance earned per elapsed study minute.

## Architecture principles
1. Keep the current production `main` branch untouched during the rebuild.
2. Build the replacement in a separate route module and integrate behind a feature flag only after validation.
3. Preserve existing localStorage keys, Neon tables, user/session IDs, and existing records. No reset, destructive migration, or overwrite of player data.
4. Use a canonical municipality dataset with stable IDs and a versioned route manifest.
5. Precompute/validate route legs in batches. Do not make ~1,700 sequential live public routing requests in a browser session.
6. Each road leg must contain a decoded road polyline and distance; reject missing/invalid geometry.
7. Keep route progress as (route version, leg index, distance along leg), allowing safe resume and future route-version migration.
8. Award points idempotently from newly completed route distance; avoid duplicate rewards after reload/retry.

## Validation gates
- Municipality manifest has no duplicate or missing municipality IDs.
- Each land leg has valid road geometry and plausible distance.
- Island/ferry legs are explicitly classified, not inferred solely from a long straight-line distance.
- Simulated vehicle position stays on the decoded polyline.
- Fractional kilometre remainder survives pause/reload.
- Existing feature/data smoke tests pass before enabling the new engine.
- Production deployment only after user-visible test confirmation.

## Current implementation notes
The current frontend is a large React component in `src/App.jsx`; API routing is in `server/server.js`. The current Valhalla proxy globally rate-limits requests to at least 1.1 seconds and caches results. This makes live sequential routing of the full nationwide itinerary unsuitable; a precomputed, validated route manifest or a dedicated routing data pipeline is required.

## Verified source research (2026-12-11)
- Municipality boundaries: use the official MLIT National Land Numerical Information N03 2026 administrative-area dataset. Its reference date is 2026-01-01 and the nationwide GML ZIP is 765.94 MB. It includes prefecture, county, municipality, designated-city ward names, and local-government codes. Use official municipality codes as stable IDs; do not treat administrative subregions or designated-city wards as ordinary municipalities without an explicit product decision.
- Road graph source: Geofabrik Japan OpenStreetMap PBF is about 2.4 GB. It is raw OSM data, not a ready-to-query routing service. Also evaluate the official MLIT road GIS dataset announced in 2026; compare coverage, update date, road access attributes, and licensing against OSM before choosing the routing graph.
- Routing deployment implication: the existing public Valhalla proxy throttles upstream requests globally to one per 1.1 seconds. Sequentially generating every municipality leg through this endpoint would take too long and would overload a public demo. A dedicated, appropriately sized routing backend or a validated precomputed manifest is needed.
- Candidate routing tiles research: Queria publishes Japan routing PMTiles (~2.1 GB), but its published description focuses on isochrone/reachability calculations. Do not assume it supplies turn-by-turn route geometry until its spec/API is verified.
- Attribution: preserve OpenStreetMap contributors attribution and comply with ODbL; preserve the MLIT source attribution and its dataset terms.

## Transfer-gap review tooling (2026-12-18)
- The non-playable review bundle now classifies unresolved municipality-to-municipality edges by the first two digits of the official five-digit municipality code: same-prefecture, cross-prefecture, or unknown.
- This classification is only a triage aid. A same-prefecture edge is not automatically a ferry, and a cross-prefecture edge is not automatically a sea crossing.
- The 75-gap geometry artifact generated before the latest 47-prefecture itinerary is stale for inter-prefecture edges. Its same-prefecture gaps are useful screening clues only; regenerate the road geometry against the new order before approving any transfer.
- The route review bundle remains `research_only` and `playable: false` until every edge has verified road geometry or a validated terminal-based ship leg.

## Next engineering phase
1. Acquire and process the official 2026 N03 source outside the browser; derive one canonical record per municipality code, retaining source metadata and explicitly handling Tokyo special wards and designated-city wards.
2. Build a routable graph from a selected licensed road dataset. The route order must be based on graph reachability, not geographic nearest-neighbour straight-line distance.
3. For each municipality, snap a representative visit point to a legal, drivable road edge inside its polygon. Reject points that cannot be snapped within a configured tolerance.
4. Construct a deterministic nationwide visit order over connected road components. Disconnected islands must be joined only by explicitly modeled ferry legs with documented terminals/route metadata; never infer ferry from distance alone.
5. Precompute route legs against a dedicated routing engine. Store full road geometry, route distance, source dataset version, and validation status in a versioned manifest.
6. Run coverage and geometry validation before shipping the manifest. The frontend consumes the manifest and interpolates positions along its geometry; it does not decide route order or invent fallback lines.
7. Integrate the new engine behind a feature flag only after a test account has completed a representative mainland loop and an island/ferry case.

## Implemented on rebuild branch (not production)
- Added an isolated route-engine module with polyline distance measurement, position interpolation, route-manifest validation, explicit road/ferry leg typing, and kilometre remainder accounting.
- Added Node test coverage and an npm test script for those route-engine primitives.
- Changed drive-point accounting to use the same road-distance progress value used to move the car on the displayed route. One point is granted per completed kilometre; the remaining metres are saved separately in `sd_drive_point_remainder_meters`. The previous seconds-based point remainder is retained in existing saved data for backward compatibility, but is no longer used for new awards.
- Disabled the old nearest-centroid municipality itinerary in the rebuild branch. It was only an ordering heuristic, not a road-network route. The national-drive start remains unavailable until a complete validated road/ferry manifest is supplied.
- Added a GitHub Actions workflow intended to run `npm ci`, `npm test`, and `npm run build` on this branch. No workflow run or successful build has been observed yet, so validation is still pending.
- No production branch, Render service, or user database has been changed.

## Manifest assembly pipeline
The route engine's manifest contract explicitly represents the Tokyo Station start/end anchor. For N municipalities, the manifest must contain N+1 legs:
- Tokyo Station -> first municipality
- municipality -> next municipality for every adjacent pair
- final municipality -> Tokyo Station

The validator rejects a missing return leg, a changed visit order, missing road geometry, implausible geometry/distance mismatch, and ferry legs without an explicit ferry route ID.

The new `scripts/build-national-route-manifest.js` assembles:
- `municipalities.json`: `{ "sourceVersion": "...", "municipalities": [{ "id": "official-local-government-code", "name": "...", "prefectureCode": "..." }] }`
- `routed-legs.json`: `{ "routeVersion": "...", "roadDatasetVersion": "...", "startLocation": { "id": "TOKYO_STATION", "name": "東京駅", "lat": 35.6812, "lon": 139.7671 }, "orderedMunicipalityIds": ["..."], "legs": [{ "fromMunicipalityId": "...", "toMunicipalityId": "...", "transport": "road", "distanceMeters": 1234, "geometry": [{ "lat": 35.0, "lon": 139.0 }, { "lat": 35.1, "lon": 139.1 }] }] }`
- Output: compact validated JSON manifest suitable for hosting as a static versioned asset.

Example command:
`npm run build:national-route -- data/municipalities.json data/routed-legs.json public/data/national-route.json`

Important: this is a strict assembly/validation stage, not a route finder. It will not manufacture missing route geometry or guess ferry crossings. A routing backend still needs to generate and verify the routed legs from a road graph. The canonical catalog must be checked against MLIT N03 and the current official local-government code list, including a documented policy for Tokyo special wards and designated-city wards.

## Official N03 municipality extraction
The official N03 attribute definitions distinguish `N03_004` (municipalities and Tokyo special wards) from `N03_005` (administrative wards inside designated cities). The extractor therefore creates municipality records from `N03_004` + the five-digit `N03_007` code and does not create separate municipality stops from `N03_005`. This preserves Tokyo special wards while avoiding treating Osaka/Yokohama/etc. designated-city wards as independent municipalities.

Run:
`python3 scripts/extract-municipalities-from-n03.py N03-20260101_GML.zip data/municipalities.json`

The script streams GML feature members from the ZIP, deduplicates by official five-digit code, checks name consistency, and emits a prefecture/code-sorted catalog. It has not yet been run against the 765.94MB official ZIP in this environment; the resulting record count still needs to be checked against e-Stat's time-specific municipality list before routing.

Official references:
- MLIT N03 2026 dataset and its attributes/downloads: https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N03-2026.html
- e-Stat municipality code search and historical point-in-time lists: https://www.e-stat.go.jp/municipalities/cities
- Geofabrik Japan OSM PBF download and update information: https://download.geofabrik.de/asia/japan/

- Added `scripts/extract-municipalities-from-n03.py` to stream and deduplicate the official N03 GML ZIP by five-digit local-government code. Added a small fixture test proving Tokyo special wards remain included and designated-city wards do not become separate municipality stops.
- Added the fixture test to the rebuild GitHub Actions workflow. The workflow has not yet reported a run for the latest commit; treat tests/build as pending until GitHub reports a completed result.


## Local Valhalla road-graph pipeline (development branch)
- Added `routing/valhalla/docker-compose.yml` using the official scripted Valhalla container. It mounts local data persistently and binds port 8002 to loopback only; the nationwide PBF and graph tiles stay out of Git and out of Render frontend builds.
- Added `routing/valhalla/README.md` with a reproducible workflow for downloading a dated Geofabrik Japan PBF, building the graph locally, checking service health, preparing visit points, generating routed legs, and assembling the final manifest.
- Added `routing/valhalla/build-routed-legs.mjs`. It queries only the local Valhalla service using automobile costing, decodes returned polyline6 road geometry, measures distance from the geometry, and rejects missing routes or endpoint snaps beyond the configured tolerance. There is no straight-line fallback.
- The route generator supports explicit ferry records only when a route ID, positive distance, and evidence string are supplied. It does not infer a ferry when road routing fails.
- Added a Node syntax check for the route generator to `npm test`.
- This is the graph-building and leg-generation toolchain, not a completed nationwide route. It still needs a canonical visit-point file, an independently reviewed road-graph-based municipality order, explicit ferry records, a full graph build, and validation of the resulting nationwide manifest.
- No PBF, graph tiles, production branch, Render service, or player database has been changed. CI/build results remain pending until GitHub reports a run.


## Compact nationwide route delivery (development branch)

The road graph/PBF is a build-time-only dependency and is not shipped to clients. Routed land geometry is stored as encoded polyline6 (`geometryPolyline6`) rather than verbose arrays of latitude/longitude objects. The route engine decodes the active leg when measuring or interpolating a vehicle position.

After a complete manifest is built and validated, run:

`npm run pack:national-route -- public/data/national-route.json public/data/national-route 40`

The packer emits a small `index.json`, 40-leg JSON chunks, and gzip-compressed copies. `src/nationalRoute/loader.js` loads only the chunk for a requested leg, decompresses gzip in supported browsers, falls back to the plain JSON chunk, and maintains a three-chunk LRU cache. Municipality labels and the chunk directory remain in the small index; full road geometry is not loaded all at once.

This is a delivery/loader module, not yet connected to the existing driving UI. It is safe to integrate after a real nationwide manifest exists and passes the road/ferry acceptance checks. It does not change the current drive screen or production data.


## N03 extraction hardening (rebuild branch)

The official 2026 N03 extractor now removes each completed `gml:featureMember` from its parent XML element after processing. This avoids retaining thousands of empty XML nodes during the nationwide stream. The JSON catalog is written to a temporary file and atomically renamed only after extraction completes, so interrupted runs cannot leave a truncated catalog at the final path.

The emitted catalog preserves the MLIT attribution and CC BY 4.0 license metadata. The fixture test now processes both the Tokyo/designated-city example and a generated 3,000-member GML stream. The official MLIT page lists the 2026-01-01 nationwide GML ZIP at 765.94 MB and states that the dataset is CC BY 4.0; boundary areas marked as provisional/unsettled must be treated carefully when choosing visit points.

Official source: https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N03-2026.html


## Manual GitHub Actions extraction (development branch)

The workflow `.github/workflows/extract-national-municipalities.yml` adds a manual-only `workflow_dispatch` job. It downloads the official nationwide `N03-20260101_GML.zip` from the MLIT data host, checks the ZIP, runs the streaming extractor, validates five-digit unique municipality codes and the Tokyo Chiyoda special ward record, then uploads only the generated catalog and source ZIP SHA-256 file as a 14-day Actions artifact. The large source ZIP itself is not committed to Git and is not uploaded as an artifact.

To run it: open the repository's **Actions** tab, choose **Extract national municipalities**, select branch `rebuild/national-road-route`, and press **Run workflow**. After the run succeeds, download the artifact named `national-municipalities-mlit-n03-20260101`. GitHub Actions artifacts are retained temporarily; this workflow explicitly sets 14 days. The workflow is manual-only so normal code pushes do not repeatedly download the 765.94MB dataset.

This workflow is a data-extraction step only. It does not yet choose visit points, order municipalities, generate road geometry, or deploy anything to Render. The extracted municipality count must still be compared against the matching official local-government code list before it is accepted for route generation.

Official dataset page: https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N03-2026.html


## Nationwide catalog acceptance checks (rebuild branch)

Added `scripts/validate-municipality-catalog.py` as a reusable gate before route planning. It verifies five-digit unique codes, matching municipality counts, required source/license metadata, prefecture-code consistency, coverage of all 47 prefecture codes, and all 23 Tokyo special-ward codes (13101–13123). It emits a per-prefecture count report and first/last records for review. The manual extraction workflow now calls this validator before uploading its artifact.

The fixture test `scripts/test_municipality_catalog_validator.py` checks a complete synthetic 47-prefecture/23-ward catalog and confirms missing Tokyo wards and duplicate codes are rejected. The normal rebuild CI runs this fixture test too.

Important: these checks are structural acceptance gates, not a substitute for the later e-Stat point-in-time cross-check. The N03 extraction workflow must still be run against the official ZIP, and the resulting real catalog must be reviewed before generating visit points.


## Source URL audit (2026-12-17)
- Rechecked the official MLIT N03 2026 download catalog. The prefecture-specific GML archives use the `N03-20260101_<two-digit-prefecture-code>_GML.zip` naming pattern, matching the extraction workflow's per-prefecture URL construction.
- The official catalog also lists a nationwide GML archive (765.94 MB). The current workflow intentionally uses prefecture archives so it can process and validate smaller units independently.
- This URL-pattern audit does not prove that the extraction workflow completed. The generated catalog, boundary GeoJSON, and visit candidates still require a successful Actions run and artifact inspection before routing work proceeds.


## User-approved regional itinerary (2026-12-18)

The preferred high-level visit order is no longer the nearest-neighbour prefecture loop. Use this regional sequence:

1. Start at Tokyo Station and head to Chiba Prefecture.
2. Continue to Ibaraki.
3. Traverse Pacific-side Tohoku: Fukushima, Miyagi, Iwate, Aomori.
4. Visit Hokkaido.
5. Return from Hokkaido toward Aomori by a separately verified ferry connection.
6. Continue south along the Sea-of-Japan side, beginning with Akita, Yamagata, Niigata, Toyama, Ishikawa and Fukui.
7. Continue through Kinki: Shiga, Kyoto, Osaka, Nara, Wakayama and Hyogo.
8. Follow the San'in side south: Tottori, Shimane and Yamaguchi.
9. Continue through Hiroshima and Okayama, then visit Shikoku in the order Kagawa, Tokushima, Kochi and Ehime.
10. Continue through Kyushu: Oita, Miyazaki, Kagoshima, Okinawa, then Kumamoto, Nagasaki, Saga and Fukuoka. Okinawa is a ferry-only regional visit; the return to Kyushu must be represented by a separately verified ship transfer.
11. Finish the remaining central/Kanto prefectures in the order Mie, Aichi, Gifu, Nagano, Yamanashi, Shizuoka, Kanagawa, Tokyo, Saitama and Gunma, then Tochigi.

The rebuild script now encodes all 47 prefectures exactly once, using this full proposed sequence:
`12, 08, 07, 04, 03, 02, 01, 05, 06, 15, 16, 17, 18, 25, 26, 27, 29, 30, 28, 31, 32, 35, 34, 33, 37, 36, 39, 38, 44, 45, 46, 47, 43, 42, 41, 40, 24, 23, 21, 20, 19, 22, 14, 13, 11, 10, 09`.

This is a **regional visit-order proposal**, not proof of transport connectivity or an assertion that the route is geographically optimal. It is encoded as a deterministic itinerary so the route draft no longer falls back to an opaque nearest-neighbour order for western Japan. In particular, Hokkaido-to-Aomori, Okinawa access/return, Shikoku access, and every disconnected road component remain unresolved until exact terminals, operator service, direction, effective timetable and geometry/license evidence are approved. Do not invent a sea crossing or use a straight line for a road leg.

Tokyo Station remains the start anchor. The first municipality is now derived from the first Chiba block rather than hard-coded to Chiyoda; the Tokyo 23 wards remain in the national visit set and will be visited later in the itinerary.
