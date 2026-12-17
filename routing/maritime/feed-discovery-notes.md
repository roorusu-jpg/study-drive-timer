# Maritime GTFS feed discovery notes

Updated: 2026-12-17

Research-only note. No feed geometry is imported into the app by this document.

## Confirmed public feed lead: Sakurajima Ferry

- Publisher/operator: Kagoshima City Maritime Bureau.
- ODPT dataset: https://ckan.odpt.org/ja/dataset/kagoshima_city_maritime_bureau_all_lines
- ODPT resource: https://ckan.odpt.org/ja/dataset/kagoshima_city_maritime_bureau_all_lines/resource/3c182c68-5a19-4bc3-b916-cb2d0851ee9e
- License shown in ODPT catalog: CC BY 4.0.
- Resource label: 2025-10-10 timetable version.
- Operator announcement: https://www.odpt.org/2025/06/19/press20250619_sakurajima/
- Mobility Database feed record: https://mobilitydatabase.org/feeds/gtfs/odpt-KagoshimaCityMaritimeBureau-AllLines
- Mobility Database archived ZIP observed in the feed page:
  https://files.mobilitydatabase.org/odpt-KagoshimaCityMaritimeBureau-AllLines/odpt-KagoshimaCityMaritimeBureau-AllLines-202608201901/odpt-KagoshimaCityMaritimeBureau-AllLines-202608201901.zip
- Mobility Database reports the feed has the GTFS Shapes feature, a service date range of 2025-10-01 through 2027-03-31, and an archived download dated 2026-08-20. It reports a 0.01 MB ZIP and 0.05 MB uncompressed size.
- Transitland records the current producer URL as:
  https://api-public.odpt.org/api/v4/files/odpt/KagoshimaCityMaritimeBureau/AllLines.zip?date=current
  The producer endpoint requires an ODPT consumer key according to the Transitland feed record; do not put a key in this repository.
- The first direct archive attempt in the local research environment failed. A later isolated GitHub Actions probe successfully downloaded and validated the feed on 2026-12-17; see the verified metrics in the section below.

## What this feed can and cannot prove

The ODPT catalog and operator announcement support the existence of the Sakurajima Ferry public GTFS feed and its CC BY 4.0 catalog license. The Mobility Database record reports Shapes support. These metadata do not substitute for inspecting the ZIP itself. Do not treat the feed as an accepted ship leg until the archive is obtained and:
1. `scripts/validate-maritime-gtfs-shapes.py` passes;
2. the shape geometry is manually compared with the operator's route information;
3. its route direction and terminal sequence are checked;
4. its geometry provenance and redistribution terms are recorded;
5. the resulting distance is plausible and independently reviewed.

This ferry connects Kagoshima Port and Sakurajima Port within Kagoshima City. It is a useful first test of ship-mode rendering and distance scoring, but it does not by itself connect two different municipalities in the national visit route.

## Wider discovery lead

The ODPT public catalog lists multiple ferry-tagged GTFS/GTFS-JP datasets:
https://ckan.odpt.org/ja/dataset/?res_format=GTFS%2FGTFS-JP&tags=%E3%83%95%E3%82%A7%E3%83%AA%E3%83%BC-ferry

The catalog count was inconsistent across observations (the search index reported 23; a live page showed 22 results on page 1 and 24 on page 2). Treat this as a discovery index, not a stable national feed count. The catalog includes leads such as Meimon Taiyo Ferry, Orange Ferry, Tokai Kisen, Uwajima Unyu, Hankyu Ferry, Sanwa Shosen, Okushiri Island Ferry, Bingo Shosen, Taneyaku Kousokusen, Kyusho Ferry, Himeshima Village, A-Line Ferry, Sakata Ferry Office, Haboro Enkai Ferry, and others.

Each feed needs individual review for download access, current service dates, Shapes availability, route geometry quality, license, and endpoint municipalities. Do not assume any listed feed contains usable route geometry until the ZIP itself is inspected.

## References

- MLIT standard ferry/passenger route format Ver. 5.1.2: https://www.mlit.go.jp/maritime/maritime_tk3_000100.html
- MLIT format description of `shapes.txt`: https://www.mlit.go.jp/maritime/content/001885898.pdf
- ODPT dataset catalog: https://ckan.odpt.org/ja/dataset/kagoshima_city_maritime_bureau_all_lines
- Mobility Database feed record and archive metadata: https://mobilitydatabase.org/feeds/gtfs/odpt-KagoshimaCityMaritimeBureau-AllLines
- Transitland feed metadata and producer authorization note: https://www.transit.land/data/feeds/f-kagoshimacitymaritimebureau~alllines~jp

## Integration status

Research only. No geometry, ship leg, route manifest, local storage, database, production service, or `main` branch was changed.

## Additional open feeds inspected: Susaki City and Kochi Prefectural Ferries

Both feeds were retrieved from their current public ODPT URLs on 2026-12-17. The catalog pages identify both as CC BY 4.0 and provide permanent current-feed URLs.

### Susaki City Ferry

- Dataset: https://ckan.odpt.org/ja/dataset/susaki_city_cityferry
- Current feed URL: https://api-public.odpt.org/api/v4/files/odpt/SusakiCity/Cityferry.zip?date=current
- Catalog license: CC BY 4.0.
- GTFS archive downloaded and ZIP integrity check passed.
- Shape validation: passed.
- Shape count: 8.
- Shape point count: 622.
- Trips checked: 54.
- Terminal endpoint checks: 54/54 passed, both endpoints within 500 m of the scheduled terminal stops.
- Sum of consecutive-point geometry lengths across all shapes: 89.640 km. This is an aggregate over shapes, not a single ferry crossing distance.

### Kochi Prefectural Ferry

- Dataset: https://ckan.odpt.org/ja/dataset/kochi_pref_prefferry
- Current feed URL: https://api-public.odpt.org/api/v4/files/odpt/KochiPref/prefferry.zip?date=current
- Catalog license: CC BY 4.0.
- GTFS archive downloaded and ZIP integrity check passed.
- Shape validation: passed.
- Shape count: 2.
- Shape point count: 24.
- Trips checked: 74.
- Terminal endpoint checks: 74/74 passed, both endpoints within 500 m of the scheduled terminal stops.
- Sum of consecutive-point geometry lengths across all shapes: 1.476 km. This is an aggregate over shapes, not a single ferry crossing distance.

### Workflow evidence

- Probe workflow run: https://github.com/roorusu-jpg/study-drive-timer/actions/runs/50075000486
- Both matrix jobs completed successfully.
- Redacted summary artifacts were retained for 3 days; raw GTFS archives and coordinate rows were not committed to the repository.

### Important interpretation

These results establish that the feeds are downloadable and their GTFS shape rows are structurally valid under the current validator, with trip shape endpoints close to scheduled terminal stops. They do **not** establish that the shapes are high-resolution AIS tracks, that the drawn geometry exactly matches a vessel's actual track, or that either feed provides a connection between two different municipalities in the national visit route. Municipal endpoint matching and route-by-route map review remain outstanding. Neither feed is approved for the game's ship-leg manifest yet.

## High-priority intermunicipality ferry leads

These leads are important because their published terminals are in different municipalities. They are **not** approved geometry and must not be inserted into the game's route manifest until the exact ordered route geometry is obtained, validated, and licensed.

### Himeshima Village Ferry: Himeshima Port ↔ Imi Port

- Official Himeshima Village access and service page: https://www.himeshima.jp/access/
- The village identifies Imi Port as being in Kunisaki City and says the Himeshima Ferry crosses between Imi Port and Himeshima Port; the published crossing time is about 20 minutes.
- This is a strong intermunicipality connection candidate: Himeshima Village ↔ Kunisaki City.
- ODPT dataset: https://ckan.odpt.org/dataset/himeshima_vill_all_lines
- Transitland feed record: https://www.transit.land/feeds/f-himeshimavill~alllines~jp
- The listed GTFS version is dated 2025-08-14 and its service period ended 2026-03-31. The ODPT catalog shows the Public Transportation Open Data Basic License and developer-site registration requirement.
- No current feed or shapes geometry has been obtained or validated by this project. Treat the historical GTFS as a lead only; confirm a current schedule/feed and its specific terms before use.

### Okushiri Island Ferry: Okushiri Port ↔ Esashi Port

- Official operator: https://heartlandferry.jp/
- Esashi Town's route and schedule information: https://esashi.town/access/info/esahi-okushiri/
- ODPT dataset: https://ckan.odpt.org/dataset/okushiri_island_ferry_okushiri_esashi_ferry_route
- The catalog describes a 2026 Okushiri–Esashi schedule and identifies the Public Transportation Open Data Basic License, with specific terms to review.
- The operator's published operational standard route diagram is available from its official site; it is an operational reference, not a vessel GPS track or a ready-to-use polyline.
- This is a strong intermunicipality connection candidate: Okushiri Town ↔ Esashi Town.
- No GTFS shapes geometry has been obtained or validated by this project. Do not digitize the diagram into a game route or use a straight line as a substitute.

### Selection and integration policy

- Prefer scheduled public transport links that genuinely connect different municipalities and are current.
- A route diagram, schedule, route listing, or terminal pair is evidence that a service exists; it is not by itself a verified route polyline.
- The official MLIT ferry format describes `shapes.txt` as the geometry used to draw the route the vessel navigates on the chart. Keep the source, license, ordered terminal pair, shape-point count, endpoint alignment, and independent geometry review with every accepted candidate.
- No cars are loaded onto ships in the game. The player changes to ship mode for the crossing and returns to car mode at the destination port.

## Follow-up license and current-feed review: Himeshima and Okushiri (2026-12-17)

### Okushiri Island Ferry

- The ODPT catalog currently lists a 2026 GTFS/GTFS-JP resource for the Okushiri–Esashi route:
  https://ckan.odpt.org/dataset/okushiri_island_ferry_okushiri_esashi_ferry_route/resource/f96ce088-80f8-4124-985c-08799ccd3490
- Transitland reports the feed's service period as 2026-01-01 through 2026-12-31, and says the current producer URL requires an ODPT `acl:consumerKey` query parameter:
  https://www.transit.land/data/feeds/f-okushiriislandferry~okushiri~esashi~ferry~route~jp
- The public metadata establishes a current-year schedule feed, but does not establish that the project has permission or credentials to retrieve it. No consumer key was requested, stored, or used, and no archive or shapes were downloaded in this review.
- License caution: the ODPT Public Transportation Open Data Basic License allows use in deliverables subject to its terms, but Article 8(4) generally prohibits publicly releasing or redistributing the data, copies, or reusable derivatives without prior written approval unless specific terms say otherwise. The catalog also instructs users to review provider-specific terms. Therefore, do not commit raw shapes, a reconstructable route polyline, or other reusable derivative to this public repository without written clearance or a clearly applicable exception.
- Status: promising intermunicipality service, but geometry and redistribution permission remain unverified. Not approved for the game manifest.

### Himeshima Village Ferry

- A currently discoverable Himeshima GTFS resource is listed in the Tokyo Public Transportation Open Data Challenge catalog:
  https://ckan-tokyochallenge.odpt.org/en/dataset/f_ferry_gtfs-village_himeshima_oita/resource/73a48665-f6ba-4cb9-8d2e-76434b326787
- That resource is labeled with the Tokyo Public Transportation Open Data Challenge API Use Permission Rules, not the ODPT Basic License/CC BY 4.0. The challenge developer site requires user registration and an issued API key to access open data:
  https://developer.odpt.org/
- The Challenge Limited License also generally prohibits publicly releasing, redistributing, or transmitting reusable copies or derivatives without prior written consent unless specific usage conditions provide otherwise:
  https://developer.odpt.org/challenge_license
- The catalog's existence does not prove that this project has an active entitlement, current service period, downloadable ZIP, or usable shapes. No credentials were requested, stored, or used, and no archive or shapes were downloaded in this review.
- Status: historical/currentness and geometry remain unverified; challenge-license access and redistribution conditions require review before any use. Not approved for the game manifest.

### License gate for ODPT feeds

- For any ODPT feed under the Public Transportation Open Data Basic License or Challenge Limited License, distinguish permission to use data in an application from permission to publish reusable copies or derivatives. A public application does not automatically grant permission to publish its source geometry in a public repository.
- Before integrating a route, record the exact catalog license, provider-specific terms, required attribution/update disclosures, access authorization, and whether the intended app delivery exposes reusable geometry. If the license position is unclear, keep the data research-only and seek written clarification from the Center.
- The developer guideline requires clear attribution that the data comes from the Center, a no-guarantee notice, and developer contact information; static data should be refreshed periodically and within one week after an update notice unless specific terms differ.

## Schematic ferry fallback policy (user decision, 2026-12-17)

For a confirmed active ferry crossing whose detailed geometry is unavailable because an API key is required or publication terms restrict reusable geometry, the project may use a straight segment between verified port coordinates as a schematic map representation. This is an explicit exception for verified ferry crossings only; it is not a fallback for road routing or speculative sea connections.

- Label the geometry as `schematic_port_chord`; never present it as the vessel's actual track.
- Keep `scheduledDurationSeconds` separate from geometric distance and derive it from the applicable official operator timetable.
- The game clock/arrival time uses the published duration, not a speed calculated from the straight-line length.
- Keep `distanceMeters` as the measured schematic segment length and identify it as approximate; it is not the actual nautical distance.
- Record the timetable URL, access date, service direction, and effective dates. If no authoritative duration is available, do not invent one or activate the crossing.
- This policy does not waive source-license restrictions for any copied feed content. Port coordinates and timetable facts must themselves be sourced and reusable under applicable terms.
