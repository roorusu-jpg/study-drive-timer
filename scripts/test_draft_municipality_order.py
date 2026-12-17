import importlib.util, unittest
from pathlib import Path
SPEC=importlib.util.spec_from_file_location("order_builder",Path(__file__).with_name("draft-municipality-order.py"))
m=importlib.util.module_from_spec(SPEC); SPEC.loader.exec_module(m)

class DraftOrderTests(unittest.TestCase):
    def test_components_split_on_null_edges(self):
        self.assertEqual(sorted(map(len,m.connected_components([[0,2,None],[2,0,None],[None,None,0]]))),[1,2])
    def test_nn_visits_all_reachable_nodes(self):
        matrix=[[0,2,5],[2,0,1],[5,1,0]]
        route,leftover,distance=m.nearest_neighbor_two_opt(matrix,0)
        self.assertEqual(set(route),{0,1,2})
        self.assertEqual(leftover,[])
        self.assertEqual(distance,3)
    def test_disconnected_nodes_are_not_falsely_joined(self):
        route,leftover,distance=m.nearest_neighbor_two_opt([[0,1,None],[1,0,None],[None,None,0]],0)
        self.assertEqual(set(route),{0,1})
        self.assertEqual(leftover,[2])

if __name__=="__main__": unittest.main()
