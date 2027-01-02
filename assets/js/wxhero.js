/* Weather and air: the top of the page. One sky panel that says today's weather in plain words, the five days as a
   row a person can read at a glance, and the measured extremes across DHM's stations. Everything here is DHM's own
   published data that Gati already holds (5-day warning, 24-hour forecast, station observations); the colours are
   DHM's warning levels said in words. Nothing is forecast by Gati. */
(function () {
  "use strict";
  const G = window.Gati, main = document.querySelector("body[data-page=weather] main"); if (!G || !main) return;
  const T = (ne, en) => (G.lang === "ne" ? ne : en), E = G.esc, N = (v) => G.num(String(v));
  const box = document.createElement("section"); box.id = "wxhero"; box.className = "wxhero"; box.setAttribute("aria-live", "polite");
  const hero = main.querySelector(".phd") || main.querySelector(".hero"); (hero || main.firstElementChild).after(box);
  const LV = { green: ["ok", "सतर्कता छैन", "No alert", "#16a34a"], yellow: ["warn", "मौसम खराब हुन सक्छ", "Bad weather possible", "#EAB308"], orange: ["warn2", "तयार रहनुहोस्", "Be prepared", "#F28C1E"], red: ["bad", "तुरुन्त सुरक्षित हुनुहोस्", "Act now", "#DC2626"] };
  const S = 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"';
  const IC = {
    sun: `<svg viewBox="0 0 48 48" ${S}><circle cx="24" cy="24" r="8" fill="#FBBF24" stroke="#F59E0B"/><g stroke="#F59E0B"><path d="M24 6v5M24 37v5M6 24h5M37 24h5M11.300 11.300l3.500 3.500M33.200 33.200l3.500 3.500M11.300 36.700l3.500-3.500M33.200 14.800l3.500-3.500"/></g></svg>`,
    cloud: `<svg viewBox="0 0 48 48" ${S}><circle cx="17" cy="17" r="6" fill="#FBBF24" stroke="#F59E0B"/><path d="M14 35a7 7 0 0 1 1.500-13.800A9.500 9.500 0 0 1 33.500 19 8 8 0 0 1 34 35z" fill="#fff" stroke="#94A3B8"/></svg>`,
    snow: `<svg viewBox="0 0 48 48" ${S}><path d="M13 27a7 7 0 0 1 1.500-13.800A9.500 9.500 0 0 1 32.500 11 8 8 0 0 1 33 27z" fill="#fff" stroke="#94A3B8"/><g stroke="#38BDF8"><path d="M16 33v8M12.500 35l7 4M19.500 35l-7 4M30 33v8M26.500 35l7 4M33.500 35l-7 4"/></g></svg>`,
    rain: `<svg viewBox="0 0 48 48" ${S}><path d="M13 27a7 7 0 0 1 1.500-13.800A9.500 9.500 0 0 1 32.500 11 8 8 0 0 1 33 27z" fill="#fff" stroke="#94A3B8"/><g stroke="#3B82F6"><path d="M16 32l-2 7M24 32l-2 7M32 32l-2 7"/></g></svg>`,
    mist: `<svg viewBox="0 0 48 48" ${S}><path d="M8 18h26M12 25h28M8 32h22M16 39h20" stroke="#94A3B8"/><circle cx="36" cy="13" r="5" fill="#FBBF24" stroke="#F59E0B"/></svg>`,
    moon: `<svg viewBox="0 0 48 48" ${S}><path d="M33 29.500A13 13 0 0 1 18.500 15a11 11 0 1 0 14.500 14.500z" fill="#C7D2FE" stroke="#818CF8"/></svg>`,
    hot: `<svg viewBox="0 0 24 24" ${S}><path d="M12 3a2.500 2.500 0 0 0-2.500 2.500v8a4.500 4.500 0 1 0 5 0v-8A2.500 2.500 0 0 0 12 3z"/><path d="M12 10v6"/></svg>`,
    drop: `<svg viewBox="0 0 24 24" ${S}><path d="M12 3.500c3 4 5.500 6.800 5.500 10a5.500 5.500 0 0 1-11 0c0-3.200 2.500-6 5.500-10z"/></svg>`,
  };
  const pic = (t) => (/snow|हिम/i.test(t) ? "snow" : /rain|shower|thunder|वर्षा|पानी/i.test(t) ? "rain" : /mist|fog|haze|हुस्सु|कुहिरो/i.test(t) ? "mist" : /cloud|बादल|बदली/i.test(t) ? "cloud" : "sun");
  const wd = (iso) => { const d = new Date(iso + "T00:00:00Z").getUTCDay(); return window.BS ? T(BS.WN[d], BS.WE[d]) : ""; };
  const day = (ms) => new Date(ms + G.tzMs).toISOString().slice(0, 10);
  let W = null, sel = "";
  /* what the bulletin says for the day whose card was tapped, under the row of cards */
  const more = (d, l, today) => `<div class="wx5more ${l[0]}" id="wx5more" style="--k:${l[3]}"><p class="wx5mh"><i aria-hidden="true"></i><b>${d.ad === today ? T("आज", "Today") + " · " : ""}${E(wd(d.ad))}, ${G.lang === "ne" ? E(d.bs) : new Date(d.ad + "T12:00:00" + G.tzIso).toLocaleDateString("en-GB", { day: "numeric", month: "long" })}</b><span>${T(l[1], l[2])}</span></p>
      <p>${E(T(d.ne, d.en))}</p><p class="wxsrc"><a href="#wxmap">${T("नक्सामा हेर्नुहोस्", "See it on the map")} ↓</a> · <a href="#wx5">${T("पाँचै दिन", "All five days")} ↓</a></p></div>`;
  function draw() {
    if (!W) return; const b5 = W.bulletin5, kt = W.forecast24 && W.forecast24.kathmandu, co = W.forecast24 && W.forecast24.country, so = W.station_obs, today = day(Date.now());
    const days = (b5 && b5.days) || [], td = days.find((d) => d.ad === today) || days[0], L = td ? LV[td.level] || LV.green : null;
    const hz = (d) => (d.level === "green" ? "sun" : pic((d.hazard || "") + " " + T(d.ne, d.en)));
    const coming = days.filter((d) => d.ad > today && d.level !== "green");
    const head = !td ? T("आजको मौसम सतर्कता उपलब्ध छैन", "Today's weather alert is not available") : td.level === "green" ? T("आज देशभर मौसम सतर्कता छैन", "No weather alert anywhere in Nepal today") : T(`आज: ${L[1]}`, `Today: ${L[2]}`);
    const sub = !td ? "" : td.level !== "green" ? T(td.ne, td.en) : coming.length ? T(`आउँदा दिनमा: ${coming.map((d) => wd(d.ad)).join(", ")} मा सतर्कता छ।`, `Coming days: an alert on ${coming.map((d) => wd(d.ad)).join(", ")}.`) : T("आउँदा चार दिनमा पनि सतर्कता छैन।", "No alert on the next four days either.");
    const st = so && so.stations ? so.stations : [], hot = st.filter((x) => x.tmax_c != null).sort((a, b) => b.tmax_c - a.tmax_c)[0], cold = st.filter((x) => x.tmin_c != null).sort((a, b) => a.tmin_c - b.tmin_c)[0], wet = st.filter((x) => x.rain_mm > 0).sort((a, b) => b.rain_mm - a.rain_mm);
    const stat = (ic, cls, big, lab) => `<div class="wxst ${cls}"><span class="wxsi">${IC[ic]}</span><div><b>${big}</b><small>${lab}</small></div></div>`;
    box.innerHTML = `<div class="wxsky ${L ? L[0] : "ok"}" style="--k:${L ? L[3] : "#16a34a"}">
        <div class="wxnow"><p class="wxk">${T("आधिकारिक स्रोतअनुसार, आज", "Per the official source, today")} · ${td ? E(wd(td.ad)) : ""}</p><h2>${E(head)}</h2><p class="wxsub">${E(sub)}</p>
          ${co ? `<p class="wxco">${((() => { const h = new Date(Date.parse(co.issued) + 20700000).getUTCHours(); return !(h >= 6 && h < 18); })() ? T("आज रातिको पूर्वानुमान: ", "Tonight forecast: ") : "")}${E(T(co.day_ne, co.day_en))}</p>` : ""}
          <p class="wxsrc">${T("स्रोत", "Source")}: <a href="${E((b5 && b5.url) || "https://dhm.gov.np/mfd/")}" target="_blank" rel="noopener">${T("जल तथा मौसम विज्ञान विभाग", "Dept. of Hydrology and Meteorology")}</a>${b5 ? " · " + G.npt(b5.issued) : ""}</p></div>
        ${kt ? `<div class="wxcity"><p class="wxk">${E(T(kt.name_ne, kt.name_en))} · ${T("२४ घण्टा", "24 hours")}</p>
          <div class="wxdn"><div class="wxd"><span class="wxpic">${IC[pic(T(kt.day_ne, kt.day_en))]}</span><b>${kt.day_from_c != null ? N(kt.day_from_c) + "°" : "–"}</b><small>${((() => { const h = new Date(Date.parse(kt.issued) + 20700000).getUTCHours(); return !(h >= 6 && h < 18); })() ? T("आज राति", "Tonight") : T("दिन", "Day"))} · ${E(T(kt.day_ne, kt.day_en))}</small></div>
            <div class="wxd night"><span class="wxpic">${IC[/mist|fog|हुस्सु|कुहिरो/i.test(T(kt.night_ne, kt.night_en)) ? "mist" : "moon"]}</span><b>${kt.night_from_c != null ? N(kt.night_from_c) + "°" : "–"}</b><small>${((() => { const h = new Date(Date.parse(kt.issued) + 20700000).getUTCHours(); return !(h >= 6 && h < 18); })() ? T("भोलि दिउँसो", "Tomorrow") : T("रात", "Night"))} · ${E(T(kt.night_ne, kt.night_en))}</small></div></div>
          ${kt.day_rain_pct != null ? `<p class="wxrainp">${IC.drop}${T("पानी पर्ने सम्भावना", "Chance of rain")} <b>${N(kt.day_rain_pct)}%</b></p>` : ""}</div>` : ""}</div>
      ${days.length ? `<ol class="wx5d" aria-label="${T("५ दिनको सतर्कता", "5-day alert")}">${days.map((d) => { const l = LV[d.level] || LV.green; return `<li class="${l[0]}${d.ad === today ? " on" : ""}${d.ad === sel ? " sel" : ""}" style="--k:${l[3]}"><button type="button" class="wx5b" data-ad="${E(d.ad)}" aria-expanded="${d.ad === sel}" aria-controls="wx5more"><span class="wx5w">${d.ad === today ? T("आज", "Today") : E(wd(d.ad))}</span><span class="wx5p">${IC[hz(d)]}</span><b>${T(l[1], l[2])}</b><small>${G.lang === "ne" ? E(d.bs) : new Date(d.ad + "T12:00:00" + G.tzIso).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</small><span class="wx5c" aria-hidden="true"></span></button></li>`; }).join("")}</ol>${(() => { const d = days.find((x) => x.ad === sel); return d ? more(d, LV[d.level] || LV.green, today) : ""; })()}` : ""}
      ${st.length ? `<div class="wxstats">${hot ? stat("hot", "hot", N(hot.tmax_c) + "°C", T("सबैभन्दा तातो: ", "Warmest: ") + E(T(hot.ne, hot.en))) : ""}${cold ? stat("hot", "cold", N(cold.tmin_c) + "°C", T("सबैभन्दा चिसो: ", "Coldest: ") + E(T(cold.ne, cold.en))) : ""}${stat("drop", wet.length ? "wet" : "dry", wet.length ? N(wet[0].rain_mm) + T(" मि.मि.", " mm") : T("पानी परेन", "No rain"), wet.length ? T("सबैभन्दा बढी वर्षा: ", "Most rain: ") + E(T(wet[0].ne, wet[0].en)) : T(`${N(st.length)} केन्द्रमा नापिएको`, `measured at ${st.length} stations`))}</div><p class="wxsrc">${T("मौसम केन्द्रमा नापिएको, पूर्वानुमान होइन", "Measured at weather stations, not a forecast")} · ${G.npt(so.issued)}</p>` : ""}
      <nav class="wxjump" aria-label="${T("यस पृष्ठमा", "On this page")}"><a href="#mydist">${T("मेरो जिल्ला", "My district")}</a><a href="#wxmap">${T("नक्सा", "Map")}</a><a href="#air">${T("हावा", "Air")}</a><a href="#wxmodel">${T("सहरको पूर्वानुमान", "City forecast")}</a></nav>`;
    main.classList.add("haswxhero");
  }
  /* a day card is a button: a tap opens that day under the row, a second tap closes it */
  box.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest(".wx5b"); if (!b) return; const ad = b.dataset.ad; sel = sel === ad ? "" : ad; draw();
    const again = box.querySelector(`.wx5b[data-ad="${ad}"]`); if (again) again.focus(); });
  G.json("data/weather.json").then((w) => { W = w; draw(); G.onLang(draw); }).catch(() => box.remove());
})();
