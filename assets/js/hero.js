/* The Gati hero, shared by Home and the Welcome page: the tagline on one side and, on the other, what official
   sources say is in force right now, made hard to miss (severity colour, a live dot, the plain open/closed line for a
   timed road closure, and the way to the notice). Everything in the card is the same official data Nepal Now shows.
   Used on the Welcome page (it fills #wlhero). Home does not load it: Home keeps its own Nepal Now sentence. */
(function () {
  "use strict";
  const G = window.Gati, pg = document.body.dataset.page; if (!G || !/^(home|welcome)$/.test(pg)) return;
  const T = (ne, en) => (G.lang === "ne" ? ne : en), N = (v) => G.num(String(v)), E = G.esc, R = G.root, home = pg === "home";
  let box = document.getElementById("wlhero");
  if (!box) { const main = document.getElementById("main"); if (!main) return; const w = document.createElement("div"); w.className = "wrap gherowrap"; box = document.createElement("section"); w.append(box); (document.querySelector(".breaking") || main).before(w); }
  box.className = "ghero" + (home ? " home" : ""); box.setAttribute("aria-live", "polite");
  const RK = { Extreme: 4, Severe: 3, Moderate: 2, Minor: 1, Unknown: 0 };
  let D = null, chimes = 0, chimeT = 0, first = true;
  const HZ = [["affected", "affected/", "म प्रभावित छु?", "Am I affected?", "#DC143C"], ["rivers", "rivers/", "बाढी र नदी", "Floods and rivers", "#2B7BD6"], ["roads", "roads/", "सडक", "Roads", "#EA7A0C"], ["weather", "weather/", "मौसम", "Weather", "#0F7C86"], ["earthquakes", "earthquakes/", "भूकम्प", "Earthquakes", "#7C3AED"], ["safety", "safety/", "के गर्ने", "What to do", "#16a34a"]];
  const sndOn = () => !!(G.sound && G.sound.on());
  /* with sound on, the chime plays as the waves light up, a few times, then stays quiet */
  const chime = () => { clearInterval(chimeT); chimes = 0; if (!sndOn()) return; G.sound.test("signal"); chimeT = setInterval(() => { if (!sndOn() || document.hidden || ++chimes >= 4) return clearInterval(chimeT); G.sound.play("signal"); }, 3200); };
  if (!home) document.addEventListener("pointerdown", (e) => { if (sndOn() && !(e.target.closest && e.target.closest(".ghsbtn"))) G.sound.test("signal"); }, { once: true, passive: true });   /* sound is on by default, but a browser only lets it start once the page has been touched: one chime then */
  box.addEventListener("click", (e) => { const b = e.target.closest(".ghsbtn"); if (!b || !G.sound) return; G.sound.set(!G.sound.on()); draw(); chime(); });
  const clock = (m) => { const h = Math.floor(m / 60), mm = m % 60, ap = h < 12 ? "AM" : "PM", h12 = h % 12 || 12; return G.lang === "ne" ? `${N(h12)}${mm ? ":" + N(String(mm).padStart(2, "0")) : ""} ${h < 12 ? "बिहान" : h < 16 ? "दिउँसो" : h < 19 ? "साँझ" : "राति"}` : `${h12}${mm ? ":" + String(mm).padStart(2, "0") : ""} ${ap}`; };
  function card() {
    const [al, rd, wx, marks] = D, now = Date.now(), d = new Date(now + G.tzMs), nowM = d.getUTCHours() * 60 + d.getUTCMinutes(), today = d.toISOString().slice(0, 10);
    const act = al ? al.alerts.filter((a) => a.trust === "Official" && !a.expired && !a.supersededBy && a.msgType !== "Cancel" && Date.parse(a.expires || "2999-01-01") > now && a.hazard !== "earthquake") : [];
    const routes = rd ? rd.routes : [], blocked = routes.filter((r) => r.status === "blocked").length, oneway = routes.filter((r) => r.status === "oneway").length;
    const b5 = wx && wx.bulletin5, td = b5 && b5.days ? b5.days.find((x) => x.ad === today) : null;
    const m = (marks || [])[0], top = act.slice().sort((a, b) => (RK[b.severity] || 0) - (RK[a.severity] || 0) || b.sent.localeCompare(a.sent))[0], a = m ? m.alert : top;
    const head = (x) => { const i = x.info[G.lang] || x.info.ne; return G.headline ? G.headline(x, i) : i.headline; };
    const col = a ? G.SEVCOLOR[a.severity] || "#F28C1E" : "#16a34a";
    let status = "";
    if (m && m.win) { const s = m.win.s, e = m.win.e, inside = nowM >= s && nowM < e;
      status = `<p class="ghst ${inside ? "c" : "o"}"><i></i>${inside ? T(`अहिले बाटो बन्द छ · ${clock(e)} बजे खुल्छ`, `Road is closed now · opens at ${clock(e)}`) : nowM < s ? T(`अहिले बाटो खुला छ · ${clock(s)} बजे बन्द हुन्छ`, `Road is open now · closes at ${clock(s)}`) : T(`अहिले बाटो खुला छ · भोलि ${clock(s)} बजे फेरि बन्द`, `Road is open now · closes again at ${clock(s)} tomorrow`)}</p>
        <div class="ghbar" role="img" aria-label="${E(T(`दैनिक ${clock(s)} देखि ${clock(e)} सम्म बन्द`, `Closed daily ${clock(s)} to ${clock(e)}`))}"><u style="left:${(s / 14.4).toFixed(2)}%;width:${((e - s) / 14.4).toFixed(2)}%"></u><b style="left:${(nowM / 14.4).toFixed(2)}%"></b></div>`; }
    const WL = { green: ["ok", T("आज मौसम चेतावनी छैन", "No weather warning today")], yellow: ["warn", T("मौसम: ताजा जानकारी लिनुहोस्", "Weather: stay informed")], orange: ["warn", T("मौसम: तयार रहनुहोस्", "Weather: be prepared")], red: ["bad", T("मौसम: तुरुन्त सुरक्षित हुनुहोस्", "Weather: act now")] };
    const chips = [[act.length ? "info" : "ok", T(`${N(act.length)} आधिकारिक सूचना चालु`, `${act.length} official notice${act.length === 1 ? "" : "s"} in force`), "alerts/"],
      [blocked ? "bad" : oneway ? "warn" : "ok", blocked ? T(`${N(blocked)} सडक बन्द`, `${blocked} road${blocked === 1 ? "" : "s"} blocked`) : oneway ? T(`${N(oneway)} खण्ड एकतर्फी`, `${oneway} one-way`) : T("मुख्य सडक बन्द छैन", "No main road blocked"), "roads/"],
      td && WL[td.level] ? [WL[td.level][0], WL[td.level][1], "weather/"] : null].filter(Boolean);
    return `<div class="ghnow" style="--k:${col}"><p class="ghlive"><i></i>${T("अहिले · आधिकारिक स्रोतअनुसार", "Right now · per official sources")}</p>
      ${a ? `<p class="ghag">${G.sevChip ? G.sevChip(a.severity) : ""}<span>${E(G.agencyOf(a))} · ${G.npt(a.sent)}</span></p><h2><a href="${R}alerts/${E(a.identifier)}/">${E(head(a))}</a></h2>${status}`
        : `<h2>${T("अहिले कुनै आधिकारिक सूचना चालु छैन", "No official notice is in force right now")}</h2><p class="ghquiet">${T("यसको अर्थ खतरा छैन भन्ने होइन।", "That is not an all clear.")}</p>`}
      <p class="ghchips">${chips.map(([t, l, h]) => `<a class="${t}" href="${R}${h}">${E(l)}</a>`).join("")}</p>
      <p class="ghgo">${a ? `<a class="ghbtn" href="${R}alerts/${E(a.identifier)}/">${T("सूचना हेर्नुहोस्", "See the notice")} →</a>` : ""}<a class="ghbtn alt" href="${home ? R + "map/" : "#wlnow"}">${home ? T("नेपाल अहिले", "Nepal Now") : T("नक्सामा हेर्नुहोस्", "See it on the map")} ${home ? "→" : "↓"}</a></p></div>`;
  }
  /* a planned power cut notice from Nepal Electricity Authority (data/power.json), across the top of the hero from the day it
     is published until its time window ends: a card in the hero's own style, with the pylon picture, the day strip and
     chips. The helpers are power.js's, and the hero shows nothing without them */
  function power() {
    const P = G.power, doc = D && D[4], now = Date.now(), n = P && P.day && doc ? P.current(doc, now) : null; if (!n) return "";
    const sn = n.substations_named.map((x) => T(x.ne, x.en)), subs = sn.length > 1 ? sn.slice(0, -1).join(", ") + T(" र ", " and ") + sn[sn.length - 1] : sn.join("");
    return `<a class="ghpw ${P.state(n, now)}" href="${R}power/#${E(n.id)}">${P.art()}<span class="ghpwt"><span class="ghpwk"><i></i>${T("बिजुली कटौती", "Power cut")} · ${E(T(n.agency.ne, n.agency.en))}</span><b class="ghpwh">${E(T(n.headline.ne, n.headline.en))}</b>
      <span class="ghpws">${E(P.status(n, now))}</span>${P.day(n, now, true)}
      <span class="ghpwc"><span>${P.icon("turn", 16)}${T(`प्रत्येक फिडर अधिकतम ${N(n.max_hours_per_feeder)} घण्टा, आलोपालो`, `At most ${n.max_hours_per_feeder} hours per feeder, in rotation`)}</span><span>${P.icon("tower", 16)}${E(T(`${subs} सबस्टेशन`, `${subs} substations`))}</span></span></span><span class="ghpwgo">${T("आफ्नो ठाउँ हेर्नुहोस्", "Check your area")} →</span></a>`;
  }
  function draw() {
    box.innerHTML = `${home ? "" : '<svg class="ghwaves" viewBox="0 0 700 600" preserveAspectRatio="xMinYMid slice" aria-hidden="true"><path d="M124 216A150 150 0 0 1 124 384"/><path d="M224 149A270 270 0 0 1 224 451"/><path d="M323 82A390 390 0 0 1 323 518"/><path d="M423 15A510 510 0 0 1 423 585"/><path d="M522 -52A630 630 0 0 1 522 652"/></svg>'}${power()}<div class="ghmain"><p class="ghk">${T("नेपालका आधिकारिक विपद्, मौसम र सडक सूचना", "Nepal's official disaster, weather and road notices")}</p>
      <h1>${T("सही सूचना,<br><em>सही समयमा ।</em>", "The right alert,<br><em>right on time.</em>")}</h1><p class="ghq">${T("ढिलो आएको चेतावनी समाचार मात्र हो।", "A warning that arrives late is only news.")}</p>
      <p class="ghcta">${home ? `<a class="ghbtn" href="${R}affected/">${T("म प्रभावित छु?", "Am I affected?")} →</a><a class="ghbtn alt" href="${R}route/">${T("मार्ग जाँच", "Route check")}</a>` : `<a class="ghbtn" href="${R}alerts/">${T("सूचना हेर्नुहोस्", "See the alerts")} →</a><a class="ghbtn alt" href="${R}map/">${T("नेपाल अहिले", "Nepal Now")} →</a>`}</p>
      ${home ? "" : `<p class="ghhz" aria-label="${T("प्रकोपअनुसार हेर्नुहोस्", "Look by hazard")}">${HZ.map(([k, p, ne, en, c]) => `<a href="${R}${p}" style="--c:${c}">${G.MIC ? G.MIC(k, 18) : ""}<span>${T(ne, en)}</span></a>`).join("")}</p>`}
      ${home ? "" : `<p class="ghsnd"><button type="button" class="ghsbtn" aria-pressed="${sndOn()}">${sndOn() ? "🔊" : "🔈"} <span>${sndOn() ? T("आवाज खुला", "Sound on") : T("आवाज", "Sound")}</span></button></p>`}<p class="ghfree">${T("निःशुल्क · खुला स्रोत · खाता चाहिँदैन", "Free · Open source · No account")}${home ? "" : ` · <a class="gholdl" href="${R}old/">${T("पुरानो गृहपृष्ठ", "Classic homepage")} →</a>`}</p>${home ? "" : `<p class="ghrec"><a href="${R}about/#recognition"><b aria-hidden="true">★</b><span>${T("२०२६ को शीर्ष ओपन सोर्स परियोजना", "Top Open Source Project of the Year 2026")}</span><i>GitHub Octoverse 2026</i></a></p>`}</div>${D ? card() : `<div class="ghnow"><p class="ghlive"><i></i>…</p></div>`}`;
    if (home) { const m = document.getElementById("main"); if (m) m.classList.add("hashero"); }
    /* the parts rise into place once, on arrival; a later redraw (language, the minute tick) does not replay it */
    if (!home && first && D) { first = false; box.classList.add("ghin"); setTimeout(() => box.classList.remove("ghin"), 1600); }
  }
  draw();
  const J = (p) => G.json(p).catch(() => null);
  Promise.all([J("data/alerts.json"), J("data/roads.json"), J("data/weather.json"), G.brkMarks ? G.brkMarks().catch(() => []) : [], J("data/power.json")]).then((d) => { D = d; draw(); G.onLang(draw); setInterval(draw, 60000); });
})();
