/* Nepal right now, in numbers. Big counters built only from the data files Gati already publishes. Each counter
   names its source and that source's own date, and links to the page that holds the detail. Counts are never added
   across agencies (NSC and USGS earthquakes each keep their own number). The data is read again every five minutes
   while the page is open; the clock and the time since the last earthquake tick every second. */
(function () {
  const G = window.Gati; if (!G) return;
  const T = (ne, en) => (G.lang === "ne" ? ne : en), N = (v) => G.num(String(v)), E = G.esc, R = G.root;
  const $ = (id) => document.getElementById(id);
  const RED = "#DC2626", AMB = "#EA7A0C", BLU = "#2B7BD6", PUR = "#7C3AED", TEA = "#0F7C86", YEL = "#D97706";
  let D = null, lastQ = null;
  const get = (p) => G.json(p).catch(() => null);
  const day = (ms) => Math.floor((ms + G.tzMs) / 864e5);
  const dstr = (iso) => { if (!iso) return ""; const d = new Date(Date.parse(iso) + G.tzMs), MN = ["जनवरी", "फेब्रुअरी", "मार्च", "अप्रिल", "मे", "जुन", "जुलाई", "अगस्ट", "सेप्टेम्बर", "अक्टोबर", "नोभेम्बर", "डिसेम्बर"], ME = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return G.lang === "ne" ? `${MN[d.getUTCMonth()]} ${N(d.getUTCDate())}` : `${d.getUTCDate()} ${ME[d.getUTCMonth()]}`; };
  const tile = (o) => `<${o.href ? `a href="${R}${o.href}"` : "div"} class="xn${o.wide ? " wide" : ""}${o.zero ? " zero" : ""}" style="--c:${o.c}"><span class="xnl">${o.label}</span><span class="xnv"${o.id ? ` id="${o.id}"` : ""}>${o.value}</span>${o.sub ? `<span class="xnx">${o.sub}</span>` : ""}<span class="xns">${o.src}</span></${o.href ? "a" : "div"}>`;
  const since = (ms) => { let s = Math.max(0, Math.floor((Date.now() - ms) / 1000)); const d = Math.floor(s / 86400); s -= d * 86400; const h = Math.floor(s / 3600); s -= h * 3600; const m = Math.floor(s / 60); s -= m * 60;
    return T(`${N(d)} दिन ${N(h)} घण्टा ${N(m)} मिनेट ${N(String(s).padStart(2, "0"))} सेकेन्ड`, `${d} d ${h} h ${m} min ${String(s).padStart(2, "0")} s`); };

  function clock() {
    const d = new Date(Date.now() + G.tzMs), p = (v) => String(v).padStart(2, "0"); let h = d.getUTCHours(); const ap = h >= 12 ? "PM" : "AM", h12 = h % 12 || 12;
    const bs = window.BS && window.BS.toBS ? window.BS.toBS(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()) : null;
    const date = bs ? (G.lang === "ne" ? `${window.BS.MN[bs.m - 1]} ${N(bs.d)}, ${N(bs.y)}` : `${bs.d} ${window.BS.ME[bs.m - 1]} ${bs.y} BS`) : "";
    const c = $("nclock"); if (c) c.innerHTML = `<b>${G.lang === "ne" ? N(`${p(h)}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())}`) : `${h12}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())} ${ap}`}</b><span>${T("नेपाली समय", "Nepal time")}${date ? " · " + date : ""}</span>`;
    const q = $("nsince"); if (q && lastQ) q.textContent = since(lastQ);
  }

  function draw() {
    const box = $("ngrid"); if (!box) return;
    if (!D) { box.innerHTML = `<p class="meta">${T("लोड हुँदै…", "Loading…")}</p>`; return; }
    const now = Date.now(), out = [], al = D.al ? D.al.alerts || [] : null;
    if (al) {
      const act = al.filter((a) => a.trust === "Official" && !a.expired && !a.supersededBy && a.msgType !== "Cancel" && Date.parse(a.expires || "2999-01-01") > now && a.hazard !== "earthquake");
      const hit = {}; act.forEach((a) => (a.districts || []).forEach((c) => (hit[c] = 1))); const nd = Object.keys(hit).length, nat = act.filter((a) => !a.districts || !a.districts.length).length;
      /* a daily bulletin that says "no alert" is filed at the lowest level, so the tile also says how many are above it */
      const hi = act.filter((a) => a.severity === "Moderate" || a.severity === "Severe" || a.severity === "Extreme").length;
      const src = `${T("गतिले प्रसारण गरेका आधिकारिक सूचना", "Official alerts relayed by Gati")} · ${G.npt(D.al.generated)}`;
      out.push(tile({ href: "alerts/", c: RED, zero: !act.length, label: T("लागू आधिकारिक सूचना", "Official alerts in force"), value: N(act.length), sub: T(`तयार रहन वा कदम चाल्न भन्ने: ${N(hi)} · देशभरका: ${N(nat)}`, `${hi} ask you to prepare or act · ${nat} nationwide`), src }));
      out.push(tile({ href: "map/", c: RED, zero: !nd, label: T("सूचनामा नाम परेका जिल्ला", "Districts named in an alert"), value: `${N(nd)}<small> / ${N(77)}</small>`, sub: nd ? "" : T("अहिले कुनै जिल्लाको नाम छैन", "No district is named right now"), src }));
    }
    if (D.rd && D.rd.routes) { const rs = D.rd.routes, b = rs.filter((r) => r.status === "blocked").length, o = rs.filter((r) => r.status === "oneway").length, timed = (D.marks || []).filter((m) => m.win).length;
      const src = `${T("नेपाल प्रहरी र सडक विभागका सूचना", "Nepal Police and Department of Roads notices")} · ${G.npt(D.rd.as_of)}`;
      out.push(tile({ href: "roads/", c: RED, zero: !b, label: T("अवरुद्ध सडक खण्ड", "Road sections blocked"), value: N(b), sub: T(`${N(rs.length)} खण्डमध्ये`, `of ${rs.length} sections`), src }));
      out.push(tile({ href: "roads/", c: AMB, zero: !o && !timed, label: T("एकतर्फी सडक खण्ड", "Road sections one-way"), value: N(o), sub: timed ? T(`दैनिक समय तोकिएको बन्द: ${N(timed)}`, `Daily timed closures: ${timed}`) : "", src })); }
    if (D.rv && D.rv.gauges) { const g = D.rv.gauges, w = g.filter((x) => x.level != null && x.warning != null && x.level >= x.warning).length, dn = g.filter((x) => x.level != null && x.danger != null && x.level >= x.danger).length;
      out.push(tile({ href: "rivers/", c: BLU, zero: !w, label: T("सतर्कता तहभन्दा माथिका नदी मापन केन्द्र", "River gauges above the alert level"), value: `${N(w)}<small> / ${N(g.length)}</small>`, sub: T(`खतरा तहभन्दा माथि: ${N(dn)}`, `Above the danger level: ${dn}`), src: `${T("जल तथा मौसम विज्ञान विभाग, नदी निगरानी", "Department of Hydrology and Meteorology, river watch")} · ${G.npt(D.rv.as_of_iso || D.rv.as_of)}` })); }
    if (D.wx && D.wx.bulletin5 && D.wx.bulletin5.days) { const b5 = D.wx.bulletin5, td = new Date(now + G.tzMs).toISOString().slice(0, 10), days = b5.days.filter((x) => x.ad >= td), on = days.filter((x) => x.level !== "green"), d0 = days[0];
      out.push(tile({ href: "weather/", c: TEA, zero: !on.length, label: T("मौसम सतर्कता भएका दिन", "Days with a weather alert"), value: `${N(on.length)}<small> / ${N(days.length)}</small>`, sub: d0 ? E(T(d0.ne, d0.en)) : "", src: `${T("जल तथा मौसम विज्ञान विभाग, ५ दिने बुलेटिन", "Department of Hydrology and Meteorology, 5-day bulletin")} · ${G.npt(b5.issued)}` })); }
    if (al) { const Q = al.filter((a) => a.hazard === "earthquake").map((a) => { const p = a.info.en.params || {}; return { a, t: Date.parse(p["gati:sourceTime"] || a.sent), ms: p["gati:magnitude"] || "", usgs: /usgs/i.test(a.info.en.web || "") }; }).sort((x, y) => y.t - x.t);
      const in30 = Q.filter((q) => now - q.t <= 30 * 864e5), nsc = in30.filter((q) => !q.usgs).length, us = in30.filter((q) => q.usgs).length, q0 = Q[0];
      out.push(tile({ href: "earthquakes/", c: PUR, zero: !nsc && !us, label: T("३० दिनका भूकम्प (NSC)", "Earthquakes in 30 days (NSC)"), value: N(nsc), sub: T(`USGS को सूचीमा: ${N(us)} (अलग गन्ती, जोडिएको छैन)`, `In the USGS list: ${us} (counted apart, not added)`), src: `${T("राष्ट्रिय भूकम्प मापन केन्द्र र USGS", "National Earthquake Monitoring Centre and USGS")}${q0 ? " · " + dstr(new Date(q0.t).toISOString()) : ""}` }));
      if (q0) { lastQ = q0.t; const i = q0.a.info[G.lang] || q0.a.info.ne;
        out.push(tile({ href: `alerts/${E(q0.a.identifier)}/`, wide: true, c: PUR, label: T("गतिको सूचीको पछिल्लो भूकम्पपछि बितेको समय", "Time since the last earthquake in Gati's list"), id: "nsince", value: since(q0.t), sub: E(i.headline || ""), src: `${q0.usgs ? "USGS" : T("राष्ट्रिय भूकम्प मापन केन्द्र", "National Earthquake Monitoring Centre")} · ${G.npt(new Date(q0.t).toISOString())}` })); } }
    if (D.pw && D.pw.notices) { /* a notice over several days ("series") counts on each of its days */
      const pwl = D.pw.notices.concat((D.pw.series || []).map((x) => ({ published: x.published, start: x.days[0].date + "T00:00:00+05:45", end: x.days[x.days.length - 1].date + "T23:59:00+05:45" })));
      const t = day(now), on = pwl.filter((n) => n.start && n.end && day(Date.parse(n.start)) <= t && day(Date.parse(n.end)) >= t), lastN = pwl.map((n) => n.published).filter(Boolean).sort().pop();
      out.push(tile({ href: "power/", c: YEL, zero: !on.length, label: T("आजका बिजुली कटौती सूचना", "Power cut notices for today"), value: N(on.length), sub: "", src: `${T("नेपाल विद्युत प्राधिकरण", "Nepal Electricity Authority")}${lastN ? " · " + T("पछिल्लो सूचना ", "latest notice ") + dstr(lastN + "T12:00:00+05:45") : ""}` })); }
    box.innerHTML = out.join("") || `<div class="na">${T("डेटा अहिले खुलेन। केही बेरमा फेरि हेर्नुहोस्।", "The data could not be loaded just now. Try again in a little while.")}</div>`;
    const f = $("nfoot"); if (f) f.innerHTML = `${T("शून्यको अर्थ खतरा छैन भन्ने होइन; स्रोतले अहिले त्यो कुरा जनाएको छैन भन्ने मात्र हो। हरेक अङ्कको मिति आफ्नै स्रोतको हो।", "A zero is not an all clear; it only means the source reports none right now. Each number carries its own source's date.")} <a href="${R}map/">${T("नक्सामा हेर्नुहोस्", "See it on the map")}</a> · <a href="${R}replay/">${T("समय घुमाएर हेर्नुहोस्", "Go back in time")}</a>`;
    clock();
  }
  function load() {
    return Promise.all([get("data/alerts.json"), get("data/roads.json"), get("data/rivers.json"), get("data/weather.json"), get("data/power.json"), G.brkMarks ? G.brkMarks().catch(() => []) : []])
      .then(([al, rd, rv, wx, pw, marks]) => { D = { al, rd, rv, wx, pw, marks }; draw(); });
  }
  draw(); clock(); load(); setInterval(clock, 1000); setInterval(load, 5 * 60000);
  G.onLang(draw);
})();
