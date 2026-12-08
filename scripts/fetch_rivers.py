#!/usr/bin/env python3
"""Read the latest river gauge readings from DHM's river watch into rivers.json and river-history.json.

Source: the Department of Hydrology and Meteorology's own river watch table
  page  https://dhm.gov.np/hydrology/river-watch
  data  https://dhm.gov.np/site/riverWatchTableViewData   (the request that page itself makes; no login)

  python3 scripts/fetch_rivers.py [OUT_DIR]     default OUT_DIR: data

Only the gauges already listed in data/rivers.json are read, each matched by its DHM station id.
The level, the reading time and DHM's own warning and danger levels are copied as published.
Nothing is estimated: a gauge DHM did not report keeps its previous reading and its previous time.
This writes readings only. It never creates an alert; a flood warning comes from DHM's bulletin.
Never fatal: if DHM cannot be read the previous files are kept as they are.
"""
import json, sys, urllib.request, datetime, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
SEED = ROOT / "data" / "rivers.json"
OUT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "data"
API = "https://dhm.gov.np/site/riverWatchTableViewData"
NPT = datetime.timezone(datetime.timedelta(hours=5, minutes=45))
UA = {"User-Agent": "Mozilla/5.0 (compatible; Gati relay; +https://gatialerts.com/)", "Accept": "application/json", "X-Requested-With": "XMLHttpRequest"}
KEEP_HOURS = 72          # history kept per gauge
MAX_LEVEL = 40.0         # a reading above this is a sensor fault, not a river
NE_DIGITS = str.maketrans("0123456789", "०१२३४५६७८९")
MONTHS_NE = ["जनवरी", "फेब्रुअरी", "मार्च", "अप्रिल", "मे", "जुन", "जुलाई", "अगस्ट", "सेप्टेम्बर", "अक्टोबर", "नोभेम्बर", "डिसेम्बर"]
MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
TREND = {"STEADY": "steady", "RISING": "rising", "FALLING": "falling"}


def fetch():
    req = urllib.request.Request(API, data=b"", headers=UA, method="POST")
    with urllib.request.urlopen(req, timeout=40) as r:
        return json.load(r)


def num(v):
    """A positive number from DHM's text or number field, else None."""
    try:
        f = float(str(v).strip())
    except (TypeError, ValueError):
        return None
    return f if 0 < f < 1000 else None


def reading(item):
    """(level in metres, reading time in Nepal time) from one DHM station entry, or None if it has no usable reading."""
    wl = item.get("waterLevel")
    if not isinstance(wl, dict):
        return None
    try:
        v = float(wl.get("value"))
        t = datetime.datetime.fromisoformat(str(wl.get("datetime")).replace("Z", "+00:00"))
    except (TypeError, ValueError):
        return None
    if t.tzinfo is None:
        t = t.replace(tzinfo=datetime.timezone.utc)
    if not (-5 < v < MAX_LEVEL):
        return None
    return round(v, 2), t.astimezone(NPT)


def clock(t, ne):
    h, m = t.hour, t.minute
    h12 = h % 12 or 12
    if ne:
        part = "बिहान" if 4 <= h < 12 else "दिउँसो" if 12 <= h < 16 else "साँझ" if 16 <= h < 19 else "राति"
        return f"{part} {h12}:{m:02d}".translate(NE_DIGITS)
    return f"{h12}:{m:02d} {'AM' if h < 12 else 'PM'}"


def day(t, ne):
    return f"{MONTHS_NE[t.month - 1]} {str(t.day).translate(NE_DIGITS)}" if ne else f"{t.day} {MONTHS_EN[t.month - 1]}"


def as_of_text(times, ne):
    """One line that states honestly how old the readings are: the single time, or the oldest to the newest."""
    a, b = min(times), max(times)
    if a == b:
        return f"{day(b, True)}, {clock(b, True)} NPT को पठन" if ne else f"{day(b, False)}, reading at {clock(b, False)} NPT"
    if a.date() == b.date():
        return (f"{day(b, True)}, {clock(a, True)} देखि {clock(b, True)} NPT बीचको पठन" if ne
                else f"{day(b, False)}, readings {clock(a, False)} to {clock(b, False)} NPT")
    return (f"{day(a, True)} {clock(a, True)} देखि {day(b, True)} {clock(b, True)} NPT बीचको पठन" if ne
            else f"readings {day(a, False)} {clock(a, False)} to {day(b, False)} {clock(b, False)} NPT")


def apply(doc, items, hist, now):
    """Copy DHM's entries onto the gauges in doc and add each new reading to hist. Returns how many gauges were updated."""
    by_id = {str(x.get("id")): x for x in items if isinstance(x, dict)}
    series = hist.setdefault("series", {})
    n = 0
    for g in doc.get("gauges", []):
        it = by_id.get(str(g.get("dhm_id")))
        r = reading(it) if it else None
        if not r:
            continue
        level, t = r
        g["level"], g["t"] = level, t.isoformat(timespec="minutes")
        w, d = num(it.get("warning_level")), num(it.get("danger_level"))
        if w:
            g["warning"] = w
        if d and (not w or d > w):
            g["danger"] = d
        trend = TREND.get(str(it.get("steady") or "").strip().upper())
        if trend:
            g["trend"] = trend
        else:
            g.pop("trend", None)
        pts = series.setdefault(g["en"], [])
        if not any(p.get("t") == g["t"] for p in pts):
            pts.append({"t": g["t"], "v": level})
        n += 1
    cut = now - datetime.timedelta(hours=KEEP_HOURS)
    for k in list(series):
        series[k] = sorted((p for p in series[k] if datetime.datetime.fromisoformat(p["t"]) >= cut), key=lambda p: p["t"])
    times = [datetime.datetime.fromisoformat(g["t"]) for g in doc.get("gauges", []) if g.get("t")]
    if n and times:
        doc["as_of"] = max(times).date().isoformat()
        doc["as_of_iso"] = max(times).isoformat(timespec="minutes")
        doc["as_of_ne"], doc["as_of_en"] = as_of_text(times, True), as_of_text(times, False)
    return n


def load(p, fallback):
    try:
        return json.loads(p.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return fallback


def main():
    now = datetime.datetime.now(NPT)
    rp, hp = OUT / "rivers.json", OUT / "river-history.json"
    seed = json.loads(SEED.read_text(encoding="utf-8"))
    doc = load(rp, None) or seed
    # The list of gauges (names, places, DHM ids) always comes from the repository; only readings carry over.
    prev = {g.get("dhm_id"): g for g in doc.get("gauges", [])}
    gauges = []
    for g in seed["gauges"]:
        p = prev.get(g.get("dhm_id")) or {}
        if p.get("t") and (not g.get("t") or p["t"] > g["t"]):
            g = dict(g, **{k: p[k] for k in ("level", "t", "warning", "danger", "trend") if k in p})
        gauges.append(g)
    doc = dict(seed, gauges=gauges)
    hist = load(hp, None) or {"series": {}}
    hist["note"] = "Gauge readings from DHM's river watch for the last 72 hours, one point per reading time. Written by scripts/fetch_rivers.py."
    try:
        got = fetch()
        items = got.get("data") if isinstance(got, dict) else None
        if not isinstance(items, list) or not items:
            raise RuntimeError("DHM sent no station list")
        n = apply(doc, items, hist, now)
        if not n:
            raise RuntimeError("none of Gati's gauges had a reading")
        doc["checked"] = now.isoformat(timespec="seconds")
        doc.pop("error", None)
        print(f"rivers: {n} of {len(doc['gauges'])} gauges read; newest {doc.get('as_of_iso')}")
    except Exception as e:  # never fatal: keep the last readings, record why
        doc["error"] = f"{type(e).__name__}: {e}"[:200]
        print("rivers: DHM could not be read, previous readings kept:", doc["error"])
    OUT.mkdir(parents=True, exist_ok=True)
    rp.write_text(json.dumps(doc, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    hp.write_text(json.dumps(hist, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
