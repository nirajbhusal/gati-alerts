"""The districts of the five-day weather bulletin can be read by every page (assets/js/common.js, G.wxAreas).
The checks are in wxareas.test.mjs, next to the script they test; this runs them with the other unit tests."""
import pathlib, shutil, subprocess, unittest

HERE = pathlib.Path(__file__).resolve().parent


class BulletinDistricts(unittest.TestCase):
    @unittest.skipUnless(shutil.which("node"), "node is not installed")
    def test_pages_can_read_the_districts(self):
        r = subprocess.run(["node", "--test", str(HERE / "wxareas.test.mjs")], capture_output=True, text=True)
        self.assertEqual(r.returncode, 0, r.stdout[-6000:] + r.stderr[-2000:])


if __name__ == "__main__":
    unittest.main()
