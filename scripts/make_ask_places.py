#!/usr/bin/env python3
"""Write data/ask-places.json: the place index the Ask chat (assets/js/askdata.js) uses to read a question.

- node: road place -> the district it stands in (point in polygon)
- units: local unit name -> district ids (only names Gati has; used to answer "is there an alert in Bharatpur?")
- km: road length by route id
- shared: where two routes run on the same road. shared[c][r] = [from, to], kilometres along c. When c has a closed
  part, a trip on r may meet it, so Ask says so instead of calling r open.
- at: kilometres along c for each road place close to it

Run again after data/roads.json gets a new route or place. Standard library only."""
import json, math, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
D = lambda p: json.loads((ROOT / "data" / p).read_text(encoding="utf-8"))
KX, KY, STEP, NEAR = 98.0, 111.0, 0.5, 0.4


def rings(g):
    polys = g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]
    return [p[0] for p in polys]


def inside(x, y, ring):
    hit, j = False, len(ring) - 1
    for i in range(len(ring)):
        (xi, yi), (xj, yj) = ring[i][:2], ring[j][:2]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
            hit = not hit
        j = i
    return hit


def walk(g):
    """Points every half kilometre with the distance from the start."""
    lines = g["coordinates"] if g["type"] == "MultiLineString" else [g["coordinates"]]
    out, km = [], 0.0
    for line in lines:
        for a, b in zip(line, line[1:]):
            d = math.hypot((b[0] - a[0]) * KX, (b[1] - a[1]) * KY)
            n = max(1, int(d / STEP))
            out += [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, km + d * i / n) for i in range(n)]
            km += d
    return out


def main():
    ids = {d["code"]: d["id"] for d in D("districts.json")}
    shapes = [(ids[f["properties"]["code"]], rings(f["geometry"])) for f in D("districts.geojson")["features"] if f["properties"].get("code") in ids]
    roads = D("roads.json")
    node = {}
    for k, n in roads["nodes"].items():
        y, x = n["ll"]
        hit = [d for d, rs in shapes if any(inside(x, y, r) for r in rs)]
        if not hit:  # just outside a simplified border: the nearest vertex decides
            hit = [min(shapes, key=lambda s: min(math.hypot((p[0] - x) * KX, (p[1] - y) * KY) for r in s[1] for p in r))[0]]
        node[k] = hit[0]
    units = {}
    for f in D("localunits.geojson")["features"]:
        p = f["properties"]
        d = ids.get(p.get("district"))
        if p.get("en") and d and d not in units.setdefault(p["en"], []):
            units[p["en"]].append(d)
    feats = D("geo/roads.geojson")["features"]
    known = {r["id"] for r in roads["routes"]}
    P = {f["properties"]["id"]: walk(f["geometry"]) for f in feats if f["properties"]["id"] in known}
    grid = {}
    for k, pts in P.items():
        g = grid[k] = {}
        for x, y, _ in pts:
            g.setdefault((int(x / 0.01), int(y / 0.01)), []).append((x, y))
    close = lambda x, y, g, lim: any(math.hypot((x - a) * KX, (y - b) * KY) < lim for i in (-1, 0, 1) for j in (-1, 0, 1) for a, b in g.get((int(x / 0.01) + i, int(y / 0.01) + j), ()))
    shared, at = {}, {}
    for c, pts in P.items():
        for r in P:
            if r == c:
                continue
            km = [k for x, y, k in pts if close(x, y, grid[r], NEAR)]
            if len(km) * STEP >= 4:
                shared.setdefault(c, {})[r] = [round(min(km)), round(max(km))]
        for n, v in roads["nodes"].items():
            y, x = v["ll"]
            d, k = min((math.hypot((x - a) * KX, (y - b) * KY), k) for a, b, k in pts)
            if d < 2.5:
                at.setdefault(c, {})[n] = round(k)
    out = {"note": "Written by scripts/make_ask_places.py. Do not edit by hand.", "node": node, "units": dict(sorted(units.items())),
           "km": {f["properties"]["id"]: round(f["properties"]["km"]) for f in feats if f["properties"].get("km")}, "shared": shared, "at": at}
    (ROOT / "data" / "ask-places.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(len(node), "road places,", len(units), "local units,", sum(map(len, shared.values())), "shared stretches")


if __name__ == "__main__":
    main()
