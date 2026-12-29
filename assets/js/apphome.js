/* The home screen (index.html, #gahome): Gati as an everyday app. It takes the place of the big hero, on a phone and (since
   Dec 15 2026) on a wide screen too, where gati.css lays it out in wider grids and the project's sections follow it.
   From the top: the day (my district, the language, today's date and Nepal time), what is in force right now (one slim line
   on a day with nothing in force, the full coloured card when there is an alert or a weather caution), today's tiles
   (highways, Valley traffic and weather always; power, rivers and alerts only when something is in force, the loudest
   first), the quiet ones as short rows, the season's tips, four quick actions (the ones the tab bar does not have), every
   service as an icon grid, a card for people travelling in Nepal, what to open before, during and after a disaster, the
   four emergency numbers, and a way to put Gati on the home screen.
   Nothing here is new data. The status line and the tiles are hero.js's own answer (G.today), so the phone and the wide
   screen always say the same thing; every other tile is a link to a page Gati already has. */
(function () {
  "use strict";
  const G = window.Gati, box = document.getElementById("gahome"); if (!G || !box) return;
  const T = (ne, en) => (G.lang === "ne" ? ne : en), E = G.esc, R = G.root, N = (v) => G.num(String(v));
  const ic = (k, w) => (G.MIC ? G.MIC(k, w || 24) : "");
  const svg = (d, w) => `<svg viewBox="0 0 24 24" width="${w || 24}" height="${w || 24}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${d}</svg>`;
  const PLANE = '<path d="M12 3c.8 0 1.500 1 1.500 2.500V10l7 4v2l-7-2v4.500l2 1.500v1.500L12 20.500l-3.500 1V20l2-1.500V14l-7 2v-2l7-4V5.500C10.500 4 11.200 3 12 3z"/>';
  const PIN = '<circle cx="12" cy="10" r="3"/><path d="M12 21s-7-6.200-7-11a7 7 0 0 1 14 0c0 4.800-7 11-7 11z"/>';
  const CHEV = svg('<path d="m9.500 6 6 6-6 6"/>', 18), OKI = svg('<path d="M12 3.500 5 6v5.500c0 4.300 3 7.600 7 9 4-1.400 7-4.700 7-9V6z"/><path d="m9 12 2 2 4-4"/>', 26), WARNI = svg('<path d="M12 4 2.500 20h19z"/><path d="M12 10v4.500M12 17.300v.200"/>', 26);
  const TIPI = svg('<path d="M10 13.500V5a2 2 0 1 1 4 0v8.500a4 4 0 1 1-4 0z"/><path d="M12 9.500v7"/><path d="M17.500 5.500h2M17.500 9h2"/>', 22);
  const INSTX = "gati-inst-x";
  const GN = ["जनवरी", "फेब्रुअरी", "मार्च", "अप्रिल", "मे", "जुन", "जुलाई", "अगस्ट", "सेप्टेम्बर", "अक्टोबर", "नोभेम्बर", "डिसेम्बर"], GE = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const TONE = { bad: 0, warn: 1, yel: 2, info: 3, ok: 4, mute: 5 };
  const SOS = [["100", "प्रहरी", "Police"], ["101", "दमकल", "Fire"], ["102", "एम्बुलेन्स", "Ambulance"], ["1234", "विपद्", "Disaster"]];
  let seg = "", dname = "", dcode = "", tdoc = null;
  const code = () => (G.district && G.district.get ? G.district.get() : "");

  /* every service Gati has, as one grid: the things people open on an ordinary day come first, the disaster pages after them */
  const SERVICES = [["patro", "patro/", "पात्रो", "Patro"], ["fuel", "fuel/", "इन्धन", "Fuel"], ["air", "weather/#air", "हावा", "Air"], ["power", "power/", "बिजुली", "Power"],
    ["flights", "flights/", "उडान", "Flights"], ["trek", "trek/", "पदमार्ग", "Trekking"], ["rivers", "rivers/", "नदी", "Rivers"], ["earthquakes", "earthquakes/", "भूकम्प", "Earthquakes"],
    ["health", "health/", "अस्पताल", "Hospitals"], ["alerts", "alerts/", "सबै सूचना", "All alerts"], ["safety", "safety/", "के गर्ने", "What to do"], ["ask", "ask/", "सोध्नुहोस्", "Ask"]];
  const STEPS = {
    before: [["safety", "safety/", "के गर्ने, चित्रमा", "What to do, in pictures", "बाढी, पहिरो, भूकम्प र चट्याङका लागि", "For floods, landslides, earthquakes and lightning"],
      ["notifications", "notifications/", "आफ्नो जिल्लाको सूचना खोल्नुहोस्", "Turn on alerts for your district", "कस्तो सूचना चाहिन्छ, आफैँ छान्नुहोस्", "Choose which alerts you want"],
      ["contacts", "contacts/", "आपत्कालीन नम्बर", "Emergency numbers", "प्रहरी, एम्बुलेन्स, दमकल र उद्धार", "Police, ambulance, fire and rescue"]],
    during: [["affected", "affected/", "के म प्रभावित छु?", "Am I affected?", "आफ्नो जिल्ला, स्थान वा मार्गका लागि", "For your district, location or route"],
      ["alerts", "alerts/", "जारी सूचना हेर्नुहोस्", "See the alerts in force", "हरेक सूचनामा स्रोत र समय", "Each one with its source and time"],
      ["map", "map/", "नक्सामा हेर्नुहोस्", "See it on the map", "नेपाल अहिले", "Nepal Now"],
      ["contacts", "contacts/", "फोन गर्नुहोस्", "Call for help", "आपत्कालमा १००, १०१, १०२ वा १२३४", "In an emergency call 100, 101, 102 or 1234"]],
    after: [["reports", "report/", "देखेको खतराबारे खबर गर्नुहोस्", "Report a hazard you saw", "बाढी, पहिरो, बाटो बन्द वा अरू", "A flood, landslide, blocked road or other"],
      ["roads", "roads/", "बाटो खुल्यो कि हेर्नुहोस्", "Check whether the road has reopened", "मुख्य राजमार्गको अवस्था", "Status of the main highways"],
      ["power", "power/", "बिजुलीको सूचना", "Power notices", "कटौतीको समय र ठाउँ", "Time and places of a cut"],
      ["health", "health/", "अस्पताल बेड र रगत", "Hospital beds and blood", "अस्पताल र रक्त सञ्चार केन्द्र", "Hospitals and blood banks"]],
  };
  const TRAV = [["pokhara", "पोखरा", "Pokhara"], ["chitwan", "चितवन", "Chitwan"], ["lumbini", "लुम्बिनी", "Lumbini"], ["mustang", "मुस्ताङ", "Mustang"], ["everest", "सगरमाथा", "Everest"], ["langtang", "लाङटाङ", "Langtang"]];
  const PHONE = '<path d="M6.500 3.500h3l1.500 4-2 1.500a11 11 0 0 0 6 6l1.500-2 4 1.500v3a2 2 0 0 1-2.200 2A16.500 16.500 0 0 1 4.500 5.700a2 2 0 0 1 2-2.200z"/>';
  const SEGS = [["before", "अघि", "Before"], ["during", "बेलामा", "During"], ["after", "पछि", "After"]];

  /* the day: the Bikram Sambat date large, the Gregorian date and Nepal time small; a tap opens the Patro */
  const clock = () => { const t = new Date(Date.now() + G.tzMs), h = t.getUTCHours(), mi = String(t.getUTCMinutes()).padStart(2, "0"), h12 = h % 12 || 12;
    return T(`${h < 4 ? "राति" : h < 12 ? "बिहान" : h < 17 ? "दिउँसो" : h < 20 ? "साँझ" : "राति"} ${N(h12)}:${N(mi)}`, `${h12}:${mi} ${h < 12 ? "AM" : "PM"}`); };
  const day = () => { const t = new Date(Date.now() + G.tzMs), y = t.getUTCFullYear(), m = t.getUTCMonth(), d = t.getUTCDate(), w = t.getUTCDay(), h = t.getUTCHours(), B = window.BS; let b = null;
    try { b = B && B.toBS ? B.toBS(y, m + 1, d) : null; } catch (e) { b = null; }
    const bs = b ? T(`${B.WN[w]}, ${N(b.d)} ${B.MN[b.m - 1]} ${N(b.y)}`, `${B.WE[w]}, ${b.d} ${B.ME[b.m - 1]} ${b.y} BS`) : "", ad = T(`${N(d)} ${GN[m]} ${N(y)}`, `${d} ${GE[m]} ${y}`);
    /* a greeting for the time of day, and a calendar leaf: the month on its band, the day large, the weekday under it */
    const hi = T(h < 4 || h >= 20 ? "शुभ रात्रि" : h < 11 ? "शुभ प्रभात" : h < 17 ? "शुभ दिन" : "शुभ साँझ", h < 4 || h >= 17 ? "Good evening" : h < 12 ? "Good morning" : "Good afternoon");
    const wk = B && B.WN ? T(B.WN[w], B.WE[w].slice(0, 3)) : "";
    const leaf = b ? `<span class="galeaf" aria-hidden="true"><small>${T(B.MN[b.m - 1], B.ME[b.m - 1].slice(0, 3))}</small><b>${T(N(b.d), b.d)}</b><i>${wk}</i></span>`
      : `<span class="galeaf" aria-hidden="true"><small>${T(GN[m], GE[m])}</small><b>${T(N(d), d)}</b><i>${wk}</i></span>`;
    return `<a class="gadate" href="${R}patro/">${leaf}<span class="gadtx"><em>${hi}</em><b>${bs || ad}</b><span>${bs ? ad + " · " : ""}<time id="gaclock">${clock()}</time></span></span></a>`; };
  /* what is in force: an alert or a weather caution gets the full coloured card; a day with neither gets one slim line */
  const head = (t) => { const h = t && t.head;
    if (!h) return `<div class="gast k-wait gaslim"><span class="gasti">${OKI}</span><span class="gastt"><b>…</b></span></div>`;
    if (h.kind === "ok") return `<a class="gast k-ok gaslim" href="${R}${h.href}" style="--k:${h.col}"><span class="gasti">${OKI}</span><span class="gastt"><span class="gastk"><i></i>${T("अहिले · आधिकारिक स्रोतअनुसार", "Right now · per official sources")}</span><b>${h.title}</b></span><span class="gachev">${CHEV}</span></a>`;
    return `<a class="gast k-${h.kind}" href="${R}${h.href}" style="--k:${h.col}"><span class="gasti">${WARNI}</span><span class="gastt"><span class="gastk"><i></i>${T("अहिले · आधिकारिक स्रोतअनुसार", "Right now · per official sources")}</span><b>${h.title}</b>${h.sub ? `<span class="gasts">${h.sub}</span>` : ""}</span><span class="gachev">${CHEV}</span></a>`; };
  /* Valley traffic as a tile: where the clock stands against the rush hours the traffic police gave (traffic.js). hero.js
     gives the same parts as "traffic"; this is the same answer for a saved older copy of that file */
  const ownTraffic = () => { const X = G.traffic; if (!X || !tdoc || !tdoc.rush) return null;
    try { const s = X.status(tdoc, Date.now()), src = tdoc.rush.src;
      return { tone: s.k === "rush" ? "warn" : s.k === "calm" ? "ok" : "mute", icon: ic("traffic", 22), href: "traffic/", label: T("उपत्यकाको ट्राफिक · घडीअनुसार", "Valley traffic · by the clock"), value: E(s.head), sub: E(s.sub), foot: src ? `${E(T(src.ne, src.en))}${src.date && X.date ? " · " + X.date(src.date) : ""}` : "" }; } catch (e) { return null; } };
  /* my district on today's weather tile: its own line from the day's bulletin, when a district is chosen */
  const mine = (t, x) => { const td = t.wxday; if (!td || !dcode || !dname) return x;
    const lv = G.wxLevel(td, dcode), nm = E(dname);
    const say = lv === "unknown" ? T(`${nm}को अवस्था मौसम पृष्ठमा हेर्नुहोस्`, `See the Weather page for ${nm}`) : lv === "green" ? (td.level === "green" ? T(`${nm} सहित सबै ७७ जिल्लामा सतर्कता छैन`, `None in ${nm} or any other district`) : T(`${nm}मा आज सतर्कता छैन`, `No alert for ${nm} today`)) : `${nm}: ${T(...G.wxSay(lv, td))}`;
    return Object.assign({}, x, { sub: say }); };
  /* today's parts, sorted: highways, traffic and weather are always tiles; power, rivers and alerts are tiles only while something
     is in force and short rows otherwise; "no alert" is not repeated under a status line that already says it */
  const sort = (t) => { const tiles = [], quiet = [], calm = t.head && t.head.kind === "ok"; let wx = false;
    t.items.forEach((x) => { const k = String(x.href).split(/[/#]/)[0];
      if (k === "weather" && !wx) { wx = true; tiles.push(mine(t, x)); }
      else if (k === "roads" || k === "weather" || TONE[x.tone] < 4) tiles.push(x);
      else if (!(k === "alerts" && calm)) quiet.push(x); });
    const tf = t.traffic || ownTraffic(); if (tf) tiles.push(tf);
    return { tiles: tiles.map((x, i) => [x, i]).sort((p, q) => (TONE[p[0].tone] - TONE[q[0].tone]) || p[1] - q[1]).map((p) => p[0]), quiet }; };
  const tiles = (L) => (L ? L.map((x, i) => `<a class="gahc t-${x.tone}${i === 0 && L.length % 2 ? " wide" : ""}" href="${R}${x.href}"><span class="gahct"><span class="gahci">${x.icon}</span><span class="gahcl">${x.label}</span><span class="gahcgo" aria-hidden="true">${CHEV}</span></span><b class="gahcv">${x.value}</b>${x.sub ? `<span class="gahcs">${x.sub}</span>` : ""}${x.foot ? `<span class="gahcf">${x.foot}</span>` : ""}</a>`).join("")
    : Array.from({ length: 4 }, () => '<span class="gahc t-wait"><span class="gahct"><span class="gahci"></span><span class="gahcl">&nbsp;</span></span><b class="gahcv">&nbsp;</b><span class="gahcf">&nbsp;</span></span>').join(""));
  /* how many of today's tiles carry something to look at (a closure, a caution, a cut); none, and nothing is shown */
  const need = (L) => { const n = (L || []).filter((x) => x.tone === "bad" || x.tone === "warn" || x.tone === "yel").length;
    return n ? `<span class="ganeed"><i></i>${T(`${N(n)} कुरामा ध्यान दिनुहोस्`, `${n} to look at`)}</span>` : ""; };
  const quiet = (L) => (L && L.length ? `<div class="galist gaquiet">${L.map((x) => `<a class="garow" href="${R}${x.href}"><span class="garowi">${x.icon}</span><span class="garowt"><b>${x.value}</b><small>${x.label}${x.foot ? " · " + x.foot : ""}</small></span>${CHEV}</a>`).join("")}</div>` : "");
  /* the season's note and its general tips (data/weather.json, notice), as a row that opens. On a day with no weather caution
     this row takes the place of the big notice bar above the page (gati.css), so the screen starts on the day and its tiles */
  const tips = (t) => { const nt = t && t.notice, td = t && t.wxday, b = t && t.bulletin, now = Date.now();
    if (!nt || !td || td.level !== "green" || !(nt.tips || []).length || now < Date.parse(nt.from) || (nt.until && now >= Date.parse(nt.until))) return "";
    const src = b ? `<p class="gawns">${G.trustChip ? G.trustChip(b.trust || "Official") : ""}<span>${T("जल तथा मौसम विज्ञान विभाग", "Dept. of Hydrology and Meteorology")} · ${T("जारी", "issued")} ${G.npt(b.issued)}</span>${b.url ? `<a href="${E(b.url)}" target="_blank" rel="noopener">${T("आधिकारिक स्रोत", "Official source")} ↗</a>` : ""}<a href="${R}weather/">${T("मौसम पृष्ठ", "Weather page")} →</a></p>` : "";
    return `<section class="gatips" aria-label="${E(T(nt.kicker_ne, nt.kicker_en))}"><div class="gawnh"><span class="garowi">${TIPI}</span><span class="garowt"><b>${E(T(nt.kicker_ne, nt.kicker_en))}</b><small>${T("आज मौसम सतर्कता छैन", "No weather alert today")}</small></span></div><p class="gawnb">${E(T(nt.body_ne, nt.body_en))}</p>${src}<details><summary><span class="garowt"><b>${E(T(nt.tips_label_ne, nt.tips_label_en))}</b></span></summary><ul>${nt.tips.map((x) => `<li>${E(T(x.ne, x.en))}</li>`).join("")}</ul></details></section>`; };
  const road = (t) => { const x = t && t.items.find((i) => i.href === "roads/"); return x ? x.value : ""; };
  function install() {
    const I = G.install; let gone = false; try { gone = localStorage.getItem(INSTX) === "1"; } catch (e) {}
    if (!I || I.alone() || gone) return "";
    const how = I.can() ? "" : I.ios() ? T("तलको Share बटन थिचेर 'Add to Home Screen' छान्नुहोस्।", "Tap Share below, then choose Add to Home Screen.") : T("ब्राउजरको मेनु खोलेर 'Add to Home screen' वा 'Install app' छान्नुहोस्।", "Open the browser menu and choose Add to Home screen or Install app.");
    return `<section class="gains" aria-label="${T("होम स्क्रिनमा राख्नुहोस्", "Add to home screen")}"><img src="${R}assets/img/brand/apple-touch-icon.png" alt="" width="52" height="52"><div class="gainst"><b>${T("गतिलाई होम स्क्रिनमा राख्नुहोस्", "Put Gati on your home screen")}</b><span>${T("एप जस्तै पूरा स्क्रिनमा खुल्छ। खाता चाहिँदैन।", "It opens full screen, like an app. No account needed.")}</span>${how ? `<span class="gainsh">${how}</span>` : ""}</div>
      ${I.can() ? `<button type="button" class="gabtn" data-ga="install">${T("राख्नुहोस्", "Install")}</button>` : ""}<button type="button" class="gainsx" data-ga="instx" aria-label="${T("बन्द गर्नुहोस्", "Dismiss")}">${svg('<path d="M6 6l12 12M18 6 6 18"/>', 18)}</button></section>`;
  }
  function draw() {
    const t = G.today ? G.today.get() : null; dcode = code();
    /* an emergency alert brings "what to do" up under the status; a weather caution puts it after today's parts; a quiet day leaves it near the end */
    const hk = t && t.head ? t.head.kind : "ok", loud = hk !== "ok";
    if (!seg) seg = loud ? "during" : "before";
    const aff = `affected/${dcode ? "#d=" + encodeURIComponent(dcode) : ""}`, rd = road(t), L = t ? sort(t) : null;
    const was = box.querySelector(".gatips details"), open = was ? was.open : !!(window.matchMedia && matchMedia("(min-width:721px)").matches);
    const QUICK = [["route", "route/", "मार्ग जाँच", "Route check", "q2"], ["map", "map/", "नेपाल अहिले", "Nepal Now", "q1"], ["reports", "report/", "खबर गर्नुहोस्", "Report", "q3"], ["contacts", "contacts/", "फोन गर्नुहोस्", "Call for help", "q4"]];
    const when = `<section class="gawhen" aria-labelledby="gawhenh"><h2 class="gah" id="gawhenh">${T("विपद् अघि, बेलामा र पछि", "Before, during and after a disaster")}</h2>
        <div class="gaseg" role="tablist">${SEGS.map(([k, ne, en]) => `<button type="button" role="tab" data-ga="seg" data-k="${k}" aria-selected="${k === seg}">${T(ne, en)}</button>`).join("")}</div>
        <div class="galist" role="tabpanel">${STEPS[seg].map(([k, h, ne, en, sne, sen]) => `<a class="garow" href="${R}${k === "affected" ? aff : h}"><span class="garowi">${ic(k, 22)}</span><span class="garowt"><b>${T(ne, en)}</b><small>${T(sne, sen)}</small></span>${CHEV}</a>`).join("")}</div></section>`;
    box.innerHTML = `<h1 class="gavh">${T("गति: आजको अवस्था", "Gati: today at a glance")}</h1>
      <div class="gaday"><div class="gatop"><button type="button" class="gaplace" data-ga="place">${svg(PIN, 18)}<b>${dcode && dname ? E(dname) : T("आफ्नो जिल्ला छान्नुहोस्", "Choose your district")}</b><span aria-hidden="true">▾</span></button>
        ${G.lang === "ne" ? '<button type="button" class="galang" data-ga="en" lang="en">English</button>' : '<button type="button" class="galang" data-ga="ne" lang="ne">नेपाली</button>'}</div>${day()}</div>
      ${head(t)}
      ${hk === "alert" ? when : ""}
      <div class="gahrow"><h2 class="gah">${T("आजका मुख्य कुरा", "Today's key updates")}</h2>${need(L && L.tiles)}<a class="gamore" href="${R}map/">${T("नक्सामा", "On the map")}${CHEV}</a></div>
      <div class="gagrid">${tiles(L && L.tiles)}</div>
      ${quiet(L && L.quiet)}
      ${hk === "warn" ? when : ""}
      ${tips(t)}
      <nav class="gaquick" aria-label="${T("छिटो काम", "Quick actions")}">${QUICK.map(([k, h, ne, en, c]) => `<a class="gaq ${c}" href="${R}${h}"><span class="gaqi">${ic(k, 26)}</span><span class="gaql">${T(ne, en)}</span></a>`).join("")}</nav>
      <h2 class="gah">${T("सबै सेवा", "All services")}</h2>
      <nav class="gasvc" aria-label="${T("सबै सेवा", "All services")}">${SERVICES.map(([k, h, ne, en]) => `<a class="gas" href="${R}${h}"><span class="gasi">${k === "flights" ? svg(PLANE, 24) : ic(k, 24)}</span><span class="gasl">${T(ne, en)}</span></a>`).join("")}</nav>
      <section class="gatrav" aria-labelledby="gatravh"><div class="gatravt"><span class="gatravi">${ic("trek", 26)}</span><div><h2 id="gatravh">${T("नेपाल घुम्दै हुनुहुन्छ?", "Travelling in Nepal?")}</h2><p>${T("बाटो, मौसम, उडान र पदमार्ग एकै ठाउँमा।", "Roads, weather, flights and treks in one place.")}</p></div></div>
        <div class="gatravk" id="gatravk">${T("कहाँ जाँदै हुनुहुन्छ?", "Where are you going?")}</div>
        <nav class="gatravc" aria-labelledby="gatravk">${TRAV.map(([id, ne, en]) => `<a href="${R}travel/#to=${id}">${T(ne, en)}</a>`).join("")}<a class="more" href="${R}travel/#where">${T("अरू ठाउँ", "Other places")}</a></nav>
        <div class="gatravl"><a href="${R}roads/">${ic("roads", 20)}<span><b>${T("बाटो खुला छ?", "Is the road open?")}</b>${rd ? `<small>${rd}</small>` : ""}</span>${CHEV}</a><a href="${R}trek/">${ic("trek", 20)}<span><b>${T("पदमार्ग र यात्रा सूचना", "Trekking routes and travel notices")}</b><small>${T("१७ पदमार्ग · अनुमति र शुल्क", "17 treks · permits and fees")}</small></span>${CHEV}</a><a href="${R}flights/">${svg(PLANE, 20)}<span><b>${T("उडान र विमानस्थलको मौसम", "Flights and airport weather")}</b><small>${T("काठमाडौँको आधिकारिक रिपोर्ट · १५ विमानस्थल", "Kathmandu's official report · 15 airports")}</small></span>${CHEV}</a></div>
        <div class="gatravf"><a class="call" href="tel:1144">${svg(PHONE, 18)}<span>${T("पर्यटक प्रहरी ११४४", "Tourist Police 1144")}</span></a><a class="all" href="${R}travel/"><span>${T("सबै यात्रा जानकारी", "All travel info")}</span>${CHEV}</a></div></section>
      ${loud ? "" : when}
      <section class="gasos" aria-labelledby="gasosh"><h2 class="gah" id="gasosh">${T("आपत्कालमा फोन गर्नुहोस्", "In an emergency, call")}</h2><div class="gasosl">${SOS.map(([n, ne, en]) => `<a href="tel:${n}"><b>${N(n)}</b><span>${T(ne, en)}</span></a>`).join("")}</div></section>
      ${install()}`;
    if (open) { const now = box.querySelector(".gatips details"); if (now) now.open = true; }
  }
  const name = () => { const c = code(); if (!c || !G.district) { dname = ""; return Promise.resolve(); } return G.district.name(c).then((n) => { dname = n || ""; }).catch(() => { dname = ""; }); };
  const redraw = () => name().then(draw);
  box.addEventListener("click", (e) => { const b = e.target.closest("[data-ga]"); if (!b) return; const a = b.dataset.ga;
    if (a === "place" && G.district) G.district.open(redraw);
    else if (a === "en" || a === "ne") G.setLang(a);
    else if (a === "seg") { seg = b.dataset.k; draw(); const f = box.querySelector(`[data-ga=seg][data-k="${seg}"]`); if (f) f.focus(); }
    else if (a === "install" && G.install) G.install.go().then(draw);
    else if (a === "instx") { try { localStorage.setItem(INSTX, "1"); } catch (x) {} draw(); } });
  draw(); redraw();
  if (G.today) G.today.load().then(draw);
  if (G.traffic && G.traffic.load) G.traffic.load().then((d) => { tdoc = d; draw(); }).catch(() => {});
  /* the clock moves between redraws (hero.js redraws today's parts each minute, and this screen with them) */
  setInterval(() => { const c = document.getElementById("gaclock"); if (c && !document.hidden) c.textContent = clock(); }, 20000);
  addEventListener("gati:today", draw); addEventListener("gati:install", draw); addEventListener("gati:district", redraw);
  G.onLang(redraw);
})();
