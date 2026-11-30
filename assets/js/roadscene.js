/* A tilted road view of one place on a highway, drawn on a canvas from a baked file of real road lines
   (data/geo/spots/<id>.json, made by scripts/bake_spot.py from OpenStreetMap). No map tiles and no outside
   request: the roads, the river and the place names all come from that one file on Gati's own site.
   The marked stretch is the part of the highway inside the ward the official notice names. Gati does not
   guess a single point inside it. The small moving vehicles are decoration, not live traffic. */
(function () {
  const G = window.Gati; if (!G) return;
  const T = (ne, en) => (G.lang === "ne" ? ne : en), N = (v) => G.num(String(v));
  const RAD = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pairs = (f) => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i], f[i + 1]]); return o; };
  const PAL = {
    light: { sky0: "#BFD9E6", sky1: "#F1E6CF", g0: "#E6D6B4", g1: "#D8C49C", road: "#4A4A52", edge: "#2F2F36", mark: "#F4F1E8", major: "#6A6A72", minor: "#B9A47E", river: "#5FB3BE", riverE: "#3F97A3", text: "#14202B", halo: "rgba(255,255,255,.85)" },
    dark: { sky0: "#0B1424", sky1: "#1C2A3A", g0: "#1E2A36", g1: "#172029", road: "#565C6B", edge: "#0C1118", mark: "#E8E6DC", major: "#465062", minor: "#33404E", river: "#1F6F79", riverE: "#17555D", text: "#EAF0F6", halo: "rgba(11,20,36,.85)" }
  };
  function mount(el, o) {
    return G.json("data/geo/spots/" + o.spot + ".json").then((D) => {
      const road = pairs(D.road), major = D.major.map(pairs), minor = D.minor.map(pairs), river = D.river.map(pairs);
      const cum = [0]; for (let i = 1; i < road.length; i++) cum.push(cum[i - 1] + Math.hypot(road[i][0] - road[i - 1][0], road[i][1] - road[i - 1][1]));
      const LEN = cum[cum.length - 1], sA = cum[D.stretch[0]], sB = cum[D.stretch[1]], col = o.color || "#DC143C";
      const at = (s) => { s = clamp(s, 0, LEN); let lo = 0, hi = cum.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= s) lo = m; else hi = m; } const a = road[lo], b = road[hi], t = (s - cum[lo]) / ((cum[hi] - cum[lo]) || 1), dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; return { x: a[0] + dx * t, y: a[1] + dy * t, dx: dx / L, dy: dy / L }; };
      const mid = at((sA + sB) / 2), reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.innerHTML = `<canvas class="rscv" role="img" aria-label="${G.esc(T(`${o.label} वरपरको सडकको दृश्य`, `Road view around ${o.label}`))}"></canvas>
        <div class="rsctl"><button type="button" data-a="in" aria-label="${T("ठूलो", "Zoom in")}">+</button><button type="button" data-a="out" aria-label="${T("सानो", "Zoom out")}">−</button><button type="button" data-a="rot" aria-label="${T("घुमाउनुहोस्", "Rotate")}">⟳</button><button type="button" data-a="home" aria-label="${T("सुरुको दृश्य", "Reset view")}">⌂</button></div>
        <button type="button" class="rsdrive"></button><p class="rsnote"></p>`;
      const cv = el.querySelector("canvas"), cx = cv.getContext("2d"), drive = el.querySelector(".rsdrive"), note = el.querySelector(".rsnote");
      const HOME = { tx: mid.x, ty: mid.y, yaw: -18 * RAD, pitch: 40 * RAD, dist: 0 };
      let W = 0, H = 0, F = 0, cam = Object.assign({}, HOME), P = PAL.light, raf = 0, last = 0, seen = true, tour = null, dirty = true;
      const fit = () => { const span = (sB - sA) * 0.62; HOME.dist = clamp(span / (W / F) * 1.25, 900, 9000); };
      const size = () => { const r = el.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = Math.max(200, r.width); H = Math.max(160, r.height); cv.width = W * d; cv.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0); F = W * 0.95; const first = !HOME.dist; fit(); if (first) cam.dist = HOME.dist; dirty = true; };
      /* camera */
      let B = null;
      const basis = () => { const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch), sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw); const f = [sy * cp, cy * cp, -sp], r = [cy, -sy, 0], u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]]; B = { f, r, u, c: [cam.tx - f[0] * cam.dist, cam.ty - f[1] * cam.dist, -f[2] * cam.dist] }; };
      const toCam = (p) => { const x = p[0] - B.c[0], y = p[1] - B.c[1], z = -B.c[2]; return [x * B.r[0] + y * B.r[1], x * B.u[0] + y * B.u[1] + z * B.u[2], x * B.f[0] + y * B.f[1] + z * B.f[2]]; };
      const NEAR = 8, scr = (c) => [W / 2 + F * c[0] / c[2], H / 2 - F * c[1] / c[2]];
      const proj = (p) => { const c = toCam(p); return c[2] < NEAR ? null : scr(c); };
      const FAR = () => cam.dist * 9 + 4000;
      /* a ribbon of the given half width along a line, as one path of quads */
      function ribbon(line, hw, fill, s0, s1, base) {
        cx.beginPath(); let any = false; const far = FAR();
        for (let i = 1; i < line.length; i++) {
          if (base && (base[i] < s0 || base[i - 1] > s1)) continue;
          const a = line[i - 1], b = line[i], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); if (!L) continue;
          const nx = -dy / L * hw, ny = dx / L * hw, ex = dx / L * hw * 0.35, ey = dy / L * hw * 0.35;
          const q = [[a[0] - ex + nx, a[1] - ey + ny], [b[0] + ex + nx, b[1] + ey + ny], [b[0] + ex - nx, b[1] + ey - ny], [a[0] - ex - nx, a[1] - ey - ny]].map(toCam);
          if (q.some((c) => c[2] < NEAR) || q[0][2] > far) continue;
          const s = q.map(scr); if (Math.max(s[0][0], s[1][0], s[2][0], s[3][0]) < -40 || Math.min(s[0][0], s[1][0], s[2][0], s[3][0]) > W + 40) continue;
          cx.moveTo(s[0][0], s[0][1]); cx.lineTo(s[1][0], s[1][1]); cx.lineTo(s[2][0], s[2][1]); cx.lineTo(s[3][0], s[3][1]); cx.closePath(); any = true;
        }
        if (any) { cx.fillStyle = fill; cx.fill(); }
      }
      const quad = (c, ax, ay, hl, hw, fill) => { const nx = -ay, ny = ax, q = [[c[0] - ax * hl + nx * hw, c[1] - ay * hl + ny * hw], [c[0] + ax * hl + nx * hw, c[1] + ay * hl + ny * hw], [c[0] + ax * hl - nx * hw, c[1] + ay * hl - ny * hw], [c[0] - ax * hl - nx * hw, c[1] - ay * hl - ny * hw]].map(proj); if (q.some((p) => !p)) return; cx.beginPath(); cx.moveTo(q[0][0], q[0][1]); for (let i = 1; i < 4; i++) cx.lineTo(q[i][0], q[i][1]); cx.closePath(); cx.fillStyle = fill; cx.fill(); };
      /* vehicles: decoration only */
      const CARCOL = ["#F28C1E", "#0F7C86", "#F4F1E8", "#2B5C9E", "#C7CED6", "#E0B34A"];
      const cars = []; for (let i = 0; i < 16; i++) { const dir = i % 2 ? 1 : -1; let s = (i + 0.5) / 16 * LEN; if (o.closedNow && s > sA - 60 && s < sB + 60) s = dir > 0 ? sA * (i / 16) : sB + (LEN - sB) * (i / 16); cars.push({ s, dir, c: CARCOL[i % CARCOL.length], k: 0.8 + (i * 37 % 10) / 25 }); }
      function step(dt) {
        const v = 15 + cam.dist * 0.035, gap = 26 + cam.dist * 0.05;
        cars.forEach((c) => { c.s += c.dir * v * c.k * dt; if (c.s > LEN) c.s -= LEN; if (c.s < 0) c.s += LEN; });
        if (o.closedNow) {
          const w = cars.filter((c) => c.dir > 0 && c.s <= sB).sort((a, b) => b.s - a.s); w.forEach((c, i) => { c.s = Math.min(c.s, sA - gap * (i + 1)); if (c.s < 0) c.s = 0; });
          const e = cars.filter((c) => c.dir < 0 && c.s >= sA).sort((a, b) => a.s - b.s); e.forEach((c, i) => { c.s = Math.max(c.s, sB + gap * (i + 1)); if (c.s > LEN) c.s = LEN; });
        }
      }
      function label(p, txt, big, dot) {
        const s = proj(p); if (!s || s[0] < 30 || s[0] > W - 30 || s[1] < 22 || s[1] > H - 8) return;
        cx.font = `${big ? 700 : 600} ${big ? 13 : 11.5}px Inter, Mukta, sans-serif`; cx.textAlign = "center"; cx.textBaseline = "bottom";
        const w = cx.measureText(txt).width + (big ? 18 : 10), h = big ? 22 : 17, y = s[1] - (big ? 16 : 8);
        if (big) { cx.strokeStyle = col; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(s[0], s[1]); cx.lineTo(s[0], y); cx.stroke(); }
        cx.fillStyle = big ? col : P.halo; cx.beginPath(); cx.roundRect(s[0] - w / 2, y - h, w, h, h / 2); cx.fill();
        cx.fillStyle = big ? "#fff" : P.text; cx.fillText(txt, s[0], y - (big ? 5 : 3));
        if (dot) { cx.fillStyle = P.text; cx.beginPath(); cx.arc(s[0], s[1], 2.5, 0, 7); cx.fill(); }
      }
      function draw() {
        dirty = false; basis(); const hz = clamp(H / 2 - F * Math.tan(cam.pitch), -H, H);
        let g = cx.createLinearGradient(0, 0, 0, Math.max(1, hz)); g.addColorStop(0, P.sky0); g.addColorStop(1, P.sky1); cx.fillStyle = g; cx.fillRect(0, 0, W, Math.max(0, hz));
        g = cx.createLinearGradient(0, Math.max(0, hz), 0, H); g.addColorStop(0, P.sky1); g.addColorStop(0.16, P.g1); g.addColorStop(1, P.g0); cx.fillStyle = g; cx.fillRect(0, Math.max(0, hz), W, H);
        const u = cam.dist / F;                               /* metres per pixel at the point looked at */
        const hwT = Math.max(5, 3.4 * u), hwM = Math.max(3.5, 1.9 * u), hwS = Math.max(2.2, 0.9 * u), hwR = Math.max(28, 4.5 * u);
        river.forEach((l) => ribbon(l, hwR * 1.15, P.riverE)); river.forEach((l) => ribbon(l, hwR, P.river));
        minor.forEach((l) => ribbon(l, hwS, P.minor)); major.forEach((l) => ribbon(l, hwM, P.major));
        ribbon(road, hwT * 3.1, col + "33", sA, sB, cum); ribbon(road, hwT * 1.75, col, sA, sB, cum);
        ribbon(road, hwT * 1.22, P.edge); ribbon(road, hwT, P.road);
        /* centre dashes */
        const per = Math.max(22, 13 * u), from = Math.floor(0 / per);
        for (let k = from, s = 0; (s = k * per) < LEN; k++) { const a = at(s + per * 0.25); quad([a.x, a.y], a.dx, a.dy, per * 0.22, hwT * 0.075, P.mark); }
        /* barriers at both ends of the stretch */
        [sA, sB].forEach((s) => { const a = at(s); for (let k = -3; k < 3; k++) quad([a.x - a.dy * (k + 0.5) * hwT * 0.4, a.y + a.dx * (k + 0.5) * hwT * 0.4], -a.dy, a.dx, hwT * 0.2, hwT * 0.16, (k + 4) % 2 ? "#fff" : col); });
        cars.forEach((c) => { const a = at(c.s), off = -c.dir * hwT * 0.48; quad([a.x - a.dy * off, a.y + a.dx * off], a.dx, a.dy, hwT * 0.62, hwT * 0.3, "rgba(0,0,0,.28)"); quad([a.x - a.dy * off, a.y + a.dx * off], a.dx, a.dy, hwT * 0.56, hwT * 0.26, c.c); quad([a.x - a.dy * off - a.dx * c.dir * hwT * 0.08, a.y + a.dx * off - a.dy * c.dir * hwT * 0.08], a.dx, a.dy, hwT * 0.26, hwT * 0.2, "rgba(20,32,43,.55)"); });
        D.places.forEach((p) => label(p.p, T(p.ne, p.en), false, true));
        label([mid.x, mid.y], o.label, true);
      }
      const text = () => {
        drive.innerHTML = tour ? `■ ${T("रोक्नुहोस्", "Stop")}` : `▶ ${T("यो खण्ड हेर्नुहोस्", "Drive this stretch")}`;
        note.innerHTML = `<b style="color:${col}">▬</b> ${T(`सूचनाले नाम लिएको वडाभित्रको राजमार्ग, करिब ${N(D.km)} कि.मि. ठ्याक्कै बिन्दु सूचनामा छैन।`, `The highway inside the ward the notice names, about ${D.km} km. The notice gives no exact point.`)} <span>${T("गाडी सजावट मात्र हुन्।", "Vehicles are decoration.")} © OpenStreetMap</span> <a href="${G.root}map/">${T("पूरा नक्सा", "Full map")} →</a>`;
      };
      function frame(t) {
        raf = 0; const dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t;
        if (tour) {
          tour.s += tour.v * dt; const a = at(tour.s), want = Math.atan2(a.dx, a.dy); let d = want - cam.yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
          const e = Math.min(1, dt * 2.2); cam.yaw += d * e; cam.tx += (a.x - cam.tx) * Math.min(1, dt * 4); cam.ty += (a.y - cam.ty) * Math.min(1, dt * 4); cam.dist += (420 - cam.dist) * e; cam.pitch += (24 * RAD - cam.pitch) * e;
          if (tour.s >= sB + 250) { tour = null; text(); }
          dirty = true;
        }
        if (!reduce) { step(dt); dirty = true; }
        if (dirty) draw();
        if (seen && (tour || !reduce)) raf = requestAnimationFrame(frame);
      }
      const kick = () => { dirty = true; if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
      const stop = () => { if (tour) { tour = null; text(); } };
      const theme = () => { P = document.documentElement.dataset.theme === "dark" ? PAL.dark : PAL.light; kick(); };
      /* controls */
      el.querySelectorAll(".rsctl button").forEach((b) => (b.onclick = () => { stop(); const a = b.dataset.a; if (a === "in") cam.dist = Math.max(140, cam.dist / 1.5); else if (a === "out") cam.dist = Math.min(14000, cam.dist * 1.5); else if (a === "rot") cam.yaw += 30 * RAD; else cam = Object.assign({}, HOME); kick(); }));
      drive.onclick = () => { if (tour) stop(); else { tour = { s: Math.max(0, sA - 350), v: (sB - sA + 600) / 22 }; text(); if (G.pulse && G.pulse.track) G.pulse.track("roadscene-drive"); } kick(); };
      const pts = new Map(); let pinch = 0;
      cv.addEventListener("pointerdown", (e) => { pts.set(e.pointerId, [e.clientX, e.clientY]); try { cv.setPointerCapture(e.pointerId); } catch (x) {} stop(); });
      cv.addEventListener("pointermove", (e) => {
        const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]);
        if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) cam.dist = clamp(cam.dist * pinch / d, 140, 14000); pinch = d; }
        else if (e.pointerType === "touch" || e.shiftKey || e.buttons === 2) { cam.yaw += dx * 0.006; if (e.pointerType !== "touch") cam.pitch = clamp(cam.pitch + dy * 0.004, 16 * RAD, 80 * RAD); }
        else { const k = cam.dist / F, sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw), fy = dy / Math.max(0.35, Math.sin(cam.pitch)); cam.tx += (-dx * cy + fy * sy) * k; cam.ty += (dx * sy + fy * cy) * k; cam.tx = clamp(cam.tx, -D.half[0], D.half[0]); cam.ty = clamp(cam.ty, -D.half[1], D.half[1]); }
        kick();
      });
      const up = (e) => { pts.delete(e.pointerId); pinch = 0; }; cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
      cv.addEventListener("contextmenu", (e) => e.preventDefault());
      cv.addEventListener("wheel", (e) => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); stop(); cam.dist = clamp(cam.dist * (e.deltaY > 0 ? 1.15 : 0.87), 140, 14000); kick(); }, { passive: false });
      if (window.ResizeObserver) new ResizeObserver(() => { size(); kick(); }).observe(el); else addEventListener("resize", () => { size(); kick(); });
      if (window.IntersectionObserver) new IntersectionObserver((en) => { seen = en[0].isIntersecting; if (seen) kick(); }).observe(el);
      new MutationObserver(theme).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
      G.onLang(() => { text(); kick(); });
      size(); text(); theme();
      return true;
    });
  }
  G.roadscene = { mount };
})();
