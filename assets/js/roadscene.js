/* A tilted road view drawn on a canvas, and a driving simulation along it.
   Two sources of road lines, both on Gati's own site, no map tiles and no outside request:
   - mount(): one place on a highway, from a baked file of real road lines (data/geo/spots/<id>.json, made by
     scripts/bake_spot.py from OpenStreetMap). The marked stretch is the part of the highway inside the ward the
     official notice names. Gati does not guess a single point inside it.
   - route(): a whole highway or a checked route, from data/geo/roads.geojson (simplified OpenStreetMap lines,
     smoothed here), coloured by each section's status in data/roads.json.
   The drive is a simulation of the line, not a film of the road: no slopes, no live traffic, and the real road has
   more bends than the simplified line. The small vehicles are decoration. Status shown on the way is the same
   official status the page lists; nothing is inferred. */
(function () {
  const G = window.Gati; if (!G) return;
  const T = (ne, en) => (G.lang === "ne" ? ne : en), N = (v) => G.num(String(v)), E = (s) => G.esc(s);
  const RAD = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pairs = (f) => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i], f[i + 1]]); return o; };
  const PAL = {
    light: { sky0: "#BFD9E6", sky1: "#F1E6CF", g0: "#E6D6B4", g1: "#D8C49C", road: "#4A4A52", edge: "#2F2F36", mark: "#F4F1E8", major: "#6A6A72", minor: "#B9A47E", river: "#5FB3BE", riverE: "#3F97A3", text: "#14202B", halo: "rgba(255,255,255,.88)", post: "#F4F1E8" },
    dark: { sky0: "#0B1424", sky1: "#1C2A3A", g0: "#1E2A36", g1: "#172029", road: "#565C6B", edge: "#0C1118", mark: "#E8E6DC", major: "#465062", minor: "#33404E", river: "#1F6F79", riverE: "#17555D", text: "#EAF0F6", halo: "rgba(11,20,36,.88)", post: "#C7CED6" }
  };
  const STC = { open: "#16a34a", oneway: "#f59e0b", blocked: "#dc2626", none: "#86D8A0" };
  const STN = { open: ["खुला", "Open"], oneway: ["एकतर्फी / आंशिक", "One-way / partly open"], blocked: ["बन्द", "Blocked"], none: ["आधिकारिक स्थिति छैन", "No official status"] };
  /* Catmull-Rom through the points, so a coarse line reads as a road, about one point every `step` metres */
  function smooth(p, step) {
    if (p.length < 3) return p; const o = [];
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)], n = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
      for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; o.push([0.5 * (2 * b[0] + (c[0] - a[0]) * t + (2 * a[0] - 5 * b[0] + 4 * c[0] - d[0]) * t2 + (3 * b[0] - a[0] - 3 * c[0] + d[0]) * t3), 0.5 * (2 * b[1] + (c[1] - a[1]) * t + (2 * a[1] - 5 * b[1] + 4 * c[1] - d[1]) * t2 + (3 * b[1] - a[1] - 3 * c[1] + d[1]) * t3)]); }
    }
    o.push(p[p.length - 1]); return o;
  }

  /* M: { road:[[x,y]], zones:[{s0,s1,col,status,name}], bars:[s], places:[{p,ne,en}], major, minor, river, half:[x,y],
          label, labelS, home:{s0,s1}, closedNow, caption(), simNote } */
  function scene(el, M, o) {
    o = o || {};
    const road = M.road, major = M.major || [], minor = M.minor || [], river = M.river || [];
    const cum = [0]; for (let i = 1; i < road.length; i++) cum.push(cum[i - 1] + Math.hypot(road[i][0] - road[i - 1][0], road[i][1] - road[i - 1][1]));
    const LEN = cum[cum.length - 1], SP = LEN / Math.max(1, road.length - 1), zones = M.zones || [], bars = M.bars || [];
    const idx = (s) => { let lo = 0, hi = cum.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= s) lo = m; else hi = m; } return lo; };
    const at = (s) => { s = clamp(s, 0, LEN); const lo = idx(s), hi = Math.min(road.length - 1, lo + 1), a = road[lo], b = road[hi], t = (s - cum[lo]) / ((cum[hi] - cum[lo]) || 1), dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; return { x: a[0] + dx * t, y: a[1] + dy * t, dx: dx / L, dy: dy / L }; };
    const hs = M.home || { s0: 0, s1: LEN }, mid = at((hs.s0 + hs.s1) / 2), reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const zoneAt = (s) => zones.find((z) => s >= z.s0 && s <= z.s1);
    const pls = (M.places || []).map((p) => { let best = 0, bd = 1e18; for (let i = 0; i < road.length; i += 2) { const d = (road[i][0] - p.p[0]) ** 2 + (road[i][1] - p.p[1]) ** 2; if (d < bd) { bd = d; best = i; } } return Object.assign({ s: cum[best], near: bd < 2500 * 2500 }, p); });
    el.classList.add("rsbox");
    el.innerHTML = `<canvas class="rscv" role="img" aria-label="${E(T(`${M.label} को सडक दृश्य`, `Road view: ${M.label}`))}"></canvas>
      <div class="rsctl"><button type="button" data-a="in" aria-label="${T("ठूलो", "Zoom in")}">+</button><button type="button" data-a="out" aria-label="${T("सानो", "Zoom out")}">−</button><button type="button" data-a="rot" aria-label="${T("घुमाउनुहोस्", "Rotate")}">⟳</button><button type="button" data-a="home" aria-label="${T("सुरुको दृश्य", "Reset view")}">⌂</button></div>
      <button type="button" class="rsdrive"></button><div class="rshud" hidden></div><p class="rsnote"></p>`;
    const cv = el.querySelector("canvas"), cx = cv.getContext("2d"), driveB = el.querySelector(".rsdrive"), note = el.querySelector(".rsnote"), hud = el.querySelector(".rshud");
    const HOME = { tx: mid.x, ty: mid.y, yaw: M.yaw == null ? -18 * RAD : M.yaw, pitch: (M.pitch || 40) * RAD, dist: 0 };
    let W = 0, H = 0, F = 0, cam = Object.assign({}, HOME), P = PAL.light, raf = 0, last = 0, seen = true, dirty = true;
    let sim = null;   /* { s, v (m/s), want (km/h), warp, paused, stop } */
    const MAXD = Math.max(14000, LEN * 1.6);
    const fit = () => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = idx(hs.s0); i <= idx(hs.s1) + 1 && i < road.length; i++) { x0 = Math.min(x0, road[i][0]); x1 = Math.max(x1, road[i][0]); y0 = Math.min(y0, road[i][1]); y1 = Math.max(y1, road[i][1]); }
      const span = Math.max(x1 - x0, (y1 - y0) * 1.9, 600); HOME.tx = (x0 + x1) / 2; HOME.ty = (y0 + y1) / 2; HOME.dist = clamp(span / (W / F) * 1.12, 500, MAXD); };
    const size = () => { const r = el.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = Math.max(200, r.width); H = Math.max(160, r.height); cv.width = W * d; cv.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0); F = W * 0.95; const first = !HOME.dist; fit(); if (first) cam = Object.assign({}, HOME); dirty = true; };
    /* camera */
    let B = null;
    const basis = () => { const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch), sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw); const f = [sy * cp, cy * cp, -sp], r = [cy, -sy, 0], u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]]; B = { f, r, u, c: [cam.tx - f[0] * cam.dist, cam.ty - f[1] * cam.dist, -f[2] * cam.dist] }; };
    const toCam = (p, h) => { const x = p[0] - B.c[0], y = p[1] - B.c[1], z = (h || 0) - B.c[2]; return [x * B.r[0] + y * B.r[1], x * B.u[0] + y * B.u[1] + z * B.u[2], x * B.f[0] + y * B.f[1] + z * B.f[2]]; };
    const NEAR = 3, scr = (c) => [W / 2 + F * c[0] / c[2], H / 2 - F * c[1] / c[2]];
    const proj = (p, h) => { const c = toCam(p, h); return c[2] < NEAR ? null : scr(c); };
    const FAR = () => cam.dist * 9 + 4000;
    /* a ribbon of the given half width along a line; [i0,i1] and stride keep long roads cheap */
    function ribbon(line, hw, fill, s0, s1, base, i0, i1, st) {
      cx.beginPath(); let any = false; const far = FAR(); st = st || 1; i0 = i0 || 0; i1 = i1 == null ? line.length - 1 : i1;
      for (let i = i0 + st; ; i += st) {
        if (i > i1) { if (i - st >= i1) break; i = i1; }
        const j = i - st < i0 ? i0 : i - st; if (base && (base[i] < s0 || base[j] > s1)) continue;
        const a = line[j], b = line[i], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); if (!L) continue;
        const nx = -dy / L * hw, ny = dx / L * hw, ex = dx / L * hw * 0.35, ey = dy / L * hw * 0.35;
        const q = [toCam([a[0] - ex + nx, a[1] - ey + ny]), toCam([b[0] + ex + nx, b[1] + ey + ny]), toCam([b[0] + ex - nx, b[1] + ey - ny]), toCam([a[0] - ex - nx, a[1] - ey - ny])];
        if (q[0][2] < NEAR || q[1][2] < NEAR || q[2][2] < NEAR || q[3][2] < NEAR || q[0][2] > far) continue;
        const s = q.map(scr); if (Math.max(s[0][0], s[1][0], s[2][0], s[3][0]) < -40 || Math.min(s[0][0], s[1][0], s[2][0], s[3][0]) > W + 40) continue;
        cx.moveTo(s[0][0], s[0][1]); cx.lineTo(s[1][0], s[1][1]); cx.lineTo(s[2][0], s[2][1]); cx.lineTo(s[3][0], s[3][1]); cx.closePath(); any = true;
      }
      if (any) { cx.fillStyle = fill; cx.fill(); }
    }
    const quad = (c, ax, ay, hl, hw, fill, h) => { const nx = -ay, ny = ax, q = [[c[0] - ax * hl + nx * hw, c[1] - ay * hl + ny * hw], [c[0] + ax * hl + nx * hw, c[1] + ay * hl + ny * hw], [c[0] + ax * hl - nx * hw, c[1] + ay * hl - ny * hw], [c[0] - ax * hl - nx * hw, c[1] - ay * hl - ny * hw]].map((p) => proj(p, h)); if (q.some((p) => !p)) return; cx.beginPath(); cx.moveTo(q[0][0], q[0][1]); for (let i = 1; i < 4; i++) cx.lineTo(q[i][0], q[i][1]); cx.closePath(); cx.fillStyle = fill; cx.fill(); };
    /* a small box vehicle: shadow, body, cabin */
    const car = (a, off, dir, hw, colr, own) => { const c = [a.x - a.dy * off, a.y + a.dx * off], L = hw * (own ? 0.62 : 0.56), Wd = hw * (own ? 0.3 : 0.26), ht = hw * 0.3;
      quad(c, a.dx, a.dy, L * 1.1, Wd * 1.15, "rgba(0,0,0,.28)"); quad(c, a.dx, a.dy, L, Wd, colr, ht * 0.5); quad([c[0] - a.dx * dir * L * 0.12, c[1] - a.dy * dir * L * 0.12], a.dx, a.dy, L * 0.5, Wd * 0.82, own ? "rgba(255,255,255,.75)" : "rgba(20,32,43,.55)", ht);
      if (own) { quad([c[0] - a.dx * dir * L * 0.98, c[1] - a.dy * dir * L * 0.98], a.dx, a.dy, L * 0.04, Wd * 0.9, "#ff5a4a", ht * 0.5); } };
    /* other vehicles: decoration only */
    const CARCOL = ["#F28C1E", "#0F7C86", "#F4F1E8", "#2B5C9E", "#C7CED6", "#E0B34A"], nCars = clamp(Math.round(LEN / 1400), 10, 90);
    const cars = []; for (let i = 0; i < nCars; i++) { const dir = i % 2 ? 1 : -1; let s = (i + 0.5) / nCars * LEN; if (M.closedNow && s > hs.s0 - 60 && s < hs.s1 + 60) s = dir > 0 ? hs.s0 * (i / nCars) : hs.s1 + (LEN - hs.s1) * (i / nCars); cars.push({ s, dir, c: CARCOL[i % CARCOL.length], k: 0.8 + (i * 37 % 10) / 25 }); }
    function step(dt) {
      const v = sim ? 13 : 15 + cam.dist * 0.035, gap = sim ? 14 : 26 + cam.dist * 0.05;
      cars.forEach((c) => { c.s += c.dir * v * c.k * dt * (sim ? Math.min(sim.warp, 4) : 1); if (c.s > LEN) c.s -= LEN; if (c.s < 0) c.s += LEN; });
      if (M.closedNow) {
        cars.filter((c) => c.dir > 0 && c.s <= hs.s1).sort((a, b) => b.s - a.s).forEach((c, i) => { c.s = Math.max(0, Math.min(c.s, hs.s0 - gap * (i + 1))); });
        cars.filter((c) => c.dir < 0 && c.s >= hs.s0).sort((a, b) => a.s - b.s).forEach((c, i) => { c.s = Math.min(LEN, Math.max(c.s, hs.s1 + gap * (i + 1))); });
      }
    }
    function label(p, txt, big, dot, colr) {
      const s = proj(p); if (!s || s[0] < 30 || s[0] > W - 30 || s[1] < 22 || s[1] > H - 8) return;
      cx.font = `${big ? 700 : 600} ${big ? 13 : 11.5}px Inter, Mukta, sans-serif`; cx.textAlign = "center"; cx.textBaseline = "bottom";
      const w = cx.measureText(txt).width + (big ? 18 : 10), h = big ? 22 : 17, y = s[1] - (big ? 16 : 8);
      if (big) { cx.strokeStyle = colr; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(s[0], s[1]); cx.lineTo(s[0], y); cx.stroke(); }
      cx.fillStyle = big ? colr : P.halo; cx.beginPath(); if (cx.roundRect) cx.roundRect(s[0] - w / 2, y - h, w, h, h / 2); else cx.rect(s[0] - w / 2, y - h, w, h); cx.fill();
      cx.fillStyle = big ? "#fff" : P.text; cx.fillText(txt, s[0], y - (big ? 5 : 3));
      if (dot) { cx.fillStyle = P.text; cx.beginPath(); cx.arc(s[0], s[1], 2.5, 0, 7); cx.fill(); }
    }
    /* how sharply the line turns over the next `d` metres, in degrees */
    const bend = (s, d) => { const a = at(s), b = at(s + d); let t = Math.atan2(b.dx, b.dy) - Math.atan2(a.dx, a.dy); while (t > Math.PI) t -= 2 * Math.PI; while (t < -Math.PI) t += 2 * Math.PI; return t / RAD; };
    function draw() {
      dirty = false; basis(); const hz = clamp(H / 2 - F * Math.tan(cam.pitch), -H, H);
      let g = cx.createLinearGradient(0, 0, 0, Math.max(1, hz)); g.addColorStop(0, P.sky0); g.addColorStop(1, P.sky1); cx.fillStyle = g; cx.fillRect(0, 0, W, Math.max(0, hz));
      g = cx.createLinearGradient(0, Math.max(0, hz), 0, H); g.addColorStop(0, P.sky1); g.addColorStop(0.16, P.g1); g.addColorStop(1, P.g0); cx.fillStyle = g; cx.fillRect(0, Math.max(0, hz), W, H);
      const u = cam.dist / F;                               /* metres per pixel at the point looked at */
      const hwT = Math.max(5, 3.4 * u), hwM = Math.max(3.5, 1.9 * u), hwS = Math.max(2.2, 0.9 * u), hwR = Math.max(28, 4.5 * u);
      /* the part of the road worth drawing: near the car in a drive, else all of it at a coarser stride */
      let i0 = 0, i1 = road.length - 1, st = clamp(Math.round(u * 2.2 / SP), 1, 96), sNear = sim ? sim.s : null;
      if (sim) { i0 = idx(Math.max(0, sim.s - 1500)); i1 = Math.min(road.length - 1, idx(Math.min(LEN, sim.s + 9000)) + 1); st = 1; }
      river.forEach((l) => ribbon(l, hwR * 1.15, P.riverE)); river.forEach((l) => ribbon(l, hwR, P.river));
      minor.forEach((l) => ribbon(l, hwS, P.minor)); major.forEach((l) => ribbon(l, hwM, P.major));
      zones.forEach((z) => { if (z.glow) ribbon(road, hwT * 3.1, z.col + "33", z.s0, z.s1, cum, i0, i1, st); });
      zones.forEach((z) => ribbon(road, hwT * (z.glow ? 1.75 : sim ? 1.36 : 1.6), z.col, z.s0, z.s1, cum, i0, i1, st));
      ribbon(road, hwT * 1.22, P.edge, 0, 0, null, i0, i1, st); ribbon(road, hwT, P.road, 0, 0, null, i0, i1, st);
      /* centre dashes, only where they can be seen */
      const per = Math.max(22, 13 * u); let d0 = 0, d1 = LEN;
      if (sNear == null && LEN / per > 1400) { let best = 0, bd = 1e18; for (let i = 0; i < road.length; i += 4) { const d = (road[i][0] - cam.tx) ** 2 + (road[i][1] - cam.ty) ** 2; if (d < bd) { bd = d; best = i; } } sNear = cum[best]; }
      if (sNear != null) { d0 = Math.max(0, sNear - per * 500); d1 = Math.min(LEN, sNear + per * 700); if (sim) { d0 = Math.max(0, sim.s - 200); d1 = Math.min(LEN, sim.s + 2500); } }
      for (let k = Math.floor(d0 / per), s = 0; (s = k * per) < d1; k++) { const a = at(s + per * 0.25); quad([a.x, a.y], a.dx, a.dy, per * 0.22, hwT * 0.075, P.mark); }
      /* roadside posts in a drive: they are what makes speed visible */
      if (sim) { cx.strokeStyle = P.post; cx.lineWidth = 2; for (let k = Math.floor((sim.s - 40) / 40), s = 0; (s = k * 40) < sim.s + 900; k++) { if (s < 0) continue; const a = at(s); [-1, 1].forEach((sd) => { const p = [a.x - a.dy * sd * hwT * 1.5, a.y + a.dx * sd * hwT * 1.5], q0 = proj(p, 0), q1 = proj(p, 1.1); if (q0 && q1) { cx.beginPath(); cx.moveTo(q0[0], q0[1]); cx.lineTo(q1[0], q1[1]); cx.stroke(); } }); } }
      /* barriers */
      bars.forEach((b) => { if (sim && Math.abs(b.s - sim.s) > 3000) return; const a = at(b.s); for (let k = -3; k < 3; k++) quad([a.x - a.dy * (k + 0.5) * hwT * 0.4, a.y + a.dx * (k + 0.5) * hwT * 0.4], -a.dy, a.dx, hwT * 0.2, hwT * 0.16, (k + 4) % 2 ? "#fff" : b.col, 0.6); });
      cars.forEach((c) => { if (sim && (c.s < sim.s - 300 || c.s > sim.s + 2500)) return; car(at(c.s), -c.dir * hwT * 0.48, c.dir, hwT, c.c); });
      if (sim) car(at(sim.s), -hwT * 0.48, 1, hwT, "#DC143C", true);
      pls.forEach((p) => { if (sim && Math.abs(p.s - sim.s) > 6000) return; label(p.p, T(p.ne, p.en), false, true); });
      if (!sim && M.label && M.labelS != null) { const m = at(M.labelS); label([m.x, m.y], M.label, true, false, M.labelCol || "#DC143C"); }
    }
    const kmh = (v) => Math.round(v * 3.6);
    function hudDraw() {
      if (!sim) { hud.hidden = true; return; } hud.hidden = false;
      const z = zoneAt(sim.s), nx = pls.filter((p) => p.near && p.s > sim.s + 80)[0], b = Math.abs(bend(sim.s + 30, 160)), bn = b > 55 ? T("अगाडि कडा घुम्ती", "Sharp bend ahead") : b > 28 ? T("अगाडि घुम्ती", "Bend ahead") : "";
      const stat = sim.stop ? `<p class="rsstop">${E(sim.stop)}</p>` : "";
      hud.innerHTML = `<div class="rsh1"><b>${N(kmh(sim.v))}</b><small>${T("कि.मि./घण्टा", "km/h")}</small></div>
        <div class="rsh2"><p class="rsprog"><span>${N((sim.s / 1000).toFixed(1))} / ${N((LEN / 1000).toFixed(0))} ${T("कि.मि.", "km")}</span>${nx ? `<span>→ ${E(T(nx.ne, nx.en))} · ${N(((nx.s - sim.s) / 1000).toFixed(1))} ${T("कि.मि.", "km")}</span>` : ""}</p>
          <div class="rsbar"><i style="width:${(sim.s / LEN * 100).toFixed(2)}%"></i>${zones.filter((x) => x.status && x.status !== "open").map((x) => `<u style="left:${(x.s0 / LEN * 100).toFixed(2)}%;width:${Math.max(0.6, (x.s1 - x.s0) / LEN * 100).toFixed(2)}%;background:${x.col}"></u>`).join("")}</div>
          ${z ? `<p class="rszone"><i style="background:${z.col}"></i>${z.name ? E(z.name) + " · " : ""}<b>${E(z.text || T(...(STN[z.status] || STN.none)))}</b></p>` : ""}${bn ? `<p class="rsbend">⚠ ${bn}</p>` : ""}${stat}</div>
        <div class="rsh3"><button type="button" data-k="pause" aria-label="${sim.paused ? T("चलाउनुहोस्", "Resume") : T("रोक्नुहोस्", "Pause")}">${sim.paused ? "▶" : "❚❚"}</button><button type="button" data-k="slow" aria-label="${T("बिस्तारै", "Slower")}">−</button><span>${N(sim.want)}</span><button type="button" data-k="fast" aria-label="${T("छिटो", "Faster")}">+</button><button type="button" data-k="warp" aria-label="${T("समय छिटो", "Time speed")}">${N(sim.warp)}×</button></div>`;
      hud.querySelectorAll("button").forEach((b2) => (b2.onclick = () => simKey(b2.dataset.k)));
    }
    const simKey = (k) => { if (!sim) return; if (k === "pause") { sim.paused = !sim.paused; if (!sim.paused && sim.stop && !sim.hard) sim.stop = ""; } else if (k === "slow") sim.want = Math.max(10, sim.want - 10); else if (k === "fast") sim.want = Math.min(80, sim.want + 10); else if (k === "warp") sim.warp = sim.warp === 1 ? 5 : sim.warp === 5 ? 20 : 1; hudDraw(); kick(); };
    const text = () => {
      driveB.innerHTML = sim ? `■ ${T("अन्त्य", "End drive")}` : `▶ ${M.driveLabel ? T(...M.driveLabel) : T("चलाएर हेर्नुहोस्", "Drive it")}`;
      note.innerHTML = sim ? `${M.real ? T("यो वास्तविक सडक रेखाबाट बनेको अभ्यास हो, भिडियो होइन: उकालो, खाल्डा र वास्तविक सवारी देखिँदैन। गति + − ले, समय × ले।", "A simulation from the real road line, not footage: no slopes, potholes or live traffic. Speed with + −, time with ×.") : T("यो सडकको रेखाबाट बनेको अभ्यास हो, वास्तविक भिडियो होइन: उकालो, खाल्डा र वास्तविक सवारी देखिँदैन, र वास्तविक बाटोमा घुम्ती अझ धेरै हुन्छन्। गति + − ले, समय × ले।", "A simulation from the road line, not real footage: no slopes, potholes or live traffic, and the real road has more bends. Speed with + −, time with ×.")}` : (M.caption ? M.caption() : "");
      el.classList.toggle("sim", !!sim);
    };
    let hudT = 0;
    function frame(t) {
      raf = 0; const dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t;
      if (sim) {
        if (!sim.paused) {
          const z = zoneAt(sim.s + 12), b = Math.abs(bend(sim.s + 10, 120));
          let target = sim.want / 3.6; if (b > 20) target = Math.min(target, Math.max(4.2, target * (1 - (b - 20) / 90)));       /* slow for the bend */
          if (z && z.status === "oneway") target = Math.min(target, 20 / 3.6);
          if (z && z.status === "blocked" && !sim.hard) { sim.hard = true; sim.stop = T("यहाँ आधिकारिक सूचना अनुसार बन्द छ। यात्रा अघि प्रहरी (१००) मा बुझ्नुहोस्।", "Blocked here by official notice. Check with police (100) before you travel."); sim.paused = true; sim.v = 0; }
          if (M.closedNow && !sim.hard && sim.s < hs.s0 && sim.s + 25 >= hs.s0) { sim.hard = true; sim.stop = T("अहिले बन्दको समयभित्र: यहाँ सवारी रोकिन्छ।", "Inside the closure window now: vehicles are stopped here."); sim.paused = true; sim.v = 0; }
          sim.v += clamp(target - sim.v, -5.5 * dt, 2.4 * dt); sim.s += sim.v * dt * sim.warp;
          if (sim.s >= (sim.end || LEN) - 5) { sim.s = (sim.end || LEN) - 5; sim.paused = true; sim.v = 0; sim.stop = T("पुगियो।", "You have arrived."); }
        }
        const a = at(sim.s), ah = at(sim.s + 35), want = Math.atan2(ah.dx, ah.dy); let d = want - cam.yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
        const e = Math.min(1, dt * (2.6 + sim.warp * 0.4)); cam.yaw += d * e; cam.tx += (a.x + a.dx * 26 - cam.tx) * Math.min(1, dt * 6); cam.ty += (a.y + a.dy * 26 - cam.ty) * Math.min(1, dt * 6); cam.dist += (88 - cam.dist) * Math.min(1, dt * 2); cam.pitch += (17 * RAD - cam.pitch) * Math.min(1, dt * 2);
        dirty = true; if (t - hudT > 200) { hudT = t; hudDraw(); }
      }
      if (!reduce || sim) { step(dt); dirty = true; }
      if (dirty) draw();
      if (seen && (sim || !reduce)) raf = requestAnimationFrame(frame);
    }
    const kick = () => { dirty = true; if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    const endSim = () => { if (!sim) return; sim = null; cam = Object.assign({}, HOME); text(); hudDraw(); kick(); };
    const theme = () => { P = document.documentElement.dataset.theme === "dark" ? PAL.dark : PAL.light; kick(); };
    /* controls */
    el.querySelectorAll(".rsctl button").forEach((b) => (b.onclick = () => { if (sim) return endSim(); const a = b.dataset.a; if (a === "in") cam.dist = Math.max(60, cam.dist / 1.5); else if (a === "out") cam.dist = Math.min(MAXD, cam.dist * 1.5); else if (a === "rot") cam.yaw += 30 * RAD; else cam = Object.assign({}, HOME); kick(); }));
    driveB.onclick = () => { if (sim) return endSim(); const s0 = M.driveFrom != null ? M.driveFrom : 0; sim = { s: s0, v: 0, want: 40, warp: LEN - s0 > 30000 ? 5 : 1, paused: false, stop: "", hard: false, end: M.driveTo }; text(); hudDraw(); if (G.pulse && G.pulse.track) G.pulse.track("roadscene-drive"); kick(); };
    cv.tabIndex = 0;
    cv.addEventListener("keydown", (e) => { if (!sim) return; const k = { ArrowUp: "fast", ArrowDown: "slow", " ": "pause" }[e.key]; if (k) { e.preventDefault(); simKey(k); } else if (e.key === "Escape") endSim(); });
    const pts = new Map(); let pinch = 0;
    cv.addEventListener("pointerdown", (e) => { pts.set(e.pointerId, [e.clientX, e.clientY]); try { cv.setPointerCapture(e.pointerId); } catch (x) {} });
    cv.addEventListener("pointermove", (e) => {
      const p = pts.get(e.pointerId); if (!p || sim) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) cam.dist = clamp(cam.dist * pinch / d, 60, MAXD); pinch = d; }
      else if (e.pointerType === "touch" || e.shiftKey || e.buttons === 2) { cam.yaw += dx * 0.006; if (e.pointerType !== "touch") cam.pitch = clamp(cam.pitch + dy * 0.004, 12 * RAD, 80 * RAD); }
      else { const k = cam.dist / F, sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw), fy = dy / Math.max(0.35, Math.sin(cam.pitch)); cam.tx += (-dx * cy + fy * sy) * k; cam.ty += (dx * sy + fy * cy) * k; if (M.half) { cam.tx = clamp(cam.tx, M.half[0], M.half[2]); cam.ty = clamp(cam.ty, M.half[1], M.half[3]); } }
      kick();
    });
    const up = (e) => { pts.delete(e.pointerId); pinch = 0; }; cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
    cv.addEventListener("contextmenu", (e) => e.preventDefault());
    cv.addEventListener("wheel", (e) => { if (sim || (!e.ctrlKey && !e.metaKey)) return; e.preventDefault(); cam.dist = clamp(cam.dist * (e.deltaY > 0 ? 1.15 : 0.87), 60, MAXD); kick(); }, { passive: false });
    if (window.ResizeObserver) new ResizeObserver(() => { if (!el.isConnected) return; size(); kick(); }).observe(el); else addEventListener("resize", () => { size(); kick(); });
    if (window.IntersectionObserver) new IntersectionObserver((en) => { seen = en[0].isIntersecting; if (seen) kick(); }).observe(el);
    new MutationObserver(theme).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    G.onLang(() => { if (!el.isConnected) return; text(); hudDraw(); kick(); });
    size(); text(); theme();
    return { end: endSim };
  }

  /* one place on a highway, from a baked file */
  function mount(el, o) {
    return G.json("data/geo/spots/" + o.spot + ".json").then((D) => {
      const road = pairs(D.road), cum = [0]; for (let i = 1; i < road.length; i++) cum.push(cum[i - 1] + Math.hypot(road[i][0] - road[i - 1][0], road[i][1] - road[i - 1][1]));
      const sA = cum[D.stretch[0]], sB = cum[D.stretch[1]], col = o.color || "#DC143C";
      scene(el, { road, major: D.major.map(pairs), minor: D.minor.map(pairs), river: D.river.map(pairs), places: D.places, half: [-D.half[0], -D.half[1], D.half[0], D.half[1]],
        zones: [{ s0: sA, s1: sB, col, glow: true, status: "marked", name: o.label, text: o.closedNow ? T("अहिले बन्दको समय", "Closure window now") : T("सूचनाले नाम लिएको खण्ड", "The stretch the notice names") }],
        bars: [{ s: sA, col }, { s: sB, col }], home: { s0: sA - (sB - sA) * 0.1, s1: sB + (sB - sA) * 0.1 }, label: o.label, labelS: (sA + sB) / 2, labelCol: col, closedNow: o.closedNow, real: true,
        driveFrom: Math.max(0, sA - 900), driveTo: Math.min(cum[cum.length - 1], sB + 400), driveLabel: ["यो खण्ड चलाएर हेर्नुहोस्", "Drive this stretch"],
        caption: () => `<b style="color:${col}">▬</b> ${T(`सूचनाले नाम लिएको वडाभित्रको राजमार्ग, करिब ${N(D.km)} कि.मि. ठ्याक्कै बिन्दु सूचनामा छैन।`, `The highway inside the ward the notice names, about ${D.km} km. The notice gives no exact point.`)} <span>${T("गाडी सजावट मात्र हुन्।", "Vehicles are decoration.")} © OpenStreetMap</span> <a href="${G.root}map/">${T("पूरा नक्सा", "Full map")} →</a>` });
      return true;
    });
  }

  /* a highway or a checked route: legs = [{ coords:[[lon,lat]...] in travel order, status, name }], places = [{ ll:[lat,lon], ne, en }] */
  function route(el, o) {
    const all = o.legs.flatMap((l) => l.coords); if (all.length < 2) return null;
    let x0 = 999, x1 = -999, y0 = 999, y1 = -999; all.forEach((c) => { x0 = Math.min(x0, c[0]); x1 = Math.max(x1, c[0]); y0 = Math.min(y0, c[1]); y1 = Math.max(y1, c[1]); });
    const cx0 = (x0 + x1) / 2, cy0 = (y0 + y1) / 2, kx = 111320 * Math.cos(cy0 * RAD), ky = 110540, loc = (c) => [(c[0] - cx0) * kx, (c[1] - cy0) * ky];
    const road = [], zones = [], bars = []; let s = 0;
    o.legs.forEach((l) => { const p = smooth(l.coords.map(loc), 28), s0 = s; p.forEach((q, i) => { if (road.length && !i) { const a = road[road.length - 1]; if (Math.hypot(a[0] - q[0], a[1] - q[1]) < 1) return; } if (road.length) { const a = road[road.length - 1]; s += Math.hypot(a[0] - q[0], a[1] - q[1]); } road.push(q); });
      const st = STC[l.status] ? l.status : "none"; zones.push({ s0, s1: s, col: STC[st], status: st, name: l.name }); if (st === "blocked") bars.push({ s: s0 + 30, col: STC.blocked }, { s: s - 30, col: STC.blocked }); });
    const hx = (x1 - x0) / 2 * kx + 3000, hy = (y1 - y0) / 2 * ky + 3000, east = (x1 - x0) * kx >= (y1 - y0) * ky;
    return scene(el, { road, zones, bars, places: (o.places || []).map((p) => ({ p: loc([p.ll[1], p.ll[0]]), ne: p.ne, en: p.en })), half: [-hx, -hy, hx, hy], label: o.label, yaw: east ? 0 : 90 * RAD, pitch: 48,
      caption: () => `${[["open"], ["oneway"], ["blocked"], ["none"]].filter(([k]) => zones.some((z) => z.status === k)).map(([k]) => `<b style="color:${STC[k]}">▬</b> ${T(...STN[k])}`).join(" &nbsp;")} <span>${T("रेखा सरलीकृत छ; गाडी सजावट मात्र हुन्।", "The line is simplified; vehicles are decoration.")} © OpenStreetMap</span>` });
  }
  G.roadscene = { mount, route };
})();
