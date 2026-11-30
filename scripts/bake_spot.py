#!/usr/bin/env python3
"""Bake a small road scene for one place on a highway, from OpenStreetMap extracts.

The Breaking banner draws this as a tilted road view (assets/js/roadscene.js). Nothing is fetched at
run time: this script reads .osm XML files saved beforehand from the OpenStreetMap API and writes one
compact JSON file with roads, rivers and place names in local metres.

  python3 scripts/bake_spot.py --id ghopte-bhir --osm DIR --ward DIR/ward.osm --ward-rel 16130221 \
      --ref NH17 --bbox 84.548,27.838,84.658,27.893 --out data/geo/spots/ghopte-bhir.json

--osm       folder of map extracts (api/0.6/map?bbox=...) covering the bbox
--ward      api/0.6/relation/<id>/full of the ward the official notice names; the part of the highway
            (--ref) inside it becomes the marked stretch. Gati does not guess a point inside it.
Data (c) OpenStreetMap contributors, ODbL.
"""
import argparse, glob, json, math, os
import xml.etree.ElementTree as ET

MAJOR = {"primary", "secondary", "tertiary", "primary_link", "trunk_link"}
MINOR = {"unclassified", "residential", "service", "road", "track", "living_street"}


def simplify(pts, tol):
    if len(pts) < 3:
        return pts
    keep = [False] * len(pts); keep[0] = keep[-1] = True; st = [(0, len(pts) - 1)]
    while st:
        a, b = st.pop(); ax, ay = pts[a]; bx, by = pts[b]; dx, dy = bx - ax, by - ay; L = math.hypot(dx, dy) or 1
        m, mi = 0, -1
        for i in range(a + 1, b):
            d = abs((pts[i][0] - ax) * dy - (pts[i][1] - ay) * dx) / L
            if d > m: m, mi = d, i
        if m > tol: keep[mi] = True; st += [(a, mi), (mi, b)]
    return [p for p, k in zip(pts, keep) if k]


def main():
    ap = argparse.ArgumentParser()
    for k in ("id", "osm", "ward", "ward-rel", "ref", "bbox", "out"): ap.add_argument("--" + k, required=True)
    a = ap.parse_args()
    x0, y0, x1, y1 = map(float, a.bbox.split(","))
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; kx = 111320 * math.cos(math.radians(cy)); ky = 110540
    loc = lambda p: (round((p[0] - cx) * kx), round((p[1] - cy) * ky))
    inb = lambda p: x0 <= p[0] <= x1 and y0 <= p[1] <= y1
    nodes, ways, places = {}, {}, {}
    for f in sorted(glob.glob(os.path.join(a.osm, "c_*.osm"))):
        r = ET.parse(f).getroot()
        for n in r.iter("node"):
            p = (float(n.get("lon")), float(n.get("lat"))); nodes[n.get("id")] = p
            t = {x.get("k"): x.get("v") for x in n.iter("tag")}
            if t.get("place") in ("town", "hamlet") and inb(p) and t.get("name:en") and t.get("name:ne"):   # only places named in both languages
                places[n.get("id")] = {"en": t.get("name:en") or t.get("name"), "ne": t.get("name:ne") or t.get("name") or t.get("name:en"), "p": loc(p), "k": t["place"]}
        for w in r.iter("way"):
            t = {x.get("k"): x.get("v") for x in w.iter("tag")}
            if "highway" in t or t.get("waterway") in ("river", "stream"): ways[w.get("id")] = (t, [x.get("ref") for x in w.iter("nd")])
    # the ward the notice names
    r = ET.parse(a.ward).getroot()
    WN = {n.get("id"): (float(n.get("lon")), float(n.get("lat"))) for n in r.iter("node")}
    WW = {w.get("id"): [x.get("ref") for x in w.iter("nd")] for w in r.iter("way")}
    rel = [x for x in r.iter("relation") if x.get("id") == a.ward_rel][0]
    segs = [WW[m.get("ref")] for m in rel.iter("member") if m.get("type") == "way"]
    ring = segs.pop(0)[:]
    while segs:
        for i, s in enumerate(segs):
            if s[0] == ring[-1]: ring += s[1:]; segs.pop(i); break
            if s[-1] == ring[-1]: ring += s[::-1][1:]; segs.pop(i); break
        else: raise SystemExit("ward ring does not close")
    poly = [WN[i] for i in ring]

    def inside(p):
        x, y = p; c = False
        for u, v in zip(poly, poly[1:]):
            if (u[1] > y) != (v[1] > y) and x < (v[0] - u[0]) * (y - u[1]) / (v[1] - u[1]) + u[0]: c = not c
        return c
    # the highway as one ordered line
    hw = [nd for t, nd in ways.values() if t.get("ref") == a.ref and t.get("highway") == "trunk"]
    hw = [nd for nd in hw if any(inb(nodes[i]) for i in nd)]
    line = hw.pop(0)[:]; grew = True
    while hw and grew:
        grew = False
        for i, s in enumerate(hw):
            if s[0] == line[-1]: line += s[1:]
            elif s[-1] == line[-1]: line += s[::-1][1:]
            elif s[-1] == line[0]: line = s[:-1] + line
            elif s[0] == line[0]: line = s[::-1][:-1] + line
            else: continue
            hw.pop(i); grew = True; break
    if nodes[line[0]][0] > nodes[line[-1]][0]: line.reverse()      # west to east
    onhw = set(line); pts = [nodes[i] for i in line if inb(nodes[i])]
    flags = [inside(p) for p in pts]; i0 = flags.index(True); i1 = len(flags) - 1 - flags[::-1].index(True)
    km = sum(math.hypot((q[0] - p[0]) * kx, (q[1] - p[1]) * ky) for p, q in zip(pts[i0:i1 + 1], pts[i0 + 1:i1 + 1])) / 1000
    road = [loc(p) for p in pts]
    major, minor, river = [], [], []
    for t, nd in ways.values():
        p = [nodes[i] for i in nd if i in nodes]
        if not any(inb(q) for q in p): continue
        h = t.get("highway")
        if t.get("waterway") == "river": river.append(simplify([loc(q) for q in p], 12))
        elif h == "trunk" and not (set(nd) <= onhw): major.append(simplify([loc(q) for q in p], 4))
        elif h in MAJOR: major.append(simplify([loc(q) for q in p], 6))
        elif h in MINOR: minor.append(simplify([loc(q) for q in p], 10))
    flat = lambda ls: [[c for p in l for c in p] for l in ls if len(l) > 1]
    out = {"id": a.id, "centre": [round(cy, 5), round(cx, 5)], "half": [round((x1 - cx) * kx), round((y1 - cy) * ky)],
           "ref": a.ref, "road": [c for p in road for c in p], "stretch": [i0, i1], "km": round(km, 1),
           "major": flat(major), "minor": flat(minor), "river": flat(river), "places": list(places.values()),
           "source": "OpenStreetMap contributors (ODbL)"}
    json.dump(out, open(a.out, "w"), ensure_ascii=False, separators=(",", ":"))
    print(a.out, os.path.getsize(a.out), "bytes; highway points", len(road), "stretch", i0, i1, km, "km; major", len(major), "minor", len(minor), "river", len(river), "places", len(places))


if __name__ == "__main__":
    main()
