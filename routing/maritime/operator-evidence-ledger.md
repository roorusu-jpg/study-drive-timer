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

## Additional official route-network checks (2026-12-18)

The Tokyo Metropolitan Government's UMISORA portal was rechecked on 2026-12-18. It lists current operator networks for the Izu and Ogasawara islands, including Tokai Kisen services to Oshima, Toshima, Niijima, Shikinejima, Kozushima, Miyakejima, Mikurashima, and Hachijojima; Shinshin Kisen services from Shimoda to Toshima, Niijima, Shikinejima, and Kozushima; Ferryboat Nishiki between Niijima and Shikinejima; Izu Shoto Kaihatsu between Hachijojima and Aogashima; Ogasawara Kaiun to Chichijima; and Izu Shoto Kaihatsu to Hahajima. Sources: https://www.islandaccess.metro.tokyo.lg.jp/en/ and https://www.islandaccess.metro.tokyo.lg.jp/en/faq/101/ . This establishes operator-network candidates only; it does not yet validate a specific ordered municipality-to-municipality leg, berth coordinate, timetable duration, or a redistributable ship track.

Shikoku Kisen's official route page was also checked. It publishes route/timetable/boarding-area information for Uno–Naoshima, Takamatsu–Naoshima, and the Miyanoura (Naoshima)–Ieura (Teshima)–Inujima service. Source: https://shikokukisen.com/en-routes/ . These are service candidates only; verify terminal-to-municipality assignment and current sailing direction before using them in the route manifest.

No ferry geometry or schematic port chord was integrated by this research update. Keep all candidates research-only until terminal coordinates, exact stop order, current operating status, scheduled duration, and geometry licensing are independently validated.

## Road-draft unresolved-transfer inventory (run 50183768904)

The completed road-only Directions build produced 75 unresolved adjacent transfers. The following prefecture-code prefix counts are a triage aid only (prefixes are the first two digits of the municipality code); they are not evidence that every pair is a ferry connection:

| Prefecture code | Unresolved pairs |
|---|---:|
| 47 | 17 |
| 46 | 10 |
| 01 | 10 |
| 13 | 9 |
| 42 | 6 |
| 32 | 6 |
| 15 | 4 |
| 37 | 3 |
| 38, 44, 34, 33 | 2 each |
| 45, 02 | 1 each |

The Tokyo sequence in the draft includes 13209→13364→13363→13361→13381→13382→13401→13402→13421. The official Tokyo UMISORA sources above establish operator networks for several of these island municipalities, but the exact ordered sequence must be checked against each day's current sailing pattern and the correct terminal. Do not infer that a direct sailing exists between every adjacent pair merely because both islands appear on an operator network.

The remaining 75 pairs are not all ferry legs. Some may be missing road connections, geographic data/snap problems, islands with no regular public ferry connection, or a route-order artifact. Each pair must be classified independently before it is added to the game. No new sea edge or straight-line chord is approved by this inventory.


## First pair-by-pair review: Tokyo and Hokkaido (2026-12-18)

This review uses the unresolved pair endpoints in `national-routed-legs-draft.json`, the MLIT administrative-code list, and operator-network evidence above. It is a route-order diagnosis, not approval to insert any sea edge.

### Tokyo island chain

| Draft pair | Municipality identity | Review |
| --- | --- | --- |
| 13209→13364 | Machida City → Kozushima Village | **Route-order artifact.** Machida is inland; this is not a direct ferry leg. The route must first reach a verified Tokyo/Shimoda port by road. |
| 13364→13363→13361 | Kozushima → Niijima → Oshima | **Stop-order mismatch.** The Tokyo UMISORA/Tokai Kisen network includes these islands, but the draft runs in reverse relative to the commonly published Takeshiba outbound sequence and skips Toshima (13362). Do not assume a direct call pattern without the sailing-date timetable. |
| 13361→13381→13382 | Oshima → Miyakejima → Mikurashima | **Needs timetable/port validation.** Both island groups appear in Tokai Kisen's network, but the exact sailing and stop order must be checked. |
| 13401→13402 | Hachijojima → Aogashima | **Supported service candidate.** UMISORA lists Izu Shoto Kaihatsu for Hachijojima–Aogashima. Exact terminal, operating day, and duration still required. |
| 13402→13421 | Aogashima → Ogasawara Village | **Route-order artifact.** The operator network evidence lists Aogashima service separately from the Ogasawara Kaiun Tokyo–Chichijima service; it does not establish an Aogashima–Ogasawara sailing. |
| 13421→14203 | Ogasawara Village → Hiratsuka City | **Route-order artifact.** The verified Ogasawara service is Tokyo Takeshiba–Chichijima, not a direct crossing to Hiratsuka. The itinerary must return to the Tokyo terminal before continuing by road. |

The official MLIT code list identifies 13361 as Oshima, 13362 as Toshima, 13363 as Niijima, 13364 as Kozushima, 13381 as Miyake, 13382 as Mikurashima, 13401 as Hachijo, 13402 as Aogashima, and 13421 as Ogasawara. Source: https://nlftp.mlit.go.jp/ksj/jpgis/codelist/AdminAreaCd.html . The code list is used here only to resolve municipality names; operator sources remain the authority for ferry service.

### Hokkaido / northern Honshu sample

| Draft pair | Municipality identity | Review |
| --- | --- | --- |
| 01516→01517 | Toyotomi Town → Rebun Town | **Not a direct municipality-to-municipality ferry.** Rebun access is via Wakkanai Port; add a road leg to the port and verify the current Wakkanai–Rebun timetable. |
| 01517→01518 | Rebun Town → Rishiri Town | **Potential island-to-island service, timetable-dependent.** Do not assume every sailing calls both islands or that the route direction matches this order. |
| 01519→01214 | Rishirifuji Town → Wakkanai City | **Ferry-service candidate.** Rishiri access is via Oshidomari Port and Wakkanai; terminal coordinates and current sailing duration still need verification. |
| 01361→01367 | Esashi Town → Okushiri Town | **Ferry-service candidate.** This is consistent with the Esashi–Okushiri service corridor; validate the current operator timetable and exact port pair before adding. |
| 01367→01362 | Okushiri Town → Kaminokuni Town | **Route-order artifact.** The Esashi–Okushiri service does not by itself establish an Okushiri–Kaminokuni direct sailing. Return to the mainland terminal and continue by road unless another current operator source proves otherwise. |
| 02446→01216→01202→01484 | Hashikami Town → Ashibetsu City → Hakodate City → Haboro Town | **Likely route-order artifact / road graph issue.** These are not a single ferry chain. The direct Hashikami→Ashibetsu and Hakodate→Haboro jumps should be rebuilt as road-connected legs; do not fill them with sea chords. |
| 01696→01697→01695→01699→03201 | Hokkaido code sequence → Morioka City | **Unresolved identity and geography check required.** The current public code-list page does not return these exact code strings in the same format. Keep all these edges blocked until the 2026 N03 feature records are matched exactly; no ferry assignment is made. |

The Hokkaido code examples above are not all ferry legs. The route-order builder is currently connecting municipality representative points across disconnected road components, which can produce nonsensical direct jumps even where a real ferry exists nearby. The next correction should model **road-to-port → scheduled ship service → port-to-road** as separate legs, rather than connecting municipality centroids directly.

### Decision

- Confirmed from this pass: the Tokyo island chain contains several **route-order errors**, not simply missing ferry geometry.
- Candidate services to investigate next: Wakkanai–Rebun/Rishiri and Esashi–Okushiri; exact current timetable and terminal evidence still required.
- Blocked: all unidentified Hokkaido code endpoints and all unverified transfers.
- No ferry geometry, schematic chord, or production route data was added by this review.
