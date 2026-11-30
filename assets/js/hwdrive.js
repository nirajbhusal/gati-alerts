/* Roads and Route check: the highway shown as a road you can look along and drive (assets/js/roadscene.js).
   Roads page: pick any highway in Gati's road data. Route check: the route just checked, section by section.
   Status colours are the same official status the page lists (data/roads.json); lines are data/geo/roads.geojson. */
(function () {
  const G = window.Gati; if (!G) return;
  const T = (ne, en) => (G.lang === "ne" ? ne : en), E = G.esc;
  let RD = null, RG = null, ready = null;
  const load = () => ready || (ready = Promise.all([G.json("data/roads.json"), G.json("data/geo/roads.geojson")]).then(([a, b]) => { RD = a; RG = b; }));
  const scene = () => (G.roadscene ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement("script"); s.src = G.root + "assets/js/roadscene.js"; s.onload = ok; s.onerror = no; document.body.appendChild(s); }));
  const line = (id) => { const f = RG.features.find((x) => x.properties.id === id); return f ? (f.geometry.type === "LineString" ? f.geometry.coordinates : f.geometry.coordinates.flat()) : null; };
  const d2 = (c, ll) => (c[0] - ll[1]) ** 2 + (c[1] - ll[0]) ** 2;
  /* the line of a road section, turned so it starts nearest the `from` place */
  const oriented = (id, from) => { const c = line(id); if (!c) return null; const n = RD.nodes[from]; return n && d2(c[c.length - 1], n.ll) < d2(c[0], n.ll) ? c.slice().reverse() : c; };
  /* only the part of a road between two places on it, in travel order */
  const nearest = (c, ll) => { let b = 0, bd = 1e9; c.forEach((q, i) => { const d = d2(q, ll); if (d < bd) { bd = d; b = i; } }); return b; };
  const between = (id, from, to) => { const c = line(id), A = RD.nodes[from], B = RD.nodes[to]; if (!c || !A || !B) return c; const i = nearest(c, A.ll), j = nearest(c, B.ll); if (i === j) return null; return i < j ? c.slice(i, j + 1) : c.slice(j, i + 1).reverse(); };
  const ST = { open: ["खुला", "Open"], oneway: ["एकतर्फी / आंशिक", "Partly open"], blocked: ["बन्द", "Blocked"], none: ["पुष्टि छैन", "Not confirmed"] };
  const ORD = { blocked: 0, oneway: 1, open: 2, none: 3 };

  /* ---- Roads page: pick a highway ---- */
  function picker(host) {
    host._on = 1;
    load().then(scene).then(() => {
      const rs = RD.routes.filter((r) => line(r.id)).sort((a, b) => (/^hq-/.test(a.id) - /^hq-/.test(b.id)) || (ORD[a.status] ?? 3) - (ORD[b.status] ?? 3));
      let cur = (rs.find((r) => r.id === (location.hash.match(/drive=([\w-]+)/) || [])[1]) || rs[0]).id;
      const draw = () => {
        const r = rs.find((x) => x.id === cur), first = r.segs[0][0], last = r.segs[r.segs.length - 1][1];
        host.innerHTML = `<label class="hwpick"><span>${T("राजमार्ग छान्नुहोस्", "Choose a highway")}</span><select aria-label="${T("राजमार्ग", "Highway")}">${rs.map((x) => `<option value="${x.id}"${x.id === cur ? " selected" : ""}>${E(T(x.name_ne, x.name_en))} · ${T(...(ST[x.status] || ST.none))}</option>`).join("")}</select></label>
          <div class="hwscene"></div><p class="hwstat rs-${E(r.status)}"><b>${T(...(ST[r.status] || ST.none))}</b> ${E(T(r.note_ne, r.note_en)).slice(0, 220)}${T(r.note_ne, r.note_en).length > 220 ? "…" : ""}</p>`;
        host.querySelector("select").onchange = (e) => { cur = e.target.value; draw(); };
        const names = new Set(); r.segs.forEach((s) => s.forEach((k) => names.add(k)));
        G.roadscene.route(host.querySelector(".hwscene"), { legs: [{ coords: oriented(r.id, first), status: r.status, name: T(r.name_ne, r.name_en) }], places: [...names].map((k) => RD.nodes[k]).filter(Boolean), label: T(r.name_ne, r.name_en) });
        void last;
      };
      draw(); G.onLang(() => { if (host.isConnected) draw(); });
    }).catch(() => { host.innerHTML = ""; });
  }
  const scan = () => document.querySelectorAll("[data-hwdrive]").forEach((h) => { if (!h._on) picker(h); });
  scan(); new MutationObserver(scan).observe(document.body, { childList: true, subtree: true });

  /* ---- Route check: the route just checked ---- */
  let lastP = null;
  function drawRoute() {
    const box = document.getElementById("rdrive"); if (!box || !lastP) return;
    load().then(scene).then(() => {
      const runs = []; lastP.forEach(([a, b, r]) => { const k = runs[runs.length - 1]; if (k && k.r.id === r.id) k.b = b; else runs.push({ a, b, r }); });   /* one leg per road, however many sections of it are used */
      const legs = runs.map((k) => ({ coords: between(k.r.id, k.a, k.b), status: k.r.status, name: T(k.r.name_ne, k.r.name_en) })).filter((l) => l.coords && l.coords.length > 1);
      if (!legs.length) { box.hidden = true; return; }
      const keys = []; lastP.forEach(([a, b]) => { if (!keys.includes(a)) keys.push(a); if (!keys.includes(b)) keys.push(b); });
      const A = RD.nodes[lastP[0][0]], B = RD.nodes[lastP[lastP.length - 1][1]], nm = `${T(A.ne, A.en)} → ${T(B.ne, B.en)}`;
      box.hidden = false;
      box.innerHTML = `<h2>${T("बाटो चलाएर हेर्नुहोस्", "Drive your route")}</h2><p class="meta">${E(nm)}: ${T("पहिलो पटक जाँदै हुनुहुन्छ भने बाटो कस्तो घुम्छ, कुन ठाउँ कहिले आउँछ र कुन खण्डको आधिकारिक अवस्था के छ, पहिल्यै हेर्नुहोस्।", "if it is your first time on this road, see beforehand how it winds, which place comes when, and the official status of each section.")}</p><div class="hwscene"></div>`;
      G.roadscene.route(box.querySelector(".hwscene"), { legs, places: keys.map((k) => RD.nodes[k]).filter(Boolean), label: nm });
    }).catch(() => { box.hidden = true; });
  }
  addEventListener("gati:route", (e) => { lastP = e.detail; drawRoute(); });
  G.onLang(() => setTimeout(drawRoute, 0));
})();
