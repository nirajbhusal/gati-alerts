/* Time slider. Replays Gati's own archive (data/alerts.json): for any moment it shows which districts were named in
   an official alert in force, the earthquakes of the 24 hours before it, and the list of what was in force.
   An alert counts as in force from its sent time until it expires or the next message in its chain replaces it.
   Nothing is inferred: a district with no colour only means no alert in Gati's archive named it at that moment. */
(function () {
  const G = window.Gati; if (!G) return;
  const T = (ne, en) => (G.lang === "ne" ? ne : en), N = (v) => G.num(String(v)), E = G.esc, R = G.root;
  const $ = (id) => document.getElementById(id), H = 36e5;
  const RK = { Extreme: 4, Severe: 3, Moderate: 2, Minor: 1, Unknown: 0 };
  const PER = [["24h", "२४ घण्टा", "24 hours", 24 * H, 0.25 * H], ["7d", "७ दिन", "7 days", 168 * H, H], ["30d", "३० दिन", "30 days", 720 * H, 3 * H], ["all", "सबै अभिलेख", "All records", 0, 6 * H]];
  const EVT = [["arnab", "चक्रवात अर्नब", "Cyclone Arnab", "2026-10-25T00:00:00+05:45", "2026-11-04T00:00:00+05:45"],
    ["budhigandaki", "बूढीगण्डकी बाढी", "Budhi Gandaki flood", "2026-10-10T18:00:00+05:45", "2026-10-14T00:00:00+05:45"],
    ["mustang", "मुस्ताङको भूकम्प", "Mustang earthquakes", "2026-09-08T00:00:00+05:45", "2026-09-11T00:00:00+05:45"]];
  const HZ = [["", "सबै", "All"], ["weather", "मौसम", "Weather"], ["flood", "बाढी र नदी", "Floods and rivers"], ["landslide", "पहिरो", "Landslides"], ["road", "सडक", "Roads"], ["earthquake", "भूकम्प", "Earthquakes"]];
  let A = [], Q = [], GEO = null, per = "24h", evt = "", haz = "", sel = "", t0 = 0, t1 = 0, step = H, idx = 0, n = 1, map = null, dl = null, ql = null, timer = 0, ready = false;

  function range() {
    const now = Date.now();
    if (evt) { const e = EVT.find((x) => x[0] === evt); t0 = Date.parse(e[3]); t1 = Date.parse(e[4]); step = H; }
    else { const p = PER.find((x) => x[0] === per); step = p[4]; t1 = Math.ceil(now / step) * step; if (t1 > now) t1 = now;
      t0 = p[3] ? t1 - p[3] : Math.floor(Math.min(...A.map((a) => a.s), ...Q.map((q) => q.t), now - 864e5) / 864e5) * 864e5; }
    n = Math.max(1, Math.ceil((t1 - t0) / step)); idx = n;
    /* a past event opens at its busiest moment, so the first view is not an empty map */
    if (evt) { let best = -1; for (let i = 0; i <= n; i++) { const t = Math.min(t1, t0 + i * step), k = inForce(t).length + quakes(t).length; if (k > best) { best = k; idx = i; } } }
  }
  const tAt = () => Math.min(t1, t0 + idx * step);
  const okHaz = (h) => !haz || haz === h;
  const inForce = (t) => A.filter((a) => a.s <= t && t < a.e && okHaz(a.a.hazard));
  const quakes = (t) => (okHaz("earthquake") ? Q.filter((q) => q.t <= t && t - q.t < 24 * H) : []);
  const dn = (c) => { const f = GEO && GEO.features.find((x) => (x.id || x.properties.code) === c); return f ? T(f.properties.ne, f.properties.en) : c; };
  const short = (ms) => { const d = new Date(ms + G.tzMs), MN = ["जनवरी", "फेब्रुअरी", "मार्च", "अप्रिल", "मे", "जुन", "जुलाई", "अगस्ट", "सेप्टेम्बर", "अक्टोबर", "नोभेम्बर", "डिसेम्बर"], ME = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return G.lang === "ne" ? `${MN[d.getUTCMonth()]} ${N(d.getUTCDate())}` : `${d.getUTCDate()} ${ME[d.getUTCMonth()]}`; };

  function chips() {
    $("rper").innerHTML = PER.map((p) => `<button type="button" class="chipbtn" aria-pressed="${!evt && p[0] === per}" data-p="${p[0]}">${T(p[1], p[2])}</button>`).join("") + EVT.map((e) => `<button type="button" class="chipbtn" aria-pressed="${evt === e[0]}" data-e="${e[0]}">${T(e[1], e[2])}</button>`).join("");
    $("rper").querySelectorAll("button").forEach((b) => (b.onclick = () => { stop(); if (b.dataset.e) evt = b.dataset.e; else { evt = ""; per = b.dataset.p; } range(); chips(); spark(); draw(); }));
    $("rhaz").innerHTML = HZ.map((h) => `<button type="button" class="chipbtn" aria-pressed="${haz === h[0]}" data-h="${h[0]}">${T(h[1], h[2])}</button>`).join("");
    $("rhaz").querySelectorAll("button").forEach((b) => (b.onclick = () => { haz = b.dataset.h; chips(); spark(); draw(); }));
    const sl = $("rsl"); sl.max = n; sl.value = idx; sl.setAttribute("aria-label", T("समय", "Time"));
    $("rfrom").textContent = short(t0); $("rto").textContent = evt ? short(t1 - 1) : T("अहिले", "Now");
  }
  function spark() {
    const B = 48, bins = new Array(B).fill(0), w = (t1 - t0) / B;
    A.forEach((a) => { if (okHaz(a.a.hazard) && a.s >= t0 && a.s < t1) bins[Math.min(B - 1, Math.floor((a.s - t0) / w))]++; });
    Q.forEach((q) => { if (okHaz("earthquake") && q.t >= t0 && q.t < t1) bins[Math.min(B - 1, Math.floor((q.t - t0) / w))]++; });
    const mx = Math.max(1, ...bins); $("rspark").innerHTML = bins.map((v) => `<i style="height:${v ? Math.max(12, Math.round((100 * v) / mx)) : 4}%"></i>`).join("");
  }
  function draw() {
    if (!ready) return; const t = tAt(), act = inForce(t), qs = quakes(t), hit = {};
    act.forEach((a) => (a.a.districts || []).forEach((c) => { if (!hit[c] || RK[a.a.severity] > RK[hit[c]]) hit[c] = a.a.severity; }));
    const nd = Object.keys(hit).length, B = 48, cur = Math.min(B - 1, Math.floor(((t - t0) / Math.max(1, t1 - t0)) * B));
    [...$("rspark").children].forEach((el, i) => el.classList.toggle("on", i === cur));
    $("rsl").value = idx;
    $("rnow").innerHTML = `<b>${G.npt(new Date(t).toISOString())}</b><span>${T(`लागू सूचना: ${N(act.length)} · नाम परेका जिल्ला: ${N(nd)}${qs.length ? ` · २४ घण्टामा भूकम्प: ${N(qs.length)}` : ""}`, `${act.length} alert${act.length === 1 ? "" : "s"} in force · ${nd} district${nd === 1 ? "" : "s"} named${qs.length ? ` · ${qs.length} earthquake${qs.length === 1 ? "" : "s"} in 24 hours` : ""}`)}</span>`;
    $("rplay").textContent = timer ? "❚❚" : "▶"; $("rplay").setAttribute("aria-label", timer ? T("रोक्नुहोस्", "Pause") : T("चलाउनुहोस्", "Play"));
    /* map */
    if (!map && window.L && GEO) { map = window.L.map("rmap", { zoomSnap: 0.1, scrollWheelZoom: false }); map.attributionControl.setPrefix("").addAttribution("COD-AB / OCHA HDX · Open Knowledge Nepal"); map.fitBounds([[26.35, 80.06], [30.48, 88.2]]);
      dl = window.L.geoJSON(GEO, { style: { color: "#c9d3dd", weight: 0.7, fillColor: "#f4f7fa", fillOpacity: 1 }, onEachFeature: (f, l) => l.on("click", () => { const c = f.id || f.properties.code; sel = sel === c ? "" : c; draw(); }) }).addTo(map); ql = window.L.layerGroup().addTo(map); }
    if (dl) dl.setStyle((f) => { const c = f.id || f.properties.code, s = hit[c]; return { color: c === sel ? "#0B1424" : "#c9d3dd", weight: c === sel ? 2.4 : 0.7, fillColor: s ? G.SEVCOLOR[s] : "#f4f7fa", fillOpacity: 1 }; });
    if (ql) { ql.clearLayers(); qs.forEach((q) => window.L.circleMarker(q.ll, { radius: 4 + (q.m - 3) * 4, color: "#5b3fa0", weight: 1.6, fillColor: "#7C3AED", fillOpacity: 0.35 }).bindPopup(`<b>${E(N(q.ms))}</b><br>${E(q.a.info[G.lang].headline)}<br>${G.npt(new Date(q.t).toISOString())}`).addTo(ql)); }
    const lv = G.SEVORDER.filter((s) => Object.values(hit).includes(s));
    $("rkey").innerHTML = `<p class="xkey">${lv.map((s) => `<span><i style="background:${G.SEVCOLOR[s]}"></i>${T(G.SEV[s][0], G.SEV[s][1])}</span>`).join("")}<span><i style="background:#f4f7fa;border:1px solid #c9d3dd"></i>${T("नाम नपरेको", "Not named")}</span>${qs.length ? `<span><i style="background:#7C3AED;border-radius:50%"></i>${T("भूकम्प", "Earthquake")}</span>` : ""}</p>
      <p class="meta">${T("रङले त्यस बेला लागू सूचनाको तह देखाउँछ। जिल्ला थिचेर त्यसका सूचना मात्र हेर्नुहोस्। देशभरका सूचनालाई नक्सामा रङ दिइँदैन; ती सूचीमा हुन्छन्।", "Colour is the level of the alert in force at that moment. Tap a district to see only its alerts. Nationwide alerts are not coloured on the map; they are in the list.")}</p>`;
    /* list */
    const rows = act.filter((a) => !sel || (a.a.districts || []).includes(sel)).sort((x, y) => RK[y.a.severity] - RK[x.a.severity] || y.s - x.s);
    const nat = sel ? act.filter((a) => !(a.a.districts || []).length).length : 0;
    const li = rows.map((x) => { const a = x.a, i = a.info[G.lang] || a.info.ne, ds = a.districts || [];
      return `<li><span class="xdot" style="--c:${G.SEVCOLOR[a.severity] || G.SEVCOLOR.Unknown}" aria-hidden="true"></span><div><a href="${R}alerts/${E(a.identifier)}/"><b>${E(G.headline(a, i))}</b></a><span>${E(G.agencyOf(a))} · ${G.npt(a.sent)} · ${ds.length ? (ds.length <= 3 ? ds.map(dn).map(E).join(", ") : T(`${N(ds.length)} जिल्ला`, `${ds.length} districts`)) : T("देशभर", "Nationwide")}</span></div></li>`; }).join("")
      + (sel ? "" : qs.map((q) => `<li><span class="xdot" style="--c:#7C3AED" aria-hidden="true"></span><div><a href="${R}alerts/${E(q.a.identifier)}/"><b>${E(q.a.info[G.lang].headline)}</b></a><span>${G.npt(new Date(q.t).toISOString())}</span></div></li>`).join(""));
    $("rlist").innerHTML = `<h2 style="margin-top:0">${T("त्यस बेला लागू", "In force at that moment")} <span class="count">${N(rows.length + (sel ? 0 : qs.length))}</span></h2>
      ${sel ? `<div class="xsel"><b>${E(dn(sel))}</b><button type="button" id="rclr">${T("सबै जिल्ला देखाउनुहोस्", "Show all districts")}</button></div>` : ""}
      ${li ? `<ul class="xlist">${li}</ul>` : `<div class="na">${sel ? T("त्यस बेला यो जिल्लाको नाम लिने सूचना गतिको अभिलेखमा छैन।", "Gati's archive has no alert naming this district at that moment.") : T("त्यस बेला लागू सूचना गतिको अभिलेखमा छैन।", "Gati's archive has no alert in force at that moment.")}</div>`}
      ${sel && nat ? `<p class="meta">${T(`देशभरका सूचना: ${N(nat)} (सबै जिल्ला देखाउँदा सूचीमा आउँछन्)।`, `Nationwide alerts: ${nat} (listed when all districts are shown).`)}</p>` : ""}
      <p class="meta">${T("स्रोत: गतिले प्रसारण गरेका आधिकारिक सूचनाको अभिलेख", "Source: the archive of official alerts relayed by Gati")}${A.length || Q.length ? " · " + T(`${short(Math.min(...A.map((a) => a.s), ...Q.map((q) => q.t)))} देखि`, `since ${short(Math.min(...A.map((a) => a.s), ...Q.map((q) => q.t)))}`) : ""}</p>`;
    const c = $("rclr"); if (c) c.onclick = () => { sel = ""; draw(); };
  }
  function stop() { if (timer) { clearInterval(timer); timer = 0; } }
  function play() { if (timer) { stop(); draw(); return; } if (idx >= n) idx = 0; const jump = Math.max(1, Math.round(n / 160));
    timer = setInterval(() => { idx = Math.min(n, idx + jump); if (idx >= n) stop(); draw(); }, 120); draw(); }

  $("rplay").onclick = play;
  $("rsl").oninput = (e) => { stop(); idx = +e.target.value; draw(); };
  $("rnow").innerHTML = `<span>${T("लोड हुँदै…", "Loading…")}</span>`;
  Promise.all([G.json("data/alerts.json").catch(() => null), G.json("data/districts.geojson").catch(() => null)]).then(([al, geo]) => {
    GEO = geo; const all = (al && al.alerts) || [], by = {}; all.forEach((a) => (by[a.identifier] = a));
    all.forEach((a) => { if (a.trust !== "Official" && a.trust !== "Verified") return;
      if (a.hazard === "earthquake") { const p = a.info.en.params || {}, c = ((a.areas || []).find((x) => x.circles && x.circles.length) || { circles: ["0,0 0"] }).circles[0].split(" ")[0].split(",").map(Number);
        Q.push({ a, t: Date.parse(p["gati:sourceTime"] || a.sent), m: parseFloat(String(p["gati:magnitude"] || "4").replace(/^M/, "")) || 4, ms: p["gati:magnitude"] || "", ll: c }); return; }
      const s = Date.parse(a.sent); let e = Date.parse(a.expires || "") || s + 24 * H;
      /* the next message in the same chain replaces this one; supersededBy alone names only the newest of the chain */
      (a.chain || []).forEach((c) => { const cs = Date.parse(c.sent); if (c.id !== a.identifier && cs > s && cs < e) e = cs; });
      const sup = a.supersededBy && by[a.supersededBy]; if (sup && Date.parse(sup.sent) > s) e = Math.min(e, Date.parse(sup.sent));
      if (e > s) A.push({ a, s, e }); });
    const qe = new URLSearchParams(location.search).get("e"); if (qe && EVT.some((x) => x[0] === qe)) evt = qe;
    ready = true; range(); chips(); spark(); draw();
    if (!al) $("rlist").innerHTML = `<div class="na">${T("अभिलेख अहिले खुलेन। केही बेरमा फेरि हेर्नुहोस्।", "The archive could not be loaded just now. Try again in a little while.")}</div>`;
  });
  G.onLang(() => { if (ready) { chips(); draw(); } });
})();
