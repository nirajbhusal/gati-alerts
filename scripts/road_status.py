#!/usr/bin/env python3
"""Road status words in data/roads.json.

  python3 scripts/road_status.py          put wrong words right in the file ("closed" -> "blocked")
  python3 scripts/road_status.py --check  change nothing; exit 1 if a word is wrong

The pages, the widget and the browser extension count and warn on "blocked" alone. On 27 to 29 December 2026 the daily
update wrote "closed" for part-closed roads, so they were left out of every closure count. render.py runs this first, and
scripts/tests/test_road_status.py fails the site checks if a wrong word is published. G.roadStatus in
assets/js/common.js keeps the same list for the browser.
"""
import json, pathlib, re, sys

FILE = pathlib.Path(__file__).resolve().parent.parent / "data" / "roads.json"
ALLOWED = ("open", "oneway", "blocked", "none")
SAME = {"closed": "blocked", "block": "blocked", "shut": "blocked", "one-way": "oneway", "partial": "oneway"}
PART = re.compile(r"^(?:Partly |Fully )?(?:Closed|Blocked)\b", re.I)


def fix(word):
    """The allowed word for `word`, or None when there is no safe reading of it."""
    w = str(word or "").strip().lower()
    return w if w in ALLOWED else SAME.get(w)


def problems(doc):
    out = [f'{r.get("id")}: status "{r.get("status")}" is not one of {", ".join(ALLOWED)}' for r in doc["routes"] if r.get("status") not in ALLOWED]
    # the opposite slip: the note says closed while the status says open
    out += [f'{r.get("id")}: the note opens with "{r["note_en"][:30]}" but the status is "{r.get("status")}"'
            for r in doc["routes"] if PART.match(r.get("note_en") or "") and r.get("status") in ("open", "none")]
    return out


def normalise(path=FILE):
    """Rewrite wrong status words in place, leaving the rest of the file as it is. Returns the routes changed."""
    text = path.read_text(encoding="utf-8")
    doc = json.loads(text)
    done = []
    for r in doc["routes"]:
        good = fix(r.get("status"))
        if good and good != r["status"]:
            pat = re.compile(r'("id":\s*' + re.escape(json.dumps(r["id"])) + r',\s*"status":\s*)' + re.escape(json.dumps(r["status"], ensure_ascii=False)))
            text, n = pat.subn(lambda m: m.group(1) + json.dumps(good), text, count=1)
            if n:
                done.append(f'{r["id"]}: {r["status"]} -> {good}')
    if done:
        path.write_text(text, encoding="utf-8")
    return done


def main():
    if "--check" not in sys.argv:
        for line in normalise():
            print("roads.json", line)
    bad = problems(json.loads(FILE.read_text(encoding="utf-8")))
    for line in bad:
        print("FAIL roads.json", line)
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
