#!/usr/bin/env python3
"""Bake a 3D pack for each airport in data/airports.json (data/geo/drive/air-<ICAO>.*).

  python3 scripts/bake_airports.py --osm DIR --dem DIR [ICAO...]

--osm  cache folder; a small OpenStreetMap extract around each airport is saved there as air_<ICAO>.osm
       (api/0.6/map?bbox=...), downloaded if missing.
The pack's line runs 7 km straight in toward the runway and then along it, so the view can look along the
approach. It is a straight line for looking at the surroundings, not a flight procedure. Of the two ends, the
one with more height to spare over the ground on a 3.2 degree line is used.
Runway (c) OpenStreetMap contributors, ODbL. Elevation: Mapzen Terrain Tiles.
"""
import argparse, json, math, os, subprocess, sys
import xml.etree.ElementTree as ET
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bake_drive as B

OUT_KM = 7000.0


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--osm", required=True); ap.add_argument("--dem", required=True); ap.add_argument("icao", nargs="*"); a = ap.parse_args()
    out = os.path.join(B.ROOT, "data", "geo", "drive"); dem = B.Dem(a.dem); ipath = os.path.join(out, "index.json"); index = json.load(open(ipath))
    for A in json.load(open(os.path.join(B.ROOT, "data", "airports.json")))["airports"]:
        ic = A["icao"]
        if a.icao and ic not in a.icao: continue
        la, lo = A["ll"]; fn = os.path.join(a.osm, f"air_{ic}.osm")
        if not (os.path.exists(fn) and os.path.getsize(fn) > 500):
            bb = f"{lo - 0.024:.4f},{la - 0.02:.4f},{lo + 0.024:.4f},{la + 0.02:.4f}"
            subprocess.run(["curl", "-sS", "-m", "120", "-A", "gati-dev-check/1.0", "-o", fn, "https://api.openstreetmap.org/api/0.6/map?bbox=" + bb])
        r = None
        for dx, dy in ((0, 0), (0.011, 0.009), (0.006, 0.005)):      # a dense city needs a smaller box; a way comes back whole anyway
            if dx:
                bb = f"{lo - dx:.4f},{la - dy:.4f},{lo + dx:.4f},{la + dy:.4f}"
                subprocess.run(["curl", "-sS", "-m", "120", "-A", "gati-dev-check/1.0", "-o", fn, "https://api.openstreetmap.org/api/0.6/map?bbox=" + bb])
            try: r = ET.parse(fn).getroot(); break
            except Exception: r = None
        if r is None: print(ic, "no extract"); continue
        N = {n.get("id"): (float(n.get("lon")), float(n.get("lat"))) for n in r.iter("node")}; best = None
        for w in r.iter("way"):
            t = {x.get("k"): x.get("v") for x in w.iter("tag")}
            if t.get("aeroway") != "runway": continue
            nd = [N[x.get("ref")] for x in w.iter("nd") if x.get("ref") in N]
            if len(nd) < 2 or nd[0] == nd[-1]: continue
            p0, p1 = B.fwd(*nd[0]), B.fwd(*nd[-1]); L = math.dist(p0, p1)
            if best is None or L > best[0]: best = (L, p0, p1, t)
        if not best: print(ic, "no runway in OpenStreetMap extract"); continue
        L, p0, p1, t = best
        try: width = float(str(t.get("width", "")).split()[0])
        except Exception: width = 30.0
        def clearance(th, far):
            ux, uy = (th[0] - far[0]) / L, (th[1] - far[1]) / L; z0 = dem.at(*B.inv(*th), 12); worst = 1e9
            for d in range(200, int(OUT_KM), 200):
                p = (th[0] + ux * d, th[1] + uy * d); worst = min(worst, z0 + d * math.tan(math.radians(3.2)) - dem.at(*B.inv(*p), 12))
            return worst
        c0, c1 = clearance(p0, p1), clearance(p1, p0); th, far = (p0, p1) if c0 >= c1 else (p1, p0)
        ux, uy = (th[0] - far[0]) / L, (th[1] - far[1]) / L; start = (th[0] + ux * OUT_KM, th[1] + uy * OUT_KM)
        line = [B.inv(*start), B.inv(*th), B.inv(*far)]; rid = "air-" + ic
        # points every 400 m so the straight line stays straight through the smoothing
        pts = []; 
        for (x0, y0), (x1, y1) in ((start, th), (th, far)):
            n = max(1, int(math.dist((x0, y0), (x1, y1)) / 400))
            for k in range(n): pts.append(B.inv(x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n))
        pts.append(B.inv(*far))
        p = B.bake(rid, pts, [], "", dem, out)
        f2 = os.path.join(out, rid + ".json"); J = json.load(open(f2)); J["approx"] = False
        hdg = (math.degrees(math.atan2(-ux, -uy)) + 360) % 360
        J["air"] = {"icao": ic, "thr": round(OUT_KM), "length": round(L), "width": round(width), "ref": t.get("ref", ""), "heading": round(hdg), "surface": t.get("surface", ""), "clear": round(max(c0, c1))}
        J["source"] = "Runway: OpenStreetMap contributors (ODbL). Elevation: Mapzen Terrain Tiles."
        json.dump(J, open(f2, "w"), ensure_ascii=False, separators=(",", ":"))
        index[rid] = {"approx": False, "km": p["km"], "air": True}
        print(rid, "runway", round(L), "m", t.get("ref"), "width", width, "surface", t.get("surface"), "clearance", round(c0), round(c1), os.path.getsize(f2), flush=True)
        json.dump(index, open(ipath, "w"), separators=(",", ":"), sort_keys=True)


if __name__ == "__main__":
    main()
