/* Home hero map: districts coloured by the highest severity among active OFFICIAL alerts naming that district.
   Own districts.geojson as SVG, no basemap, no labels. Each agency's items stay separate; counts are never added. Gati relays, never issues. */
(function () {
  const box = document.getElementById("hmap"), G = window.Gati; if (!box || !G) return;
  const R = G.root, T = (ne, en) => (G.lang === "ne" ? ne : en), E = G.esc, N = (s) => G.num(String(s));
  const RK = { Extreme: 4, Severe: 3, Moderate: 2, Minor: 1 }, FF = { high: "Severe", moderate: "Moderate", low: "Minor" };
  const AG = { "hydrology.gov.np": ["DHM", "DHM"], "ndrrma.gov.np": ["NDRRMA", "NDRRMA"], "nepalpolice.gov.np": ["नेपाल प्रहरी", "Nepal Police"], "seismonepal.gov.np": ["NSC", "NSC"], "dor.gov.np": ["सडक विभाग", "DoR"] };
  const b0 = [80.0, 26.3, 88.25, 30.48], W = 600, K = W / (b0[2] - b0[0]), H = Math.round((b0[3] - b0[1]) * K * 1.12);
  const X = (x) => ((x - b0[0]) * K).toFixed(1), Y = (y) => ((b0[3] - y) * K * 1.12).toFixed(1);
  const polys = (g) => (g.type === "Polygon" ? [g.coordinates] : g.coordinates);
  const pth = (g) => polys(g).map((p) => p.map((r) => "M" + r.map(([x, y]) => X(x) + " " + Y(y)).join("L") + "Z").join("")).join("");
  const ctr = (g) => { let sx = 0, sy = 0, n = 0; polys(g).forEach((p) => p[0].forEach(([x, y]) => { sx += x; sy += y; n++; })); return [sx / n, sy / n]; };
  const npt = (ms) => new Date(ms + G.tzMs).toISOString().slice(0, 10);
  const today = npt(Date.now());
  box.style.setProperty("--hmar", `${W} / ${H}`);
  let S = null, day = null, sel = null, cat = "all", AQ = null, aqLoading = false, wide = false, affOpen = false, affD = null, view = null, cur = null;
  const CATS = [["all", "सबै", "All", null], ["flood", "बाढी र वर्षा", "Floods and rain", ["flood"]], ["landslide", "पहिरो", "Landslides", ["landslide"]], ["road", "सडक", "Roads", ["road"]], ["earthquake", "भूकम्प", "Earthquakes", ["earthquake"]], ["weather", "मौसम", "Weather", ["weather"]], ["air", "उडान", "Flights", ["air"]]];
  const FULL = { all: "", flood: "#hz=flood", landslide: "#hz=landslide", road: "#hz=road", earthquake: "#L=eq", weather: "#hz=weather", air: "" };
  const RCOL = { open: "#34C77B", oneway: "#F2C94C", blocked: "#FF5C5C", none: "rgba(255,255,255,.45)" };
  let rgLoading = false;
  function loadRG() { if (S.rg || rgLoading) return; rgLoading = true; G.rawJson("data/geo/roads.geojson").then((g) => { S.rg = g; if (cat === "road") draw(); }).catch(() => {}); }
  /* Air quality: DoENV station data (pollution.gov.np) is the official source but has not been reachable from Gati; the full map already shows modelled US AQI (Open-Meteo, CAMS) for major cities, labelled Model. Same source and label here. */
  const CITIES = [["काठमाडौँ", "Kathmandu", 27.7172, 85.324], ["पोखरा", "Pokhara", 28.2096, 83.9856], ["विराटनगर", "Biratnagar", 26.4525, 87.2718], ["भरतपुर", "Bharatpur", 27.6766, 84.4303], ["नेपालगन्ज", "Nepalgunj", 28.05, 81.6167], ["धनगढी", "Dhangadhi", 28.6833, 80.6], ["जनकपुर", "Janakpur", 26.7288, 85.9263]];
  const AQURL = "https://open-meteo.com/en/docs/air-quality-api", AQBANDS = [[50, "#00a651", "राम्रो", "Good"], [100, "#d4b000", "मध्यम", "Moderate"], [150, "#f7941d", "संवेदनशीललाई अस्वस्थ", "Unhealthy for sensitive"], [200, "#e2231a", "अस्वस्थ", "Unhealthy"], [300, "#8f3f97", "धेरै अस्वस्थ", "Very unhealthy"], [1e9, "#7e0023", "खतरनाक", "Hazardous"]];
  const aqBand = (v) => AQBANDS.find((b) => v <= b[0]);
  function loadAQ() { if (AQ || aqLoading) return; aqLoading = true;
    fetch(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${CITIES.map((c) => c[2]).join(",")}&longitude=${CITIES.map((c) => c[3]).join(",")}&current=us_aqi&timezone=Asia%2FKathmandu`).then((r) => (r.ok ? r.json() : null))
      .then((d) => { AQ = d ? (Array.isArray(d) ? d : [d]) : []; if (cat === "weather") draw(); }).catch(() => { AQ = []; if (cat === "weather") draw(); }); }
  const QMS = 30 * 864e5, qmag = (a) => parseFloat((a.info.en.params || {})["gati:magnitude"] || "") || null;
  const go = () => Promise.all(["data/districts.geojson", "data/alerts.json", "data/arnab-advisory.json", "data/roads.json", "data/rivers.json", "data/weather.json"].map((p) => G.rawJson(p).catch(() => null))).then(([dg, al, ar, rd, rv, wx]) => {
    if (!dg || !al) { box.querySelector(".hmw").innerHTML = `<p class="meta">${T("नक्सा लोड भएन।", "Map could not load.")}</p>`; return; }
    S = { dg, al: al.alerts, gen: al.generated, ar, rd, rv, wx, paths: {}, cen: {} }; dg.features.forEach((f) => { S.paths[f.properties.code] = pth(f.geometry); S.cen[f.properties.code] = ctr(f.geometry); });
    if (ar && today <= ar.days[ar.days.length - 1].ad) { const i = ar.days.findIndex((d) => d.ad >= today); day = ar.days[Math.max(0, i)].ad; }
    draw(); G.onLang(draw); addEventListener("gati:district", () => { view = null; draw(); }); if (G.airwx) { G.airwx.on(() => (cat === "all" || cat === "air") && !sel && draw()); G.airwx.load(); }
  });
  if ("IntersectionObserver" in window) { const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); go(); } }, { rootMargin: "300px" }); io.observe(box); } else go();
  /* active items for the chosen day (or now): official, not expired, not superseded */
  function items() {
    const d = day || today, slug2code = {}; S.dg.features.forEach((f) => (slug2code[f.properties.slug] = f.properties.code));
    const on = (a) => { const st = npt(Date.parse(a.info.en.onset || a.info.en.effective || a.sent)), ex = a.expires ? npt(Date.parse(a.expires)) : "9999"; return day ? st <= d && d <= ex : !a.expired && Date.parse(a.expires || "2999-01-01") > Date.now(); };
    const L = S.al.filter((a) => a.trust === "Official" && !a.supersededBy && on(a)).map((a) => { const i = a.info[G.lang === "ne" ? "ne" : "en"] || a.info.en;
      return { sev: a.severity, ag: AG[a.sender] ? T(...AG[a.sender]) : a.sender, head: i.headline, href: `${R}alerts/${a.identifier}/`, web: i.web, sent: a.sent, ds: a.districts, road: a.hazard === "road", hz: a.hazard }; });
    if (day && S.ar) { const D = S.ar.days.find((x) => x.ad === day); if (D && D.ff) Object.entries(D.ff).forEach(([lv, sl]) => L.push({ sev: FF[lv], ag: "DHM", head: T(`${S.ar.event_ne}: आकस्मिक बाढी जोखिम, ${D.wd_ne} कात्तिक ${N(D.bs)}`, `${S.ar.event_en}: flash flood risk, ${D.wd_en} Kartik ${D.bs}`), web: S.ar.source.url, sent: S.ar.source.sent, ds: sl.map((s) => slug2code[s]).filter(Boolean), ff: lv, hz: "flood" })); }
    const C = CATS.find((c) => c[0] === cat); return C && C[3] ? L.filter((x) => C[3].includes(x.hz)) : L;
  }
  function draw() {
    const L = items(), top = {}, nat = L.filter((x) => !x.ds.length);
    L.forEach((x) => x.ds.forEach((c) => { if ((RK[x.sev] || 0) > (RK[top[c]] || 0)) top[c] = x.sev; }));
    const mine = (G.district && G.district.get && G.district.get()) || "";
    const dist = S.dg.features.map((f) => { const c = f.properties.code, s = top[c];
      return `<path d="${S.paths[c]}" data-c="${c}" class="hmd${s ? " s-" + s : ""}${sel === c ? " on" : ""}${mine === c ? " me" : ""}" tabindex="0" role="button" aria-label="${E(T(f.properties.ne, f.properties.en))}${s ? ": " + E(T(G.SEV[s][0], G.SEV[s][1])) : ""}"/>`; }).join("");
    /* small icons: blocked roads (Nepal Police road alerts by district; roads.json routes marked blocked) and DHM gauges at warning or danger */
    const ic = [];
    (cat === "all" || cat === "road") && L.filter((x) => x.road).forEach((x) => x.ds.forEach((c) => S.cen[c] && ic.push(`<g class="hmi hmr" transform="translate(${X(S.cen[c][0])},${Y(S.cen[c][1])})"><title>${E(x.head)}</title><rect x="-6" y="-6" width="12" height="12" rx="2.5"/><path class="hmbar" d="M-3.6 0H3.6"/></g>`)));
    if (S.rd && (cat === "all" || cat === "road")) S.rd.routes.filter((r) => r.status === "blocked").forEach((r) => { const n = S.rd.nodes[r.segs[0][0]], m = S.rd.nodes[r.segs[0][1]]; if (n && m) ic.push(`<g class="hmi hmr" transform="translate(${X((n.ll[1] + m.ll[1]) / 2)},${Y((n.ll[0] + m.ll[0]) / 2)})"><title>${E(T(r.name_ne, r.name_en))}</title><rect x="-6" y="-6" width="12" height="12" rx="2.5"/><path class="hmbar" d="M-3.6 0H3.6"/></g>`); });
    const hot = S.rv && (cat === "all" || cat === "flood") ? S.rv.gauges.filter((g) => g.level >= g.warning) : [];
    hot.forEach((g) => ic.push(`<g class="hmi hmv${g.level >= g.danger ? " dg" : ""}" transform="translate(${X(g.ll[1])},${Y(g.ll[0])})"><title>${E(T(g.ne, g.en))}</title><circle r="5.5"/><path d="M-3 0q1.5-2 3 0t3 0"/></g>`));
    /* official context per category: never colours a district, never added across agencies */
    const icA = ic.length, cx = [], cxleg = []; let cxtxt = "";
    if (cat === "flood" && S.rv && S.rv.gauges.length) { const ok = S.rv.gauges.filter((g) => g.level < g.warning);
      ok.forEach((g) => ic.push(`<g class="hmi hmv ok" transform="translate(${X(g.ll[1])},${Y(g.ll[0])})"><title>${E(T(g.ne, g.en))}: ${E(N(g.level))} m</title><circle r="5.5"/><path d="M-3 0q1.5-2 3 0t3 0"/></g>`));
      if (ok.length) cxleg.push(`<span><i class="hmli v ok"></i>${T("नदी सामान्य तह", "River below alert")}</span>`);
      cxtxt = `<p class="meta hmcx">${T("नदी मापन केन्द्र", "River gauges")}: ${S.rv.gauges.map((g) => `${E(T(g.ne, g.en))} ${E(N(g.level))} m (${T("सतर्कता", "alert")} ${E(N(g.warning))})`).join(" · ")}<br>${T("स्रोत", "Source")}: <a href="${E(S.rv.url)}" target="_blank" rel="noopener">${E(T(S.rv.source_ne, S.rv.source_en))}</a> · ${E(T(S.rv.as_of_ne, S.rv.as_of_en))}</p>`; }
    if (cat === "earthquake") { const Q = S.al.filter((a) => a.hazard === "earthquake" && a.trust === "Official" && Date.now() - Date.parse(a.sent) <= QMS).sort((a, b) => Date.parse(b.sent) - Date.parse(a.sent));
      Q.forEach((a) => { const c = ((a.areas[0] || {}).circles || [])[0]; if (!c) return; const [la, lo] = c.split(" ")[0].split(",").map(Number), m = qmag(a), i = a.info[G.lang === "ne" ? "ne" : "en"] || a.info.en;
        cx.push(`<g class="hmi hmq" transform="translate(${X(lo)},${Y(la)})"><title>${E(i.headline)}</title><circle r="${m ? (3 + m).toFixed(1) : 5}"/></g>`); });
      if (Q.length) { cxleg.push(`<span><i class="hmli q"></i>${T("हालको भूकम्प केन्द्रबिन्दु (३० दिन)", "Recent epicentres (30 days)")}</span>`);
        cxtxt = `<p class="meta hmcx">${T("पछिल्ला ३० दिनका भूकम्प, सक्रिय सूचना होइनन्", "Earthquakes in the last 30 days, not active alerts")}:</p><ul class="hml">${Q.map((a) => { const i = a.info[G.lang === "ne" ? "ne" : "en"] || a.info.en, p = i.params || {}; return `<li>${G.trustChip("Official")} <a href="${R}alerts/${a.identifier}/">${E(i.headline)}</a><br><span class="meta">${T("स्रोत", "Source")}: <a href="${E(p["gati:sourceUrl"] || i.web)}" target="_blank" rel="noopener">${E(AG[a.sender] ? T(...AG[a.sender]) : G.agencyOf(a))}</a> · ${G.npt(p["gati:sourceTime"] || a.sent)}</span></li>`; }).join("")}</ul>`; } }
    if (cat === "weather") { if (!AQ) loadAQ();
      const pts = (AQ || []).map((d, k) => [d && d.current && d.current.us_aqi, CITIES[k], d && d.current && d.current.time]).filter((x) => x[0] != null);
      pts.forEach(([v, c]) => { const b = aqBand(v); cx.push(`<g class="hmi hmaq" transform="translate(${X(c[3])},${Y(c[2])})"><title>${E(T(c[0], c[1]))}: US AQI ${E(N(Math.round(v)))}</title><rect x="-13" y="-8" width="26" height="16" rx="8" style="fill:${b[1]}"/><text y="4" text-anchor="middle">${E(N(Math.round(v)))}</text></g>`); });
      const aqleg = `<div class="hmleg hmaqleg"><b>${T("हावा (US AQI)", "Air (US AQI)")}</b>${AQBANDS.map((b, k) => `<span><i style="background:${b[1]}"></i>${E(N(k ? AQBANDS[k - 1][0] + 1 : 0))}${k < 5 ? "–" + E(N(b[0])) : "+"} ${E(T(b[2], b[3]))}</span>`).join("")}</div>`;
      cxtxt = aqleg + `<p class="meta hmcx">${pts.length ? `${T("हावाको गुणस्तर", "Air quality")}: ${pts.map(([v, c]) => `${E(T(c[0], c[1]))} ${E(N(Math.round(v)))}`).join(" · ")}<br>${G.trustChip("Model")} ${T("स्रोत", "Source")}: <a href="${AQURL}" target="_blank" rel="noopener">Open-Meteo (CAMS)</a> · ${G.npt(pts[0][2] + G.tzIso)}. ` : AQ ? T("हावाको तथ्याङ्क अहिले उपलब्ध छैन। ", "Air quality data is not available right now. ") : T("हावाको तथ्याङ्क लोड हुँदैछ… ", "Loading air quality… ")}${T("यो मोडेल अनुमान हो, आधिकारिक मापन होइन। आधिकारिक स्टेसन मापन", "This is a model estimate, not an official measurement. Official station readings")}: <a href="https://pollution.gov.np/portal/" target="_blank" rel="noopener">${T("वातावरण विभाग", "Department of Environment")} (pollution.gov.np)</a></p>`; }
    /* Roads: every main corridor drawn in the colour of its official status. Flights: airport weather, never flight status. */
    if (cat === "road" && S.rd) { if (!S.rg) loadRG();
      const st = {}; S.rd.routes.forEach((r) => (st[r.id] = r.status)); const n = { open: 0, oneway: 0, blocked: 0, none: 0 }; S.rd.routes.forEach((r) => n[r.status in n ? r.status : "none"]++);
      if (S.rg) S.rg.features.forEach((f) => { const k = st[f.properties.id] in RCOL ? st[f.properties.id] : "none", ls = f.geometry.type === "LineString" ? [f.geometry.coordinates] : f.geometry.coordinates;
        cx.unshift(`<path class="hmroad r-${k}" d="${ls.map((l) => "M" + l.map(([x, y]) => X(x) + " " + Y(y)).join("L")).join("")}" style="stroke:${RCOL[k]}"/>`); });
      cxleg.push(`<span><i class="hmli" style="background:${RCOL.open}"></i>${T("खुला", "Open")}</span><span><i class="hmli" style="background:${RCOL.oneway}"></i>${T("एकतर्फी", "One-way")}</span><span><i class="hmli" style="background:${RCOL.blocked}"></i>${T("अवरुद्ध", "Blocked")}</span>${n.none ? `<span><i class="hmli" style="background:${RCOL.none}"></i>${T("आधिकारिक स्थिति छैन", "No official status")}</span>` : ""}`);
      cxtxt = `<p class="meta hmcx"><b>${T("मुख्य सडक", "Main roads")}:</b> ${T(`${N(n.blocked)} अवरुद्ध · ${N(n.oneway)} एकतर्फी · ${N(n.open)} खुला${n.none ? ` · ${N(n.none)} को आधिकारिक स्थिति छैन` : ""}`, `${n.blocked} blocked · ${n.oneway} one-way · ${n.open} open${n.none ? ` · ${n.none} with no official status` : ""}`)}<br>${T("स्रोत", "Source")}: ${T("नेपाल प्रहरी, सडक विभाग", "Nepal Police, Department of Roads")} · ${E(T(S.rd.as_of_ne, S.rd.as_of_en))} · <a href="${R}route/">${T("मार्ग जाँच", "Route check")} →</a> · <a href="${R}roads/">${T("सबै सडक", "All roads")} →</a></p>`; }
    if (cat === "air") { const A = G.airwx ? G.airwx.all() : [], CT = G.airwx ? G.airwx.CAT : {};
      A.forEach((x) => { const k = CT[x.cat] || ["", "", "#8F9BB3"]; cx.push(`<g class="hmi hmap2" transform="translate(${X(x.a.ll[1])},${Y(x.a.ll[0])})"><title>${E(T(x.a.ne, x.a.en))}: ${E(T(k[0], k[1]))}</title><circle r="7" style="fill:${k[2]}"/><text y="-10" text-anchor="middle">${E(x.a.iata)}</text></g>`); });
      const kt = A.find((x) => x.a.icao === "VNKT"), off = kt && kt.o && kt.o.kind === "official", cnt = {}; A.forEach((x) => (cnt[x.cat] = (cnt[x.cat] || 0) + 1));
      Object.keys(CT).forEach((c) => cnt[c] && cxleg.push(`<span><i class="hmli" style="background:${CT[c][2]};border-radius:50%"></i>${E(T(CT[c][0], CT[c][1]))} ${N(cnt[c])}</span>`));
      cxtxt = `<p class="meta hmcx"><b>${T("विमानस्थलको मौसम", "Airport weather")}:</b> ${A.length ? T(`${N(A.length)} विमानस्थल`, `${A.length} airports`) : T("लोड हुँदै…", "Loading…")}. ${T("यो मौसमको वर्णन हो, उडानको अवस्था होइन; उडानबारे एयरलाइन्स वा विमानस्थलसँग बुझ्नुहोस्।", "This describes the weather, not flight status; check flights with the airline or the airport.")}<br>${off ? G.trustChip("Official") + " " + T("काठमाडौँ: आधिकारिक विमानस्थल मौसम प्रतिवेदन (METAR)।", "Kathmandu: official airport weather report (METAR).") + " " : ""}${G.trustChip("Model")} ${T("अन्य विमानस्थल: Open-Meteo मोडेलको अनुमान, मापन होइन।", "Other airports: Open-Meteo model estimate, not a measurement.")} <a href="${R}flights/">${T("उडान र विमानस्थल", "Flights and airports")} →</a></p>`; }
    ic.push(...cx);
    const any = Object.keys(top).length > 0;
    const slider = day && S.ar ? `<div class="hmday" role="group" aria-label="${E(T("दिन", "Day"))}">${S.ar.days.map((d) => `<button type="button" data-d="${d.ad}"${d.ad === day ? ' aria-pressed="true"' : ' aria-pressed="false"'}>${T(d.wd_ne.slice(0, 3) + " " + N(d.bs), d.wd_en.slice(0, 3) + " " + d.bs)}</button>`).join("")}</div>` : "";
    const leg = `<div class="hmleg">${["Extreme", "Severe", "Moderate", "Minor"].map((s) => `<span><i class="s-${s}"></i>${E(T(G.SEV[s][0], G.SEV[s][1]))}</span>`).join("")}<span><i class="hmn"></i>${T("सूचना छैन", "No alert")}</span>${ic.slice(0, icA).some((x) => x.includes("hmr")) ? `<span><i class="hmli r"></i>${T("सडक अवरुद्ध", "Road blocked")}</span>` : ""}${hot.length ? `<span><i class="hmli v"></i>${T("नदी सतर्कता/खतरा तह", "River at alert/danger")}</span>` : ""}${cxleg.join("")}</div>`;
    const have = new Set(S.al.map((a) => a.hazard)); if (S.ar) have.add("flood"); have.add("road"); have.add("air");
    const chips = `<div class="hmcats" role="group" aria-label="${E(T("प्रकार", "Category"))}">${CATS.filter((c) => !c[3] || c[3].some((h) => have.has(h))).map((c) => `<button type="button" data-k="${c[0]}" aria-pressed="${c[0] === cat}">${E(T(c[1], c[2]))}</button>`).join("")}</div>`;
    const head = chips + `<div class="hmhead"><h2>${T("जिल्लाअनुसार आधिकारिक सूचना", "Official alerts by district")}</h2><span class="hmlinks"><a class="hmchip" href="${R}route/">${T("रुट जाँच", "Route check")} →</a><a class="hmchip hmfull" href="${R}map/${FULL[cat] || ""}">${T("पूरा नक्सा", "Full map")} →</a></span></div>`;
    const note = `<p class="meta hmnote">${T("हरेक जिल्लाको रङ: त्यस जिल्लालाई नाम लिएर जारी सक्रिय आधिकारिक सूचनामध्ये सबैभन्दा गम्भीर। देशव्यापी सूचना तल छुट्टै। जिल्लामा थिच्नुहोस्।", "Each district shows the most severe active official alert that names it. Nationwide notices are listed separately below. Tap a district.")}${day ? " " + E(T("कात्तिक " + N(S.ar.days.find((x) => x.ad === day).bs), "Kartik " + S.ar.days.find((x) => x.ad === day).bs + " (" + Number(day.slice(8)) + " Oct)")) : ""}</p>`;
    const none = cat !== "air" && !any && !nat.length && !icA ? `<p class="hmnone"><svg class="hmnoi" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.5 2.5L16 9.5"/></svg>${cat === "all" ? T("सक्रिय आधिकारिक सूचना छैन", "No active alerts") : T("यो प्रकारको सक्रिय आधिकारिक सूचना छैन", "No active official alerts in this category")}</p>` : "";
    /* the map is always drawn, even when a category has nothing active, so the card never collapses to a single line */
    /* beside the map: what is active right now, and the districts named, most severe first */
    const cnt = {}; L.forEach((x) => x.ds.forEach((c) => (cnt[c] = (cnt[c] || 0) + 1)));
    const named = Object.keys(top).sort((a, b) => (RK[top[b]] || 0) - (RK[top[a]] || 0) || cnt[b] - cnt[a]);
    const fname = (c) => { const f = S.dg.features.find((x) => x.properties.code === c); return f ? T(f.properties.ne, f.properties.en) : c; };
    const nRoad = ic.slice(0, icA).filter((x) => x.includes("hmr")).length;
    const stat = (n, ne, en, k) => `<div class="hmst${n ? " " + k : ""}"><b>${N(n)}</b><span>${T(ne, en)}</span></div>`;
    const stats = `<div class="hmstats">${stat(named.length, "सूचना भएका जिल्ला", "Districts with alerts", "a")}${cat === "all" || cat === "road" ? stat(nRoad, "सडक अवरुद्ध", "Roads blocked", "r") : ""}${cat === "all" || cat === "flood" ? stat(hot.length, "नदी सतर्कता तहमा", "Rivers at alert", "v") : ""}${stat(nat.length, "देशव्यापी सूचना", "Nationwide notices", "n")}</div>`;
    /* "Right now": one line per subject, each from its own agency, each a link to its page. Never added together. */
    const MO = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], MON = ["जनवरी", "फेब्रुअरी", "मार्च", "अप्रिल", "मे", "जुन", "जुलाई", "अगस्ट", "सेप्टेम्बर", "अक्टोबर", "नोभेम्बर", "डिसेम्बर"];
    const dm = (iso) => { const d = new Date(Date.parse(iso) + G.tzMs); return isNaN(d) ? "" : T(MON[d.getUTCMonth()] + " " + N(d.getUTCDate()), d.getUTCDate() + " " + MO[d.getUTCMonth()]); };
    const GOOD = "#1e8e3e", WARN = "#B26A00", BAD = "#C5221F", INFO = "#5E35B1", rows = [];
    const sevCol = { Extreme: "#8E1B14", Severe: BAD, Moderate: "#E8590C", Minor: WARN };
    rows.push({ href: R + "alerts/", c: named.length ? sevCol[top[named[0]]] || WARN : GOOD, k: T("सूचना", "Alerts"),
      v: named.length ? T(N(named.length) + " जिल्लामा सक्रिय", named.length + " district" + (named.length > 1 ? "s" : "") + " under alert") : T("जिल्ला तोकिएको सूचना छैन", "No district alert"),
      n: named.length ? named.slice(0, 3).map(fname).join(", ") + (named.length > 3 ? " +" + N(named.length - 3) : "") : T("आधिकारिक निकायबाट", "from official agencies") });
    const b5 = S.wx && S.wx.bulletin5, d0 = b5 && b5.days && (b5.days.find((x) => x.ad === today) || null);
    if (d0) { const LVN = { green: ["सतर्कता छैन", "No alert", GOOD], yellow: ["मौसम खराब हुन सक्छ", "Bad weather possible", WARN], orange: ["तयार रहनुहोस्", "Be prepared", "#E8590C"], red: ["तुरुन्त सुरक्षित हुनुहोस्", "Act now to stay safe", BAD] }[d0.level] || ["", "", GOOD];
      const nx = b5.days.find((x) => x.ad > today && x.level !== "green");
      rows.push({ href: R + "weather/", c: LVN[2], k: T("आजको मौसम सतर्कता", "Weather alert today"), v: T(...G.wxSay(d0.level, d0)), n: T("आधिकारिक", "Official") + " · " + (nx ? T("अर्को सतर्कता " + dm(nx.ad + "T12:00:00+05:45"), "next alert " + dm(nx.ad + "T12:00:00+05:45")) : T("५ दिनमा अरू सतर्कता छैन", "none in the 5-day outlook")) }); }
    if (S.rd && S.rd.routes) { const c = (st) => S.rd.routes.filter((r) => r.status === st).length, bl = c("blocked"), ow = c("oneway");
      rows.push({ href: R + "roads/", c: bl ? BAD : ow ? WARN : GOOD, k: T("मुख्य सडक", "Main roads"), v: T(N(bl) + " बन्द · " + N(ow) + " एकतर्फी", bl + " blocked · " + ow + " one-way"), n: T("प्रहरी, सडक विभाग", "Police, DoR") + " · " + E(T(S.rd.as_of_ne, S.rd.as_of_en).split(/\s*\(|,/)[0]) }); }
    if (S.rv && S.rv.gauges && S.rv.gauges.length) { const h = S.rv.gauges.filter((g) => g.level >= g.warning).length, n = S.rv.gauges.length;
      rows.push({ href: R + "rivers/", c: h ? BAD : GOOD, k: T("नदी", "Rivers"), v: h ? T(N(h) + "/" + N(n) + " सतर्कता तहमाथि", h + " of " + n + " above alert") : T(N(n) + "/" + N(n) + " सतर्कता तहमुनि", "All " + n + " below alert"), n: T("आधिकारिक", "Official") + " · " + E(T(S.rv.as_of_ne, S.rv.as_of_en).split(/\s*\(|,/)[0]) }); }
    const ob = S.wx && S.wx.station_obs;
    if (ob && ob.stations && ob.stations.length) { const wet = ob.stations.filter((x) => (x.rain_mm || 0) > 0).sort((a, b) => b.rain_mm - a.rain_mm);
      rows.push({ href: R + "weather/", c: wet.length ? "#1a73e8" : GOOD, k: T("नापिएको वर्षा", "Measured rain"), v: wet.length ? E(T(wet[0].ne, wet[0].en)) + " " + N(wet[0].rain_mm) + T(" मि.मि.", " mm") : T("कुनै केन्द्रमा छैन", "None recorded"),
        n: T("आधिकारिक", "Official") + " · " + T(N(wet.length) + "/" + N(ob.stations.length) + " केन्द्रमा", wet.length + " of " + ob.stations.length + " stations") + " · " + dm(ob.issued) }); }
    const lastq = S.al.filter((a) => a.hazard === "earthquake" && a.trust === "Official").sort((a, b) => Date.parse(b.sent) - Date.parse(a.sent))[0];
    if (lastq) { const m = ((lastq.info.en.params || {})["gati:magnitude"] || "").replace(/\s*\(.*\)/, ""), where = (lastq.districts || []).slice(0, 1).map(fname).join("");
      rows.push({ href: R + "alerts/" + lastq.identifier + "/", c: INFO, k: T("पछिल्लो भूकम्प", "Latest earthquake"), v: E(N(m) + (where ? " · " + where : "")), n: E(AG[lastq.sender] ? T(...AG[lastq.sender]) : ({ "earthquake.usgs.gov": "USGS", "seismonepal.gov.np": "NSC" })[lastq.sender] || lastq.sender) + " · " + dm(lastq.sent) }); }
    if (G.airwx) { const kt = G.airwx.all().find((x) => x.a.icao === "VNKT" && x.o);
      if (kt) rows.push({ href: R + "flights/", c: G.airwx.CAT[kt.cat][2], k: T("काठमाडौँ विमानस्थल", "Kathmandu airport"), v: T("दृश्यता ", "Visibility ") + G.airwx.km(kt.o.vis), n: kt.o.kind === "official" ? "METAR · " + dm(kt.o.time) : T("मोडेलको अनुमान", "model estimate") }); }
    const nowlist = `<ul class="hmnow">${rows.map((r) => `<li><a class="hmnbtn" href="${r.href}" style="--c:${r.c}"><i aria-hidden="true"></i><span class="hmico" aria-hidden="true">${G.MIC ? G.MIC((/(earthquakes|flights|rivers|roads|weather|alerts)/.exec(r.href) || [0, "alerts"])[1], 22) : ""}</span><span class="hmk">${r.k}</span><b>${r.v}</b><small>${r.n}</small></a></li>`).join("")}</ul>`;
    const calm = !named.length, status = cat !== "all" ? "" : `<p class="hmstatus${calm ? " ok" : ""}" style="--c:${calm ? GOOD : sevCol[top[named[0]]] || WARN}"><b>${calm ? T("अहिले कुनै जिल्लामा सक्रिय आधिकारिक सूचना छैन।", "No district is under an active official alert right now.") : T(N(named.length) + " जिल्लामा सक्रिय आधिकारिक सूचना: " + named.slice(0, 4).map(fname).join(", ") + (named.length > 4 ? " …" : ""), named.length + " district" + (named.length > 1 ? "s" : "") + " under an active official alert: " + named.slice(0, 4).map(fname).join(", ") + (named.length > 4 ? " …" : ""))}</b>${S.gen ? `<span>${T("अद्यावधिक", "Updated")} ${G.npt(S.gen)}</span>` : ""}</p>`;
    const dlist = named.length ? `<ul class="hmdl">${named.slice(0, 8).map((c) => `<li><button type="button" data-c="${c}"${sel === c ? ' aria-pressed="true"' : ""}><i class="s-${top[c]}"></i><span>${E(fname(c))}</span><em>${E(T(G.SEV[top[c]][0], G.SEV[top[c]][1]))}${cnt[c] > 1 ? " · " + N(cnt[c]) : ""}</em></button></li>`).join("")}</ul>${named.length > 8 ? `<p class="meta">${T("र अरू " + N(named.length - 8) + " जिल्ला। नक्सामा हेर्नुहोस्।", "and " + (named.length - 8) + " more districts. See the map.")}</p>` : ""}` : `<p class="hmcalm">${T("कुनै जिल्लालाई नाम लिएर सक्रिय आधिकारिक सूचना छैन।", "No district is named in an active official alert.")}</p>`;
    /* names on the map for the districts with alerts (largest screens only, set in CSS) */
    const lab = named.slice(0, 10).map((c) => S.cen[c] ? `<text class="hmlab" x="${X(S.cen[c][0])}" y="${(+Y(S.cen[c][1]) - 13).toFixed(1)}">${E(fname(c))}</text>` : "").join("");
    /* Near me: with a district chosen the map opens on it and its six nearest neighbours; one tap shows all Nepal again */
    const kmc = (a, b) => { const r = Math.PI / 180, x = (b[0] - a[0]) * r * Math.cos(((a[1] + b[1]) / 2) * r), y = (b[1] - a[1]) * r; return Math.sqrt(x * x + y * y) * 6371; };
    const me = mine && S.cen[mine] ? mine : "", mf = me ? S.dg.features.find((f) => f.properties.code === me) : null;
    let vb = `0 0 ${W} ${H}`, nearN = 0;
    if (me && !wide) { const nb = Object.keys(S.cen).filter((c) => c !== me).map((c) => [c, kmc(S.cen[me], S.cen[c])]).sort((a, b) => a[1] - b[1]).slice(0, 6).map((x) => x[0]);
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; [me].concat(nb).forEach((c) => { const f = S.dg.features.find((q) => q.properties.code === c); polys(f.geometry).forEach((p) => p[0].forEach(([x, y]) => { x0 = Math.min(x0, +X(x)); x1 = Math.max(x1, +X(x)); y0 = Math.min(y0, +Y(y)); y1 = Math.max(y1, +Y(y)); })); });
      const pad = 10, ar = W / H; let w = x1 - x0 + pad * 2, h = y1 - y0 + pad * 2; if (w / h < ar) w = h * ar; else h = w / ar;
      const cx0 = (x0 + x1) / 2, cy0 = (y0 + y1) / 2; vb = `${Math.max(0, cx0 - w / 2).toFixed(1)} ${Math.max(0, cy0 - h / 2).toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`;
      box.style.setProperty("--hz", (w / W * 1.6).toFixed(3));
      nearN = L.filter((x) => !x.ds.includes(me) && x.ds.some((c) => nb.includes(c))).length; }
    const myN = me ? L.filter((x) => x.ds.includes(me)).length : 0, mnm = mf ? E(T(mf.properties.ne, mf.properties.en)) : "";
    const PIN = '<svg class="mic mic-affected" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-6.5-5.8-6.5-10.5a6.5 6.5 0 0 1 13 0C18.5 15.2 12 21 12 21z"/><circle cx="12" cy="10.5" r="2.4"/></svg>';
    /* Am I affected? answered here, on the card, from the same official data as the full page */
    let affHtml = "";
    if (me && affOpen) { if (!affD || !G.affect) affHtml = `<div class="hmaff"><p class="hmns">${T("जाँच्दै…", "Checking…")}</p></div>`;
      else { const v = G.affect.verdict([me], affD, G.affect.getR()), SN = G.affect.sentences(v, mf ? T(mf.properties.ne, mf.properties.en) : "");
        affHtml = `<div class="hmaff" style="--vc:${v.c}" role="status"><p class="hmafv"><i></i>${E(G.affect.phrase(v))}</p>${SN.length ? `<ul>${SN.slice(0, 4).map((x) => `<li${x.calm ? ' class="calm"' : x.ended ? ' class="ended"' : ""}>${E(x.text)}</li>`).join("")}</ul>` : ""}
          <p class="hmns">${T("आधिकारिक सूचनाबाट मात्र। सूचना नहुनु भनेको सुरक्षित भन्ने होइन।", "From official notices only. No notice does not mean safe.")} <a href="${R}affected/#d=${E(me)}">${T("पूरा विवरण", "Full details")} →</a></p></div>`; } }
    const near = cat !== "all" ? "" : me ? `<div class="hmnear${myN ? " hot" : ""}"><p class="hmnk">${PIN}${T("मेरो नजिक", "Near me")} · <b>${mnm}</b></p>
        <p class="hmnv">${myN ? T(`${N(myN)} सक्रिय आधिकारिक सूचना`, `${myN} active official alert${myN === 1 ? "" : "s"}`) : T("नाम लिएको सक्रिय आधिकारिक सूचना छैन", "No active official alert names it")}</p>
        <p class="hmns">${myN ? "" : T("यसको अर्थ खतरा छैन भन्ने होइन। ", "This is not an all clear. ")}${wide ? "" : T(`छेउका जिल्लामा: ${N(nearN)}`, `In districts next to you: ${nearN}`)}</p>
        ${affHtml}<p class="hmnb"><button type="button" class="hmnbtn2" id="hmaffb" aria-pressed="${affOpen}" aria-expanded="${affOpen}">${T("के म प्रभावित छु?", "Am I affected?")}</button><a class="hmnbtn2" href="${R}route/">${T("मार्ग जाँच", "Route check")}</a><button type="button" class="hmnbtn2" id="hmwide" aria-pressed="${wide}">${wide ? T("मेरो नजिक देखाउनुहोस्", "Zoom to near me") : T("पूरै नेपाल", "All Nepal")}</button><button type="button" class="hmnbtn2" id="hmchg">${T("जिल्ला फेर्नुहोस्", "Change")}</button></p></div>`
      : `<div class="hmnear"><p class="hmnk">${PIN}${T("मेरो नजिक", "Near me")}</p><p class="hmnv">${T("आफ्नो जिल्ला छान्नुहोस्", "Choose your district")}</p><p class="hmns">${T("नक्सा हजुरको जिल्ला र छेउका जिल्लामा खुल्छ।", "The map then opens on your district and the ones next to it.")}</p><p class="hmnb"><button type="button" class="hmnbtn2 main" id="hmloc">${T("मेरो स्थान प्रयोग गर्नुहोस्", "Use my location")}</button><button type="button" class="hmnbtn2" id="hmchg">${T("जिल्ला छान्नुहोस्", "Choose district")}</button></p><p class="hmns">${T("स्थान यही उपकरणमा मात्र जाँचिन्छ, कतै पठाइँदैन।", "Your location is checked on this device only and never sent anywhere.")}</p></div>`;
    /* the reader can drag and zoom the map; their view is kept until they reset it or change district */
    { const bv = vb.split(" ").map(Number); cur = view || { x: bv[0], y: bv[1], w: bv[2], h: bv[3] }; vb = `${cur.x.toFixed(1)} ${cur.y.toFixed(1)} ${cur.w.toFixed(1)} ${cur.h.toFixed(1)}`; }
    box.style.setProperty("--hz", (cur.w / W * 1.6).toFixed(3));
    box.classList.toggle("hmzoomed", cur.w < W * 0.8);
    box.innerHTML = `${head}${cat === "all" ? status : none}${slider}<div class="hmgrid"><div class="hmmain">${near}<div class="hmw"><svg viewBox="${vb}" preserveAspectRatio="xMidYMid meet" class="hmsvg"><g class="hmland">${dist}</g>${ic.join("")}${lab}</svg><div class="hmzc" role="group" aria-label="${E(T("नक्सा नियन्त्रण", "Map controls"))}"><button type="button" data-z="in" aria-label="${E(T("ठूलो पार्नुहोस्", "Zoom in"))}">+</button><button type="button" data-z="out" aria-label="${E(T("सानो पार्नुहोस्", "Zoom out"))}">−</button><button type="button" data-z="reset" aria-label="${E(T("सुरुको दृश्य", "Reset view"))}"${view ? "" : " disabled"}>⟲</button></div><p class="hmdrag" aria-hidden="true">${T("तान्नुहोस् · चिमोटेर ठूलो पार्नुहोस्", "Drag to move · pinch or use + − to zoom")}</p></div>${leg}</div>
      <aside class="hmside" aria-label="${E(T("अहिलेको सारांश", "Right now"))}"><h3>${T("अहिले", "Right now")}</h3>${cat === "all" ? nowlist + (named.length ? `<h3>${T("सूचना भएका जिल्ला", "Districts with alerts")}</h3>${dlist}` : "") : stats + `<h3>${T("सूचना भएका जिल्ला", "Districts with alerts")}</h3>${dlist}`}<div class="hmsheet" id="hmsheet" aria-live="polite">${sel ? sheet(sel, L) : ""}</div></aside></div>${cxtxt}${note}
      ${nat.length ? `<details class="hmnat"${cat === "weather" ? " open" : ""}><summary>${T("देशव्यापी आधिकारिक सूचना", "Nationwide official notices")}: ${[...new Set(nat.map((x) => x.ag))].map((a) => `${E(a)} ${N(nat.filter((x) => x.ag === a).length)}`).join(" · ")}</summary>${list(nat)}</details>` : ""}
`;
    bind();
  }
  function list(xs) { return `<ul class="hml">${xs.sort((a, b) => (RK[b.sev] || 0) - (RK[a.sev] || 0)).map((x) => `<li>${G.sevChip(x.sev)} ${G.trustChip("Official")} ${x.href ? `<a href="${x.href}">${E(x.head)}</a>` : E(x.head)}<br><span class="meta">${T("स्रोत", "Source")}: <a href="${E(x.web)}" target="_blank" rel="noopener">${E(x.ag)}</a> · ${G.npt(x.sent)}</span></li>`).join("")}</ul>`; }
  function sheet(c, L) {
    const f = S.dg.features.find((x) => x.properties.code === c), xs = L.filter((x) => x.ds.includes(c)), nat = L.filter((x) => !x.ds.length);
    const ags = [...new Set(xs.map((x) => x.ag))];
    return `<div class="hmsh"><div class="hmshh"><b>${E(T(f.properties.ne, f.properties.en))}</b><button type="button" class="hmx" aria-label="${T("बन्द गर्नुहोस्", "Close")}">×</button></div>
      ${xs.length ? ags.map((a) => `<p class="hmag">${E(a)} <span class="meta">(${N(xs.filter((x) => x.ag === a).length)})</span></p>${list(xs.filter((x) => x.ag === a))}`).join("") : `<p class="meta">${T("यो जिल्लालाई नाम लिएर सक्रिय आधिकारिक सूचना छैन।", "No active official alert names this district.")}</p>`}
      ${nat.length ? `<p class="meta">${T("देशव्यापी सूचना पनि लागू हुन सक्छन्, माथि हेर्नुहोस्।", "Nationwide notices above also cover this district.")}</p>` : ""}
      <p><a href="${R}affected/#d=${E(c)}">${T("यो जिल्लाको पूरा विवरण", "Full district view")} →</a></p></div>`;
  }
  function bind() {
    box.querySelectorAll(".hmcats button").forEach((b) => (b.onclick = () => { cat = b.dataset.k; draw(); }));
    box.querySelectorAll(".hmday button").forEach((b) => (b.onclick = () => { day = b.dataset.d; draw(); }));
    const pick = (c) => { sel = sel === c ? null : c; draw(); const sh = box.querySelector("#hmsheet"); if (sel && sh && sh.getBoundingClientRect().top > innerHeight - 80) sh.scrollIntoView({ behavior: "smooth", block: "nearest" }); };
    box.querySelectorAll(".hmdl button").forEach((b) => (b.onclick = () => pick(b.dataset.c)));
    box.querySelectorAll(".hmd").forEach((p) => { p.onclick = () => pick(p.dataset.c); p.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(p.dataset.c); } }; });
    const x = box.querySelector(".hmx"); if (x) x.onclick = () => { sel = null; draw(); };
    const wd = box.querySelector("#hmwide"); if (wd) wd.onclick = () => { wide = !wide; view = null; draw(); };
    /* drag to pan, pinch or buttons to zoom. The viewBox is changed in place, so nothing is redrawn while moving. */
    const svg = box.querySelector(".hmsvg");
    if (svg && cur) { const ar = W / H, clampV = (v) => { v.w = Math.max(W / 10, Math.min(W, v.w)); v.h = v.w / ar; v.x = Math.max(-v.w * 0.25, Math.min(W - v.w * 0.75, v.x)); v.y = Math.max(-v.h * 0.25, Math.min(H - v.h * 0.75, v.y)); return v; };
      const apply = (v) => { view = cur = clampV(v); svg.setAttribute("viewBox", `${cur.x.toFixed(1)} ${cur.y.toFixed(1)} ${cur.w.toFixed(1)} ${cur.h.toFixed(1)}`); box.style.setProperty("--hz", (cur.w / W * 1.6).toFixed(3)); box.classList.toggle("hmzoomed", cur.w < W * 0.8); const rb = box.querySelector('.hmzc [data-z="reset"]'); if (rb) rb.disabled = false; const hd = box.querySelector(".hmdrag"); if (hd) hd.classList.add("gone"); };
      const upp = () => { const r = svg.getBoundingClientRect(); return Math.max(cur.w / r.width, cur.h / r.height); };
      const zoomAt = (f, px, py) => { const r = svg.getBoundingClientRect(), k = upp(), ox = (r.width - cur.w / k) / 2, oy = (r.height - cur.h / k) / 2, ux = cur.x + (px - r.left - ox) * k, uy = cur.y + (py - r.top - oy) * k, nw = Math.max(W / 10, Math.min(W, cur.w * f)), g = nw / cur.w; apply({ x: ux - (ux - cur.x) * g, y: uy - (uy - cur.y) * g, w: nw, h: nw / ar }); };
      const pts = new Map(); let moved = false, start = null, pinch = 0;
      svg.onpointerdown = (e) => { pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) { moved = false; start = { x: e.clientX, y: e.clientY, vx: cur.x, vy: cur.y }; } else if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); moved = true; } };
      svg.onpointermove = (e) => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
        if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch && d) { zoomAt(pinch / d, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pinch = d; } return; }
        if (!start) return; const dx = e.clientX - start.x, dy = e.clientY - start.y; if (!moved && Math.hypot(dx, dy) < 6) return;
        if (!moved) { moved = true; try { svg.setPointerCapture(e.pointerId); } catch (er) {} svg.classList.add("grab"); }
        const k = upp(); apply({ x: start.vx - dx * k, y: start.vy - dy * k, w: cur.w, h: cur.h }); };
      const end = (e) => { pts.delete(e.pointerId); if (pts.size < 2) pinch = 0; if (!pts.size) { start = null; svg.classList.remove("grab"); } else if (pts.size === 1) { const [p] = [...pts.values()]; start = { x: p[0], y: p[1], vx: cur.x, vy: cur.y }; } };
      svg.onpointerup = end; svg.onpointercancel = end;
      svg.addEventListener("click", (e) => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
      svg.addEventListener("wheel", (e) => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); zoomAt(e.deltaY > 0 ? 1.15 : 1 / 1.15, e.clientX, e.clientY); }, { passive: false });
      box.querySelectorAll(".hmzc button").forEach((b) => (b.onclick = () => { if (b.dataset.z === "reset") { view = null; draw(); return; } const r = svg.getBoundingClientRect(); zoomAt(b.dataset.z === "in" ? 1 / 1.4 : 1.4, r.left + r.width / 2, r.top + r.height / 2); })); }
    const ab = box.querySelector("#hmaffb"); if (ab) ab.onclick = () => { affOpen = !affOpen; draw(); if (affOpen && !affD && G.affect) G.affect.load().then((d) => { affD = d; draw(); }).catch(() => { affOpen = false; location.href = R + "affected/"; }); };
    const lc = box.querySelector("#hmloc"); if (lc) lc.onclick = () => { if (G.district && G.district.open) G.district.open(() => { wide = false; draw(); }).then(() => { const b = document.querySelector(".dloc"); if (b) b.click(); }); };
    const ch = box.querySelector("#hmchg"); if (ch) ch.onclick = () => { if (G.district && G.district.open) G.district.open(() => { wide = false; draw(); }); };
  }
})();
