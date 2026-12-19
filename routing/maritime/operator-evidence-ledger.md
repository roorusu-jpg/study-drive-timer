# Ferry operator evidence ledger (research only)

Updated: 2026-12-18

Additional official timetable check on 2026-12-18: Tsugaru Kaikyo Ferry's official Hakodate–Aomori page lists both directions and date-specific schedule notices; Marix Line's official timetable displays the Kagoshima–Amami–Okinawa terminal sequence. These confirm service candidates only, not game-ready ship geometry.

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

| `11-marix-kagoshima-amami-okinawa` | Kagoshima New Port–Naze–Kametoku–Wadomari–Yoron–Motobu–Naha | https://marixline.com/en/price_schedule/ and https://marixline.com/assets/library/286bb19c976cb5de3c14b193df05034c.pdf | The operator's 2026-11 to 2027-02 timetable shows both Kagoshima-to-Okinawa and Okinawa-to-Kagoshima terminal sequences with scheduled times; the operator states Amami–Okinawa sailings alternate between Marix Line and Maruei Ferry. Verify the actual operating company and sailing date. The PDF provides timetable/port-sequence evidence, not a redistributable ship track. |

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


## Second pair-by-pair review: Okinawa, Kagoshima, and Nagasaki (2026-12-18)

This review resolves municipality identities against the MLIT administrative-code list and compares the failed adjacent pairs with published operator/official travel-guide route networks. A municipality representative point is not a port: even a valid service still needs a road-to-terminal leg and a verified berth coordinate.

### Okinawa (17 unresolved pairs touching the 47xx code group)

| Draft pair | Municipality identity | Review |
| --- | --- | --- |
| 47353→47208 | Tokashiki Village → Urasoe City | **Not a direct ferry leg.** Tokashiki ferries use Tomari Port in Naha; the road-side endpoint should be the correct Naha terminal, not Urasoe's municipal representative point. |
| 47311→47315 | Onna Village → Ie Village | **Route-order artifact.** Ie Island service departs Motobu Port; Onna is not the mainland terminal. |
| 47315→47308 | Ie Village → Motobu Town | **Supported service candidate.** Ie Village's ferry connects Ie Port and Motobu Port. Validate the correct port endpoints and current timetable. |
| 47212→47354 | Tomigusuku City → Zamami Village | **Port-access correction required.** Zamami service departs Tomari Port in Naha; this is not a direct sailing from Tomigusuku. |
| 47354→47355 | Zamami Village → Aguni Village | **No direct route established.** Both have Naha-area services, but the sources do not show a regular direct island-to-island sailing; return to the appropriate Naha terminal before continuing. |
| 47355→47358 | Aguni Village → Kitadaito Village | **No direct route established.** These are separate Naha-area and Daito routes; do not draw a chord between them. |
| 47358→47356 | Kitadaito Village → Tonaki Village | **Route-order artifact.** No direct service found in the reviewed official route list. |
| 47356→47361 | Tonaki Village → Kumejima Town | **Supported service candidate.** The Kume Line lists Tonaki–Kumejima service. Confirm direction, timetable and the two terminal coordinates. |
| 47361→47360 | Kumejima Town → Izena Village | **No direct route established.** Izena service uses Unten Port; Kumejima service uses its own island port. No direct crossing was found in the reviewed source. |
| 47360→47359 | Izena Village → Iheya Village | **No direct route established.** Both services use Unten Port on Okinawa's main island, so a mainland port transfer/road leg is required unless an operator publishes a direct sailing. |
| 47359→47214 | Iheya Village → Miyakojima City | **Route-order artifact.** No regular direct ferry route established. |
| 47214→47375 | Miyakojima City → Tarama Village | **Supported service candidate.** The official Okinawa ferry guide lists Hirara Port–Tarama Port service. |
| 47375→47207 | Tarama Village → Ishigaki City | **No regular direct ferry established** in the reviewed source. Do not infer a direct link from geographic proximity. |
| 47207→47357 | Ishigaki City → Minamidaito Village | **Route-order artifact.** The reviewed route information does not show a direct service; Minamidaito's scheduled ship service is via Naha. |
| 47357→47381 | Minamidaito Village → Taketomi Town | **No direct route established.** Minamidaito and Yaeyama services are separate networks. |
| 47381→47382 | Taketomi Town → Yonaguni Town | **No direct regular ferry established.** Yaeyama ferry operators serve Taketomi from Ishigaki; Yonaguni is a separate long-distance service. |
| 47382→46505 | Yonaguni Town → Yakushima Town | **Route-order artifact.** No direct service; these are separate remote-island networks. |
Official route evidence: Okinawa's ferry guide lists Tokashiki/Zamami/Aka, Aguni, Daito, Ie, Iheya, Izena, Tonaki–Kumejima, Miyako–Tarama, and Ishigaki–Yaeyama services, and explicitly notes that there are no ferry routes between Okinawa Island and the Miyako/Ishigaki areas. Source: https://www.kotsu-okinawa.org/en/index_ferry.html . The official Okinawa tourism guide also lists Motobu–Ie, Unten–Iheya/Izena, and Miyako–Tarama: https://visitokinawajapan.com/plan-your-trip/getting-around-okinawa/ferries-between-islands/ .

### Kagoshima and southern island chain

| Draft pair | Municipality identity | Review |
| --- | --- | --- |
| 46505→46502 | Yakushima Town → Minamitane Town | **Supported service candidate.** Yakushima–Tanegashima service is listed by Yakushima Town and the Kagoshima travel guide. The exact sailing may call at different ports; use the current timetable. |
| 46213→46220 | Nishinoomote City → Minamisatsuma City | **Route-order artifact.** No direct ferry service between these municipalities is established. |
| 46201→46304 | Kagoshima City → Toshima Village | **Supported service candidate.** The official Kagoshima route list gives the Toshima route from Kagoshima via Kuchinoshima, Nakanoshima, Suwanosejima, Tairajima, Akusekijima, Kodakarajima and Takarajima. The actual terminal is Kagoshima Main Port South Pier, not the city representative point. |
| 46304→46303 | Toshima Village → Mishima Village | **Separate route systems / no direct leg established.** Kagoshima Prefecture lists the Mishima route (Takeshima–Iojima–Kuroshima) separately from the Toshima route. Return to Kagoshima and use the correct route unless an operator confirms a through sailing. |
| 46303→46529 | Mishima Village → Kikai Town | **Route-order artifact.** No direct service established in the reviewed operator/official route list. |
| 46529→46222 | Kikai Town → Amami City | **Supported service candidate.** Amami Kaiun's Kikai route includes Kikaijima (Wan Port) and Naze Port on Amami Oshima. Verify current sailing days and direction. |
| 46525→46531 | Setouchi Town → Amagi Town | **No direct service established.** These are different Amami islands; do not assume a direct crossing. |
| 46532→46533 | Isen Town → Wadomari Town | **Potential route-order/port issue.** The Kagoshima route's scheduled ports include Tokunoshima (Kametoku) and Okinoerabu (Wadomari), but Isen is not the named terminal municipality for Kametoku Port. This pair must be rebuilt using exact port jurisdictions rather than municipality centers. |
| 46533→43213 | Wadomari Town → Uki City | **Route-order artifact.** No direct service established; the Kagoshima–Amami–Okinawa route continues through Yoron and Okinawa, not Uki. |
| 46534→46535 | China Town → Yoron Town | **No direct route established.** The official route information marks the China Port call on the Kikai route as suspended; the regular Kagoshima route calls at Yoron separately. Do not connect these towns directly. |
| 46535→43213 | Yoron Town → Uki City | **Route-order artifact.** No direct service established; route should continue via Motobu/Naha or return through the verified scheduled port sequence. |

Official evidence: Kagoshima Prefecture's route list distinguishes the Mishima, Toshima, Tanegashima/Yakushima, Amami/Okinawa, and Setouchi routes: https://www.pref.kagoshima.jp/ac08/pr/gaiyou/kotu/ship.html . Yakushima Town lists the Yakushima–Kagoshima and Yakushima–Tanegashima services: https://www.town.yakushima.kagoshima.jp/soshiki/kanko_machizukuri/kankosushin/kankosite_English/568.html . The current Marix Line timetable shows the Kagoshima–Naze–Kametoku–Wadomari–Yoron–Motobu–Naha sequence: https://marixline.com/en/price_schedule/ . The current route guide notes the China Port call is suspended: https://ferry-bon-voyage.com/en/route/ .

### Nagasaki / Iki / Goto / Tsushima

| Draft pair | Municipality identity | Review |
| --- | --- | --- |
| 42208→42210 | Matsuura City → Iki City | **No direct service established.** Iki's published access routes are via Hakata/Karatsu; the route builder must not draw a Matsuura–Iki chord. |
| 42210→42383 | Iki City → Ojika Town | **No direct service established.** Iki and Ojika are served by different port networks; no direct scheduled sailing appears in the reviewed route lists. |
| 42383→42411 | Ojika Town → Shinkamigoto Town | **Potential service candidate, exact route not yet validated.** Sasebo–Kamigoto schedules include Ojika and Kamigoto-area ports, but the exact direction, call sequence and terminal pair need operator timetable confirmation. |
| 42411→42211 | Shinkamigoto Town → Goto City | **Service-network candidate.** Official Goto timetable information lists Kamigoto–Naru–Fukue routes; exact port-to-port sequence and current sailing day still need confirmation. |
| 42211→42209 | Goto City → Tsushima City | **No direct service established.** Tsushima access is via Hakata and Iki; Goto services are separate. Return to the mainland/verified hub before continuing. |
| 42209→40421 | Tsushima City → Fukuoka-area municipality | **Route-order artifact.** Tsushima's published ferry access is to Hakata Port; the route must use the actual Hakata terminal and a verified mainland road leg, not an arbitrary municipality endpoint. |

Official evidence: Nagasaki's official visitors' guide describes Hakata–Iki/Tsushima and Nagasaki/Sasebo–Goto/Kamigoto services: https://www.discover-nagasaki.com/en/featured-topics/islands . The official Goto timetable lists Nagasaki–Goto, Sasebo–Kamigoto, Hakata–Goto, and Kamigoto–Naru–Fukue routes with operators and port sequences: https://goto-go.jp/en/timetable/?from=nagasaki-port .

### Decision from this pass

- Several Okinawa pairs are valid ferry-service candidates, but many adjacent draft pairs are **not** actual direct sailings. The correct graph needs terminal-based transfer legs, not municipality-center chords.
- Kagoshima has distinct ferry networks (Mishima, Toshima, Yakushima/Tanegashima, Amami/Okinawa, Setouchi). The current draft incorrectly jumps between some of these networks.
- Nagasaki's Iki, Tsushima and Goto routes must be routed through their published mainland/island port hubs; only the exact operator-confirmed subroutes should become ship legs.
- No ferry geometry, schematic chord, timetable duration, or production route data was integrated by this review. All findings remain research-only pending terminal coordinate, seasonal timetable, duration and geometry-license checks.


## Third pair-by-pair review: Seto Inland Sea, Oki, and Niigata (2026-12-18)

This pass uses the unresolved-transfer coordinates and official municipality code/name listings. The MLIT 2026 N03 page defines the 5-digit national local-government code and confirms the 2026-01-01 reference date and CC BY 4.0 data license: https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N03-2026.html . The e-Stat code directory independently confirms the Kagawa/Ehime and Niigata code/name mappings: https://www.e-stat.go.jp/municipalities/cities/areacode?page=79 and https://www.e-stat.go.jp/municipalities/cities/areacode?page=41 .

### Kagawa / Ehime / Kochi / Miyazaki

| Draft pair | Municipality identity | Review |
| --- | --- | --- |
| 37206→37322 | Sanuki City → Tonosho Town | **Hub/road transfer required.** Tonosho is served from Takamatsu and several Honshu ports; no direct Sanuki–Tonosho sailing is established by the reviewed official route list. Reach the actual departure port by road. |
| 37324→37364 | Shodoshima Town → Naoshima Town | **No direct service established in reviewed sources.** Shodoshima's official access guide lists Takamatsu, Himeji, Shin-Okayama, Uno and Kobe routes; Naoshima's official guide lists Uno/Takamatsu routes. The itinerary should connect through a verified common mainland hub, not draw an island-to-island chord. |
| 38202→38356 | Imabari City → Kamijima Town | **Ferry candidate; exact port pair unresolved.** The municipality pair is geographically plausible, but Kamijima has multiple island terminals. Need the operator's current Imabari–Kamijima port sequence and terminal coordinates before accepting. |
| 37364→39205 | Naoshima Town → Tosa City | **Route-order artifact.** The reviewed Naoshima operator network connects Naoshima with Uno/Takamatsu and nearby Seto Inland Sea islands; no Naoshima–Tosa direct service was established. |
| 38356→45208 | Kamijima Town → Miyazaki City | **Route-order artifact.** No direct ferry service established. Rebuild through mainland road/port hubs. |
| 45431→47353 | Miyazaki municipality → Tokashiki Village | **Route-order artifact.** Tokashiki service uses Tomari Port in Naha; this long jump is not a direct sailing. Use a verified mainland road/port connection and the published Naha–Tokashiki service. |

Official Kagawa route sources list Takamatsu–Shodoshima, Uno–Teshima–Shodoshima, Uno/Takamatsu–Naoshima and other island services, but not the direct Sanuki–Tonosho or Shodoshima–Naoshima legs assumed by the draft: https://www.my-kagawa.jp/en/access and https://shodoshima.or.jp/en/access/?c=2 . Naoshima's official route page confirms Uno and Takamatsu connections: https://shikokukisen.com/en-routes/ . These are port-network sources, not proof of the draft municipality-centroid links.

### Oki Islands / Shimane

| Draft pair | Municipality identity | Review |
| --- | --- | --- |
| 32201→32527 | Matsue City → Oki municipality (code 32527) | **Candidate mainland-to-island ferry network; exact terminal sequence required.** Oki Kisen serves the Oki Islands from Shichirui and Sakaiminato, but the route must use the actual port and current timetable. |
| 32527→32526→32525 | Oki municipality → Nishinoshima Town → Chibu Village | **Potential intra-Oki service chain.** Oki Kisen's official timetable includes inter-island calls; verify that the specific sailing calls at these terminals in this exact direction and date. |
| 32525→32206 | Chibu Village → Yasugi City | **Route-order artifact.** The Oki service returns to Shichirui/Sakaiminato, not directly to the Yasugi municipal center. Use the verified mainland terminal and then road. |
| 34431→32203 | Osakikamijima Town → Hamada City | **Route-order artifact.** Osakikamijima is served by local Hiroshima-area ferry ports; no direct service to Hamada was established. |

Oki Kisen's official route/timetable source already recorded above supports the Sakaiminato/Shichirui–Oki network, but the exact sailing-by-sailing call order remains a required check before integration: https://www.oki-kisen.co.jp/download/dl-timetable/178 .

### Niigata / Sado / Awashima

| Draft pair | Municipality identity | Review |
| --- | --- | --- |
| 15342→15224 | Yahiko Village → Sado City | **Route-order artifact.** Sado Kisen uses Niigata Port or Naoetsu Port; no Yahiko–Sado direct ferry is established. |
| 15224→15307 | Sado City → Seiro Town | **Port-jurisdiction mismatch.** The Sado ferry arrives at Niigata Port in Niigata City, not Seiro Town. Replace the municipality-center edge with the verified Niigata terminal and a road leg. |
| 15307→15586 | Seiro Town → Awashimaura Village | **Route-order artifact.** Awashima Line departs Iwafune Port in Murakami City; Seiro is not the ferry terminal. |
| 15586→15212 | Awashimaura Village → Murakami City | **Supported service candidate.** Awashima Line connects Awashima and Iwafune Port (Murakami). Verify current operating dates, exact berth coordinates and timetable duration. |

Municipality code/name checks: 15342 is Yahiko Village, 15224 Sado City, 15307 Seiro Town, 15586 Awashimaura Village, and 15212 Murakami City. e-Stat's Niigata list includes the current adjacent codes and identifies Yahiko, Seiro, Sado and Murakami: https://www.e-stat.go.jp/municipalities/cities/areacode?page=41 . Awashima service candidate is the only direct pair in this sequence; confirm current operator information before assigning a ship leg.

### Correction to earlier review language

The earlier table's shorthand description of 37206→37322 and several other municipality-centroid jumps should not be read as a validated ferry itinerary. This pass clarifies that the road draft's unresolved edges are **connectivity failures between representative points**, not a list of actual port-to-port services. The route must be rebuilt around terminal nodes and ordered operator calls.

### Remaining blocked items

- The Hokkaido northern-territory code sequence (01696, 01697, 01695, 01699) remains blocked pending exact 2026 N03 code/name validation and current access policy. Do not infer a domestic ferry connection or draw sea chords.
- Several Okinawa/Kagoshima/Nagasaki pairs in the previous sections remain route-order corrections rather than accepted ship legs.
- No route duration has been invented, no schematic chord has been integrated, and no production app data has changed.

## Fourth pair-by-pair review: Tokyo Izu Islands timetable snapshot (2026-12-18)

This addendum checks the draft's Tokyo island sequence against the Tokyo Metropolitan Government UMISORA operation-status pages as displayed for 2026-12-18. It is a dated timetable observation, not a permanent service guarantee; seasonal schedules, weather and operating days must be checked again when producing the final route.

### Verified scheduled call chains

1. Tokai Kisen jetship 1220, outbound from Tokyo Takeshiba: the UMISORA snapshot lists the sequence Tokyo Takeshiba → Oshima → Toshima → Niijima → Shikinejima → Kozushima. The same-day operation-status listing gives intermediate calls from Oshima at 10:30, Toshima at 10:59, Niijima at 11:25, Shikinejima at 11:45, and Kozushima at 12:15. Source: https://www.islandaccess.metro.tokyo.lg.jp/traffic/ (2026-12-18 snapshot); route-network overview: https://www.islandaccess.metro.tokyo.lg.jp/en/ .
2. Tokai Kisen passenger ship 3400: the UMISORA snapshot lists Miyakejima 05:10 → Mikurashima 06:05 → Hachijojima 08:55. This supports the exact stop order Miyakejima → Mikurashima → Hachijojima for this sailing. Source: https://www.islandaccess.metro.tokyo.lg.jp/en/traffic/ (2026-12-18 snapshot).
3. Hachijojima → Aogashima: the same UMISORA snapshot lists an Izu Shoto Kaihatsu passenger ship departing Hachijojima at 09:30 and arriving Aogashima at 12:30. This is a dated scheduled-service candidate; verify the operating day and current schedule before use. Source: https://www.islandaccess.metro.tokyo.lg.jp/en/traffic/ (2026-12-18 snapshot).

### Reclassification of the current draft sequence

| Draft pair | Review after timetable check |
| --- | --- |
| 13209→13364 (Machida → Kozushima) | **Route-order artifact.** The ship terminal is not in Machida. Add a road leg to a verified departure port before any ship leg. |
| 13364→13363 (Kozushima → Niijima) | **Not validated in this direction by the 2026-12-18 snapshot.** The documented 1220 call order is Niijima before Kozushima after Oshima/Toshima. Reorder the island visits to match an actually published sailing, or verify a separate return sailing. |
| 13363→13361 (Niijima → Oshima) | **Not validated in this direction by the 2026-12-18 snapshot.** The documented 1220 outbound sequence calls at Oshima before Niijima. Do not assume the reverse order is available on the required day. |
| 13361→13381 (Oshima → Miyakejima) | **No direct sailing established by the reviewed operator network/timetable.** Oshima/Toshima/Niijima/Shikinejima/Kozushima and the Miyake/Mikurashima/Hachijojima service are separate published route groups. Plan a verified hub transfer, likely via Tokyo Takeshiba, rather than a direct chord. |
| 13381→13382→13401 (Miyakejima → Mikurashima → Hachijojima) | **Stop order supported** by the 3400 timetable snapshot. Still requires exact port coordinates, terminal-to-road access and a geometry/license decision. |
| 13401→13402 (Hachijojima → Aogashima) | **Scheduled service observed** on 2026-12-18 (09:30–12:30) via Izu Shoto Kaihatsu. Check service date, terminal coordinates and geometry licensing before manifest acceptance. |
| 13402→13421 (Aogashima → Ogasawara Village) | **Route-order artifact.** No direct service is established. Ogasawara Kaiun's published network is Tokyo Takeshiba–Chichijima; return to a verified Tokyo terminal before the Ogasawara leg. |

### Missing municipality and required route-order correction

- Municipality 13362 (Toshima Village / 利島村) is one of the three unresolved road-snap municipalities and is absent from the 1,724-ID road visit order. The 1220 scheduled call chain explicitly includes Toshima between Oshima and Niijima. The eventual 1,727-municipality manifest must add Toshima as a municipality-visit node reached through the verified Toshima Port, not silently omit it.
- The current draft groups the Izu island municipalities into one municipality-centroid chain. Replace this with terminal-based routing: road-to-port → scheduled ship calls → port-to-road. Where an island network requires returning to Tokyo Takeshiba, include that hub as an intermediate port node; do not invent a direct island-to-island sailing.
- 13421 (Ogasawara Village) remains a separate singleton segment in the road draft. Its ship access must use the published Tokyo Takeshiba–Chichijima service, with a separate return-to-Tokyo connection before continuing the national route.

### Acceptance status

- Confirmed stop-order evidence: 1220 (Oshima → Toshima → Niijima → Shikinejima → Kozushima); 3400 (Miyakejima → Mikurashima → Hachijojima); and a Hachijojima → Aogashima sailing observed in the dated UMISORA snapshot.
- Not accepted for the manifest: the current reverse-direction draft edges, Oshima → Miyakejima direct, Aogashima → Ogasawara direct, and all municipality-center-to-port shortcuts.
- No ferry geometry, schematic chord, or production route data was added. The dated arrival/departure times are evidence for these observed services only; they must not be extrapolated to other dates or directions.


## Fifth pair-by-pair review: Northern Hokkaido access and Oki route corrections (2026-12-18)

### Wakkanai / Rebun / Rishiri: service and seasonal direction confirmed

The 2026 Heart Land Ferry timetable (valid January 1–December 31, 2026) publishes the following routes and durations:
- Wakkanai ↔ Kafuka (Rebun): 1 hour 55 minutes each way in the December timetable period.
- Wakkanai ↔ Oshidomari (Rishiri): 1 hour 40 minutes each way in the December timetable period.
- Oshidomari (Rishiri) ↔ Kafuka (Rebun): 45 minutes; the December timetable shows a limited daily sailing pair.
Official sources: https://heartlandferry.jp/english/ and https://heartlandferry.jp/english/e-esashi-time/ .

The December 1–31 timetable snapshot lists Wakkanai→Kafuka 06:35–08:30 and 14:10–16:05; Kafuka→Oshidomari 16:25–17:10; and Oshidomari→Wakkanai 17:30–19:10. This demonstrates that the draft's Rebun→Rishiri→Wakkanai sequence has a published same-day connection on the dated timetable, subject to the operator's daily operating notice and any disruption. It does **not** make Toyotomi→Rebun a direct ferry: the route must first use a road leg from Toyotomi to Wakkanai Port.

| Draft pair | Municipality identity | Review |
| --- | --- | --- |
| 01516→01517 | Toyotomi Town → Rebun Town | **Port-access correction.** Road from Toyotomi to Wakkanai Port, then ship Wakkanai→Kafuka (Rebun). Do not draw a direct municipality-centroid chord. |
| 01517→01518 | Rebun Town → Rishiri Town | **Scheduled ship candidate.** Kafuka→Oshidomari, 45 minutes in the December 2026 timetable; verify the exact sailing date and port access. |
| 01519→01214 | Rishirifuji Town → Wakkanai City | **Scheduled ship candidate.** Road to Oshidomari Port, ship to Wakkanai (1 hour 40 minutes in December 2026); do not connect the municipality representative point directly to Wakkanai's center. |
| 01361→01367 | Esashi Town → Okushiri Town | **Scheduled ship candidate.** Heart Land Ferry publishes the Esashi–Okushiri timetable; December 1–31 sailing is listed 13:00–15:20. Verify exact terminal coordinates and road access. |
| 01367→01362 | Okushiri Town → Kaminokuni Town | **Not a direct service.** Return from Okushiri to Esashi Port, then use roads to Kaminokuni; do not add a sea chord. |

The exact 2026 timetable is operator-controlled evidence, but all of these remain **candidate** ship legs until port node coordinates, terminal-to-road legs, geometry source/license, and the final visit order are validated.

### Northern Territories code group: blocked from ordinary route playback

The 2026 MLIT administrative code list includes the following legacy municipality codes:
- 01695 Shikotan Village (色丹村)
- 01696 Tomari Village (泊村)
- 01697 Ruyabetsu Village (留夜別村)
- 01698 Rubetsu Village (留別村)
- 01699 Shana Village (紗那村)
- 01700 Shibetoro Village (蘂取村)

The code names are confirmed by the MLIT administrative-code list: https://nlftp.mlit.go.jp/ksj/jpgis/codelist/AdminAreaCd.html . The Ministry of Foreign Affairs describes the Four Northern Islands as currently under Russian occupation, requests Japanese citizens not to enter except under the specified special frameworks, and its 2026 Diplomatic Bluebook states that the exchange/free-visit/grave-visit programs have not been conducted since 2020. Sources: https://www.mofa.go.jp/region/europe/russia/territory/index.html and https://www.mofa.go.jp/policy/other/bluebook/2026/en_html/chapter2/c020602.html .

These six code records must **not** be connected by invented Japanese domestic ferry legs or treated as ordinary accessible stops in a continuous public-road/public-ferry route. Keep them explicitly blocked from normal route playback pending a deliberate product decision on how to represent the unresolved access/territorial status. Do not silently delete their source records or mark them visited.
### Oki Islands: correct the municipality identity and use the actual terminal sequence

The current MLIT code list identifies:
- 32525 Ama Town (海士町)
- 32526 Nishinoshima Town (西ノ島町)
- 32527 Chibu Village (知夫村)
- 32528 Okinoshima Town (隠岐の島町)

Source: https://nlftp.mlit.go.jp/ksj/gml/codelist/AdminAreaCd.html .

This corrects the earlier shorthand in this ledger that referred to 32527 as an unspecified “Oki municipality”: 32527 is specifically **Chibu Village**, while 32528 is Okinoshima Town.

The Oki Kisen official operating-status/timetable page, checked for 2026-12-18, listed the following scheduled ferry calls:
- Shichirui Port (Matsue) dep. 09:00 → Saigo Port (Okinoshima Town) arr. 11:25 / dep. 12:00 → Hishiura Port (Ama Town) arr. 13:10 / dep. 13:30 → Beppu Port (Nishinoshima Town) arr. 13:45.
- Sakaiminato Port dep. 14:10 → Kurii Port (Chibu Village) arr. 16:35 / dep. 16:40 → Beppu Port arr. 17:10 / dep. 17:20 → Saigo Port arr. 18:35.
The operator also states that an inter-island ferry operates between Beppu, Hishiura and Kurii. Sources: https://www.oki-kisen.co.jp/situation/ and https://www.oki-kisen.co.jp/download/dl-timetable/178 .

| Draft pair | Review |
| --- | --- |
| 32201→32527 (Matsue → Chibu) | **Port/route mismatch.** The published 09:00 Shichirui sailing goes first to Saigo, not directly to Chibu. The published Sakaiminato sailing calls at Kurii (Chibu), but the mainland road approach must be to Sakaiminato Port, not Matsue's representative point. |
| 32527→32526→32525 (Chibu → Nishinoshima → Ama) | **Inter-island service exists, but the exact reverse stop sequence and sailing times are not yet validated.** Use only the published Beppu–Hishiura–Kurii inter-island service after confirming the direction and call times for the selected sailing. |
| 32525/32526/32527→32528 (Dōzen → Okinoshima) | **Use the official scheduled route via Saigo.** The 2026-12-18 snapshot lists a morning Saigo→Hishiura→Beppu→Kurii sequence and an afternoon Dōzen→Saigo→Shichirui route; choose a direction/date whose call order matches the visit order. |

No Oki port coordinates or ship geometry have been added. Do not use municipality centroids as port coordinates, and do not treat the timetable call sequence as navigable geometry.

### Decisions from this pass

- Rebun–Rishiri and Wakkanai connections, plus Esashi–Okushiri, now have operator timetable durations for 2026; they remain terminal-validation candidates.
- The six Northern Territories legacy codes are explicitly blocked from ordinary public route playback rather than assigned fictional ferry links.
- Oki municipality code identities are corrected, and the official timetable reveals that the draft's centroid-to-centroid edges need to be replaced by terminal-based calls.
- No ferry geometry, schematic chord, or production route data was integrated by this review.

## Sixth pair-by-pair review: Himeshima, Osakikamijima, Kamijima, and inland road gaps (2026-12-18)

### Himeshima / Oita

The official MLIT remote-island overview identifies the Himeshima ferry route as **Kunisaki City (Imi Port) ↔ Himeshima Village**: https://www.mlit.go.jp/kokudoseisaku/chirit/kokudoseisaku_chirit_tk_000047.html . The unresolved pair is 44209 Bungotakada City → 44322 Himeshima Village. This is not a direct ferry from Bungotakada's representative point. It requires a road leg to Imi Port in Kunisaki City, then the scheduled ferry to Himeshima Port. Exact current operator timetable, terminal coordinates and geometry licensing still need validation.

The following draft pair, 44322 Himeshima Village → 35215 Shunan City, is a **route-order artifact**. No direct Himeshima–Shunan sailing is established by the official route evidence. Return to Imi Port and continue by verified road/port connections; do not create a sea chord.

### Osakikamijima / Hiroshima

The Osakikamijima Town official access page (updated 2026-03-06) confirms regular ferry access from Takehara Port to Tarumi Port and Hakusui Port on Osakikamijima, and names the operators: https://www.town.osakikamijima.hiroshima.jp/soshiki/kikaku/1_1/951.html . The town's access guide states that the Takehara–Osakikamijima ferry takes approximately 30 minutes: https://kisland.town.osakikamijima.hiroshima.jp/access/ .

- 34203→34431 (Takehara City → Osakikamijima Town) is a **supported ferry-service candidate**, but the actual graph must be road-to-Takehara Port → ship to Tarumi or Hakusui Port → road to the municipality visit node.
- Do not use the old Takehara–Osakishimojima high-speed boat timetable as current evidence: the operator states that service was suspended from 2025-04-01. Source: https://habushosen.jp/timetable/timetable03 .
- 34431→32203 (Osakikamijima Town → Izumo City) is a **route-order artifact**, not a direct ferry. Use a verified port on Osakikamijima, a published mainland connection, and road travel onward.

### Kamijima / Imabari

The official Kamijima access guide says the town is reached by ferry or high-speed boat from several mainland/island hubs, including Imabari Port; the Osakikamijima official access guide also lists the Imabari Port → Tenma (Kinoe) Port service to Osakikamijima, with an approximate 1 hour 10 minute crossing: https://kamijima.info/access/ and https://kisland.town.osakikamijima.hiroshima.jp/access/ .

- 38202→38356 (Imabari City → Kamijima Town) is a **port-specific service candidate**, not a direct centroid-to-centroid edge. The endpoint must be an operator-confirmed Kamijima port such as the published Tenma (Kinoe) Port connection, and the exact operator, sailing direction, current timetable and port coordinates must be checked before acceptance.
- The existence of local ferries and bridges within Kamijima does not justify a single municipality-centroid sea line.

### Inland road-only failures: do not classify as ferries

The unresolved pairs 33204→33211 (Tamano City → Bizen City) and 33211→28220 (Bizen City → Kasai City) connect mainland municipalities. The 2026 MLIT code list identifies these as Okayama and Hyogo municipalities, respectively: https://nlftp.mlit.go.jp/ksj/jpgis/codelist/AdminAreaCd.html . These should be treated as **road-network/snap diagnostics**, not ship candidates. Re-run point-to-road snapping or route through verified road-network waypoints; never fill them with straight-line geometry.

### Oki approach corrections

- 32505→32528 (Yoshika Town → Okinoshima Town) is a **route-order artifact**. Yoshika is inland; Oki Kisen's mainland terminals are Shichirui and Sakaiminato. Connect by road to an actual port before boarding.
- 32528→31203 (Okinoshima Town → Kurayoshi City) is also a **route-order artifact**. Use the published Oki Kisen terminal (Shichirui or Sakaiminato) and then road travel; there is no evidence of a direct Oki–Kurayoshi sailing.

### Decisions from this pass

- Himeshima, Osakikamijima and Kamijima have real ferry access candidates, but all require exact port nodes and separate road legs.
- Several unresolved edges are plainly inland-to-inland road failures or invalid route-order jumps, not missing ferries.
- No ship geometry, schematic chord, or production route data was added.


## Seventh pair-by-pair review: Ariake Sea and Kyushu–Iki/ Tsushima timetable gate (2026-12-18)

### Ariake Ferry: Taira (Unzen) ↔ Nagasu (Kumamoto)

The operator's current route/timetable page confirms the scheduled ferry between **Taira Port Terminal** (Unzen City, Nagasaki) and **Nagasu Port Terminal** (Nagasu Town, Kumamoto), with an approximately **45-minute** crossing. The operator lists the ordinary timetable as valid through 2026-12-28, then 2027-01-04 through 2027-03-31; its extra-service timetable applies on 2026-12-29–12-31 and 2027-01-01–01-03. Source: https://www.ariake-ferry.com/route/ (checked 2026-12-18).

This establishes an active, directionally bidirectional service and an official scheduled duration for the current date range. It is a **ship-leg candidate only**. Before acceptance:
- identify the exact municipality visit order that requires this crossing;
- create separate road legs to/from the named terminals;
- verify terminal coordinates from an authoritative reusable source;
- retain the operator timetable period and 45-minute duration;
- use a two-point schematic port chord only if no reusable navigated geometry is available, and label its distance approximate.

The official page gives terminal addresses: Taira Port Terminal, 2-28 Tsuchiguro-ko, Kunimi-cho, Unzen City, Nagasaki; Nagasu Port Terminal, 2168-25 Nagasu, Nagasu Town, Kumamoto. Address publication is not by itself a coordinate reuse license, so coordinates still require a documented source.

### Kyushu Yusen: Iki and Tsushima network

Kyushu Yusen's operator route page publishes its timetable period **2026-11-01 to 2027-03-31** and exposes official route, timetable, and terminal information for Hakata, Iki (Gonoura, Ashibe, and Indoji), and Tsushima (Izuhara and Hitakatsu). Source: https://www.kyu-you.co.jp/route/?vm=r (checked 2026-12-18).

This confirms that the current winter timetable is available from the operator, but this review has **not yet transcribed the PDF's route-specific call sequence or exact sailing durations**. Do not assign a duration, terminal pair, or schematic chord from the route overview alone. The next acceptance step is to inspect the operator's 2026-11-01–2027-03-31 timetable PDF and match the actual sailing direction and port calls to the route's municipality order.

### Decisions from this pass

- Ariake Ferry is a strong current-season candidate with an operator-published 45-minute duration; it is not yet a manifest ship leg because port coordinate provenance and road access legs remain outstanding.
- Kyushu Yusen's current winter timetable is located, but its individual route durations and ordered calls remain unverified in this pass.
- No route geometry, port coordinates, or live manifest data were added. No unresolved municipality pair was silently reclassified.


## Eighth pair-by-pair review: Kyushu Yusen Hakata–Iki–Tsushima and Karatsu–Iki (2026-12-18)

The operator's official winter timetable PDF is published for **2026-11-01 through 2027-03-31**: https://www.kyu-you.co.jp/files/download/PdfFiles/3a5b7f8d-a255-43f8-8b6d-52c6b1f3b207/file . The operator route page links this period and warns that schedules may change: https://www.kyu-you.co.jp/route/?vm=r .

### Hakata–Iki–Tsushima (Izuhara)

The official timetable gives these representative basic-deployment calls:
- Jetfoil 111: Hakata 08:00 → Gonoura (Iki) 09:10.
- Jetfoil 113: Hakata 10:45 → Ashibe (Iki) 11:50, dep. 11:55 → Izuhara (Tsushima) 13:00.
- Jetfoil 119: Hakata 15:45 → Gonoura 16:55.
- Return Jetfoil 124: Izuhara 13:15 → Ashibe 14:20, dep. 14:25 → Hakata 15:30.
- Ferry 212: Hakata 10:00 → Gonoura 12:20, dep. 12:35 → Izuhara 14:45.
- Ferry 224: Izuhara 08:50 → Ashibe 11:05, dep. 11:15 → Hakata 13:25.
- Ferry 411 / 421: Hakata 22:30 → Hitakatsu 03:25; Hitakatsu 16:00 → Hakata 20:55.

These are scheduled calls, not continuous daily guarantees independent of the timetable calendar. The operator publishes special deployment periods, dock substitutions and date-specific changes; the selected route must preserve its applicable service calendar. The PDF also warns that arrival times are port-entry times and disembarkation takes additional time.

### Karatsu East–Iki (Indoji)

The official timetable lists:
- Basic deployment: Karatsu East 08:40 → Indoji 10:25; 10:20 → 12:05; 13:20 → 15:05; 15:30 → 17:15; 18:20 → 20:05.
- Reverse: Indoji 08:20 → Karatsu East 10:00; 10:50 → 12:30; 13:20 → 15:00; 15:30 → 17:10; 17:30 → 19:10.
- Dock deployment periods have different times and vessels.

### Route-design implications

- Iki must be represented with its actual port choice: Gonoura, Ashibe, or Indoji are not interchangeable. Match the route's ordered arrival/departure port and municipality visit sequence.
- Tsushima requires explicit terminal selection: Izuhara for the southern route and Hitakatsu for the northern route. Do not substitute one for the other.
- Karatsu East–Indoji provides a distinct Iki access option; it is not a continuation of the Hakata–Iki–Izuhara sailing.
- The published schedule provides official duration by subtracting each terminal's published departure/arrival times, but the correct selected date, direction, and deployment calendar must be stored with each candidate.
- No municipality-to-municipality sea chord is approved. Port coordinates, source/license, terminal road access, and exact route-order matching remain outstanding.

### Decisions from this pass

- Current-season official call sequences and timetable times are now documented for Hakata–Iki–Izuhara, Hakata–Hitakatsu, and Karatsu East–Indoji.
- These are verified service candidates, not yet v2 manifest ship legs.
- No road gap was reclassified automatically, and no coordinates, geometry, or production data were added.


## Ninth pair-by-pair review: Kagoshima–Amami–Okinawa trunk and Amami Kaiun islands (2026-12-18)

### A-Line / Marix Line: Kagoshima–Amami–Okinawa trunk

Two operator-controlled timetable sources confirm the same broad terminal chain, with different operating calendars and vessel rotations:

**A-Line (2026-12 to 2027-02 schedule):**
- Downbound: Kagoshima New Port 18:00 → Naze (Amami Oshima) 05:00 / dep. 05:50 → Kame toku (Tokunoshima) 09:10 / dep. 09:40 → Wadomari (Okinoerabu) 11:30 / dep. 12:00 → Yoron 13:40 / dep. 14:10 → Motobu (Okinawa) 16:40 / dep. 17:10 → Naha 19:00.
- Upbound: Naha 07:00 → Motobu 09:00 / dep. 09:20 → Yoron 11:50 / dep. 12:10 → Wadomari 14:10 / dep. 14:40 → Kame toku 16:30 / dep. 17:00 → Naze 20:30 / dep. 21:20 → Kagoshima (next morning) 08:30.
- Source: A-Line official 2026-12–2027-02 timetable PDF: https://www.aline-ferry.com/cms/wp-content/uploads/2022/02/b23c96f1f28576ac057bd5aefa089537.pdf .

**Marix Line (2026-04 to 2027-03 schedule):**
- Same listed port chain: Kagoshima New Port → Naze → Kame toku → Wadomari → Yoron → Motobu → Naha.
- The published timetable gives the same representative downbound calls: 18:00 departure, then 05:00 / 05:50 at Naze, 09:10 / 09:40 at Kame toku, 11:30 / 12:00 at Wadomari, 13:40 / 14:10 at Yoron, 16:40 / 17:10 at Motobu, 19:00 Naha arrival.
- The operator publishes date-specific vessel departure calendars and warns that times/ships can change. Do not model this as a daily sailing without checking the date calendar.
- Sources: https://marixline.com/news/news5180/ and https://marixline.com/assets/library/caddcf3e6bc7e1f9fb98a00ae274b6bb.pdf .

A-Line's live service notices also warn that weather can cause port omission or alternate-port calls, notably Kame toku and Wadomari; a changed terminal may require a separate road transfer and must not be silently treated as the scheduled terminal. Source: https://www.aline-ferry.com/status/status-route/route-kagoshima/ .

### Amami Kaiun: Kagoshima–Kikai–Naze–Koniya–Hetono
The operator's current schedule effective **2026-11-02** confirms a four-sailings-per-week pattern for the Amami/Kikai service:
- Downbound island calls: Kikai 04:30 arrival / 05:00 departure; Naze 07:00 / 07:30; Koniya 09:40 / 10:00.
- Upbound island calls: Hetono 15:10 / 15:30; Koniya 17:50 / 18:20; Naze 20:30 / 21:00.
- The schedule also publishes different weekday sets for the Kagoshima departure and island calls, plus vessel dock-period exceptions; route playback must store the selected date/calendar and not assume a daily service.
- Source: https://www.aline-ferry.com/cms/wp-content/uploads/2022/02/1cc453155064886e7f05524bd52ed45e.pdf .

### Route-design implications

- Treat Naze, Kame toku, Wadomari, Yoron, Motobu, Naha, Kikai, Koniya and Hetono as distinct terminal nodes, not municipality centroids.
- Amami Oshima has multiple municipal areas; Naze and Koniya must not be conflated. The operator's stop sequence is not itself a road connection between municipal visit nodes.
- Tokunoshima and Okinoerabu may have alternate ports during weather disruption. The normal route manifest should use the scheduled terminal and record the operator's alternate-port warning as an operational caveat; do not invent a same-day road connector unless independently routed.
- These official schedules establish service and timing candidates, but no ship geometry or port coordinate license was imported in this pass. Schematic port chords remain conditional on verified terminal coordinates and the approved fallback rules.

### Decisions from this pass

- Current operator schedules support the Kagoshima–Amami–Okinawa trunk chain and the separate Amami Kaiun Kikai/Naze/Koniya/Hetono network.
- Service calendars and alternate-terminal warnings are material; do not represent these routes as unconditional daily connections.
- No port coordinates, ship geometry, municipality visit order, or live manifest entries were added. All remain research candidates pending exact terminal matching and route-order review.


## Tenth pair-by-pair review: Okinawa main-island, Miyako and Yaeyama ferry networks (2026-12-18)

### Source hierarchy and current service cautions

The Okinawa Prefecture transport-information ferry index was checked as a current route-discovery index. It lists operator, terminal, route and indicative frequency, and explicitly warns that times and island-side ports can change with sea conditions: https://www.kotsu-okinawa.org/en/index_ferry.html . The official Okinawa travel guide also documents the principal inter-island links and indicative crossing times: https://visitokinawajapan.com/plan-your-trip/getting-around-okinawa/ferries-between-islands/ . These are route-discovery evidence, not substitutes for the operating company's date-specific timetable.

### Okinawa main island and Kerama / nearby islands

Current route candidates listed by the ferry index:
- Naha Tomari Port ↔ Tokashiki Port (Tokashiki Village): ferry and high-speed boat.
- Naha Tomari Port ↔ Zamami / Aka (Zamami Village): ferry and high-speed boat, with some services calling at Aka.
- Zamami ↔ Aka: inter-island ferry / high-speed boat.
- Naha ↔ Kume Island (Kanegusuku Port): Kume Line ferry and Kumejima Ocean Jet service; the index reports the Motobu–Kumejima jetfoil branch suspended since 2026-10-19. Do not use the suspended Motobu branch.
- Naha Tomari Port ↔ Tonaki Island and Kume Island: Kume Line, with weekday-specific service frequency.
- Naha Tomari Port ↔ Aguni Island: Aguni Village-operated ferry.
- Naha Shinko Port ↔ Minamidaito / Kitadaito: Daito Kaiun cargo-passenger service, roughly 70 sailings per year; date and direction must be confirmed.
- Motobu Main Port ↔ Ie Island (Ie Port): Ie Village ferry.
- Motobu Toguchi Port ↔ Minna Island: Minna Kaiun high-speed boat.
- Unten Port ↔ Iheya (Maedomari Port) and Izena (Nakata Port): village-operated ferries.
- Heshikiya Port ↔ Tsuken Island: Kamiya Kanko ferry / high-speed boat.
- Azama Port ↔ Kudaka Island: Kudaka Kaiun ferry / high-speed boat.

Official travel guide crossing-time references include Tokashiki about 40 minutes by high-speed boat, Zamami/Aka about 50–70 / 50 minutes, Kumejima about 3 hours by regular ferry, Ie about 30 minutes, Iheya about 1 hour 20 minutes, Izena about 55 minutes, Tsuken about 30 minutes by express or 1 hour regular, and Kudaka about 15 minutes express or 25 minutes regular. Treat these as indicative only; the chosen sailing's official timetable must supply the manifest duration.

### Miyako network

The current route index lists:
- Hirara Port ↔ Tarama Port (Tarama Kaiun): daily except Sundays.
- Shimajiri Port ↔ Ogami Port (Ogami Kaiun): small-boat service.

The official Okinawa travel guide gives indicative crossings of about 2 hours 5 minutes to Tarama and 15 minutes to Ogami. No passenger ferry connection between Naha and Miyako, or between Miyako and Ishigaki, is listed; do not draw a long-distance sea leg across those gaps. Air service is not a ship leg in this driving-route model.

### Yaeyama network from Ishigaki

The route index and operator materials identify Ishigaki Remote Island Terminal as the hub for:
- Taketomi Island.
- Kohama Island.
- Kuroshima Island.
- Iriomote Island, with two distinct terminals: Ohara and Uehara.
- Hatoma Island, with services sometimes routed via Uehara.
- Hateruma Island (Anei Kanko; operator-specific).

Operator sources:
- Yaeyama Kanko Ferry route/timetable portal: https://yaeyama.co.jp/global/en.html
- Yaeyama Kanko Ferry timetable PDF (published timetable version surfaced during this review): https://yaeyama.co.jp/news/lib/upload/147-1.pdf
- Anei Kanko live operation status (checked 2026-12-18): https://aneikankou.co.jp/condition/index
- Anei Kanko's live page lists Hateruma, Uehara, Hatoma, Ohara, Taketomi, Kohama and Kuroshima as distinct routes. On 2026-12-18 it reported weather-related cancellations / undecided sailings on Hateruma, Uehara and Hatoma while other routes were operating normally. This demonstrates why the timetable calendar and operational status must remain separate fields.

Iriomote's Ohara and Uehara are not interchangeable ports. Uehara / Hatoma services can be cancelled in rough seas while Ohara remains open; a shuttle bus is an operator contingency, not a ship route and must not be fabricated as road geometry without a separately verified road connector.

### Route-design decisions

- Okinawa main island, Miyako and Yaeyama are separate sea-network components for this route model unless a current, scheduled passenger-vessel connection is independently evidenced. Do not bridge the gaps with a schematic chord.
- Model every port as a distinct terminal node. In particular, Naha Port, Tomari Port and Naha Shinko Port are different; Motobu Main Port and Motobu Toguchi Port are different; Ishigaki Remote Island Terminal is distinct from each destination port; Iriomote Ohara and Uehara are distinct.
- Keep passenger ferry, high-speed boat, cargo-passenger ship and small-boat services typed separately. Include a municipality visit only where the visit-order plan requires it; ports are intermediate nodes, not municipality visits.
- Seasonal calendars, weekly no-service days, weather cancellations, and alternate ports must be represented explicitly. A live "operating today" status is not a substitute for the schedule covering the route's simulated date.
- The current route index reports the Naha–Motobu–Kumejima jetfoil branch suspended since 2026-10-19; it is excluded from candidate legs until the operator confirms resumption.
- No exact terminal coordinates, coordinate licenses, ship-track geometries, road connectors, or municipality-order matches were imported in this pass. No schematic port chords are approved yet.

### Decisions from this pass

- Official route-discovery sources support the named Okinawa main-island, Kerama, nearby-island, Miyako and Yaeyama service networks.
- The Naha–Miyako and Miyako–Ishigaki sea gaps remain unresolved; no passenger ferry leg was identified in the checked route index.
- Yaeyama route candidates and weather-cancellation behavior are supported by operator materials, but exact selected-day sailings and terminal/road evidence remain gates.
- These are research candidates only. No transfer was reclassified as a verified route leg and no playable v2 manifest was changed.


## Eleventh review: verify current Okinawa trunk timetable and separate sea-network components (2026-12-18)

### Current operator-day verification: Marix Line

The operator's date-specific service page was checked for 2026-12-18:
- Downbound Queen Coral Plus: Kagoshima New Port 18:00 (Dec 18) → Naze 05:00 / 05:50 → Kametoku 09:10 / 09:40 → Wadomari 11:30 / 12:00 → Yoron 13:40 / 14:10 → Motobu 16:40 / 17:10 → Naha 19:00 (Dec 19). The operator page reported normal operation for this sailing.
- Upbound Queen Coral Cross: Naha 07:00 → Motobu 09:00 / 09:20 → Yoron 11:50 / 12:10 → Wadomari 14:10 / 14:40 → Kametoku 16:30 / 17:00 → Naze 20:30 / 21:20 → Kagoshima 08:30 next day. On the same date, the operator reported conditional operation for the southern island calls due to sea/weather conditions.
- The operator's 2026-11–2027-02 timetable lists specific departure dates and alternating operators/vessels. Therefore, do not reduce this to an unconditional daily ship leg. Store operator, vessel/sailing, direction, date calendar and status separately.
- Sources: operator date-specific downbound status https://marixline.com/en/service/downstream20261218/ ; operator date-specific upbound status https://marixline.com/en/service/upstream20261218/ ; seasonal timetable https://marixline.com/assets/library/286bb19c976cb5de3c14b193df05034c.pdf .

### Okinawa network index: important current exclusions and corrections

The Okinawa Prefecture transport-information ferry index currently states:
- No ferry route connects Okinawa with Tokyo, Nagoya or Osaka, and no ferry route connects Okinawa Island with the Miyako/Ishigaki area.
- Naha–Tomari, Naha Port, and Naha Shinko Port are distinct terminals. The Kagoshima–Amami–Okinawa trunk uses Naha Port and Motobu Main Port; the Kerama/Aguni/Tonaki services use Tomari Port; Daito cargo-passenger service normally uses Naha Shinko Port for hazardous-material operations.
- Naha–Motobu Toguchi jetfoil route is suspended since 2026-10-19; do not include it as active. The separate Naha–Kume Island jetfoil remains listed.
- The Ishigaki–Keelung international passenger ferry, which began in May 2026, is listed as suspended since 2026-10-01; exclude it.
- Source: Okinawa Prefecture ferry index https://www.kotsu-okinawa.org/en/index_ferry.html .

### Route-model decision

- Treat Okinawa main island / Kerama / nearby islands, Miyako, and Yaeyama as separate maritime components in the current candidate graph. Do not create schematic chords across Naha–Miyako or Miyako–Ishigaki; the current prefectural index explicitly says those ferry links do not exist.
- For each route, the official schedule must be matched to the actual selected date and direction. A route-discovery index or today's operation status does not establish a year-round schedule.
- These sources strengthen the evidence ledger only. They do not provide licensed port coordinates, road connector geometry, or the missing municipality-order proof. No unresolved transfer is reclassified and no v2 playable manifest is modified.


## Twelfth review: complete inventory of 75 unresolved road-transfer edges (2026-12-18)

### Scope

This is the exact unresolvedTransfers array from resumable geometry workflow run 50183768904, artifact 17177186703. It contains 75 consecutive pairs from the current draft order, not 75 proven ferry crossings. The draft still has 1,650 road legs and 75 unresolved edges. Municipality codes are the original N03 identifiers; lookup references are MLIT N03 2026 (as of 2026-01-01), https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N03-2026.html and the municipality code table https://archive.bunka.go.jp/pdf/d24_bunka_city_code.pdf .

### Exact pair inventory and preliminary disposition

| # | From → to | Preliminary disposition |
|---:|---|---|
| 1 | 13209 → 13364 | Tokyo mainland → Kozushima; port access / visit-order correction. |
| 2 | 13364 → 13363 | Kozushima → Niijima; Tokai Kisen service-chain candidate, verify direction/date. |
| 3 | 13363 → 13361 | Niijima → Oshima; Izu island service-chain candidate, verify sailing. |
| 4 | 13361 → 13381 | Oshima → Miyakejima; service-chain candidate, verify sailing. |
| 5 | 13381 → 13382 | Miyakejima → Mikurajima; service-chain candidate, verify call order. |
| 6 | 13382 → 13401 | Mikurajima → Hachijojima; service-chain candidate, verify sailing. |
| 7 | 13401 → 13402 | Hachijojima → Aogashima; Aogashima service candidate, verify current schedule. |
| 8 | 37206 → 37322 | Sanuki → Tonosho; no direct service established; likely order artifact. |
| 9 | 37324 → 37364 | Shodoshima → Naoshima; no direct service established; likely order artifact. |
| 10 | 38202 → 38356 | Imabari → Kamijima; ferry candidate; identify exact terminal pair. |
| 11 | 47353 → 47208 | Tokashiki → Urasoe; use Tokashiki–Tomari Port ship leg plus road connector, not direct chord. |
| 12 | 47311 → 47315 | Onna → Ie; no direct ferry; possible road-to-Motobu port + Ie ferry. |
| 13 | 47315 → 47308 | Ie → Motobu; ferry candidate, exact terminal/timetable required. |
| 14 | 47212 → 47354 | Tomigusuku → Zamami; likely order artifact; use Tomari Port access. |
| 15 | 47354 → 47355 | Zamami → Aguni; no direct service established. |
| 16 | 47355 → 47358 | Aguni → Kitadaito; no direct service established. |
| 17 | 46505 → 46502 | Yakushima → Minamitane; Tanegashima/Yakushima service candidate; verify ports and schedule. |
| 18 | 46213 → 46220 | Nishinoomote → Minamisatsuma; no direct service established. |
| 19 | 46201 → 46304 | Kagoshima City → Toshima; Toshima ferry candidate; verify island call/date. |
| 20 | 46304 → 46303 | Toshima → Mishima; separate routes/operators; no direct link established. |
| 21 | 46303 → 46529 | Mishima → Kikaijima; no direct service established. |
| 22 | 46529 → 46222 | Kikaijima → Amami City; operator schedule candidate; verify exact port/direction. |
| 23 | 46525 → 46531 | Setouchi → Amagi; no direct service established. |
| 24 | 46532 → 46533 | Isen → Wadomari; use verified Tokunoshima port + China Port only if sailing and both road connectors are confirmed. |
| 25 | 42208 → 42210 | Matsuura → Iki; no direct service established; likely mainland hub needed. |
| 26 | 42210 → 42383 | Iki → Ojika; no direct service established. |
| 27 | 42383 → 42411 | Ojika → Shinkamigoto; ferry-network candidate; verify terminals/direction. |
| 28 | 42411 → 42211 | Shinkamigoto → Goto City; ferry-network candidate; verify terminal pair/schedule. |
| 29 | 44209 → 44322 | Bungotakada → Himeshima; ferry candidate via Himeshima Port and road connector. |
| 30 | 34203 → 34431 | Takehara → Osakikamijima; ferry candidate; verify terminals/road access. |
| 31 | 32201 → 32527 | Matsue → Chibu; Oki service candidate via Shichirui and Dozen terminal; port nodes required. |
| 32 | 32527 → 32526 | Chibu → Nishinoshima; Dozen inter-island ferry candidate. |
| 33 | 32526 → 32525 | Nishinoshima → Ama; Dozen inter-island ferry candidate. |
| 34 | 32525 → 32206 | Ama → Yasugi; route-order artifact; use Dozen port to Shichirui/Sakaiminato + road. |
| 35 | 15342 → 15224 | Yahiko → Sado; no direct ferry; Sado Kisen via Niigata or Naoetsu. |
| 36 | 15224 → 15307 | Sado → Seiro; no direct ferry to Seiro; arrive Niigata City + road. |
| 37 | 15307 → 15586 | Seiro → Awashimaura; no direct service; Awashima Line departs Iwafune Port, Murakami. || 38 | 15586 → 15212 | Awashimaura → Murakami; Awashima Line candidate via Iwafune Port; verify schedule/access. |
| 39 | 01516 → 01517 | Hokkaido road-network/order issue; not a sea transfer. |
| 40 | 01517 → 01518 | Hokkaido road-network/order issue; not a sea transfer. |
| 41 | 01519 → 01214 | Hokkaido road-network/order issue; verify codes and road graph first. |
| 42 | 01361 → 01367 | Hokkaido road-network/order issue; not a sea transfer. |
| 43 | 01367 → 01362 | Hokkaido road-network/order issue; not a sea transfer. |
| 44 | 13402 → 13421 | Aogashima → Ogasawara; no direct service; order artifact. |
| 45 | 13421 → 14203 | Ogasawara → Hiratsuka; no direct service; order artifact. |
| 46 | 37364 → 39205 | Naoshima → Tosa; no direct service; order artifact. |
| 47 | 38356 → 45208 | Kamijima → Saito; no direct service; order artifact. |
| 48 | 45431 → 47353 | Misato → Tokashiki; no direct service; order artifact. |
| 49 | 47358 → 47356 | Kitadaito → Tonaki; no direct service established. |
| 50 | 47356 → 47361 | Tonaki → Kumejima; Kume Line candidate; confirm selected sailing calls at both ports. |
| 51 | 47361 → 47360 | Kumejima → Izena; no direct service established. |
| 52 | 47360 → 47359 | Izena → Iheya; no direct service established. |
| 53 | 47359 → 47214 | Iheya → Miyakojima; no ferry link identified; separate components. |
| 54 | 47214 → 47375 | Miyakojima → Tarama; Tarama Kaiun candidate; verify selected sailing/terminal. |
| 55 | 47375 → 47207 | Tarama → Ishigaki; no direct service identified. |
| 56 | 47207 → 47357 | Ishigaki → Minamidaito; no direct service established. |
| 57 | 47357 → 47381 | Minamidaito → Taketomi; no direct service established. |
| 58 | 47381 → 47382 | Taketomi → Yonaguni; no direct service established. |
| 59 | 47382 → 46505 | Yonaguni → Yakushima; no direct service established. |
| 60 | 46534 → 46535 | China (Okinoerabu) → Yoron; no direct service established; verify port-specific services. |
| 61 | 46535 → 43213 | Yoron → Uki; no direct service; order artifact. |
| 62 | 42211 → 42209 | Goto City → Tsushima; no direct service established. |
| 63 | 42209 → 40421 | Tsushima → Keisen; no direct service; order artifact. |
| 64 | 44322 → 35215 | Himeshima → Shunan; no direct service; order artifact. |
| 65 | 34431 → 32203 | Osakikamijima → Izumo; no direct service; order artifact. |
| 66 | 32505 → 32528 | Yoshika → Okinoshima; no direct service; order artifact. |
| 67 | 32528 → 31203 | Okinoshima → Kurayoshi; Oki Kisen candidate to Shichirui/Sakaiminato + road connector; Kurayoshi is not the terminal. |
| 68 | 33204 → 33211 | Tamano → Bizen; land-route/API or snap issue; solve with road geometry. |
| 69 | 33211 → 28220 | Bizen → Kakogawa; land-route/API or snap issue; solve with road geometry. |
| 70 | 02446 → 01216 | Aomori–Hokkaido; verify municipality names and exact terminals before considering a ferry + road transfer. |
| 71 | 01202 → 01484 | Hokkaido road-network/order issue; verify municipality identity and road graph. |
| 72 | 01484 → 01696 | Hokkaido / Northern Territories code review; do not infer access from proximity. |
| 73 | 01697 → 01695 | Northern Territories-coded municipalities; no current public domestic ferry access established. |
| 74 | 01695 → 01699 | Northern Territories-coded municipalities; no current public domestic ferry access established. |
| 75 | 01699 → 03201 | Northern Territories → Iwate; no public domestic route established; order artifact. |

### Audit result

- These are not 75 ferry gaps. They comprise service candidates requiring terminal nodes, route-order artifacts, and land-only routing/snap failures.
- Ferry-network candidates needing exact evidence include the Tokyo Izu islands, Yakushima/Tanegashima, Kagoshima–Toshima, Iki/Ojika/Goto region, Himeshima, Takehara–Osakikamijima, Oki Dozen/mainland, Awashima, Tonaki–Kumejima and Miyako–Tarama. Candidate status is not approval for a playable ship leg.
- Previously identified route-order artifacts remain excluded: Sanuki–Tonosho, Shodoshima–Naoshima, Naoshima–Tosa, Kamijima–Saito, Misato–Tokashiki, Yahiko–Sado, Sado–Seiro and Seiro–Awashimaura.
- Okinawa's disconnected components remain separate. The prefectural index states no ferry route connects Okinawa Island with the Miyako/Ishigaki area.
- Hokkaido road-only failures and Northern Territories-coded pairs require a separate feasibility/scope decision. A road graph failure must never be converted into an invented sea route.
- No edge was reclassified in the playable manifest. No port coordinates, ship geometry or durations were invented. The v2 manifest remains research-only.

### Next gate

1. Correct the visit order so island municipalities are reached from verified mainland hubs or actual inter-island sailings, not arbitrary centroid-to-centroid adjacency.
2. Resolve land-only failures (#39–43, #68–69 and #71) using snap points and road graph coverage.
3. Review Northern Territories / Hokkaido scope and public access for #70 and #72–75; do not claim physical visitability without lawful public access.
4. For each ferry candidate, verify date, direction, exact terminals, coordinates and provenance, road connectors, official duration, and geometry/license before adding v2 ship legs.
5. Keep every unresolved pair in review until it has an evidence-backed disposition.


## Thirteenth review: Izu Islands route-chain validation and missing Toshima visit (2026-12-18)

### Artifact cross-check

The exact route order and unresolved edges were re-read from national-road-geometry-draft.zip, artifact 17177186703 (workflow run 50183768904), rather than relying on the prior prose inventory. The current orderedMunicipalityIds has 1,724 IDs. Among the Tokyo island municipalities:
- 13364 Kozushima: present, index 53.
- 13363 Niijima: present, index 54.
- 13361 Oshima: present, index 55.
- 13362 Toshima: absent.
- 13381 Miyakejima: present, index 56.
- 13382 Mikurajima: present, index 57.
- 13401 Hachijojima: present, index 58.
- 13402 Aogashima: present, index 59.
- 13421 Ogasawara: present, index 60.

This is a concrete route-coverage defect: Toshima Village is one of the 1,727 municipalities but is not in the current 1,724-visit order. Its road snap failure is not a reason to omit it; it should be represented as a municipality visit reached by a verified ship leg from an actual port.

### Official schedule evidence

Tokai Kisen's official timetable portal publishes a seasonal timetable effective 2026-07-01 through 2027-04-04: https://www.tokaikisen.co.jp/en/time_price/guide/ . The operator timetable and Tokyo Metropolitan Government's UMISORA current operation pages confirm:
- Northern Izu route service calls include Tokyo Takeshiba, Oshima, Toshima, Niijima, Shikinejima and Kozushima, with sailing patterns depending on vessel/operating date.
- A current route-day UMISORA page displays a service chain through Oshima, Toshima, Niijima, Shikinejima and Kozushima. Toshima is a real scheduled call, not an inferred connection.
- Tokyo–Miyakejima–Mikurajima–Hachijojima is a separate large-passenger-ship route. The operator timetable lists Tokyo departure 22:30, Miyakejima 05:00/05:10, Mikurajima 06:00/06:05, Hachijojima 08:55; the reverse route also calls at the same islands.
- Do not infer a direct Oshima–Miyakejima sailing from these two separate route families. The current unresolved pair 13361→13381 needs a different date-specific official service or a route-order correction via a mainland port; it remains unresolved.
- Official sources: Tokai Kisen seasonal timetable https://www.tokaikisen.co.jp/en/time_price/guide/ ; Tokai Kisen timetable https://www.tokaikisen.co.jp/boarding/timetable/ ; Tokyo UMISORA Shikinejima operation page https://www.islandaccess.metro.tokyo.lg.jp/traffic/shikinejima/ .

### Aogashima service confirmation

Izu Shoto Kaihatsu's official Hachijojima–Aogashima page confirms:
- Published sea route distance: 81 km.
- Published crossing time: approximately 3 hours.
- December 2026 date-specific departures include Hachijojima 09:30 → Aogashima 12:30, with return times depending on the day; some days have no service or freight loading.
- The operator explicitly warns of rough seas/strong currents, schedule disruption and cancellation. The daily sailing decision is made around 07:00.
- This supports a real Hachijojima Port ↔ Aogashima Port ship-service candidate, not an always-available daily link.
- Source: https://www.izu-syotou.jp/route01/index_e.html .

### Corrected dispositions for unresolved edges #1–7

- #1 13209 → 13364: NOT a direct municipality-to-municipality ferry. Must route from Machida to a real mainland departure port by road, then use a scheduled ship call to Kozushima if the selected sailing supports it. Exact terminal and date still required.
- #2 13364 → 13363: plausible scheduled inter-island call pair on the Tokai Kisen northern Izu service chain; verify the exact selected sailing and port direction before approving.
- #3 13363 → 13361: plausible scheduled call pair, but service may call at Toshima between Niijima and Oshima depending on sailing. Do not skip Toshima if the sailing's call pattern requires it.
- #4 13361 → 13381: no direct service established by the two timetable route families above; remains unresolved and likely requires correcting the municipality order / returning to a mainland hub.
- #5 13381 → 13382: confirmed ordered call pair on the Tokyo–Miyakejima–Mikurajima–Hachijojima route in the Tokyo→southbound direction. Exact date-specific sailing still required.
- #6 13382 → 13401: confirmed ordered call pair on that same route in the Tokyo→southbound direction. Exact date-specific sailing still required.
- #7 13401 → 13402: confirmed Hachijojima–Aogashima ship-service candidate, but use the official date-specific schedule and account for no-service / weather-cancellation days.

### Required corrections before manifest generation

1. Rebuild the municipality visit order to include 13362 Toshima exactly once. Do not merely add a ship leg; the v2 municipality visit node and visitOrder must both include it.
2. Rework the Izu sequence so Kozushima/Niijima/Toshima/Oshima use an actual published sailing call sequence and Miyakejima/Mikurajima/Hachijojima use the separate southern route. Do not assume Oshima→Miyake direct.
3. Keep port nodes separate from municipality visits; each island needs a verified port node and road-access policy. For islands without car roads, the visit node may be associated with a valid accessible terminal, but do not fabricate a road connector.
4. Add Aogashima only with its date-dependent Hachijojima service and official scheduled duration; do not use a year-round daily default.
5. This is an evidence-ledger update only. No road geometry, port coordinates, or playable manifest data has been added; no unresolved edge has been silently marked complete.


## Fourteenth review: Ogasawara access and route-order correction (2026-12-18)

### Official service evidence

- Ogasawara Kaiun's current service page publishes the Ogasawara-maru timetable and identifies Tokyo (Takeshiba) ↔ Chichijima (Futami Port) as the regular route. The current schedule is date-specific; the operator page currently publishes sailings extending through 2027. Source: https://www.ogasawarakaiun.co.jp/service/
- The 2026 July–December official timetable PDF gives the normal pattern as Tokyo departure 11:00, Chichijima arrival 11:00 the next day, Chichijima departure 15:00, and Tokyo arrival 15:00 the next day. This supports an approximately 24-hour scheduled crossing in each direction for the standard pattern, but the exact sailing date and any special schedule must be selected before assigning a duration. Source: https://www.mod.go.jp/msdf/cjbf/ogamaru_jikoku_2026_07-12.pdf
- Ogasawara Kaiun's official Hahajima-maru timetable page confirms the regular Chichijima (Futami Port) ↔ Hahajima (Oki Port) service. Source: https://ogasawarakaiun.co.jp/service/hahajima.html
- The Ogasawara tourism authority describes the Chichijima–Hahajima crossing as approximately 2 hours and confirms that Hahajima is reached by transferring at Chichijima. Source: https://www.visitogasawara.com/access/
- Ogasawara-maru's published operational route diagram includes Hachijojima as an intermediate waypoint on the ocean passage, but this alone does not establish a passenger stop or a valid Hachijojima–Chichijima boarding connection. Do not use it as a terminal or route node without explicit operator confirmation. Source: https://www.ogasawarakaiun.co.jp/guide/index.html

### Corrected disposition of the current Tokyo draft edges

- #7 13401→13402 (Hachijojima→Aogashima): remains a date-dependent Izu Shoto Kaihatsu candidate, not an unconditional daily service.
- #44 13402→13421 (Aogashima→Ogasawara Village): **route-order artifact; no direct service established.** Aogashima and Ogasawara are served by separate route networks.
- #45 13421→14203 (Ogasawara Village→Hiratsuka): **route-order artifact; no direct service established.** The supported regular Ogasawara connection is Chichijima–Tokyo Takeshiba, after which the route continues by road.

### Required itinerary shape

The route-order proposal must return from Aogashima to Hachijojima using a date-valid Hachijojima–Aogashima sailing, then use a separately verified Tokai Kisen service from Hachijojima to a mainland Tokyo terminal. From the mainland, travel by road to Takeshiba and board the Ogasawara-maru for Chichijima (Futami Port). If Hahajima is included as an intra-municipality island visit, add a separate Chichijima–Hahajima–Chichijima ship excursion using the date-specific Hahajima-maru timetable; do not count Ogasawara Village twice in the 1,727-municipality visit list. Return from Chichijima to Takeshiba on the Ogasawara-maru, then continue the national road route.

The exact Tokai Kisen sailing, port terminal nodes, port coordinates, road connectors, selected sailing dates and official duration records remain to be validated. Do not infer a passenger stop at Hachijojima from the Ogasawara-maru operational diagram.

### Decision

- Confirmed service families: Takeshiba–Chichijima and Chichijima–Hahajima.
- Confirmed standard timetable durations: approximately 24 hours Takeshiba–Chichijima and approximately 2 hours Chichijima–Hahajima; exact date-specific timetable values govern.
- Not confirmed: Aogashima–Ogasawara direct, Hachijojima–Chichijima passenger connection on Ogasawara-maru, or Ogasawara–Hiratsuka direct.
- This update is research-only. No municipality order, geometry, port coordinates, v2 manifest, or production application data was changed.


## Fifteenth review: exact Tokyo Izu sailing chains and municipality visit proposal (2026-12-18)

### Current Tokai Kisen timetable (2026-10-29 through 2027-01-31)

The operator's date-bounded timetable was inspected directly. It resolves the north/south route split and gives a valid call sequence for the current season. Source: https://www.tokaikisen.co.jp/boarding/timetable/

**Northern Izu chain (Tokyo–Oshima–Toshima–Niijima–Shikinejima–Kozushima):**
- The long-distance large passenger ship sailing from Tokyo at 22:00 reaches Oshima at 05:30 or 06:00 depending on the published sailing column, Toshima at 07:40, Niijima at 08:35, Shikinejima at 09:05, and Kozushima at 10:00.
- The return sailing leaves Kozushima at 10:30, calls Shikinejima at 11:20, Niijima at 11:45, Toshima at 12:45, Oshima at 14:10, and reaches Tokyo at 19:00 or 19:45 depending on the sailing column.
- This directly confirms the ordered call chain including Toshima. Use the actual sailing/date column; the schedule is not a generic daily departure guarantee.
- The faster daytime jet-ship service patterns are not identical: some departures only serve Oshima, while another service pattern includes additional islands. Do not merge all columns into one fictional sailing.

**Southern Izu chain (Tokyo–Miyakejima–Mikurashima–Hachijojima):**
- Large passenger ship 3400: Tokyo 22:30 → Miyakejima 05:00/05:10 → Mikurashima 06:00/06:05 → Hachijojima 08:55.
- Return ship 2400: Hachijojima 09:40 → Mikurashima 12:35/12:40 → Miyakejima 13:35/13:45 → Tokyo 19:50.
- The operator lists these services daily in the currently inspected timetable period. Weather/port conditions may still change the actual operation.

**Shimoda alternate chain:**- Ferry Azalea has a separate Shimoda-based route. On the Tue/Fri/Sun pattern it calls Toshima → Niijima → Shikinejima → Kozushima; on Mon/Thu/Sat it runs in the reverse island order. This is an alternate mainland hub, not a direct connection from Oshima to Miyakejima.
- Source: same Tokai Kisen timetable URL above; operator's page identifies Shimoda service as Shinshin Kisen.

### Municipality-level visit order proposal

For the national goal of visiting all 1,727 municipalities, count each municipality once; do not add duplicate municipality visits for separate islands within the same municipality:
1. Tokyo road network → Takeshiba terminal.
2. Outbound northern chain: Oshima (13361) → Toshima (13362) → Niijima Village (13363; Shikinejima is within this same municipality) → Kozushima (13364).
3. Return to Tokyo on a date-valid reverse sailing; use the exact selected timetable column and its stop sequence.
4. Outbound southern chain: Miyake (13381) → Mikurashima (13382) → Hachijo (13401).
5. Hachijojima ↔ Aogashima (13402) on a date-valid Izu Shoto Kaihatsu sailing, then return to Hachijojima.
6. Hachijojima → Tokyo on the reverse southern Tokai Kisen sailing.
7. Tokyo Takeshiba ↔ Chichijima (Ogasawara Village 13421) on Ogasawara-maru, then return to Takeshiba before continuing the national road route.

This order deliberately returns to Tokyo between the separate north and south route families. It does not invent an Oshima–Miyakejima direct ferry. The municipality visit node for 13363 should be associated with Niijima or another verified accessible point in Niijima Village; Shikinejima is not a separate municipality visit. The Ogasawara municipality can be counted at Chichijima; a Hahajima excursion is optional for territorial coverage, not an additional municipality count.

### Ogasawara duration and intermediate-waypoint caution

Ogasawara Kaiun's live timetable page shows date-specific Tokyo 11:00 departure and Chichijima 11:00 arrival on the following day, and the return sailing at 15:00 with Tokyo arrival at 15:00 the following day for the displayed schedule. The actual calendar includes overnight stays and non-sailing days; do not encode this as an always-daily route. Source: https://ogasawarakaiun.co.jp/service/

The operator's route-map page displays times beside several geographic waypoints (including Sunosaki, Oshima, Miyakejima and Hachijojima) along the ocean passage. This page does not establish those waypoints as passenger boarding/disembarkation calls in the published Chichijima timetable. Do not use them as intermediate port nodes or create a Hachijojima–Chichijima passenger leg from that diagram alone. Source: https://ogasawarakaiun.co.jp/english/ship/scenery.html

The Hahajima-maru timetable confirms that Chichijima–Hahajima is a separate scheduled service and that the schedule varies by date; the displayed seasonal table includes 2-hour crossings. Source: https://ogasawarakaiun.co.jp/service/hahajima.html

### Implementation gates

- This is a municipality-order proposal, not a ready-to-run route manifest.
- Exact selected date, vessel/service column, terminal berth coordinates, coordinates' provenance/license, road-to-port connectors, official duration and service-day validation are still required.
- Keep ship-mode legs independent from car movement; the car does not ride aboard a ship.
- No route order, road geometry, playable v2 manifest, production data, or Render deployment was changed by this review.

## Sixteenth pair-by-pair review: Himeshima and Osakikamijima terminal access (2026-12-18)

### Himeshima Village: Imi Port ↔ Himeshima Port

Himeshima Village's official access and ferry-operation page was checked on 2026-12-18:
https://www.himeshima.jp/access/

The page confirms:
- The public ferry connects **Imi Port (Kunisaki City)** and **Himeshima Port (Himeshima Village)**.
- Published crossing duration: approximately **20 minutes**.
- The published daily timetable lists 12 departures in each direction in the standard schedule.
- The official note states that the 12th service is suspended from **December 1 through March 31**. Therefore, for the current 2026-12-18 date window, use the 11-service winter pattern; do not encode the 19:15 Himeshima / 19:45 Imi final pair.
- The official page also provides the access path to Imi Port and states the port is in Kunisaki City. It lists vehicle ferry carriage, but the MOTION route model still treats the ship as a separate transport mode and does not carry the player's car aboard.

The official page is authoritative for the service, terminal names, winter exception and 20-minute scheduled duration. It does **not** provide a reusable geospatial coordinate dataset or a license statement for terminal coordinates. No coordinates have been copied from third-party map aggregators.

**Disposition of unresolved pair #29 (44209→44322):**
- Keep the municipality-centroid edge rejected.
- Correct shape: road from Bungotakada City to **Imi Port, Kunisaki City** → ship Imi Port to Himeshima Port (20 minutes, selected timetable date) → municipality visit node for Himeshima Village.
- The reverse crossing is available as a separate scheduled direction if the final itinerary requires a return.
- Before v2 manifest acceptance, obtain terminal coordinates from a source with documented reuse rights, validate the road connector to Imi Port, and select the timetable calendar/direction.
- Pair #64 (44322→35215, Himeshima→Shunan) remains a route-order artifact. Return by ship to Imi Port, then continue over verified roads; no direct Himeshima–Shunan sailing is established.

### Osakikamijima Town: Takehara Port ↔ Tarumi / Hakusui Ports

The town's official access page, updated 2026-03-06, identifies the operating companies and confirms two distinct mainland routes:
- Sanyo Shosen Group: Takehara–Tarumi route.
- Osaki Kisen: Takehara–Hakusui route.
- The town page explicitly says both Tarumi and Hakusui schedules are listed by the operators. Source:
  https://www.town.osakikamijima.hiroshima.jp/soshiki/kikaku/1_1/951.html

The town's official second regional public transport plan includes a marine-transport table based on the 2025-10-01 operating state: **32 round trips per day**, approximately **25 minutes Takehara–Tarumi** and **30 minutes Takehara–Hakusui**. It names Osaki Kisen and Sanyo Shosen as operators. Source:
https://www.town.osakikamijima.hiroshima.jp/material/files/group/20/koutuukeikaku2.pdf

These sources establish current route families and a recent published operating baseline, but the timetable PDF's marine-transport table is explicitly based on 2025-10-01; it is not a verified 2026-12-18 sailing calendar. Do not treat the 32 round trips or durations as a date-specific live timetable without checking the operator schedule.

**Disposition of unresolved pair #30 (34203→34431):**
- Keep the municipality-centroid edge rejected.
- Correct shape: road to Takehara Port → selected scheduled sailing to either Tarumi Port or Hakusui Port → road connector to the municipality visit point.
- Tarumi and Hakusui are distinct terminals and must remain separate nodes; do not merge their coordinates.
- The town's official page also identifies other island routes, but they are not substitutes for the Takehara route unless the final route order selects them explicitly.
- Before manifest acceptance, capture the exact operator timetable for the selected date and direction, verify terminal coordinates and coordinate licensing, and obtain the road connectors from the port to the municipality visit point.

The old Takehara–Osakishimojima high-speed boat must remain excluded: Habu Shosen's operator page identifies the service as suspended from 2025-04-01. Source:
https://habushosen.jp/timetable/timetable03

### Updated decision

- **Himeshima:** service, terminal pair, winter timetable exception and 20-minute duration confirmed by the village's official page. It is a strong ship-leg candidate, but terminal coordinate provenance and road connector remain open.
- **Osakikamijima:** official route terminals and a 2025-10-01 operating baseline confirmed. A date-specific current timetable still needs direct operator verification.
- Neither edge is added to the playable v2 manifest. No coordinates, ship geometry, schematic chord, municipality order, or production data was changed.


## Seventeenth pair-by-pair review: Goto, Ojika and Shinkamigoto operator route network (2026-12-18)

### Current route-network and timetable evidence

The Goto Islands official regional transport/tourism portal publishes route timetables organized by operating day and identifies the operators and terminal sequence for the following current route families. The portal reports its information verified on 2026-10-25. Sources:
- Timetables: https://goto-go.jp/en/timetable/?from=nagasaki-port
- Route map and port list: https://goto-go.jp/en/map/?port=nagasaki-port

Published route families include:
- Kyushu Shosen Nagasaki–Goto: Nagasaki Port → Narao Port → Naru Port → Fukue Port.
- Kyushu Shosen Sasebo–Kamigoto: Sasebo Port → Arikawa Port → Ojika Port → Ukuhira Port.
- Nomo Shosen Hakata–Goto (Ferry Taiko): Hakata Port → Ukuhira Port → Ojika Port → Aokata Port → Naru Port → Fukue Port.
- Goto Ryokyakusen Kamigoto–Naru–Fukue: Wakamatsu Port → Gonokubi Port → Doinoura Port → Naru Port → Fukue Port.
- Goto Sangyo Kisen Nagasaki–Tainoura high-speed route.
- The portal separately lists small-boat routes serving Maeshima/Kasamatsu/Naru, Fukue/Hisaka, Ojika/Mushima/Nozaki and other local islands.
- The portal explicitly marks the Nagasaki–Arikawa high-speed route suspended. Do not use it as an active connection.

### Disposition of the six draft pairs

| Draft pair | Review |
| --- | --- |
| 42208→42210 (Matsuura City → Iki City) | **No direct route established.** Iki access is via Hakata or Karatsu East, using the correct operator terminal. The municipality-centroid edge is rejected; route to a verified mainland terminal first. |
| 42210→42383 (Iki City → Ojika Town) | **No direct service established.** Iki and Ojika belong to separate port networks in the reviewed route list. Return to a verified mainland hub before taking the Sasebo/Hakata route to Ojika. |
| 42383→42411 (Ojika Town → Shinkamigoto Town) | **Scheduled service-network candidate.** The Sasebo–Kamigoto route calls at Ojika and Ukuhira; the actual terminal on the Shinkamigoto side must be selected from the operator's sailing table. Do not assume every sailing calls at both. |
| 42411→42211 (Shinkamigoto Town → Goto City) | **Scheduled service-network candidate.** The Kamigoto–Naru–Fukue route provides an island-chain connection through named ports. Confirm the selected direction, operating day and terminal sequence; do not connect municipality centers directly. |
| 42211→42209 (Goto City → Tsushima City) | **No direct service established.** Goto and Tsushima are separate ferry networks. Return to a verified mainland hub before using the Hakata–Iki–Tsushima route. |
| 42209→40421 (Tsushima City → Fukuoka-area municipality) | **Port-access correction.** Use the actual Tsushima terminal (Izuhara or Hitakatsu, according to the selected operator sailing) → Hakata Port, then a road leg to the next municipality. The draft endpoint is not a ferry terminal. |

### Route construction constraints

- Treat Arikawa, Ojika, Ukuhira, Aokata, Naru, Fukue, Wakamatsu, Gonokubi and Doinoura as distinct port nodes.
- Do not substitute a small-boat local island service for a municipality-to-municipality route unless the selected itinerary explicitly visits that terminal and its current timetable is verified.
- The regional portal's route listings establish service-network candidates and publish day-based timetables; before manifest acceptance, capture the selected sailing's date, direction, actual calls, scheduled duration, terminal coordinates and coordinate/geometry reuse rights.
- The suspended Nagasaki–Arikawa high-speed route is excluded until the operator confirms resumption.
- No ferry geometry, port coordinates, schematic chord, municipality order, or playable manifest was added by this review. These findings remain research-only.


## Eighteenth pair-by-pair review: Hokkaido ferry timetable and operating-status recheck (2026-12-18)

### Heart Land Ferry: December 2026 schedule

The operator's 2026 timetable confirms the following route durations and current-period times:
- Wakkanai ↔ Kafuka (Rebun): 1 hour 55 minutes. December 1–31 sailings include Wakkanai 06:35–08:30 and 14:10–16:05; return 09:00–10:55 and 17:05–19:00.
- Wakkanai ↔ Oshidomari (Rishiri): 1 hour 40 minutes. December 1–31 published sailings include Wakkanai 06:55–08:35 and 14:00–15:40; return 09:05–10:45 and 17:30–19:10.
- Kafuka (Rebun) → Oshidomari (Rishiri): 45 minutes; the December schedule has a limited daily sailing connection. The route order and transfer must be selected from the actual timetable.
- Esashi ↔ Okushiri: the December 1–31 timetable is Esashi 13:00–15:20 and Okushiri 07:30–09:50 (2 hours 20 minutes). These are the actual terminals; no direct Okushiri–Kaminokuni sailing is established.
Operator sources: https://heartlandferry.jp/timetable/ ; https://heartlandferry.jp/timetable/time1/ ; https://heartlandferry.jp/timetable/time3/ .

### Date-specific operational caution

The operator's status page checked on 2026-12-18 reported **all Okushiri route sailings cancelled due to rough seas** for that date, despite the published seasonal timetable. Source: https://heartlandferry.jp/status/ . This is a useful implementation requirement: route schedule availability and same-day operating status must be separate fields. The timetable defines a planned sailing; the operational notice may suspend it. Do not hard-code the 2026-12-18 cancellation as a permanent closure, and do not assume a scheduled route always operates.

### Pair dispositions reaffirmed

- 01516→01517 (Toyotomi→Rebun): road to Wakkanai Port, then a date-valid Wakkanai→Kafuka sailing. Not a direct municipality-centroid ship leg.
- 01517→01518 (Rebun→Rishiri): Kafuka→Oshidomari service is supported by the operator timetable; retain the date-specific connection check.
- 01519→01214 (Rishirifuji→Wakkanai): road to Oshidomari Port, then scheduled ship to Wakkanai; not a direct centroid edge.
- 01361→01367 (Esashi→Okushiri): Esashi Port→Okushiri Port is supported by the operator timetable, with 2h20 scheduled crossing in December; retain terminal and road connector requirements.
- 01367→01362 (Okushiri→Kaminokuni): no direct sailing established; return to Esashi Port and continue by road.
- 02446→01216→01202→01484 (Hashikami→Ashibetsu→Hakodate→Haboro): inland/mainland municipality jumps; classify as road graph/order diagnostics, not ferry legs.
- 01695–01700 Northern Territories legacy codes: keep blocked from ordinary public route playback. Do not create public ferry links or mark them as normally visited. Preserve source records and require a deliberate product policy for territorial/access representation.

### Decision

The Hokkaido ferry services are now supported by operator timetables, but route acceptance still requires terminal-coordinate provenance, road-to-terminal geometry, the selected sailing calendar, and a licensed ship geometry or permitted schematic terminal chord. The Okushiri example confirms that live operating status must be represented independently. No route geometry, port coordinates, schematic chord, municipality order, playable manifest, or production data was changed.


## Nineteenth pair-by-pair review: Seto Inland Sea terminal routes and current Shikoku Kisen services (2026-12-18)

### Naoshima / Teshima / Inujima: current operator route pages

Shikoku Kisen's official route pages currently publish separate passenger and ferry services:
- Uno Port ↔ Miyanoura Port (Naoshima): regular ferry, approximately 20 minutes; vehicle carriage is listed.
- Uno Port ↔ Honmura Port (Naoshima): passenger boat, approximately 20 minutes.
- Takamatsu Port ↔ Miyanoura Port (Naoshima): regular ferry, approximately 50 minutes outbound and 60 minutes return in the currently displayed schedule.
- Miyanoura Port (Naoshima) ↔ Ieura Port (Teshima) ↔ Inujima: express passenger service; the 2026-12-18 operation page reported no Inujima call that day because the Inujima Seirensho Museum was closed. Miyanoura–Ieura is approximately 22 minutes.
- Uno Port ↔ Seto Port (Naoshima) is not available to general passengers; exclude it from a normal passenger route.
Sources: https://shikokukisen.com/en-routes/ ; https://shikokukisen.com/uno-miyanoura-ferry-unko/ ; https://shikokukisen.com/uno-honmura-passenger-unko/ ; https://shikokukisen.com/takamatsu-miyanoura-ferry-unko/ ; https://shikokukisen.com/miyanoura-ieura-inujima-express-unko/ .

The operator's notices also show that a service may be suspended or an intermediate call omitted on a specific day due to weather or facility closure. Keep the route's scheduled call pattern and same-day operating status separate.

### Kamijima / Imabari access

Kamijima Town's official regional transport material describes an Imabari-side route to Yuge Port via named intermediate ports, including Tomoura (Oshima), Kiura (Hakatajima), Iwagi Port, Sashima Port and other local terminals. It also identifies a separate short ferry between Kamiyuge Port and Karo-to Port on Innoshima, and states that the Yumesima Kaido bridges connect Yuge, Sashima, Ikina and Iwagi for road travel. Source: https://www.town.kamijima.lg.jp/uploaded/life/25530_98046_misc.pdf .
This supports an operator/port-network candidate for Imabari→Kamijima, but not a single direct centroid-to-centroid crossing. The final route must select the exact port call, current timetable, and road-accessible island chain.

### Pair dispositions

- 37206→37322 (Sanuki→Tonosho): no direct service established. Use the actual Takamatsu or another published Shodoshima terminal and road access; do not use a Sanuki-centroid sea chord.
- 37324→37364 (Shodoshima→Naoshima): no direct sailing established by the current operator route list. Connect through a published mainland hub/port; do not infer a direct island crossing.
- 38202→38356 (Imabari→Kamijima): scheduled port-network candidate via the actual intermediate ports to Yuge or another town terminal. Exact sailing and selected terminal sequence still need current operator timetable verification.
- 37364→39205 (Naoshima→Tosa): route-order artifact; use Uno/Takamatsu and verified mainland roads, not a direct ferry.
- 38356→45208 (Kamijima→Miyazaki): route-order artifact; no direct sailing established.
- 45431→47353 (Miyazaki-side municipality→Tokashiki): route-order artifact; Tokashiki access is via Naha Tomari Port, so the national route must use mainland road/port access and a separate Okinawa ferry service.
- 34431→32203 (Osakikamijima→Hamada): route-order artifact. Use a verified Takehara-side terminal and mainland road network; no direct Osakikamijima–Hamada sailing is established.

### Decision

Current operator evidence now gives exact Naoshima route terminals and sample scheduled durations, and a named multi-port Imabari–Kamijima access chain. It also confirms that some island services are passenger-only or may omit calls on specific dates. No route geometry, terminal coordinates, schematic chord, municipality order, playable manifest, or production data was changed.


## Twentieth pair-by-pair review: Sado and Awashima terminal and winter timetable checks (2026-12-18)

### Sado Kisen: Sado access is via Niigata or Naoetsu terminals

Sado Kisen's official December 2026 timetable confirms:
- Niigata Port ↔ Ryotsu Port (Sado): car ferry 2 hours 30 minutes; jetfoil 1 hour 7 minutes.
- The December 1–31 operator timetable lists the seasonal departure sets separately for each vessel type and direction.
- The official timetable also publishes a separate Naoetsu–Ogi route; do not substitute it for Niigata–Ryotsu without matching the actual visit order and sailing date.
Sources: https://www.sadokisen.co.jp/en/reservation/timetables/ ; https://www.sadokisen.co.jp/reservation/timetables/?route=1 .

### Awashima Kisen: current winter timetable exists, but exact sailing needs transcription

Awashima Kisen's official timetable page currently publishes separate 2026 March–September and 2026 October–2027 February timetables for the Iwafune Port ↔ Awashima Port route. The page also states that freight/vehicle acceptance closes 20 minutes before departure. Source: https://awashimakisen.co.jp/schedule.html .
The winter schedule is displayed as a downloadable timetable image/PDF on the operator page; this review has not yet transcribed the exact selected-day departures. Do not invent a daily frequency or crossing duration from the route listing alone.

### Pair dispositions

- 15342→15224 (Yahiko→Sado): **route-order artifact.** Road to Niigata Port or Naoetsu Port, then use the corresponding Sado Kisen route; there is no Yahiko–Sado direct sailing.
- 15224→15307 (Sado→Seiro): **port-jurisdiction mismatch.** Sado Kisen arrives at Niigata Port in Niigata City (or Ogi at Naoetsu), not at Seiro Town. Replace the centroid edge with a verified terminal node and road travel.
- 15307→15586 (Seiro→Awashimaura): **route-order artifact.** Awashima Line departs Iwafune Port in Murakami City, not Seiro. Route by road to Iwafune Port before boarding.
- 15586→15212 (Awashimaura→Murakami): **supported service candidate.** The operator publishes a current winter 2026-10–2027-02 timetable for Iwafune–Awashima. Exact selected-day sailing and duration must be transcribed from the operator's schedule before manifest acceptance.

### Decision

Sado's current timetable durations and terminal choices are now grounded in the operator's official schedule. Awashima's current winter timetable is located, but its exact selected-day time has not been transcribed; keep the crossing as a candidate only. No terminal coordinates, ship geometry, schematic chord, municipality order, playable manifest, or production data was changed.


## Twenty-first implementation pass: Sado transfer plan with verified operator terminals (2026-12-18)

### Terminal identities and operator timetable

Sado Kisen's official terminal guides identify the actual terminals and addresses:
- Niigata Port / Sado Kisen Terminal: 9-1 Bandaijima, Chuo-ku, Niigata City, Niigata 950-0078. https://www.sadokisen.co.jp/en/access-map/terminal-guide-niigata/
- Ryotsu Port Terminal: 353 Ryotsuminato, Sado City, Niigata 952-0014. https://www.sadokisen.co.jp/en/access-map/terminal-guide-ryoutsu/

For December 1–31, 2026, the official car-ferry timetable publishes:
- Niigata → Ryotsu: 06:00–08:30, 09:25–11:55, 12:35–15:05, 16:05–18:35, 19:30–22:00.
- Ryotsu → Niigata: 05:30–08:00, 09:15–11:45, 12:45–15:15, 16:05–18:35, 19:30–22:00.
Official source: https://www.sadokisen.co.jp/en/reservation/timetables/

### Transfer-plan replacement

The old centroid-to-centroid edge for Yahiko Town (15342) → Sado City (15224) is rejected. The replacement plan is:
1. Finish the Yahiko municipality visit node.
2. Follow verified car-road geometry from that visit node to **Niigata Port / Sado Kisen Terminal**.
3. Change to ship mode and sail **Niigata Port → Ryotsu Port** on a selected date-valid car-ferry departure. Use the official 2h30 scheduled duration; do not infer duration from chord distance.
4. Resume car mode at **Ryotsu Port** and follow verified car-road geometry to the Sado City municipality visit node.
5. Keep the ship chord distance approximate if detailed licensed ship geometry is unavailable; only use the two verified terminal coordinates, and record the published 2h30 duration separately.

The next Sado → Seiro edge must not depart from a Sado municipality centroid or arrive at Seiro Town. The ferry returns to Niigata Port; only after arrival should the itinerary use mainland road geometry to reach the next municipality visit. This breaks the incorrect direct island-to-Seiro link.

### Acceptance status and blockers

- Operator, exact terminal names, terminal addresses, route direction, December timetable, and scheduled duration: **verified**.
- Terminal coordinates suitable for a map node, with reusable coordinate provenance/license: **not yet accepted**. Addresses and terminal guide pages are not themselves a coordinate license.
- Road-only geometry from Yahiko visit point to Niigata terminal and Ryotsu terminal to Sado visit point: **not yet generated**.
- Ship geometry or approved schematic two-point chord: **not yet generated**.
- Therefore this is an implementation-ready transfer plan, not a resolved/playable v2 leg. The route remains research-only until the coordinate, road geometry, and geometry-license gates pass.

No municipality order, route geometry, production data, current UI, or Render deployment was changed in this pass.


## Twenty-second implementation pass: Wakkanai–Rishiri–Rebun transfer chain (2026-12-18)

### Confirmed operator terminals and winter schedule

Heart Land Ferry's official 2026 timetable confirms the November 1–December 31 sailing pattern:
- Wakkanai Port → Kafuka Port (Rebun): 06:35–08:30 and 14:10–16:05 (1h55).
- Wakkanai Port → Oshidomari Port (Rishiri): 06:55–08:35 and 14:00–15:40 (1h40).
- Oshidomari Port → Kafuka Port: 16:00–16:45 (45 min); the reverse Kafuka → Oshidomari is 16:25–17:10.
Official operator source: https://heartlandferry.jp/english/

Terminal references:
- Wakkanai Port Ferry Terminal: 2-7-1 Kaiun, Wakkanai City, Hokkaido.
- Oshidomari Port Ferry Terminal: 235 Oshidomari Komachi, Rishirifuji-cho, Rishiri District, Hokkaido.
- Kafuka Port Ferry Terminal: Kafuka, Rebun-cho, Rebun District, Hokkaido.
Operator terminal listing: https://willer-travel.com/en/ferry/carrier/69.html . The operator's access guide also describes Wakkanai-to-Kafuka (1h55) and Kafuka-to-Oshidomari (45 min): https://www.heartlandferry.jp/wp/wp-content/uploads/2025/01/6ed126b528389c909995a8ed8cd099c8.pdf

### Transfer-plan replacement

For the draft municipality sequence that enters Rebun and Rishiri:
1. Reach Wakkanai Port by verified car-road geometry.
2. For Rebun, take Wakkanai → Kafuka (1h55), then drive from Kafuka to the Rebun municipality visit node.
3. To reach Rishiri after Rebun, drive back to Kafuka and use Kafuka → Oshidomari (45 min) where the selected service-day timetable supports the sailing. Resume car mode at Oshidomari and drive to the Rishiri visit node.
4. If the municipality order requires Rishiri before Rebun, use Wakkanai → Oshidomari (1h40), then Oshidomari → Kafuka (45 min) on the winter sailing pattern; do not draw a direct municipality-centroid edge.
5. Return from the island terminal to Wakkanai only using a date-valid operator sailing, then continue the mainland road route.

The actual winter schedule has a single island-to-island sailing each way, so the route builder must validate connection feasibility and waiting time rather than treating the chain as an always-available immediate transfer.

### Acceptance status

- Operator and exact terminal identities: supported by operator route/timetable and terminal directory.
- Current 2026 winter sailing times and scheduled durations: verified from operator timetable.
- Reusable terminal coordinate provenance/license: not yet accepted.
- Road-only geometry to/from each port: not yet generated.
- Ship line geometry or two-point schematic chord: not yet generated.
- Thus this is a port-sequence implementation plan, not a playable v2 route. The route remains research-only until coordinate, road-geometry, and ship-geometry/license checks pass.

No municipality order, geometry, production data, current UI, or Render deployment was changed.


## Twenty-third pair-by-pair review: Oki Islands current operator calls and inter-island links (2026-12-18)

### Municipality code correction

The 2026 municipality code list confirms:
- 32525 = Ama Town (海士町)
- 32526 = Nishinoshima Town (西ノ島町)
- 32527 = Chibu Village (知夫村)
- 32528 = Okinoshima Town (隠岐の島町)

Source: https://nlftp.mlit.go.jp/ksj/gml/codelist/AdminAreaCd.html . Do not label 32527 as Okinoshima Town; that is 32528.

### Oki Kisen: dated mainline ferry operation and calls

The Oki Kisen official operating-status page checked on 2026-12-18 at 06:30 reports its conventional ferries (Oki, Kuniga, Shirashima) in regular operation; the Rainbow Jet fast ferry is in scheduled dry-dock suspension through 2027-02-28. Its 2026-12-18 timetable snapshot lists:
- Shichirui Port (Matsue) departure 09:00, Saigo arrival 11:25, departure 12:00, Hishiura arrival 13:10 / departure 13:30, Beppu arrival 13:45.
- Sakaiminato departure 14:10, Kurii arrival 16:35 / departure 16:40, Beppu arrival 17:10 / departure 17:20, then Saigo arrival 18:35. The table's Hishiura call is not given a clock time for this sailing, so do not invent one.
- The operator explicitly states that an additional inter-island vessel service connects Beppu (Nishinoshima), Hishiura (Ama), and Kurii (Chibu), and can be used for transfers.

Official dated source: https://www.oki-kisen.co.jp/situation/ .

### Inter-island operator and current timetable evidence

Oki Kanko's official page identifies two inter-island vessels, Isokaze and Ferry Dozen, serving the three Dozen islands and names the terminals:
- Beppu Port (Nishinoshima Town)
- Hishiura Port (Ama Town)
- Kurii Port (Chibu Village)

The same page links the 2026 Isokaze and Ferry Dozen timetables. Its current information describes Beppu–Hishiura as approximately 7 minutes and the journey to Chiburi Island as approximately 20 minutes; these are broad route descriptions, not substitutes for a selected sailing's exact departure/arrival times. A June 25, 2026 operator notice confirms the updated timetable was approved by the transport bureau. Sources:
- https://www.okikankou.com/inter-island-ferry/
- https://www.okikankou.com/2026/06/25/isokaze-dozen-change-timetable-2/
- https://www.okikankou.com/2025/12/03/timetable-r8/

### Pair dispositions

| Draft pair | Municipality identity | Revised treatment |
| --- | --- | --- |
| 32201→32527 | Matsue City → Chibu Village | **Port-access correction and scheduled-service candidate.** Drive to a verified mainland terminal, then use the Oki Kisen sailing that actually calls at Kurii Port. The 2026-12-18 Sakaiminato sailing lists Kurii as a call; do not use a Matsue-centroid-to-Chibu-centroid chord. |
| 32527→32526 | Chibu Village → Nishinoshima Town | **Supported inter-island service candidate.** Use Kurii Port → Beppu Port via the current Isokaze/Ferry Dozen schedule or a selected Oki Kisen sailing that serves both terminals. Confirm the chosen date, direction, and exact departure/arrival times. |
| 32526→32525 | Nishinoshima Town → Ama Town | **Supported inter-island service candidate.** Use Beppu Port → Hishiura Port on the current inter-island service; do not assume a direct municipal-center connection. |
| 32525→32206 | Ama Town → Yasugi City | **Mainland-return correction.** Return from Hishiura via a published Oki Kisen port call (or a verified connection through Beppu/Kurii) to Shichirui or Sakaiminato, then continue by road. There is no direct Hishiura–Yasugi sailing. |

### Acceptance status and blockers

- Municipality code identities and named port jurisdictions: verified from MLIT and operator sources.
- Mainline ferry service and 2026-12-18 operating status/call snapshot: verified.
- Inter-island operator and three-port network: verified; 2026 timetable is published, but the exact selected sailing for each desired direction still needs transcription and connection validation.
- Terminal coordinates with reusable provenance/license: not yet accepted.
- Road-only geometry from the mainland visit to the selected departure port, and from each island port to its municipality visit node: not yet generated.
- Ship navigation geometry or approved schematic terminal chord: not yet generated.
- Do not put the player's car aboard a ship; the game switches to ship mode at the port and resumes car mode after arrival.

This is a terminal-based route plan, not a resolved/playable v2 transfer. No route order, geometry, production data, UI, or Render deployment was changed.


## Twenty-fourth implementation pass: Awashima winter timetable and port transfer (2026-12-18)

### Official operator schedule located and cross-checked

Awashima Kisen's official timetable page publishes a dedicated schedule for October 2026–February 2027, alongside the March–September 2026 schedule. The page also states that cargo/vehicle acceptance closes 20 minutes before departure. Official source: https://awashimakisen.co.jp/schedule.html .

The winter timetable's date-specific pattern was cross-checked against the December 2026 sailing listing:
- Iwafune Port → Awashima (Uchiura Port): 15:00–16:35 daily during the late-December pattern.
- Awashima → Iwafune Port: 08:00–09:35 daily.
- Additional sailings (for example, 10:15 from Iwafune and 12:45 from Awashima) operate only on specified weekdays in the timetable period; they must not be treated as daily.
- The crossing duration is 1 hour 35 minutes.
- The schedule changes by date and weekday. From December 29 through February 28, the listed basic pattern is one round trip per day; the selected game date must be checked against the exact timetable row and same-day operation notice.

The official operator page is the schedule authority. The dated December sailing listing is a secondary cross-check, not a substitute for the operator timetable:
- https://awashimakisen.co.jp/schedule.html
- https://funeco.jp/ship/new-awashima/operation/

### Transfer-plan correction for the unresolved Awashima pair

For the road-draft pair 15586→15212 (Awashimaura Village → Murakami City):
1. End the Awashimaura municipality visit at a verified point reachable by local road from Uchiura Port.
2. Drive to Uchiura Port and switch from car mode to ship mode.
3. Use the date-valid Awashima Kisen sailing Uchiura → Iwafune Port. In the December 29–February 28 base timetable, the published departure is 08:00 and arrival 09:35.
4. Resume car mode at Iwafune Port and follow road-only geometry to the Murakami municipality visit node.
5. For the reverse transfer, use a date-valid Iwafune → Uchiura sailing; the late-December base timetable lists 15:00–16:35. Do not assume the extra weekday sailings operate every day.

### Acceptance status and blockers

- Operator, route endpoints, winter timetable period, and 1h35 scheduled duration: supported by the official operator timetable and cross-checked against the December sailing listing.
- Exact selected-date departure availability and same-day operational status: must be checked at runtime; weather and operator notices can cancel sailings.
- Terminal coordinates with reusable provenance/license: not yet accepted.
- Road-only geometry between Awashimaura visit point and Uchiura Port, and Iwafune Port and Murakami visit point: not yet generated.
- Ship geometry or approved schematic two-terminal chord: not yet generated.
- No municipality order, route geometry, manifest, production data, UI, or Render deployment was changed.

This advances the Awashima transfer from an unverified service candidate to a timetable-supported terminal plan, but it is still not a resolved/playable v2 leg.


## Twenty-fifth implementation pass: Kagoshima–Amami–Okinawa and Yakushima/Tanegashima timetable network (2026-12-18)

### Distinct official route systems

Kagoshima Prefecture's official route list distinguishes the following systems; they must not be collapsed into one continuous direct-ferry graph:
- Mishima route: Kagoshima ⇄ Takeshima ⇄ Iojima ⇄ Kuroshima.
- Toshima route: Kagoshima ⇄ Kuchinoshima ⇄ Nakanoshima ⇄ Suwanosejima ⇄ Tairajima ⇄ Akusekijima ⇄ Kodakarajima ⇄ Takarajima ⇄ Naze (Amami Oshima).
- Tanegashima/Yakushima routes: Kagoshima ⇄ Tanegashima; Kagoshima ⇄ Yakushima; Kagoshima ⇄ Tanegashima ⇄ Yakushima; Ibusuki ⇄ Tanegashima ⇄ Yakushima; Kuchinoerabu ⇄ Yakushima ⇄ Tanegashima.
- Amami/Okinawa main route: Kagoshima ⇄ Naze ⇄ Kametoku ⇄ Wadomari ⇄ Yoron ⇄ Motobu ⇄ Naha.
- Amami Setouchi routes: Koniya ⇄ Kakeroma (Seso/Ikuma) and Koniya ⇄ Ukejima ⇄ Yorojima.
Official prefectural route list: https://www.pref.kagoshima.jp/ac08/pr/gaiyou/kotu/ship.html .

### Amami–Okinawa trunk: two operators, dated sailing calendars

Marix Line's official November 2026–February 2027 timetable publishes the Kagoshima New Port → Naze → Kametoku → Wadomari → Yoron → Motobu → Naha call sequence. Its official date-specific page for Friday 2026-12-18 reports Queen Coral Plus operating normally and gives:
- Kagoshima New Port departure 18:00 (Dec 18)
- Naze arrival 05:00 / departure 05:50 (Dec 19)
- Kametoku arrival 09:10 / departure 09:40
- Wadomari arrival 11:30 / departure 12:00
- Yoron arrival 13:40 / departure 14:10
- Motobu arrival 16:40 / departure 17:10
- Naha arrival 19:00
Sources: https://marixline.com/assets/library/286bb19c976cb5de3c14b193df05034c.pdf and https://marixline.com/en/service/downstream20261218/ .

A-Line Ferry's official December 2026–February 2027 schedule also publishes the Kagoshima New Port–Naze–Kametoku–Wadomari–Yoron–Motobu–Naha route. The published timetable gives the same trunk port sequence but ship-specific sailing calendars differ; the route builder must choose a date-valid operator sailing and must not merge the two operators into a fictitious daily service. Sources:
- https://www.aline-ferry.com/kagoshima/time/
- https://www.aline-ferry.com/cms/wp-content/uploads/2022/02/c621e127d212ef2bed4c5e76704845b4.pdf

The separate Amami Kaiun/Kikai route serves Wan (Kikai), Naze, Koniya, and Hentona/Hirono (Tokunoshima) according to its own operator sailing calendar. The official December 2026 vessel allocation sheet distinguishes Ferry Amami and Ferry Kikai and their individual service dates. Do not infer a daily call at every terminal or a direct China–Yoron service from the trunk timetable:
- https://www.daiichikaiun.co.jp/wordpress/wp-content/uploads/2026/12/dc7eec52fbca3b6256e479d5c2d4bc7b.pdf

### Yakushima and Tanegashima: current winter timetable

Toppy & Rocket's official winter timetable applies 2026-10-01 through 2027-02-28. It publishes separate port pairs and calls, including:
- Kagoshima → Tanegashima (Nishinoomote): direct services, plus specific sailings via Yakushima.
- Kagoshima → Yakushima: arrivals are at either Miyanoura or Anbo; some sailings call at Nishinoomote en route.
- Tanegashima (Nishinoomote) → Yakushima: winter schedule lists 09:30–10:20 to Miyanoura, 11:45–12:40 to Anbo, 14:40–15:30 to Miyanoura, and 16:25–17:20 to Anbo.
- Yakushima → Tanegashima: schedule lists 07:00–07:50 from Anbo, 10:05–10:55 from Miyanoura, 12:55–13:50 from Anbo, and 15:45–16:30 from Miyanoura.
The operator warns that Yakushima departures/arrivals may change between Miyanoura and Anbo due to sea conditions. The date-specific operator status page checked 2026-12-18 reported normal operation at 08:07, with final decisions one hour before departure.
Sources:
- https://www.tykousoku.jp/fare_time/
- https://www.tykousoku.jp/etc/operation.php

Yakushima Town's official access guide separately lists car-ferry services (Ferry Yakushima 2, Ferry Hibiscus, Ferry Taiyo 2) and high-speed passenger jetfoil services. These are distinct modes/operators and must not be interchanged when building a route leg:
https://www.town.yakushima.kagoshima.jp/soshiki/kanko_machizukuri/kankosushin/kankosite_English/568.html .

### Revised dispositions for the affected draft sequence

| Draft pair / sequence | Finding | Route-model correction |
| --- | --- | --- |
| 46505→46502 (Yakushima→Minamitane) | **Scheduled island-to-island service supported.** Toppy & Rocket publishes direct Nishinoomote–Miyanoura/Anbo calls in the winter timetable. | Use the actual departure/arrival ports and the selected date's sailing; add road-to-port connectors on both islands. |
| 46213→46220 (Nishinoomote→Minamisatsuma) | **Not a direct ferry route.** The official route network does not show this pair. | Use Nishinoomote Port to a verified Kagoshima-side port, then mainland road travel; do not draw a sea chord to Minamisatsuma. |
| 46201→46304 (Kagoshima City→Toshima Village) | **Toshima route candidate confirmed.** Actual departure is Kagoshima Port; the route has named intermediate island calls. | Select the sailing and exact island terminal matching the visited municipality; don't jump directly from Kagoshima municipality center. |
| 46304→46303 (Toshima Village→Mishima Village) | **No through service established.** The prefecture lists separate Toshima and Mishima route systems. | Return to a verified Kagoshima terminal and transfer to the Mishima service; no direct island-to-island chord. |
| 46303→46529 (Mishima Village→Kikai Town) | **No direct route established.** Mishima and Kikai/Amami routes are separate. | Return via the correct Mishima route terminal and connect to a published Amami/Kikai service. |
| 46529→46222 (Kikai Town→Amami City) | **Kikai route candidate supported.** Wan Port and Naze Port belong to the separate Kikai service network. | Select exact operator sailing date, direction, and call sequence; use Wan and Naze terminal nodes. |
| 46525→46531 (Setouchi Town→Amagi Town) | **No direct sailing established by the reviewed trunk sources.** | Use Koniya/Setouchi's own local route network to reach Naze or another verified hub, then the scheduled Tokunoshima port call; don't connect municipality centers directly. |
| 46532→46533 (Isen Town→Wadomari Town) | **Municipality-to-port mismatch.** The trunk route calls at Kametoku Port (Tokunoshima) and Wadomari Port (Okinoerabu); Kametoku is not Isen's municipality center. | Road to Kametoku Port from the relevant Tokunoshima visit point, then use the scheduled Kametoku→Wadomari sailing. Confirm local jurisdiction/road connector before acceptance. |
| 46533→43213 (Wadomari→Uki City) | **No direct route.** | Continue only via the scheduled Yoron/Motobu/Naha sequence or return on a valid northbound sailing to Kagoshima; then use mainland road geometry. |
| 46534→46535 (China Town→Yoron Town) | **No direct route established.** The China Port call is not supported as an active regular direct China–Yoron connection in the reviewed sources. | Use the selected Kikai/Amami service to a verified hub and the trunk route's actual Yoron Port call; do not draw a direct edge. |
| 46535→43213 (Yoron→Uki City) | **No direct route.** | Use Yoron→Motobu/Naha or return to Kagoshima on a date-valid sailing, then road to Uki. |

### Important playback and schedule rules

- A sailing timetable is not a guarantee of operation. The official 2026-12-18 Marix and Toppy status pages demonstrate date-specific operational status; the app must separately model planned timetable, service calendar, and same-day cancellation/conditional operation.
- The two Amami trunk operators have distinct vessels and sailing calendars. A route cannot switch operator mid-voyage unless the itinerary explicitly disembarks and the selected next service is available.
- The route should not transport the player's car aboard a ship. Stop car movement at the departure terminal, advance ship mode according to the selected sailing, and resume car mode at the arrival terminal.
- Jetfoil services are passenger-only; car-ferry routes and passenger jetfoil routes must remain distinct in the data.
- Exact terminal coordinates with reusable provenance/license, road-only access geometry, and licensed ship geometry remain unaccepted. Timetable information alone does not make a playable leg.
- The date-specific sailing examples above are evidence samples, not hard-coded permanent service durations.

This pass updates only the research ledger. It does not change municipality order, route geometry, v2 manifest, production app data, UI, or Render deployment.


## Twenty-sixth pair-by-pair review: Himeshima, Osakikamijima, Oki mainland access, and road-only gaps (2026-12-18)

### Municipality identities

The unresolved-pair codes resolve as follows:
- 44209 = Bungotakada City; 44322 = Himeshima Village.
- 34203 = Takehara City; 34431 = Osakikamijima Town.
- 32505 = Yoshika Town; 32528 = Okinoshima Town.
- 31203 = Kurayoshi City.
- 33204 = Tamano City; 33211 = Bizen City.
- 35215 = Shunan City.
Sources: MLIT administrative-code list https://nlftp.mlit.go.jp/ksj/gml/codelist/AdminAreaCd.html ; e-Stat/municipality code directory https://www.ecitizen.jp/Sac/44 and https://www.ecitizen.jp/Sac/33 ; Statistics Bureau 2026 municipality table https://www.stat.go.jp/data/s-sugata/pdf/all_shi.pdf .

### Himeshima: actual port is in Kunisaki, not Bungotakada

Himeshima Village's official access page publishes the Himeshima–Imi ferry, approximately 20 minutes, with 11 daily round trips during December–March because the twelfth service is suspended from December 1 through March 31. The mainland terminal is **Imi Port in Kunisaki City**, not Bungotakada City. Official source: https://www.himeshima.jp/access/ .
Oita Prefecture's port list confirms Imi is a Kunisaki port and Himeshima Port belongs to Himeshima Village: https://www.pref.oita.jp/soshiki/17300/regionalports.html .

The official Suonada Ferry route is Tokuyama Port (Shunan City) ↔ Takedaizu Port (Kunisaki City), five scheduled daily round trips in its regular timetable, with a 2-hour crossing. The operator's current notice suspends the late-night fifth sailing through March 31, 2027; the remaining published departures are Tokuyama 02:00/07:20/12:00/16:40 and Takedaizu 04:20/09:40/14:20/19:00. Sources: https://www.suonada.co.jp/c_searoute.html ; https://www.suonada.co.jp/c_timetable.html .

### Pair dispositions

| Draft pair | Identity | Correct treatment |
| --- | --- | --- |
| 44209→44322 | Bungotakada City → Himeshima Village | **Port-access correction.** This is not a direct ferry from Bungotakada. Use road geometry to Imi Port (Kunisaki), then the Himeshima Village ferry to Himeshima Port. |
| 44322→35215 | Himeshima Village → Shunan City | **Two-port-network transfer, not a direct sailing.** Return Himeshima Port → Imi Port, drive across Kunisaki to Takedaizu Port, take Suonada Ferry to Tokuyama Port, then drive to the Shunan municipality visit node. Validate the chosen connection against both service calendars and road time. |
| 32505→32528 | Yoshika Town → Okinoshima Town | **Mainland-to-Oki port access.** Drive from Yoshika to Shichirui Port or Sakaiminato Port, then use the date-valid Oki Kisen sailing to Saigo Port. Do not draw a direct Yoshika-centroid-to-island chord. |
| 32528→31203 | Okinoshima Town → Kurayoshi City | **Return-to-mainland correction.** Drive to Saigo Port, use an Oki Kisen sailing to Shichirui or Sakaiminato according to the actual selected call pattern, then continue by road to Kurayoshi. The Oki Kisen 2026-12-18 timetable demonstrates the Shichirui–Saigo service and island calls; same-day status and seasonal calls must be checked. Source: https://www.oki-kisen.co.jp/situation/ . |
| 34203→34431 | Takehara City → Osakikamijima Town | **Scheduled ferry connection supported.** Sanyo Shosen's official timetable connects Takehara Port with Tarumi Port and Shiraizu Port on Osakikamijima, with frequent daily sailings and crossing times of approximately 20–25 minutes. Choose the correct island terminal for the municipality visit and road connector. Source: https://sanyo-shosen.jp/time.html . |
| 33204→33211 | Tamano City → Bizen City | **Road-only routing failure, not a ferry.** Both are mainland municipalities. The failed ORS edge must be retried with road-only geometry/waypoints; do not create a sea link. |
| 33211→28220 | Bizen City → Kasai City | **Road-only routing failure, not a ferry.** Both are mainland municipalities. Rebuild as a road route with alternate snapped endpoints/waypoints; do not add a sea chord. |

### Service-status and route-mode notes

- The old Takehara–Osakikamijima/Oosakishimojima passenger high-speed service operated by Habu Shosen was suspended from 2025-04-01; do not use it. The current Sanyo Shosen car-ferry service to Tarumi/Shiraizu is a separate active route. Sources: https://habushosen.jp/timetable/timetable03 and https://sanyo-shosen.jp/time.html .
- The Himeshima and Suonada route calendars must be checked separately; the national route cannot assume an immediate transfer at Imi/Takedaizu.
- Oki ferry calls differ by vessel/date and the Rainbow Jet is in winter dry-dock suspension; use conventional ferry sailings only where the selected date and port calls match.
- The player vehicle remains at the departure port while ship mode runs; it is not carried aboard any vessel.
- Exact terminal coordinates with reusable provenance/license, road-only connector geometry, and licensed ship geometry are still not accepted for these pairs.

This pass classifies four sea-network pairs as terminal-based transfers and three apparent sea gaps as road-only routing failures or port-access issues. It does not modify municipality order, route geometry, manifest, production app, UI, or Render deployment.


## Twenty-seventh pair-by-pair review: Tokyo mainland-to-Izu chain and island-to-island service corrections (2026-12-18)

### Municipality identity and draft chain

The unresolved road-graph sequence contains these Tokyo-area municipality IDs:
- 13209 = Machida City (町田市)
- 13364 = Kozushima Village (神津島村)
- 13363 = Niijima Village (新島村)
- 13361 = Oshima Town (大島町)
- 13381 = Miyake Village (三宅村)
- 13382 = Mikurajima Village (御蔵島村)
- 13401 = Hachijo Town (八丈町)
- 13402 = Aogashima Village (青ヶ島村)

This sequence contains a mainland-to-island access transition, a direct Izu-chain ferry segment, a separate Oshima-to-Miyake network transfer, and a distinct Hachijojima–Aogashima operator. It must not be treated as seven arbitrary municipality-center sea chords.

### Official Tokai Kisen winter timetable (2026-10-01 to 2027-04-04)

Tokai Kisen's official English timetable page states that its published timetable applies July 1, 2026–April 4, 2027. The current PDF contains the winter schedule for October 1–April 4:
https://www.tokaikisen.co.jp/en/time_price/guide/
https://www.tokaikisen.co.jp/wordpress/wp-content/uploads/2026/08/d0cb91738f737fd5ca3757451963dce2.pdf

The winter large passenger ship route is published as:
- Tokyo Takeshiba departure 22:30.
- Miyakejima arrival next day 05:00 / departure 05:10.
- Mikurashima arrival 06:00 / departure 06:05.
- Hachijojima arrival 08:55.
- Reverse: Hachijojima departure 09:40; Mikurashima 12:35 / 12:40; Miyakejima 13:35 / 13:45; Tokyo arrival 19:50.
This is a daily service in the winter timetable, subject to same-day operating status and weather.

The separate Tokyo–Oshima/Toshima/Niijima/Shikinejima/Kozushima jetship timetable uses day codes and seasonal calendars. The winter PDF shows a Kozushima departure 12:50, Shikinejima 13:15/13:20, Niijima 13:30/13:35, Toshima 14:34/14:35, and Oshima 15:05 on the applicable service-day pattern. The exact calendar day code must be validated for the simulated date. Jetships are passenger services and are not vehicle-carrier ferries.
Official schedule source: https://www.tokaikisen.co.jp/wordpress/wp-content/uploads/2026/08/d0cb91738f737fd5ca3757451963dce2.pdf .

Tokyo Metropolitan Government's UMISORA operator directory confirms the operator network:
- Tokai Kisen: Takeshiba ↔ Oshima, Toshima, Niijima, Shikinejima, Kozushima; and Takeshiba ↔ Miyakejima, Mikurashima, Hachijojima.
- Shinshin Kisen: Shimoda ↔ Toshima, Niijima, Shikinejima, Kozushima.
- Izu Shoto Kaihatsu: Hachijojima ↔ Aogashima.
- Ferryboat Nishiki: Niijima ↔ Shikinejima.
Sources: https://www.islandaccess.metro.tokyo.lg.jp/en/ and https://www.islandaccess.metro.tokyo.lg.jp/en/faq/101/ .

### Revised pair dispositions

| Draft pair | Municipality identity | Revised route treatment |
| --- | --- | --- |
| 13209→13364 | Machida City → Kozushima Village | **Mainland port access plus scheduled passenger ship.** Road-only route from the Machida visit point to Takeshiba Passenger Ship Terminal; then use a date-valid Tokai Kisen or Shinshin Kisen service calling at Kozushima. The road route does not end at the Kozushima centroid; the ship terminates at the operator's actual Kozushima berth. |
| 13364→13363 | Kozushima Village → Niijima Village | **Scheduled island-chain service supported.** Tokai Kisen's winter timetable includes Kozushima → Shikinejima → Niijima on the applicable day-code service. The published sample is Kozushima 12:50, Shikinejima 13:15/13:20, Niijima 13:30/13:35. Validate the service-day calendar and terminal berth before use. |
| 13363→13361 | Niijima Village → Oshima Town | **Scheduled service candidate supported, but day-code gated.** Tokai Kisen's reverse island-chain service includes Niijima → Toshima → Oshima. Use the actual service-day column and the correct Niijima/Oshima berths; do not assume a daily direct boat. |
| 13361→13381 | Oshima Town → Miyake Village | **No direct scheduled Tokai Kisen island-to-island service established in the reviewed winter timetable.** Return from Oshima to Takeshiba or another verified mainland terminal on a date-valid service, use road geometry across the mainland to the Takeshiba departure terminal, then board the Tokyo–Miyakejima large passenger ship. Do not draw a direct Oshima–Miyake sea chord. |
| 13381→13382 | Miyake Village → Mikurajima Village | **Daily through-route call supported.** The winter large passenger ship calls Miyakejima 05:00/05:10 then Mikurashima 06:00/06:05. Use the actual ports and daily service calendar. |
| 13382→13401 | Mikurajima Village → Hachijo Town | **Daily through-route call supported.** The same winter service calls Mikurashima 06:00/06:05 and Hachijojima 08:55. Reverse service calls Hachijojima 09:40 and Mikurashima 12:35/12:40. |
| 13401→13402 | Hachijo Town → Aogashima Village | **Separate small passenger-ship operator.** UMISORA identifies Izu Shoto Kaihatsu as the operator for Hachijojima–Aogashima. Tokai Kisen explicitly directs passengers to contact Izu Shoto Kaihatsu for its schedule; no fixed daily sailing time is inferred here. Select a date-valid service directly from the operator before adding the leg. |

### Route-engine constraints and acceptance status

- Tokai Kisen's large passenger ship and high-speed jetship are not interchangeable. The large passenger ship is the relevant winter service for Miyakejima/Mikurashima/Hachijojima; the jetship serves the northern Izu chain.
- The northern chain's day-code calendar must be evaluated for each simulated date. A generic "daily" flag would be incorrect.
- Hachijojima–Aogashima has a separate operator and a separately checked timetable; no departure time should be invented from the Tokai Kisen PDF.
- Oshima→Miyakejima requires a mainland hub transfer in the reviewed timetable, not a direct island-to-island chord.
- Road-to-port connectors, terminal coordinate provenance/license, and ship geometry/license have not yet been accepted. A port sequence alone is not a playable route.
- The player's car stays at the departure terminal during ship mode; no vessel is treated as carrying the game car.

This pass corrects the Izu chain topology and timetable gates in the research ledger only. It does not change ordered municipality IDs, route geometry, v2 manifest, production app data, UI, or Render deployment.


## Twenty-eighth pair-by-pair review: restore Toshima Village to the national visit sequence

The current route-order artifact contains 1,724 municipality IDs and places Niijima Village (13363) immediately before Oshima Town (13361), while Toshima Village (13362) is one of the three road-snap exceptions and is absent from the ordered list. This is a real coverage defect: Toshima is a municipality and has a documented scheduled passenger-ship connection.

The Ministry of Land, Infrastructure, Transport and Tourism's island profile explicitly lists the route chain Tokyo (Takeshiba) – Oshima – Toshima – Niijima – Shikinejima – Kozushima, and separately lists Shimoda – Kozushima – Shikinejima – Niijima – Toshima – Shimoda. Source: https://www.mlit.go.jp/kokudoseisaku/chirit/kokudoseisaku_chirit_tk_000281.html .

### Required order correction

The current route traversal is in the reverse direction through this portion of the Izu chain. Insert Toshima Village (13362) between Niijima Village (13363) and Oshima Town (13361):

- 13364 Kozushima → 13363 Niijima → **13362 Toshima** → 13361 Oshima.
- Replace the single unresolved pair 13363→13361 with two separately unresolved pairs: 13363→13362 and 13362→13361.
- Expected municipality visit count in the corrected review order: 1,725 at this stage. The two Hokkaido road-snap exceptions remain separate, so this is not yet the full 1,727-visit ready route.
- Expected closed-loop edge count for this corrected 1,725-ID review order: 1,726.
- Do not count Toshima as road-connected merely because the ferry service exists. The municipality remains a road-snap exception until the visit-point/port event model and terminal connectors are explicitly represented.

### Coordinate distinction

The Geoshape CODH 2020 census-boundary page reports a Toshima Village boundary centroid at 34.522332 N, 139.279138 E and states CC BY 4.0. Source: https://geoshape.ex.nii.ac.jp/ka/resource/13362.html .

This is a municipality representative point only. It is **not** a verified passenger-ship berth, and must not be used as a port coordinate or as the endpoint of a ship leg. The coordinate may be considered for a municipality visit marker with the required attribution, subject to the project's dataset/version policy. Port coordinates still require their own terminal-level evidence and reuse review.

### Implementation status

- Added `scripts/insert-toshima-visit.mjs` to patch the road-review artifact in a controlled way.
- The script requires exactly one existing unresolved 13363→13361 edge, inserts 13362 between the two municipalities, and replaces the old edge with two unresolved terminal/timetable-review edges.
- It preserves the road-leg geometry unchanged, retains the road-snap exception, marks the result research-only, and refuses repeated or ambiguous application.
- Added automated tests for insertion order, count changes, repeat protection, ambiguous ordering and existing-edge protection.
- This is a review-artifact correction only. It does not create port coordinates, ferry geometry, timetable durations, or a playable manifest.


## Third official-source review: Tokyo Izu Islands and Oki Islands (2026-12-18)

### Tokyo Izu Islands: dated operating-status evidence

- The Tokyo Metropolitan Government UMISORA live operation-status page was checked for 2026-12-18. Its Toshima departures display:
  - Tokai Kisen service 1220: Toshima → Niijima → Shikinejima → Kozushima.
  - Shinshin Kisen service 1500: Toshima → Niijima → Shikinejima → Kozushima → Shimoda.
  - Tokai Kisen service 2220: Toshima → Oshima → Tokyo Takeshiba.
- Official live status page: https://www.islandaccess.metro.tokyo.lg.jp/en/traffic/toshima/
- Official portal: https://www.islandaccess.metro.tokyo.lg.jp/en/
- This is dated operating-status evidence for the displayed date, not a guarantee that the same calls occur every day or in both directions. Before creating any manifest leg, verify the exact travel date, the operator's full timetable, the actual arrival/departure port on each island, and port coordinates.
- The UMISORA page also lists Shinshin Kisen and Tokai Kisen as separate operators. Do not merge their schedules into one continuous vessel journey; any operator change or port transfer must be represented explicitly.
- The current itinerary must still include Toshima (13362) exactly once. The live service evidence supports Toshima as a served island, but does not itself fix the municipality visit order.

### Oki Islands: official 2026 timetable and terminal mapping

- Oki Kisen's official timetable page currently publishes the 2026 ferry/inter-island ferry timetable and the 2026 Rainbow Jet/inter-island timetable: https://www.oki-kisen.co.jp/download/dl-timetable/178
- The official Oki Islands tourism access page identifies the municipality/terminal mapping:
  - Okinoshima Town — Saigo Port.
  - Nishinoshima Town — Beppu Port.
  - Ama Town — Hishiura Port.
  - Chibu Village — Kurii Port.
  - Official page: https://visit-okiislands.e-oki.net/access/
- The official tourism guide describes standard ferry connections from Shichirui or Sakaiminato to the Oki Islands, and inter-island ferries between the three Dōzen islands. It warns that timetables vary seasonally and that the fast ferry does not operate in winter.
- An official service-alert page publishes example ordered calls for the revised schedule, including Sakaiminato → Kurii → Beppu → Hishiura → Saigo and the reverse direction via Dōgo/Dōzen: https://visit-okiislands.e-oki.net/features/14386/
- Treat these as route-network, terminal-identity, and timetable-source evidence only. Before adding a ship leg, verify the exact effective date and direction against the downloadable 2026 timetable, identify the correct service for the chosen mainland port, and obtain licensed ship-path geometry or explicitly approved terminal-to-terminal schematic data.
- No Oki or Tokyo Izu ferry geometry, schematic chord, or playable manifest leg was added by this review.



## Fourth official-source review: northern Hokkaido island services (2026-12-18)

### Wakkanai, Rishiri and Rebun

- Heart Land Ferry's official 2026 timetable page covers 2026-01-01 through 2026-12-31 and publishes all three relevant route groups:
  - Wakkanai Port ↔ Oshidomari Port (Rishiri).
  - Wakkanai Port ↔ Kafuka Port (Rebun).
  - Oshidomari Port (Rishiri) ↔ Kafuka Port (Rebun).
- Official timetable: https://heartlandferry.jp/english/
- The official timetable lists the Rishiri–Rebun crossing in both directions. For 2026-11-01 through 2026-12-31, it shows Oshidomari 16:00–16:45 and Kafuka 16:25–17:10. This makes the adjacent Rebun/Rishiri municipality pair a supported scheduled-service candidate for the current winter timetable, subject to exact port and travel-date validation.
- The same timetable separately supports Wakkanai–Rishiri and Wakkanai–Rebun. The Toyotomi→Rebun draft jump is therefore not a direct ferry: the route must reach Wakkanai Port by road first.
- Do not treat the three route groups as one continuous vessel movement; model the actual port-to-port legs and timetable separately. Check whether a particular sailing calls at both island ports or is direct before selecting it.
- No navigated ship track or terminal coordinates were accepted by this review.

### Esashi and Okushiri

- Heart Land Ferry's official English timetable page publishes the 2026 Esashi ↔ Okushiri schedule: https://heartlandferry.jp/english/e-esashi-time/
- The official timetable shows the service in both directions for 2026-12-01 through 2026-12-31: Esashi 13:00–15:20 and Okushiri 07:30–09:50.
- Esashi Town's official notice states that from 2026-10-01 through 2027-02-28 (planned), ferry operations use the New North Pier at Esashi Port during construction. The terminal/berth must therefore be matched to the temporary operating location for this date range: https://esashi.town/en/blog/2026/09/11/okushiri-route-notice-regarding-ferry-operations-at-the-new-north-pier-in-esashi-port/
- This supports Esashi–Okushiri as a current service candidate, but the municipality visit route must first reach the correct Esashi port node by road. A direct Okushiri→Kaminokuni municipality jump remains a route-order artifact; return to the mainland port and continue by road.
- No ferry geometry, schematic chord, or playable manifest leg was added.

### Review decision

- Supported scheduled-service candidates: Wakkanai–Rishiri, Wakkanai–Rebun, Rishiri–Rebun, and Esashi–Okushiri.
- Required before manifest approval: exact port-node coordinates, road-to-port connectors, date-specific sailing/direction, scheduled duration, and licensed sea-path geometry (or a separately approved schematic terminal chord with the official duration).
- These findings do not change the stale status of the previous 75-gap road artifact; regenerate road geometry against the current 47-prefecture order before reviewing current transfer pairs.


## Fifth official-source review: Nagasaki and Kagoshima island networks (2026-12-19)

### Nagasaki / Goto and Kamigoto

- The Goto Islands' official destination portal provides an operator-by-operator route and service-status directory: https://goto-go.jp/en/operators/
- Its current listing identifies these distinct services:
  - Kyushu Shosen: Nagasaki–Goto; Sasebo–Kamigoto (Arikawa, Ojika, Ukuhira); and Sasebo–Ukuhira–Ojika.
  - Nomo Shosen: Hakata–Goto (Ferry Taiko).
  - Goto Sangyo Kisen: Nagasaki–Tainoura.
  - Goto Ryokyaku-sen: Kamigoto–Naru–Fukue.
  - Kiguchi Kisen: Fukue–Hisaka and Fukue–Kaba.
  - Kijima Kaiun: Fukue–Aka–Oshima.
  - Sagajima Ryokyaku-sen: Kaitsu–Sagano Island.
- Important current disruption: the same portal reports the Kyushu Shosen Nagasaki–Arikawa route suspended since 2025-08-25, with no announced resumption date. It identifies Goto Sangyo Kisen's Nagasaki–Tainoura service as the operating alternative for Nagasaki–Kamigoto. Do not model Nagasaki–Arikawa as active unless the operator later announces resumption.
- The portal's dated timetable page for 2026-12-18 also lists Nagasaki–Fukue Kyushu Shosen departures and Nagasaki–Tainoura Goto Sangyo Kisen service: https://goto-go.jp/en/timetable/?from=nagasaki-port
- These sources establish current route-network/service-status candidates, not a single connected island-hopping sequence. Each operator route must be modeled separately with the actual terminal and direction; changing operators or transferring ports must not be represented as one continuous ship leg.
- Before manifest approval, confirm each exact sailing against the named operator's own timetable/status page, match the terminal to the correct municipality, and obtain licensed route geometry or approved terminal-chord evidence.

### Kagoshima / Yakushima and Tanegashima

- Kasho Kaiun's official Ferry Hibiscus site currently publishes its Kagoshima–Tanegashima–Yakushima service, with the ship calling at Taniyama/Kagoshima, Nishinoomote/Tanegashima and Miyanoura/Yakushima. It states the regular pattern is one round trip over two days and notes weekly non-operating days: https://www.yakushimaferry.com/
- The operator's current notice area includes December 2026 service updates and a 2027-01-04 fare change. A date-specific service check is required; do not treat a generic daily pattern as proof for every date.
- The Tane-Yaku high-speed service (Toppy & Rocket) is a separate passenger-only network linking Kagoshima, Nishinoomote, Miyanoura and Anbo. The operator's timetable/status must be checked for the exact date and stop pattern; do not infer vehicle carriage from the ferry service.
- Orita Kisen's Ferry Yakushima 2 and Cosmo Line's Ferry Princess Wakasa are separate Kagoshima–Yakushima/Tanegashima service candidates. Keep them separate from the Hibiscus and jetfoil services, and validate their current operating calendars and exact terminals before use.
- No ship track was accepted from timetable pages. Timetable stop sequences and scheduled durations are evidence for service only.

### Koshikishima Islands

- Kagoshima Prefecture's official tourism guide describes two distinct access services:
  - High Speed Boat Koshikishima: Kawauchi Port ↔ Koshikishima, with two round trips per day.
  - Ferry New Koshiki: Kushikino Port ↔ Koshikijima, with two round trips per day.
- Official guide: https://www.kagoshima-kankou.com/for/areaguide/koshikishima
- This supports two service candidates, not a single interchangeable route. Confirm the precise island terminal/stop sequence, current timetable, operating dates and port coordinates with the operator before adding a manifest leg.

### Amami–Okinawa–Kagoshima date-specific operating caveat

- Marix Line's official December 2026 operation-status page shows service states changing by sailing date, including conditional operation, temporary service and cancellation notices: https://marixline.com/en/service/2026/12/
- Its official 2026-11 to 2027-02 timetable gives the scheduled Kagoshima New Port → Naze → Kametoku → Wadomari → Yoron → Motobu → Naha sequence and the reverse direction. The operator also says the Amami–Okinawa service alternates between Marix Line and Maruei Ferry: https://marixline.com/en/price_schedule/
- Consequently, a static route manifest may store the planned route and scheduled duration, but runtime service status must remain date-specific and must not assume every scheduled call will operate. Weather-related skipped ports and cancellations require a clear game-data policy; do not fabricate a completed ship leg when a sailing is cancelled or omits a port.

### Review decision

- Added service-network candidates: Goto/Fukue/Kamigoto operator network, Nagasaki–Tainoura, Kagoshima–Tanegashima–Yakushima, and the two separate Koshikishima access routes.
- Explicitly blocked: suspended Nagasaki–Arikawa service unless officially resumed.
- Still not approved: exact port-node coordinates, all road-to-port connectors, date-specific service calendars for each selected leg, licensed sea-path geometry, and final visit-order compatibility.
- No ferry geometry, schematic chord, or playable manifest leg was added by this review.


## Sixth official-source review: Seto Inland Sea and Shikoku connections (2026-12-19)

### Naoshima, Teshima and Inujima network

- Shikoku Kisen's official route directory lists five route groups from Uno/Takamatsu to the art islands:
  - Uno Port ↔ Miyanoura Port (Naoshima).
  - Uno Port ↔ Honmura (Naoshima).
  - Takamatsu Port ↔ Miyanoura Port (Naoshima).
  - Miyanoura Port (Naoshima) ↔ Ieura Port (Teshima) ↔ Inujima.
  - Uno Port ↔ Seto Port (Naoshima) is explicitly not open to general passengers; do not use it as a public route.
- Official route directory: https://shikokukisen.com/routes/
- The operator's Takamatsu–Miyanoura status page was checked on 2026-12-18 and showed normal operation. It lists approximately 50 minutes Takamatsu→Miyanoura and 60 minutes in the reverse direction, with vehicle carriage available on this ferry service: https://shikokukisen.com/takamatsu-miyanoura-ferry-unko/
- The Naoshima tourism association also documents the Uno–Miyanoura and Takamatsu–Miyanoura connections and distinguishes ferries from passenger-only boats: https://naoshima.net/en/access/access_area/
- Use exact port-to-port legs only. Do not assume the Miyanoura–Ieura–Inujima passenger-boat route carries vehicles or that every sailing calls at all three terminals; verify the selected sailing and mode.

### Teshima and Shodoshima / Uno

- Shodoshima Teshima Ferry's official timetable (revised 2025-12-01) publishes services among Uno, Ieura (Teshima), Karato (Teshima) and Tonosho (Shodoshima): https://www.shodoshima-ferry.co.jp/timetable/
- The timetable distinguishes ferries from passenger ships. The ferry calls include Uno–Ieura–Karato–Tonosho in the published stop pattern; passenger-ship trips have different calls and must not be treated as vehicle ferries.
- The operator notes a first-Tuesday-of-month hazardous-material vehicle sailing restriction for certain marked departures; check the date-specific timetable before choosing a service.
- This supports separate terminal-to-terminal candidates, not an assumed direct connection between all island municipalities. Use the actual call sequence and only the correct ferry/boat mode.

### Hiroshima, Kure and Matsuyama

- Setonaikai Kisen's official cruise-ferry information identifies the car-ferry route Hiroshima Port ↔ Kure Port ↔ Matsuyama Kanko Port. Published sailing duration is approximately 2 hours 42 minutes Hiroshima–Matsuyama and 1 hour 57 minutes Kure–Matsuyama: https://setonaikaikisen.co.jp/language/en/cruise/
- Its official December 2026 notice specifies a reduced weekday schedule from 2026-12-01 through 2026-12-25, while weekend/holiday service uses the regular schedule. This must be treated as a date-sensitive timetable, not a fixed daily frequency.
- The same operator's Linear Jet is a separate passenger-only service on Hiroshima/Kure–Matsuyama; the operator explicitly says vehicles cannot be carried. Its published route distances are Hiroshima–Matsuyama 66.2 km and Kure–Matsuyama 48.8 km: https://www.setonaikaikisen.co.jp/language/en/jet/
- Do not mix the cruise-ferry and Linear Jet schedules or vehicle capabilities. For game use, a ship-mode crossing may represent either service only after its exact port pair, service date and scheduled duration are selected.

### Wakayama–Tokushima

- Nankai Ferry's official operation-status page reports a reduced timetable from 2026-08-01 until further notice: https://nankai-ferry.co.jp/operation_status/225/
- Its 2026-07-22 notice explains that the route changed from eight to six round trips per day from 2026-08-01 due to crew staffing, and states a policy to withdraw from the route by around the end of March 2028, subject to change: https://nankai-ferry.co.jp/3831/
- Treat Wakayama Port ↔ Tokushima Port as a current scheduled-service candidate only while the operator's live status confirms service. The reduced schedule and possible future withdrawal must be reflected in any date-aware manifest; do not assume the old full timetable.

### Review decision

- Supported service-network candidates: Uno–Naoshima (Miyanoura/Honmura), Takamatsu–Naoshima (Miyanoura), Naoshima–Teshima–Inujima, Uno–Teshima–Shodoshima, Hiroshima/Kure–Matsuyama, and Wakayama–Tokushima.
- Explicit exclusions/caveats: Uno–Seto Port is not open to general passengers; Linear Jet is passenger-only; Shodoshima/Teshima passenger-ship sailings are distinct from vehicle-ferry sailings; Nankai Ferry is operating a reduced schedule and has published a possible 2028 withdrawal policy.
- Still not approved: exact terminal coordinates, road-to-port connectors, chosen sailing/direction/date, official scheduled duration for every selected leg, and licensed sea-path geometry (or a separately approved schematic port chord with the official duration).
- No ferry geometry, schematic chord, or playable manifest leg was added by this review.


## Seventh official-source review: Tokyo island municipality and Ogasawara (2026-12-19)

### Toshima Village (municipality code 13362)

- Tokyo Metropolitan Government's UMISORA portal lists Tokai Kisen passenger ship/jetship services from Tokyo Takeshiba to Toshima, and also lists Shinshin Kisen services from Shimoda to Toshima. The portal is a current operator-directory source; select and verify the exact operator, direction, terminal, and sailing date before creating a manifest leg: https://www.islandaccess.metro.tokyo.lg.jp/en/
- The Tokyo Metropolitan Government Toshima access page reports a shortest travel time of about 2 hours 25 minutes by high-speed jetship and 7 hours 35 minutes by large overnight passenger ship from Tokyo Takeshiba: https://www.islandaccess.metro.tokyo.lg.jp/en/island/toshima/
- These are passenger services. Do not imply that the player's car is carried aboard. For the game, the user-approved schematic port-to-port ship leg may be considered only after exact terminal coordinates and an official scheduled duration for the selected sailing are captured. The generic shortest-time summary is not a date-specific sailing record.
- Toshima must remain an explicit municipality visit even though it has no road snap. It must not be silently omitted or falsely assigned a road leg.
- No ship geometry, schematic chord, port node, or playable manifest leg was approved by this review.

### Ogasawara Village (municipality code 13421)

- Ogasawara Kaiun's official FAQ describes the Tokyo–Chichijima voyage as approximately 1,000 km and about 25.5 hours, with possible longer duration in poor ocean conditions: https://www.ogasawarakaiun.co.jp/english/faq/
- The operator's sailing schedule publishes date-specific Tokyo–Chichijima departures and returns; the exact operating date must be selected rather than assuming a daily service: https://www.ogasawarakaiun.co.jp/english/service/index.html
- The operator and Ogasawara Village Tourism Association identify Takeshiba/Tokyo and Futami/Chichijima as the public ship connection. The islands have no airport and are reached by ship: https://www.ogasawaramura.com/en/go/
- Chichijima–Hahajima is a separate service operated by Izu Shoto Kaihatsu Corporation, with a published sailing time of about two hours and a date-specific timetable: https://www.izu-syotou.jp/route02/index_e.html
- Keep Tokyo–Chichijima and Chichijima–Hahajima as distinct ship legs. Do not treat the Ogasawara Maru's route-map waypoints as intermediate port calls unless the operator's selected sailing explicitly confirms a stop.
- The long-distance Tokyo–Chichijima route is a scheduled passenger liner, not evidence that the player's car is transported. A game-mode schematic chord may be considered only with exact terminals, date-specific scheduled duration, and the already-approved approximate-distance labeling.
- No ship geometry, schematic chord, port node, or playable manifest leg was approved by this review.

### Etorofu Island: Rubetsu Village (01698) and Shibetoro Village (01700)

- The two historical municipality codes refer to Rubetsu and Shibetoro on Etorofu Island. The Northern Territories Issue Association describes the former municipal divisions on Etorofu and notes that regular travel by ship or plane is not available; its page on exchange programs says visits have required chartered vessels rather than scheduled public services: https://www.hoppou.go.jp/problem-info/kyozai/about-exchange-business.html
- Japan's Ministry of Foreign Affairs describes the Northern Territories as under Russian occupation and states the Japanese government's request that Japanese nationals refrain from entering until the territorial issue is resolved: https://www.mofa.go.jp/mofaj/area/hoppo/hoppo.html
- These two records must remain in the national source/unresolved municipality data for completeness, but must not be assigned invented road or scheduled ferry legs, or treated as ordinary public-route destinations. Keep them explicitly blocked from playable routing pending a lawful, officially supported transport and policy basis.
- This is a route-data limitation, not a deletion of the municipalities from the historical/statistical source.

### Review decision

- Supported public-service candidates for further evidence capture: Takeshiba–Toshima (Tokai Kisen) and Takeshiba–Chichijima (Ogasawara Kaiun); Chichijima–Hahajima is a separate optional island-to-island service.
- Explicitly blocked from ordinary public-route routing: Rubetsu (01698) and Shibetoro (01700), because no regular public transport service is established and government travel guidance applies.
- Still not approved: exact terminal coordinates, road-to-port connectors, selected sailing/date, date-specific official scheduled durations, licensed sea-path geometry, or a final transfer manifest.
- No ferry geometry, schematic chord, or playable manifest leg was added by this review.


## Ogasawara service detail refresh (2026-12-19)

The Tokyo Metropolitan Government's current accessibility guide identifies the Ogasawara Maru as a **passenger ship** from Takeshiba Passenger Ship Terminal to Futami Port, Chichijima, with a scheduled passage of about 24 hours. The same official guide identifies the Hahajima Maru as a separate approximately 2-hour passenger service from Futami Port to Hahajima Port, about 50 km south of Chichijima. It notes that Hahajima service frequency varies by season (about weekly off-season and about every three days in the main season). Sources:
- https://www.sangyo-rodo1.metro.tokyo.lg.jp/tourism/accessible/en/islands/ogasawara-access.html
- https://en.vill.ogasawara.tokyo.jp/access/
- https://ogasawarakaiun.co.jp/english/service/

The Ogasawara Kaiun operator schedule must still be checked for the exact intended sailing date and direction. These are passenger-ship services; do not assume that the game car is carried aboard. The route should model the vehicle as stopping at the mainland terminal and resuming only after a separately designed island visit/transfer state. No ship geometry, chord, port node, or playable manifest leg is approved by this update.


## Eighth official-source review: Toshima vehicle-ferry option (2026-12-19)

### Toshima Village (municipality code 13362)

- The Tokyo Metropolitan Government UMISORA portal's current operator directory lists Tokai Kisen passenger services and Shinshin Kisen service for Toshima. Its FAQ identifies the Shimoda departure option and links to the live operation page: https://www.islandaccess.metro.tokyo.lg.jp/en/ and https://www.islandaccess.metro.tokyo.lg.jp/en/faq/114/
- Shinshin Kisen's official timetable lists the Shimoda–Toshima–Niijima–Shikinejima–Kozushima circuit on Tuesday/Friday/Sunday in one direction, and the reverse island sequence on Monday/Thursday/Saturday. Wednesday is a non-operating day: https://shinshin-kisen.jp/service/
- Crucially, Shinshin Kisen publishes a separate vehicle-carriage fare table and a date-specific vehicle transport availability calendar. Vehicle transport is reservation-only; dates marked × are unavailable for vehicle carriage, and tide conditions can prevent vehicle loading even when passengers can travel. Therefore this is a genuine vehicle-ferry candidate, unlike the Tokai Kisen passenger-only services. Sources: https://shinshin-kisen.jp/service/ and https://www.shinshin-kisen.jp/car/car_trans.pdf
- The December 2026 fare table includes vehicle carriage between Shimoda and Toshima, while the December calendar shows that availability varies by date. The game must not treat vehicle carriage as daily or unconditional. A chosen sailing/date, port coordinates, road connectors, return sequence, and availability check are still required before approval.
- Route-design implication: Toshima can potentially be visited with the player's car aboard the Shinshin Kisen vessel from Shimoda, but this does not yet approve a playable route leg. Keep municipality 13362 in the required transfer-visit set and keep playableVisitApproved false until the complete terminal-to-terminal transfer and date rule are modeled.

### Review decision

- New supported candidate: Shimoda Port ↔ Toshima Port via Shinshin Kisen, with vehicle carriage on selected dates only and subject to advance reservation/tide limitations.
- Existing Tokai Kisen Takeshiba–Toshima services remain passenger-only options; do not conflate their timetable with Shinshin Kisen vehicle carriage.
- No port coordinates, road connectors, schematic chord, or playable manifest leg are approved by this evidence update.


## Hokkaido return connection to mainland (2026-12-20)

- Draft edge: `01518` Rishiri Town → `05327` Kamikoani Village.
- This is **not** a direct ferry. The existing `rebun-rishiri` transfer plan routes Rishiri via Oshidomari Port → Wakkanai Port on Heart Land Ferry (published passage about 100 minutes), then continues from Wakkanai by real road-only geometry through the mainland route to Kamikoani.
- Official operator evidence: https://heartlandferry.jp/english/ and https://heartlandferry.jp/timetable/time1/ . Use the selected-date timetable and service status.
- Evidence confirms a service pattern only. Exact terminal coordinates, reusable ship geometry, and mainland road connector remain pending. This edge remains research-only and is not playable.


## Yoron to Tokashiki via Naha (2026-12-20)

- Draft edge: `46535` Yoron Town → `47353` Tokashiki Village.
- No direct Yoron–Tokashiki ferry is established. A supported passenger-service pattern is Yoron Port → Naha Port (Tomari) on the Kagoshima–Amami–Okinawa route, operated alternately by Marix Line and A-Line Ferry, then Naha Tomari Port → Tokashiki Port on Ferry Tokashiki.
- Marix Line publishes a 2026 route timetable showing Yoron Port and Naha Port calls; its operator page states A-Line and Marix Line alternate on the Amami–Okinawa route. A-Line's published schedule shows the same port sequence. Tokashiki Village publishes the Ferry Tokashiki route and duration (about 70 minutes) and monthly schedule guidance.
- Official evidence: https://marixline.com/en/price_schedule/ ; https://www.aline-ferry.com/cms/wp-content/uploads/2022/02/c621e127d212ef2bed4c5e76704845b4.pdf ; https://www.vill.tokashiki.okinawa.jp/sempakujoho/unchin/2781.html ; https://www.vill.tokashiki.okinawa.jp/sempakujoho/3027.html .
- Use passenger-only movement in the game; do not imply the player's car is carried. Date-specific timetable and weather checks are mandatory. Exact berth coordinates, reusable sea geometry, and terminal connectors remain pending. This annotation is research-only and not playable.


## Final nine previously unreviewed transfer edges (2026-12-20)

All nine edges below are now classified for route research. This closes the unreviewed queue, not the playable route: every item remains non-playable until exact terminals, current date-specific schedules, coordinates, and road/sea geometry are validated.

- **49 Okinoshima Town → Shunan City:** Return from Saigo via Oki Kisen to Shichirui or Sakaiminato, then road to Shunan. Official 2026 timetable: https://www.oki-kisen.co.jp/download/dl-timetable/178 and https://www.oki-kisen.co.jp/files/original/202611111303087864c7b17dc.pdf .
- **50 Osakikamijima Town → Kibi Chuo Town:** Use Sanyo Shosen from Tarumi/Shiraizu to Takehara, then road. Operator timetable: https://sanyo-shosen.jp/time.html . Exact island terminal still to select.
- **52 Bizen City → Ayagawa Town:** Road-only Seto Ohashi corridor; no ferry. Road geometry must be fetched with ferry avoidance. Bridge authority: https://www.jb-honshi.co.jp/ .
- **53 Naoshima Town → Kamiyama Town:** Miyanoura Port → Uno Port ferry (~20 min), then road to Kamiyama. Official access: https://naoshima.net/en/access/access_area/ and https://shikokukisen.com/en-routes/ .
- **54 Kamijima Town → Keisen Town:** Passenger rapid boat from an appropriate Kamijima island port to Habu (Innoshima) or Imabari, then road. Do not carry the game car aboard the passenger boat. Official access: https://kamijima.info/access/ and https://kamijima.info/pdf/kamijima_guidebook_en.pdf .
- **56 Tsushima City → Uki City:** Return from Izuhara/Hitakatsu to Hakata on Kyushu Yusen, then road to Uki. Operator landing page: https://www.kyu-you.co.jp/ . Exact selected timetable and terminal pair remain pending.
- **57 Himeshima Village → Saito City:** Himeshima Port → Imi Port (about 20 min), then road to Saito. Seasonal timetable restrictions apply. Official village access: https://www.himeshima.jp/access/ .
- **58 Misato Town (Miyazaki) → Yakushima Town:** Road to Kagoshima Port, then Ferry Yakushima 2 (about 4 hours) or passenger high-speed ship (about 1h45) to Miyanoura. Official town access: https://www.town.yakushima.kagoshima.jp/kanko/kanrenjoho/2/1902.html and https://www.town.yakushima.kagoshima.jp/soshiki/kanko_machizukuri/kankosushin/kankosite_English/568.html .
- **71 Yonaguni Town → Taki Town:** Yonaguni–Ishigaki ferry is published at about 4.5 hours, twice weekly each direction. No continuous Ishigaki-to-mainland ferry chain is established; an Ishigaki → Naha air transfer is required before the Naha–Kagoshima ship and road leg. Air mode is not implemented, so this transfer is explicitly blocked pending product decision. Official access: https://www.yonaguni.jp/stay/ and https://marixline.com/en/price_schedule/ .

No terminal coordinates, reusable maritime geometry, or playable flags were promoted by this review.


## Fourth review: current Tokyo island return-direction edge (2026-12-20)

The current 1,724-municipality route excludes Toshima (13362) as a required visit. Its remaining Izu-north order is Kozushima (13364) → Niijima Village (13363) → Oshima Town (13361). The old Toshima-adjacent visit edges 13363→13362 and 13362→13361 are therefore removed from the current review queue and replaced by the required visit edge 13363→13361.

Tokai Kisen's official timetable for 2026-10-29 through 2027-01-31 lists the return-direction sequence from the islands toward Tokyo. The published 2000 service pattern includes Kozushima departure 10:30, Shikinejima 11:25, Niijima 11:55, Toshima 12:50, and Oshima 14:10 or 14:30 depending on the timetable column/service pattern. The official special-fare timetable separately shows Niijima 11:55 → Toshima 12:50 → Oshima 14:30. This supports a scheduled passenger-ship candidate from Niijima to Oshima with Toshima as a transit call only; it does not require disembarking at or marking Toshima visited.

Sources:
- Tokai Kisen official timetable and operating-day selector: https://www.tokaikisen.co.jp/boarding/timetable/
- Tokai Kisen official timetable PDF, setting period 2026-11-06 through 2027-01-31: https://www.tokaikisen.co.jp/wordpress/wp-content/uploads/2026/11/36c7825cd19a353330968a4bfd083814-1.pdf

Research decision:
- Classify 13363→13361 as a scheduled ship candidate, research-only.
- For the documented 11:55→14:30 timetable pattern, the scheduled elapsed time is 2 hours 35 minutes. Other timetable columns may show a different Oshima arrival; the selected service and travel date must be checked against the operator's date selector and operating notices.
- The published timetable establishes the port-call sequence, but this review does not yet establish the exact reusable berth coordinates, port-road connectors, ship-track geometry, or redistribution license. Do not create a schematic chord or enable playback from timetable evidence alone.
- Toshima (13362) is a transit-only call in this pattern. It remains excluded from the municipality visit count and must not be recorded as visited.
- Ogasawara's final return remains a separate passenger-ship leg from Futami Port to Takeshiba followed by real road geometry to Tokyo Station; it is not a direct road leg from municipality 13421 to Tokyo Station.

The synchronized current queue contains 74 transfer gaps. Seventy-three have research classifications or existing plan annotations; one pair remains unreviewed pending exact municipality identity and service validation. All 74 remain non-playable until terminal coordinates, road connectors, timetable/date validity, ship geometry and license are independently verified.


## Fifth review: Rebun to Rishirifuji scheduled ferry candidate (2026-12-20)

The current unresolved edge 01517→01519 is Rebun Town → Rishirifuji Town. Heart Land Ferry's official Rishiri–Rebun timetable lists the Kafuka Port (Rebun) → Oshidomari Port (Rishiri) service at 16:25–17:10 for 2026-11-01 through 2026-12-31, a published crossing duration of 45 minutes. This is a direct scheduled passenger-ferry candidate matching the municipality pair.

Sources:
- Heart Land Ferry official Rishiri–Rebun timetable: https://heartlandferry.jp/timetable/time2/
- Heart Land Ferry official operation-status page: https://heartlandferry.jp/status/

Research decision:
- Classify 01517→01519 as a scheduled passenger-ship candidate, research-only.
- The timetable period and published duration are recorded, but the selected date's actual operation must still be checked. The operator's status page reports weather-related cancellations, so the timetable is not a date-specific operating guarantee.
- Exact berth coordinates, road access connectors, reusable ship geometry, and geometry/license approval remain pending. Do not add a ship chord or enable playback from timetable evidence alone.
- The updated review queue now has research classifications or existing plan annotations for all 74 current road gaps. This is a classification milestone only; all 74 remain non-playable until the terminal, road, timetable, geometry and license checks are complete.
