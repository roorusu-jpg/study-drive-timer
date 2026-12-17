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
- The archive download was attempted during this research pass but could not be retrieved in the current environment. Therefore `shapes.txt` contents, geometry point count, endpoint alignment, and measured length have **not** been inspected or validated by this project.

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
