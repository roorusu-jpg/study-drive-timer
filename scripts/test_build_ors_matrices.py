import importlib.util, unittest
from pathlib import Path
SPEC=importlib.util.spec_from_file_location("matrix_builder",Path(__file__).with_name("build-ors-matrices.py"))
m=importlib.util.module_from_spec(SPEC); SPEC.loader.exec_module(m)

class MatrixBuilderTests(unittest.TestCase):
    def test_chunks_cover_items(self):
        self.assertEqual([x for c in m.chunks(list(range(7)),3) for x in c],list(range(7)))
    def test_request_width_respects_3500_cells(self):
        for n in [1,15,47,61,182,184]:
            width=max(1,m.MAX_CELLS//n)
            self.assertLessEqual(width*n,m.MAX_CELLS)
    def test_hub_is_existing_municipality(self):
        group=[{"id":"a","lat":0.0,"lon":0.0},{"id":"b","lat":1.0,"lon":1.0}]
        self.assertIn(m.choose_hub(group),group)

if __name__=="__main__": unittest.main()
