/* River levels page: the river layout. Gauges run west to east, as the rivers do on the map. Each gauge is drawn as a
   cross-section of its river: the water at the last reading, a dashed line at the warning level and a solid line at the
   danger level, all to one scale per gauge. The numbers are DHM's, unchanged; the drawing is an illustration of them,
   not a survey of the river bed. */
(function () {
  "use strict";
  const G = window.Gati; if (!G) return;
  const T = (ne, en) => (G.lang === "ne" ? ne : en), N = (v) => G.num(String(v)), E = G.esc, R = G.root;
  const X0 = 80.0, X1 = 88.25, Y0 = 26.3, Y1 = 30.5, W = 760, H = Math.round(W * (Y1 - Y0) / ((X1 - X0) * Math.cos(28.2 * Math.PI / 180)));
  const px = (lon, lat) => [((lon - X0) / (X1 - X0)) * W, H - ((lat - Y0) / (Y1 - Y0)) * H];
  const ST = { danger: ["#D93025", "खतरा तहमाथि", "Above danger level"], warning: ["#E07A0C", "चेतावनी तहमाथि", "Above warning level"], below: ["#2B7BD6", "सामान्य", "Normal"] };
  const state = (g) => (g.danger && g.level >= g.danger ? "danger" : g.level >= g.warning ? "warning" : "below");
  const fix = (v) => (Math.round(v * 100) / 100).toString();
  let DG = null, asked = false, uid = 0, mode = "flat", lib3 = null;
  /* the 3D terrain view is a large script, so it is fetched only when someone asks for it */
  const need3d = () => lib3 || (lib3 = new Promise((ok, no) => { if (G.river3d) return ok(); const s = document.createElement("script"); s.src = R + "assets/js/rivers3d.js"; s.onload = ok; s.onerror = no; document.head.appendChild(s); }).catch((e) => { lib3 = null; throw e; }));
  /* one river, cut across: banks, the water, and the two lines it is measured against */
  function section(g, st) { const max = g.danger * 1.18, y = (v) => 132 - Math.max(0, Math.min(1, v / max)) * 108, yl = y(g.level), yw = y(g.warning), yd = y(g.danger), id = "rvx" + (++uid), c = ST[st][0];
    const wave = (yy) => { let d = `M-60 ${yy.toFixed(1)}`; for (let x = -60; x < 420; x += 60) d += ` q15 -5 30 0 t30 0`; return d + ` V140 H-60Z`; };
    return `<svg class="rvsec" viewBox="0 0 320 150" role="img" aria-label="${E(T(g.ne, g.en) + ": " + T(`सतह ${N(fix(g.level))} मि, चेतावनी ${N(fix(g.warning))} मि, खतरा ${N(fix(g.danger))} मि`, `level ${fix(g.level)} m, warning ${fix(g.warning)} m, danger ${fix(g.danger)} m`))}">
      <defs><clipPath id="${id}"><path d="M8 14 L58 132 Q62 138 70 138 H250 Q258 138 262 132 L312 14Z"/></clipPath></defs>
      <path class="rvbank" d="M0 14 H8 L58 132 Q62 138 70 138 H250 Q258 138 262 132 L312 14 H320 V150 H0Z"/>
      <g clip-path="url(#${id})"><rect class="rvair" x="0" y="0" width="320" height="150"/><path class="rvw2" d="${wave(yl + 3)}" style="fill:${c}"/><path class="rvw1" d="${wave(yl)}" style="fill:${c}"/></g>
      <line class="rvln w" x1="14" x2="306" y1="${yw.toFixed(1)}" y2="${yw.toFixed(1)}"/><line class="rvln d" x1="10" x2="310" y1="${yd.toFixed(1)}" y2="${yd.toFixed(1)}"/>
      <text class="rvlt d" x="304" y="${(yd - 5).toFixed(1)}" text-anchor="end">${T("खतरा", "Danger")} ${N(fix(g.danger))} ${T("मि", "m")}</text><text class="rvlt w" x="24" y="${(yw + 13).toFixed(1)}" text-anchor="start">${T("चेतावनी", "Warning")} ${N(fix(g.warning))} ${T("मि", "m")}</text>
      <text class="rvlv" x="160" y="${Math.min(128, yl + 22).toFixed(1)}" text-anchor="middle">${N(fix(g.level))} ${T("मि", "m")}</text></svg>`; }
  function map(gs, geo) { if (!DG || !DG.features) return `<p class="rvwait">${T("नक्सा तयार हुँदै छ…", "Preparing the map…")}</p>`;
    const dpath = (g) => (g.type === "Polygon" ? [g.coordinates] : g.coordinates).map((q) => q[0].filter((_, k) => k % 2 === 0).map((c, k) => (k ? "L" : "M") + px(c[0], c[1]).map((v) => v.toFixed(1)).join(" ")).join("") + "Z").join("");
    const line = (c) => c.map((p, k) => (k ? "L" : "M") + px(p[0], p[1]).map((v) => v.toFixed(1)).join(" ")).join("");
    const K = innerWidth < 560 ? 1.7 : 1;
    const rivers = ((geo && geo.features) || []).map((f) => { const cs = f.geometry.type === "MultiLineString" ? f.geometry.coordinates : [f.geometry.coordinates], d = cs.map(line).join(""), mid = cs[0][Math.floor(cs[0].length * 0.3)], q = px(mid[0], mid[1]);
      return `<path class="rvr" d="${d}" style="stroke-width:${5 * K}"/><path class="rvrf" d="${d}" style="stroke-width:${2 * K}"/><text class="rvrn" x="${(q[0] + 9 * K).toFixed(1)}" y="${(q[1] - 7 * K).toFixed(1)}" style="font-size:${13 * K}px">${E(T(f.properties.ne, f.properties.en))}</text>`; }).join("");
    const dots = gs.map((g, i) => { const q = px(g.ll[1], g.ll[0]).map((v) => v.toFixed(1)), c = ST[state(g)][0]; return `<a href="#rvg${i + 1}" class="rvpin"><title>${E(T(g.ne, g.en))}</title><circle cx="${q[0]}" cy="${q[1]}" r="${24 * K}" class="hitc"/><circle cx="${q[0]}" cy="${q[1]}" r="${12 * K}" style="fill:${c}"/><text x="${q[0]}" y="${q[1]}" dy=".35em" text-anchor="middle" style="font-size:${13 * K}px">${N(i + 1)}</text></a>`; }).join("");
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${E(T("नेपालको नक्सा: मुख्य नदी र मापन केन्द्र", "Map of Nepal: main rivers and the gauges"))}">${DG.features.map((f) => `<path class="rvd" d="${dpath(f.geometry)}"/>`).join("")}${rivers}${dots}</svg>`; }
  /* called by home.js with the readings it has already loaded */
  G.riverBoard = function (el, X) { const rv = X.rv, gs = (rv.gauges || []).filter((g) => Array.isArray(g.ll)).slice().sort((a, b) => a.ll[1] - b.ll[1]);
    if (!DG && !asked) { asked = true; G.json("data/districts.geojson").then((d) => { DG = d; G.riverBoard(el, X); }).catch(() => { DG = {}; }); }
    const n = { danger: 0, warning: 0, below: 0 }; gs.forEach((g) => n[state(g)]++);
    const stale = G.staleChip ? G.staleChip(rv.as_of + "T12:00:00" + G.tzIso) : "";
    el.classList.add("rvboard");
    el.innerHTML = `<div class="rvtop"><div><h2>${T("नदी, पश्चिमदेखि पूर्व", "The rivers, west to east")}</h2><p class="meta">${T("नक्साको अङ्क र तलका कार्डको अङ्क एउटै केन्द्र हो।", "A number on the map is the same gauge as the card with that number.")}</p></div><p class="rvchips">${G.trustChip ? G.trustChip("Official") : ""}${stale}</p></div>
      <p class="rvmode" role="group" aria-label="${T("नक्साको प्रकार", "Map type")}"><button type="button" data-m="flat" aria-pressed="${mode === "flat"}">${T("समतल नक्सा", "Flat map")}</button><button type="button" data-m="3d" aria-pressed="${mode === "3d"}">⛰ ${T("थ्रीडी भूबनोट", "3D terrain")}</button></p>
      <div class="rvmap${mode === "3d" ? " is3d" : ""}"><div class="rvmapin">${mode === "3d" ? "" : map(gs, X.geo)}</div>${mode === "3d" ? `<p class="meta rv3note">${T("उचाइ १.६ गुणा तन्काइएको छ, ताकि पहाड र हिमाल सानो पर्दामा छुट्टिऊन्। दुई औँलाले तान्नुहोस्; ढल्काउन दायाँको कम्पास प्रयोग गर्नुहोस्। यो दृश्यले उचाइको डेटा Amazon को खुला डेटा सर्भरबाट ल्याउँछ। हिमालका चिह्न मोटामोटी स्थानमा छन्।", "Heights are stretched 1.6 times so the hills and the Himalaya stand apart on a small screen. Drag with two fingers; use the compass on the right to tilt. This view fetches elevation data from Amazon's open data server. Peak marks are at approximate positions.")}</p>` : ""}<p class="rvleg"><span><i style="background:#2B7BD6"></i>${T("सामान्य", "Normal")} ${N(n.below)}</span><span><i style="background:#E07A0C"></i>${T("चेतावनी तहमाथि", "Above warning")} ${N(n.warning)}</span><span><i style="background:#D93025"></i>${T("खतरा तहमाथि", "Above danger")} ${N(n.danger)}</span></p></div>
      <ol class="rvlist">${gs.map((g, i) => { const st = state(g), gap = st === "below" ? g.warning - g.level : st === "warning" ? g.danger - g.level : g.level - g.danger, parts = T(g.ne, g.en).split(/ at | · /);
        return `<li id="rvg${i + 1}" class="rvcard ${st}"><div class="rvh"><b class="rvno" style="background:${ST[st][0]}">${N(i + 1)}</b><div><h3>${E(parts[0])}</h3><p>${E(parts[1] || "")}${X.dname(g) ? " · " + E(X.dname(g)) : ""}</p></div><span class="rvst" style="--c:${ST[st][0]}">${T(ST[st][1], ST[st][2])}</span></div>
          ${section(g, st)}
          <p class="rvsay"><b>${N(fix(g.level))} ${T("मि", "m")}</b><span>${st === "below" ? T(`चेतावनी तहभन्दा ${N(fix(gap))} मि तल`, `${fix(gap)} m below the warning level`) : st === "warning" ? T(`खतरा तहभन्दा ${N(fix(gap))} मि तल`, `${fix(gap)} m below the danger level`) : T(`खतरा तहभन्दा ${N(fix(gap))} मि माथि`, `${fix(gap)} m above the danger level`)}</span></p>${X.spark(g)}</li>`; }).join("")}</ol>
      <p class="meta rvfoot">${T("नीलो = पछिल्लो पठनको पानी; थोप्ले रेखा = चेतावनी तह; रातो रेखा = खतरा तह। चित्र हरेक केन्द्रको आफ्नै नापमा कोरिएको हो; नदीको वास्तविक आकार होइन। नक्साका नदी रेखा सरल पारिएका हुन्।", "Blue = the water at the last reading; dashed line = warning level; red line = danger level. Each drawing is to its own gauge's scale; it is not the real shape of the river. River lines on the map are simplified.")} ${T("स्रोत", "Source")}: <a href="${E(rv.url)}" target="_blank" rel="noopener">${E(T(rv.source_ne, rv.source_en))}</a> · ${E(T(rv.as_of_ne, rv.as_of_en))} · <a href="${R}map/">${T("नेपाल अहिलेमा हेर्नुहोस्", "See on Nepal Now")} →</a></p>`;
    el.querySelectorAll(".rvmode button").forEach((b) => b.addEventListener("click", () => { if (b.dataset.m === mode) return; mode = b.dataset.m; if (mode !== "3d" && G.river3dOff) G.river3dOff(); G.riverBoard(el, X); }));
    if (mode === "3d") { const box = el.querySelector(".rvmapin"); box.innerHTML = `<p class="rvwait">${T("थ्रीडी नक्सा खुल्दै छ…", "Opening the 3D map…")}</p>`;
      need3d().then(() => G.river3d(box, { gs, geo: X.geo, dg: DG && DG.features ? DG : null, st: state, col: (g) => ST[state(g)][0], label: (st) => T(ST[st][1], ST[st][2]) })).catch(() => { mode = "flat"; G.riverBoard(el, X); }); } };
})();
