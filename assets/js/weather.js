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
        cast.innerHTML = `<h2><span class="ne-only">DHM पूर्वानुमान, चेतावनी होइन</span><span class="en-only">DHM forecast, not a warning</span></h2>
          <p class="hisum">${esc(T(k.name_ne, k.name_en))}</p>
          <p class="hin"><b>${T("आज दिउँसो", "This afternoon")}. </b>${esc(T(k.day_ne, k.day_en))}${deg(k.day_from_c, k.day_to_c)}${rain}</p>
          <p class="hin"><b>${T("आज राति", "Tonight")}. </b>${esc(T(k.night_ne, k.night_en))}${deg(k.night_from_c, k.night_to_c)}</p>
          ${G.stormFlag(blob)}
          <details class="wxmore">
            <summary><span class="ne-only">थप हेर्नुहोस्</span><span class="en-only">See more</span></summary>
            <p class="hisum">${T("देशको २४ घण्टा", "Country, 24 hours")}</p>
            <p class="hin"><b>${T("आज दिउँसो", "This afternoon")}. </b>${esc(T(c.day_ne, c.day_en))}</p>
            <p class="hin"><b>${T("आज राति", "Tonight")}. </b>${esc(T(c.night_ne, c.night_en))}</p>
            ${c.en_note_en ? `<p class="meta wxenote">${esc(T(c.en_note_ne, c.en_note_en))}</p>${G.lang !== "ne" && c.dhm_day_en ? `<details class="wxmore"><summary>DHM's own English text</summary><p class="hin"><b>1. </b>${esc(c.dhm_day_en)}</p><p class="hin"><b>2. </b>${esc(c.dhm_night_en || "")}</p></details>` : ""}` : ""}
            <p class="meta"><a class="wxsrc" href="${esc(c.url)}" target="_blank" rel="noopener">${T("देशको पूर्वानुमान", "Country forecast")} ↗</a></p>
          </details>
          <p class="meta"><a class="wxsrc" href="${esc(k.url)}" target="_blank" rel="noopener">${T("सहरको पूर्वानुमान", "City forecast")} ↗</a></p>
          <p class="meta">${T("जारी", "Issued")} ${G.npt(c.issued)}. ${T("यो नियमित पूर्वानुमान हो। यसबाट चेतावनी बनाइँदैन।", "This is a routine forecast. It is not turned into a warning.")}</p>`;
      }
    }
    const fc = act[0] || items[0];
    const b5 = wx && wx.bulletin5, today = new Date(now + G.tzMs).toISOString().slice(0, 10), dT = b5 && b5.days ? b5.days.find((x) => x.ad === today) : null;
    const WXLV = { green: ["हरियो: चेतावनी छैन", "Green: no warning"], yellow: ["पहेँलो: अद्यावधिक रहनुहोस्", "Yellow: be updated"], orange: ["सुन्तले: सतर्क रहनुहोस्", "Orange: be prepared"], red: ["रातो: कारबाही गर्नुहोस्", "Red: take action"] }, WXLC = { orange: "#f7941d", red: "#e2231a" };
    /* No weather alert in force and a bulletin newer than the last alert: show the bulletin, not an expired alert. */
    const newer = !act.length && b5 && (!fc || Date.parse(b5.issued) > Date.parse(fc.sent));
    document.getElementById("wxfc").innerHTML = `<h2 style="margin-top:0">${T("पूर्वानुमान", "Forecast")}</h2>` + (newer ? `
      <div class="ahead"><span class="tag live">${T("DHM ५ दिने चेतावनी", "DHM 5-day warning")}</span>${dT ? `<span class="tag wxlvt lv-${dT.level}">${T(...(WXLV[dT.level] || WXLV.green))}</span>` : ""}</div>
      <p class="bigmsg">${esc(dT && dT.level !== "green" ? T(dT.head_ne || WXLV[dT.level][0], dT.head_en || WXLV[dT.level][1]) : dT ? T("आज DHM को मौसम चेतावनी छैन", "No DHM weather warning today") : T("आजको DHM बुलेटिन गतिमा छैन", "Gati does not hold DHM's bulletin for today"))}</p><p>${esc(T(b5.advisory_ne, b5.advisory_en))}</p>
      <p class="meta">${T("स्रोत", "Source")}: <a href="${esc(b5.url)}" target="_blank" rel="noopener">${T("जल तथा मौसम विज्ञान विभाग", "DHM")}</a> · ${T("स्रोतको समय", "Source time")}: ${G.npt(b5.issued)} · ${G.trustChip(b5.trust)}</p>` : fc ? `
      <div class="ahead">${G.sevChip(fc.severity)}${Date.parse(fc.expires) > now ? `<span class="tag live">${T("चालु", "Active")}</span>` : `<span class="tag exp">${T("म्याद सकियो", "Expired")}</span>`}</div>
      <p class="bigmsg">${esc(fc.info[G.lang].headline)}</p><p>${esc(fc.info[G.lang].description)}</p>${src(fc)}`
      + act.filter((a) => a !== fc && a.info.en.params["gati:newerReference"]).map((a) => `<div class="na" style="margin-top:var(--s3)">${G.trustChip(a.trust)} ${esc(a.info[G.lang].headline)} <span class="meta">(${G.npt(a.info.en.params["gati:sourceTime"] || a.sent)})</span><br>${T("नयाँ सन्दर्भ", "Newer reference")}: <a href="${R}alerts/${esc(a.info.en.params["gati:newerReferenceId"])}/">${T("DHM को आधिकारिक ५ दिने बुलेटिन", "DHM official 5-day bulletin")}</a></div>`).join("")
      : `<div class="na"><strong>${T("उपलब्ध छैन", "Not available")}</strong></div>`);
    const my = G.district.get(), dn = my && D ? (D.find((d) => d.code === my) || {}) : null;
    const mine = act.filter((a) => !a.districts.length || a.districts.includes(my));
    document.getElementById("wxmine").innerHTML = `<h2 style="margin-top:0">${T("मेरो जिल्लाको ३ दिने अनुमान", "3-day outlook for my district")}</h2>` + (!my
      ? `<div class="na">${T("माथि \"मेरो जिल्ला\" छान्नुहोस्।", "Choose \"My district\" above.")}</div>`
      : mine.length ? `<p class="bigmsg">📍 ${esc(T(dn.ne, dn.en))}</p>` + mine.map((a) => `<p>${esc(a.info[G.lang].headline)}</p>${a.districts.length ? "" : `<p class="meta">${T("यो पूर्वानुमान देशभरका लागि हो; जिल्लाअनुसार छुट्टै छैन।", "This forecast is national; DHM text does not break it down by district.")}</p>`}${src(a)}`).join("")
      : `<div class="na"><strong>${esc(T(dn.ne, dn.en))}</strong>: ${T("यो जिल्लाका लागि गतिमा चालु पूर्वानुमान छैन। खतरा छैन भन्ने होइन।", "No active forecast in Gati for this district. That does not mean there is no risk.")}</div>`);
    /* Today, district by district: a district without a DHM warning says so, instead of showing nothing. */
    const dbox = document.getElementById("wxdist");
    if (dbox && D && b5) {
      const d0 = dT;
      const PV = { NP01: ["कोशी", "Koshi"], NP02: ["मधेश", "Madhesh"], NP03: ["बागमती", "Bagmati"], NP04: ["गण्डकी", "Gandaki"], NP05: ["लुम्बिनी", "Lumbini"], NP06: ["कर्णाली", "Karnali"], NP07: ["सुदूरपश्चिम", "Sudurpashchim"] };
      const LVW = { yellow: ["अद्यावधिक रहनुहोस्", "Be updated"], orange: ["सतर्क रहनुहोस्", "Be prepared"], red: ["कारबाही गर्नुहोस्", "Take action"] };
      const named = (c) => act.find((a) => a.districts.includes(c));
      const lv = (d) => G.wxLevel(d0, d.code);
      const st = D.map((d) => ({ d, lv: lv(d), a: named(d.code) })), hot = st.filter((x) => x.lv !== "green" || x.a), calm = st.filter((x) => x.lv === "green" && !x.a);
      const nm = (d) => esc(T(d.ne, d.en)), by = (list) => Object.keys(PV).map((pv) => [pv, list.filter((x) => x.d.code.slice(0, 4) === pv)]).filter((g) => g[1].length);
      const mineRow = my && st.find((x) => x.d.code === my);
      const none = T("आज चेतावनी जारी छैन", "No warning issued today");
      const line = (x) => (x.lv !== "green" ? T(...LVW[x.lv]) + " · " + (d0.areas ? T("DHM को आजको चेतावनी नक्सामा यो जिल्ला रङ्गिएको छ", "this district is coloured on DHM's warning map today") : T("DHM को आजको चेतावनीले यो प्रदेश समेट्छ", "DHM's warning today covers this province")) : x.a ? esc(x.a.info[G.lang].headline) : none);
      dbox.hidden = false;
      dbox.innerHTML = !d0 ? `<h2 style="margin-top:0">${T("आजको चेतावनी, जिल्लाअनुसार", "Today's warning, by district")}</h2><div class="na">${T("आजको DHM बुलेटिन गतिमा छैन। DHM मा हेर्नुहोस्।", "Gati does not hold DHM's bulletin for today. Check DHM.")} <a href="${esc(b5.url)}" target="_blank" rel="noopener">DHM ↗</a></div>`
        : `<h2 style="margin-top:0">${T("आजको चेतावनी, जिल्लाअनुसार", "Today's warning, by district")}</h2>
        ${mineRow ? `<p class="wxdmine ${mineRow.lv !== "green" || mineRow.a ? "hot" : "ok"}"><b>📍 ${nm(mineRow.d)}:</b> ${line(mineRow)}</p>` : ""}
        <p class="wxdsum"><b>${hot.length ? T(`${G.num(hot.length)} जिल्लामा आज चेतावनी छ; ${G.num(calm.length)} जिल्लामा छैन।`, `${hot.length} district${hot.length > 1 ? "s" : ""} under a warning today; none issued for the other ${calm.length}.`) : T("आज ७७ वटै जिल्लामा चेतावनी जारी छैन।", "No warning issued today in any of the 77 districts.")}</b></p>
        ${hot.length ? `<ul class="wxdhot">${["red", "orange", "yellow"].map((k) => by(hot.filter((x) => x.lv === k)).map(([pv, l]) => `<li class="lv-${k}"><b>${T(...PV[pv])} · ${T(...LVW[k])}:</b> ${l.map((x) => nm(x.d)).join(", ")}</li>`).join("")).join("")}${hot.filter((x) => x.lv === "green").map((x) => `<li><b>${nm(x.d)}:</b> ${line(x)}</li>`).join("")}</ul>` : ""}
        <details class="wxdall"><summary>${T(`चेतावनी नभएका ${G.num(calm.length)} जिल्ला हेर्नुहोस्`, `See the ${calm.length} districts with no warning`)}</summary>
        ${by(calm).map(([pv, l]) => `<p><b>${T(...PV[pv])}:</b> ${l.map((x) => nm(x.d)).join(", ")}</p>`).join("")}</details>
        <p class="meta">${T("स्रोत", "Source")}: <a href="${esc(b5.url)}" target="_blank" rel="noopener">DHM</a> · ${T("जारी", "issued")} ${G.npt(b5.issued)}. ${d0.areas ? T("जिल्लाका नाम गतिले DHM को नक्साबाट पढेको हो। ", "Gati read the district names from DHM's map. ") : ""}${T("चेतावनी नहुनु भनेको जोखिम नै छैन भन्ने होइन।", "No warning does not mean no risk.")}</p>`;
    }
    const box5 = document.getElementById("wx5");
    if (box5 && b5) box5.innerHTML = `<div class="sechead" style="margin-top:0"><h2>${T("५ दिने चेतावनी समयरेखा", "5-day warning timeline")}</h2>${G.trustChip(b5.trust)}</div>
      <ol class="wxtl">${b5.days.map((d) => `<li class="wxtd lv-${d.level}"${WXLC[d.level] ? ` style="border-top-color:${WXLC[d.level]}"` : ""}><span class="wxdot" aria-hidden="true"></span><b>${G.bsDay(d)}</b><span class="wxlv">${T(...(WXLV[d.level] || WXLV.green))}</span><p>${esc(T(d.ne, d.en))}</p></li>`).join("")}</ol>
      <p class="meta">${T("स्रोत", "Source")}: <a href="${esc(b5.url)}" target="_blank" rel="noopener">DHM @NMD_Weather</a> · ${T("जारी", "Issued")} ${G.npt(b5.issued)} · ${T("प्रकाशित", "Posted")} ${G.npt(b5.posted)} · ${T("मौसम जानकारी फोन ११५५", "Weather information phone 1155")}</p>`;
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
      document.getElementById("wxmapnote").innerHTML = `${esc(G.bsDay(dT))}: ${dT.level === "green" ? T("DHM को ५ दिने चेतावनी नक्सामा आज सबै जिल्ला हरियो (चेतावनी छैन)।", "All districts are green (no warning) today on DHM's 5-day warning map.") : esc(T(b5.map_note_ne, b5.map_note_en))} <a href="${esc(b5.url)}" target="_blank" rel="noopener">DHM ↗</a> · ${T("जारी", "issued")} ${G.npt(b5.issued)}`;
    } else if (map) {
      if (layer) map.removeLayer(layer);
      const live = w && Date.parse(w.expires) > now;
      const RANK = { yellow: 1, orange: 2, red: 3 }, wd = b5 && w && w.identifier === b5.id ? b5.days.filter((d) => RANK[d.level]).sort((a, b) => RANK[b.level] - RANK[a.level])[0] : null, yd = wd ? wd.provinces || [] : [], FILL = { yellow: ["#b59a00", "#F5D90A"], orange: ["#b8650a", "#f7941d"], red: ["#9e1810", "#e2231a"] }[wd ? wd.level : "yellow"];
      layer = L.geoJSON(geo, { style: (f) => yd.includes(f.properties.province) ? { color: FILL[0], weight: 0.8, dashArray: "3 3", fillOpacity: 0.55, fillColor: FILL[1] } : ({ color: "#c9d3dd", weight: 0.8, fillOpacity: 1, fillColor: live && w.districts.includes(f.id) ? G.SEVCOLOR[w.severity] : live ? "#7ED957" : "#eef2f6" }), interactive: false }).addTo(map);
      document.getElementById("wxmapnote").innerHTML = yd.length ? `${esc(G.bsDay(wd))}: ${esc(T(b5.map_note_ne, b5.map_note_en))}${wd.level === "yellow" ? " " + T("बाँकी हरियो (चेतावनी छैन)।", "Rest green (no warning).") : ""} <a href="${esc(b5.url)}" target="_blank" rel="noopener">DHM ↗</a>` : w ? (live ? T("DHM को चेतावनी नक्सा अनुसार रङ।", "Coloured from DHM's warning map.") : T(`DHM को पछिल्लो चेतावनी नक्सा (${G.npt(w.info.ne.params["gati:sourceTime"] || w.sent)}) को म्याद सकिएको छ; त्यसपछिको नक्सा जाँच्न सकिएन, त्यसैले जिल्लामा रङ छैन।`, `DHM's latest warning map in Gati (${G.npt(w.info.en.params["gati:sourceTime"] || w.sent)}) has expired; a newer one could not be checked, so no district is coloured.`))
        + ` <a href="${esc(wx.official.warningUrl)}" target="_blank" rel="noopener">${T("DHM चेतावनी नक्सा", "DHM warning map")} ↗</a> · <a href="${R}alerts/${esc(w.identifier)}/">${esc(w.info[G.lang].headline)}</a>` : T("चेतावनी नक्सा उपलब्ध छैन।", "Warning map not available.");
    }
    /* measured station rain is drawn at the top of the page; do not repeat it here as "not available" */
    if (wx && wx.station_obs && !wx.rainfall) document.getElementById("wxrain").remove();
    else document.getElementById("wxrain").innerHTML = `<h2 style="margin-top:0">${T("२४ घण्टाको वर्षा", "24 h rainfall")}</h2>` + (wx && wx.rainfall ? "" :
      `<div class="na"><strong>${T("उपलब्ध छैन", "Not available")}</strong>. ${esc(T(wx.rainfall_note_ne, wx.rainfall_note_en))} ${T("अन्तिम जाँच", "Last checked")}: ${G.npt(wx.checked)} · <a href="${esc(wx.rainfallUrl)}" target="_blank" rel="noopener">DHM ↗</a></div>`);
    document.getElementById("wxnote").innerHTML = wx ? `${esc(T(wx.note_ne, wx.note_en))} <a href="${esc(wx.official.url)}" target="_blank" rel="noopener">mfd.gov.np ↗</a>` : "";
    const box = document.getElementById("mydist");
    G.district.name(my).then((n) => { box.innerHTML = `<button type="button" class="dpick" id="myd">📍 ${T("मेरो जिल्ला", "My district")}: <b>${n ? esc(n) : T("छान्नुहोस्", "Choose")}</b> ▾</button>`; document.getElementById("myd").onclick = () => G.district.open(draw); });
  }
  draw(); G.onLang(draw);
})();
