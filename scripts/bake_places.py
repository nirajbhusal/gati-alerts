#!/usr/bin/env python3
"""Add the named places along each road to the 3D drive packs (the "places" list in data/geo/drive/<id>.json).

  python3 scripts/bake_places.py populated_places.geojson [more.geojson | cells/*.osm ...]

Input: OpenStreetMap place points, as the Humanitarian OpenStreetMap Team "populated places" export for Nepal
(GeoJSON) and/or raw OpenStreetMap XML files. A place is kept when it lies close to the road line: a city or
town within 1.5 km, a village within 600 m, a hamlet or neighbourhood within 350 m. Each is stored as
[metres along the road, "English|Nepali", rank]; rank 3 city or town, 2 village, 1 smaller.
Nothing is invented: a place with no name in OpenStreetMap is left out, and a name given in one script only
is shown as it is. Places (c) OpenStreetMap contributors, ODbL.
"""
import glob, json, math, os, re, sys
import xml.etree.ElementTree as ET

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = os.path.join(ROOT, "data", "geo", "drive")
RANK = {"city": 3, "town": 3, "village": 2, "suburb": 1, "neighbourhood": 1, "quarter": 1, "hamlet": 1, "locality": 1}
REACH = {3: 1500.0, 2: 600.0, 1: 350.0}
GAP = 800.0   # two names are kept at least this far apart along the road
DEV = re.compile(r"[ऀ-ॿ]")


def names(t):
    n, en, ne = (t.get("name") or "").strip(), (t.get("name:en") or "").strip(), (t.get("name:ne") or "").strip()
    if not en and n and not DEV.search(n): en = n
    if not ne and n and DEV.search(n): ne = n
    en, ne = en or ne, ne or en
    return (en[:1].upper() + en[1:], ne) if en else None


def read(paths):
    out = {}
    for p in paths:
        if p.endswith(".osm"):
            for nd in ET.parse(p).getroot().iter("node"):
                t = {x.get("k"): x.get("v") for x in nd.findall("tag")}
                if t.get("place") in RANK and names(t): out[nd.get("id")] = (float(nd.get("lon")), float(nd.get("lat")), RANK[t["place"]], names(t))
        else:
            for f in json.load(open(p, encoding="utf-8"))["features"]:
                t = f["properties"]
                if t.get("place") in RANK and names(t): out[str(t.get("osm_id"))] = (*f["geometry"]["coordinates"][:2], RANK[t["place"]], names(t))
    return list(out.values())


def main():
    P = read(sys.argv[1:]); total = 0
    for f in sorted(glob.glob(os.path.join(D, "*.json"))):
        b = os.path.basename(f)
        if b in ("index.json", "stats.json") or b.endswith(".b.json"): continue
        J = json.load(open(f, encoding="utf-8"))
        if J.get("air"): continue
        lon0, lat0, kx, ky = J["frame"]; r = J["road"]; n = len(r) // 3
        xs, ys = [r[i * 3] for i in range(n)], [r[i * 3 + 1] for i in range(n)]
        x0, x1, y0, y1 = min(xs) - 2600, max(xs) + 2600, min(ys) - 2600, max(ys) + 2600
        cand = []
        for lon, lat, rk, nm in P:
            x, y = (lon - lon0) * kx, (lat - lat0) * ky
            if not (x0 < x < x1 and y0 < y < y1): continue
            bd, bi = 1e18, 0
            for i in range(n):
                d = (xs[i] - x) ** 2 + (ys[i] - y) ** 2
                if d < bd: bd, bi = d, i
            if bd <= REACH[rk] ** 2: cand.append((bd > 350.0 ** 2, -rk, bd, J["len"][bi], nm))
        keep = []
        for _, nrk, bd, s, nm in sorted(cand):                                # places on the road first, larger before smaller, nearer before farther
            if any(k[1] == nm[0] + "|" + nm[1] or abs(k[0] - s) < GAP for k in keep): continue
            keep.append([int(s), nm[0] + "|" + nm[1], -nrk])
        J["places"] = sorted(keep); total += len(keep)
        json.dump(J, open(f, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
        print(J["id"], len(keep))
    json.dump({"places": total}, open(os.path.join(D, "stats.json"), "w"))   # the total, for pages that quote it
    print("places", total)


if __name__ == "__main__":
    main()
