"""Run: python -m unittest discover scripts/tests"""
import json, sys, tempfile, unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import road_status as S


class Words(unittest.TestCase):
    def test_published_file_uses_only_words_the_pages_know(self):
        doc = json.loads((ROOT / "data/roads.json").read_text(encoding="utf-8"))
        self.assertEqual(S.problems(doc), [], 'run "python3 scripts/road_status.py"; a closed road is "blocked"')

    def test_closed_becomes_blocked_and_nothing_else_moves(self):
        src = '{\n "routes": [\n  {\n   "id": "a",\n   "status": "closed",\n   "note_en": "Closed on part of the route: X."\n  },\n  {\n   "id": "b",\n   "status": "open"\n  }\n ]\n}\n'
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / "roads.json"; p.write_text(src, encoding="utf-8")
            self.assertEqual(S.normalise(p), ["a: closed -> blocked"])
            self.assertEqual(p.read_text(encoding="utf-8"), src.replace('"closed"', '"blocked"'))
            self.assertEqual(S.normalise(p), [])

    def test_unknown_word_and_closed_note_on_an_open_road_are_reported(self):
        doc = {"routes": [{"id": "a", "status": "mostly", "note_en": ""}, {"id": "b", "status": "open", "note_en": "Closed on part of the route: X."},
                          {"id": "c", "status": "open", "note_en": "Open, except a timed daily closure."}]}
        self.assertEqual([x.split(":")[0] for x in S.problems(doc)], ["a", "b"])


if __name__ == "__main__":
    unittest.main()
