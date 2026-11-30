#!/usr/bin/env python3
"""Bake a 3D drive pack for each road in data/geo/roads.geojson.

A pack is what assets/js/drive3d.js draws: the road's real line with its height, and the hills around it.
Nothing here runs on the site; the packs are plain files under data/geo/drive/.

  python3 scripts/bake_drive.py --osm DIR --dem DIR [ids...]

--osm  folder with rels/<id>.osm (api/0.6/relation/<id>/full of route=road relations near the road) and
       idx_*.json ({road id: [relation ids]}), saved beforehand from the OpenStreetMap API.
--dem  cache folder for Terrarium elevation tiles (Mapzen / AWS Open Data); missing tiles are downloaded.

Per road: find the road in the OpenStreetMap relations as the cheapest path between the road's two ends that
stays near Gati's own line; take heights from the elevation tiles; cut a height grid of the corridor.
If no path is found the pack keeps Gati's simplified line and is marked approx (no slope figures are shown).
All packs share one flat frame for Nepal so that legs of a route line up: x east, y north, metres.
Road data (c) OpenStreetMap contributors, ODbL. Elevation: Mapzen Terrain Tiles (SRTM and others).
"""
import argparse, glob, heapq, io, json, math, os, subprocess, sys
import xml.etree.ElementTree as ET
import numpy as np
from PIL import Image

LON0, LAT0 = 84.0, 28.3
KX, KY = 111320 * math.cos(math.radians(LAT0)), 110540
fwd = lambda lon, lat: ((lon - LON0) * KX, (lat - LAT0) * KY)
inv = lambda x, y: (x / KX + LON0, y / KY + LAT0)
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


class Dem:
    def __init__(s, cache): s.cache, s.t = cache, {}
    def tile(s, z, x, y):
        k = (z, x, y)
        if k not in s.t:
            fn = os.path.join(s.cache, f"{z}_{x}_{y}.png")
            if not (os.path.exists(fn) and os.path.getsize(fn) > 500):
                for _ in range(4):
                    r = subprocess.run(["curl", "-sS", "-m", "60", "-o", fn, "-w", "%{http_code}", f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"], capture_output=True, text=True)
                    if r.stdout.strip() == "200": break
            a = np.asarray(Image.open(fn).convert("RGB"), dtype=np.float32)
            s.t[k] = a[:, :, 0] * 256 + a[:, :, 1] + a[:, :, 2] / 256 - 32768
            if len(s.t) > 400: s.t.pop(next(iter(s.t)))
        return s.t[k]
    def at(s, lon, lat, z):
        n = 2 ** z; fx = (lon + 180) / 360 * n; fy = (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n
        px, py = fx * 256 - 0.5, fy * 256 - 0.5; x0, y0 = math.floor(px), math.floor(py); tx, ty = px - x0, py - y0
        def g(X, Y): return float(s.tile(z, X // 256, Y // 256)[Y % 256, X % 256])
        return (g(x0, y0) * (1 - tx) + g(x0 + 1, y0) * tx) * (1 - ty) + (g(x0, y0 + 1) * (1 - tx) + g(x0 + 1, y0 + 1) * tx) * ty


NODEKIND = {"crossing": "x", "traffic_signals": "s", "stop": "p", "mini_roundabout": "r", "bus_stop": "u", "toll_gantry": "g"}
UNPAVED = {"unpaved", "gravel", "dirt", "earth", "ground", "mud", "sand", "compacted", "fine_gravel", "pebblestone", "rock"}
NTAG = {}


def load_rel(fn, nodes, edges):
    try: r = ET.parse(fn).getroot()
    except Exception: return
    for n in r.iter("node"):
        nodes[n.get("id")] = (float(n.get("lon")), float(n.get("lat")))
        t = {x.get("k"): x.get("v") for x in n.iter("tag")}
        if not t: continue
        k = NODEKIND.get(t.get("highway")) or ("b" if t.get("traffic_calming") else "") or ("g" if t.get("barrier") == "toll_booth" else "") or ("l" if t.get("railway") == "level_crossing" else "")
        if k == "x" and t.get("crossing") == "traffic_signals": k = "s"
        if k: NTAG[n.get("id")] = k
    for w in r.iter("way"):
        t = {x.get("k"): x.get("v") for x in w.iter("tag")}
        if "highway" not in t or t["highway"] in ("path", "footway", "steps", "construction", "proposed"): continue
        nd = [x.get("ref") for x in w.iter("nd")]
        fl = "t" if t.get("tunnel") in ("yes", "avalanche_protector") else "b" if t.get("bridge") and t.get("bridge") != "no" else ""
        nm = ""
        if fl:                                                                     # "English|Nepali" where OpenStreetMap has both
            raw = t.get("bridge:name") or t.get("tunnel:name") or t.get("name") or ""; asc = raw.isascii()
            en = t.get("name:en") or (raw if asc else ""); ne = t.get("name:ne") or ("" if asc else raw); nm = (en + "|" + ne) if en and ne and en != ne else (en or ne)
        e = (fl, nm, "u" if t.get("surface") in UNPAVED else "")
        for a, b in zip(nd, nd[1:]): edges.setdefault(a, {})[b] = e; edges.setdefault(b, {})[a] = e


def dist_to_line(p, line, step=1):
    best = 1e18
    for i in range(0, len(line) - 1, step):
        ax, ay = line[i]; bx, by = line[min(len(line) - 1, i + step)]; dx, dy = bx - ax, by - ay; L = dx * dx + dy * dy or 1
        t = max(0, min(1, ((p[0] - ax) * dx + (p[1] - ay) * dy) / L)); d = (p[0] - ax - dx * t) ** 2 + (p[1] - ay - dy * t) ** 2
        if d < best: best = d
    return math.sqrt(best)


def find_path(gline, rels, osm):
    nodes, edges = {}, {}
    for r in rels: load_rel(os.path.join(osm, "rels", r + ".osm"), nodes, edges)
    if not edges: return None
    P = {k: fwd(*nodes[k]) for k in edges if k in nodes}
    # join pieces that nearly touch (a roundabout or a link left out of the relation): nodes of different pieces within 300 m
    comp = {}
    for s0 in P:
        if s0 in comp: continue
        st = [s0]; comp[s0] = s0
        while st:
            u = st.pop()
            for v in edges[u]:
                if v in P and v not in comp: comp[v] = s0; st.append(v)
    cell = {}
    for k, q in P.items(): cell.setdefault((int(q[0] // 300), int(q[1] // 300)), []).append(k)
    gap = set()
    for k, q in P.items():
        if len(edges[k]) > 2: continue
        cx, cy = int(q[0] // 300), int(q[1] // 300); best = None
        for i in (-1, 0, 1):
            for j in (-1, 0, 1):
                for o in cell.get((cx + i, cy + j), ()):
                    if comp[o] != comp[k]:
                        d = math.dist(q, P[o])
                        if d < 300 and (best is None or d < best[0]): best = (d, o)
        if best: edges[k][best[1]] = ("", "", ""); edges[best[1]][k] = ("", "", ""); gap.add((k, best[1])); gap.add((best[1], k))
    # ends: the nearest node, among pieces big enough to be a road
    size = {}
    for c in comp.values(): size[c] = size.get(c, 0) + 1
    big = [k for k in P if size[comp[k]] >= 60] or list(P)
    near = lambda q: min(big, key=lambda k: (P[k][0] - q[0]) ** 2 + (P[k][1] - q[1]) ** 2)
    a, b = near(gline[0]), near(gline[-1])
    if math.dist(P[a], gline[0]) > 3000 or math.dist(P[b], gline[-1]) > 3000: return None
    step = max(1, len(gline) // 200); pen = {}
    def cost(u, v):
        d = math.dist(P[u], P[v]) * (4 if (u, v) in gap else 1)
        if edges[u][v][0] == "t" and d > 20: return d * 0.25                         # a road tunnel is the road now, even where Gati's older line goes over the pass
        if v not in pen: pen[v] = dist_to_line(P[v], gline, step)
        return d * (1 if pen[v] < 1500 else 3 if pen[v] < 4000 else 12)
    D, prev, H = {a: 0}, {}, [(0, a)]
    while H:
        d, u = heapq.heappop(H)
        if u == b: break
        if d > D.get(u, 1e18): continue
        for v in edges[u]:
            if v not in P: continue
            nd = d + cost(u, v)
            if nd < D.get(v, 1e18): D[v] = nd; prev[v] = u; heapq.heappush(H, (nd, v))
    if b not in prev and a != b: return None
    path = [b]
    while path[-1] != a: path.append(prev[path[-1]])
    path.reverse()
    pts = [P[k] for k in path]; flags = [edges[u][v] for u, v in zip(path, path[1:])]
    cum = [0.0]
    for u, v in zip(pts, pts[1:]): cum.append(cum[-1] + math.dist(u, v))
    feats = [(cum[i], NTAG[k]) for i, k in enumerate(path) if k in NTAG]
    return pts, flags, feats


def smooth_line(p, step):
    o = []
    for i in range(len(p) - 1):
        a, b, c, d = p[max(0, i - 1)], p[i], p[i + 1], p[min(len(p) - 1, i + 2)]; n = max(1, round(math.dist(b, c) / step))
        for k in range(n):
            t = k / n; t2, t3 = t * t, t * t * t
            o.append(tuple(0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3) for j in (0, 1)))
    o.append(p[-1]); return o


def resample(pts, flags, step):
    """points every `step` metres along the path, with the flag of the edge each falls on"""
    out, fl = [pts[0]], [flags[0] if flags else ("", "", "")]; carry = 0.0
    for i in range(len(pts) - 1):
        a, b = pts[i], pts[i + 1]; L = math.dist(a, b)
        if L == 0: continue
        t = step - carry
        while t <= L: out.append((a[0] + (b[0] - a[0]) * t / L, a[1] + (b[1] - a[1]) * t / L)); fl.append(flags[i] if flags else ("", "", "")); t += step
        carry = L - (t - step)
    if math.dist(out[-1], pts[-1]) > 1: out.append(pts[-1]); fl.append(fl[-1])
    return out, fl


def bake(rid, gcoords, rels, osm, dem, outdir):
    gline = [fwd(*c) for c in gcoords]; glen = sum(math.dist(a, b) for a, b in zip(gline, gline[1:]))
    got = find_path(gline, rels, osm) if rels else None; approx = True
    if got:
        L = sum(math.dist(a, b) for a, b in zip(got[0], got[0][1:]))
        if 0.7 < L / glen < 1.6: approx = False
    feats = []
    if approx: pts, fl = resample(smooth_line(gline, 40), None, 15)
    else: pts, fl = resample(got[0], got[1], 15); feats = got[2]
    n = len(pts); true_len = [0.0]
    for a, b in zip(pts, pts[1:]):
        la = inv(*a)[1]; k = math.cos(math.radians(la)) / math.cos(math.radians(LAT0)); true_len.append(true_len[-1] + math.hypot((b[0] - a[0]) * k, b[1] - a[1]))
    # heights along the road: zoom 12 (about 34 m), then smoothed over about 200 m so DEM noise is not read as slope
    z = np.array([dem.at(*inv(*p), 12) for p in pts], dtype=np.float64)
    for i, f in enumerate(fl):
        pass
    k = 13; pad = np.pad(z, k // 2, mode="edge"); zs = np.convolve(pad, np.ones(k) / k, mode="valid")
    # bridges and tunnels run straight between their ends
    runs = []; i = 0
    while i < n:
        if fl[i][0]:
            j = i
            while j + 1 < n and fl[j + 1][0] == fl[i][0]: j += 1
            if j > i:
                a, b = max(0, i - 1), min(n - 1, j + 1)
                for q in range(a, b + 1): zs[q] = zs[a] + (zs[b] - zs[a]) * (q - a) / max(1, b - a)
                nms = [fl[q][1] for q in range(i, j + 1) if fl[q][1]]; nm = max(nms, key=lambda x: ("|" in x, x.isascii())) if nms else ""
                if nm and "|" not in nm:                                              # pair an English and a Nepali name found on different pieces
                    other = next((x for x in nms if x.isascii() != nm.isascii()), ""); nm = (nm + "|" + other if nm.isascii() else other + "|" + nm) if other else nm
                if (j - i) * 15 >= 30: runs.append([i, j, fl[i][0], nm])
            i = j + 1
        else: i += 1
    # the corridor grid, zoom 10 heights (about 135 m)
    xs = [p[0] for p in pts]; ys = [p[1] for p in pts]; M = 6500
    x0, x1, y0, y1 = min(xs) - M, max(xs) + M, min(ys) - M, max(ys) + M
    res = 140.0
    while ((x1 - x0) / res) * ((y1 - y0) / res) > 150000: res *= 1.15
    res = round(res); W, H = int((x1 - x0) / res) + 2, int((y1 - y0) / res) + 2
    # distance mask and road burn, from road points every ~60 m
    near = np.full((H, W), 1e9, dtype=np.float32); nearb = np.full((H, W), 1e9, dtype=np.float32); rz = np.zeros((H, W), dtype=np.float32); R = int(M / res) + 1
    gy, gx = np.mgrid[0:H, 0:W]
    for i in range(0, n, 4):
        cxg, cyg = (pts[i][0] - x0) / res, (pts[i][1] - y0) / res; a0, a1 = max(0, int(cxg) - R), min(W, int(cxg) + R + 2); b0, b1 = max(0, int(cyg) - R), min(H, int(cyg) + R + 2)
        d = np.hypot(gx[b0:b1, a0:a1] - cxg, gy[b0:b1, a0:a1] - cyg) * res; sub = near[b0:b1, a0:a1]; m = d < sub
        sub[m] = d[m]
        if fl[i][0] != "t":                                                        # a tunnel does not cut the hill above it
            sb = nearb[b0:b1, a0:a1]; mb = d < sb; sb[mb] = d[mb]; rz[b0:b1, a0:a1][mb] = zs[i]
    hgt = np.zeros((H, W), dtype=np.float32); keep = near < M
    for j, i in zip(*np.nonzero(keep)): hgt[j, i] = dem.at(*inv(x0 + i * res, y0 + j * res), 10)
    w = np.clip(1 - (nearb - res * 0.6) / (res * 1.6), 0, 1); w = w * w * (3 - 2 * w)      # the road cut into the grid
    hgt = hgt * (1 - w) + rz * w
    v = np.where(keep, np.clip(np.round((hgt + 500) * 8), 1, 65535), 0).astype(np.uint16)
    img = np.zeros((H, W, 3), dtype=np.uint8); img[:, :, 0] = v >> 8; img[:, :, 1] = v & 255
    Image.fromarray(img[::-1], "RGB").save(os.path.join(outdir, rid + ".png"), optimize=True)
    # road line, thinned: keep a point where the line bends or the slope changes, at least every 60 m
    keepi = [0]
    for i in range(1, n - 1):
        j = keepi[-1]; a, b, c = pts[j], pts[i], pts[i + 1]
        cr = abs((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) / (math.dist(a, b) * math.dist(b, c) + 1e-9)
        if (i - j) * 15 >= 60 or cr > 0.035 or abs((zs[i] - zs[j]) - (zs[i + 1] - zs[i]) * (i - j)) > 1.2 or any(i in (r[0], r[1]) for r in ()): keepi.append(i)
    keepi.append(n - 1); ki = {i: q for q, i in enumerate(keepi)}
    def snap(i): return min(range(len(keepi)), key=lambda q: abs(keepi[q] - i))
    unpaved = []; i = 0
    while i < n:
        if fl[i][2]:
            j = i
            while j + 1 < n and fl[j + 1][2]: j += 1
            if (j - i) * 15 >= 150: unpaved.append([round(true_len[i]), round(true_len[j])])
            i = j + 1
        else: i += 1
    dz = np.diff(zs); climb = float(dz[dz > 0].sum()); drop = float(-dz[dz < 0].sum())
    g = [(zs[min(n - 1, i + 7)] - zs[i]) / (15 * min(7, n - 1 - i) or 1) * 100 for i in range(n)]
    pack = {"id": rid, "approx": approx, "km": round(true_len[-1] / 1000, 1), "frame": [LON0, LAT0, round(KX, 2), KY],
            "road": [round(c) if q < 2 else round(c * 10) for i in keepi for q, c in enumerate((pts[i][0], pts[i][1], zs[i]))],
            "len": [round(true_len[i]) for i in keepi],
            "feat": [[round(true_len[min(n - 1, round(d / 15))]), k] for d, k in feats],
            "unpaved": unpaved, "runs": [[snap(r[0]), snap(r[1]), r[2], r[3]] for r in runs],
            "grid": {"x0": round(x0), "y0": round(y0), "res": res, "w": W, "h": H},
            "elev": {"min": round(float(zs.min())), "max": round(float(zs.max())), "maxAt": round(true_len[int(zs.argmax())]), "climb": round(climb), "drop": round(drop), "steep": round(float(np.percentile(np.abs(g), 99)), 1)},
            "source": "Road: OpenStreetMap contributors (ODbL)" + (" (simplified line)" if approx else "") + ". Elevation: Mapzen Terrain Tiles."}
    json.dump(pack, open(os.path.join(outdir, rid + ".json"), "w"), ensure_ascii=False, separators=(",", ":"))
    return pack


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--osm", required=True); ap.add_argument("--dem", required=True); ap.add_argument("ids", nargs="*")
    a = ap.parse_args(); out = os.path.join(ROOT, "data", "geo", "drive"); os.makedirs(out, exist_ok=True)
    idx = {}
    for f in glob.glob(os.path.join(a.osm, "idx_*.json")):
        for k, v in json.load(open(f)).items(): idx[k] = sorted(set(idx.get(k, [])) | set(v))
    g = json.load(open(os.path.join(ROOT, "data", "geo", "roads.geojson"))); dem = Dem(a.dem); index = {}
    ipath = os.path.join(out, "index.json")
    if os.path.exists(ipath): index = json.load(open(ipath))
    for f in g["features"]:
        rid = f["properties"]["id"]
        if a.ids and rid not in a.ids: continue
        c = f["geometry"]["coordinates"] if f["geometry"]["type"] == "LineString" else [q for l in f["geometry"]["coordinates"] for q in l]
        p = bake(rid, c, idx.get(rid, []), a.osm, dem, out)
        index[rid] = {"approx": p["approx"], "km": p["km"]}
        print(rid, "approx" if p["approx"] else "real", p["km"], "km", len(p["road"]) // 3, "pts", p["grid"], p["elev"], os.path.getsize(os.path.join(out, rid + ".json")), os.path.getsize(os.path.join(out, rid + ".png")), len(p["runs"]), "runs", flush=True)
        json.dump(index, open(ipath, "w"), separators=(",", ":"), sort_keys=True)


if __name__ == "__main__":
    main()
