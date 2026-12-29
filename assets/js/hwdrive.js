/* Roads and Route check: the road as it lies on the ground.
   Two parts, both from the same baked packs (data/geo/drive, see assets/js/drive3d.js):
   - the short route view: distance, heights, climbs, bridges and tunnels, and the official status of each section,
     on one elevation profile;
   - the real view: the road on its hills in 3D. Watching it and the test drive are optional.
   Roads page: any highway in Gati's road data. Route check: the route just checked.
   Status is the official status the page already lists (data/roads.json). A road with no pack, or a browser
   without WebGL, gets the flat road view (assets/js/roadscene.js) from Gati's simplified lines instead. */
(function () {
  const G = window.Gati; if (!G) return;
  const T = (ne, en) => (G.lang === "ne" ? ne : en), E = G.esc, N = (v) => G.num(String(v));
  let RD = null, RG = null, IX = null, ready = null;
  const load = () => ready || (ready = Promise.all([G.json("data/roads.json"), G.json("data/geo/roads.geojson"), G.json("data/geo/drive/index.json").catch(() => ({}))]).then(([a, b, c]) => { RD = a; RG = b; IX = c; }));
  const js = (f, k) => (G[k] ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement("script"); s.src = G.root + "assets/js/" + f; s.onload = ok; s.onerror = no; document.body.appendChild(s); }));
  const line = (id) => { const f = RG.features.find((x) => x.properties.id === id); return f ? (f.geometry.type === "LineString" ? f.geometry.coordinates : f.geometry.coordinates.flat()) : null; };
  const d2 = (c, ll) => (c[0] - ll[1]) ** 2 + (c[1] - ll[0]) ** 2;
  const nearest = (c, ll) => { let b = 0, bd = 1e9; c.forEach((q, i) => { const d = d2(q, ll); if (d < bd) { bd = d; b = i; } }); return b; };
  const between = (id, from, to) => { const c = line(id), A = RD.nodes[from], B = RD.nodes[to]; if (!c || !A || !B) return c; const i = nearest(c, A.ll), j = nearest(c, B.ll); if (i === j) return c; return i < j ? c.slice(i, j + 1) : c.slice(j, i + 1).reverse(); };
  const ST = { open: ["खुला", "Open"], oneway: ["एकतर्फी / आंशिक", "Partly open"], blocked: ["बन्द", "Closed"], none: ["पुष्टि छैन", "Not confirmed"], trail: ["पदमार्ग", "Trail"] };
  const ORD = { blocked: 0, oneway: 1, open: 2, none: 3 }, HEX = { open: "#16a34a", oneway: "#f59e0b", blocked: "#dc2626", none: "#86D8A0", trail: "#F28C1E" };
  const km = (m) => N((m / 1000).toFixed(m < 20000 ? 1 : 0)), mt = (v) => N(Math.round(v).toLocaleString("en-US"));

  /* ---- the short route view ---- */
  function shortView(box, C) {
    const W = (box.clientWidth || 720) < 520 ? 400 : 720, H = 190, L = 44, Rr = 10, Tp = 16, B = 34, zs = C.pts.map((p) => p[1]), z0 = Math.floor((Math.min(...zs) - 40) / 100) * 100, z1 = Math.ceil((Math.max(...zs) + 60) / 100) * 100;
    const X = (s) => L + (s / C.len) * (W - L - Rr), Y = (z) => Tp + (1 - (z - z0) / (z1 - z0)) * (H - Tp - B);
    const stepN = Math.max(1, Math.floor(C.pts.length / 700)), P = C.pts.filter((_, i) => i % stepN === 0 || i === C.pts.length - 1);
    const path = P.map((p, i) => (i ? "L" : "M") + X(p[0]).toFixed(1) + " " + Y(p[1]).toFixed(1)).join("");
    const ticks = []; const dz = (z1 - z0) / 3; for (let i = 0; i <= 3; i++) ticks.push(z0 + dz * i);
    const real = !C.approx, br = C.runs.filter((r) => r.kind === "b"), tn = C.runs.filter((r) => r.kind === "t"), hiPl = C.places.slice().sort((a, b) => Math.abs(a.s - C.hi[0]) - Math.abs(b.s - C.hi[0]))[0];
    const cnt = (k) => C.feats.filter((f) => f.k === k).length;
    const tile = (v, l, s) => `<div class="hwt"><b>${v}</b><span>${l}</span>${s ? `<small>${s}</small>` : ""}</div>`;
    const steps = C.zones.map((z) => `<li><i style="background:${HEX[z.status]}"></i><span>${E(z.name || "")}</span><b>${T(...ST[z.status])}</b><em>${km(z.s1 - z.s0)} ${T("कि.मि.", "km")}</em></li>`).join("");
    box.innerHTML = `<div class="hwtiles">${tile(km(C.len) + " " + T("कि.मि.", "km"), T("दूरी", "Distance"))}
      ${tile(mt(C.hi[1]) + " " + T("मि.", "m"), T("सबैभन्दा अग्लो ठाउँ", "Highest point"), `${T("कि.मि.", "km")} ${km(C.hi[0])}${hiPl && Math.abs(hiPl.s - C.hi[0]) < 4000 ? " · " + E(T(hiPl.ne, hiPl.en)) : ""}`)}
      ${C.zones[0] && C.zones[0].status === "trail" ? tile(mt(C.lo[1]) + " " + T("मि.", "m"), T("सबैभन्दा होचो ठाउँ", "Lowest point"), `${T("कि.मि.", "km")} ${km(C.lo[0])}`) + tile("↕ " + mt(C.hi[1] - C.lo[1]) + " " + T("मि.", "m"), T("उचाइको फरक", "Height difference"), T("होचोदेखि अग्लोसम्म", "lowest to highest")) : ""}
      ${real ? tile("↗ " + mt(C.climb) + " " + T("मि.", "m"), T("जम्मा उकालो", "Total climb"), "↘ " + mt(C.drop) + " " + T("मि.", "m") + " " + T("ओरालो", "descent")) : ""}
      ${real ? tile(N(br.length) + (tn.length ? " + " + N(tn.length) : ""), tn.length ? T("पुल + सुरुङ", "Bridges + tunnels") : T("पुल", "Bridges"), br.length ? T("सबैभन्दा लामो ", "longest ") + mt(Math.max(...br.map((r) => r.s1 - r.s0))) + " " + T("मि.", "m") : "") : ""}
      ${real && (cnt("x") + cnt("s") + cnt("b")) ? tile(N(cnt("x") + cnt("s")) + " · " + N(cnt("s")), T("क्रसिङ · ट्राफिक बत्ती", "Crossings · traffic lights"), cnt("b") ? N(cnt("b")) + " " + T("गति अवरोधक", "speed breakers") : "") : ""}
      ${real && C.unpaved > 500 ? tile(km(C.unpaved) + " " + T("कि.मि.", "km"), T("कच्ची सतह", "Unpaved"), T("OpenStreetMap अनुसार", "per OpenStreetMap")) : ""}</div>
      <figure class="hwprof"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${T("बाटोको उचाइ", "Height along the road")}">
        ${ticks.map((z) => `<line x1="${L}" x2="${W - Rr}" y1="${Y(z).toFixed(1)}" y2="${Y(z).toFixed(1)}" class="hwg"/><text x="${L - 6}" y="${(Y(z) + 4).toFixed(1)}" text-anchor="end" class="hwax">${mt(z)}</text>`).join("")}
        <path d="${path}L${X(C.len).toFixed(1)} ${H - B}L${L} ${H - B}Z" class="hwarea"/><path d="${path}" class="hwline"/>
        ${C.zones.map((z) => `<rect x="${X(z.s0).toFixed(1)}" y="${H - B + 3}" width="${Math.max(1.5, X(z.s1) - X(z.s0) - 1).toFixed(1)}" height="6" rx="3" fill="${HEX[z.status]}"><title>${E((z.name || "") + ": " + T(...ST[z.status]))}</title></rect>`).join("")}
        ${C.runs.filter((r) => r.kind === "t" && r.s1 - r.s0 >= 150).map((r) => `<rect x="${X(r.s0).toFixed(1)}" y="${Tp}" width="${Math.max(2, X(r.s1) - X(r.s0)).toFixed(1)}" height="${H - Tp - B}" class="hwtunband"><title>${E(T("सुरुङ", "Tunnel") + (r.name ? ": " + r.name.split("|")[G.lang === "ne" ? 1 : 0] : ""))}</title></rect><text x="${X((r.s0 + r.s1) / 2).toFixed(1)}" y="${Tp + 12}" text-anchor="middle" class="hwax">${T("सुरुङ", "Tunnel")}</text>`).join("")}${C.runs.map((r) => `<line x1="${X((r.s0 + r.s1) / 2).toFixed(1)}" x2="${X((r.s0 + r.s1) / 2).toFixed(1)}" y1="${H - B - 7}" y2="${H - B}" class="${r.kind === "t" ? "hwtun" : "hwbr"}"><title>${E((r.kind === "t" ? T("सुरुङ", "Tunnel") : T("पुल", "Bridge")) + (r.name ? ": " + r.name : ""))}</title></line>`).join("")}
        ${C.places.map((p, i) => { const x = X(p.s), an = x < L + 40 ? "start" : x > W - 60 ? "end" : "middle"; return `<line x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${Y(p.z).toFixed(1)}" y2="${H - B}" class="hwpl"/><circle cx="${x.toFixed(1)}" cy="${Y(p.z).toFixed(1)}" r="3.2" class="hwdot"/><text x="${x.toFixed(1)}" y="${H - (i % 2 ? 4 : 15)}" text-anchor="${an}" class="hwpn">${E(T(p.ne, p.en))}</text>`; }).join("")}
        <g class="hwcur" hidden><line y1="${Tp}" y2="${H - B}"/><circle r="4"/></g></svg>
        <figcaption><span class="hwread">${(C.zones[0] && C.zones[0].status === "trail" ? T("उचाइ मिटरमा, होचो छेउबाट अग्लोतिर।", "Heights in metres, from the low end up.") : T("उचाइ मिटरमा; तलको पट्टी हरेक खण्डको आधिकारिक अवस्था हो।", "Heights in metres; the strip below is each section's official status."))}</span>${real ? "" : ` <span>${(C.zones[0] && C.zones[0].status === "trail" ? T("पदमार्गको रेखा सरलीकृत छ, त्यसैले जम्मा उकालो देखाइएको छैन। बाटो पत्ता लगाउन प्रयोग नगर्नुहोस्।", "The trail line is simplified, so total climb is not shown. Do not use it for navigation.") : T("केही खण्डको रेखा सरलीकृत छ, त्यसैले उकालो-ओरालोको जोड देखाइएको छैन।", "Some sections use a simplified line, so climb totals are not shown."))}</span>`}</figcaption></figure>
      ${C.zones.length > 1 ? `<ol class="hwsecs">${steps}</ol>` : ""}`;
    const svg = box.querySelector("svg"), cur = box.querySelector(".hwcur"), rd = box.querySelector(".hwread"), base = rd.textContent;
    const move = (e) => { const r = svg.getBoundingClientRect(), s = Math.max(0, Math.min(C.len, ((e.clientX - r.left) / r.width * W - L) / (W - L - Rr) * C.len)); let lo = 0, hi = C.pts.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (C.pts[m][0] <= s) lo = m; else hi = m; }
      const p = C.pts[lo], z = C.zones.find((q) => s >= q.s0 && s <= q.s1); cur.hidden = false; cur.querySelector("line").setAttribute("x1", X(s)); cur.querySelector("line").setAttribute("x2", X(s)); cur.querySelector("circle").setAttribute("cx", X(s)); cur.querySelector("circle").setAttribute("cy", Y(p[1]));
      rd.textContent = `${T("कि.मि.", "km")} ${km(s)} · ${mt(p[1])} ${T("मि.", "m")}${z ? " · " + (z.name || "") + ": " + T(...ST[z.status]) : ""}`; };
    svg.addEventListener("pointermove", move); svg.addEventListener("pointerdown", move); svg.addEventListener("pointerleave", () => { cur.hidden = true; rd.textContent = base; });
  }

  /* ---- one road or route: short view, then the real view ---- */
  function view(host, legs, places, label, zoom) {
    const packed = legs.every((l) => IX[l.id]), o = { trail: legs.some((l) => l.trail), legs: legs.map((l) => ({ id: l.id, up: l.up, from: (RD.nodes[l.a] || {}).ll, to: (RD.nodes[l.b] || {}).ll, status: l.status, name: l.name, slide: /landslide|पहिरो/i.test(((RD.routes.find((r) => r.id === l.id) || {}).note_en || "")) })), places, label, zoom: !!zoom };
    host.innerHTML = `<div class="hwshort"></div><h3 class="hwh">${T("वास्तविक दृश्य", "Real view")}</h3><p class="meta hwsub">${(o.trail ? T("पदमार्ग आफ्नै हिमाल र पहाडमा: तान्नुहोस्, घुमाउनुहोस्, ठूलो पार्नुहोस्।", "The trail on its own mountains: drag, turn, zoom.") : T("बाटो आफ्नै पहाडमा: तान्नुहोस्, घुमाउनुहोस्, ठूलो पार्नुहोस्। बाटो हेर्ने र चलाएर हेर्ने दुवै ऐच्छिक हुन्।", "The road on its own hills: drag, turn, zoom. Watching the road and the test drive are both optional."))}</p><div class="hwscene"><p class="hwwait">${T("दृश्य तयार हुँदै…", "Preparing the view…")}</p></div>`;
    const sc = host.querySelector(".hwscene"), sh = host.querySelector(".hwshort");
    const flat = () => js("roadscene.js", "roadscene").then(() => { host.querySelector(".hwsub").textContent = T("सरलीकृत रेखाबाट बनेको सडक दृश्य।", "A road view from the simplified line."); G.roadscene.route(sc, { legs: legs.map((l) => ({ coords: between(l.id, l.a, l.b), status: l.status, name: l.name })).filter((l) => l.coords && l.coords.length > 1), places, label }); });
    if (!packed) { sh.remove(); return flat().catch(() => { sc.innerHTML = ""; }); }
    js("drive3d.js", "drive3d").then(() => {
      G.drive3d.course(o).then((C) => shortView(sh, C)).catch(() => sh.remove());
      let done = false; const go = () => { if (done) return; done = true; (G.brkMarks ? G.brkMarks() : Promise.resolve([])).then((M) => { o.marks = M.map((m) => ({ a: m.a, b: m.b, stop: m.inside, win: !!m.win, slide: m.slide, text: () => { const i = m.alert.info[G.lang] || m.alert.info.ne, hd = String(i.headline || ""), k = hd.indexOf(":"); return (k > 0 ? hd.slice(0, k) : hd) + ": " + (m.win ? T(`दैनिक ${m.from}–${m.to} बन्द (प्रहरी)`, `closed daily ${m.from}–${m.to} (police)`) : T("प्रहरीको सूचना", "police notice")); } })); }).catch(() => {}).then(() => G.drive3d.open(sc, o)).catch(() => flat()).catch(() => { sc.innerHTML = ""; }); };
      if (window.IntersectionObserver) { const io = new IntersectionObserver((en) => { if (en[0].isIntersecting) { io.disconnect(); go(); } }, { rootMargin: "300px" }); io.observe(sc); } else go();
    }).catch(() => flat());
  }

  /* ---- Roads page: pick a highway ---- */
  function picker(host) {
    host._on = 1;
    load().then(() => {
      const rs = RD.routes.filter((r) => line(r.id)).sort((a, b) => (/^hq-/.test(a.id) - /^hq-/.test(b.id)) || (ORD[a.status] ?? 3) - (ORD[b.status] ?? 3));
      let cur = (rs.find((r) => r.id === (location.hash.match(/drive=([\w-]+)/) || [])[1]) || rs.find((r) => r.id === "prithvi") || rs[0]).id;
      const draw = () => {
        const r = rs.find((x) => x.id === cur), note = T(r.note_ne, r.note_en) || "";
        host.innerHTML = `<label class="hwpick"><span>${T("राजमार्ग छान्नुहोस्", "Choose a highway")}</span><select aria-label="${T("राजमार्ग", "Highway")}">${rs.map((x) => `<option value="${x.id}"${x.id === cur ? " selected" : ""}>${E(T(x.name_ne, x.name_en))} · ${G.roadIsPart && G.roadIsPart(x) ? G.roadWord(x) : T(...(ST[x.status] || ST.none))}</option>`).join("")}</select></label>
          <p class="hwstat"><i style="background:${HEX[r.status] || HEX.none}"></i><b>${G.roadIsPart && G.roadIsPart(r) ? G.roadWord(r) : T(...(ST[r.status] || ST.none))}</b> ${E(note.slice(0, 200))}${note.length > 200 ? "…" : ""}</p><div class="hwview"></div>`;
        host.querySelector("select").onchange = (e) => { cur = e.target.value; draw(); };
        const names = []; r.segs.forEach((s) => s.forEach((k) => { if (!names.includes(k)) names.push(k); }));
        view(host.querySelector(".hwview"), [{ id: r.id, a: r.segs[0][0], b: r.segs[r.segs.length - 1][1], status: r.status, name: T(r.name_ne, r.name_en) }], names.map((k) => RD.nodes[k]).filter(Boolean), T(r.name_ne, r.name_en));
      };
      draw(); G.onLang(() => { if (host.isConnected) draw(); });
    }).catch(() => { host.innerHTML = ""; });
  }
  const scan = () => document.querySelectorAll("[data-hwdrive]").forEach((h) => { if (!h._on) picker(h); });
  scan(); new MutationObserver(scan).observe(document.body, { childList: true, subtree: true });

  /* ---- Trekking: pick a route; the trail on its mountains, walked from the low end ---- */
  function trekPicker(host) {
    host._on = 1;
    Promise.all([load(), G.json("data/geo/treks.geojson")]).then(([, TG]) => {
      const ts = TG.features.map((f) => f.properties).filter((p) => IX["trek-" + p.slug]); if (!ts.length) { host.innerHTML = ""; return; }
      let cur = (ts.find((t) => t.slug === (location.hash.match(/trail=([\w-]+)/) || [])[1]) || ts[0]).slug;
      const draw = () => { const t = ts.find((x) => x.slug === cur);
        host.innerHTML = `<label class="hwpick"><span>${T("पदमार्ग छान्नुहोस्", "Choose a trek")}</span><select aria-label="${T("पदमार्ग", "Trek")}">${ts.map((x) => `<option value="${x.slug}"${x.slug === cur ? " selected" : ""}>${E(T(x.ne, x.en))} · ${N(IX["trek-" + x.slug].km)} ${T("कि.मि.", "km")}</option>`).join("")}</select></label><div class="hwview"></div>`;
        host.querySelector("select").onchange = (e) => { cur = e.target.value; draw(); };
        view(host.querySelector(".hwview"), [{ id: "trek-" + t.slug, status: "trail", name: T(t.ne, t.en), trail: true, up: true }], [], T(t.ne, t.en)); };
      draw(); G.onLang(() => { if (host.isConnected) draw(); });
    }).catch(() => { host.innerHTML = ""; });
  }
  const scanT = () => document.querySelectorAll("[data-trekdrive]").forEach((h) => { if (!h._on) trekPicker(h); });
  scanT(); new MutationObserver(scanT).observe(document.body, { childList: true, subtree: true });

  /* ---- Flights: pick an airport; its real runway on its terrain, and a look along a straight line in ---- */
  function airPicker(host) {
    host._on = 1;
    Promise.all([load(), G.json("data/airports.json")]).then(([, AJ]) => {
      const as = (AJ.airports || []).filter((x) => IX["air-" + x.icao]); if (!as.length) { host.innerHTML = ""; return; }
      let cur = (as.find((x) => x.icao === (location.hash.match(/airport=(\w+)/) || [])[1]) || as[0]).icao;
      const draw = () => { const x = as.find((q) => q.icao === cur);
        host.innerHTML = `<label class="hwpick"><span>${T("विमानस्थल छान्नुहोस्", "Choose an airport")}</span><select aria-label="${T("विमानस्थल", "Airport")}">${as.map((q) => `<option value="${q.icao}"${q.icao === cur ? " selected" : ""}>${E(T(q.ne, q.en))} · ${q.icao}</option>`).join("")}</select></label><div class="hwtiles" id="airtiles"></div><div class="hwscene"><p class="hwwait">${T("दृश्य तयार हुँदै…", "Preparing the view…")}</p></div>`;
        host.querySelector("select").onchange = (e) => { cur = e.target.value; draw(); };
        const sc = host.querySelector(".hwscene"), o = { legs: [{ id: "air-" + x.icao, status: "none", name: T(x.ne, x.en) }], places: [], label: T(x.ne, x.en) };
        js("drive3d.js", "drive3d").then(() => G.json("data/geo/drive/air-" + x.icao + ".json")).then((J) => { const a = J.air, tile = (v, l, s2) => `<div class="hwt"><b>${v}</b><span>${l}</span>${s2 ? `<small>${s2}</small>` : ""}</div>`;
          host.querySelector("#airtiles").innerHTML = tile(mt(a.length) + " " + T("मि.", "m"), T("धावनमार्गको लम्बाइ", "Runway length"), a.ref ? T("धावनमार्ग ", "Runway ") + E(a.ref) : "") + tile(mt(x.elev_m) + " " + T("मि.", "m"), T("उचाइ", "Elevation")) + tile(N(a.width) + " " + T("मि.", "m"), T("चौडाइ", "Width"), a.surface ? E(a.surface) : "") + tile(N(a.heading) + "°", T("देखाइएको दिशा", "Direction shown"), T("OpenStreetMap को धावनमार्ग रेखाबाट", "from the OpenStreetMap runway line"));
          return G.drive3d.open(sc, o); }).catch(() => { sc.innerHTML = `<p class="hwwait">${T("यो उपकरणमा ३D दृश्य देखाउन सकिएन।", "The 3D view could not be drawn on this device.")}</p>`; });
      };
      draw(); G.onLang(() => { if (host.isConnected) draw(); });
    }).catch(() => { host.innerHTML = ""; });
  }
  const scanA = () => document.querySelectorAll("[data-airdrive]").forEach((h) => { if (!h._on) airPicker(h); });
  scanA(); new MutationObserver(scanA).observe(document.body, { childList: true, subtree: true });

  /* ---- Route check: the route just checked ---- */
  let lastP = null;
  function drawRoute() {
    const box = document.getElementById("rdrive"); if (!box || !lastP) return;
    load().then(() => {
      const runs = []; lastP.forEach(([a, b, r]) => { const k = runs[runs.length - 1]; if (k && k.id === r.id) k.b = b; else runs.push({ id: r.id, a, b, status: r.status, name: T(r.name_ne, r.name_en) }); });   /* one leg per road, however many sections of it are used */
      const keys = []; lastP.forEach(([a, b]) => { if (!keys.includes(a)) keys.push(a); if (!keys.includes(b)) keys.push(b); });
      const A = RD.nodes[lastP[0][0]], B = RD.nodes[lastP[lastP.length - 1][1]], nm = `${T(A.ne, A.en)} → ${T(B.ne, B.en)}`;
      box.hidden = false; box.innerHTML = `<h2>${T("बाटो कस्तो छ", "The road ahead")}</h2><p class="meta">${E(nm)}: ${T("पहिलो पटक जाँदै हुनुहुन्छ भने बाटो कति उकालो चढ्छ, कुन ठाउँ कहिले आउँछ र कुन खण्डको आधिकारिक अवस्था के छ, पहिल्यै हेर्नुहोस्।", "if it is your first time on this road, see beforehand how high it climbs, which place comes when, and the official status of each section.")}</p><div class="hwview"></div>`;
      view(box.querySelector(".hwview"), runs, keys.map((k) => RD.nodes[k]).filter(Boolean), nm, true);
    }).catch(() => { box.hidden = true; });
  }
  addEventListener("gati:route", (e) => { lastP = e.detail; drawRoute(); });
  G.onLang(() => setTimeout(drawRoute, 0));
})();
