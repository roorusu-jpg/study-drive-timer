import importlib.util, unittest
from unittest.mock import patch
from pathlib import Path
SPEC=importlib.util.spec_from_file_location("national_route",Path(__file__).with_name("build-national-road-geometry.py"))
m=importlib.util.module_from_spec(SPEC); SPEC.loader.exec_module(m)

class NationalRouteTests(unittest.TestCase):

    def test_full_47_prefecture_regional_itinerary(self):
        codes=["01","02","03","04","05","06","07","08","09","10","11","12","13","14","15","16","17","18","19","20","21","22","23","24","25","26","27","28","29","30","31","32","33","34","35","36","37","38","39","40","41","42","43","44","45","46","47"]
        calculated=list(range(47))
        ordered=m.apply_preferred_prefecture_order(calculated,codes)
        actual=[codes[i] for i in ordered]
        self.assertEqual(actual,[
            "12","08","07","04","03","02","01","05","06","15","16","17","18",
            "25","26","27","29","30","28","31","32","35","34","33",
            "37","36","39","38","40","41","42","43","44","45","46","47",
            "24","23","21","20","19","22","14","11","10","09","13"
        ])
        self.assertEqual(len(actual),47)
        self.assertEqual(set(actual),set(codes))
        self.assertEqual(actual[0], "12")
        self.assertEqual(actual[-1], "13")

    def test_preferred_prefecture_order_rejects_missing_prefecture(self):
        codes=[str(i).zfill(2) for i in range(1,48) if i != 18]
        with self.assertRaisesRegex(ValueError,"missing from hub matrix"):
            m.apply_preferred_prefecture_order(list(range(len(codes))),codes)

    def test_chunks_overlap_at_last_waypoint(self):
        points=[{"id":str(i),"lat":0,"lon":i} for i in range(61)]
        chunks=m.route_chunks(points)
        self.assertEqual([len(c) for c in chunks],[50,12])
        self.assertEqual(chunks[0][-1]["id"],chunks[1][0]["id"])
        self.assertEqual(chunks[-1][-1]["id"],"60")
    def test_single_point_needs_no_directions_request(self):
        self.assertEqual(m.route_chunks([{"id":"x","lat":0,"lon":0}]),[])
    def test_waypoint_limit_never_exceeded(self):
        points=[{"id":str(i),"lat":0,"lon":i} for i in range(178)]
        self.assertTrue(all(len(c)<=50 for c in m.route_chunks(points)))
    def test_components_remain_disconnected(self):
        matrix=[[0,10,None],[10,0,None],[None,None,0]]
        comps=m.connected_components(matrix)
        self.assertEqual(sorted(map(len,comps)),[1,2])
    def test_tokyo_station_is_prepended_only_to_chiyoda_start_segment(self):
        self.assertTrue(m.is_tokyo_station_start_segment("13", ["13101", "13102"]))
        self.assertFalse(m.is_tokyo_station_start_segment("13", ["13102", "13101"]))
        self.assertFalse(m.is_tokyo_station_start_segment("12", ["13101", "13102"]))
        self.assertFalse(m.is_tokyo_station_start_segment("13", []))

    def test_island_transfer_review_keeps_toshima_and_ogasawara_explicit(self):
        blocks = [{"segments": [{"municipalityIds": ["13101", "13421"]}]}]
        by_id = {"13101": {"id": "13101"}, "13421": {"id": "13421", "name": "小笠原村"}}
        unresolved = [
            {"id": "01698"}, {"id": "01700"}, {"id": "13362", "name": "利島村"}
        ]
        review = m.build_island_transfer_review(blocks, by_id, unresolved)
        by_id_review = {item["municipalityId"]: item for item in review}
        self.assertEqual(list(m.REQUIRED_TRANSFER_VISIT_MUNICIPALITY_IDS), ["13421"])
        self.assertEqual(list(m.BLOCKED_ORDINARY_PUBLIC_ROUTE_MUNICIPALITY_IDS), ["01698", "01700"])
        self.assertNotIn("13362", by_id_review)
        self.assertTrue(by_id_review["13421"]["presentInRoadVisitOrder"])
        self.assertFalse(by_id_review["13421"]["playableTransferApproved"])
        self.assertFalse(by_id_review["13421"]["playableVisitApproved"])
        self.assertEqual(by_id_review["13421"]["vehicleTransportStatus"], "passenger_service_only_vehicle_carriage_unverified")
        self.assertEqual(by_id_review["01698"]["status"], "blocked_from_ordinary_public_route")
        self.assertEqual(by_id_review["01700"]["status"], "blocked_from_ordinary_public_route")

    def test_island_transfer_review_does_not_require_excluded_toshima(self):
        review = m.build_island_transfer_review(
            [], {"13421": {"id": "13421", "name": "小笠原村"}},
            [{"id": "01698"}, {"id": "01700"}, {"id": "13362", "name": "利島村"}]
        )
        self.assertNotIn("13362", {item["municipalityId"] for item in review})

    def test_island_transfer_review_still_requires_ogasawara(self):
        with self.assertRaisesRegex(ValueError, "Ogasawara Village"):
            m.build_island_transfer_review([], {}, [{"id": "01698"}, {"id": "01700"}, {"id": "13362"}])

    def test_excluded_toshima_cannot_reappear_in_road_visit_order(self):
        blocks = [{"segments": [{"municipalityIds": ["13362"]}]}]
        by_id = {"13421": {"id": "13421", "name": "小笠原村"}}
        with self.assertRaisesRegex(ValueError, "Excluded municipality 13362"):
            m.build_island_transfer_review(blocks, by_id, [
                {"id": "01698"}, {"id": "01700"}, {"id": "13362", "name": "利島村"}
            ])

    def test_known_unsnapped_municipalities_are_preserved_explicitly(self):
        snapped = [{"id": "12100"}, {"id": "08100"}]
        unresolved = [{"id": "01698"}, {"id": "01700"}, {"id": "13362"}]
        ids = m.validate_unresolved_municipalities(snapped, unresolved)
        self.assertEqual(set(ids), {"01698", "01700", "13362"})

    def test_known_unsnapped_municipality_cannot_be_silently_dropped(self):
        snapped = [{"id": "12100"}]
        unresolved = [{"id": "01698"}, {"id": "01700"}]
        with self.assertRaisesRegex(ValueError, "dropped from unresolved data"):
            m.validate_unresolved_municipalities(snapped, unresolved)

    def test_known_unsnapped_municipality_cannot_be_marked_as_road_snapped(self):
        snapped = [{"id": "13362"}]
        unresolved = [{"id": "01698"}, {"id": "01700"}, {"id": "13362"}]
        with self.assertRaisesRegex(ValueError, "unexpectedly appear in snapped data"):
            m.validate_unresolved_municipalities(snapped, unresolved)

    def test_hokkaido_visit_order_ends_mainland_at_toyotomi_then_rebun_and_rishiri(self):
        records = [
            {"startMunicipalityId":"01001","municipalityIds":["01001","01516","01002"]},
            {"startMunicipalityId":"01517","municipalityIds":["01517"]},
            {"startMunicipalityId":"01518","municipalityIds":["01518","01520","01519"]},
            {"startMunicipalityId":"01003","municipalityIds":["01003"]}
        ]
        ordered = m.apply_hokkaido_visit_order(records)
        self.assertEqual(
            [r["municipalityIds"] for r in ordered],
            [["01520"], ["01003"], ["01001","01002","01516"], ["01517"], ["01519","01518"]]
        )
        self.assertEqual(ordered[-3]["municipalityIds"][-1], "01516")
        self.assertEqual(ordered[-2]["municipalityIds"], ["01517"])
        self.assertEqual(ordered[-1]["municipalityIds"], ["01519","01518"])

    def test_hokkaido_order_splits_ferry_islands_from_one_matrix_component(self):
        records = [{
            "componentSize": 5,
            "startMunicipalityId": "01001",
            "matrixRoadDistanceMeters": 12345.0,
            "municipalityIds": ["01001", "01516", "01517", "01519", "01518"]
        }]
        ordered = m.apply_hokkaido_visit_order(records)
        self.assertEqual(
            [r["municipalityIds"] for r in ordered],
            [["01001", "01516"], ["01517"], ["01519", "01518"]]
        )
        self.assertEqual([r["componentSize"] for r in ordered], [2, 1, 2])
        self.assertIsNone(ordered[0]["matrixRoadDistanceMeters"])

    def test_hokkaido_order_rejects_missing_or_duplicate_itinerary_municipalities(self):
        with self.assertRaisesRegex(ValueError, "missing"):
            m.apply_hokkaido_visit_order([{"municipalityIds":["01516"]}])
        records = [
            {"municipalityIds":["01516","01517","01519","01518"]},
            {"municipalityIds":["01517"]}
        ]
        with self.assertRaisesRegex(ValueError, "Duplicate"):
            m.apply_hokkaido_visit_order(records)

    def test_closed_loop_prefecture_order_returns_to_start(self):
        matrix=[[0, 10, 30], [10, 0, 12], [30, 12, 0]]
        route, leftovers, cost=m.nearest_neighbor_two_opt(matrix, 0, return_to_start=True)
        self.assertEqual(route[0], 0)
        self.assertEqual(leftovers, [])
        self.assertEqual(cost, m.path_cost(route, matrix, return_to_start=True))

    def test_polyline6_round_trip(self):
        points=[
            {"lat":35.681200,"lon":139.767100},
            {"lat":35.682000,"lon":139.770000},
            {"lat":35.683500,"lon":139.772500}
        ]
        decoded=m.decode_polyline6(m.encode_polyline6(points))
        self.assertEqual(len(decoded), len(points))
        for actual, expected in zip(decoded, points):
            self.assertAlmostEqual(actual["lat"], expected["lat"], places=6)
            self.assertAlmostEqual(actual["lon"], expected["lon"], places=6)


    def test_recursively_splits_a_ferry_gap_without_inventing_a_road(self):
        points=[
            {"id":"A","lat":35.6812,"lon":139.7671},
            {"id":"B","lat":35.6820,"lon":139.7700},
            {"id":"C","lat":35.6835,"lon":139.7725},
            {"id":"D","lat":35.6840,"lon":139.7730}
        ]
        def fake_directions(waypoints, key, avoid_ferries=True):
            ids=[p["id"] for p in waypoints]
            if "B" in ids and "C" in ids:
                raise RuntimeError('ORS Directions HTTP 404: {"error":{"code":2009,"message":"no road route"}}')
            return {
                "geometry":m.encode_polyline6([{"lat":p["lat"],"lon":p["lon"]} for p in waypoints]),
                "wayPoints":list(range(len(waypoints))),
                "distanceMeters":100,
                "durationSeconds":10,
                "waypointCount":len(waypoints),
                "roadDatasetVersion":"fixture-graph-2026-12-01",
                "attribution":"© openrouteservice.org by HeiGIT | Map data © OpenStreetMap contributors"
            }
        budget=[0]
        with patch.object(m,"call_directions",side_effect=fake_directions), patch.object(m.time,"sleep",return_value=None):
            chunks,gaps,legs=m.route_road_sequence(points,"test-key",budget,"fixture")
        self.assertEqual(budget[0],5)
        self.assertEqual([(x["fromMunicipalityId"],x["toMunicipalityId"]) for x in legs],[("A","B"),("C","D")])
        self.assertEqual([(x["fromMunicipalityId"],x["toMunicipalityId"]) for x in gaps],[("B","C")])

    def test_split_waypoint_geometry_into_individual_road_legs(self):
        points=[
            {"id":"A","lat":35.6812,"lon":139.7671},
            {"id":"B","lat":35.6820,"lon":139.7700},
            {"id":"C","lat":35.6835,"lon":139.7725}
        ]
        shape=[
            {"lat":35.6812,"lon":139.7671},
            {"lat":35.6815,"lon":139.7680},
            {"lat":35.6820,"lon":139.7700},
            {"lat":35.6827,"lon":139.7710},
            {"lat":35.6835,"lon":139.7725}
        ]
        result={"geometry":m.encode_polyline6(shape),"wayPoints":[0,2,4],"durationSeconds":120,
                "roadDatasetVersion":"fixture-graph-2026-12-01",
                "attribution":"© openrouteservice.org by HeiGIT | Map data © OpenStreetMap contributors"}
        legs=m.split_waypoint_legs(points,result)
        self.assertEqual([(x["fromMunicipalityId"],x["toMunicipalityId"]) for x in legs],[("A","B"),("B","C")])
        self.assertTrue(all(x["transport"]=="road" and x["distanceMeters"]>0 for x in legs))
        self.assertTrue(all(x["estimatedDurationSeconds"]>0 for x in legs))
        self.assertAlmostEqual(sum(x["estimatedDurationSeconds"] for x in legs),120,places=2)
        self.assertTrue(all(x["durationEstimate"]["provider"]=="openrouteservice" for x in legs))

    def test_checkpoint_is_reused_and_rejects_different_route(self):
        import tempfile, json
        order={"sourceVersion":"v1","start":{"id":"TOKYO"},"prefectureBlocks":[
            {"prefectureCode":"13","segments":[{"municipalityIds":["A","B"]}]}
        ]}
        fingerprint=m.checkpoint_fingerprint(order)
        with tempfile.TemporaryDirectory() as directory:
            path=Path(directory)/"checkpoint.json"
            checkpoint={"schemaVersion":2,"fingerprint":fingerprint,"tasks":{"task-1":{"legs":[1]}}}
            m.save_checkpoint(path,checkpoint)
            loaded=m.load_checkpoint(path,fingerprint)
            self.assertEqual(loaded["tasks"]["task-1"]["legs"],[1])
            with self.assertRaises(ValueError):
                m.load_checkpoint(path,"different-fingerprint")


    def test_legacy_checkpoint_without_road_license_provenance_is_rejected(self):
        import tempfile, json
        order={"sourceVersion":"v1","start":{"id":"TOKYO"},"prefectureBlocks":[
            {"prefectureCode":"13","segments":[{"municipalityIds":["A","B"]}]}
        ]}
        fingerprint=m.checkpoint_fingerprint(order)
        with tempfile.TemporaryDirectory() as directory:
            path=Path(directory)/"legacy-checkpoint.json"
            path.write_text(json.dumps({"schemaVersion":1,"fingerprint":fingerprint,"tasks":{}}),encoding="utf-8")
            with self.assertRaisesRegex(ValueError,"Checkpoint does not match"):
                m.load_checkpoint(path,fingerprint)

    def test_recursive_subtasks_are_checkpointed_before_parent_finishes(self):
        import tempfile
        points=[
            {"id":"A","lat":35.6812,"lon":139.7671},
            {"id":"B","lat":35.6820,"lon":139.7700},
            {"id":"C","lat":35.6835,"lon":139.7725},
            {"id":"D","lat":35.6840,"lon":139.7730}
        ]
        with tempfile.TemporaryDirectory() as directory:
            path=Path(directory)/"checkpoint.json"
            checkpoint={"schemaVersion":2,"fingerprint":"test","tasks":{}}
            def interrupted(waypoints,key,avoid_ferries=True):
                ids=[p["id"] for p in waypoints]
                if ids == ["A","B","C","D"]:
                    raise RuntimeError('ORS Directions HTTP 404: {"error":{"code":2009,"message":"no road route"}}')
                if ids in (["A","B","C"], ["B","C"]):
                    raise RuntimeError('ORS Directions HTTP 404: {"error":{"code":2009,"message":"no road route"}}')
                if ids == ["C","D"]:
                    raise RuntimeError("temporary provider failure")
                return {
                    "geometry":m.encode_polyline6([{"lat":p["lat"],"lon":p["lon"]} for p in waypoints]),
                    "wayPoints":list(range(len(waypoints))),
                    "distanceMeters":100,
                    "durationSeconds":10,
                    "waypointCount":len(waypoints),
                    "roadDatasetVersion":"fixture-graph-2026-12-01",
                    "attribution":"© openrouteservice.org by HeiGIT | Map data © OpenStreetMap contributors"
                }
            with patch.object(m,"call_directions",side_effect=interrupted), patch.object(m.time,"sleep",return_value=None):
                with self.assertRaisesRegex(RuntimeError,"temporary provider failure"):
                    m.route_road_sequence(points,"test-key",[0],"resume-test",checkpoint,path,"root")
            self.assertIn("root:left:left",checkpoint["tasks"])
            self.assertIn("root:left:right",checkpoint["tasks"])
            self.assertNotIn("root:left",checkpoint["tasks"])
            self.assertNotIn("root",checkpoint["tasks"])
            m.save_checkpoint(path,checkpoint)
            calls=[]
            def resumed(waypoints,key,avoid_ferries=True):
                ids=[p["id"] for p in waypoints]
                calls.append(ids)
                if ids == ["A","B","C","D"] or ids == ["A","B","C"]:
                    raise RuntimeError('ORS Directions HTTP 404: {"error":{"code":2009,"message":"no road route"}}')
                return {
                    "geometry":m.encode_polyline6([{"lat":p["lat"],"lon":p["lon"]} for p in waypoints]),
                    "wayPoints":list(range(len(waypoints))),
                    "distanceMeters":100,
                    "durationSeconds":10,
                    "waypointCount":len(waypoints),
                    "roadDatasetVersion":"fixture-graph-2026-12-01",
                    "attribution":"© openrouteservice.org by HeiGIT | Map data © OpenStreetMap contributors"
                }
            with patch.object(m,"call_directions",side_effect=resumed), patch.object(m.time,"sleep",return_value=None):
                chunks,gaps,legs=m.route_road_sequence(points,"test-key",[0],"resume-test",checkpoint,path,"root")
            self.assertNotIn(["A","B"],calls)
            self.assertNotIn(["B","C"],calls)
            self.assertEqual([(x["fromMunicipalityId"],x["toMunicipalityId"]) for x in legs],[("A","B"),("C","D")])
            self.assertEqual([(x["fromMunicipalityId"],x["toMunicipalityId"]) for x in gaps],[("B","C")])

    def test_checkpoint_writes_atomically_and_creates_parent(self):
        import tempfile
        with tempfile.TemporaryDirectory() as directory:
            path=Path(directory)/"nested"/"checkpoint.json"
            m.save_checkpoint(path,{"schemaVersion":2,"fingerprint":"x","tasks":{}})
            self.assertTrue(path.exists())
            self.assertFalse(path.with_suffix(".json.tmp").exists())

if __name__=="__main__": unittest.main()
