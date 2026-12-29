#!/usr/bin/env python3
"""Road status words in data/roads.json.

  python3 scripts/road_status.py          put wrong words right in the file ("closed" -> "blocked"), and shared closures
  python3 scripts/road_status.py --check  change nothing; exit 1 if a word is wrong

The pages, the widget and the browser extension count and warn on "blocked" alone. On 27 to 29 December 2026 the daily
update wrote "closed" for part-closed roads, so they were left out of every closure count. render.py runs this first, and
scripts/tests/test_road_status.py fails the site checks if a wrong word is published. G.roadStatus in
assets/js/common.js keeps the same list for the browser.

data/road-shared.json holds closed stretches that several roads use while the police notice names only one of them. The
roads listed there follow the named road: closed while it is closed on that stretch, open again when that ends. G.roadShare
in common.js does the same in the browser, so a daily update that writes them as "open" does not hide the closure.
"""
import datetime as dt, json, pathlib, re, sys

FILE = pathlib.Path(__file__).resolve().parent.parent / "data" / "roads.json"
ALLOWED = ("open", "oneway", "blocked", "none")
SAME = {"closed": "blocked", "block": "blocked", "shut": "blocked", "one-way": "oneway", "partial": "oneway"}
SHARED = FILE.with_name("road-shared.json")
MON = {m: i + 1 for i, m in enumerate("Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split())}
NPT = dt.timezone(dt.timedelta(hours=5, minutes=45))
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


def share(doc, shared, now=None):
    """Changes that bring roads on a shared closed stretch in line: [(route, {field: new value})]. G.roadShare in common.js."""
    now, by, out = now or dt.datetime.now(dt.timezone.utc), {r["id"]: r for r in doc["routes"]}, []
    for c in (shared or {}).get("closures", []):
        src = by.get(c["road"]) or {}
        note, until = src.get("note_en") or "", dt.datetime.fromisoformat(c["until"])
        ends = [dt.datetime(int(y), MON[m], int(d), 23, 59, 59, tzinfo=NPT) for d, m, y in re.findall(r"\b(\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* (\d{4})", note)] if c["names"] in note else []
        later = max(ends, default=until) > until
        on = fix(src.get("status")) in ("blocked", "oneway") and c["names"] in note and now <= max([until] + ends)
        k = "later_" if later else "part_"
        for i in c["also"]:
            r = by.get(i)
            if not r:
                continue
            st, mine = fix(r.get("status")), any((r.get("note_en") or "").startswith(c[x]) for x in ("part_en", "later_en"))
            if on and (st in ("open", "none") or mine):
                new = {"status": fix(src["status"]), "note_ne": c[k + "ne"] + " " + c["rest_ne"], "note_en": c[k + "en"] + " " + c["rest_en"]}
            elif not on and mine:
                new = {"status": "open", "note_ne": c["open_ne"], "note_en": c["open_en"]}
            else:
                continue
            new = {f: v for f, v in new.items() if r.get(f) != v}
            if new:
                out.append((r, new))
    return out


def put(text, rid, field, old, new):
    """Replace one field of one route in the file's text, leaving every other line as it is."""
    at = re.search(r'"id":\s*' + re.escape(json.dumps(rid)), text)
    end = text.find('"id":', at.end()) if at else -1
    block = text[at.start():end if end > 0 else len(text)] if at else ""
    was, now = (f'"{field}": ' + json.dumps(x, ensure_ascii=False) for x in (old, new))
    if block.count(was) != 1:
        raise SystemExit(f"roads.json {rid}: could not place {field}")
    return text[:at.start()] + block.replace(was, now) + text[at.start() + len(block):]


def normalise(path=FILE, shared=None, now=None):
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
    if shared is None and path == FILE and SHARED.exists():
        shared = json.loads(SHARED.read_text(encoding="utf-8"))
    for r, new in share(json.loads(text), shared, now):
        for f, v in new.items():
            text = put(text, r["id"], f, r[f], v)
        done.append(f'{r["id"]}: {new.get("status", r["status"])} (shares a stretch with another road)')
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
