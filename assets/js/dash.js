/* Dashboards first: a compact visual summary at the top of each page, details below.
   Built only from data already published in data/*.json. Counts are never summed across agencies:
   each agency gets its own row. Every block shows its source link and source time.
   Height is reserved before data arrives (CLS); bars draw in once on scroll; reduced motion draws at once. */
(function () {
  const G = window.Gati; if (!G) return;
  const PAGE = document.body.dataset.page || "", R = G.root, E = G.esc;
  const L = (ne, en) => (G.lang === "ne" ? ne : en), N = (n) => G.num(String(n));
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const AG = [["hydrology.gov.np", "https://www.dhm.gov.np/"], ["ndrrma.gov.np", "https://ndrrma.gov.np/"], ["neoc.moha.gov.np", "http://drrportal.gov.np/"], ["nepalpolice.gov.np", "https://www.nepalpolice.gov.np/notices/"], ["bipadportal.gov.np", "https://bipadportal.gov.np/"], ["seismonepal.gov.np", "https://seismonepal.gov.np/ne"], ["earthquake.usgs.gov", "https://earthquake.usgs.gov/"]];
  const agName = (s) => G.agencyOf({ sender: s });
  const SEVS = G.SEVORDER, sevL = (s) => L(G.SEV[s][0], G.SEV[s][1]);
  /* reserved heights (px) per page at 390 / wide; content is laid out to fit inside */
  const CFG = {
    alerts: { h: [330, 200], b: ["trust"] } /* the 7-day agency grid above replaces the agency bars */,
    earthquakes: { h: [498, 302], b: ["quakes"] },
    roads: { h: null, b: ["roadmap", "fuel"] } /* reserved in gati.css per width and language */,
    sources: { h: [285, 206], b: ["health"] },
    contacts: { h: [169, 155], b: ["contacts"] },
    map: { h: [467, 313], b: ["agency"] },
    log: { h: [202, 165], b: ["log"] },
  };
  const C = CFG[PAGE]; if (!C) return;
  const main = document.getElementById("main"); if (!main) return;
  const pre = document.getElementById("gdash"), box = pre || document.createElement("section"); box.className = "gdash"; box.id = "gdash";
  box.setAttribute("aria-label", "सारांश · Summary");
  const wide = () => matchMedia("(min-width:760px)").matches;
  const reserve = () => { if (C.h) box.style.minHeight = (wide() ? C.h[1] : C.h[0]) + "px"; };
  reserve();
  let anchor = pre ? null : C.at ? main.querySelector(C.at) : main.querySelector("h1"); if (anchor && anchor.closest(".phd")) anchor = anchor.closest(".phd");   /* the summary goes under the page header, not inside it */
  const spot = C.at && document.querySelector(C.at);
  if (pre) {} else if (spot) spot.before(box); else if (anchor) { let n = anchor.nextElementSibling; while (n && n.matches("p.lead,p.hsub")) { anchor = n; n = n.nextElementSibling; } anchor.after(box); } else main.prepend(box);

  const src = (links, t) => `<p class="gdsrc">${L("स्रोत", "Source")}: ${links.map(([u, n]) => `<a href="${E(u)}" rel="noopener" target="_blank">${E(n)}</a>`).join(", ")}${t ? ` · <span class="gdtime">${E(t)}</span>` : ""}</p>`;
  const card = (title, body, links, t, cls) => `<div class="gdc ${cls || ""}"><h2 class="gdh">${title}</h2>${body}${src(links, t)}</div>`;
  const bar = (v, max, color, label) => `<span class="gdbar" role="img" aria-label="${E(label)}"><i style="--w:${max ? Math.max(2, (100 * v) / max) : 0}%;--c:${color}"></i></span>`;
  const tile = (n, lab, color) => `<div class="gdt"><b style="${color ? `--c:${color}` : ""}">${N(n)}</b><span>${lab}</span></div>`;

  /* ---------- blocks ---------- */
  const B = {};
  B.agency = (D) => { const A = D.alerts.alerts || [], now = Date.now(), wk = PAGE === "home";
    const pool = A.filter((a) => (wk ? now - new Date(a.sent) < 7 * 864e5 : true));
    const max = Math.max(1, ...AG.map(([s]) => pool.filter((a) => a.sender === s).length));
    const rows = AG.map(([s, u]) => { const mine = pool.filter((a) => a.sender === s), act = mine.filter((a) => !a.expired).length;
      const seg = SEVS.map((v) => [v, mine.filter((a) => a.severity === v).length]).filter((x) => x[1]);
      const last = mine.map((a) => a.sent).sort().pop();
      return `<li><a class="gdag" href="${E(u)}" rel="noopener" target="_blank">${E(agName(s))}</a><span class="gdstack" role="img" aria-label="${E(agName(s) + ": " + seg.map(([v, n]) => sevL(v) + " " + N(n)).join(", "))}" style="--w:${(100 * mine.length) / max}%">${seg.map(([v, n]) => `<i style="flex:${n};--c:${G.SEVCOLOR[v]}" title="${E(sevL(v))} ${N(n)}"></i>`).join("")}</span><span class="gdn">${N(mine.length)}${act ? ` <small>${L("चालु", "active")} ${N(act)}</small>` : ""}</span><span class="gdlast">${last ? G.ago(last) : L("छैन", "none")}</span></li>`; }).join("");
    const legend = `<p class="gdleg">${SEVS.map((v) => `<span><i style="--c:${G.SEVCOLOR[v]}"></i>${sevL(v)}</span>`).join("")}</p>`;
    return card(wk ? L("पछिल्लो ७ दिन: निकाय अनुसार, खतराको तह", "Last 7 days by agency and CAP severity") : L("निकाय अनुसार सूचना, खतराको तह", "Alerts by agency and CAP severity"),
      legend + `<ul class="gdrows">${rows}</ul><p class="gdnote">${L("हरेक निकाय छुट्टाछुट्टै देखाइएको छ; जोडिएको छैन।", "Each agency is shown on its own; counts are not added together.")}</p>`,
      [[R + "data/alerts.json", "alerts.json (CAP 1.2)"]], L("अद्यावधिक", "Updated") + " " + G.npt(D.alerts.generated), "gdwide"); };
  B.trust = (D) => { const A = D.alerts.alerts || [], T = ["Official", "Reported", "Verified", "Corrected"];
    const rows = AG.map(([s]) => { const m = A.filter((a) => a.sender === s); if (!m.length) return "";
      return `<div class="gdtr"><b>${E(agName(s))}</b>${T.map((t) => { const n = m.filter((a) => (a.state || a.trust) === t).length; return n ? `<span>${G.trustChip(t)} ${N(n)}</span>` : ""; }).join("")}</div>`; }).join("");
    return card(L("भरोसा चिह्न, निकाय अनुसार", "Trust labels by agency"), `<div class="gdtrs">${rows}</div>`, [[R + "about/#trust", L("भरोसा चिह्नको अर्थ", "What the labels mean")]], L("अद्यावधिक", "Updated") + " " + G.npt(D.alerts.generated)); };
  B.quakes = (D) => { const A = (D.alerts.alerts || []).filter((a) => a.hazard === "earthquake");
    const per = [["seismonepal.gov.np", "https://seismonepal.gov.np/ne"], ["earthquake.usgs.gov", "https://earthquake.usgs.gov/"]].map(([s, u]) => {
      const m = A.filter((a) => a.sender === s).map((a) => ({ t: a.sent, m: parseFloat(String(((a.info.en || a.info.ne).params || {})["gati:magnitude"] || "").replace(/^M\s*/i, "")) || 0, id: a.identifier })).sort((x, y) => x.t.localeCompare(y.t));
      const mx = 7, w = 100 / Math.max(1, m.length);
      const svg = `<svg class="gdspark" viewBox="0 0 100 40" preserveAspectRatio="none" role="img" aria-label="${E(agName(s) + ": " + m.map((q) => N(q.m)).join(", "))}">${m.map((q, i) => `<rect class="gdgrow" x="${i * w + w * 0.2}" width="${w * 0.6}" y="${40 - (40 * q.m) / mx}" height="${(40 * q.m) / mx}" style="--c:var(--gdblue)"><title>${E(N(q.m))}</title></rect>`).join("")}</svg>`;
      const top = m.reduce((a, q) => (q.m > a ? q.m : a), 0), last = m[m.length - 1];
      return `<div class="gdq"><a class="gdag" href="${u}" rel="noopener" target="_blank">${E(agName(s))}</a><div class="gdtiles">${tile(m.length, L("घटना", "events"))}${tile(top.toFixed(1), L("ठूलो म्याग्निच्युड", "largest magnitude"))}</div>${svg}<span class="gdlast">${last ? L("पछिल्लो", "Latest") + " " + G.npt(last.t) : ""}</span></div>`; }).join("");
    return card(L("भूकम्प, निकाय अनुसार छुट्टै", "Earthquakes, each agency separately"), `<div class="gdcols">${per}</div><p class="gdnote">${L("NSC र USGS ले उही भूकम्प दुवैतिर दिन सक्छन्; जोडिएको छैन।", "NSC and USGS may list the same quake; they are not added together.")}</p>`, [[R + "data/alerts.json", "alerts.json"]], L("अद्यावधिक", "Updated") + " " + G.npt(D.alerts.generated), "gdwide"); };
  /* Roads drawn as roads: one asphalt strip per highway (NH number from DoR NAVIGATE refs in roads.json), each block one route section coloured by its own status. */
  B.roads = (D) => { const RD = D.roads, rs = RD.routes || [], grp = new Map();
    const paren = (r) => { const m = /\(([^()]+)\)/.exec(L(r.name_ne, r.name_en)); return m ? m[1] : ""; };
    rs.forEach((r) => { const ref = ((r.navigate || {}).refs || [])[0], k = ref || (/^hq-/.test(r.id) ? "~hq" : "~oth"); if (!grp.has(k)) grp.set(k, []); grp.get(k).push(r); });
    const ord = { open: 0, oneway: 1, blocked: 2, none: 3 };
    const rows = [...grp.entries()].sort((a, b) => (a[0][0] === "~") - (b[0][0] === "~") || (a[0] === "~hq") - (b[0] === "~hq") || b[1].length - a[1].length).map(([k, list], i) => {
      const nh = k[0] !== "~", name = nh ? (list.map(paren).find(Boolean) || L(list[0].name_ne, list[0].name_en)) : k === "~hq" ? L("जिल्ला सदरमुकाम सडक", "District HQ roads") : L("अन्य राजमार्ग", "Other highways");
      const segs = (nh ? list : [...list].sort((a, b) => ord[a.status] - ord[b.status])).map((r) => ({ st: r.status in ord ? r.status : "none", t: L(r.name_ne, r.name_en) + ": " + L(...(G.ROADST[r.status] || G.ROADST.none)) }));
      const cnt = {}; segs.forEach((x) => (cnt[x.st] = (cnt[x.st] || 0) + 1));
      const aria = name + ": " + Object.keys(cnt).map((x) => L(...G.ROADST[x]) + " " + N(cnt[x])).join(", ");
      return `<li class="rdrow"><span class="rdname">${nh ? `<b class="rdnh">${E(N(k))}</b>` : ""}<span>${E(name)}</span></span>${G.roadStrip(segs, aria, i)}<span class="rdn">${N(list.length)}</span></li>`; }).join("");
    const c = {}; rs.forEach((r) => (c[r.status] = (c[r.status] || 0) + 1));
    const srcs = Object.values(RD.sources || {}).map((s) => [s.u, L(s.ne, s.en)]);
    void rows; void c;
    return card(L("राजमार्ग नजिकबाट हेर्नुहोस्", "See a highway up close"), `<div class="hwdrive" data-hwdrive></div>`,
      srcs, L(RD.as_of_ne, RD.as_of_en), "gdroads gdfull"); };
  /* Road status at a glance: how many route sections are in each official state */
  B.roadstat = (D) => { const rs = D.roads.routes || [], c = {}; rs.forEach((r) => { const k = r.status in G.ROADST ? r.status : "none"; c[k] = (c[k] || 0) + 1; });
    const COL = { open: "#16a34a", oneway: "#f59e0b", blocked: "#dc2626", none: "#86D8A0" }, tot = rs.length || 1, names = (k) => rs.filter((r) => r.status === k).map((r) => L(r.name_ne, r.name_en)), KS = ["blocked", "oneway", "open", "none"];
    const t = (k) => `<div class="rst rst-${k}" style="--c:${COL[k]}"><b>${N(c[k] || 0)}</b><span>${L(...G.ROADST[k])}</span>${(k === "blocked" || k === "oneway") && c[k] ? `<small>${E(names(k).slice(0, 2).join("; "))}${c[k] > 2 ? " +" + N(c[k] - 2) : ""}</small>` : ""}</div>`;
    return `<div class="gdc gdfull rstc"><div class="rsts">${KS.map(t).join("")}</div>
      <div class="rstbar" role="img" aria-label="${E(KS.map((k) => L(...G.ROADST[k]) + " " + N(c[k] || 0)).join(", "))}">${KS.map((k) => (c[k] ? `<i style="width:${(c[k] / tot * 100).toFixed(2)}%;background:${COL[k]}"></i>` : "")).join("")}</div>
      <p class="gdnote">${L(`गतिको सडक तथ्याङ्कका ${N(rs.length)} मार्ग खण्ड। "पुष्टि छैन" भनेको आधिकारिक स्थिति नआएको हो, खुला भनिएको होइन।`, `${rs.length} route sections in Gati's road data. "Not confirmed" means no official status has been published, not that the road is open.`)} · ${L(D.roads.as_of_ne, D.roads.as_of_en)}</p></div>`; };
  /* Fuel prices as NOC publishes them; the trip-cost calculator sits lower on the same page */
  B.fuel = (D) => { const F = D.fuel; if (!F || !F.groups) return ""; const g0 = F.groups[0], day = G.npt(F.effective + "T00:00:00" + G.tzIso).split(" · ")[0];
    const big = (k, ne, en) => `<div class="fpt"><span>${L(ne, en)}</span><b>${L("रु.", "Rs")} ${N(g0.price[k].toFixed(g0.price[k] % 1 ? 1 : 0))}</b><small>${L("प्रति लिटर", "per litre")}</small></div>`;
    return card(L("इन्धन मूल्य", "Fuel prices"), `<p class="fpsrc">${G.trustChip("Official")} <span class="meta">${E(L(F.source_ne, F.source_en))} · ${L("लागू", "effective")} ${day}</span></p>
      <div class="fpts">${big("petrol", "पेट्रोल", "Petrol")}${big("diesel", "डिजेल", "Diesel")}</div><p class="fpwhere">${E(g0.depots.map((d) => L(d.ne, d.en)).join(", "))}</p>
      <ul class="fpl">${F.groups.slice(1).map((g) => `<li><span>${E(g.depots.map((d) => L(d.ne, d.en)).join(", "))}</span><b>${N(g.price.petrol)} / ${N(g.price.diesel)}</b></li>`).join("")}</ul>
      <p class="gdnote">${L("NOC ले प्रकाशित गरेअनुसार; पम्पमा थोरै फरक पर्न सक्छ।", "As published by NOC; the pump price can differ slightly.")}${F.reachable ? "" : " " + L("NOC को साइट पछिल्लो पटक खुलेन।", "NOC's site was unreachable at the last check.")}</p>
      <p class="fpact"><a class="btn" href="#fuel">${L("यात्राको इन्धन खर्च निकाल्नुहोस्", "Work out trip fuel cost")} →</a></p>`,
      [[F.url, L(F.source_ne, F.source_en)]], L("गतिले जाँचेको", "Checked by Gati") + " " + G.npt(F.checked), "gdfuel"); };
  /* Small road network map (SVG, no tiles, no Leaflet): same geometry and palette as the Map page; tap opens the full map. */
  B.roadmap = (D) => { const RD = D.roads, RG = D.rgeo; if (!RG) return ""; const st = Object.fromEntries((RD.routes || []).map((r) => [r.id, r.status]));
    const X0 = 80.0, X1 = 88.25, Y0 = 26.3, Y1 = 30.5, K = Math.cos((28.2 * Math.PI) / 180), W = 600, H = Math.round((W * (Y1 - Y0)) / ((X1 - X0) * K));
    const pt = ([x, y]) => ((x - X0) * W / (X1 - X0)).toFixed(1) + " " + ((Y1 - y) * H / (Y1 - Y0)).toFixed(1);
    const line = (c) => "M" + c.map(pt).join("L");
    const ring = (g) => (g.type === "Polygon" ? [g.coordinates] : g.type === "MultiPolygon" ? g.coordinates : []).map((p) => p.map((r) => line(r) + "Z").join("")).join("");
    const prov = D.prov ? `<path class="rmprov" d="${D.prov.features.map((f) => ring(f.geometry)).join("")}"/>` : "";
    const ord = { none: 0, open: 1, oneway: 2, blocked: 3 }, fs = [...RG.features].sort((a, b) => (ord[st[a.properties.id]] ?? 0) - (ord[st[b.properties.id]] ?? 0));
    const roads = fs.map((f) => { const g = f.geometry, k = st[f.properties.id] || "none", d = (g.type === "LineString" ? [g.coordinates] : g.coordinates).map(line).join("");
      return `<path class="rmr rm-${k}" d="${d}"/>`; }).join("");
    const c = {}; (RD.routes || []).forEach((r) => (c[r.status] = (c[r.status] || 0) + 1));
    return card(L("सडक सञ्जाल नक्सा", "Road network map"), G.roadLegend(c) + `<a class="rmap" href="${R}map/" aria-label="${E(L("पूरा नक्सा खोल्नुहोस्", "Open the full map"))}"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${E(L("मुख्य सडकहरू, अवस्थाअनुसार रङ", "Main roads coloured by status"))}">${prov}<g class="rmroads">${roads}</g></svg><span class="rmgo">${L("पूरा नक्सा खोल्नुहोस्", "Open full map")} →</span></a>`,
      [[R + "data/geo/roads.geojson", "roads.geojson"]], L(RD.as_of_ne, RD.as_of_en), "gdrmap"); };
  B.rivers = (D) => { const RV = D.rivers, g = RV.gauges || [];
    const rows = g.map((x) => { const mx = x.danger * 1.1, st = x.level >= x.danger ? ["#D93025", L("खतरा", "Danger")] : x.level >= x.warning ? ["#F28C1E", L("चेतावनी", "Warning")] : ["var(--gdok)", L("सामान्य", "Normal")];
      return `<li><span class="gdag">${E(L(x.ne, x.en))}</span><span class="gdgauge" role="img" aria-label="${E(L(x.ne, x.en) + ": " + N(x.level) + " m, " + st[1])}">${bar(x.level, mx, st[0], "")}<em style="left:${(100 * x.warning) / mx}%" title="${L("चेतावनी", "Warning")}"></em><em class="d" style="left:${(100 * x.danger) / mx}%" title="${L("खतरा", "Danger")}"></em></span><span class="gdn">${N(x.level)} ${L("मि", "m")} <small>${st[1]}</small></span></li>`; }).join("");
    return card(L("गेज सतह: चेतावनी र खतराको रेखासँग", "Gauge level against warning and danger lines"), `<ul class="gdrows gdriv">${rows}</ul><p class="gdleg"><span><i class="ln"></i>${L("चेतावनी रेखा", "Warning line")}</span><span><i class="ln d"></i>${L("खतरा रेखा", "Danger line")}</span></p>`, [[RV.url, L("जल तथा मौसम विज्ञान विभाग (DHM)", "DHM")]], L(RV.as_of_ne, RV.as_of_en)); };
  B.wx5 = (D) => { const b = (D.weather || {}).bulletin5; if (!b) return "";
    const COL = { green: "var(--gdok)", yellow: "#F2C94C", orange: "#F28C1E", red: "#D93025" }, LV = { green: ["सामान्य", "No warning"], yellow: ["पहेँलो", "Yellow"], orange: ["सुन्तले", "Orange"], red: ["रातो", "Red"] };
    return card(L("५ दिनको चेतावनी तह", "5-day warning level"), `<ol class="gd5">${b.days.map((d) => `<li style="--c:${COL[d.level] || "#8F9BB3"}" title="${E(L(d.ne, d.en))}"><i></i><b>${E(G.bsDay ? G.bsDay(d) : d.ad)}</b><span>${E(L((LV[d.level] || [d.level, d.level])[0], (LV[d.level] || [d.level, d.level])[1]))}</span></li>`).join("")}</ol>`,
      [[b.url, L("जल तथा मौसम विज्ञान विभाग (DHM)", "DHM")]], L("जारी", "Issued") + " " + G.npt(b.issued)); };
  B.air = (D) => { const h = ((D.health || {}).sources || {})["doe-air"]; if (!h) return "";
    return card(L("हावाको गुणस्तर", "Air quality"), `<div class="gdtiles"><div class="gdt gdt-wide"><b style="--c:var(--slate)">${L("छैन", "n/a")}</b><span>${L("AQI अंक अहिले उपलब्ध छैन (स्रोत नखुलेको)", "No AQI reading right now (source unreachable)")}</span></div></div>`, [["https://pollution.gov.np/portal/", L("वातावरण विभाग", "Department of Environment")]], h.lastChecked ? L("जाँचिएको", "Checked") + " " + G.npt(h.lastChecked) : ""); };
  B.health = (D) => { const S = D.sources || [], H = (D.health || {}).sources || {}, K = [["ok", "चालु", "Working", "var(--gdok)"], ["stale", "पुरानो", "Stale", "#F28C1E"], ["down", "नखुलेको", "Unreachable", "#D93025"], ["live", "प्रत्यक्ष", "Live", "#1a73e8"], ["link", "लिङ्क मात्र", "Link only", "#8F9BB3"], ["nofeed", "फिड छैन", "No feed", "#B0B8C8"], ["planned", "योजनामा", "Planned", "#8F9BB3"], ["listed", "सूची", "Listed", "#8F9BB3"]];
    const st = S.map((s) => [s, G.srcStatus(s, H[s.id])]);
    return card(L("स्रोतको अवस्था", "Source health"), `<div class="gdtiles">${K.map(([k, ne, en, c]) => tile(st.filter((x) => x[1] === k).length, L(ne, en), c)).join("")}</div><ul class="gddots">${st.map(([s, k]) => `<li title="${E(L(s.agency.ne, s.agency.en))}" style="--c:${K.find((x) => x[0] === k)[3]}"><i></i>${E(s.id)}</li>`).join("")}</ul>`,
      [[R + "data/source-health.json", "source-health.json"]], D.health && D.health.checkedAt ? L("जाँचिएको", "Checked") + " " + G.npt(D.health.checkedAt) : ""); };
  B.contacts = (D) => { const c = D.contacts || {}, d = Object.keys(c.districts || {}).length;
    return card(L("आपतकालीन नम्बर", "Emergency numbers"), `<div class="gdtiles">${tile((c.national || []).length, L("राष्ट्रिय नम्बर", "national numbers"))}${tile(d, L("जिल्लाका नम्बर भएका जिल्ला", "districts with local numbers"))}</div>`,
      [[R + "data/contacts.json", "contacts.json"]], c.checked ? L("जाँचिएको", "Checked") + " " + E(c.checked) : ""); };
  B.log = (D) => { const A = D.alerts.alerts || [], now = Date.now(), days = 30, sp = Array.from({ length: days }, (_, i) => A.filter((a) => { const age = Math.floor((now - new Date(a.sent)) / 864e5); return age === days - 1 - i; }).length);
    const mx = Math.max(1, ...sp);
    return card(L("पछिल्लो ३० दिनमा प्रकाशित CAP सन्देश (दिन अनुसार)", "CAP messages published per day, last 30 days"), `<svg class="gdspark" viewBox="0 0 ${days} 20" preserveAspectRatio="none" role="img" aria-label="${E(L("दैनिक संख्या", "Daily counts") + ": " + sp.map(N).join(", "))}">${sp.map((n, i) => `<rect class="gdgrow" x="${i + 0.15}" width=".7" y="${20 - (20 * n) / mx}" height="${(20 * n) / mx}" style="--c:var(--gdblue)"><title>${N(n)}</title></rect>`).join("")}</svg><p class="gdnote">${L("सबै निकायका सन्देशको समयरेखा; निकाय अनुसार संख्या सूचना पृष्ठमा।", "A timeline of messages; per-agency counts are on the Alerts page.")} <a href="${R}alerts/">${L("सूचना", "Alerts")}</a></p>`,
      [[R + "data/alerts.json", "alerts.json"]], L("अद्यावधिक", "Updated") + " " + G.npt(D.alerts.generated), "gdwide"); };

  /* ---------- load, draw, animate ---------- */
  const need = new Set(); C.b.forEach((b) => ({ agency: ["alerts"], trust: ["alerts"], quakes: ["alerts"], log: ["alerts"], roads: ["roads"], roadstat: ["roads"], fuel: ["fuel"], roadmap: ["roads", "rgeo", "prov"], rivers: ["rivers"], wx5: ["weather"], air: ["health"], health: ["sources", "health"], contacts: ["contacts"] }[b] || []).forEach((x) => need.add(x)));
  const FILE = { alerts: "data/alerts.json", roads: "data/roads.json", rivers: "data/rivers.json", weather: "data/weather.json", sources: "data/sources.json", health: "data/source-health.json", contacts: "data/contacts.json", rgeo: "data/geo/roads.geojson", fuel: "data/fuel.json", prov: "data/geo/provinces.geojson" };
  const D = {};
  let io = null, drawn = false;
  function anim() { if (drawn || reduce || !("IntersectionObserver" in window)) { box.classList.add("gdin"); return; }
    io = io || new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { drawn = true; box.classList.add("gdin"); io.disconnect(); } }), { threshold: 0.15 }); io.observe(box); }
  function draw() { try { box.innerHTML = `<div class="gdgrid gd-${PAGE}">${C.b.map((b) => { try { return B[b](D); } catch (e) { return ""; } }).join("")}</div>`; } catch (e) { box.innerHTML = ""; }
    if (drawn || reduce) box.classList.add("gdin"); anim(); }
  Promise.all([...need].map((k) => G.json(FILE[k]).then((v) => (D[k] = v)).catch(() => {}))).then(() => { draw(); G.listeners.push(() => setTimeout(draw, 0)); });
  addEventListener("resize", reserve);
})();
