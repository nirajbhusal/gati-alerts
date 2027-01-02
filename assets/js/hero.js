/* The Gati hero, shared by Home and the Welcome page: the tagline on one side and, on the other, what official
   sources say is in force right now, made hard to miss (severity colour, a live dot, the plain open/closed line for a
   timed road closure, and the way to the notice). Everything in the card is the same official data Nepal Now shows.
   Under the status line sit the cards for today's main items (weather warning, rain, highways, power cut, rivers, alerts), each
   from the site's own data files with the time it was checked, and marked old when that is more than a day ago.
   Used on the Welcome page (it fills #wlhero). Home does not load it: Home keeps its own Nepal Now sentence. */
(function () {
  "use strict";
  const G = window.Gati, pg = document.body.dataset.page; if (!G) return;
  /* Other pages (the feed, the phone home screen) load this file for today's items only (G.today); the hero itself is drawn on Home and Welcome. */
  const page = /^(home|welcome)$/.test(pg);
  const T = (ne, en) => (G.lang === "ne" ? ne : en), N = (v) => G.num(String(v)), E = G.esc, R = G.root, home = pg === "home";
  let box = page ? document.getElementById("wlhero") : null;
  if (page && !box) { const main = document.getElementById("main"); if (!main) return; const w = document.createElement("div"); w.className = "wrap gherowrap"; box = document.createElement("section"); w.append(box); (document.querySelector(".breaking") || main).before(w); }
  if (box) { box.className = "ghero" + (home ? " home" : ""); box.setAttribute("aria-live", "polite"); }
  const RK = { Extreme: 4, Severe: 3, Moderate: 2, Minor: 1, Unknown: 0 };
  let D = null, chimes = 0, chimeT = 0, first = true, LAST = null;
  let TF = null;   /* data/traffic.json, once traffic.js has loaded it (the homepage only) */
  const HZ = [["affected", "affected/", "म प्रभावित छु?", "Am I affected?", "#DC143C"], ["rivers", "rivers/", "बाढी र नदी", "Floods and rivers", "#2B7BD6"], ["roads", "roads/", "सडक", "Roads", "#EA7A0C"], ["weather", "weather/", "मौसम", "Weather", "#0F7C86"], ["earthquakes", "earthquakes/", "भूकम्प", "Earthquakes", "#7C3AED"], ["safety", "safety/", "के गर्ने", "What to do", "#16a34a"]];
  const sndOn = () => !!(G.sound && G.sound.on());
  /* with sound on, the chime plays as the waves light up, a few times, then stays quiet */
  const chime = () => { clearInterval(chimeT); chimes = 0; if (!sndOn()) return; G.sound.test("signal"); chimeT = setInterval(() => { if (!sndOn() || document.hidden || ++chimes >= 4) return clearInterval(chimeT); G.sound.play("signal"); }, 3200); };
  if (page && !home) document.addEventListener("pointerdown", (e) => { if (sndOn() && !(e.target.closest && e.target.closest(".ghsbtn"))) G.sound.test("signal"); }, { once: true, passive: true });   /* sound is on by default, but a browser only lets it start once the page has been touched: one chime then */
  if (box) box.addEventListener("click", (e) => { const b = e.target.closest(".ghsbtn"); if (!b || !G.sound) return; G.sound.set(!G.sound.on()); draw(); chime(); });
  const clock = (m) => { const h = Math.floor(m / 60), mm = m % 60, ap = h < 12 ? "AM" : "PM", h12 = h % 12 || 12; return G.lang === "ne" ? `${N(h12)}${mm ? ":" + N(String(mm).padStart(2, "0")) : ""} ${h < 12 ? "बिहान" : h < 16 ? "दिउँसो" : h < 19 ? "साँझ" : "राति"}` : `${h12}${mm ? ":" + String(mm).padStart(2, "0") : ""} ${ap}`; };
  function card() {
    const [al, rd, wx, marks] = D, now = Date.now(), d = new Date(now + G.tzMs), nowM = d.getUTCHours() * 60 + d.getUTCMinutes(), today = d.toISOString().slice(0, 10);
    const act = al ? al.alerts.filter((a) => a.trust === "Official" && !a.expired && !a.supersededBy && a.msgType !== "Cancel" && Date.parse(a.expires || "2999-01-01") > now && a.hazard !== "earthquake" && !(G.calm5 && G.calm5(a))) : [];
    const routes = rd ? rd.routes : [], blocked = routes.filter((r) => r.status === "blocked").length, oneway = routes.filter((r) => r.status === "oneway").length;
    const b5 = wx && wx.bulletin5, td = b5 && b5.days ? b5.days.find((x) => x.ad === today) : null;
    const m = (marks || [])[0], top = act.slice().sort((a, b) => (RK[b.severity] || 0) - (RK[a.severity] || 0) || b.sent.localeCompare(a.sent))[0], a = m ? m.alert : top;
    const head = (x) => { const i = x.info[G.lang] || x.info.ne; return G.headline ? G.headline(x, i) : i.headline; };
    let col = a ? G.SEVCOLOR[a.severity] || "#F28C1E" : "#16a34a";
    let status = "";
    if (m && m.win) { const s = m.win.s, e = m.win.e, inside = nowM >= s && nowM < e;
      status = `<p class="ghst ${inside ? "c" : "o"}"><i></i>${inside ? T(`अहिले बाटो बन्द छ · ${clock(e)} बजे खुल्छ`, `Road is closed now · opens at ${clock(e)}`) : nowM < s ? T(`अहिले बाटो खुला छ · ${clock(s)} बजे बन्द हुन्छ`, `Road is open now · closes at ${clock(s)}`) : T(`अहिले बाटो खुला छ · भोलि ${clock(s)} बजे फेरि बन्द`, `Road is open now · closes again at ${clock(s)} tomorrow`)}</p>
        <div class="ghbar" role="img" aria-label="${E(T(`दैनिक ${clock(s)} देखि ${clock(e)} सम्म बन्द`, `Closed daily ${clock(s)} to ${clock(e)}`))}"><u style="left:${(s / 14.4).toFixed(2)}%;width:${((e - s) / 14.4).toFixed(2)}%"></u><b style="left:${(nowM / 14.4).toFixed(2)}%"></b></div>`; }
    /* today's cards: one per item, drawn only from the data files, each with its source and the time it was checked */
    const MO = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], MN = ["जनवरी", "फेब्रुअरी", "मार्च", "अप्रिल", "मे", "जुन", "जुलाई", "अगस्ट", "सेप्टेम्बर", "अक्टोबर", "नोभेम्बर", "डिसेम्बर"];
    const loc = (iso) => new Date(Date.parse(iso) + G.tzMs), sday = (iso) => { const x = loc(iso); return T(`${MN[x.getUTCMonth()]} ${N(x.getUTCDate())}`, `${x.getUTCDate()} ${MO[x.getUTCMonth()]}`); };
    const isToday = (iso) => !!iso && loc(iso).toISOString().slice(0, 10) === today;
    const tm = (iso) => { const x = loc(iso), h = x.getUTCHours(), mi = String(x.getUTCMinutes()).padStart(2, "0"), h12 = h % 12 || 12; return T(`${h < 12 ? "बिहान" : h < 16 ? "दिउँसो" : h < 19 ? "साँझ" : "राति"} ${N(h12)}:${N(mi)}`, `${h12}:${mi} ${h < 12 ? "AM" : "PM"}`); };
    const when = (iso) => (isToday(iso) ? T(`आज ${tm(iso)}`, `today ${tm(iso)}`) : sday(iso));
    const old = (iso) => G.isStale(iso, 24);
    const items = [];
    const tile = (tone, icon, href, label, value, sub, foot, stale) => { items.push({ tone, icon, href, label, value, sub, foot }); return tileHtml(tone, icon, href, label, value, sub, foot, stale); };
    const tileHtml = (tone, icon, href, label, value, sub, foot, stale) => `<a class="ghc ${tone}${stale ? " old" : ""}" href="${R}${href}"><span class="ghci">${icon}</span><span class="ghct"><span class="ghcl">${label}</span><b class="ghcv">${value}</b>${sub ? `<span class="ghcs">${sub}</span>` : ""}<span class="ghcf">${foot}</span></span></a>`;
    const ic = (k) => (G.MIC ? G.MIC(k, 20) : ""), svg = (d) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${d}</svg>`;
    const RAIN = svg('<path d="M7 15a4 4 0 0 1 .6-8A5.5 5.5 0 0 1 18 8.6 3.3 3.3 0 0 1 17.5 15z"/><path d="M9 18l-1 2.5M13 18l-1 2.5M17 18l-1 2.5"/>');
    const LVT = { yellow: "yel", orange: "warn", red: "bad" }, LVC = { yellow: "#CA8A04", orange: "#F28C1E", red: "#DC2626" };
    const warn = td && td.level !== "green" && LVT[td.level] ? td : null, tiles = [];
    /* weather warning: DHM's 5-day bulletin, today's day */
    if (b5) { const src = T(`आधिकारिक · ${when(b5.issued)}`, `Official · ${when(b5.issued)}`), lab = T("मौसम सतर्कता", "Weather alert");
      if (warn) { const parts = ["red", "orange", "yellow"].map((l) => [l, td.areas && td.areas[l] ? td.areas[l].length : 0]).filter((x) => x[1]).map(([l, n]) => T(`${N(n)} जिल्लामा ${G.wxSay(l, td)[0]}`, `${G.wxSay(l, td)[1]} in ${n} district${n === 1 ? "" : "s"}`));
        tiles.push(tile(LVT[td.level], ic("weather"), "weather/", lab, parts.length ? parts.join(" · ") : T(...G.wxSay(td.level, td)), E(T(td.head_ne || td.ne || "", td.head_en || td.en || "")), src, "")); }
      else if (td) tiles.push(tile("ok", ic("weather"), "weather/", lab, T("आज सतर्कता छैन", "No alert today"), T("सबै ७७ जिल्लामा सतर्कता छैन", "No alert in any of the 77 districts"), src, ""));
      else tiles.push(tile("mute", ic("weather"), "weather/", lab, T("आजको बुलेटिन गतिमा छैन", "Gati does not hold today's bulletin"), T("मौसम विभागको साइटमा हेर्नुहोस्", "Check the weather department's site"), T(`आधिकारिक · ${sday(b5.issued)}`, `Official · ${sday(b5.issued)}`), old(b5.issued))); }
    /* rain today: DHM's Kathmandu forecast and the wettest station it measured, only while both are today's */
    const kt = wx && wx.forecast24 && wx.forecast24.kathmandu, ob = wx && wx.station_obs;
    if (kt && isToday(kt.issued)) { const wet = ob && isToday(ob.issued) && ob.stations ? ob.stations.filter((x) => x.rain_mm > 0).sort((x, y) => y.rain_mm - x.rain_mm)[0] : null;
      const sub = [kt.day_rain_pct != null ? T(`वर्षाको सम्भावना ${N(kt.day_rain_pct)}%`, `Chance of rain ${kt.day_rain_pct}%`) : "", wet ? T(`नापिएको सबैभन्दा बढी: ${E(wet.ne)} ${N(wet.rain_mm)} मि.मि.`, `Most measured: ${E(wet.en)} ${wet.rain_mm} mm`) : ""].filter(Boolean).join(" · ");
      tiles.push(tile("info", RAIN, "weather/", ((() => { const h = new Date(Date.parse(kt.issued) + 20700000).getUTCHours(); return !(h >= 6 && h < 18); })() ? T(`आज राति वर्षा · ${E(kt.name_ne)}`, `Rain tonight · ${E(kt.name_en)}`) : T(`आज वर्षा · ${E(kt.name_ne)}`, `Rain today · ${E(kt.name_en)}`)), E(T(kt.day_ne, kt.day_en)), sub, T(`आधिकारिक पूर्वानुमान · ${when(kt.issued)}`, `Official forecast · ${when(kt.issued)}`), "")); }
    /* highways: the road list, with the day it was checked */
    if (rd && rd.as_of) { const st = old(rd.as_of), nm = (r) => E(String(T(r.name_ne, r.name_en) || "").split(":")[0]), hit = routes.filter((r) => r.status === (blocked ? "blocked" : "oneway"));
      tiles.push(tile(blocked ? "bad" : oneway ? "warn" : st ? "mute" : "ok", ic("roads"), "roads/", T("राजमार्ग", "Highways"),
        blocked ? T(`${N(blocked)} सडक बन्द`, `${blocked} road${blocked === 1 ? "" : "s"} closed`) : oneway ? T(`${N(oneway)} खण्ड एकतर्फी`, `${oneway} section${oneway === 1 ? "" : "s"} one-way`) : st ? T("जाँच्दा मुख्य सडक बन्द थिएन", "No main road was closed when checked") : T("मुख्य सडक बन्द छैन", "No main road closed"),
        hit.slice(0, 2).map(nm).join(", ") + (hit.length > 2 ? T(` र अरू ${N(hit.length - 2)}`, ` and ${hit.length - 2} more`) : ""), T(`नेपाल प्रहरीको सूची · ${sday(rd.as_of)}`, `Nepal Police lists · ${sday(rd.as_of)}`), st)); }
    /* Valley traffic: where the clock stands against the rush hours the traffic police gave (traffic.js). Gati measures nothing here,
       so the label says it goes by the clock. Drawn on the wide hero; the phone home screen and the feed read "traffic" from LAST */
    let tfx = null; const X = G.traffic;
    if (X && TF && TF.rush) { try { const s = X.status(TF, now), src = TF.rush.src;
      tfx = { tone: s.k === "rush" ? "warn" : s.k === "calm" ? "ok" : "mute", icon: ic("traffic"), href: "traffic/", label: T("उपत्यकाको ट्राफिक · घडीअनुसार", "Valley traffic · by the clock"), value: E(s.head), sub: E(s.sub), foot: src ? `${E(T(src.ne, src.en))}${src.date && X.date ? " · " + X.date(src.date, now) : ""}` : "" };
      tiles.push(tileHtml(tfx.tone, tfx.icon, tfx.href, tfx.label, tfx.value, tfx.sub, tfx.foot, "")); } catch (e) { tfx = null; } }
    /* power cut: the NEA notice in force or coming, else that the last one has ended */
    const P = G.power, pw = D[4], pn = pw && pw.notices ? (P && P.all ? P.all(pw, now) : pw.notices.slice()).sort((x, y) => Date.parse(y.end) - Date.parse(x.end)) : [];
    if (P && P.current && pn.length) { const cur = P.current(pw, now), last = pn[0], chk = (cur || last).checked, pub = (cur || last).published || chk;
      tiles.push(cur ? tile("warn", ic("power"), `power/#${E(cur.id)}`, T("बिजुली कटौती", "Power cut"), E(P.status(cur, now)), E(T(cur.headline.ne, cur.headline.en)), `${T("आधिकारिक", "Official")} · ${sday(pub)}`, old(chk))
        : tile("mute", ic("power"), "power/", T("बिजुली कटौती", "Power cut"), T("अहिले कुनै कटौती सूचना छैन", "No power cut notice right now"), T(`${sday(last.start)} को कटौती सकियो`, `The ${sday(last.start)} cut has ended`), `${T("आधिकारिक", "Official")} · ${sday(pub)}`, old(chk))); }
    /* rivers: DHM gauges against their warning levels */
    const rv = D[5], gs = rv && rv.gauges ? rv.gauges.filter((g) => g.level != null && g.warning) : [];
    if (gs.length) { const chk = rv.as_of_iso || rv.checked, dg = gs.filter((g) => g.danger && g.level >= g.danger).length, wn = gs.filter((g) => g.level >= g.warning).length, st = old(chk);
      tiles.push(tile(dg ? "bad" : wn ? "warn" : st ? "mute" : "ok", ic("rivers"), "rivers/", T("नदी", "Rivers"),
        dg ? T(`${N(dg)} केन्द्र खतराको तहमाथि`, `${dg} gauge${dg === 1 ? "" : "s"} above danger level`) : wn ? T(`${N(wn)} केन्द्र सतर्कता तहमाथि`, `${wn} gauge${wn === 1 ? "" : "s"} above alert level`) : T(`${N(gs.length)} वटै केन्द्र सतर्कता तहभन्दा तल`, `All ${gs.length} gauges below alert level`),
        "", T(`आधिकारिक · ${sday(chk)}`, `Official · ${sday(chk)}`), st)); }
    /* emergency alerts: how many are active, and when the feed was last built */
    if (al) tiles.push(tile(act.length ? "info" : "ok", ic("alerts"), "alerts/", T("आपत्कालीन सूचना", "Emergency alerts"), act.length ? T(`${N(act.length)} सूचना जारी`, `${act.length} alert${act.length === 1 ? "" : "s"} active`) : T("अहिले कुनै जारी छैन", "None active right now"), "", T(`गतिको फिड · ${sday(al.generated)}`, `Gati's feed · ${sday(al.generated)}`), old(al.generated)));
    if (!a && warn) col = LVC[td.level];
    /* the same answer in plain parts, for the phone home screen and the feed */
    LAST = { items, traffic: tfx, wxday: td || null, notice: (wx && wx.notice) || null, bulletin: b5 ? { issued: b5.issued, url: b5.url, trust: b5.trust } : null, head: a ? { kind: "alert", col, title: E(head(a)), sub: `${E(G.agencyOf(a))} · ${G.npt(a.sent)}`, href: `alerts/${E(a.identifier)}/` }
      : warn ? { kind: "warn", col, title: T("आज मौसमको सतर्कता छ", "There is a weather alert today"), sub: E(T(td.where_ne || td.head_ne || "", td.where_en || td.head_en || "")), href: "weather/" }
        : { kind: "ok", col, title: T("अहिले कुनै आपत्कालीन सूचना जारी छैन", "No emergency alert is active right now"), sub: "", href: "alerts/" } };
    return `<div class="ghnow" style="--k:${col}"><p class="ghlive"><i></i>${T("अहिले · आधिकारिक स्रोतअनुसार", "Right now · per official sources")}</p>
      ${a ? `<p class="ghag">${G.sevChip ? G.sevChip(a.severity) : ""}<span>${E(G.agencyOf(a))} · ${G.npt(a.sent)}</span></p><h2><a href="${R}alerts/${E(a.identifier)}/">${E(head(a))}</a></h2>${status}`
        : warn ? `<h2><a href="${R}weather/">${T("आज मौसमको सतर्कता छ", "There is a weather alert today")}</a></h2><p class="ghwx">${E(T(td.where_ne || td.head_ne || "", td.where_en || td.head_en || ""))}${T("।", ".")}</p><p class="ghquiet">${T("अरू कुनै आपत्कालीन सूचना अहिले जारी छैन। आजका मुख्य कुरा तल छन्।", "No other emergency alert is active right now. Today's key updates are below.")}</p>`
        : `<h2>${T("अहिले कुनै आपत्कालीन सूचना जारी छैन", "No emergency alert is active right now")}</h2><p class="ghquiet">${T("तैपनि यात्रा अघि आजका मुख्य कुरा तल हेर्नुहोस्।", "Still, check today's key updates below before you travel.")}</p>`}
      ${tiles.length ? `<div class="ghcards" role="group" aria-label="${T("आजका मुख्य कुरा", "Today's key updates")}">${tiles.join("")}</div>` : ""}
      <p class="ghgo">${a ? `<a class="ghbtn" href="${R}alerts/${E(a.identifier)}/">${T("सूचना हेर्नुहोस्", "See the notice")} →</a>` : ""}<a class="ghbtn alt" href="${home ? R + "map/" : "#wlnow"}">${home ? T("नेपाल अहिले", "Nepal Now") : T("नक्सामा हेर्नुहोस्", "See it on the map")} ${home ? "→" : "↓"}</a></p></div>`;
  }
  /* a planned power cut notice from Nepal Electricity Authority (data/power.json), across the top of the hero from the day it
     is published until its time window ends: a card in the hero's own style, with the pylon picture, the day strip and
     chips. The helpers are power.js's, and the hero shows nothing without them */
  function power() {
    const P = G.power, doc = D && D[4], now = Date.now(), n = P && P.day && doc ? P.current(doc, now) : null; if (!n) return "";
    /* a notice over several days: the chips give its dates and the substations of the day that counts now */
    const sn = n.series ? [] : n.substations_named.map((x) => T(x.ne, x.en)), subs = sn.length > 1 ? sn.slice(0, -1).join(", ") + T(" र ", " and ") + sn[sn.length - 1] : sn.join("");
    const chips = n.series ? `<span>${P.icon("cal", 16)}${E(P.range(n.series))}</span><span>${P.icon("tower", 16)}${E([...new Set(n.day.rows.map((r) => (r.substation ? T(r.substation.ne, r.substation.en) : T(r.feeders.ne, r.feeders.en))))].join(" · "))}</span>`
      : `<span>${P.icon("turn", 16)}${T(`प्रत्येक फिडर अधिकतम ${N(n.max_hours_per_feeder)} घण्टा, आलोपालो`, `At most ${n.max_hours_per_feeder} hours per feeder, in rotation`)}</span><span>${P.icon("tower", 16)}${E(T(`${subs} सबस्टेशन`, `${subs} substations`))}</span>`;
    return `<a class="ghpw ${P.state(n, now)}" href="${R}power/#${E(n.id)}">${P.art()}<span class="ghpwt"><span class="ghpwk"><i></i>${T("बिजुली कटौती", "Power cut")} · ${E(T(n.agency.ne, n.agency.en))}</span><b class="ghpwh">${E(T(n.headline.ne, n.headline.en))}</b>
      <span class="ghpws">${E(P.status(n, now))}</span>${P.day(n, now, true)}
      <span class="ghpwc">${chips}</span></span><span class="ghpwgo">${T("आफ्नो ठाउँ हेर्नुहोस्", "Check your area")} →</span></a>`;
  }
  function draw() {
    box.innerHTML = `${home ? "" : '<svg class="ghwaves" viewBox="0 0 700 600" preserveAspectRatio="xMinYMid slice" aria-hidden="true"><path d="M124 216A150 150 0 0 1 124 384"/><path d="M224 149A270 270 0 0 1 224 451"/><path d="M323 82A390 390 0 0 1 323 518"/><path d="M423 15A510 510 0 0 1 423 585"/><path d="M522 -52A630 630 0 0 1 522 652"/></svg>'}${power()}<div class="ghmain"><p class="ghk">${T("नेपालका आधिकारिक विपद्, मौसम र सडक सूचना", "Nepal's official disaster, weather and road notices")}</p>
      <h1>${T("सही सूचना,<br><em>सही समयमा ।</em>", "The right alert,<br><em>right on time.</em>")}</h1><p class="ghq">${T("ढिलो आएको पूर्वसूचना समाचार मात्र हो।", "An alert that arrives late is only news.")}</p>
      <p class="ghcta">${home ? `<a class="ghbtn" href="${R}affected/">${T("म प्रभावित छु?", "Am I affected?")} →</a><a class="ghbtn alt" href="${R}route/">${T("मार्ग जाँच", "Route check")}</a>` : `<a class="ghbtn" href="${R}alerts/">${T("सूचना हेर्नुहोस्", "See the alerts")} →</a><a class="ghbtn alt" href="${R}map/">${T("नेपाल अहिले", "Nepal Now")} →</a>`}</p>
      ${home ? "" : `<p class="ghhz" aria-label="${T("प्रकोपअनुसार हेर्नुहोस्", "Look by hazard")}">${HZ.map(([k, p, ne, en, c]) => `<a href="${R}${p}" style="--c:${c}">${G.MIC ? G.MIC(k, 18) : ""}<span>${T(ne, en)}</span></a>`).join("")}</p>`}
      ${home ? "" : `<p class="ghsnd"><button type="button" class="ghsbtn" aria-pressed="${sndOn()}">${sndOn() ? "🔊" : "🔈"} <span>${sndOn() ? T("आवाज खुला", "Sound on") : T("आवाज", "Sound")}</span></button></p>`}<p class="ghfree">${T("निःशुल्क · खुला स्रोत · खाता चाहिँदैन", "Free · Open source · No account")}${home ? "" : ` · <a class="gholdl" href="${R}old/">${T("पुरानो गृहपृष्ठ", "Classic homepage")} →</a>`}</p>${home ? "" : `<p class="ghrec"><a href="${R}about/#recognition"><b aria-hidden="true">★</b><span>${T("२०२६ को शीर्ष ओपन सोर्स परियोजना", "Top Open Source Project of the Year 2026")}</span><i>GitHub Octoverse 2026</i></a></p>`}</div>${D ? card() : `<div class="ghnow"><p class="ghlive"><i></i>…</p></div>`}`;
    if (home) { const m = document.getElementById("main"); if (m) m.classList.add("hashero"); }
    if (D) { try { dispatchEvent(new Event("gati:today")); } catch (e) {} }
    /* the parts rise into place once, on arrival; a later redraw (language, the minute tick) does not replay it */
    if (!home && first && D) { first = false; box.classList.add("ghin"); setTimeout(() => box.classList.remove("ghin"), 1600); }
  }
  const J = (p) => G.json(p).catch(() => null);
  let LP = null; const load = () => LP || (LP = Promise.all([J("data/alerts.json"), J("data/roads.json"), J("data/weather.json"), G.brkMarks ? G.brkMarks().catch(() => []) : [], J("data/power.json"), J("data/rivers.json")]).then((d) => { D = d; return d; }));
  G.today = { load, get: () => { if (!D) return null; try { card(); } catch (e) { return null; } return LAST; } };
  if (!page) return;
  draw();
  load().then(() => { draw(); G.onLang(draw); setInterval(draw, 60000); });
  if (G.traffic && G.traffic.load) G.traffic.load().then((t) => { TF = t; if (D) draw(); }).catch(() => {});
})();
