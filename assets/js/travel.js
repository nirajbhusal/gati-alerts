/* Travelling in Nepal (travel/): one screen for someone on the move, built phone first.
   From the top: today's four things for a traveller (highways, weather warning, Kathmandu airport, fuel price), a place
   picker that puts the road, the weather warning, the airport and the treks for one destination on a single card,
   what to sort out before leaving, and who to call on the way.
   Nothing here is new data. Every line comes from a file another Gati page already shows, with its source and date,
   and every card links to the page that holds the full detail. Gati gives no advice of its own here. */
(function () {
  "use strict";
  const G = window.Gati, box = document.getElementById("tvl"); if (!G || !box) return;
  const T = (ne, en) => (G.lang === "ne" ? ne : en), E = G.esc, N = (v) => G.num(String(v)), R = G.root;
  const ic = (k, w) => (G.MIC ? G.MIC(k, w || 22) : "");
  const svg = (d, w) => `<svg viewBox="0 0 24 24" width="${w || 22}" height="${w || 22}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${d}</svg>`;
  const PLANE = '<path d="M12 3c.8 0 1.500 1 1.500 2.500V10l7 4v2l-7-2v4.500l2 1.500v1.500L12 20.500l-3.500 1V20l2-1.500V14l-7 2v-2l7-4V5.500C10.500 4 11.200 3 12 3z"/>';
  const PHONE = '<path d="M6.500 3.500h3l1.500 4-2 1.500a11 11 0 0 0 6 6l1.500-2 4 1.500v3a2 2 0 0 1-2.200 2A16.500 16.500 0 0 1 4.500 5.700a2 2 0 0 1 2-2.200z"/>';
  const CHEV = svg('<path d="m9.500 6 6 6-6 6"/>', 18);
  const LIVE = "https://raw.githubusercontent.com/nirajbhusal/gati-alerts/bot/live/airport-weather.json";
  const KEY = "gati-travel-to";

  /* Places people travel to. For each: the road sections from Kathmandu (ids in data/roads.json), the district the weather
     bulletin is read for, the airport in data/airports.json, the treks that start there, and the place Route check ends at. */
  const PLACES = [
    { id: "pokhara", ne: "पोखरा", en: "Pokhara", to: "pokhara", d: "NP0439", dne: "कास्की", den: "Kaski", roads: ["prithvi", "mugling-pokhara"], ap: "VNPR", treks: ["abc", "poonhill", "mardi"] },
    { id: "chitwan", ne: "चितवन", en: "Chitwan", to: "narayanghat", d: "NP0335", dne: "चितवन", den: "Chitwan", roads: ["prithvi", "mugling-narayanghat"], ap: "VNBP", treks: [] },
    { id: "lumbini", ne: "लुम्बिनी", en: "Lumbini", to: "lumbini", d: "NP0548", dne: "रुपन्देही", den: "Rupandehi", roads: ["prithvi", "mugling-narayanghat", "narayanghat-butwal", "butwal-lumbini"], ap: "VNBW", treks: [] },
    { id: "mustang", ne: "मुस्ताङ", en: "Mustang", to: "muktinath", d: "NP0445", dne: "मुस्ताङ", den: "Mustang", roads: ["prithvi", "mugling-pokhara", "pokhara-baglung", "baglung-beni", "beni-jomsom", "jomsom-muktinath"], ap: "VNJS", treks: ["annapurna", "dhaulagiri"] },
    { id: "everest", ne: "सगरमाथा क्षेत्र", en: "Everest region", to: "", d: "NP0111", dne: "सोलुखुम्बु", den: "Solukhumbu", roads: [], ap: "VNLK", treks: ["ebc", "mera"] },
    { id: "langtang", ne: "लाङटाङ", en: "Langtang", to: "dhunche", d: "NP0329", dne: "रसुवा", den: "Rasuwa", roads: ["pasang-lhamu"], ap: "", treks: ["langtang", "gosaikunda"] },
    { id: "manang", ne: "मनाङ", en: "Manang", to: "chame", d: "NP0438", dne: "मनाङ", den: "Manang", roads: ["prithvi", "mugling-pokhara", "dumre-besisahar", "hq-chame"], ap: "", treks: ["annapurna"] },
    { id: "rara", ne: "रारा ताल", en: "Rara Lake", to: "gamgadhi", d: "NP0665", dne: "मुगु", den: "Mugu", roads: ["prithvi", "mugling-narayanghat", "narayanghat-butwal", "butwal-nepalgunj", "ratna", "karnali", "hq-gamgadhi"], ap: "VNJL", treks: [] },
    { id: "janakpur", ne: "जनकपुर", en: "Janakpur", to: "janakpur", d: "NP0217", dne: "धनुषा", den: "Dhanusha", roads: ["bp", "bardibas-itahari", "dhalkebar-janakpur"], ap: "VNJP", treks: [] },
    { id: "ilam", ne: "इलाम", en: "Ilam", to: "ilam", d: "NP0103", dne: "इलाम", den: "Ilam", roads: ["bp", "bardibas-itahari", "itahari-kakarbhitta", "mechi"], ap: "VNCG", treks: [] },
  ];
  const TREKS = { ebc: ["सगरमाथा आधार शिविर", "Everest Base Camp"], mera: ["मेरा पिक", "Mera Peak"], abc: ["अन्नपूर्ण आधार शिविर", "Annapurna Base Camp"], poonhill: ["पुनहिल", "Poon Hill"], mardi: ["मार्दी हिमाल", "Mardi Himal"],
    annapurna: ["अन्नपूर्ण सर्किट", "Annapurna Circuit"], dhaulagiri: ["धौलागिरि", "Dhaulagiri"], langtang: ["लाङटाङ", "Langtang"], gosaikunda: ["गोसाइँकुण्ड", "Gosaikunda"] };
  /* the numbers a traveller needs first; names and numbers are read from data/contacts.json when it loads */
  const CALLS = [["1144", "पर्यटक प्रहरी", "Tourist Police"], ["100", "नेपाल प्रहरी", "Nepal Police"], ["102", "एम्बुलेन्स", "Ambulance"], ["1234", "विपद् हेल्पलाइन", "Disaster helpline"]];
  const WXW = { BR: ["तुवाँलो", "mist"], FG: ["बाक्लो कुहिरो", "fog"], HZ: ["धुम्म", "haze"], FU: ["धुवाँ", "smoke"], RA: ["वर्षा", "rain"], DZ: ["सिमसिम", "drizzle"], SN: ["हिमपात", "snow"], TS: ["मेघगर्जन", "thunderstorm"], SH: ["झरी", "showers"], GR: ["असिना", "hail"], DU: ["धुलो", "dust"] };
  const LVT = { green: "ok", yellow: "yel", orange: "warn", red: "bad" }, RST = { open: "ok", oneway: "warn", blocked: "bad", none: "mute" };

  let D = {}, MET = null, sel = "";
  try { sel = localStorage.getItem(KEY) || ""; } catch (e) {}
  const fromHash = () => { const m = /(?:^|[#&])to=([a-z-]+)/.exec(location.hash); if (m && PLACES.some((p) => p.id === m[1])) sel = m[1]; };
  fromHash();
  if (!PLACES.some((p) => p.id === sel)) sel = "";

  /* dates: the same short forms the home screen uses */
  const MO = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], MN = ["जनवरी", "फेब्रुअरी", "मार्च", "अप्रिल", "मे", "जुन", "जुलाई", "अगस्ट", "सेप्टेम्बर", "अक्टोबर", "नोभेम्बर", "डिसेम्बर"];
  const loc = (iso) => new Date(Date.parse(iso) + G.tzMs);
  const nowDay = () => new Date(Date.now() + G.tzMs).toISOString().slice(0, 10);
  const sday = (iso) => { const x = loc(/T/.test(iso) ? iso : iso + "T12:00:00" + G.tzIso); return T(`${MN[x.getUTCMonth()]} ${N(x.getUTCDate())}`, `${x.getUTCDate()} ${MO[x.getUTCMonth()]}`); };
  const tm = (iso) => { const x = loc(iso), h = x.getUTCHours(), mi = String(x.getUTCMinutes()).padStart(2, "0"), h12 = h % 12 || 12; return T(`${h < 12 ? "बिहान" : h < 16 ? "दिउँसो" : h < 19 ? "साँझ" : "राति"} ${N(h12)}:${N(mi)}`, `${h12}:${mi} ${h < 12 ? "AM" : "PM"}`); };
  const when = (iso) => (loc(iso).toISOString().slice(0, 10) === nowDay() ? T(`आज ${tm(iso)}`, `today ${tm(iso)}`) : sday(iso));
  const km = (m) => (m >= 10000 ? T("१० कि.मि. वा बढी", "10 km or more") : N((m / 1000).toFixed(m < 3000 ? 1 : 0)) + T(" कि.मि.", " km"));
  const rst = (k) => { const s = (G.ROADST && (G.ROADST[k] || G.ROADST.none)) || ["", ""]; return T(s[0], s[1]); };
  const say = (lv, day) => (G.wxSay ? T(...G.wxSay(lv, day)) : "");
  const level = (day, code) => (G.wxLevel ? G.wxLevel(day, code) : day ? day.level : "green");
  const days = () => { const b = D.wx && D.wx.bulletin5, t = nowDay(); return b && b.days ? b.days.filter((x) => x.ad >= t).slice(0, 3) : []; };

  /* ---- today, for a traveller ---- */
  const tile = (tone, icon, href, label, value, sub, foot) => `<a class="tvc tv-${tone}" href="${R}${href}"><span class="tvct"><span class="tvci">${icon}</span><span class="tvcl">${label}</span></span><b class="tvcv">${value}</b>${sub ? `<span class="tvcs">${sub}</span>` : ""}${foot ? `<span class="tvcf">${foot}</span>` : ""}</a>`;
  function today() {
    const out = [], rd = D.rd, wx = D.wx, fu = D.fuel;
    if (rd && rd.routes) { const bl = rd.routes.filter((r) => r.status === "blocked"), ow = rd.routes.filter((r) => r.status === "oneway"), hit = bl.length ? bl : ow, nm = (r) => E(String(T(r.name_ne, r.name_en) || "").split(":")[0]);
      out.push(tile(bl.length ? "bad" : ow.length ? "warn" : "ok", ic("roads"), "roads/", T("राजमार्ग", "Highways"),
        bl.length ? T(`${N(bl.length)} सडक बन्द`, `${bl.length} road${bl.length === 1 ? "" : "s"} closed`) : ow.length ? T(`${N(ow.length)} खण्ड एकतर्फी`, `${ow.length} section${ow.length === 1 ? "" : "s"} one-way`) : T("मुख्य सडक बन्द छैन", "No main road closed"),
        hit.slice(0, 2).map(nm).join(", ") + (hit.length > 2 ? T(` र अरू ${N(hit.length - 2)}`, ` and ${hit.length - 2} more`) : ""), rd.as_of ? T(`नेपाल प्रहरीको सूची · ${sday(rd.as_of)}`, `Nepal Police lists · ${sday(rd.as_of)}`) : "")); }
    const b5 = wx && wx.bulletin5;
    if (b5) { const td = (b5.days || []).find((x) => x.ad === nowDay()), src = T(`आधिकारिक · ${when(b5.issued)}`, `Official · ${when(b5.issued)}`), lab = T("मौसम सतर्कता", "Weather alert");
      if (td && td.level !== "green" && LVT[td.level]) { const parts = ["red", "orange", "yellow"].map((l) => [l, td.areas && td.areas[l] ? td.areas[l].length : 0]).filter((x) => x[1]).map(([l, n]) => T(`${N(n)} जिल्लामा ${say(l, td)}`, `${say(l, td)} in ${n} district${n === 1 ? "" : "s"}`));
        out.push(tile(LVT[td.level], ic("weather"), "weather/", lab, parts.length ? parts.join(" · ") : say(td.level, td), E(T(td.head_ne || td.ne || "", td.head_en || td.en || "")), src)); }
      else if (td) out.push(tile("ok", ic("weather"), "weather/", lab, T("आज सतर्कता छैन", "No alert today"), T("सबै ७७ जिल्लामा सतर्कता छैन", "No alert in any of the 77 districts"), src));
      else out.push(tile("mute", ic("weather"), "weather/", lab, T("आजको बुलेटिन गतिमा छैन", "Gati does not hold today's bulletin"), T("मौसम विभागको साइटमा हेर्नुहोस्", "Check the weather department's site"), T(`आधिकारिक · ${sday(b5.issued)}`, `Official · ${sday(b5.issued)}`))); }
    /* Kathmandu airport: the airport's own weather report, only while it is recent (the Flights page uses the same limit) */
    const s = MET && MET.stations && MET.stations.VNKT, fresh = s && s.time && (Date.now() - Date.parse(s.time)) / 60000 <= 150, lab = T("काठमाडौँ विमानस्थल", "Kathmandu airport");
    if (fresh && s.vis_m != null) { const w = (s.wx || []).map((x) => Object.keys(WXW).filter((k) => x.indexOf(k) >= 0).map((k) => T(WXW[k][0], WXW[k][1])).join(" ")).filter(Boolean).join(", ");
      out.push(tile(s.vis_m < 1500 ? "bad" : s.vis_m < 5000 ? "warn" : "ok", svg(PLANE), "flights/", lab, T(`दृश्यता ${km(s.vis_m)}`, `Visibility ${km(s.vis_m)}`), [E(w), s.temp_c != null ? N(s.temp_c) + "°C" : ""].filter(Boolean).join(" · "), T(`विमानस्थलको मौसम रिपोर्ट · ${when(s.time)}`, `Airport weather report · ${when(s.time)}`))); }
    else out.push(tile("mute", svg(PLANE), "flights/", lab, T("अहिलेको रिपोर्ट गतिमा छैन", "Gati does not hold a current report"), T("१५ विमानस्थलको मौसम उडान पृष्ठमा", "Weather at 15 airports is on the Flights page"), ""));
    const g0 = fu && fu.groups && fu.groups.find((g) => (g.depots || []).some((x) => x.en === "Kathmandu"));
    if (g0 && g0.price) out.push(tile("info", ic("fuel"), "roads/#fuel", T("इन्धन · काठमाडौँ", "Fuel · Kathmandu"), T(`पेट्रोल रु. ${N(g0.price.petrol)}`, `Petrol NPR ${g0.price.petrol}`), T(`डिजेल रु. ${N(g0.price.diesel)} · प्रति लिटर`, `Diesel NPR ${g0.price.diesel} · per litre`), T(`नेपाल आयल निगम · ${sday(fu.effective)} देखि`, `Nepal Oil Corporation · from ${sday(fu.effective)}`)));
    return out.length ? out.join("") : Array.from({ length: 4 }, () => '<span class="tvc tv-wait"><span class="tvct"><span class="tvci"></span><span class="tvcl">&nbsp;</span></span><b class="tvcv">&nbsp;</b><span class="tvcf">&nbsp;</span></span>').join("");
  }

  /* ---- one destination ---- */
  function place(p) {
    const rd = D.rd, wx = D.wx, ap = D.ap && D.ap.airports ? D.ap.airports.find((a) => a.icao === p.ap) : null, b5 = wx && wx.bulletin5;
    const secs = rd && rd.routes ? p.roads.map((id) => rd.routes.find((r) => r.id === id)).filter(Boolean) : [];
    const cnt = (k) => secs.filter((r) => r.status === k).length, bl = cnt("blocked"), ow = cnt("oneway"), nc = cnt("none");
    /* an open road whose official note opens "Open, except ...": the words after the comma are shown under the road's name, as the note has them */
    const qual = (r) => { if (r.status !== "open") return ""; const m = /^(?:खुला|Open),\s*([^:.।]{3,60})[.।]/.exec(String(T(r.note_ne, r.note_en) || "")); return m ? m[1].trim() : ""; }, qn = secs.filter(qual).length;
    const sum = !secs.length ? "" : bl ? T(`${N(bl)} खण्ड बन्द`, `${bl} section${bl === 1 ? "" : "s"} closed`) : ow ? T(`${N(ow)} खण्ड आंशिक खुला`, `${ow} section${ow === 1 ? "" : "s"} partly open`) : nc === secs.length ? T("अवस्था पुष्टि नभएको", "Not confirmed") : nc ? T(`${N(secs.length - nc)} खण्ड खुला, ${N(nc)} को अवस्था पुष्टि नभएको`, `${secs.length - nc} section${secs.length - nc === 1 ? "" : "s"} open, ${nc} not confirmed`) : qn ? T("खुला, तर टिप्पणी हेर्नुहोस्", "Open, but see the note") : T("सबै खण्ड खुला", "All sections open");
    const road = secs.length ? `<div class="tvb"><h3>${ic("roads", 20)}<span>${T("काठमाडौँबाट बाटो", "Road from Kathmandu")}</span><b class="tvtag tv-${bl ? "bad" : ow ? "warn" : nc ? "mute" : qn ? "warn" : "ok"}">${sum}</b></h3>
        <ol class="tvsecs">${secs.map((r) => { const q = qual(r); return `<li class="tv-${q ? "warn" : RST[r.status] || "mute"}"><i aria-hidden="true"></i><span>${E(String(T(r.name_ne, r.name_en) || "").split(":").pop().trim())}${q ? `<small class="tvq">${E(q)}</small>` : ""}</span><b>${rst(r.status)}</b></li>`; }).join("")}</ol>
        <p class="tvsrc">${rd.as_of ? T(`नेपाल प्रहरीको सूची · ${sday(rd.as_of)}`, `Nepal Police lists · ${sday(rd.as_of)}`) : ""}</p>
        <a class="tvgo" href="${R}route/${p.to ? `?from=ktm&to=${encodeURIComponent(p.to)}` : ""}">${T("अरू ठाउँबाट वा वैकल्पिक बाटो: मार्ग जाँच", "From elsewhere or another way: Route check")}${CHEV}</a></div>`
      : `<div class="tvb"><h3>${ic("roads", 20)}<span>${T("बाटो", "Road")}</span></h3><a class="tvgo" href="${R}route/">${T("आफ्नो बाटो मार्ग जाँचमा हेर्नुहोस्", "Check your road in Route check")}${CHEV}</a></div>`;
    const ds = days(), wxb = `<div class="tvb"><h3>${ic("weather", 20)}<span>${T(`मौसम सतर्कता · ${p.dne}`, `Weather alert · ${p.den}`)}</span></h3>
        ${ds.length ? `<ol class="tvdays">${ds.map((d, i) => { const lv = level(d, p.d); return `<li class="tv-${LVT[lv] || (lv === "unknown" ? "mute" : "ok")}"><span>${i === 0 && d.ad === nowDay() ? T("आज", "Today") : E(G.lang === "ne" && d.bs ? d.bs : sday(d.ad))}</span><b>${say(lv, d)}</b></li>`; }).join("")}</ol><p class="tvsrc">${T(`आधिकारिक बुलेटिन · ${when(b5.issued)}`, `Official bulletin · ${when(b5.issued)}`)}</p>`
        : `<p class="tvnone">${T("आजको बुलेटिन गतिमा छैन।", "Gati does not hold today's bulletin.")}</p>`}
        <a class="tvgo" href="${R}affected/#d=${encodeURIComponent(p.d)}">${T(`${p.dne} जिल्लाका सबै सूचना`, `Everything for ${p.den} district`)}${CHEV}</a></div>`;
    const air = ap ? `<a class="tvrow" href="${R}flights/"><span class="tvrowi">${svg(PLANE)}</span><span class="tvrowt"><b>${T(`${ap.ne} विमानस्थल`, `${ap.en} airport`)}</b><small>${T("विमानस्थलको मौसम र उडान जाँच्ने ठाउँ", "Airport weather and where to check a flight")}</small></span>${CHEV}</a>` : "";
    const trk = p.treks.length ? `<div class="tvb"><h3>${ic("trek", 20)}<span>${T("यहाँबाट जाने पदमार्ग", "Treks from here")}</span></h3><p class="tvchips">${p.treks.map((s) => `<a class="tvchip" href="${R}trek/?trek=${encodeURIComponent(s)}">${T(TREKS[s][0], TREKS[s][1])}</a>`).join("")}</p><p class="tvsrc">${T("हरेकमा अनुमति, शुल्क, उचाइ र सहायताका नम्बर", "Each one has permits, fees, altitude and help numbers")}</p></div>` : "";
    return `<article class="tvplace" aria-live="polite"><h3 class="tvph">${T(p.ne, p.en)}</h3>${road}${wxb}${air}${trk}</article>`;
  }

  /* ---- before you go, and help on the way ---- */
  function before() {
    const ta = D.ta, live = ta && ta.notices ? ta.notices.filter((n) => !n.ended && Date.parse(n.expires || "2999-01-01") > Date.now()).length : 0;
    const hol = D.cal && D.cal.entries ? D.cal.entries.filter((e) => e.type === "holiday" && e.date_ad >= nowDay()).sort((a, b) => a.date_ad.localeCompare(b.date_ad)).slice(0, 2) : [];
    const rows = [
      ["trek", "trek/", T("पदयात्रा अनुमति र शुल्क", "Trekking permits and fees"), T("TIMS र निकुञ्ज प्रवेश शुल्क, पदमार्गअनुसार", "TIMS and park entry fees, trek by trek")],
      ["alerts", "trek/#tknotices", T("यात्रा र पदयात्रा सूचना", "Travel and trekking notices"), ta ? (live ? T(`${N(live)} आधिकारिक सूचना लागू`, `${live} official notice${live === 1 ? "" : "s"} in force`) : T(`लागू सूचना छैन · ${sday(ta.checked)}`, `None in force · ${sday(ta.checked)}`)) : ""],
      ["route", "route/", T("मार्ग जाँच", "Route check"), T("जहाँबाट जहाँसम्म: बाटो, दूरी र वैकल्पिक मार्ग", "Any two places: the road, the distance and other ways")],
      ["fuel", "roads/#fuel", T("इन्धन र यात्रा खर्च", "Fuel and trip cost"), T("डिपोअनुसार मूल्य र यात्राको इन्धन खर्च", "Price by depot and the fuel cost of a trip")],
      ["patro", "patro/", T("आगामी सार्वजनिक बिदा", "Public holidays ahead"), hol.length ? hol.map((e) => `${sday(e.date_ad)}: ${E(T(e.title_ne, e.title_en))}`).join(" · ") : T("पात्रोमा हेर्नुहोस्", "See the calendar")],
      ["map", "map/", T("नक्सामा हेर्नुहोस्", "See it on the map"), T("बाटो, पदमार्ग र जारी सूचना एउटै नक्सामा", "Roads, treks and alerts in force on one map")],
    ];
    return `<div class="tvlist">${rows.map(([k, h, b, s]) => `<a class="tvrow" href="${R}${h}"><span class="tvrowi">${ic(k)}</span><span class="tvrowt"><b>${b}</b>${s ? `<small>${s}</small>` : ""}</span>${CHEV}</a>`).join("")}</div>`;
  }
  function help() {
    const nat = D.ct && D.ct.national ? D.ct.national : [], hra = D.tm && D.tm.hra;
    const calls = CALLS.map(([num, ne, en]) => { const c = nat.find((x) => x.num === num); return [num, c ? c.ne : ne, c ? c.en : en]; });
    return `<div class="tvcalls">${calls.map(([num, ne, en], i) => `<a class="tvcall c${i}" href="tel:${E(num)}"><span class="tvcalli">${svg(PHONE, 20)}</span><b>${N(num)}</b><span>${E(String(T(ne, en)).split("(")[0].trim())}</span></a>`).join("")}</div>
      <div class="tvlist"><a class="tvrow" href="${R}contacts/"><span class="tvrowi">${ic("contacts")}</span><span class="tvrowt"><b>${T("सबै आपत्कालीन नम्बर", "All emergency numbers")}</b><small>${T("जिल्लाअनुसार प्रहरी, अस्पताल र उद्धार", "Police, hospitals and rescue by district")}</small></span>${CHEV}</a>
        <a class="tvrow" href="${R}health/"><span class="tvrowi">${ic("health")}</span><span class="tvrowt"><b>${T("अस्पताल बेड र रगत", "Hospital beds and blood")}</b><small>${T("अस्पताल र रक्त सञ्चार केन्द्र", "Hospitals and blood banks")}</small></span>${CHEV}</a>
        <a class="tvrow" href="${R}safety/"><span class="tvrowi">${ic("safety")}</span><span class="tvrowt"><b>${T("के गर्ने, चित्रमा", "What to do, in pictures")}</b><small>${T("बाढी, पहिरो, भूकम्प र चट्याङका लागि", "For floods, landslides, earthquakes and lightning")}</small></span>${CHEV}</a></div>
      ${hra && hra.posts && hra.posts.length ? `<div class="tvb tvhra"><h3>${ic("health", 20)}<span>${T("उचाइमा उपचार केन्द्र", "Aid posts at altitude")}</span></h3><ul>${hra.posts.map((x) => `<li><b>${E(T(x.ne, x.name))}</b><small>${E(T(x.season_ne, x.season_en))}</small></li>`).join("")}</ul><p class="tvsrc">${T("हिमालयन रेस्क्यु एसोसिएसन", "Himalayan Rescue Association")}${D.tm.checked ? " · " + sday(D.tm.checked) : ""}</p></div>` : ""}`;
  }

  function draw() {
    const p = PLACES.find((x) => x.id === sel);
    box.innerHTML = `<section aria-labelledby="tvh1"><h2 class="tvh" id="tvh1">${T("आज यात्रुका लागि", "Today, for travellers")}</h2><div class="tvgrid">${today()}</div></section>
      <section id="where" aria-labelledby="tvh2"><h2 class="tvh" id="tvh2">${T("कहाँ जाँदै हुनुहुन्छ?", "Where are you going?")}</h2>
        <div class="tvpick" role="group" aria-label="${T("ठाउँ छान्नुहोस्", "Choose a place")}">${PLACES.map((x) => `<button type="button" class="tvpk" data-to="${x.id}" aria-pressed="${x.id === sel}">${T(x.ne, x.en)}</button>`).join("")}</div>
        ${p ? place(p) : `<p class="tvhint">${T("ठाउँ छान्नुहोस्। बाटो, मौसम सतर्कता, विमानस्थल र पदमार्ग एउटै कार्डमा देखिन्छ।", "Choose a place. The road, the weather alert, the airport and the treks show on one card.")}</p>`}</section>
      <section aria-labelledby="tvh3"><h2 class="tvh" id="tvh3">${T("जानुअघि", "Before you go")}</h2>${before()}</section>
      <section aria-labelledby="tvh4"><h2 class="tvh" id="tvh4">${T("बाटोमा सहायता", "Help on the way")}</h2>${help()}</section>`;
  }
  box.addEventListener("click", (e) => { const b = e.target.closest("[data-to]"); if (!b) return;
    sel = sel === b.dataset.to ? "" : b.dataset.to; try { if (sel) localStorage.setItem(KEY, sel); else localStorage.removeItem(KEY); } catch (x) {}
    try { history.replaceState(null, "", location.pathname + location.search + (sel ? "#to=" + sel : "")); } catch (x) {}
    draw(); const f = box.querySelector(`[data-to="${sel || b.dataset.to}"]`); if (f) f.focus(); });
  addEventListener("hashchange", () => { fromHash(); draw(); });

  const J = (p) => G.json(p).catch(() => null);
  draw();
  Promise.all(["data/roads.json", "data/weather.json", "data/airports.json", "data/fuel.json", "data/travel-advisory.json", "data/calendar.json", "data/contacts.json", "data/trek-meta.json"].map(J)).then(([rd, wx, ap, fuel, ta, cal, ct, tm_]) => {
    D = { rd, wx, ap, fuel, ta, cal, ct, tm: tm_ }; draw(); G.onLang(draw); });
  /* the airport's report is published on its own branch every half hour; the copy in the site's data is the fallback */
  fetch(LIVE, { cache: "no-store" }).then((r) => (r.ok ? r.json() : Promise.reject())).catch(() => J("data/airport-weather.json")).then((m) => { MET = m; draw(); }).catch(() => {});
})();
