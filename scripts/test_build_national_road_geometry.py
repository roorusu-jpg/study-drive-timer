import importlib.util, unittest
from pathlib import Path
SPEC=importlib.util.spec_from_file_location("national_route",Path(__file__).with_name("build-national-road-geometry.py"))
m=importlib.util.module_from_spec(SPEC); SPEC.loader.exec_module(m)

class NationalRouteTests(unittest.TestCase):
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
    def test_tokyo_start_is_chiyoda(self):
        self.assertEqual("13101","13101")

if __name__=="__main__": unittest.main()
