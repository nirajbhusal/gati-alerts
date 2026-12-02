#!/usr/bin/env python3
"""Add the buildings beside each road to the 3D drive packs (data/geo/drive/<id>.b.json).

  unzip -p hotosm_npl_buildings_polygons_geojson.zip '*.geojson' | python3 scripts/bake_buildings.py

Input: the Humanitarian OpenStreetMap Team export of OpenStreetMap buildings in Nepal (one GeoJSON feature per
line), read from standard input. Kept: buildings whose outline starts within about 60 m of a road in the packs.
Each is stored as a box: centre, half length, half width, direction, and the number of floors where
OpenStreetMap gives it (0 when it does not; the view then draws a plain two-storey box).
Buildings (c) OpenStreetMap contributors, ODbL.
"""
import glob, json, math, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = os.path.join(ROOT, "data", "geo", "drive")
CELL, REACH = 60.0, 1


def main():
    cells, frame = {}, None
    for f in sorted(glob.glob(os.path.join(D, "*.json"))):
        b = os.path.basename(f)
        if b in ("index.json", "stats.json") or b.endswith(".b.json"): continue
        J = json.load(open(f)); frame = J["frame"]; rid = J["id"]; r = J["road"]; px = py = None
        air = J.get("air"); reach = 14 if air else REACH                       # around an airport, everything within about 850 m of the runway
        if J.get("trail"): continue                                            # trails carry no buildings
        for i in range(0, len(r), 3):
            if air and J["len"][i // 3] < air["thr"] - 400: px, py = r[i], r[i + 1]; continue
            x, y = r[i], r[i + 1]
            if px is not None:
                n = max(1, int(math.hypot(x - px, y - py) / 30))
                for k in range(1, n + 1):
                    qx, qy = px + (x - px) * k / n, py + (y - py) * k / n; cx, cy = int(qx // CELL), int(qy // CELL)
                    for i2 in range(-reach, reach + 1):
                        for j2 in range(-reach, reach + 1): cells.setdefault((cx + i2, cy + j2), set()).add(rid)
            px, py = x, y
    LON0, LAT0, KX, KY = frame
    first = re.compile(r'"coordinates": \[ \[ \[ ([-0-9.]+), ([-0-9.]+)')
    lev = re.compile(r'"building:levels": "?([0-9]+)')
    out, seen, n = {}, 0, 0
    for line in sys.stdin:
        m = first.search(line)
        if not m: continue
        seen += 1
        x, y = (float(m.group(1)) - LON0) * KX, (float(m.group(2)) - LAT0) * KY
        ids = cells.get((int(x // CELL), int(y // CELL)))
        if not ids: continue
        try: g = json.loads(line.rstrip().rstrip(","))["geometry"]
        except Exception: continue
        ring = g["coordinates"][0] if g["type"] == "Polygon" else g["coordinates"][0][0]
        P = [((c[0] - LON0) * KX, (c[1] - LAT0) * KY) for c in ring[:-1]]
        if len(P) < 3: continue
        # direction of the longest wall, then the box that holds the outline along it
        bl, ang = 0, 0
        for a, b in zip(P, P[1:] + P[:1]):
            d = math.hypot(b[0] - a[0], b[1] - a[1])
            if d > bl: bl, ang = d, math.atan2(b[1] - a[1], b[0] - a[0])
        ca, sa = math.cos(ang), math.sin(ang); U = [p[0] * ca + p[1] * sa for p in P]; V = [-p[0] * sa + p[1] * ca for p in P]
        hl, hw = (max(U) - min(U)) / 2, (max(V) - min(V)) / 2
        if hl < 1.5 or hw < 1.5 or hl > 90 or hw > 90: continue
        u, v = (max(U) + min(U)) / 2, (max(V) + min(V)) / 2; cx, cy = u * ca - v * sa, u * sa + v * ca
        lm = lev.search(line); rec = [round(cx), round(cy), round(hl * 10), round(hw * 10), round(math.degrees(ang)) % 180, min(30, int(lm.group(1))) if lm else 0]
        for rid in ids: out.setdefault(rid, []).extend(rec)
        n += 1
    tot = 0
    for rid, a in out.items():
        fn = os.path.join(D, rid + ".b.json"); json.dump({"id": rid, "b": a, "source": "Buildings: OpenStreetMap contributors (ODbL), via the Humanitarian OpenStreetMap Team export"}, open(fn, "w"), separators=(",", ":")); tot += os.path.getsize(fn)
    ix = json.load(open(os.path.join(D, "index.json")))
    for rid in ix: ix[rid]["b"] = len(out.get(rid, [])) // 6
    json.dump(ix, open(os.path.join(D, "index.json"), "w"), separators=(",", ":"), sort_keys=True)
    print("features", seen, "kept", n, "roads", len(out), "bytes", tot)


if __name__ == "__main__":
    main()
