# Ferry operator evidence ledger (research only)

Updated: 2026-12-17

This ledger records candidate routes whose service existence and port sequence are supported by an operator-controlled or port-authority source checked on 2026-12-17. It is **not** approval to add the route to the game.

A route is not game-ready until all of the following are independently checked:
1. The service is currently operating for the relevant season and direction.
2. Every terminal coordinate is matched to the correct municipality and terminal entrance/berth.
3. The ordered stop sequence and direction match the operator's current route.
4. A navigated sea-path geometry is obtained from the operator/authority or another source with an approved license.
5. ODbL attribution/share-alike implications for candidate port coordinates and OSM geometry are resolved.

## Primary-source supported service candidates

| Candidate ID | Candidate route | Primary evidence | What the source supports |
| --- | --- | --- | --- |
| `01-silver-hachinohe-tomakomai` | Hachinohe–Tomakomai West | https://www.silverferry.jp/route_guide/index.html | Operator route page; daily four sailings listed. |
| `01-sunflower-oarai-tomakomai` | Oarai–Tomakomai West | https://oarai-port.jp/regular_route/ | Oarai port authority route page; Oarai–Tomakomai service and schedule information. |
| `01-snf-tsuruga-tomakomai` | Tsuruga–Tomakomai East direct | https://www.snf.jp/guide/time_schedule/ | Operator schedule page lists direct route; current sailing notices must be checked for disruptions. |
| `01-snf-maizuru-otaru` | Maizuru–Otaru | https://www.snf.jp/guide/time_schedule/ | Operator schedule page lists route and December 2026–March 2027 schedule period. |
| `02-oma-hakodate` | Oma–Hakodate | https://www.tsugarukaikyo.co.jp/global/en/ | Operator route page lists Hakodate–Oma. |
| `02-aomori-hakodate-tsugaru` | Aomori–Hakodate (Tsugaru Kaikyo) | https://www.tsugarukaikyo.co.jp/global/en/ | Operator route page lists Hakodate–Aomori. |
| `02-aomori-muroran` | Aomori–Muroran | https://www.tsugarukaikyo.co.jp/global/en/ | Operator route page lists Muroran–Aomori. |
| `03-tokyowan-ferry` | Kurihama–Kanaya | https://www.tokyowanferry.com/diagram/ | Operator's daily sailing page and schedule. |
| `08-oki-ferry-sakaiminato-dozen-saigo` | Sakaiminato–Kurii–Beppu–Hishiura–Saigo | https://www.oki-kisen.co.jp/download/dl-timetable/178 | Oki Kisen route and 2026 timetable information; car carriage is available on the main ferries. |
| `08-oki-ferry-shichirui-saigo-dozen` | Shichirui–Saigo–Hishiura–Beppu | https://www.oki-kisen.co.jp/download/dl-timetable/178 | Oki Kisen route and 2026 timetable information. |
| `10-kyuyu-karatsu-indoji` | Karatsu East–Iki (Indoji) | https://www.kyu-you.co.jp/whatsnew/detail/a2db69ad-17a9-4e83-9ae3-ffc28326510e | Operator's 2026-12-17 service notice states the route is scheduled to operate normally; current timetable linked from operator. |
| `10-ariake-taira-nagasu` | Taira–Nagasu | https://www.ariake-ferry.com/route/ | Operator route page and FY2026 schedule information. |

## Published GTFS feed leads (geometry not yet inspected)

The ODPT catalog currently returns 23 ferry-tagged GTFS/GTFS-JP datasets. This is a source-discovery result, not 23 verified ship geometries. Each feed must be downloaded, checked for `shapes.txt`, run through the validator, and reviewed for license, current service, route direction, and municipality endpoints.

### First feed lead: Sakurajima Ferry

- Dataset: https://ckan.odpt.org/ja/dataset/kagoshima_city_maritime_bureau_all_lines
- Resource: https://ckan.odpt.org/ja/dataset/kagoshima_city_maritime_bureau_all_lines/resource/3c182c68-5a19-4bc3-b916-cb2d0851ee9e
- Publisher: Kagoshima City Maritime Bureau.
- Catalog license: CC BY 4.0.
- Resource label: 2025-10-10 timetable version.
- ODPT catalog indicates feed access through the developer site after user registration. Do not assume the feed contents or `shapes.txt` are available until the archive is actually obtained and inspected.
- Operator announcement confirms that the city bureau published regular-route GTFS data through ODPT; the operator says the ferry connects Kagoshima Port and Sakurajima Port and carries vehicles. This is service evidence, not proof of a downloaded or validated geometry.
- The 2025-10-10 feed may be stale for the current date. Confirm the operator's current service and feed version before accepting it.
- The service's two ports are within Kagoshima City; it may be useful for testing ship-mode movement, but it is not automatically a cross-municipality bridge.

### Additional catalog leads

The ODPT ferry-tagged catalog also lists feeds associated with operators including Meimon Taiyo Ferry, Orange Ferry, Susaki City Ferry, Tokai Kisen, Hankyu Ferry, Uwajima Unyu, Suonada Ferry, Sanwa Shosen, Okushiri Island Ferry, Bingo Shosen, Taneyaku Kousokusen, Kyusho Ferry, Himeshima Village, A-Line Ferry, and others. These remain leads only; do not assume each feed includes shapes or has a license suitable for app redistribution.

## Not yet accepted

- Other exact-polygon candidates still need a current primary operator source review.
- A reachable source URL from the third-party candidate dataset is not proof that it is an official operator page.
- Port-name text matches are only search clues, not route validation.
- Nearby municipality candidates are not assignments and are excluded from this primary-source shortlist unless the terminal's actual jurisdiction is independently established.

## Geometry and integration status

- No ferry geometry from this ledger has been integrated into the application.
- The OSM-derived route lines remain research-only and require ODbL review.
- Do not use straight port-to-port chords, inferred lines, or the candidate graph edges as ship navigation geometry.
- The road/ferry component-bridge counts are theoretical connectivity scenarios, not a valid national route.
- Keep this ledger and all ODbL-derived research reports outside the production app bundle.


## Tokyo island ferry network: official evidence checked 2026-12-17

The Tokyo Metropolitan Government's UMISORA portal lists scheduled passenger-ship and jet-ship services for the Izu and Ogasawara islands. Its operator directory identifies the following ship operators and networks; helicopter and airplane services shown on the same portal are excluded from this ship-only route plan.

- Official operation portal (daily status and current-day times): https://www.islandaccess.metro.tokyo.lg.jp/traffic/
- Official operator directory: https://www.islandaccess.metro.tokyo.lg.jp/
- Tokai Kisen timetable: https://www.tokaikisen.co.jp/boarding/timetable/
- Ogasawara Kaiun timetable: https://ogasawarakaiun.co.jp/service/
- Ogasawara Kaiun crossing information: https://www.ogasawarakaiun.co.jp/english/guide/
- Izu Shoto Kaihatsu (Hachijojima–Aogashima and Chichijima–Hahajima services): https://www.izu-syotou.jp/

### Operator-supported ship links and timetable facts

| Ship link | Evidence / published time | Current route status |
| --- | --- | --- |
| Tokyo Takeshiba–Oshima Okata–Toshima Port | Tokai Kisen jetship timetable lists the Tokyo–Oshima call and Oshima–Toshima continuation; the 2026-12-17 UMISORA update shows 08:35 Tokyo, 10:30 Oshima, 10:59 Toshima. Oshima–Toshima is 29 minutes between the published arrival/departure sequence. | Service supported; terminal coordinates and route geometry still need independent verification. |
| Toshima–Niijima | UMISORA 2026-12-17 update shows Toshima 11:00 to Niijima Tobune (Wakago) 11:25. | Service supported; timetable is date/service-specific. |
| Niijima–Shikinejima | UMISORA lists the Niijima Village passenger boat, including 08:00–08:15 and other same-day sailings. | Service supported; both islands belong to Niijima Village, so this is not a municipality transition. |
| Shikinejima–Kozushima | UMISORA 2026-12-17 update shows 11:50 to 12:15 on the Tokai Kisen jetship. | Service supported; terminal coordinates and route geometry still need independent verification. |
| Miyakejima–Mikurashima–Hachijojima | UMISORA lists Tokai Kisen passenger ship service 3400: Miyakejima 05:10, Mikurashima 06:00, Hachijojima 08:55. | Service supported; verify the selected direction and effective timetable before use. |
| Hachijojima–Aogashima | Izu Shoto Kaihatsu's official route page lists the Aogashima Maru route at 81 km and about 3 hours; its December 2026 timetable gives 09:30–12:30 outbound and 12:50–15:50 or 13:30–16:30 return on scheduled operating days. Aogashima Village also identifies the Kuroshio-maru/Aogashima Maru ship service and notes weather-related cancellations. | Ship service and approximate crossing duration supported; the sailing calendar is not daily and is weather-sensitive. Use the selected timetable date and direction. |
| Tokyo Takeshiba–Chichijima (Futami Port) | Ogasawara Kaiun's official information states the voyage takes about 25.5 hours; its schedule lists 11:00 Tokyo departure and 11:00 Chichijima arrival on the following day. | Service and approximate duration supported; retain the effective timetable and verify the exact sailing date. |
| Chichijima (Futami Port)–Hahajima (Oki Port) | UMISORA and Izu Shoto Kaihatsu list the Hahajima Maru connection; the published example is 07:30–09:30 or 14:00–16:00 (2 hours). | Service supported; selected direction and timetable must be recorded. |

### Municipality and implementation boundary

- Toshima Village (13362) has no accepted road snap in the current road artifact, but the official ship network provides a possible ship-only visit via Toshima Port. Do not invent a road leg on the island.
- Ogasawara Village (13421) is a single-point road component in the current draft and can potentially be reached by the Tokyo–Chichijima and Chichijima–Hahajima ship network. It is not yet a validated route leg.
- Aogashima Village (13402) needs the Hachijojima–Aogashima ship schedule and verified terminal coordinates before it can be connected.
- These operator pages establish service evidence only. They do not provide approved reusable port coordinates or a vessel track for the app. The user-approved schematic port chord may be used only after the departure/arrival port coordinates and the exact current timetable are independently recorded.
- No Tokyo-island geometry or port coordinate has been imported into the app route bundle by this research note.
