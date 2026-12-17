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
