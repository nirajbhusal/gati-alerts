"""Run: python -m unittest discover scripts/tests"""
import sys, unittest
from datetime import datetime
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import fetch_rivers as R

NOW = datetime.fromisoformat("2026-12-08T13:00:00+05:45")


def item(i=265, value=3.208, when="2026-12-08T06:25:00+00:00", warning="7.3", danger="9", steady="STEADY"):
    return {"id": i, "name": "Narayani at Devghat", "waterLevel": {"datetime": when, "value": value},
            "warning_level": warning, "danger_level": danger, "steady": steady}


def doc():
    return {"as_of": "2026-11-10", "gauges": [
        {"en": "Narayani at Devghat", "dhm_id": 265, "level": 3.4, "warning": 7.3, "danger": 9.0},
        {"en": "Karnali at Chisapani", "dhm_id": 35, "level": 4.19, "warning": 10.0, "danger": 10.8}]}


class Readings(unittest.TestCase):
    def test_copies_level_and_time_in_nepal_time(self):
        d, h = doc(), {}
        self.assertEqual(R.apply(d, [item()], h, NOW), 1)
        g = d["gauges"][0]
        self.assertEqual((g["level"], g["t"], g["trend"]), (3.21, "2026-12-08T12:10+05:45", "steady"))
        self.assertEqual(d["as_of"], "2026-12-08")
        self.assertEqual(h["series"]["Narayani at Devghat"], [{"t": "2026-12-08T12:10+05:45", "v": 3.21}])

    def test_gauge_dhm_did_not_report_keeps_its_old_reading(self):
        d = doc()
        R.apply(d, [item(), {"id": 35, "name": "Karnali at Chisapani", "waterLevel": " ", "warning_level": " ", "danger_level": ""}], {}, NOW)
        g = d["gauges"][1]
        self.assertEqual((g["level"], g["warning"], g["danger"]), (4.19, 10.0, 10.8))
        self.assertNotIn("t", g)

    def test_nothing_readable_changes_nothing(self):
        d = doc()
        self.assertEqual(R.apply(d, [{"id": 999}, "junk"], {}, NOW), 0)
        self.assertEqual(d["as_of"], "2026-11-10")

    def test_faulty_values_are_refused(self):
        for bad in (item(value=412.0), item(value="x"), item(when="not a time"), item(value=None)):
            self.assertIsNone(R.reading(bad))

    def test_blank_or_inverted_thresholds_do_not_overwrite(self):
        d = doc()
        R.apply(d, [item(warning="", danger="5")], {}, NOW)
        self.assertEqual((d["gauges"][0]["warning"], d["gauges"][0]["danger"]), (7.3, 5.0))
        d = doc()
        R.apply(d, [item(warning="7.3", danger="6")], {}, NOW)
        self.assertEqual(d["gauges"][0]["danger"], 9.0)

    def test_history_has_no_duplicates_and_drops_old_points(self):
        d, h = doc(), {"series": {"Narayani at Devghat": [{"t": "2026-12-01T10:00+05:45", "v": 3.0}, {"t": "2026-12-08T12:10+05:45", "v": 3.21}]}}
        R.apply(d, [item()], h, NOW)
        self.assertEqual(h["series"]["Narayani at Devghat"], [{"t": "2026-12-08T12:10+05:45", "v": 3.21}])

    def test_as_of_line_states_the_range(self):
        a, b = datetime.fromisoformat("2026-12-08T12:10+05:45"), datetime.fromisoformat("2026-12-08T12:30+05:45")
        self.assertEqual(R.as_of_text([a, b], False), "8 Dec, readings 12:10 PM to 12:30 PM NPT")
        self.assertEqual(R.as_of_text([b], False), "8 Dec, reading at 12:30 PM NPT")
        self.assertIn("डिसेम्बर ८", R.as_of_text([a, b], True))


if __name__ == "__main__":
    unittest.main()
