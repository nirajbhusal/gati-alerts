#!/usr/bin/env python3
"""Bake a 3D pack for each trekking route in data/geo/treks.geojson (data/geo/drive/trek-<slug>.*).

  python3 scripts/bake_trek.py --dem DIR [slugs...]

Same pack as the roads (see scripts/bake_drive.py): the trail line with heights from open elevation tiles and
the hills of its corridor. The trail lines are OpenStreetMap hiking routes simplified for display, so each pack
is marked approx (no climb totals are shown) and trail (drawn as a footpath, walked not driven).
A route stored in several pieces is joined end to end where the pieces lie within 3 km of each other.
"""
import argparse, json, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bake_drive as B


def chain(parts):
    parts = [p for p in parts if len(p) > 1]
    L = lambda p: sum(math.dist(B.fwd(*a), B.fwd(*b)) for a, b in zip(p, p[1:]))
    parts.sort(key=L, reverse=True); line = list(parts.pop(0))
    while parts:
        best = None
        for i, p in enumerate(parts):
            for end, rev in ((line[-1], False), (line[-1], True), (line[0], False), (line[0], True)):
                q = p[-1] if rev else p[0]; d = math.dist(B.fwd(*end), B.fwd(*q))
                if best is None or d < best[0]: best = (d, i, end is line[-1], rev)
        d, i, tail, rev = best
        if d > 3000: break
        p = parts.pop(i)
        if tail: line += (p[::-1] if rev else p)
        else: line = (p if rev else p[::-1]) + line
    return line


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--dem", required=True); ap.add_argument("slugs", nargs="*"); a = ap.parse_args()
    out = os.path.join(B.ROOT, "data", "geo", "drive"); dem = B.Dem(a.dem)
    g = json.load(open(os.path.join(B.ROOT, "data", "geo", "treks.geojson"))); ipath = os.path.join(out, "index.json"); index = json.load(open(ipath))
    for f in g["features"]:
        slug = f["properties"]["slug"]
        if a.slugs and slug not in a.slugs: continue
        geo = f["geometry"]; line = chain([geo["coordinates"]] if geo["type"] == "LineString" else geo["coordinates"]); rid = "trek-" + slug
        p = B.bake(rid, line, [], "", dem, out)
        fn = os.path.join(out, rid + ".json"); J = json.load(open(fn)); J["trail"] = True
        J["source"] = "Trail: OpenStreetMap hiking routes (ODbL), simplified for display, not for navigation. Elevation: Mapzen Terrain Tiles."
        json.dump(J, open(fn, "w"), ensure_ascii=False, separators=(",", ":"))
        index[rid] = {"approx": True, "km": p["km"], "trail": True}
        print(rid, p["km"], "km", len(p["road"]) // 3, "pts", p["elev"], os.path.getsize(fn), os.path.getsize(os.path.join(out, rid + ".png")), flush=True)
        json.dump(index, open(ipath, "w"), separators=(",", ":"), sort_keys=True)


if __name__ == "__main__":
    main()
