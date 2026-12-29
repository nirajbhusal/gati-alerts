"""Run: python -m unittest discover scripts/tests"""
import copy, datetime as dt, json, subprocess, sys, tempfile, unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import road_status as S


def published():
    """roads.json as committed: the site checks run render.py first, which would put a wrong word right before this test."""
    got = subprocess.run(["git", "show", "HEAD:data/roads.json"], cwd=ROOT, capture_output=True)
    return json.loads(got.stdout if got.returncode == 0 else (ROOT / "data/roads.json").read_bytes())


class Words(unittest.TestCase):
    def test_published_file_uses_only_words_the_pages_know(self):
        doc = published()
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


class Shared(unittest.TestCase):
    """Roads that use another road's closed stretch (data/road-shared.json)."""
    S = {"closures": [{"road": "a", "names": "Khawa", "until": "2027-01-09T23:59:59+05:45", "also": ["b"], "part_en": "Closed on part of the route: K, until 9 Jan.",
                       "part_ne": "p", "later_en": "Closed on part of the route: K, later.", "later_ne": "l", "rest_en": "R.", "rest_ne": "r", "open_en": "Open: over.", "open_ne": "o"}]}
    NOTE = "Closed on part of the route: Dhulikhel–Khawa, to Poush 18 (21 Dec 2026 to 2 Jan 2027) and to Poush 25 (3 to 9 Jan 2027)."

    def doc(self, a="blocked", note=None, b="open", bnote="Open: not on the notice."):
        return {"routes": [{"id": "a", "status": a, "note_en": self.NOTE if note is None else note, "note_ne": ""}, {"id": "b", "status": b, "note_en": bnote, "note_ne": "x"}, {"id": "c", "status": "open", "note_en": "", "note_ne": ""}]}

    def after(self, doc, day):
        doc = copy.deepcopy(doc)
        for r, new in S.share(doc, self.S, dt.datetime.fromisoformat(day + "T12:00:00+05:45")):
            r.update(new)
        self.assertEqual(doc["routes"][2]["status"], "open")
        return doc["routes"][1]

    def test_daily_update_that_writes_open_is_closed_again_while_the_closure_runs(self):
        for day in ("2026-12-30", "2027-01-03", "2027-01-09"):
            for word in ("blocked", "closed"):
                r = self.after(self.doc(a=word), day)
                self.assertEqual((r["status"], r["note_en"]), ("blocked", "Closed on part of the route: K, until 9 Jan. R."))

    def test_lifts_when_the_date_passes_or_the_named_road_opens(self):
        shut = dict(b="blocked", bnote="Closed on part of the route: K, until 9 Jan. R.")
        self.assertEqual(self.after(self.doc(**shut), "2027-01-10")["status"], "open")
        self.assertEqual(self.after(self.doc(a="open", note="Open: not on the notice.", **shut), "2026-12-31")["status"], "open")
        self.assertEqual(self.after(self.doc(note="Closed on part of the route: Kodari, by a landslide.", **shut), "2026-12-31")["status"], "open")

    def test_follows_a_later_date_and_leaves_its_own_closure_alone(self):
        self.assertIn("later", self.after(self.doc(note=self.NOTE + " Extended to 20 Jan 2027."), "2027-01-15")["note_en"])
        own = self.after(self.doc(b="blocked", bnote="Closed on part of the route: Mude, by snow."), "2027-01-15")
        self.assertEqual((own["status"], own["note_en"]), ("blocked", "Closed on part of the route: Mude, by snow."))

    def test_real_file_keeps_its_layout(self):
        shared = json.loads((ROOT / "data/road-shared.json").read_text(encoding="utf-8")); doc = published()
        ids = {r["id"] for r in doc["routes"]}
        for c in shared["closures"]:
            self.assertTrue({c["road"], *c["also"]} <= ids)
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / "roads.json"; p.write_bytes((ROOT / "data/roads.json").read_bytes()); n = p.read_text(encoding="utf-8").count("\n")
            for day in ("2027-01-10", "2026-12-30"):   # past the end, then back inside it
                S.normalise(p, shared, dt.datetime.fromisoformat(day + "T12:00:00+05:45")); self.assertEqual(p.read_text(encoding="utf-8").count("\n"), n)
            self.assertEqual(S.share(json.loads(p.read_text(encoding="utf-8")), shared, dt.datetime.fromisoformat("2026-12-30T12:00:00+05:45")), [])


if __name__ == "__main__":
    unittest.main()
