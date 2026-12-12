/* Power cuts page: planned power interruption notices from Nepal Electricity Authority (NEA), relayed as published
   (data/power.json). Nepali text and place names are shown exactly as printed in the notice; the English place names
   are Gati's transliteration. A notice gives a time window and says each feeder is cut in rotation, so the page never
   says a given place is without power at a given minute.
   G.power (window state, day label, clock) is shared with the hero (hero.js), which loads this file's data too. */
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
  P.current = (doc, now) => { const l = ((doc && doc.notices) || []).filter((n) => Date.parse(n.end) > now && Date.parse(n.published + "T00:00:00" + G.tzIso) <= now); l.sort((a, b) => Date.parse(a.end) - Date.parse(b.end)); return l[0] || null; };
  P.status = (n, now) => { const st = P.state(n, now), s = Date.parse(n.start), e = Date.parse(n.end);
    return st === "on" ? T(`अहिले लागू · ${P.dayWord(e, now)} ${P.clock(e)} बजेसम्म`, `In force now · until ${P.clock(e)} ${P.dayWord(e, now)}`)
      : st === "soon" ? T(`${P.dayWord(s, now)} ${P.clock(s)} बजे सुरु हुन्छ`, `Starts ${P.dayWord(s, now)} at ${P.clock(s)}`)
      : T("यो सूचनाको समय सकिएको छ", "This notice's time window has ended"); };
  P.window = (n, now) => { const s = Date.parse(n.start), e = Date.parse(n.end); return T(`${P.dayWord(s, now)} ${P.clock(s)} बजेदेखि ${P.clock(e)} बजेसम्म`, `${P.dayWord(s, now)}, ${P.clock(s)} to ${P.clock(e)}`); };
  P.feeders = (n) => n.groups.flatMap((g) => g.rows.flatMap((r) => r.feeders));
  P.bolt = (w) => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="currentColor" aria-hidden="true" focusable="false"><path d="M13.6 2 5 13.4h5.4L9.2 22 18.6 9.9h-5.7z"/></svg>`;
  G.power = P;

  const out = document.getElementById("pwout"); if (!out || document.body.dataset.page !== "power") return;
  let D = null, q = "", failed = false;
  const norm = (s) => String(s).toLowerCase().replace(/[‌‍]/g, "").replace(/\s+/g, " ").trim();
  const hit = (x) => !q || norm(x.ne).includes(q) || norm(x.en).includes(q);
  const place = (x) => `<li${q && hit(x) ? ' class="hit"' : ""}>${G.lang === "ne" ? E(x.ne) : `${E(x.en)} <i lang="ne">${E(x.ne)}</i>`}</li>`;
  const more = () => `<li class="more">${T("आसपासका क्षेत्रहरु", "and surrounding areas")}</li>`;
  /* part 1: feeder by feeder, read from the notice itself */
  function feeders(n) {
    let shown = 0;
    const html = n.groups.map((g) => {
      const rs = g.rows.map((r) => {
        const fhit = r.feeders.some(hit), pl = r.places.filter((x) => fhit || hit(x)); if (!pl.length) return "";
        shown += pl.length;
        return `<div class="pwrow"><div class="pwfd">${r.feeders.map((f) => `<b>${P.bolt(16)}<span>${E(T(f.ne, f.en))}</span>${G.lang === "ne" ? "" : `<i lang="ne">${E(f.ne)}</i>`}</b>`).join("")}<small>${T(r.feeders.length > 1 ? "फिडरहरू" : "फिडर", r.feeders.length > 1 ? "feeders" : "feeder")}</small></div>
          <ul class="pwpl">${pl.map(place).join("")}${more()}</ul></div>`;
      }).join("");
      return rs ? `<section class="pwgrp"><h4>${E(T(g.substation.ne, g.substation.en))}</h4><p class="meta">${T("वितरण केन्द्र", "Distribution centres")}: ${E(T(g.centres.ne, g.centres.en))}</p>${rs}</section>` : "";
    }).join("");
    return { html, shown };
  }
  /* part 2: every distribution centre, as news reports carry the Authority's statement */
  function centres(n) {
    let shown = 0; const st = n.statement; if (!st) return { html: "", shown };
    const html = st.centres.map((c) => {
      const chit = hit(c.centre), pl = c.places.filter((x) => chit || hit(x)); if (!pl.length) return "";
      shown += pl.length;
      return `<div class="pwrow"><div class="pwfd"><b><span>${E(T(c.centre.ne, c.centre.en))}</span></b><small>${E(T(c.district.ne, c.district.en))}</small></div><ul class="pwpl">${pl.map(place).join("")}${more()}</ul></div>`;
    }).join("");
    return { html, shown };
  }
  function list(n) {
    const a = feeders(n), b = centres(n), st = n.statement, nf = P.feeders(n).length, np1 = n.groups.reduce((x, g) => x + g.rows.reduce((y, r) => y + r.places.length, 0), 0), nc = st ? st.centres.length : 0, np2 = st ? st.centres.reduce((x, c) => x + c.places.length, 0) : 0;
    const none = q && !a.shown && !b.shown;
    const srcs = st ? st.sources.map((s) => `<a href="${E(s.url)}" target="_blank" rel="noopener">${E(s.name)}</a>`).join(", ") : "";
    return `${q ? `<p class="pwcount${none ? " none" : ""}" role="status">${none ? T("यो नाम दुवै सूचीमा भेटिएन। यसको अर्थ हजुरको ठाउँमा बिजुली जाँदैन भन्ने होइन: हरेक सूचीको अन्त्यमा \"आसपासका क्षेत्रहरु\" पनि भनिएको छ।", "That name is in neither list. That does not mean your area is unaffected: every list also ends with \"and surrounding areas\".") : T(`मिल्ने ${N(a.shown + b.shown)} ठाउँ देखाइएको`, `${a.shown + b.shown} matching place${a.shown + b.shown === 1 ? "" : "s"} shown`)}</p>` : ""}
      ${st && (!q || b.shown) ? `<section class="pwpart"><h3>${T("वितरण केन्द्रअनुसार सबै ठाउँ", "All places, by distribution centre")}</h3><p class="pwsrc">${G.trustChip(st.trust)} <span class="meta">${T(`प्राधिकरणको विज्ञप्तिलाई उद्धृत गर्ने समाचारबाट: ${srcs}। गतिले जाँचेको ${G.npt(st.checked)}। ${N(nc)} वितरण केन्द्र, ${N(np2)} ठाउँ।`, `From news reports that carry the Authority's statement: ${srcs}. Checked by Gati ${G.npt(st.checked)}. ${nc} distribution centres, ${np2} places.`)}</span></p>${b.html}<p class="meta">${E(T(st.more.ne, st.more.en))}</p></section>` : ""}
      ${!q || a.shown ? `<section class="pwpart"><h3>${T(`फिडरअनुसार: सूचनाको पृष्ठ ${N(n.pages_shown)}`, `By feeder: page ${n.pages_shown} of the notice`)}</h3><p class="pwsrc">${G.trustChip(n.trust)} <span class="meta">${T(`प्राधिकरणको सूचनाबाटै पढिएको। ${N(nf)} फिडर, ${N(np1)} ठाउँ।`, `Read from the Authority's notice itself. ${nf} feeders, ${np1} places.`)}${n.complete ? "" : " " + T(`गतिसँग सूचनाको पृष्ठ ${N(n.pages_shown)} मात्र छ; अरू पृष्ठका फिडर यहाँ छैनन्।`, `Gati holds page ${n.pages_shown} of the notice only; feeders on its other pages are not here.`)}</span></p>${a.html}</section>` : ""}`;
  }
  function notice(n, now) {
    const st = P.state(n, now), s = Date.parse(n.start), e = Date.parse(n.end), ds = np(s), sm = ds.getUTCHours() * 60 + ds.getUTCMinutes(), em = sm + (e - s) / 60000, dn = np(now), nm = dn.getUTCHours() * 60 + dn.getUTCMinutes();
    const src = `<a href="${E(n.url)}" target="_blank" rel="noopener">${E(T(n.agency.ne, n.agency.en))}</a>`;
    return `<article class="card pwn ${st}" id="${E(n.id)}">
      <p class="pwst ${st}"><i></i>${E(P.status(n, now))}</p>
      <h2>${E(T(n.headline.ne, n.headline.en))}</h2>
      <p class="pwsrc">${G.trustChip(n.trust)} <span class="meta">${T("स्रोत", "Source")}: ${src} · ${T("प्रकाशित", "published")} ${E(P.date(Date.parse(n.published + "T12:00:00" + G.tzIso), true))} · ${T("गतिले जाँचेको", "checked by Gati")} ${G.npt(n.checked)}</span></p>
      <div class="pwfacts"><div><small>${T("मिति", "Date")}</small><b>${E(P.date(s))}</b></div><div><small>${T("समय", "Time")}</small><b>${E(T(`${P.clock(s)} बजेदेखि ${P.clock(e)} बजेसम्म`, `${P.clock(s)} to ${P.clock(e)}`))}</b></div><div><small>${T("प्रत्येक फिडर", "Each feeder")}</small><b>${T(`अधिकतम ${N(n.max_hours_per_feeder)} घण्टा, आवश्यकता अनुसार आलोपालो`, `at most ${n.max_hours_per_feeder} hours, in rotation as needed`)}</b></div></div>
      <div class="pwbar" role="img" aria-label="${E(T(`${P.clock(s)} बजेदेखि ${P.clock(e)} बजेसम्म`, `${P.clock(s)} to ${P.clock(e)}`))}"><u style="left:${(sm / 14.4).toFixed(2)}%;width:${((em - sm) / 14.4).toFixed(2)}%"></u>${dayNo(now) === dayNo(s) ? `<b style="left:${(nm / 14.4).toFixed(2)}%"></b>` : ""}<span style="left:${(sm / 14.4).toFixed(2)}%">${E(P.clock(s))}</span><span class="r" style="left:${(em / 14.4).toFixed(2)}%">${E(P.clock(e))}</span></div>
      <p class="pwhow">${T("सूचनाले समयको अवधि मात्र दिएको छ। कुन फिडर कति बजे काटिन्छ भनेर सूचनामा लेखिएको छैन, त्यसैले गतिले कुनै ठाउँमा अहिले बिजुली छ वा छैन भन्दैन।", "The notice gives the time window only. It does not say at what time each feeder is cut, so Gati does not say whether a given place has power right now.")}</p>
      <label class="pwfind"><span>${T("आफ्नो ठाउँ, फिडर वा वितरण केन्द्र खोज्नुहोस्", "Find your place, feeder or distribution centre")}</span><input id="pwq-${E(n.id)}" data-n="${E(n.id)}" type="search" autocomplete="off" value="${E(q)}" placeholder="${T("जस्तै: नैकाप", "e.g. Naikap")}"></label>
      <div class="pwlist" id="pwl-${E(n.id)}">${list(n)}</div>
      <section class="pwpart pwfull"><h3>${T("सूचनाको पूरा पाठ", "Full text of the notice")}</h3>
        <p class="pwoff">${E(T(n.agency.ne, n.agency.en))}<br>${E(T(n.office.ne, n.office.en))}</p><p class="pwttl">${E(T(n.title.ne, n.title.en))}</p>
        <p lang="ne">${E(n.body.ne)}</p>${G.lang === "ne" ? "" : `<p><b>Gati's translation (not the Authority's wording):</b> ${E(n.body.en)}</p>`}
        ${n.image ? `<a class="pwimg" href="${R}${E(n.image.src)}" target="_blank" rel="noopener"><img loading="lazy" src="${R}${E(n.image.src)}" width="${n.image.w}" height="${n.image.h}" alt="${E(T(`नेपाल विद्युत प्राधिकरणको सूचना, पृष्ठ ${N(n.image.page)}`, `Nepal Electricity Authority notice, page ${n.image.page}`))}"></a><p class="meta">${T(`मूल सूचना, पृष्ठ ${N(n.image.page)}। ठूलो हेर्न थिच्नुहोस्।`, `The original notice, page ${n.image.page}. Tap to see it larger.`)}${n.complete ? "" : " " + T("बाँकी पृष्ठ प्राधिकरणको साइटमा छन्:", "The remaining pages are on the Authority's site:") + " " + src}</p>` : ""}</section>
      <p class="meta">${T("यो सूचना नेपाल विद्युत प्राधिकरणको हो; गतिले रिले मात्र गरेको हो। नेपाली पाठ र ठाउँका नाम स्रोतमा लेखिएअनुसार छन्।", "This notice is Nepal Electricity Authority's; Gati only relays it. The Nepali text and place names are as written in the source. English place names are Gati's transliteration and may differ from local spellings.")}</p>
    </article>`;
  }
  function draw() {
    if (failed) { out.innerHTML = `<p class="hmnone">${T("बिजुली कटौतीको सूचना लोड भएन।", "Power cut notices could not load.")}</p>`; return; }
    if (!D) return;
    const now = Date.now(), l = (D.notices || []).slice().sort((a, b) => (P.state(a, now) === "done") - (P.state(b, now) === "done") || Date.parse(b.start) - Date.parse(a.start));
    out.innerHTML = l.length ? l.map((n) => notice(n, now)).join("") : `<p class="hmnone">${T("अहिले कुनै बिजुली कटौतीको सूचना छैन।", "There is no power cut notice right now.")}</p>`;
  }
  out.addEventListener("input", (e) => { const el = e.target; if (!el.matches || !el.matches(".pwfind input")) return; q = norm(el.value);
    const n = D.notices.find((x) => x.id === el.dataset.n), box = n && document.getElementById("pwl-" + n.id); if (box) box.innerHTML = list(n); });
  G.rawJson("data/power.json").then((d) => { D = d; draw(); }, () => { failed = true; draw(); });
  G.onLang(draw);
  /* the status line flips by itself when the window starts or ends; an open search box is left alone */
  setInterval(() => { if (!document.activeElement || !document.activeElement.matches || !document.activeElement.matches(".pwfind input")) draw(); }, 60000);
})();
