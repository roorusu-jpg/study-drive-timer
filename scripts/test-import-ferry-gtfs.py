import json,tempfile,unittest,zipfile
from pathlib import Path
from importlib.util import spec_from_file_location,module_from_spec
spec=spec_from_file_location('ferry_importer',Path(__file__).with_name('import-ferry-gtfs.py')); mod=module_from_spec(spec); spec.loader.exec_module(mod)
class TestImporter(unittest.TestCase):
 def test_feed_is_not_promoted_without_explicit_terms_approval(self):
  with tempfile.TemporaryDirectory() as d:
   p=Path(d); zpath=p/'feed.zip'
   with zipfile.ZipFile(zpath,'w') as z:
    z.writestr('stops.txt','stop_id,stop_name,stop_lat,stop_lon\nA,Port A,35,139\nB,Port B,34,138\n')
    z.writestr('routes.txt','route_id,route_long_name\nR,A-B\n')
    z.writestr('trips.txt','route_id,service_id,trip_id,shape_id\nR,S,T,SH\n')
    z.writestr('stop_times.txt','trip_id,arrival_time,departure_time,stop_id,stop_sequence\nT,08:00,08:00,A,1\nT,09:00,09:00,B,2\n')
    z.writestr('shapes.txt','shape_id,shape_pt_lat,shape_pt_lon,shape_pt_sequence\nSH,35,139,1\nSH,34,138,2\n')
   review={'feedId':'test','operator':'Test','feedSourceUrl':'https://example.test/feed.zip','licenseUrl':'https://example.test/license','specificTermsReviewed':False,'coordinateReuseApproved':False}
   reviewpath=p/'review.json'; reviewpath.write_text(json.dumps(review))
   out=p/'out.json'; counts=mod.import_feed(str(zpath),str(out),str(reviewpath)); data=json.loads(out.read_text())
   self.assertEqual(counts['terminals'],2); self.assertEqual(counts['tripsWithShape'],1); self.assertFalse(data['playable']); self.assertTrue(all(t['status']=='candidate' for t in data['terminalCandidates']))
if __name__=='__main__': unittest.main()
