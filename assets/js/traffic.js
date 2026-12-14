/* Valley traffic board (traffic/): the Kathmandu Valley's rush hours and busiest places, with one-tap links that open
   live traffic and drive times in Google Maps, and the traffic police's own channels beside it (data/traffic.json).
   Gati measures no traffic itself, and this page never shows a travel time or a jam level of its own. What it holds:
   - the rush hours the Valley Traffic Police Office gave, set against the Nepal clock (a statement about the hour, not
     about the road);
   - places the traffic police named for rush-hour duty and one road readers named in a newspaper survey, each with its
     source and date, and three places on the Bagmati corridor (group "bagmati") that carry no news source;
   - links built from Google's documented Maps URLs (no key, no charge): a map with the traffic layer on, and driving
     directions, where Google shows the time on current traffic.
   The three drawings are OpenStreetMap roads from the site's own offline map; they show where the places are, not how
   busy they are. A place opens on a tap (its row or its pin). The only signals drawn here go by the clock (rush hour or
   not, the radio's programme hours) and say so; the one thing marked live is Google's own map.
   People's reports are a separate thing and keep their own colour and words: when live citizen reports are switched on
   (assets/js/live.js, off unless data/report-config.json names the service), their box sits under the clock card, and a
   place with a report close by says how many people said what and how long ago. With the service off none of it shows.
   G.traffic (status, links, icons) is shared with the phone home screen (apphome.js). */
(function () {
  "use strict";
  const G = window.Gati; if (!G) return;
  const T = (ne, en) => (G.lang === "ne" ? ne : en), E = G.esc, N = (v) => G.num(String(v)), R = G.root;
  const WN = ["आइतबार", "सोमबार", "मङ्गलबार", "बुधबार", "बिहीबार", "शुक्रबार", "शनिबार"], WE = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const MON = ["जनवरी", "फेब्रुअरी", "मार्च", "अप्रिल", "मे", "जुन", "जुलाई", "अगस्ट", "सेप्टेम्बर", "अक्टोबर", "नोभेम्बर", "डिसेम्बर"], MO = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const X = {};
  const np = (ms) => new Date(ms + G.tzMs);                                   /* a Date whose UTC fields read as Nepal time */
  /* 8 -> "बिहान ८ बजे" / "8 AM"; the words for the part of day follow the traffic police's own ("बिहान ८ बजेदेखि ... साँझ ४ बजेदेखि") */
  X.hour = (h) => { const h12 = h % 12 || 12; return G.lang === "ne" ? `${h < 12 ? "बिहान" : "साँझ"} ${N(h12)} बजे` : `${h12} ${h < 12 ? "AM" : "PM"}`; };
  X.clock = (ms) => { const d = np(ms), h = d.getUTCHours(), m = String(d.getUTCMinutes()).padStart(2, "0"), h12 = h % 12 || 12;
    return G.lang === "ne" ? `${h < 4 ? "राति" : h < 12 ? "बिहान" : h < 16 ? "दिउँसो" : h < 19 ? "साँझ" : "राति"} ${N(h12)}:${N(m)}` : `${h12}:${m} ${h < 12 ? "AM" : "PM"}`; };
  /* "अप्रिल ९" / "April 9"; the year is added when it is not this year */
  X.date = (iso, now) => { const [y, m, d] = iso.split("-").map(Number), yr = np(now || Date.now()).getUTCFullYear() !== y;
    return G.lang === "ne" ? `${MON[m - 1]} ${N(d)}${yr ? ", " + N(y) : ""}` : `${MO[m - 1]} ${d}${yr ? ", " + y : ""}`; };
  X.windows = (doc) => ((doc && doc.rush && doc.rush.windows) || []).map(([a, b]) => ({ a, b, am: a < 12 }));
  /* Where the clock stands against the rush hours. k: "rush" inside a window, "calm" outside one, "off" on a day offices are closed. */
  X.status = (doc, now) => {
    const d = np(now), h = d.getUTCHours() + d.getUTCMinutes() / 60, dow = d.getUTCDay(), W = X.windows(doc), off = (doc.rush.offdays || []);
    const span = () => W.map((w) => T(`${X.hour(w.a)}देखि ${N(w.b % 12 || 12)} बजेसम्म`, `${w.a % 12 || 12} to ${X.hour(w.b)}`)).join(T(" र ", " and "));
    if (off.includes(dow)) return { k: "off", head: T(`आज ${WN[dow]}, कार्यालय बिदा`, `It is ${WE[dow]}, offices are closed`), sub: T(`कार्यालय खुल्ने दिन ${span()} भिड हुन्छ`, `On office days the rush is ${span()}`) };
    const cur = W.find((w) => h >= w.a && h < w.b);
    if (cur) return { k: "rush", head: cur.am ? T("अहिले बिहानको भिडको समय हो", "It is the morning rush now") : T("अहिले साँझको भिडको समय हो", "It is the evening rush now"), sub: T(`${X.hour(cur.b)}सम्म`, `Until ${X.hour(cur.b)}`) };
    const nxt = W.find((w) => h < w.a);
    if (nxt) return { k: "calm", head: T("अहिले भिडको समय होइन", "It is not rush hour now"), sub: nxt.am ? T(`बिहानको भिड ${N(nxt.a % 12 || 12)} बजे सुरु हुन्छ`, `The morning rush starts at ${X.hour(nxt.a)}`) : T(`साँझको भिड ${N(nxt.a % 12 || 12)} बजे सुरु हुन्छ`, `The evening rush starts at ${X.hour(nxt.a)}`) };
    let k = 1; while (k < 7 && off.includes((dow + k) % 7)) k++;
    const nd = (dow + k) % 7, f = W[0];
    return { k: "calm", head: T("आजको भिडको समय सकियो", "Today's rush hours are over"), sub: !f ? "" : k === 1 ? T(`भोलि ${X.hour(f.a)} फेरि सुरु हुन्छ`, `It starts again at ${X.hour(f.a)} tomorrow`) : T(`${WN[nd]} ${X.hour(f.a)} फेरि सुरु हुन्छ`, `It starts again at ${X.hour(f.a)} on ${WE[nd]}`) };
  };
  /* Google Maps URLs (developers.google.com/maps/documentation/urls): open the Maps app where there is one, else the browser */
  X.mapUrl = (lat, lng, zoom) => `https://www.google.com/maps/@?api=1&map_action=map&center=${lat}%2C${lng}&zoom=${zoom}&layer=traffic`;
  X.dirUrl = (from, to) => `https://www.google.com/maps/dir/?api=1${from ? `&origin=${from[0]}%2C${from[1]}` : ""}&destination=${to[0]}%2C${to[1]}&travelmode=driving`;
  let doc = null, wait = null;
  /* places added after the first six live in "more": a saved copy of an older script reads only "places" and keeps working */
  X.load = () => (doc ? Promise.resolve(doc) : wait || (wait = G.json("data/traffic.json").then((d) => { if (d.more && !d._all) { d.places = d.places.concat(d.more); d._all = true; } return (doc = d); })));
  /* line icons in the site's own style (common.js MIC): 24 box, round joins, the colour of the text around them */
  const ICON = { light: '<rect x="7" y="2" width="10" height="17" rx="2.6"/><circle cx="12" cy="6.2" r="1.45" fill="currentColor" stroke="none"/><circle cx="12" cy="10.5" r="1.45" fill="currentColor" stroke="none"/><circle cx="12" cy="14.8" r="1.45" fill="currentColor" stroke="none"/><path d="M12 19v3M7 6.2H4.4M7 10.5H4.4M17 6.2h2.6M17 10.5h2.6"/>',
    out: '<path d="M10 5.5H6.5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V14"/><path d="M13.5 4.5h6v6M19.5 4.5l-8 8"/>',
    pin: '<circle cx="12" cy="10" r="2.6"/><path d="M12 21s-6.5-5.8-6.5-10.8a6.5 6.5 0 0 1 13 0C18.5 15.2 12 21 12 21z"/>',
    route: '<circle cx="6" cy="18" r="2.2"/><circle cx="18" cy="6" r="2.2"/><path d="M8.2 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.8"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    radio: '<rect x="3.5" y="8.5" width="17" height="11" rx="2.5"/><path d="M7 8.5 17 3.5"/><circle cx="8.5" cy="14" r="2.4"/><path d="M14 12.5h3.5M14 15.5h3.5"/>',
    phone: '<path d="M6.5 3.5h3l1.5 4-2 1.5a11 11 0 0 0 6 6l1.5-2 4 1.5v3a2 2 0 0 1-2.2 2A17 17 0 0 1 4.5 5.7a2 2 0 0 1 2-2.2z"/>',
    map: '<path d="M9 4.5 3.5 6.5v13L9 17.5l6 2 5.5-2v-13L15 6.5z"/><path d="M9 4.5v13M15 6.5v13"/>',
    go: '<path d="m9 5 7 7-7 7"/>' };
  X.icon = (k, w) => `<svg class="tfic" viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICON[k] || ""}</svg>`;
  /* the place on the board a point is closest to, within 600 m (a road that has two ends is measured along its line) */
  const kmTo = (p, lat, lon) => { const r = Math.PI / 180, cx = Math.cos(lat * r), xy = (q) => [(q[1] - lon) * r * cx * 6371, (q[0] - lat) * r * 6371];
    if (p.from && p.to) { const a = xy(p.from), b = xy(p.to), dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, -(a[0] * dx + a[1] * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(a[0] + t * dx, a[1] + t * dy); }
    const c = xy([p.lat, p.lng]); return Math.hypot(c[0], c[1]); };
  X.nearest = (lat, lon) => { let best = null, bd = 0.6; ((doc && doc.places) || []).forEach((p) => { const d = kmTo(p, lat, lon); if (d <= bd) { bd = d; best = p; } }); return best; };
  G.traffic = X;
  if (document.body.dataset.page !== "traffic") return;

  const out = document.getElementById("tfout"); if (!out) return;
  const src = (s, now) => `<p class="tfsrc"><a href="${E(s.url)}" target="_blank" rel="noopener">${E(T(s.ne, s.en))}</a> · ${E(X.date(s.date, now))}</p>`;
  const ext = (href, label, cls, ic) => `<a class="tfbtn${cls ? " " + cls : ""}" href="${E(href)}" target="_blank" rel="noopener">${X.icon(ic || "map", 20)}<span>${label}</span>${X.icon("out", 16)}</a>`;
  /* the day as a strip, midnight to midnight, with the rush hours on it and a marker at the present hour */
  const strip = (d, now) => { const W = X.windows(d), t = np(now), h = t.getUTCHours() + t.getUTCMinutes() / 60, pc = (v) => (v / 24 * 100).toFixed(2);
    return `<div class="tfday" role="img" aria-label="${E(T("दिनभरिको पट्टी: " + W.map((w) => `${X.hour(w.a)}देखि ${X.hour(w.b)}सम्म`).join(" र "), "The day as a strip: " + W.map((w) => `${X.hour(w.a)} to ${X.hour(w.b)}`).join(" and ")))}">
      <span class="tfdl">${W.map((w) => `<b style="left:${pc((w.a + w.b) / 2)}%">${E(w.am ? T("बिहान", "Morning") : T("साँझ", "Evening"))}</b>`).join("")}</span>
      <span class="tfdt">${W.map((w) => `<u style="left:${pc(w.a)}%;width:${pc(w.b - w.a)}%"></u>`).join("")}<i class="tfnowm" style="left:${pc(h)}%"></i></span>
      <span class="tfdx">${[0, 6, 12, 18, 24].map((v) => `<s style="left:${pc(v)}%">${E(v === 0 || v === 24 ? T("राति १२", "12 AM") : v === 12 ? T("दिउँसो १२", "12 PM") : G.lang === "ne" ? `${v < 12 ? "बिहान" : "साँझ"} ${N(v % 12)}` : `${v % 12} ${v < 12 ? "AM" : "PM"}`)}</s>`).join("")}</span></div>`; };
  const svgRoads = (m, extra) => `<svg viewBox="0 0 ${m.w} ${m.h}" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid meet">
      ${["tertiary", "secondary", "primary", "trunk"].map((c) => (m.paths[c] ? `<path class="tfr tfr-${c}" d="${m.paths[c]}"/>` : "")).join("")}${extra}</svg>`;
  const byClock = (p) => p.duty || p.group === "bagmati";
  const pin = (id, n, at, d, up) => { const p = d.places.find((x) => x.id === id); if (!p) return ""; return `<a class="tfpin${byClock(p) ? " duty" : ""}${up ? " up" : ""}" data-id="${E(id)}" href="#tf-${E(id)}" style="left:${(at[0] / d._w * 100).toFixed(2)}%;top:${(at[1] / d._h * 100).toFixed(2)}%" aria-label="${E(N(n) + ". " + T(p.ne, p.en))}"><b>${N(n)}</b><span>${E(T(p.ne, p.en))}</span></a>`; };
  const maps = (d) => { const ov = d.map.ov, co = d.map.core, bg = d.map.corridor, no = (id) => d.places.findIndex((x) => x.id === id) + 1, c = ov.core;
    const lab = ov.labels.map((l) => `<text class="tfml" x="${l.at[0]}" y="${l.at[1]}" text-anchor="middle">${E(T(l.ne, l.en))}</text>`).join("");
    const dots = Object.entries(ov.dots).map(([, at]) => `<circle class="tfmd" cx="${at[0]}" cy="${at[1]}" r="7"/>`).join("");
    return `<div class="tfmaps">
      <figure class="tfmap"><figcaption>${E(T("उपत्यका", "The Valley"))}</figcaption><div class="tfmapb" style="aspect-ratio:${ov.w}/${ov.h}">
        ${svgRoads(ov, `<path class="tfhl" d="${ov.hl}"/>${dots}<rect class="tfbox" x="${c[0]}" y="${c[1]}" width="${c[2]}" height="${c[3]}" rx="10"/>${lab}`)}
        <a class="tfcorel" href="#tfcore" style="left:${((c[0] + c[2] / 2) / ov.w * 100).toFixed(2)}%;top:${(c[1] / ov.h * 100).toFixed(2)}%">${E(T("सहरको बीच भाग", "City centre"))}</a>
        ${Object.entries(ov.pins).map(([id, at]) => pin(id, no(id), at, Object.assign({ _w: ov.w, _h: ov.h }, d))).join("")}</div></figure>
      <figure class="tfmap" id="tfcore"><figcaption>${E(T("सहरको बीच भाग", "City centre"))}</figcaption><div class="tfmapb" style="aspect-ratio:${co.w}/${co.h}">
        ${svgRoads(co, "")}
        ${[[8, 172, "← " + T("कलंकी", "Kalanki"), "l"], [472, 292, T("कोटेश्वर", "Koteshwor") + " →", "r"], [232, 440, "↓ " + T("ललितपुर", "Lalitpur"), "c"]].map(([x, y, t, a]) => `<span class="tfto ${a}" style="${a === "r" ? `right:${((co.w - x) / co.w * 100).toFixed(1)}%` : `left:${(x / co.w * 100).toFixed(1)}%`};top:${(y / co.h * 100).toFixed(1)}%">${E(t)}</span>`).join("")}
        ${Object.entries(co.pins).map(([id, at]) => pin(id, no(id), at, Object.assign({ _w: co.w, _h: co.h }, d))).join("")}</div></figure>
      ${bg ? `<figure class="tfmap tfbag" id="tfbag"><figcaption>${E(T("बागमती करिडोर", "Bagmati corridor"))}</figcaption><div class="tfmapb" style="aspect-ratio:${bg.w}/${bg.h}">
        ${svgRoads(bg, "")}
        ${(bg.notes || []).map((n) => `<span class="tfto ${n.a}" style="left:${(n.at[0] / bg.w * 100).toFixed(1)}%;top:${(n.at[1] / bg.h * 100).toFixed(1)}%">${E(T(n.ne, n.en))}</span>`).join("")}
        ${Object.entries(bg.pins).map(([id, at]) => pin(id, no(id), at, Object.assign({ _w: bg.w, _h: bg.h }, d), (bg.up || []).includes(id))).join("")}</div></figure>` : ""}</div>
      <p class="tfsrc"><a href="${E(d.map.credit.url)}" target="_blank" rel="noopener">${E(T(d.map.credit.ne, d.map.credit.en))}</a></p>`; };
  /* what the clock says for a place: rush hour or not (a statement about the hour); the road readers named keeps what they said */
  const ind = (p, st) => (!byClock(p) ? { c: "said", t: T("एक पाठकले दिनहुँ जाम हुन्छ भनेको", "A reader says it jams every day") }
    : st.k === "rush" ? { c: "rush", t: T("अहिले भिडको समय", "Rush hour now") }
    : st.k === "off" ? { c: "calm", t: T("आज कार्यालय बिदा", "Offices closed today") } : { c: "calm", t: T("अहिले भिडको समय होइन", "Not rush hour now") });
  const place = (p, i, now, st) => { const x = ind(p, st), nm = E(T(p.ne, p.en)), id = E(p.id);
    return `<li class="tfp" id="tf-${id}" data-id="${id}"><div class="tfprow"><h3 class="tfph"><button type="button" class="tfpt" aria-expanded="false" aria-controls="tfd-${id}"><b class="tfno">${N(i + 1)}</b><span class="tfpn"><span>${nm}</span><small class="tfpi ${x.c}"><i></i><span>${E(x.t)}</span></small><small class="tfpr" hidden><i></i><span></span></small></span><span class="tfchev" aria-hidden="true">${X.icon("go", 18)}</span></button></h3>
        <a class="tflivebtn" href="${E(X.mapUrl(p.lat, p.lng, p.zoom))}" target="_blank" rel="noopener" aria-label="${nm}: ${E(T("अहिलेको ट्राफिक गुगल म्याप्समा", "traffic now in Google Maps"))}">${X.icon("map", 22)}</a></div>
      <div class="tfpd" id="tfd-${id}" hidden><p class="tfwhy">${E(T(p.why.ne, p.why.en))}</p>
        <div class="tfpb">${ext(X.mapUrl(p.lat, p.lng, p.zoom), E(T("अहिलेको ट्राफिक", "Traffic now")), "", "map")}${p.from ? ext(X.dirUrl(p.from, p.to), E(T("लाग्ने समय", "Drive time")), "q", "clock") : ext(X.dirUrl(null, [p.lat, p.lng]), E(T("यहाँसम्म लाग्ने समय", "Drive time to here")), "q", "clock")}</div>
        ${p.src ? src(p.src, now) : ""}</div></li>`; };
  /* the other ways to know the roads, each a row that opens on a tap */
  const srow = (o) => `<li class="tfsr"><a class="tfsbtn" href="${E(o.href)}"${o.ext ? ' target="_blank" rel="noopener"' : ""}><span class="tfri" aria-hidden="true">${X.icon(o.ic, 22)}</span><span class="tfsx"><b>${E(o.name)}</b><small>${E(o.sub)}</small>${o.tag || ""}</span>${o.end || X.icon(o.ext ? "out" : "go", 18)}</a>${o.under || ""}</li>`;
  /* the radio's road programme, by its stated hours on a day offices are open */
  const onair = (d, now) => { const t = np(now), h = t.getUTCHours() + t.getUTCMinutes() / 60, r = d.radio; return !(d.rush.offdays || []).includes(t.getUTCDay()) && h >= r.hours[0] && h < r.hours[1]; };
  const trips = (d) => { const pt = (id) => d.points.find((x) => x.id === id), nm = (p) => E(T(p.ne, p.en));
    const opts = (sel, me) => (me ? `<option value="">${E(T("म अहिले भएको ठाउँ", "Where I am now"))}</option>` : "") + d.points.map((p) => `<option value="${E(p.id)}"${p.id === sel ? " selected" : ""}>${nm(p)}</option>`).join("");
    return `<div class="tftrip" id="tftrip"><label><span>${E(T("कहाँबाट", "From"))}</span><select id="tffrom">${opts("", true)}</select></label>
      <label><span>${E(T("कहाँसम्म", "To"))}</span><select id="tfto">${opts("koteshwor", false)}</select></label>
      <a class="tfbtn" id="tfgo" href="${E(X.dirUrl(null, [pt("koteshwor").lat, pt("koteshwor").lng]))}" target="_blank" rel="noopener">${X.icon("clock", 20)}<span>${E(T("लाग्ने समय हेर्नुहोस्", "See the drive time"))}</span>${X.icon("out", 16)}</a></div>
      <p class="tfq">${d.trips.map(([a, b]) => `<a class="tfchip" href="${E(X.dirUrl([pt(a).lat, pt(a).lng], [pt(b).lat, pt(b).lng]))}" target="_blank" rel="noopener">${nm(pt(a))} → ${nm(pt(b))}</a>`).join("")}</p>`; };
  const head = (ic, title, sub) => `<div class="tfhd"><span class="tfhi" aria-hidden="true">${X.icon(ic, 24)}</span><div><h2>${E(title)}</h2>${sub ? `<p class="tfhs">${E(sub)}</p>` : ""}</div></div>`;
  /* People's reports (live.js leaves them on Gati.live). A place takes the reports it is the closest place to, and says
     how many people said what, and when: the sender counts as one, and so does each "still there". */
  const lb = document.querySelector("section[data-live]");
  const SAID = { jam: ["जाम छ", "a jam"], accident: ["दुर्घटना भएको छ", "an accident"], road_blocked: ["बाटो बन्द छ", "the road blocked"], road_oneway: ["एकतर्फी मात्र चलेको छ", "one lane only"] };
  const ago = (t, now) => { const m = Math.max(0, Math.round((now - t) / 60000)); return m < 1 ? T("भर्खरै", "just now") : m < 60 ? T(`${N(m)} मिनेटअघि`, `${m} min ago`) : T(`${N(Math.round(m / 60))} घण्टाअघि`, `${Math.round(m / 60)} h ago`); };
  const said = (rs, now) => { const last = rs.reduce((a, b) => (b.t > a.t ? b : a)), n = rs.reduce((v, r) => v + 1 + (+r.yes || 0), 0), w = SAID[last.kind];
    return (n === 1 ? T(`एक जनाले ${w[0]} भनेको`, `One person reports ${w[1]}`) : T(`${N(n)} जनाले ${w[0]} भनेका`, `${n} people report ${w[1]}`)) + " · " + ago(last.t, now); };
  const marks = () => { if (!doc) return; const now = Date.now(), by = {};
    ((G.live && G.live.reports) || []).forEach((r) => { if (!r || !SAID[r.kind] || !(r.exp > now)) return; const p = X.nearest(r.lat, r.lon); if (p) (by[p.id] = by[p.id] || []).push(r); });
    doc.places.forEach((p) => { const li = document.getElementById("tf-" + p.id), el = li && li.querySelector(".tfpr"); if (!el) return; const rs = by[p.id], t = rs ? said(rs, now) : "", sp = el.querySelector("span");
      el.hidden = !rs; if (sp.textContent !== t) sp.textContent = t; li.classList.toggle("rep", !!rs); });
    out.querySelectorAll(".tfpin").forEach((a) => a.classList.toggle("rep", !!by[a.dataset.id]));
    const key = document.getElementById("tfrepn"); if (key) key.hidden = !Object.keys(by).length; };
  let keep = null, sel;
  /* one place is open at a time; its pin on the drawing is marked with it */
  const select = (id, scroll) => { sel = id;
    out.querySelectorAll(".tfp").forEach((li) => { const on = li.dataset.id === id, b = li.querySelector(".tfpt"), dd = li.querySelector(".tfpd"); li.classList.toggle("on", on); if (b) b.setAttribute("aria-expanded", String(on)); if (dd) dd.hidden = !on; });
    out.querySelectorAll(".tfpin").forEach((a) => a.classList.toggle("on", a.dataset.id === id));
    const el = scroll && id && document.getElementById("tf-" + id); if (!el) return;
    el.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); el.classList.remove("tfhit"); void el.offsetWidth; el.classList.add("tfhit"); };
  const draw = () => { if (!doc) return; const now = Date.now(), s = X.status(doc, now), d = doc, r = d.radio;
    const f = document.getElementById("tffrom"), t = document.getElementById("tfto"); if (f && t) keep = [f.value, t.value];
    if (lb && out.contains(lb)) out.before(lb);                               /* the reports box is live.js's: keep it out of the redraw */
    out.innerHTML = `<section class="card tfcard tfnow k-${s.k}">
        <div class="tfst"><span class="tfart" aria-hidden="true">${X.icon("light", 34)}</span><div class="tfstt"><p class="tfk"><i></i>${E(T("ट्राफिक प्रहरीले दिएको भिडको समयअनुसार", "By the rush hours the traffic police give"))}</p><p class="tfh" id="tfh">${E(s.head)}</p><p class="tfs" id="tfs">${E(s.sub)}</p></div>
          <span class="tfclock">${X.icon("clock", 16)}<span id="tfc">${E(X.clock(now))}</span></span></div>
        <div id="tfstrip">${strip(d, now)}</div>
        <p class="tfnote">${E(T("यो घडीअनुसार हो। बाटोमा अहिले कति जाम छ भनेर तल गुगल म्याप्समा हेर्नुहोस्।", "This goes by the clock. To see how jammed the roads are right now, open Google Maps below."))}</p>
        ${src(d.rush.src, now)}</section>
      <div id="tflvslot"></div>
      <section class="card tfcard tflive">
        ${head("map", T("बाटोको हाल कहाँबाट थाहा पाउने", "Where to find out how the roads are"), T("अहिलेको जाम गुगल म्याप्सले देखाउँछ। ट्राफिक प्रहरीको रेडियो, फोन र वेबसाइटबाट थप थाहा हुन्छ।", "Google Maps shows the jam as it is now. The traffic police's radio, phone and website tell you more."))}
        <p class="tflvl"><em class="tftag live"><i></i>${E(T("अहिलेको", "Live"))}</em><span>${E(T("गुगल म्याप्स", "Google Maps"))}</span></p>
        ${ext(X.mapUrl(d.all.lat, d.all.lng, d.all.zoom), E(T("पूरै उपत्यकाको ट्राफिक हेर्नुहोस्", "See traffic across the Valley")), "big", "map")}
        <ul class="tfkey" aria-label="${E(T("गुगल म्याप्समा बाटाको रङ", "Road colours in Google Maps"))}"><li><i class="g"></i>${E(T("खुला", "Clear"))}</li><li><i class="o"></i>${E(T("ढिलो", "Slow"))}</li><li><i class="r"></i>${E(T("जाम", "Jammed"))}</li></ul>
        <ul class="tfsrcs">${[
          { ic: "radio", name: T(r.ne, r.en), sub: T(`${X.hour(r.hours[0])}देखि ${N(r.hours[1] % 12 || 12)} बजेसम्म बाटोको हाल सुनाउँछ`, `Road updates from ${r.hours[0] % 12 || 12} to ${X.hour(r.hours[1])}`), href: d.police.fm, ext: true,
            tag: `<em class="tftag clock" id="tfair"${onair(d, now) ? "" : " hidden"}><i></i>${E(T("अहिले कार्यक्रमको समय", "Programme time now"))}</em>`, under: src(r.src, now) },
          { ic: "phone", name: T("ट्राफिक प्रहरीलाई फोन", "Call the traffic police"), sub: T("जाम वा दुर्घटनाको खबर गर्न", "To report a jam or a crash"), href: "tel:" + d.phone, end: `<span class="tfcallbtn">${X.icon("phone", 18)}<span>${N(d.phone)}</span></span>` },
          { ic: "light", name: T("ट्राफिक प्रहरीको वेबसाइट", "Traffic police website"), sub: T("ट्राफिक प्रहरीका सूचना र समाचार", "Notices and news from the traffic police"), href: d.police.news, ext: true },
          { ic: "route", name: T("राजमार्गको अवस्था", "Highway status"), sub: T("उपत्यका बाहिर जाने राजमार्ग खुला छन् कि छैनन्", "Whether the highways out of the Valley are open"), href: R + "roads/" }].map(srow).join("")}</ul></section>
      <section class="card tfcard tfpl k-${s.k}">
        ${head("pin", T("भिड धेरै हुने ठाउँ", "The busiest places"), T(`ट्राफिक प्रहरीले भिडको समयमा प्रहरी खटाउने ${N(97)} ठाउँमध्ये पाँच, एक पाठकले दिनहुँ जाम हुन्छ भनेको एउटा सडक, र बागमती करिडोरका तीन ठाउँ।`, "Five of the 97 places where traffic police are posted in rush hours, one road a reader says jams every day, and three places on the Bagmati corridor."))}
        ${maps(d)}
        <p class="tfnote tfmn">${E(T("ठाउँ वा नम्बरमा थिच्नुहोस्। चम्किने घेराले घडीअनुसार भिडको समय देखाउँछ। अहिलेको जाम गुगल म्याप्सले देखाउँछ।", "Tap a place or its number. A pulsing ring means rush hour by the clock. Google Maps shows the jam as it is now."))}</p>
        <p class="tfnote tfmn tfrepn" id="tfrepn" hidden><i></i>${E(T("बैजनी घेरा भएको ठाउँ नजिक मानिसले अहिले जाम वा अवरोध छ भनेका छन्। कसैले जाँचेको होइन।", "A purple ring marks a place where people report a jam or a blockage close by right now. Nobody has checked it."))}</p>
        <ol class="tfplaces">${d.places.map((p, i) => place(p, i, now, s)).join("")}</ol></section>
      <section class="card tfcard">
        ${head("route", T("पुग्न कति समय लाग्छ?", "How long will the drive take?"), T("अहिलेको जामअनुसार लाग्ने समय गुगल म्याप्सले देखाउँछ।", "Google Maps shows the time on the traffic as it is now."))}
        ${trips(d)}</section>`;
    const slot = document.getElementById("tflvslot"); if (slot) { if (lb && lb.isConnected) slot.replaceWith(lb); else slot.remove(); }
    if (sel === undefined) sel = d.places[0].id;
    select(sel, false); marks();
    if (keep) { const f2 = document.getElementById("tffrom"), t2 = document.getElementById("tfto"); if (f2 && t2) { f2.value = keep[0]; t2.value = keep[1]; go(); } }
  };
  /* the clock moves without a redraw, so an open menu or a half-made choice is left alone */
  const tick = () => { if (!doc) return; const now = Date.now(), s = X.status(doc, now), set = (id, v) => { const el = document.getElementById(id); if (el && el.textContent !== v) el.textContent = v; };
    set("tfc", X.clock(now)); set("tfh", s.head); set("tfs", s.sub);
    const card = out.querySelector(".tfnow"); if (card && !card.classList.contains("k-" + s.k)) card.className = "card tfcard tfnow k-" + s.k;
    const pl = out.querySelector(".tfpl"); if (pl && !pl.classList.contains("k-" + s.k)) pl.className = "card tfcard tfpl k-" + s.k;
    doc.places.forEach((p) => { const el = out.querySelector(`#tf-${p.id} .tfpi`), x = ind(p, s); if (!el) return; if (!el.classList.contains(x.c)) el.className = "tfpi " + x.c; const sp = el.querySelector("span"); if (sp && sp.textContent !== x.t) sp.textContent = x.t; });
    const air = document.getElementById("tfair"); if (air) air.hidden = !onair(doc, now);
    marks();
    const m = out.querySelector(".tfnowm"); if (m) { const t = np(now); m.style.left = ((t.getUTCHours() + t.getUTCMinutes() / 60) / 24 * 100).toFixed(2) + "%"; } };
  /* the drive-time link follows the two choices; it is a plain link, so it opens wherever a link can */
  const go = () => { const pt = (id) => doc.points.find((x) => x.id === id), f = document.getElementById("tffrom"), t = document.getElementById("tfto"), a = document.getElementById("tfgo"); if (!f || !t || !a) return;
    const A = pt(f.value), B = pt(t.value); if (B) a.href = X.dirUrl(A ? [A.lat, A.lng] : null, [B.lat, B.lng]); };
  out.addEventListener("change", (e) => { if (e.target.id === "tffrom" || e.target.id === "tfto") go(); });
  /* a row opens or closes its place; a pin on a drawing opens its place below and goes to it */
  out.addEventListener("click", (e) => { const c = e.target.closest; if (!c) return;
    const row = e.target.closest("button.tfpt"); if (row) { const id = row.closest(".tfp").dataset.id; select(sel === id ? null : id, false); return; }
    const pinEl = e.target.closest("a.tfpin"); if (pinEl) { e.preventDefault(); select(pinEl.dataset.id, true); return; }
    const a = e.target.closest("a.tfcorel"); if (!a) return; const el = document.getElementById(a.getAttribute("href").slice(1)); if (!el) return;
    e.preventDefault(); el.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); });
  X.load().then(() => { draw(); setInterval(tick, 20000); document.addEventListener("visibilitychange", () => { if (!document.hidden) tick(); }); })
    .catch(() => { out.innerHTML = `<p class="note">${E(T("यो पाना अहिले खुलेन। फेरि प्रयास गर्नुहोस्।", "This page could not load just now. Please try again."))}</p>`; });
  G.onLang(draw);
  document.addEventListener("gati:live", marks);
})();
