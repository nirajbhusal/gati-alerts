/* /weather/: DHM forecast and warnings. Uses only weather items in data/alerts.json (each with source and time)
   and data/weather.json (reachability, last checked). Nothing is invented: if a source is unreachable we say so. */
(async function () {
  const G = window.Gati, T = (ne, en) => (G.lang === "ne" ? ne : en), esc = G.esc, R = G.root;
  const [al, wx, D, geo] = await Promise.all(["data/alerts.json", "data/weather.json", "data/districts.json", "data/districts.geojson"].map((p) => G.json(p).catch(() => null)));
  const now = Date.now();
  const items = (al ? al.alerts : []).filter((a) => a.hazard === "weather").sort((a, b) => (Date.parse(b.expires) > now) - (Date.parse(a.expires) > now) || (b.trust === "Official") - (a.trust === "Official") || b.sent.localeCompare(a.sent));
  const act = items.filter((a) => Date.parse(a.expires) > now && !a.supersededBy);
  const warn = items.filter((a) => a.trust === "Official" && (/weather-warning/.test(a.info.en.web || "") || (wx && wx.bulletin5 && a.identifier === wx.bulletin5.id)));
  const src = (a) => { const i = a.info[G.lang]; return `<p class="meta">${T("स्रोत", "Source")}: <a href="${esc(i.web)}" target="_blank" rel="noopener">${esc(i.senderName.split(" — ")[0])}</a>${i.params["gati:sourceUrl2"] ? ` · <a href="${esc(i.params["gati:sourceUrl2"])}" target="_blank" rel="noopener">${T("दोस्रो स्रोत", "Second source")}</a>` : ""} · ${T("स्रोतको समय", "Source time")}: ${G.npt(i.params["gati:sourceTime"] || a.sent)} · ${G.trustChip(a.trust)}</p>`; };
  let map, layer;
  function draw() {
    const cast = document.getElementById("wxcast");
    const f24 = wx && wx.forecast24;
    if (cast) {
      if (!f24) cast.innerHTML = "";
      else {
        const c = f24.country, k = f24.kathmandu;
        const deg = (a, b) => (a == null) ? "" : b == null ? ` ${G.num(a)}°C` : ` ${G.num(a)}-${G.num(b)}°C`;
        const rain = k.day_rain_pct == null ? "" : ` · ${T("वर्षाको सम्भावना", "Rain chance")} ${G.num(k.day_rain_pct)}%`;
        const blob = [c.day_ne, c.day_en, c.night_ne, c.night_en, k.day_ne, k.day_en, k.night_ne, k.night_en].join("\n");
        cast.innerHTML = `<h2><span class="ne-only">आधिकारिक पूर्वानुमान, सतर्कता सूचना होइन</span><span class="en-only">Official forecast, not an alert</span></h2>
          <p class="hisum">${esc(T(k.name_ne, k.name_en))}</p>
          <p class="hin"><b>${((() => { const h = new Date(Date.parse(k.issued) + 20700000).getUTCHours(); return !(h >= 6 && h < 18); })() ? T("आज राति", "Tonight") : T("आज दिउँसो", "This afternoon"))}. </b>${esc(T(k.day_ne, k.day_en))}${deg(k.day_from_c, k.day_to_c)}${rain}</p>
          <p class="hin"><b>${((() => { const h = new Date(Date.parse(k.issued) + 20700000).getUTCHours(); return !(h >= 6 && h < 18); })() ? T("भोलि दिउँसो", "Tomorrow") : T("आज राति", "Tonight"))}. </b>${esc(T(k.night_ne, k.night_en))}${deg(k.night_from_c, k.night_to_c)}</p>
          ${G.stormFlag(blob)}
          <details class="wxmore">
            <summary><span class="ne-only">थप हेर्नुहोस्</span><span class="en-only">See more</span></summary>
            <p class="hisum">${T("देशको २४ घण्टा", "Country, 24 hours")}</p>
            <p class="hin"><b>${((() => { const h = new Date(Date.parse(c.issued) + 20700000).getUTCHours(); return !(h >= 6 && h < 18); })() ? T("आज राति", "Tonight") : T("आज दिउँसो", "This afternoon"))}. </b>${esc(T(c.day_ne, c.day_en))}</p>
            <p class="hin"><b>${((() => { const h = new Date(Date.parse(c.issued) + 20700000).getUTCHours(); return !(h >= 6 && h < 18); })() ? T("भोलि दिउँसो", "Tomorrow") : T("आज राति", "Tonight"))}. </b>${esc(T(c.night_ne, c.night_en))}</p>
            ${c.en_note_en ? `<p class="meta wxenote">${esc(T(c.en_note_ne, c.en_note_en))}</p>${G.lang !== "ne" && c.dhm_day_en ? `<details class="wxmore"><summary>The department's own English text</summary><p class="hin"><b>1. </b>${esc(c.dhm_day_en)}</p><p class="hin"><b>2. </b>${esc(c.dhm_night_en || "")}</p></details>` : ""}` : ""}
            <p class="meta"><a class="wxsrc" href="${esc(c.url)}" target="_blank" rel="noopener">${T("देशको पूर्वानुमान", "Country forecast")} ↗</a></p>
          </details>
          <p class="meta"><a class="wxsrc" href="${esc(k.url)}" target="_blank" rel="noopener">${T("सहरको पूर्वानुमान", "City forecast")} ↗</a></p>
          <p class="meta">${T("जारी", "Issued")} ${G.npt(c.issued)}. ${T("यो नियमित पूर्वानुमान हो। यसबाट सतर्कता सूचना बनाइँदैन।", "This is a routine forecast. It is not turned into an alert.")}</p>`;
      }
    }
    const fc = act[0] || items[0];
    const b5 = wx && wx.bulletin5, today = new Date(now + G.tzMs).toISOString().slice(0, 10), dT = b5 && b5.days ? b5.days.find((x) => x.ad === today) : null;
    const WXLC = { orange: "#f7941d", red: "#e2231a" };
    /* No weather alert in force and a bulletin newer than the last alert: show the bulletin, not an expired alert. */
    const newer = !act.length && b5 && (!fc || Date.parse(b5.issued) > Date.parse(fc.sent));
    document.getElementById("wxfc").innerHTML = `<h2 style="margin-top:0">${T("पूर्वानुमान", "Forecast")}</h2>` + (newer ? `
      <div class="ahead"><span class="tag live">${T("५ दिने सतर्कता", "5-day alert")}</span>${dT ? `<span class="tag wxlvt lv-${dT.level}">${T(...G.wxSay(dT.level, dT))}</span>` : ""}</div>
      <p class="bigmsg">${esc(dT && dT.level !== "green" ? T(dT.head_ne || G.wxSay(dT.level, dT)[0], dT.head_en || G.wxSay(dT.level, dT)[1]) : dT ? T("आज मौसम सतर्कता छैन", "No weather alert today") : T("आजको मौसम बुलेटिन गतिमा छैन", "Gati does not hold today's weather bulletin"))}</p><p>${esc(T(b5.advisory_ne, b5.advisory_en))}</p>
      <p class="meta">${T("स्रोत", "Source")}: <a href="${esc(b5.url)}" target="_blank" rel="noopener">${T("जल तथा मौसम विज्ञान विभाग", "Dept. of Hydrology and Meteorology")}</a> · ${T("स्रोतको समय", "Source time")}: ${G.npt(b5.issued)} · ${G.trustChip(b5.trust)}</p>` : fc ? `
      <div class="ahead">${G.sevChip(fc.severity)}${Date.parse(fc.expires) > now ? `<span class="tag live">${T("चालु", "Active")}</span>` : `<span class="tag exp">${T("म्याद सकियो", "Expired")}</span>`}</div>
      <p class="bigmsg">${esc(fc.info[G.lang].headline)}</p><p>${esc(fc.info[G.lang].description)}</p>${src(fc)}`
      + act.filter((a) => a !== fc && a.info.en.params["gati:newerReference"]).map((a) => `<div class="na" style="margin-top:var(--s3)">${G.trustChip(a.trust)} ${esc(a.info[G.lang].headline)} <span class="meta">(${G.npt(a.info.en.params["gati:sourceTime"] || a.sent)})</span><br>${T("नयाँ सन्दर्भ", "Newer reference")}: <a href="${R}alerts/${esc(a.info.en.params["gati:newerReferenceId"])}/">${T("आधिकारिक ५ दिने बुलेटिन", "Official 5-day bulletin")}</a></div>`).join("")
      : `<div class="na"><strong>${T("उपलब्ध छैन", "Not available")}</strong></div>`);
    const my = G.district.get(), dn = my && D ? (D.find((d) => d.code === my) || {}) : null;
    const mine = act.filter((a) => !a.districts.length || a.districts.includes(my));
    document.getElementById("wxmine").innerHTML = `<h2 style="margin-top:0">${T("मेरो जिल्लाको ३ दिने अनुमान", "3-day outlook for my district")}</h2>` + (!my
      ? `<div class="na">${T("माथि \"मेरो जिल्ला\" छान्नुहोस्।", "Choose \"My district\" above.")}</div>`
      : mine.length ? `<p class="bigmsg">📍 ${esc(T(dn.ne, dn.en))}</p>` + mine.map((a) => `<p>${esc(a.info[G.lang].headline)}</p>${a.districts.length ? "" : `<p class="meta">${T("यो पूर्वानुमान देशभरका लागि हो; जिल्लाअनुसार छुट्टै छैन।", "This forecast is national; the source text does not break it down by district.")}</p>`}${src(a)}`).join("")
      : `<div class="na"><strong>${esc(T(dn.ne, dn.en))}</strong>: ${T("यो जिल्लाका लागि गतिमा चालु पूर्वानुमान छैन। खतरा छैन भन्ने होइन।", "No active forecast in Gati for this district. That does not mean there is no risk.")}</div>`);
    /* Today, district by district: a district without a DHM warning says so, instead of showing nothing. */
    const dbox = document.getElementById("wxdist");
    if (dbox && D && b5) {
      const d0 = dT;
      const PV = { NP01: ["कोशी", "Koshi"], NP02: ["मधेश", "Madhesh"], NP03: ["बागमती", "Bagmati"], NP04: ["गण्डकी", "Gandaki"], NP05: ["लुम्बिनी", "Lumbini"], NP06: ["कर्णाली", "Karnali"], NP07: ["सुदूरपश्चिम", "Sudurpashchim"] };
      const named = (c) => act.find((a) => a.districts.includes(c));
      const lv = (d) => G.wxLevel(d0, d.code);
      const st = D.map((d) => ({ d, lv: lv(d), a: named(d.code) })), hot = st.filter((x) => x.lv !== "green" || x.a), calm = st.filter((x) => x.lv === "green" && !x.a);
      const nm = (d) => esc(T(d.ne, d.en)), by = (list) => Object.keys(PV).map((pv) => [pv, list.filter((x) => x.d.code.slice(0, 4) === pv)]).filter((g) => g[1].length);
      const mineRow = my && st.find((x) => x.d.code === my);
      const none = T("आज सतर्कता जारी छैन", "No alert issued today");
      const line = (x) => (x.lv !== "green" ? T(...G.wxSay(x.lv, d0)) + " · " + (d0.areas ? T("आजको सतर्कता नक्साले यो जिल्ला समेट्छ", "today's alert map covers this district") : T("आजको सतर्कताले यो प्रदेश समेट्छ", "today's alert covers this province")) : x.a ? esc(x.a.info[G.lang].headline) : none);
      dbox.hidden = false;
      dbox.innerHTML = !d0 ? `<h2 style="margin-top:0">${T("आजको सतर्कता, जिल्लाअनुसार", "Today's alert, by district")}</h2><div class="na">${T("आजको मौसम बुलेटिन गतिमा छैन। मौसम विभागको साइटमा हेर्नुहोस्।", "Gati does not hold today's weather bulletin. Check the weather department's site.")} <a href="${esc(b5.url)}" target="_blank" rel="noopener">${T("आधिकारिक स्रोत", "Official source")} ↗</a></div>`
        : d0.areasNA ? `<h2 style="margin-top:0">${T("आजको सतर्कता, जिल्लाअनुसार", "Today's alert, by district")}</h2><div class="na"><strong>${T("आज मौसम सतर्कता छ।", "There is a weather alert today.")}</strong> ${esc(T(d0.ne, d0.en))} ${T("हजुरको जिल्ला पर्छ कि पर्दैन, आधिकारिक बुलेटिनमा हेर्नुहोस्।", "See the official bulletin for whether your district is included.")} <a href="${esc(b5.url)}" target="_blank" rel="noopener">${T("आधिकारिक स्रोत", "Official source")} ↗</a></div>`
        : `<h2 style="margin-top:0">${T("आजको सतर्कता, जिल्लाअनुसार", "Today's alert, by district")}</h2>
        ${mineRow ? `<p class="wxdmine ${mineRow.lv !== "green" || mineRow.a ? "hot" : "ok"}"><b>📍 ${nm(mineRow.d)}:</b> ${line(mineRow)}</p>` : ""}
        <p class="wxdsum"><b>${hot.length ? T(`${G.num(hot.length)} जिल्लामा आज सतर्कता छ; ${G.num(calm.length)} जिल्लामा छैन।`, `${hot.length} district${hot.length > 1 ? "s" : ""} under an alert today; none issued for the other ${calm.length}.`) : T("आज ७७ वटै जिल्लामा सतर्कता जारी छैन।", "No alert issued today in any of the 77 districts.")}</b></p>
        ${hot.length ? `<ul class="wxdhot">${["red", "orange", "yellow"].map((k) => by(hot.filter((x) => x.lv === k)).map(([pv, l]) => `<li class="lv-${k}"><b>${T(...PV[pv])} · ${T(...G.wxSay(k, d0))}:</b> ${l.map((x) => nm(x.d)).join(", ")}</li>`).join("")).join("")}${hot.filter((x) => x.lv === "green").map((x) => `<li><b>${nm(x.d)}:</b> ${line(x)}</li>`).join("")}</ul>` : ""}
        <details class="wxdall"><summary>${T(`सतर्कता सूचना नभएका ${G.num(calm.length)} जिल्ला हेर्नुहोस्`, `See the ${calm.length} districts with no alert`)}</summary>
        ${by(calm).map(([pv, l]) => `<p><b>${T(...PV[pv])}:</b> ${l.map((x) => nm(x.d)).join(", ")}</p>`).join("")}</details>
        <p class="meta">${T("स्रोत", "Source")}: <a href="${esc(b5.url)}" target="_blank" rel="noopener">${T("जल तथा मौसम विज्ञान विभाग", "Dept. of Hydrology and Meteorology")}</a> · ${T("जारी", "issued")} ${G.npt(b5.issued)}. ${d0.areas ? T("जिल्लाका नाम गतिले आधिकारिक सतर्कता नक्साबाट पढेको हो। ", "Gati read the district names from the official alert map. ") : ""}${T("सतर्कता सूचना नहुनु भनेको जोखिम नै छैन भन्ने होइन।", "No alert does not mean no risk.")}</p>`;
    }
    const box5 = document.getElementById("wx5");
    if (box5 && b5) box5.innerHTML = `<div class="sechead" style="margin-top:0"><h2>${T("५ दिने सतर्कता समयरेखा", "5-day alert timeline")}</h2>${G.trustChip(b5.trust)}</div>
      <ol class="wxtl">${b5.days.map((d) => `<li class="wxtd lv-${d.level}"${WXLC[d.level] ? ` style="border-top-color:${WXLC[d.level]}"` : ""}><span class="wxdot" aria-hidden="true"></span><b>${G.bsDay(d)}</b><span class="wxlv">${T(...G.wxSay(d.level, d))}</span><p>${esc(T(d.ne, d.en))}</p></li>`).join("")}</ol>
      <p class="meta">${T("स्रोत", "Source")}: <a href="${esc(b5.url)}" target="_blank" rel="noopener">${T("जल तथा मौसम विज्ञान विभाग", "Dept. of Hydrology and Meteorology")} @NMD_Weather</a> · ${T("जारी", "Issued")} ${G.npt(b5.issued)} · ${T("प्रकाशित", "Posted")} ${G.npt(b5.posted)} · ${T("मौसम जानकारी फोन ११५५", "Weather information phone 1155")}</p>`;
    // warning map: latest official DHM warning item, colour districts only if it names them
    const w = warn[0];
    if (!map && window.L && geo) {
      map = L.map("wxmap", { zoomSnap: 0.1, scrollWheelZoom: false, attributionControl: true });
      map.attributionControl.setPrefix("").addAttribution("COD-AB, Survey Department / OCHA HDX · Open Knowledge Nepal");
      map.fitBounds([[26.35, 80.06], [30.48, 88.2]]);
    }
    const byDist = dT && (dT.areas || dT.level === "green");
    if (map && byDist) {
      /* The bulletin covers today: colour each district at its own level, whether or not an alert was relayed for it. */
      if (layer) map.removeLayer(layer);
      const FL = { yellow: ["#b59a00", "#F5D90A"], orange: ["#b8650a", "#f7941d"], red: ["#9e1810", "#e2231a"] };
      layer = L.geoJSON(geo, { style: (f) => { const c = FL[G.wxLevel(dT, f.properties.code)]; return c ? { color: c[0], weight: 1, fillOpacity: 0.9, fillColor: c[1] } : { color: "#c9d3dd", weight: 0.8, fillOpacity: 1, fillColor: "#7ED957" }; }, interactive: false }).addTo(map);
      document.getElementById("wxmapnote").innerHTML = `${esc(G.bsDay(dT))}: ${dT.level === "green" ? T("आज सबै जिल्लामा मौसम सतर्कता छैन।", "No weather alert in any district today.") : esc(T(b5.map_note_ne, b5.map_note_en))} <a href="${esc(b5.url)}" target="_blank" rel="noopener">${T("आधिकारिक स्रोत", "Official source")} ↗</a> · ${T("जारी", "issued")} ${G.npt(b5.issued)}`;
    } else if (map) {
      if (layer) map.removeLayer(layer);
      const live = w && Date.parse(w.expires) > now, na = !!(dT && dT.areasNA);   /* na: the day has an alert but its districts can't be read, so no district is painted as clear */
      const RANK = { yellow: 1, orange: 2, red: 3 }, wd = b5 && w && w.identifier === b5.id ? b5.days.filter((d) => RANK[d.level]).sort((a, b) => RANK[b.level] - RANK[a.level])[0] : null, yd = wd ? wd.provinces || [] : [], FILL = { yellow: ["#b59a00", "#F5D90A"], orange: ["#b8650a", "#f7941d"], red: ["#9e1810", "#e2231a"] }[wd ? wd.level : "yellow"];
      layer = L.geoJSON(geo, { style: (f) => yd.includes(f.properties.province) ? { color: FILL[0], weight: 0.8, dashArray: "3 3", fillOpacity: 0.55, fillColor: FILL[1] } : ({ color: "#c9d3dd", weight: 0.8, fillOpacity: 1, fillColor: live && w.districts.includes(f.id) ? G.SEVCOLOR[w.severity] : live && !na ? "#7ED957" : "#eef2f6" }), interactive: false }).addTo(map);
      document.getElementById("wxmapnote").innerHTML = yd.length ? `${esc(G.bsDay(wd))}: ${esc(T(b5.map_note_ne, b5.map_note_en))}${wd.level === "yellow" ? " " + T("बाँकी जिल्लामा सतर्कता छैन।", "No alert for the rest.") : ""} <a href="${esc(b5.url)}" target="_blank" rel="noopener">${T("आधिकारिक स्रोत", "Official source")} ↗</a>` : w ? (live ? T("आधिकारिक सतर्कता नक्सा अनुसार रङ।", "Coloured from the official alert map.") : T(`पछिल्लो आधिकारिक सतर्कता नक्सा (${G.npt(w.info.ne.params["gati:sourceTime"] || w.sent)}) को म्याद सकिएको छ; त्यसपछिको नक्सा जाँच्न सकिएन, त्यसैले जिल्लामा रङ छैन।`, `The latest official alert map in Gati (${G.npt(w.info.en.params["gati:sourceTime"] || w.sent)}) has expired; a newer one could not be checked, so no district is coloured.`))
        + ` <a href="${esc(wx.official.warningUrl)}" target="_blank" rel="noopener">${T("आधिकारिक सतर्कता नक्सा", "Official alert map")} ↗</a> · <a href="${R}alerts/${esc(w.identifier)}/">${esc(w.info[G.lang].headline)}</a>` : T("सतर्कता नक्सा उपलब्ध छैन।", "Alert map not available.");
    }
    /* measured station rain is drawn at the top of the page; do not repeat it here as "not available" */
    if (wx && wx.station_obs && !wx.rainfall) document.getElementById("wxrain").remove();
    else document.getElementById("wxrain").innerHTML = `<h2 style="margin-top:0">${T("२४ घण्टाको वर्षा", "24 h rainfall")}</h2>` + (wx && wx.rainfall ? "" :
      `<div class="na"><strong>${T("उपलब्ध छैन", "Not available")}</strong>. ${esc(T(wx.rainfall_note_ne, wx.rainfall_note_en))} ${T("अन्तिम जाँच", "Last checked")}: ${G.npt(wx.checked)} · <a href="${esc(wx.rainfallUrl)}" target="_blank" rel="noopener">${T("आधिकारिक स्रोत", "Official source")} ↗</a></div>`);
    document.getElementById("wxnote").innerHTML = wx ? `${esc(T(wx.note_ne, wx.note_en))} <a href="${esc(wx.official.url)}" target="_blank" rel="noopener">mfd.gov.np ↗</a>` : "";
    const box = document.getElementById("mydist");
    G.district.name(my).then((n) => { box.innerHTML = `<button type="button" class="dpick" id="myd">📍 ${T("मेरो जिल्ला", "My district")}: <b>${n ? esc(n) : T("छान्नुहोस्", "Choose")}</b> ▾</button>`; document.getElementById("myd").onclick = () => G.district.open(draw); });
  }
  draw(); G.onLang(draw);
})();
