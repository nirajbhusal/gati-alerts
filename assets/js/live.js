/* Live citizen reports, phase 1. People standing at a hazard say what they see; it shows at once, marked
   "Reported · not confirmed", and others who pass answer "Still there" or "Not there". These are never official
   alerts and are never mixed into them: they have their own box, their own colour and their own label.

   Off by default. The box appears only when data/report-config.json has "live" set to the Worker's address
   (worker/src/live.js with LIVE_REPORTS = "on"). No free text or photo is shown; a report is a kind and a place.

   A box can narrow what it holds: data-live-kinds (the kinds it lists and offers, in that order), data-live-box
   (south,west,north,east) and data-live-traffic (the Valley traffic board's wording, and a button that starts at
   "traffic jam"). After every read the reports are left on Gati.live and a "gati:live" event is sent, so a page's own
   script can mark its places (traffic.js does). When the read fails the box says so; it never reads as "no report". */
(function () {
  "use strict";
  const G = window.Gati, hosts = [...document.querySelectorAll("[data-live]")]; if (!G || !hosts.length) return;
  const T = (ne, en) => (G.lang === "ne" ? ne : en), E = G.esc, N = (v) => G.num(String(v)), R = G.root;
  const KIND = { road_blocked: ["roads", "बाटो बन्द", "Road blocked", "#DC2626"], road_oneway: ["roads", "एकतर्फी मात्र", "One lane only", "#EA7A0C"], landslide: ["alerts", "पहिरो", "Landslide", "#92400E"], accident: ["alerts", "दुर्घटना", "Accident", "#B91C1C"], flood: ["rivers", "बाढी वा डुबान", "Flood water", "#2563EB"], fire: ["alerts", "आगलागी", "Fire", "#EA580C"], jam: ["traffic", "ट्राफिक जाम", "Traffic jam", "#B45309"] };
  const km = (a, b) => { const r = Math.PI / 180, x = (b[1] - a[1]) * r * Math.cos(((a[0] + b[0]) / 2) * r), y = (b[0] - a[0]) * r; return Math.sqrt(x * x + y * y) * 6371; };
  const voted = () => { try { return JSON.parse(localStorage.getItem("gati-live-voted") || "{}"); } catch (e) { return {}; } };
  const setVoted = (id, v) => { const m = voted(); m[id] = v; try { localStorage.setItem("gati-live-voted", JSON.stringify(m)); } catch (e) { /* the buttons still lock for this visit */ } };
  let base = "", L = [], DG = null, me = null, err = "", layer = null, loaded = false, down = false;
  /* what one box holds: how many, which kinds, which part of the country, and whether it is the traffic board's */
  const opt = (h) => h._lv || (h._lv = { max: +h.dataset.live || 20, kinds: (h.dataset.liveKinds || "").split(",").map((k) => k.trim()).filter((k) => KIND[k]), box: (h.dataset.liveBox || "").split(",").map(Number), tf: h.dataset.liveTraffic !== undefined });
  const fits = (o, r) => (!o.kinds.length || o.kinds.includes(r.kind)) && (o.box.length !== 4 || o.box.some((v) => v !== v) || (r.lat >= o.box[0] && r.lat <= o.box[2] && r.lon >= o.box[1] && r.lon <= o.box[3]));
  const inside = (pt, g) => (g.type === "Polygon" ? [g.coordinates] : g.coordinates).some((poly) => { const ring = poly[0]; let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i], b = ring[j]; if ((a[1] > pt[0]) !== (b[1] > pt[0]) && pt[1] < ((b[0] - a[0]) * (pt[0] - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; });
  const place = (r) => { const tp = G.traffic && G.traffic.nearest ? G.traffic.nearest(r.lat, r.lon) : null; if (tp) return tp.from && tp.to ? T(`${tp.ne}मा`, `on the ${tp.en}`) : T(`${tp.ne} नजिक`, `near ${tp.en}`);   /* a place the traffic board knows, when one is close */
    const f = DG && DG.features.find((x) => inside([r.lat, r.lon], x.geometry)); return f ? T(f.properties.ne, f.properties.en) : T("नेपाल", "Nepal"); };
  const ago = (t) => { const m = Math.max(0, Math.round((Date.now() - t) / 60000)); return m < 1 ? T("भर्खरै", "just now") : m < 60 ? T(`${N(m)} मिनेटअघि`, `${m} min ago`) : T(`${N(Math.round(m / 60))} घण्टाअघि`, `${Math.round(m / 60)} h ago`); };
  const left = (t) => { const m = Math.max(0, Math.round((t - Date.now()) / 60000)); return m < 60 ? T(`${N(m)} मिनेटमा हट्छ`, `clears in ${m} min`) : T(`${N(Math.round(m / 60))} घण्टामा हट्छ`, `clears in ${Math.round(m / 60)} h`); };
  const ic = (k, w) => (G.MIC ? G.MIC(KIND[k][0], w) : "");

  function card(r) { const K = KIND[r.kind], v = voted()[r.id], d = me ? km(me, [r.lat, r.lon]) : null, conf = r.st === "confirmed";
    return `<li class="lvc${conf ? " conf" : ""}" style="--c:${K[3]}"><span class="lvi" aria-hidden="true">${ic(r.kind, 24)}</span><div class="lvt"><p class="lvs">${conf ? T("नजिकका मानिसले पुष्टि गरेको", "Confirmed by people nearby") : T("रिपोर्ट गरिएको · पुष्टि भएको छैन", "Reported · not confirmed")}</p>
      <b>${T(K[1], K[2])} · ${E(place(r))}</b><small>${ago(r.t)}${d != null ? " · " + T(`तपाईंबाट ${N(d < 10 ? d.toFixed(1) : Math.round(d))} कि.मि.`, `${d < 10 ? d.toFixed(1) : Math.round(d)} km from you`) : ""} · ${left(r.exp)} · <a href="https://www.openstreetmap.org/?mlat=${r.lat}&mlon=${r.lon}#map=15/${r.lat}/${r.lon}" target="_blank" rel="noopener">${T("नक्सामा", "on a map")} ↗</a></small>
      <p class="lvv"><span>${T(`छ भन्ने ${N(r.yes)} · छैन भन्ने ${N(r.no)}`, `${r.yes} say still there · ${r.no} say not there`)}</span>
        ${v ? `<em>${v === "own" ? T("तपाईंको रिपोर्ट", "Your report") : T("तपाईंको जवाफ गयो", "Your answer is counted")}</em>` : `<button type="button" data-v="yes" data-id="${E(r.id)}">✓ ${T("अझै छ", "Still there")}</button><button type="button" data-v="no" data-id="${E(r.id)}">✕ ${T("छैन", "Not there")}</button>`}</p></div></li>`; }

  function draw() {
    const now = Date.now(), all = L.filter((r) => KIND[r.kind] && r.exp > now).sort((a, b) => (me ? km(me, [a.lat, a.lon]) - km(me, [b.lat, b.lon]) : b.t - a.t));
    hosts.forEach((h) => { const o = opt(h), list = all.filter((r) => fits(o, r));
      h.innerHTML = `<div class="lvhead"><h2>${o.tf ? T("बाटोमा मानिसले अहिले देखेको", "What people see on the road right now") : T("मानिसले अहिले देखेको", "What people see right now")}</h2>${o.tf ? `<button type="button" class="lvnew" data-k="jam">＋ ${T("यहाँ जाम छ", "There is a jam here")}</button>` : `<button type="button" class="lvnew">＋ ${T("म यहाँ देख्दै छु", "I can see something")}</button>`}</div>
        <p class="lvnote">${o.tf ? T("यी बाटोमा भएका मानिसले पठाएका रिपोर्ट हुन्, कसैले जाँचेको होइन। दुर्घटना भए १०३ मा फोन गर्नुहोस्।", "People on the road send these, and nobody has checked them. For a crash, call 103.") : T("यी नागरिकका रिपोर्ट हुन्, कुनै निकायले पुष्टि गरेको होइन। गतिले यिनलाई जाँचेको छैन। आपत्कालमा १०० वा १२३४।", "These are reports from citizens, not confirmed by any agency and not checked by Gati. In an emergency call 100 or 1234.")}</p>
        ${err ? `<p class="lverr">${E(err)}</p>` : ""}
        ${list.length ? `<ul class="lvlist">${list.slice(0, o.max).map(card).join("")}</ul>` : !loaded ? `<p class="lvnone">…</p>` : down ? `<p class="lvnone">${T("रिपोर्ट अहिले पढ्न सकिएन।", "The reports could not be read just now.")}</p>`
          : `<p class="lvnone">${o.tf ? T("अहिले उपत्यकामा कुनै रिपोर्ट छैन। यसको अर्थ बाटो खुला छ भन्ने होइन।", "No report in the Valley right now. That does not mean the roads are clear.") : T("अहिले कुनै रिपोर्ट छैन। यसको अर्थ बाटो वा ठाउँ सुरक्षित छ भन्ने होइन।", "No report right now. That does not mean a road or place is clear.")}</p>`}`; });
    /* the same reports as dots on the Nepal Now map, when that map is on the page */
    const map = G._mxmap, Lf = window.L; if (map && Lf) { if (layer) layer.remove(); layer = Lf.layerGroup(all.map((r) => { const K = KIND[r.kind]; return Lf.circleMarker([r.lat, r.lon], { radius: 9, color: "#fff", weight: 2, fillColor: K[3], fillOpacity: 0.95, dashArray: r.st === "confirmed" ? null : "3 3" }).bindPopup(`<b>${T(K[1], K[2])}</b><br>${r.st === "confirmed" ? T("नजिकका मानिसले पुष्टि गरेको", "Confirmed by people nearby") : T("रिपोर्ट गरिएको · पुष्टि भएको छैन", "Reported · not confirmed")}<br><small>${ago(r.t)} · ${T("नागरिकको रिपोर्ट, आधिकारिक सूचना होइन", "a citizen report, not an official notice")}</small>`); })).addTo(map); }
  }
  const SAY = { too_far: ["तपाईं त्यो ठाउँ नजिक हुनुपर्छ।", "You need to be near the place."], location_needed: ["तपाईंको स्थान चाहिन्छ।", "Your location is needed."], rate_limited: ["अहिलेलाई धेरै भयो। केही बेरपछि प्रयास गर्नुहोस्।", "That is enough for now. Try again later."], daily_cap: ["आजको सीमा पुग्यो।", "Today's limit is reached."], already: ["तपाईंको जवाफ पहिल्यै गइसकेको छ।", "Your answer was already counted."], gone: ["यो रिपोर्ट हटिसकेको छ।", "This report has already cleared."], place: ["यो ठाउँ नेपालभित्र हुनुपर्छ।", "The place must be inside Nepal."] };
  const say = (code) => T(...(SAY[code] || ["पठाउन सकिएन।", "Could not send."]));
  const post = (path, body) => fetch(base + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then((r) => r.json().then((j) => ({ ok: r.ok, j })));
  /* other scripts on the page read the same reports from here (the traffic board marks its places with them) */
  const tell = () => { G.live = { reports: L, down }; try { document.dispatchEvent(new CustomEvent("gati:live")); } catch (e) { /* an old browser: the box itself still works */ } };
  const load = () => fetch(base + "/live/reports").then((r) => (r.ok ? r.json() : Promise.reject())).then((d) => { L = Array.isArray(d.reports) ? d.reports : []; loaded = true; down = false; err = ""; draw(); tell(); }).catch(() => { loaded = true; down = true; draw(); tell(); });
  const here = () => new Promise((ok, no) => navigator.geolocation ? navigator.geolocation.getCurrentPosition((p) => ok([p.coords.latitude, p.coords.longitude]), no, { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 }) : no());

  /* the three-tap report: what is it, confirm, send. The place is where you are standing. */
  function sheet(o, first) { const t0 = Date.now(), kinds = o && o.kinds.length ? o.kinds : Object.keys(KIND), d = document.createElement("div"); d.className = "lvsheet"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true");
    const step1 = () => { d.innerHTML = `<div class="lvsin"><button type="button" class="lvx" aria-label="${T("बन्द", "Close")}">✕</button><h3>${T("तपाईं के देख्दै हुनुहुन्छ?", "What can you see?")}</h3><p class="lvnote">${T("जहाँ उभिनुभएको छ त्यहीँको रिपोर्ट जान्छ। सवारी चलाउँदै रिपोर्ट नगर्नुहोस्।", "The report is for where you are standing. Do not report while driving.")}</p>
      <div class="lvkinds">${kinds.map((k) => `<button type="button" data-k="${k}" style="--c:${KIND[k][3]}"><span>${ic(k, 28)}</span>${T(KIND[k][1], KIND[k][2])}</button>`).join("")}</div>
      <p class="lvcall">${T("ज्यान जोखिममा छ?", "Life in danger?")} <a href="tel:100">100</a> <a href="tel:1234">1234</a> <a href="tel:102">102</a></p></div>`; };
    const step2 = (k) => { d.innerHTML = `<div class="lvsin"><button type="button" class="lvx" aria-label="${T("बन्द", "Close")}">✕</button><h3 style="color:${KIND[k][3]}">${T(KIND[k][1], KIND[k][2])}</h3>
      <p>${T("यो तुरुन्तै सबैले देख्छन्, “रिपोर्ट गरिएको · पुष्टि भएको छैन” भनेर। अरूले “अझै छ” वा “छैन” भन्छन्। गलत रिपोर्टले मानिसलाई जोखिममा पार्न सक्छ।", "Everyone sees this at once, marked “Reported · not confirmed”. Others answer “Still there” or “Not there”. A false report can put people at risk.")}</p>
      <p class="lvnote">${T("तपाईं अहिले भएको ठाउँको रिपोर्ट जान्छ। सवारी चलाउँदै रिपोर्ट नगर्नुहोस्। तपाईंको नाम वा नम्बर लिइँदैन। ठाउँ करिब १०० मिटरमा गोलाकार गरिन्छ।", "The report is for where you are now. Do not report while driving. No name or number is taken. The place is rounded to about 100 metres.")}</p>
      <p class="lvmsg" role="status"></p><button type="button" class="lvsend" data-k="${k}">${T("अहिले पठाउनुहोस्", "Send now")}</button> <button type="button" class="lvback">${T("पछाडि", "Back")}</button></div>`; };
    d.addEventListener("click", async (e) => { const b = e.target.closest("button"); if (e.target === d || (b && b.classList.contains("lvx"))) return d.remove(); if (!b) return;
      if (b.classList.contains("lvback")) return step1(); if (b.dataset.k && !b.classList.contains("lvsend")) return step2(b.dataset.k);
      if (b.classList.contains("lvsend")) { const msg = d.querySelector(".lvmsg"); b.disabled = true; msg.textContent = T("स्थान लिँदै…", "Getting your location…");
        let p; try { p = await here(); } catch (er) { msg.textContent = T("स्थान पाइएन। ब्राउजरमा स्थानको अनुमति दिनुहोस्।", "Location not available. Allow location in the browser."); b.disabled = false; return; }
        me = p; msg.textContent = T("पठाउँदै…", "Sending…");
        const early = 2600 - (Date.now() - t0); if (early > 0) await new Promise((ok) => setTimeout(ok, early));   /* the service turns away anything sent within 2.5 s of opening the sheet */
        try { const { ok, j } = await post("/live/report", { kind: b.dataset.k, lat: p[0], lon: p[1], here: p, elapsed: Date.now() - t0, website: "" });
          if (!ok) { msg.textContent = say(j.error); b.disabled = false; return; }
          if (j.report) setVoted(j.report.id, j.merged ? "yes" : "own"); d.remove(); if (G.pulse && G.pulse.track) G.pulse.track("live-report"); load();
        } catch (er) { msg.textContent = say(""); b.disabled = false; } } });
    if (first && KIND[first] && kinds.includes(first)) step2(first); else step1(); document.body.append(d); const x = d.querySelector(".lvx"); if (x) x.focus(); }

  document.addEventListener("click", async (e) => { const b = e.target.closest("[data-live] button"); if (!b) return;
    if (b.classList.contains("lvnew")) return sheet(opt(b.closest("[data-live]")), b.dataset.k);
    if (b.dataset.v) { b.parentElement.querySelectorAll("button").forEach((x) => (x.disabled = true));
      try { const { ok, j } = await post("/live/vote", { id: b.dataset.id, v: b.dataset.v }); if (ok || j.error === "already") setVoted(b.dataset.id, b.dataset.v); else err = say(j.error); } catch (er) { err = say(""); }
      load(); } });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") { const s = document.querySelector(".lvsheet"); if (s) s.remove(); } });

  G.json("data/report-config.json").then((cfg) => { base = String((cfg && cfg.live) || "").replace(/\/+$/, ""); if (!/^https:\/\/[^/]+/.test(base) && !/^http:\/\/(localhost|127\.0\.0\.1)/.test(base)) { hosts.forEach((h) => h.remove()); return; }
    hosts.forEach((h) => (h.hidden = false)); draw(); G.onLang(draw);
    G.json("data/districts.geojson").then((g) => { DG = g; draw(); }).catch(() => {});
    if (G.traffic && G.traffic.nearest && G.traffic.load) G.traffic.load().then(draw).catch(() => {});
    if (navigator.permissions && navigator.geolocation) navigator.permissions.query({ name: "geolocation" }).then((s) => { if (s.state === "granted") here().then((p) => { me = p; draw(); }).catch(() => {}); }).catch(() => {});   /* never asks by itself */
    load(); setInterval(() => { if (!document.hidden) load(); }, 60000);
  }).catch(() => hosts.forEach((h) => h.remove()));
})();
