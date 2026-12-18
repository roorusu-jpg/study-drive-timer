import io,sys,tempfile,unittest,zipfile
from pathlib import Path
from importlib.util import spec_from_file_location,module_from_spec
spec=spec_from_file_location('fetch_gtfs',Path(__file__).with_name('fetch-odpt-ferry-gtfs.py')); mod=module_from_spec(spec); spec.loader.exec_module(mod)
class Response:
 status=200
 def __init__(self,data): self.data=data
 def read(self): return self.data
 def __enter__(self): return self
 def __exit__(self,*args): return False
class TestFetcher(unittest.TestCase):
 def test_fetches_zip_without_exposing_key(self):
  b=io.BytesIO()
  with zipfile.ZipFile(b,'w') as z: z.writestr('stops.txt','stop_id,stop_name\nA,Port A\n')
  seen=[]
  def fake(req,timeout):
   seen.append(req.full_url)
   return Response(b.getvalue())
  with tempfile.TemporaryDirectory() as d:
   result=mod.fetch_feed(str(Path(d)/'feed.zip'),'not-a-real-key',fake)
   self.assertTrue(Path(result['output']).exists())
   self.assertIn('acl%3AconsumerKey=',seen[0])
   self.assertNotIn('not-a-real-key',str(result))
 def test_requires_key(self):
  with self.assertRaisesRegex(ValueError,'ODPT_CONSUMER_KEY'): mod.fetch_feed('/tmp/no.zip','',lambda *_a,**_k:None)
if __name__=='__main__': unittest.main()
