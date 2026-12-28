/* Power cuts page: planned power interruption notices from Nepal Electricity Authority (NEA), relayed as published
   (data/power.json). Nepali text and place names are shown exactly as printed in the notice; the English place names
   are Gati's transliteration. A notice gives a time window and says each feeder is cut in rotation, so the page never
   says a given place is without power at a given minute.
   G.power (window state, day label, clock, the day strip and the icons) is shared with the hero (hero.js), which loads
   this file's data too. The page is laid out like the site's other sections: an answer strip from the shared chart kit
   (viz.js), then cards. Its drawings (the day strip, the ring, the substation line diagram) are pictures of the notice's
   own words and numbers; none is a map or a measurement.
   The cards answer a tap: a substation shows what Gati holds for it, and a distribution centre or a feeder opens its
   places. Every one is a real button, so the keyboard and a screen reader get the same page. */
(function () {
  "use strict";
  const G = window.Gati; if (!G) return;
  const T = (ne, en) => (G.lang === "ne" ? ne : en), E = G.esc, N = (v) => G.num(String(v)), R = G.root;
  const DAY = 86400000, MO = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const MON = ["जनवरी", "फेब्रुअरी", "मार्च", "अप्रिल", "मे", "जुन", "जुलाई", "अगस्ट", "सेप्टेम्बर", "अक्टोबर", "नोभेम्बर", "डिसेम्बर"];
  const WN = ["आइतबार", "सोमबार", "मङ्गलबार", "बुधबार", "बिहीबार", "शुक्रबार", "शनिबार"], WE = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const np = (ms) => new Date(ms + G.tzMs);                                   /* a Date whose UTC fields read as Nepal time */
  const dayNo = (ms) => Math.floor((ms + G.tzMs) / DAY);
  const P = {};
  /* 10:00 -> "बिहान १०:००" / "10:00 AM" */
  P.clock = (ms) => { const d = np(ms), h = d.getUTCHours(), m = String(d.getUTCMinutes()).padStart(2, "0"), h12 = h % 12 || 12;
    return G.lang === "ne" ? `${h < 12 ? "बिहान" : h < 17 ? "दिउँसो" : h < 19 ? "साँझ" : "राति"} ${N(h12)}:${N(m)}` : `${h12}:${m} ${h < 12 ? "AM" : "PM"}`; };
  /* "आज" / "भोलि" / the date, in Nepal time */
  P.dayWord = (ms, now) => { const k = dayNo(ms) - dayNo(now); return k === 0 ? T("आज", "today") : k === 1 ? T("भोलि", "tomorrow") : P.date(ms, true); };
  P.date = (ms, short) => { const d = np(ms), y = d.getUTCFullYear(), m = d.getUTCMonth(), dd = d.getUTCDate(), w = d.getUTCDay(), b = window.BS && window.BS.toBS(y, m + 1, dd);
    if (G.lang === "ne") { const bs = b ? `${N(b.y)} ${window.BS.MN[b.m - 1]} ${N(b.d)}` : ""; return short ? (bs || `${N(dd)} ${MON[m]}`) : `${bs ? bs + ", " : ""}${WN[w]} (${N(dd)} ${MON[m]} ${N(y)})`; }
    const bs = b ? `${window.BS.ME[b.m - 1]} ${b.d}, ${b.y} BS` : ""; return short ? `${dd} ${MO[m]}` : `${WE[w]}, ${dd} ${MO[m]} ${y}${bs ? ` (${bs})` : ""}`; };
  P.state = (n, now) => { const s = Date.parse(n.start), e = Date.parse(n.end); return now < s ? "soon" : now < e ? "on" : "done"; };
  /* the notice the hero should carry: published, and its window not over yet; the one ending first */
  P.current = (doc, now) => { const l = P.all(doc, now).filter((n) => Date.parse(n.end) > now && Date.parse(n.published + "T00:00:00" + G.tzIso) <= now); l.sort((a, b) => Date.parse(a.end) - Date.parse(b.end)); return l[0] || null; };
  /* A notice that runs over several days, each day with its own feeders, hours and places, is kept apart in the data
     ("series"), so a saved older copy of this file, which reads "notices" only, is left alone. For the hero and the
     status line it is seen as one notice whose window is that of the day that counts now: the first day whose hours are
     not over yet, else the last. */
  const iso = (date, hm) => Date.parse(`${date}T${hm}:00${G.tzIso}`);
  P.rowWin = (d, r) => [iso(d.date, r.start), iso(d.date, r.end)];
  P.dayWin = (d) => [Math.min(...d.rows.map((r) => iso(d.date, r.start))), Math.max(...d.rows.map((r) => iso(d.date, r.end)))];
  P.dayOf = (s, now) => s.days.find((d) => P.dayWin(d)[1] > now) || s.days[s.days.length - 1];
  P.view = (s, now) => { const d = P.dayOf(s, now), w = P.dayWin(d); return Object.assign({}, s, { start: new Date(w[0]).toISOString(), end: new Date(w[1]).toISOString(), series: s, day: d }); };
  P.all = (doc, now) => ((doc && doc.notices) || []).concat(((doc && doc.series) || []).map((s) => P.view(s, now)));
  /* "पुस ४ देखि १२ सम्म" / "Poush 4 to 12 (19 to 27 December)" */
  P.range = (s) => { const a = s.days[0], z = s.days[s.days.length - 1], B = window.BS, am = iso(a.date, "12:00"), zm = iso(z.date, "12:00"), A = np(am), Z = np(zm), one = B && a.bs.m === z.bs.m;
    if (a === z) return G.lang === "ne" ? P.date(am, true) : `${B ? `${B.ME[a.bs.m - 1]} ${a.bs.d} ` : ""}(${A.getUTCDate()} ${MO[A.getUTCMonth()]})`;
    if (G.lang === "ne") return one ? `${B.MN[a.bs.m - 1]} ${N(a.bs.d)} देखि ${N(z.bs.d)} सम्म` : `${P.date(am, true)} देखि ${P.date(zm, true)} सम्म`;
    return `${one ? `${B.ME[a.bs.m - 1]} ${a.bs.d} to ${z.bs.d} ` : ""}(${A.getUTCDate()}${A.getUTCMonth() === Z.getUTCMonth() ? "" : " " + MO[A.getUTCMonth()]} to ${Z.getUTCDate()} ${MO[Z.getUTCMonth()]})`; };
  P.status = (n, now) => { const st = P.state(n, now), s = Date.parse(n.start), e = Date.parse(n.end);
    return st === "on" ? T(`अहिले लागू · ${P.dayWord(e, now)} ${P.clock(e)} बजेसम्म`, `In force now · until ${P.clock(e)} ${P.dayWord(e, now)}`)
      : st === "soon" ? T(`${P.dayWord(s, now)} ${P.clock(s)} बजे सुरु हुन्छ`, `Starts ${P.dayWord(s, now)} at ${P.clock(s)}`)
      : T("यो सूचनाको समय सकिएको छ", "This notice's time window has ended"); };
  P.window = (n, now) => { const s = Date.parse(n.start), e = Date.parse(n.end); return T(`${P.dayWord(s, now)} ${P.clock(s)} बजेदेखि ${P.clock(e)} बजेसम्म`, `${P.dayWord(s, now)}, ${P.clock(s)} to ${P.clock(e)}`); };
  P.feeders = (n) => n.groups.flatMap((g) => g.rows.flatMap((r) => r.feeders));
  P.bolt = (w) => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="currentColor" aria-hidden="true" focusable="false"><path d="M13.6 2 5 13.4h5.4L9.2 22 18.6 9.9h-5.7z"/></svg>`;
  /* line icons in the site's own style (common.js MIC): 24 box, round joins, the colour of the text around them */
  const ICON = { tower: '<path d="M9.5 21 11 4h2l1.5 17"/><path d="M5 8.5h14M7 13h10M8 21h8"/><path d="M5 8.5v2M19 8.5v2M10.3 13l4 5.2M13.7 13l-4 5.2"/>',
    cal: '<rect x="4" y="5.5" width="16" height="14.5" rx="2.5"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    turn: '<path d="M19.5 9A8 8 0 0 0 5.3 7.7L4 9.5"/><path d="M4 5v4.5h4.5"/><path d="M4.500 15a8 8 0 0 0 14.200 1.300L20 14.500"/><path d="M20 19v-4.500h-4.500"/>',
    home: '<path d="M4 11.5 12 4.500l8 7"/><path d="M6.500 10v9.500h11V10"/><path d="M10.500 19.500v-5h3v5"/>',
    hub: '<path d="M5 20.5V8l7-4 7 4v12.5"/><path d="M3.500 20.500h17M9.500 20.500v-5h5v5M9 11h.1M12 11h.1M15 11h.1"/>',
    find: '<circle cx="10.5" cy="10.500" r="6"/><path d="m15 15 5 5"/>',
    doc: '<path d="M7 3.5h7l4 4v13H7z"/><path d="M14 3.500v4h4M9.500 12h5M9.500 15.500h5"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 7.800v.1"/>',
    pin: '<path d="M12 21s6.500-6 6.500-11a6.500 6.500 0 0 0-13 0c0 5 6.500 11 6.500 11Z"/><circle cx="12" cy="10" r="2.300"/>',
    sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.500v2.500M12 19v2.500M2.500 12H5M19 12h2.500M5.300 5.300l1.800 1.800M16.900 16.900l1.800 1.800M5.300 18.700l1.800-1.800M16.900 7.100l1.800-1.800"/>',
    moon: '<path d="M20 14.5A8 8 0 0 1 9.500 4a8 8 0 1 0 10.500 10.500Z"/>',
    chev: '<path d="m6.500 9.500 5.500 5.500 5.500-5.500"/>', down: '<path d="M12 5v14M6.500 13.500 12 19l5.500-5.500"/>' };
  P.icon = (k, w) => `<svg class="pwic" viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICON[k] || ""}</svg>`;
  /* the picture for the hero and the page head of a notice: a pylon with the bolt beside it */
  P.art = () => `<span class="pwart" aria-hidden="true">${P.icon("tower", 40)}<i>${P.bolt(18)}</i></span>`;
  P.word = (n, now) => { const st = P.state(n, now); return st === "on" ? T("अहिले लागू", "In force now") : st === "soon" ? T("आउँदै छ", "Coming up") : T("सकियो", "Ended"); };
  const hrs = (v) => (Math.round(v * 10) / 10).toString();
  /* the day as a strip from midnight to midnight, with the notice's window marked on it and a line at the present time.
     Built from spans only, so the hero can carry it inside its link. The strip shows the window, never a feeder's own hours. */
  P.day = (n, now, mini) => { const s = Date.parse(n.start), e = Date.parse(n.end), ds = np(s), sm = ds.getUTCHours() * 60 + ds.getUTCMinutes(), em = Math.min(1440, sm + (e - s) / 60000), dn = np(now), nm = dn.getUTCHours() * 60 + dn.getUTCMinutes(), pc = (m) => (m / 14.4).toFixed(2), same = dayNo(now) === dayNo(s);
    const span = T(`${P.clock(s)} बजेदेखि ${P.clock(e)} बजेसम्म`, `${P.clock(s)} to ${P.clock(e)}`), len = T(`${N(hrs((e - s) / 3600000))} घण्टा`, `${hrs((e - s) / 3600000)} hours`);
    const tk = [[0, "moon", T("राति १२", "12 AM"), ""], [25, "", T("बिहान ६", "6 AM"), " q"], [50, "sun", T("दिउँसो १२", "12 PM"), ""], [75, "", T("साँझ ६", "6 PM"), " q"], [100, "moon", T("राति १२", "12 AM"), ""]];
    return `<span class="pwday${mini ? " mini" : ""}" role="img" aria-label="${E(T(`दिनको समय रेखा: ${span}, ${len}`, `The day as a line: ${span}, ${len}`))}">
      <span class="pwdl"><b style="left:clamp(${G.lang === "ne" ? 6.6 : 5}em,${pc((sm + em) / 2)}%,calc(100% - ${G.lang === "ne" ? 6.6 : 5}em))">${E(T(`${P.clock(s)} देखि ${P.clock(e)} सम्म`, span))}</b></span>
      <span class="pwdt"><i style="left:0;width:25%"></i><i style="left:75%;width:25%"></i><u style="left:${pc(sm)}%;width:${pc(em - sm)}%">${P.bolt(mini ? 13 : 16)}<small>${E(len)}</small></u>${same ? `<b class="pwnow" style="left:${pc(nm)}%"></b>` : ""}</span>
      ${mini ? "" : `<span class="pwdx">${tk.map(([x, ic, l, c]) => `<span class="t${x}${c}" style="left:${x}%">${ic ? P.icon(ic, 14) : ""}${l}</span>`).join("")}</span>
      <span class="pwdk"><span><i class="k"></i>${T("बिजुली काटिन सक्ने अवधि", "When power may be cut")}</span>${same ? `<span><i class="n"></i>${T("अहिले", "Now")}</span>` : ""}</span>`}</span>`; };
  G.power = P;

  const out = document.getElementById("pwout"); if (!out || document.body.dataset.page !== "power") return;
  const V = G.viz, open = { c: "", f: "", d: null }, shut = new Set(), sel = {};
  const calm = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  let D = null, q = "", failed = false, last = "";
  const norm = (s) => String(s).toLowerCase().replace(/[‌‍]/g, "").replace(/\s+/g, " ").trim();
  const hit = (x) => !q || norm(x.ne).includes(q) || norm(x.en).includes(q);
  const place = (x) => `<li${q && hit(x) ? ' class="hit"' : ""}>${G.lang === "ne" ? E(x.ne) : `${E(x.en)} <i lang="ne">${E(x.ne)}</i>`}</li>`;
  const more = () => `<li class="more">${T("आसपासका क्षेत्रहरु", "and surrounding areas")}</li>`;
  const count = (k) => `<span class="pwcn"><b>${N(k)}</b>${T("ठाउँ", k === 1 ? "place" : "places")}</span>`;
  /* the first three names and how many more, so a closed card still says what is inside it */
  const peek = (pl) => { const r = pl.length - 3; return `<span class="pwpv">${pl.slice(0, 3).map((x) => E(T(x.ne, x.en))).join(", ")}${r > 0 ? `, <b>${T(`र अरू ${N(r)}`, `and ${r} more`)}</b>` : ""}</span>`; };
  const isOpen = (grp, key) => (q ? !shut.has(key) : open[grp] === key);
  /* one card of places. Its head is a button: a tap opens the places and a second tap closes them, one open card to a
     list. A search opens every card that has a match and shows the matches only. o: id, node, lead, title, sub, pl */
  function card(grp, key, o) { const on = isOpen(grp, key), bid = "pwb-" + key.replace(":", "-");
    return `<li class="pwc${on ? " open" : ""}"${o.id ? ` id="${o.id}"` : ""}>${o.node || ""}<h4><button type="button" class="pwcb" data-g="${grp}" data-k="${key}" aria-expanded="${on}" aria-controls="${bid}">${o.lead || ""}<span class="pwct">${o.title}<small>${o.sub}</small></span>${count(o.pl.length)}<span class="pwchev" aria-hidden="true">${P.icon("chev", 20)}</span>${q ? "" : peek(o.pl)}</button></h4>
      <div class="pwcbody" id="${bid}"${on ? "" : " hidden"}><p class="pwbt">${o.lead || ""}<b>${o.title}</b></p><ul class="pwpl">${o.pl.map(place).join("")}${more()}</ul></div></li>`; }
  /* the groups of feeders Gati holds for a substation the notice names */
  const groupsOf = (n, x) => n.groups.map((g, gi) => ({ g, gi })).filter((y) => y.g.substation.en.toLowerCase().startsWith(x.en.toLowerCase()));
  /* part 1: feeder by feeder, read from the notice itself, drawn as a line diagram: the substation, its feeders, their places */
  function feeders(n) {
    let shown = 0, k = 0;
    const html = n.groups.map((g, gi) => {
      const rs = g.rows.map((r, ri) => {
        const fhit = r.feeders.some(hit), pl = r.places.filter((x) => fhit || hit(x)); k++; if (!pl.length) return "";
        shown += pl.length;
        return card("f", `${E(n.id)}:f${gi}-${ri}`, { id: `pwf-${E(n.id)}-${gi}-${ri}`, node: `<span class="pwtn" aria-hidden="true">${P.bolt(16)}</span>`,
          title: r.feeders.map((f, fi) => `<span>${E(T(f.ne, f.en))}${G.lang === "ne" ? "" : ` <i lang="ne">${E(f.ne)}</i>`}${fi < r.feeders.length - 1 ? "," : ""}</span>`).join(" "),
          sub: `${T(r.feeders.length > 1 ? "फिडरहरू" : "फिडर", r.feeders.length > 1 ? "Feeders" : "Feeder")} ${N(k)}`, pl });
      }).join("");
      return rs ? `<div class="pwtree" id="pwt-${E(n.id)}-${gi}"><div class="pwtsub"><span class="pwti" aria-hidden="true">${P.icon("tower", 26)}</span><div><b>${E(T(g.substation.ne, g.substation.en))}</b><small>${T("वितरण केन्द्र", "Distribution centres")}: ${E(T(g.centres.ne, g.centres.en))}</small></div></div><ol class="pwtfd">${rs}</ol></div>` : "";
    }).join("");
    return { html, shown };
  }
  /* part 2: every distribution centre, as news reports carry the Authority's statement */
  function centres(n) {
    let shown = 0; const st = n.statement; if (!st) return { html: "", shown };
    const html = st.centres.map((c, i) => {
      const chit = hit(c.centre), pl = c.places.filter((x) => chit || hit(x)); if (!pl.length) return "";
      shown += pl.length;
      return card("c", `${E(n.id)}:c${i}`, { lead: `<b class="pwno">${N(i + 1)}</b>`, title: E(T(c.centre.ne, c.centre.en)), sub: `${P.icon("pin", 14)}${E(T(c.district.ne, c.district.en))}`, pl });
    }).join("");
    return { html: html ? `<ol class="pwcards${q ? " q" : ""}">${html}</ol>` : "", shown };
  }
  const parthead = (ic, h, sub, trust) => `<div class="pwph"><span class="pwhi s" aria-hidden="true">${P.icon(ic, 20)}</span><div><h3>${h}</h3><p>${sub}</p></div><span class="pwtr">${G.trustChip(trust)}</span></div>`;
  const tap = () => `<p class="pwtap">${T("कुनै कार्डमा थिच्दा त्यसका सबै ठाउँ खुल्छन्।", "Tap a card to open all its places.")}</p>`;
  function list(n) {
    const a = feeders(n), b = centres(n), st = n.statement, nf = P.feeders(n).length, np1 = n.groups.reduce((x, g) => x + g.rows.reduce((y, r) => y + r.places.length, 0), 0), nc = st ? st.centres.length : 0, np2 = st ? st.centres.reduce((x, c) => x + c.places.length, 0) : 0;
    const none = q && !a.shown && !b.shown;
    const srcs = st ? st.sources.map((s) => `<a href="${E(s.url)}" target="_blank" rel="noopener">${E(s.name)}</a>`).join(", ") : "";
    return `${q ? `<p class="pwcount${none ? " none" : ""}" role="status">${none ? T("यो नाम दुवै सूचीमा भेटिएन। यसको अर्थ हजुरको ठाउँमा बिजुली जाँदैन भन्ने होइन: हरेक सूचीको अन्त्यमा \"आसपासका क्षेत्रहरु\" पनि भनिएको छ।", "That name is in neither list. That does not mean your area is unaffected: every list also ends with \"and surrounding areas\".") : T(`मिल्ने ${N(a.shown + b.shown)} ठाउँ देखाइएको`, `${a.shown + b.shown} matching place${a.shown + b.shown === 1 ? "" : "s"} shown`)}</p>` : ""}
      ${st && (!q || b.shown) ? `<section class="pwpart">${parthead("hub", T("वितरण केन्द्रअनुसार सबै ठाउँ", "All places, by distribution centre"), T(`${N(nc)} वितरण केन्द्र · ${N(np2)} ठाउँ`, `${nc} distribution centres · ${np2} places`), st.trust)}
        <p class="meta pwfrom">${T("स्रोत", "Source")}: ${srcs} · ${G.npt(st.checked)}</p>${q ? "" : tap()}${b.html}<p class="pwhow">${P.icon("info", 18)}<span>${E(T(st.more.ne, st.more.en))}</span></p></section>` : ""}
      ${!q || a.shown ? `<section class="pwpart">${parthead("tower", T(`फिडरअनुसार: सूचनाको पृष्ठ ${N(n.pages_shown)}`, `By feeder: page ${n.pages_shown} of the notice`), T(`${N(nf)} फिडर · ${N(np1)} ठाउँ`, `${nf} feeders · ${np1} places`), n.trust)}
        <p class="meta pwfrom">${n.complete ? "" : T(`गतिसँग सूचनाको पृष्ठ ${N(n.pages_shown)} मात्र छ; अरू पृष्ठका फिडर यहाँ छैनन्।`, `Gati holds page ${n.pages_shown} of the notice only; feeders on its other pages are not here.`)} ${T("यो रेखाचित्र हो, नक्सा होइन।", "This is a line diagram, not a map.")}</p>${q ? "" : tap()}${a.html}</section>` : ""}`;
  }
  /* the substations the notice names, as a row of pylons; the ones whose feeders Gati holds are filled in. A tap on one
     says under the row what Gati holds for it, counted from the notice's own rows, and nothing the notice does not say */
  function subs(n) { const s = sel[n.id], src = `<a href="${E(n.url)}" target="_blank" rel="noopener">${E(T(n.agency.ne, n.agency.en))}</a>`;
    let panel = "";
    if (s != null && n.substations_named[s]) { const x = n.substations_named[s], gs = groupsOf(n, x);
      if (gs.length) { const g = gs[0].g, nf = gs.reduce((a, y) => a + y.g.rows.reduce((b, r) => b + r.feeders.length, 0), 0), np0 = gs.reduce((a, y) => a + y.g.rows.reduce((b, r) => b + r.places.length, 0), 0);
        panel = `<div class="pwsd"><span class="pwti" aria-hidden="true">${P.icon("tower", 24)}</span><div><b>${E(T(g.substation.ne, g.substation.en))}</b><p>${T(`${N(nf)} फिडर · ${N(np0)} ठाउँ · सूचनाको पृष्ठ ${N(n.pages_shown)} बाट`, `${nf} feeders · ${np0} places · from page ${n.pages_shown} of the notice`)}</p></div><a class="pwgo" href="#pwt-${E(n.id)}-${gs[0].gi}">${T("फिडर हेर्नुहोस्", "See its feeders")}${P.icon("down", 18)}</a></div>`; }
      else panel = `<div class="pwsd none"><span class="pwti" aria-hidden="true">${P.icon("tower", 24)}</span><div><b>${E(T(x.ne + " सबस्टेशन", x.en + " substation"))}</b><p>${n.complete ? T("सूचनामा यस सबस्टेशनका फिडर दिइएको छैन।", "The notice gives no feeders for this substation.") : T(`गतिसँग सूचनाको पृष्ठ ${N(n.pages_shown)} मात्र छ, र त्यसमा यस सबस्टेशनका फिडर छैनन्।`, `Gati holds page ${n.pages_shown} of the notice only, and this substation's feeders are not on it.`)}${n.statement ? " " + T("ठाउँहरू तल वितरण केन्द्रअनुसारको सूचीमा छन्।", "The places are in the list by distribution centre below.") : ""} ${T("पूरा सूचना प्राधिकरणको साइटमा:", "The full notice is on the Authority's site:")} ${src}</p></div></div>`; }
    return `<p>${T(`सूचनामा नाम आएका ${N(n.substations_named.length)} सबस्टेशन। विवरण हेर्न थिच्नुहोस्।`, `The ${n.substations_named.length} substations the notice names. Tap one for details.`)}</p><ul>${n.substations_named.map((x, i) => { const on = groupsOf(n, x).length > 0;
      return `<li><button type="button" class="pwsb${on ? " on" : ""}" data-s="${i}" aria-pressed="${s === i}">${P.icon("tower", 22)}<b>${E(T(x.ne, x.en))}</b>${on ? `<small>${T("फिडर तल छन्", "feeders below")}</small>` : ""}</button></li>`; }).join("")}</ul>${panel}`; }
  function notice(n, now) {
    const st = P.state(n, now), s = Date.parse(n.start), e = Date.parse(n.end), frac = Math.max(0, Math.min(1, n.max_hours_per_feeder / ((e - s) / 3600000)));
    const src = `<a href="${E(n.url)}" target="_blank" rel="noopener">${E(T(n.agency.ne, n.agency.en))}</a>`, win = T(`${P.clock(s)} बजेदेखि ${P.clock(e)} बजेसम्म`, `${P.clock(s)} to ${P.clock(e)}`);
    const each = T(`अधिकतम ${N(n.max_hours_per_feeder)} घण्टा, आवश्यकता अनुसार आलोपालो`, `at most ${n.max_hours_per_feeder} hours, in rotation as needed`);
    return `<article class="pwn ${st}" id="${E(n.id)}">
      ${V ? `<div class="pviz pwans">${V.answer({ tone: st === "done" ? "calm" : "warn", word: P.word(n, now), say: E(P.status(n, now)), sub: E(`${P.date(s)} · ${win} · ${T("प्रत्येक फिडर", "each feeder")} ${each}`), source: E(T(n.agency.ne, n.agency.en)), url: n.url, time: E(P.date(Date.parse(n.published + "T12:00:00" + G.tzIso), true)) })}</div>` : `<p class="pwst ${st}"><i></i>${E(P.status(n, now))}</p>`}
      <section class="card pwcard">
        <header class="pwhd">${P.art()}<div><h2>${E(T(n.headline.ne, n.headline.en))}</h2><p>${E(T(n.agency.ne, n.agency.en))} · ${E(T(n.region.ne, n.region.en))}</p></div><span class="pwchip ${st}"><i></i>${P.word(n, now)}</span></header>
        <p class="pwsrc"><span class="pwtr">${G.trustChip(n.trust)}</span> <span class="meta">${T("स्रोत", "Source")}: ${src} · ${E(P.date(Date.parse(n.published + "T12:00:00" + G.tzIso), true))}</span></p>
        ${P.day(n, now)}
        <div class="pwfacts"><div><span class="pwfi" aria-hidden="true">${P.icon("cal", 22)}</span><p><small>${T("मिति", "Date")}</small><b>${E(P.date(s))}</b></p></div>
          <div><span class="pwfi" aria-hidden="true">${P.icon("clock", 22)}</span><p><small>${T("समय", "Time")}</small><b>${E(win)}</b></p></div>
          <div><span class="pwfi ring" aria-hidden="true"><svg viewBox="0 0 44 44" width="44" height="44"><circle cx="22" cy="22" r="18"/><circle class="v" cx="22" cy="22" r="18" stroke-dasharray="${(frac * 113.1).toFixed(1)} 113.1" transform="rotate(-90 22 22)"/></svg><b>${N(n.max_hours_per_feeder)}</b></span><p><small>${T("प्रत्येक फिडर", "Each feeder")}</small><b>${each}</b></p></div></div>
        <p class="pwhow">${P.icon("info", 18)}<span>${T("सूचनाले समयको अवधि मात्र दिएको छ। कुन फिडर कति बजे काटिन्छ भनेर सूचनामा लेखिएको छैन, त्यसैले गतिले कुनै ठाउँमा अहिले बिजुली छ वा छैन भन्दैन।", "The notice gives the time window only. It does not say at what time each feeder is cut, so Gati does not say whether a given place has power right now.")}</span></p>
      </section>
      <section class="card pwcard">
        <header class="pwhd"><span class="pwhi" aria-hidden="true">${P.icon("home", 24)}</span><div><h2>${T("कहाँ कहाँ बिजुली जान सक्छ", "Where power may go off")}</h2><p>${T("आफ्नो ठाउँ खोज्नुहोस्, वा तलका सूची हेर्नुहोस्।", "Search for your place, or read the lists below.")}</p></div></header>
        <div class="pwsubs" id="pws-${E(n.id)}">${subs(n)}</div>
        <label class="pwfind"><span>${T("आफ्नो ठाउँ, फिडर वा वितरण केन्द्र खोज्नुहोस्", "Find your place, feeder or distribution centre")}</span><span class="pwfbox">${P.icon("find", 20)}<input id="pwq-${E(n.id)}" data-n="${E(n.id)}" type="search" autocomplete="off" value="${E(q)}" placeholder="${T("जस्तै: नैकाप", "e.g. Naikap")}"></span></label>
        <div class="pwlist" id="pwl-${E(n.id)}" data-n="${E(n.id)}">${list(n)}</div>
      </section>
      <section class="card pwcard pwfull">
        <header class="pwhd"><span class="pwhi" aria-hidden="true">${P.icon("doc", 24)}</span><div><h2>${T("सूचनाको पूरा पाठ", "Full text of the notice")}</h2><p>${E(T(n.agency.ne, n.agency.en))}${n.image ? ` · ${T(`पृष्ठ ${N(n.image.page)}`, `page ${n.image.page}`)}` : ""}</p></div></header>
        <div class="pwdoc">${n.image ? `<figure><a class="pwimg" href="${R}${E(n.image.src)}" target="_blank" rel="noopener"><img loading="lazy" src="${R}${E(n.image.src)}" width="${n.image.w}" height="${n.image.h}" alt="${E(T(`नेपाल विद्युत प्राधिकरणको सूचना, पृष्ठ ${N(n.image.page)}`, `Nepal Electricity Authority notice, page ${n.image.page}`))}"></a><figcaption class="meta">${T(`मूल सूचना, पृष्ठ ${N(n.image.page)}। ठूलो हेर्न थिच्नुहोस्।`, `The original notice, page ${n.image.page}. Tap to see it larger.`)}${n.complete ? "" : " " + T("बाँकी पृष्ठ प्राधिकरणको साइटमा छन्:", "The remaining pages are on the Authority's site:") + " " + src}</figcaption></figure>` : ""}
          <div class="pwtxt"><p class="pwoff">${E(T(n.agency.ne, n.agency.en))}<br>${E(T(n.office.ne, n.office.en))}</p><p class="pwttl">${E(T(n.title.ne, n.title.en))}</p>
            <p lang="ne">${E(n.body.ne)}</p>${G.lang === "ne" ? "" : `<p class="pwtrn"><b>In English:</b> ${E(n.body.en)}</p>`}</div></div>
      </section>
    </article>`;
  }
  /* ---- a notice over several days: one card a day, and inside it a row for each line of the notice's table ---- */
  const span = (a, b) => T(`${P.clock(a)} देखि ${P.clock(b)} सम्म`, `${P.clock(a)} to ${P.clock(b)}`);
  const nd = (v) => String(v).replace(/\d/g, (c) => "०१२३४५६७८९"[c]);
  const dkey = (s, d) => `${s.id}:d${d.date}`;
  const rhit = (r) => !q || [r.substation, r.feeders].concat(r.where).filter(Boolean).some(hit);
  const tense = (w, now) => (now < w[0] ? "soon" : now < w[1] ? "on" : "done");
  function drow(d, r, now) { const w = P.rowWin(d, r), st = tense(w, now);
    return `<li class="pwrow ${st}"><p class="pwrt">${P.icon("clock", 18)}<b>${E(span(w[0], w[1]))}</b><span>${T(`${N(hrs(r.hours))} घण्टा`, `${hrs(r.hours)} hour${r.hours === 1 ? "" : "s"}`)}</span>${st === "on" ? `<em>${T("अहिले लागू", "In force now")}</em>` : ""}</p>
      <p class="pwrf">${P.icon("tower", 18)}<span>${r.substation ? E(T(r.substation.ne, r.substation.en)) + " · " : ""}${E(T(r.feeders.ne, r.feeders.en))}</span></p>
      ${r.where.map((x) => `<p class="pwrw${q && hit(x) ? " hit" : ""}">${G.lang === "ne" ? E(x.ne) : `${E(x.en)}<i lang="ne">${E(x.ne)}</i>`}</p>`).join("")}</li>`; }
  function dcard(s, d, now) { const rows = d.rows.filter(rhit); if (!rows.length) return "";
    const key = dkey(s, d), w = P.dayWin(d), st = tense(w, now), today = dayNo(now) === dayNo(w[0]), on = isOpen("d", key), bid = "pwb-" + key.replace(/:/g, "-"), dd = np(iso(d.date, "12:00")), B = window.BS;
    const main = G.lang === "ne" ? `${B ? B.MN[d.bs.m - 1] + " " : ""}${N(d.bs.d)}, ${WN[dd.getUTCDay()]}` : `${WE[dd.getUTCDay()]}, ${dd.getUTCDate()} ${MO[dd.getUTCMonth()]}`;
    const alt = G.lang === "ne" ? `${N(dd.getUTCDate())} ${MON[dd.getUTCMonth()]}` : `${B ? B.ME[d.bs.m - 1] + " " : ""}${d.bs.d}`;
    const tag = today ? `<em class="pwtd ${st}">${st === "on" ? T("आज · अहिले लागू", "Today · in force now") : st === "soon" ? T("आज", "Today") : T("आज · सकियो", "Today · ended")}</em>` : "";
    return `<li class="pwc pwdc ${st}${on ? " open" : ""}${today ? " today" : ""}" id="pwd-${E(s.id)}-${d.date}"><h4><button type="button" class="pwcb" data-g="d" data-k="${E(key)}" aria-expanded="${on}" aria-controls="${bid}"><b class="pwno">${N(d.bs.d)}</b><span class="pwct">${E(main)} <i>${E(alt)}</i>${tag}<small>${P.icon("clock", 14)}${E(span(w[0], w[1]))}</small></span><span class="pwchev" aria-hidden="true">${P.icon("chev", 20)}</span>${q ? "" : `<span class="pwpv">${rows.map((r) => E(T(r.feeders.ne, r.feeders.en))).join(" · ")}</span>`}</button></h4>
      <div class="pwcbody" id="${bid}"${on ? "" : " hidden"}><ul class="pwrows">${rows.map((r) => drow(d, r, now)).join("")}</ul></div></li>`; }
  function slist(s, now) { const cards = s.days.map((d) => dcard(s, d, now)).join(""), k = q ? s.days.reduce((a, d) => a + d.rows.filter(rhit).length, 0) : 0;
    return `${q ? `<p class="pwcount${k ? "" : " none"}" role="status">${k ? T(`मिल्ने ${N(k)} वटा पङ्क्ति देखाइएको`, `${k} matching row${k === 1 ? "" : "s"} shown`) : T("यो नाम सूचनामा भेटिएन। यसको अर्थ हजुरको ठाउँमा बिजुली जाँदैन भन्ने होइन: हरेक पङ्क्तिको अन्त्यमा \"आसपासका क्षेत्रहरू\" पनि भनिएको छ।", "That name is not in the notice. That does not mean your area is unaffected: every row also ends with \"and surrounding areas\".")}</p>` : `<p class="pwtap">${T("कुनै दिनमा थिच्दा त्यस दिनका फिडर, समय र ठाउँ खुल्छन्।", "Tap a day to open its feeders, hours and places.")}</p>`}${cards ? `<ol class="pwdays">${cards}</ol>` : ""}`; }
  /* the notice's own table, as printed: always in Nepali, whatever the page's language */
  const table = (s) => { const sub = s.days.some((d) => d.rows.some((r) => r.substation)), dt = s.days.some((d) => d.date_printed); return `<div class="pwtw" tabindex="0"><table class="pwtb" lang="ne"><thead><tr><th>क्र.सं.</th>${dt ? "<th>मिति</th>" : ""}${sub ? "<th>सबस्टेसन</th>" : ""}<th>अवरुद्ध हुने फिडर</th><th>विद्युत आपूर्ति अवरुद्ध हुने स्थानहरू</th><th>समय</th></tr></thead><tbody>${s.days.map((d) => d.rows.map((r, i) => `<tr><td>${nd(r.no)}.</td>${i || !dt ? "" : `<td class="d" rowspan="${d.rows.length}">${E(d.date_printed)}</td>`}${sub ? `<td>${E(r.substation ? r.substation.ne : "")}</td>` : ""}<td>${E(r.feeders.ne)}</td><td>${r.where.map((x) => E(x.ne)).join("<br>")}</td><td>${E(r.time_printed)}</td></tr>`).join("")).join("")}</tbody></table></div>`; };
  function serie(s, v, now) {
    const st = P.state(v, now), d = v.day, w = P.dayWin(d), k = dayNo(w[0]) - dayNo(now), src = `<a href="${E(s.url)}" target="_blank" rel="noopener">${E(T(s.agency.ne, s.agency.en))}</a>`, pub = E(P.date(Date.parse(s.published + "T12:00:00" + G.tzIso), true));
    const when = k === 0 ? T("आजको समय", "Today's hours") : k === 1 ? T("भोलिको समय", "Tomorrow's hours") : T(`${P.date(w[0], true)} को समय`, `Hours on ${P.date(w[0], true)}`);
    if (open.d == null) open.d = st === "done" ? "" : dkey(s, d);
    return `<article class="pwn ${st}" id="${E(s.id)}">
      ${V ? `<div class="pviz pwans">${V.answer({ tone: st === "done" ? "calm" : "warn", word: P.word(v, now), say: E(P.status(v, now)), sub: E(`${P.range(s)} · ${s.days.length > 1 ? T("दिनअनुसार फरक ठाउँ र समय", "different places and hours each day") : T("फिडरअनुसार फरक समय", "different hours for each feeder")}`), source: E(T(s.agency.ne, s.agency.en)), url: s.url, time: pub })}</div>` : `<p class="pwst ${st}"><i></i>${E(P.status(v, now))}</p>`}
      <section class="card pwcard">
        <header class="pwhd">${P.art()}<div><h2>${E(T(s.headline.ne, s.headline.en))}</h2><p>${E(T(s.agency.ne, s.agency.en))} · ${E(T(s.region.ne, s.region.en))}</p></div><span class="pwchip ${st}"><i></i>${P.word(v, now)}</span></header>
        <p class="pwsrc"><span class="pwtr">${G.trustChip(s.trust)}</span> <span class="meta">${T("स्रोत", "Source")}: ${src} · ${pub}</span></p>
        ${st === "done" ? "" : P.day(v, now)}
        <div class="pwfacts"><div><span class="pwfi" aria-hidden="true">${P.icon("cal", 22)}</span><p><small>${s.days.length > 1 ? T("मिति", "Dates") : T("मिति", "Date")}</small><b>${E(P.range(s))}</b></p></div>
          ${st === "done" ? "" : `<div><span class="pwfi" aria-hidden="true">${P.icon("clock", 22)}</span><p><small>${when}</small><b>${E(span(w[0], w[1]))}</b></p></div>`}
          <div><span class="pwfi" aria-hidden="true">${P.icon("info", 22)}</span><p><small>${T("थप जानकारी", "More information")}</small><b>${E(T(s.help.ne, s.help.en))}</b></p></div></div>
        <p class="pwhow">${P.icon("info", 18)}<span>${E(T(`यो कटौती ${s.work.ne}का लागि हो। ${s.early.ne}`, `These cuts are for ${s.work.en}. ${s.early.en}`))}</span></p>
      </section>
      <section class="card pwcard">
        <header class="pwhd"><span class="pwhi" aria-hidden="true">${P.icon("home", 24)}</span><div><h2>${s.days.length > 1 ? T("कुन दिन कहाँ बिजुली जान्छ", "Which day, and where") : T("कहाँ, कति बजे", "Where, and at what time")}</h2><p>${s.days.length > 1 ? T("आफ्नो ठाउँ खोज्नुहोस्, वा दिन छान्नुहोस्।", "Search for your place, or pick a day.") : T("आफ्नो ठाउँ खोज्नुहोस्, वा दिनको कार्ड खोल्नुहोस्।", "Search for your place, or open the day's card.")}</p></div></header>
        <label class="pwfind"><span>${T("आफ्नो ठाउँ, फिडर वा सबस्टेसन खोज्नुहोस्", "Find your place, feeder or substation")}</span><span class="pwfbox">${P.icon("find", 20)}<input id="pwq-${E(s.id)}" data-n="${E(s.id)}" type="search" autocomplete="off" value="${E(q)}" placeholder="${T("जस्तै: ठमेल", "e.g. Thamel")}"></span></label>
        <div class="pwlist" id="pwl-${E(s.id)}" data-n="${E(s.id)}">${slist(s, now)}</div>
      </section>
      <section class="card pwcard pwfull">
        <header class="pwhd"><span class="pwhi" aria-hidden="true">${P.icon("doc", 24)}</span><div><h2>${T("सूचनाको पूरा पाठ", "Full text of the notice")}</h2><p>${E(T(s.agency.ne, s.agency.en))}</p></div></header>
        <div class="pwdoc one"><div class="pwtxt"><p class="pwoff">${E(T(s.letterhead.ne, s.letterhead.en))}</p><p class="pwttl">${E(T(s.title.ne, s.title.en))}</p>
          <p lang="ne">${E(s.body.ne)}</p>${G.lang === "ne" ? "" : `<p class="pwtrn"><b>In English:</b> ${E(s.body.en)}</p>`}
          <p class="pwttl">${E(T(s.table_title.ne, s.table_title.en))}</p>${table(s)}
          <p lang="ne">${E(s.foot.ne)}</p>${G.lang === "ne" ? "" : `<p class="pwtrn"><b>In English:</b> ${E(s.foot.en)}</p>`}</div></div>
          ${s.images && s.images.length ? `<figure class="pwpages"><div>${s.images.map((im) => `<a class="pwimg" href="${R}${E(im.src)}" target="_blank" rel="noopener"><img loading="lazy" src="${R}${E(im.src)}" width="${im.w}" height="${im.h}" alt="${E(T(`नेपाल विद्युत प्राधिकरणको सूचना, पृष्ठ ${N(im.page)}`, `Nepal Electricity Authority notice, page ${im.page}`))}"></a>`).join("")}</div><figcaption class="meta">${s.images.length > 1 ? T(`मूल सूचना, पृष्ठ ${N(1)} देखि ${N(s.images.length)}। ठूलो हेर्न थिच्नुहोस्।`, `The original notice, pages 1 to ${s.images.length}. Tap a page to see it larger.`) : T("मूल सूचना। ठूलो हेर्न थिच्नुहोस्।", "The original notice. Tap to see it larger.")}</figcaption></figure>` : ""}</div>
      </section>
    </article>`;
  }
  const states = (now) => dayNo(now) + ":" + P.all(D, now).map((n) => P.state(n, now) + (n.day ? n.day.date + n.day.rows.map((r) => tense(P.rowWin(n.day, r), now)[0]).join("") : "")).join();
  function draw() {
    if (failed) { out.innerHTML = `<p class="hmnone">${T("बिजुली कटौतीको सूचना लोड भएन।", "Power cut notices could not load.")}</p>`; return; }
    if (!D) return;
    const now = Date.now(), l = (D.notices || []).map((n) => ({ n, v: n })).concat((D.series || []).map((n) => ({ n, v: P.view(n, now), days: true })));
    l.sort((a, b) => (P.state(a.v, now) === "done") - (P.state(b.v, now) === "done") || Date.parse(b.v.start) - Date.parse(a.v.start));
    last = states(now);
    /* when Gati last looked at the Authority's notice list, and what it found: said above the notices, so that a page
       of ended notices is not read as a page nobody has looked at */
    const seen = D.checked && D.checked_note ? `<p class="meta pwseen">${P.icon("clock", 16)}<span>${E(T(D.checked_note.ne, D.checked_note.en))} <a href="${E(D.checked_url || D.source_url)}" target="_blank" rel="noopener">${T("स्रोत", "Source")}</a> · ${T("जाँचेको", "checked")} ${G.npt(D.checked)}</span></p>` : "";
    out.innerHTML = seen + (l.length ? l.map((x) => (x.days ? serie(x.n, x.v, now) : notice(x.n, now))).join("") : `<p class="hmnone">${T("अहिले कुनै बिजुली कटौतीको सूचना छैन।", "There is no power cut notice right now.")}</p>`);
  }
  const find = (id) => D && ((D.notices || []).find((x) => x.id === id) || (D.series || []).find((x) => x.id === id));
  const relist = (id) => { const n = find(id), box = n && document.getElementById("pwl-" + n.id); if (box) box.innerHTML = n.days ? slist(n, Date.now()) : list(n); return box; };
  out.addEventListener("input", (e) => { const el = e.target; if (!el.matches || !el.matches(".pwfind input")) return; q = norm(el.value); shut.clear(); relist(el.dataset.n); });
  out.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest(".pwcb,.pwsb"); if (!b) return;
    if (b.classList.contains("pwsb")) { const art = b.closest(".pwn"), n = art && find(art.id), box = n && document.getElementById("pws-" + n.id), i = +b.dataset.s; if (!box) return;
      sel[n.id] = sel[n.id] === i ? null : i; box.innerHTML = subs(n); const again = box.querySelector(`.pwsb[data-s="${i}"]`); if (again) again.focus(); return; }
    const g = b.dataset.g, k = b.dataset.k, box = b.closest(".pwlist");
    if (q) { if (shut.has(k)) shut.delete(k); else shut.add(k); } else open[g] = open[g] === k ? "" : k;
    const nb = box && relist(box.dataset.n), again = nb && [...nb.querySelectorAll(".pwcb")].find((x) => x.dataset.k === k); if (!again) return;
    again.focus(); const body = document.getElementById(again.getAttribute("aria-controls"));
    if (body && !body.hidden && body.scrollIntoView) body.scrollIntoView({ block: "nearest", behavior: calm ? "auto" : "smooth" }); });
  G.rawJson("data/power.json").then((d) => { D = d; draw(); }, () => { failed = true; draw(); });
  G.onLang(draw);
  /* every minute: the line at the present time moves along the day strip; the whole page is drawn again only when a
     notice starts or ends, so a reader in the middle of a list is left alone */
  setInterval(() => { if (!D) return; const now = Date.now();
    if (states(now) !== last) { if (!document.activeElement || !document.activeElement.matches || !document.activeElement.matches(".pwfind input")) draw(); return; }
    const dn = np(now), x = ((dn.getUTCHours() * 60 + dn.getUTCMinutes()) / 14.4).toFixed(2) + "%"; out.querySelectorAll(".pwnow").forEach((el) => { el.style.left = x; }); }, 60000);
})();
