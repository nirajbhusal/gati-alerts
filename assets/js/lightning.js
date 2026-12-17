/* Lightning page. Three honest parts:
   1. A thunderstorm outlook by district for the next hours, read from the Open-Meteo weather model in the browser
      (hourly WMO weather code 95 to 99 = thunderstorm). It is a model estimate, labelled Model, never a record of strikes.
   2. A flash to thunder counter: sound travels about 343 m a second, so the seconds between the two give the distance.
   3. A link out to the live strike map of LightningMaps.org / Blitzortung.org. Their terms do not allow the live map or
      the raw strike data inside another website without permission, so Gati links and does not embed.
   The page must stay whole when the model cannot be reached (offline, blocked): every part has its own empty state. */
(function () {
  const G = window.Gati; if (!G) return;
  const T = (ne, en) => (G.lang === "ne" ? ne : en), N = (v) => G.num(String(v)), E = G.esc, R = G.root;
  const $ = (id) => document.getElementById(id);
  const WINS = [3, 6, 12, 24], CKEY = "gati-ltg-v1", MAXAGE = 30 * 60000;
  const LIVE = "https://www.lightningmaps.org/#m=oss;t=3;s=0;o=0;b=;ts=0;y=28.3;x=84.1;z=6;d=2;dl=2;dc=0;";
  let win = 6, GEO = null, FC = null, failed = false, AL = null, map = null, lay = null;

  /* the middle of a district: centre of the bounding box of its largest ring (good enough for one model grid point) */
  function centre(f) {
    const g = f.geometry, polys = g.type === "Polygon" ? [g.coordinates] : g.coordinates; let best = null;
    polys.forEach((p) => { const r = p[0]; if (!best || r.length > best.length) best = r; });
    let x0 = 999, x1 = -999, y0 = 999, y1 = -999; best.forEach(([x, y]) => { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; });
    return [(y0 + y1) / 2, (x0 + x1) / 2];
  }
  const hm = (ms) => { const d = new Date(ms + G.tzMs); let h = d.getUTCHours(); const mi = String(d.getUTCMinutes()).padStart(2, "0");
    if (G.lang === "ne") return N(`${h}:${mi}`); const ap = h >= 12 ? "PM" : "AM"; h = h % 12 || 12; return `${h}:${mi} ${ap}`; };
  const dayWord = (ms) => { const a = Math.floor((ms + G.tzMs) / 864e5), b = Math.floor((Date.now() + G.tzMs) / 864e5); return a === b ? T("आज", "today") : a === b + 1 ? T("भोलि", "tomorrow") : ""; };
  const when = (ms) => `${dayWord(ms)} ${hm(ms)}`.trim();

  function load() {
    try { const c = JSON.parse(sessionStorage.getItem(CKEY) || "null"); if (c && Date.now() - c.at < MAXAGE && c.codes) return Promise.resolve(c); } catch (e) {}
    const F = GEO.features, pts = F.map(centre);
    const u = `https://api.open-meteo.com/v1/forecast?latitude=${pts.map((p) => p[0].toFixed(2)).join(",")}&longitude=${pts.map((p) => p[1].toFixed(2)).join(",")}&hourly=weather_code&forecast_days=2&timeformat=unixtime&timezone=GMT`;
    return fetch(u).then((r) => (r.ok ? r.json() : r.text().then((t) => Promise.reject(new Error("model " + r.status + " " + t.slice(0, 160)))))).then((x) => {
      const A = Array.isArray(x) ? x : [x]; if (A.length !== F.length || !A[0].hourly) throw new Error("shape");
      const c = { at: Date.now(), time: A[0].hourly.time, codes: {} }; F.forEach((f, i) => (c.codes[f.id || f.properties.code] = A[i].hourly.weather_code));
      try { sessionStorage.setItem(CKEY, JSON.stringify(c)); } catch (e) {}
      return c;
    });
  }
  /* thunderstorm hours of one district inside the next h hours */
  function look(code, h) {
    if (!FC || !FC.codes[code]) return null; const now = Date.now(), end = now + h * 36e5, out = { n: 0, first: 0 };
    FC.time.forEach((t, i) => { const ms = t * 1000; if (ms + 36e5 <= now || ms >= end) return; const c = FC.codes[code][i]; if (c >= 95 && c <= 99) { out.n++; if (!out.first) out.first = Math.max(ms, now); } });
    return out;
  }
  const dname = (code) => { const f = GEO && GEO.features.find((x) => (x.id || x.properties.code) === code); return f ? T(f.properties.ne, f.properties.en) : ""; };
  const srcLine = () => `<p class="meta">${G.trustChip("Model")} ${T("स्रोत", "Source")}: <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a>${FC ? " · " + G.npt(new Date(FC.at).toISOString()) : ""}</p>`;

  function drawNear() {
    const box = $("lnear"), code = G.district && G.district.get ? G.district.get() : "", nm = code ? dname(code) : "";
    const btn = `<button type="button" class="xbtn" id="lpick">${code ? T("जिल्ला फेर्नुहोस्", "Change district") : T("मेरो जिल्ला छान्नुहोस्", "Choose my district")}</button>`;
    let line, cls = "";
    if (!code) line = T("आफ्नो जिल्ला छान्नुहोस्, अनि यहाँ तपाईँको जिल्लाको अवस्था देखिन्छ।", "Choose your district to see the outlook for where you are.");
    else if (failed || !FC) line = failed ? T(`${nm}: मौसम मोडेल अहिले खुलेन। केही बेरमा फेरि हेर्नुहोस्।`, `${nm}: the weather model could not be reached just now. Try again in a little while.`) : T("लोड हुँदै…", "Loading…");
    else { const k = look(code, 24);
      if (k && k.n) { cls = " on"; line = T(`${nm}: मोडेलअनुसार ${when(k.first)} तिर मेघगर्जन र चट्याङ हुन सक्छ।`, `${nm}: the model shows a thunderstorm possible around ${when(k.first)}.`); }
      else line = T(`${nm}: अर्को २४ घण्टामा मोडेलले मेघगर्जन देखाएको छैन।`, `${nm}: the model shows no thunderstorm in the next 24 hours.`); }
    box.className = "card xnear" + cls;
    box.innerHTML = `<div class="xnrow"><span class="xnico" aria-hidden="true">${G.MIC ? G.MIC("lightning", 30) : "⚡"}</span><div><p class="xk">${T("मेरो नजिक", "Near me")}</p><p class="xnline">${E(line)}</p></div></div>
      <div class="xnact">${btn}${code && FC && !failed ? `<span class="meta">${T("यो अनुमान हो, चट्याङ परेको ठाउँ होइन।", "This is an estimate, not a record of strikes.")}</span>` : ""}</div>`;
    const b = $("lpick"); if (b) b.onclick = () => G.district && G.district.open && G.district.open(() => draw());
  }

  function drawMap() {
    $("lwin").innerHTML = WINS.map((h) => `<button type="button" class="chipbtn" aria-pressed="${h === win}" data-h="${h}">${T(`अर्को ${N(h)} घण्टा`, `Next ${h} hours`)}</button>`).join("");
    $("lwin").querySelectorAll("button").forEach((b) => (b.onclick = () => { win = +b.dataset.h; drawMap(); }));
    const rows = []; if (FC && GEO) GEO.features.forEach((f) => { const code = f.id || f.properties.code, k = look(code, win); if (k && k.n) rows.push({ code, k, nm: T(f.properties.ne, f.properties.en) }); });
    rows.sort((a, b) => a.k.first - b.k.first || b.k.n - a.k.n);
    const head = `<h2 style="margin-top:0">${T("मेघगर्जन हुन सक्ने जिल्ला", "Districts where a thunderstorm is possible")} <span class="count">${FC ? N(rows.length) : ""}</span></h2>`;
    let body;
    if (failed) body = `<div class="na"><strong>${T("मौसम मोडेल अहिले खुलेन।", "The weather model could not be reached just now.")}</strong> ${T("इन्टरनेट जाँचेर फेरि खोल्नुहोस्। तलको घडी र प्रत्यक्ष नक्साको लिङ्क चल्छन्।", "Check your connection and open the page again. The counter and the live map link below still work.")}</div>`;
    else if (!FC) body = `<p class="meta">${T("लोड हुँदै…", "Loading…")}</p>`;
    else if (!rows.length) body = `<div class="na"><strong>${T(`अर्को ${N(win)} घण्टामा मोडेलले कुनै जिल्लामा मेघगर्जन देखाएको छैन।`, `The model shows no thunderstorm in any district in the next ${win} hours.`)}</strong> ${T("मोडेलले सानो, स्थानीय मेघगर्जन छुटाउन सक्छ। गर्जन सुन्नुभयो भने घरभित्र जानुहोस्।", "A model can miss a small local storm. If you hear thunder, go indoors.")}</div>`;
    else body = `<ul class="xlist">${rows.map((r) => `<li><span class="xdot${r.k.n >= 3 ? " hi" : ""}" aria-hidden="true"></span><div><b>${E(r.nm)}</b><span>${T(`${when(r.k.first)} तिरबाट · ${N(r.k.n)} घण्टा`, `from about ${when(r.k.first)} · ${r.k.n} hour${r.k.n === 1 ? "" : "s"}`)}</span></div></li>`).join("")}</ul>`;
    $("llist").innerHTML = head + body + (FC ? srcLine() : "");
    $("lkey").innerHTML = `<p class="xkey"><span><i style="background:#F59E0B"></i>${T("३ घण्टा वा बढी", "3 hours or more")}</span><span><i style="background:#FCD34D"></i>${T("१ देखि २ घण्टा", "1 to 2 hours")}</span><span><i style="background:#f4f7fa;border:1px solid #c9d3dd"></i>${T("मोडेलमा छैन", "None in the model")}</span></p>
      <p class="meta">${T("रङले मौसम मोडेलको अनुमान देखाउँछ, चट्याङ परेको ठाउँ होइन। जिल्लाको बीच भागको एक बिन्दुको अनुमान हो।", "Colour shows the weather model's estimate, not where lightning has struck. It is read at one point near the middle of each district.")}</p>`;
    if (!map && window.L && GEO) { map = window.L.map("lmap", { zoomSnap: 0.1, scrollWheelZoom: false }); map.attributionControl.setPrefix("").addAttribution("COD-AB / OCHA HDX · Open Knowledge Nepal · Open-Meteo"); map.fitBounds([[26.35, 80.06], [30.48, 88.2]]); }
    if (map) { if (lay) map.removeLayer(lay);
      lay = window.L.geoJSON(GEO, { style: (f) => { const k = look(f.id || f.properties.code, win), n = k ? k.n : 0; return { color: "#c9d3dd", weight: 0.7, fillColor: n >= 3 ? "#F59E0B" : n ? "#FCD34D" : "#f4f7fa", fillOpacity: 1 }; },
        onEachFeature: (f, l) => { const k = look(f.id || f.properties.code, win), nm = T(f.properties.ne, f.properties.en);
          l.bindPopup(`<b>${E(nm)}</b><br>${!FC ? T("मोडेल खुलेन", "Model not loaded") : k && k.n ? T(`${when(k.first)} तिरबाट मेघगर्जन हुन सक्छ`, `Thunderstorm possible from about ${when(k.first)}`) : T(`अर्को ${N(win)} घण्टामा मोडेलमा छैन`, `None in the model for the next ${win} hours`)}`); } }).addTo(map); }
  }

  /* flash to thunder */
  let t0 = 0, tick = 0, last = null;
  function drawCount() {
    const box = $("lcount"), run = !!t0;
    const res = last == null ? "" : `<p class="xbig">${T(`करिब ${N(last.km)} कि.मि.`, `About ${last.km} km`)}</p><p class="xsub">${T(`${N(last.s)} सेकेन्ड · आवाज एक सेकेन्डमा करिब ३४३ मिटर पुग्छ`, `${last.s} seconds · sound travels about 343 m a second`)}</p>`;
    box.innerHTML = `<h2 style="margin-top:0">${T("चट्याङ कति टाढा पर्‍यो?", "How far was that strike?")}</h2>
      <p class="meta">${T("चमक देख्नासाथ थिच्नुहोस्, गर्जन सुन्नासाथ फेरि थिच्नुहोस्।", "Tap when you see the flash, then tap again when you hear the thunder.")}</p>
      <div class="xcnt">${run ? `<p class="xbig" id="lsec">${N("0.0")}</p><p class="xsub">${T("सेकेन्ड", "seconds")}</p>` : res}</div>
      <button type="button" class="xbtn big${run ? " go" : ""}" id="ltap">${run ? T("गर्जन सुनेँ", "I heard the thunder") : last == null ? T("चमक देखेँ", "I saw the flash") : T("फेरि नाप्नुहोस्: चमक देखेँ", "Measure again: I saw the flash")}</button>
      <p class="xwarn">${T("गर्जन सुन्नुभयो भने चट्याङ पर्न सक्छ; घरभित्र जानुहोस्।", "If you can hear thunder, lightning can reach you; go indoors.")} <a href="${R}safety/#lightning">${T("चट्याङमा के गर्ने", "What to do in lightning")}</a></p>`;
    $("ltap").onclick = () => { if (!t0) { t0 = performance.now(); last = null; drawCount(); tick = setInterval(() => { const el = $("lsec"); if (el) el.textContent = N(((performance.now() - t0) / 1000).toFixed(1)); if (performance.now() - t0 > 120000) { clearInterval(tick); t0 = 0; drawCount(); } }, 100); }
      else { const s = (performance.now() - t0) / 1000; clearInterval(tick); t0 = 0; last = { s: s.toFixed(1), km: (s * 0.343).toFixed(1) }; drawCount(); } };
  }

  function drawLive() {
    const now = Date.now(), re = /चट्याङ|मेघगर्जन|lightning|thunder/i;
    const hit = AL ? AL.filter((a) => a.trust === "Official" && !a.expired && !a.supersededBy && Date.parse(a.expires || "2999-01-01") > now && re.test([a.info.ne && a.info.ne.headline, a.info.ne && a.info.ne.description, a.info.en && a.info.en.headline, a.info.en && a.info.en.description].join(" "))) : [];
    $("llive").innerHTML = `<h2 style="margin-top:0">${T("अहिले परिरहेको चट्याङ", "Strikes happening now")}</h2>
      <p>${T("प्रत्यक्ष चट्याङको नक्सा स्वयंसेवी सञ्जाल Blitzortung.org को हो र आफ्नै साइटमा खुल्छ।", "The live strike map belongs to the volunteer network Blitzortung.org and opens on its own site.")}</p>
      <p><a class="xbtn" href="${LIVE}" target="_blank" rel="noopener">${T("नेपालको प्रत्यक्ष नक्सा खोल्नुहोस्", "Open the live map for Nepal")} ↗</a></p>
      <p class="meta">LightningMaps.org · Blitzortung.org</p>
      <h3>${T("लागू आधिकारिक सूचनामा चट्याङ", "Lightning in the official alerts in force")}</h3>
      ${!AL ? `<p class="meta">${T("लोड हुँदै…", "Loading…")}</p>` : hit.length ? `<ul class="xlist">${hit.slice(0, 5).map((a) => `<li><span class="xdot hi" aria-hidden="true"></span><div><a href="${R}alerts/${E(a.identifier)}/"><b>${E(G.headline(a, a.info[G.lang] || a.info.ne))}</b></a><span>${E(G.agencyOf(a))} · ${G.npt(a.sent)}</span></div></li>`).join("")}</ul>` : `<p class="meta">${T("अहिले लागू कुनै आधिकारिक सूचनामा चट्याङ वा मेघगर्जनको उल्लेख छैन।", "No official alert in force mentions lightning or thunder right now.")}</p>`}`;
  }

  function draw() { drawNear(); drawMap(); drawCount(); drawLive(); }
  draw();
  G.json("data/districts.geojson").then((g) => { GEO = g; draw(); return load(); }).then((c) => { FC = c; draw(); }).catch((e) => { failed = true; if (/[?&]debug/.test(location.search)) document.title = "ERR " + String((e && e.message) || e).replace(/\s+/g, " ").slice(0, 150); draw(); });
  G.json("data/alerts.json").then((d) => { AL = d.alerts || []; drawLive(); }).catch(() => { AL = []; drawLive(); });
  G.onLang(draw); addEventListener("gati:district", drawNear);
})();
