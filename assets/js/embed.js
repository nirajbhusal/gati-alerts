/* Gati embed widget, drawn like the site's home screen.
   ?district=<slug|district code>&hazard=<id>&show=alerts|today|all&size=s|m|l&lang=ne|en&theme=light|dark|auto&style=glass|plain
   show=alerts (the default) lists active, non-superseded items, each with severity, trust label, original source link and
   source time. show=today gives one status line and today's cards (highways, weather warning, Valley traffic by the clock).
   show=all gives both. theme=auto follows the visitor's device. The wording follows the site's own (common.js, hero.js,
   traffic.js): plain words for what may happen, no colour level names. An address without the newer options works as before. */
(function () {
  "use strict";
  const q = new URLSearchParams(location.search), pick = (k, list) => (list.includes(q.get(k)) ? q.get(k) : list[0]);
  const lang = pick("lang", ["ne", "en"]), size = pick("size", ["m", "s", "l"]), show = pick("show", ["alerts", "today", "all"]), theme = pick("theme", ["light", "dark", "auto"]), look = pick("style", ["glass", "plain"]);
  const MAX = { s: 1, m: 3, l: 6 }[size], hz = (q.get("hazard") || "").replace(/[^a-z-]/g, ""), root = document.documentElement, $ = (id) => document.getElementById(id);
  const mq = theme === "auto" && window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  const paint = () => { root.dataset.theme = mq ? (mq.matches ? "dark" : "light") : theme === "dark" ? "dark" : "light"; };
  paint(); if (mq && mq.addEventListener) mq.addEventListener("change", paint);
  root.dataset.look = look; root.lang = lang; $("w").classList.add(size);
  /* a saved older copy of the page has no place for the status line or the cards: make them */
  ["st", "td"].forEach((id) => { if ($(id)) return; const el = document.createElement("div"), ls = $("ls"); el.id = id; ls.parentNode.insertBefore(el, id === "st" ? ls : ls.nextSibling); });
  const T = (n, e) => (lang === "ne" ? n : e);
  const DEV = "०१२३४५६७८९", num = (s) => (lang === "ne" ? String(s).replace(/\d/g, (d) => DEV[d]) : String(s));
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const MN = ["जनवरी", "फेब्रुअरी", "मार्च", "अप्रिल", "मे", "जुन", "जुलाई", "अगस्ट", "सेप्टेम्बर", "अक्टोबर", "नोभेम्बर", "डिसेम्बर"], ME = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  /* always Nepal time (UTC+5:45), whatever the visitor's clock is set to */
  const TZ = 345 * 60000, np = (t) => new Date(t + TZ), loc = (iso) => np(Date.parse(iso));
  const part = (h) => (h < 4 ? "राति" : h < 12 ? "बिहान" : h < 16 ? "दिउँसो" : h < 19 ? "साँझ" : "राति");
  const tm = (x) => { const h = x.getUTCHours(), mi = String(x.getUTCMinutes()).padStart(2, "0"), h12 = h % 12 || 12; return T(`${part(h)} ${num(h12)}:${num(mi)}`, `${h12}:${mi} ${h < 12 ? "AM" : "PM"}`); };
  const sday = (iso) => { const x = loc(iso); return T(`${MN[x.getUTCMonth()]} ${num(x.getUTCDate())}`, `${x.getUTCDate()} ${ME[x.getUTCMonth()]}`); };
  const isToday = (iso) => !!iso && loc(iso).toISOString().slice(0, 10) === np(Date.now()).toISOString().slice(0, 10);
  const when = (iso) => (isToday(iso) ? T(`आज ${tm(loc(iso))}`, `today ${tm(loc(iso))}`) : sday(iso));
  const stamp = (iso) => (isToday(iso) ? when(iso) : `${sday(iso)}, ${tm(loc(iso))}`);
  const SEV = { Extreme: ["अत्यन्त गम्भीर", "Extreme", "#8E1B14"], Severe: ["गम्भीर", "Severe", "#D93025"], Moderate: ["मध्यम", "Moderate", "#F28C1E"], Minor: ["सामान्य", "Minor", "#C79A00"], Unknown: ["जानकारी", "Info", "#8A99A8"] };
  const TR = { Official: ["आधिकारिक", "Official"], Verified: ["प्रमाणित", "Verified"], Reported: ["रिपोर्ट गरिएको", "Reported"] };
  const AGENCY = { "hydrology.gov.np": "DHM", "dhm.gov.np": "DHM", "ndrrma.gov.np": "NDRRMA", "neoc.moha.gov.np": "NEOC", "bipadportal.gov.np": "BIPAD", "seismonepal.gov.np": "NSC", "earthquake.usgs.gov": "USGS" };
  const site = "https://gatialerts.com/", out = (path) => `href="${site}${path}" target="_blank" rel="noopener"`;
  const svg = (d, w) => `<svg viewBox="0 0 24 24" width="${w || 20}" height="${w || 20}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${d}</svg>`;
  const IC = { roads: '<path d="M8 3.5 5 20.5M16 3.5l3 17"/><path d="M12 5v2.5M12 11v2.5M12 17v2.5"/>',
    weather: '<path d="M7 18.5h10a4 4 0 0 0 .4-8 5.5 5.5 0 0 0-10.6 1.6A3.2 3.2 0 0 0 7 18.5z"/>',
    traffic: '<rect x="7" y="2" width="10" height="17" rx="2.6"/><circle cx="12" cy="6.2" r="1.45" fill="currentColor" stroke="none"/><circle cx="12" cy="10.5" r="1.45" fill="currentColor" stroke="none"/><circle cx="12" cy="14.8" r="1.45" fill="currentColor" stroke="none"/><path d="M12 19v3M7 6.2H4.4M7 10.5H4.4M17 6.2h2.6M17 10.5h2.6"/>',
    ok: '<path d="M12 3.5 5 6v5.5c0 4.3 3 7.6 7 9 4-1.4 7-4.7 7-9V6z"/><path d="m9 12 2 2 4-4"/>',
    warn: '<path d="M12 4 2.5 20h19z"/><path d="M12 10v4.5M12 17.3v.2"/>',
    pin: '<circle cx="12" cy="10" r="3"/><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/>' };

  /* The five-day weather bulletin on a day it shows nothing anywhere is a forecast, not an alert in force: the site keeps it
     off its top card and out of its counts (G.calm5 in common.js), and so does the widget. */
  const calm5 = (a) => { if (!/dhm-5day-bulletin/.test((a && a.identifier) || "")) return false; const h = String(((a.info || {}).ne || {}).headline || "");
    return /देशभर कुनै मौसम (चेतावनी|सतर्कता) छैन/.test(h) && !/पहेँलो|सुन्तले|सुन्तला|रातो/.test(h); };
  /* Weather levels in plain words (the site's G.wxDo and G.wxSay) */
  const WXHZ = { snow: ["हिमपात", "Snow"], rain: ["भारी वर्षा", "Heavy rain"], wind: ["हावाहुरी", "Strong wind"], fog: ["बाक्लो कुहिरो", "Dense fog"], cold: ["शीतलहर", "Cold wave"] };
  const wxDo = (lv) => ({ green: ["सतर्कता छैन", "No alert"], yellow: ["मौसम खराब हुन सक्छ", "Bad weather possible"], orange: ["तयार रहनुहोस्", "Be prepared"], red: ["तुरुन्त सुरक्षित हुनुहोस्", "Act now to stay safe"] }[lv] || ["", ""]);
  const wxSay = (lv, d) => { const h = WXHZ[d && d.hazard]; if (!h || lv === "green" || !wxDo(lv)[0]) return wxDo(lv);
    return { yellow: [h[0] + " हुन सक्छ", h[1] + " possible"], orange: [h[0] + "को सम्भावना बढी", h[1] + " likely"], red: [h[0] + " हुँदै छ", h[1] + " expected"] }[lv]; };
  /* A headline as the site shows it (G.headline): the agency's short name off the front, and the five-day bulletin's colour
     names turned into what may happen. An unfamiliar headline is shown as it is. */
  const WXCOL = { ne: [["पहेँलो", "हुन सक्छ", ""], ["सुन्तले", "हुने सम्भावना बढी छ", "तयार रहनुहोस्"], ["रातो", "हुँदै छ", "तुरुन्त सुरक्षित हुनुहोस्"]],
    en: [["yellow", "possible", ""], ["orange", "likely", "be prepared"], ["red", "expected", "act now to stay safe"]] };
  /* the site's G.wxWords: any other wording of the bulletin, with the map colour words taken out */
  const WXW = { ne: [
      [/\s*\((?:अद्यावधिक रहनुहोस्|तयार रहनुहोस्|सतर्क रहनुहोस्|प्रतिकार्य गर्नुहोस्)\s*(?:;\s*([^)]*))?\)/g, (m, h) => (h ? ` (${h})` : "")],
      [/(हरियो)\s*\((?:चेतावनी|सतर्कता) छैन\)/g, "$1"], [/\s*\((?:सबै )?हरियो\)/g, ""], [/:\s*अद्यावधिक रहनुहोस्/g, ""],
      [/रातो वा सुन्तल[ाे] छैन/g, "माथिल्लो तहको सतर्कता छैन"], [/रातो (?:चेतावनी|सतर्कता) छैन/g, "सबैभन्दा माथिल्लो तहको सतर्कता छैन"],
      [/(?:पहे[ँं]लो|सुन्तल[ाे]|रातो)\s+((?:\S+\s+)?जिल्ला)/g, "सतर्कता भएका $1"],
      [/मा\s+हरियो(?:\s+चेतावनी)?/g, "मा सतर्कता छैन"], [/मा\s+पहे[ँं]लो(?:\s+चेतावनी)?/g, "मा मौसम खराब हुन सक्छ"], [/मा\s+सुन्तल[ाे](?:\s+चेतावनी)?/g, "मा मौसम खराब हुने सम्भावना बढी छ (तयार रहनुहोस्)"], [/मा\s+रातो(?:\s+चेतावनी)?/g, "मा मौसम खराब हुँदै छ (तुरुन्त सुरक्षित हुनुहोस्)"],
      [/देशभर(?: सबै जिल्ला)? हरियो/g, "देशभर मौसम सतर्कता छैन"], [/सबै जिल्ला हरियो(?:\s*\(कुनै (?:चेतावनी|सतर्कता) छैन\))?/g, "कुनै जिल्लामा मौसम सतर्कता छैन"], [/सबै हरियो/g, "कतै मौसम सतर्कता छैन"], [/बाँकी(?: जिल्ला)? हरियो/g, "बाँकी जिल्लामा सतर्कता छैन"],
      [/पहे[ँं]लो\s+(देख)/g, "मौसम खराब हुन सक्ने $1"], [/सुन्तल[ाे]\s+(देख)/g, "मौसम खराब हुने सम्भावना बढी $1"],
      [/(\S)\s+हरियो/g, "$1मा सतर्कता छैन"], [/(\S)\s+पहे[ँं]लो/g, "$1मा मौसम खराब हुन सक्छ"], [/(\S)\s+सुन्तल[ाे]/g, "$1मा मौसम खराब हुने सम्भावना बढी छ (तयार रहनुहोस्)"], [/(\S)\s+रातो/g, "$1मा मौसम खराब हुँदै छ (तुरुन्त सुरक्षित हुनुहोस्)"],
      [/हरियो/g, "सतर्कता छैन"], [/पहे[ँं]लो/g, "मौसम खराब हुन सक्छ"], [/सुन्तल[ाे]/g, "तयार रहनुहोस्"] ],
    en: [
      [/\s*\((?:be updated|be prepared|take action)\s*(?:;\s*([^)]*))?\)/gi, (m, h) => (h ? ` (${h})` : "")],
      [/(green(?: nationwide)?)\s*\(no (?:warning|alert)\)/gi, "$1"], [/\s*\((?:all )?green\)/gi, ""], [/:\s*be updated\b/gi, ""],
      [/\bno red or orange\b/gi, "no higher-level alert"], [/\bno red (?:warning|alert)\b/gi, "no top-level alert"],
      [/\bthe (?:yellow|orange|red) ((?:[A-Za-z]+ )?districts)\b/gi, "the $1 with an alert"], [/\byellow warning for ([^.;]*)/gi, "bad weather possible in $1"], [/\borange warning for ([^.;]*)/gi, "bad weather likely in $1; be prepared"], [/\bred warning for ([^.;]*)/gi, "bad weather expected in $1; act now to stay safe"],
      [/\ball districts (?:are |were )?green\b(?:\s*\(no (?:warning|alert)\))?/gi, "no weather alert in any district"], [/\b(?:every district (?:is |was )?|all )?green nationwide\b|\bevery district (?:is |was )?green\b|\ball green\b/gi, "no weather alert anywhere"],
      [/\bgreen elsewhere\b/gi, "no alert elsewhere"], [/\b(?:is|are|was|were) green\b/gi, "have no alert"],
      [/\bshown (.+?) yellow for\b/gi, "shown bad weather possible in $1 for"],
      [/(\d+ (?:[A-Za-z]+ )?districts) yellow( \([^)]*\))?(?! for)/gi, "bad weather possible$2 in $1"], [/(\d+ (?:[A-Za-z]+ )?districts) orange( \([^)]*\))?(?! for)/gi, "bad weather likely$2 in $1 (be prepared)"], [/(\d+ (?:[A-Za-z]+ )?districts) red( \([^)]*\))?(?! for)/gi, "bad weather expected$2 in $1 (act now to stay safe)"],
      [/\byellow( \([^)]*\))? for\b/gi, "bad weather possible$1 in"], [/\borange( \([^)]*\))? for\b/gi, "bad weather likely$1 in"], [/\bred( \([^)]*\))? for\b/gi, "bad weather expected$1 in"],
      [/\b(?:is|are) yellow\b/gi, "may have bad weather"], [/\b(?:is|are) orange\b/gi, "are likely to have bad weather; be prepared"], [/\b(?:is|are) red\b/gi, "have bad weather expected; act now to stay safe"],
      [/\bgreen\b/gi, "no alert"], [/\byellow\b/gi, "bad weather possible"], [/\borange\b/gi, "bad weather likely"] ] };
  const wxWords = (t) => { const s0 = String(t == null ? "" : t); let s = s0; if (!s) return s; const ne = /[ऀ-ॿ]/.test(s);
    for (const [re, to] of WXW[ne ? "ne" : "en"]) s = s.replace(re, to);
    return s === s0 ? s0 : s.replace(/\s{2,}/g, " ").replace(/\s+([,;:.।])/g, "$1").replace(/(^|[.।]\s+)([a-z])/g, (m, a, c) => a + c.toUpperCase()); };
  function headline(a) {
    const i = (a.info || {})[lang] || (a.info || {}).ne || (a.info || {}).en || {}, h0 = String(i.headline || ""), s = AGENCY[a.sender], cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
    const h = s && h0.indexOf(s + ":") === 0 ? h0.slice(s.length + 1).trim() : h0;
    if (!/dhm-5day-bulletin/.test(a.identifier || "")) return h === h0 ? h : cap(h);
    const ne = /[ऀ-ॿ]/.test(h), d = String(i.description || "");
    if (ne) { const hzn = /हिमपात/.test(d) ? "हिमपात" : /वर्षा/.test(d) ? "भारी वर्षा" : /हावाहुरी|आँधी/.test(d) ? "हावाहुरी" : "मौसम खराब";
      for (const c of WXCOL.ne) { const m = h.match(new RegExp("^(.*?)\\s+(मा|सम्म)\\s+(.*?)\\s*भाग\\s+" + c[0] + "\\s*\\([^)]*\\),?\\s*(.*)$")); if (m) return `${m[1]} ${m[2]} ${m[3]} भागमा ${hzn} ${c[1]}${c[2] ? "; " + c[2] : ""}।${m[4] ? " " + m[4].replace(/चेतावनी छैन$/, "मौसम सतर्कता छैन") + "।" : ""}`; }
      return wxWords(h); }
    const hze = /snow/i.test(d) ? "Snow" : /rain/i.test(d) ? "Heavy rain" : /wind|storm/i.test(d) ? "Strong wind" : "Bad weather";
    for (const c of WXCOL.en) { const m = h.match(new RegExp("^(.*?)\\s+" + c[0] + "\\s*\\([^)]*\\)\\s+(on|from)\\s+(.*?)(?:;\\s*(.*))?$", "i")); if (m) return `${hze} ${c[1]} in ${m[1]} ${m[2].toLowerCase()} ${m[3]}${c[2] ? "; " + c[2] : ""}.${m[4] ? " " + cap(m[4]).replace(/^No (?:warning|alert)/, "No weather alert") + "." : ""}`; }
    return wxWords(h);
  }
  /* Valley traffic: where the clock stands against the rush hours the traffic police gave (data/traffic.json, the site's
     traffic.js). The widget measures nothing. k: "rush" inside a window, "calm" outside one, "off" on a day offices are closed. */
  function rush(doc, now) {
    const WN = ["आइतबार", "सोमबार", "मङ्गलबार", "बुधबार", "बिहीबार", "शुक्रबार", "शनिबार"], WE = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const hour = (h) => { const h12 = h % 12 || 12; return lang === "ne" ? `${h < 12 ? "बिहान" : "साँझ"} ${num(h12)} बजे` : `${h12} ${h < 12 ? "AM" : "PM"}`; };
    const d = np(now), h = d.getUTCHours() + d.getUTCMinutes() / 60, dow = d.getUTCDay(), off = doc.rush.offdays || [];
    const W = (doc.rush.windows || []).map(([a, b]) => ({ a, b, am: a < 12 }));
    const span = () => W.map((w) => T(`${hour(w.a)}देखि ${num(w.b % 12 || 12)} बजेसम्म`, `${w.a % 12 || 12} to ${hour(w.b)}`)).join(T(" र ", " and "));
    if (off.includes(dow)) return { k: "off", head: T(`आज ${WN[dow]}, कार्यालय बिदा`, `It is ${WE[dow]}, offices are closed`), sub: T(`कार्यालय खुल्ने दिन ${span()} भिड हुन्छ`, `On office days the rush is ${span()}`) };
    const cur = W.find((w) => h >= w.a && h < w.b);
    if (cur) return { k: "rush", head: cur.am ? T("अहिले बिहानको भिडको समय हो", "It is the morning rush now") : T("अहिले साँझको भिडको समय हो", "It is the evening rush now"), sub: T(`${hour(cur.b)}सम्म`, `Until ${hour(cur.b)}`) };
    const nxt = W.find((w) => h < w.a);
    if (nxt) return { k: "calm", head: T("अहिले भिडको समय होइन", "It is not rush hour now"), sub: nxt.am ? T(`बिहानको भिड ${num(nxt.a % 12 || 12)} बजे सुरु हुन्छ`, `The morning rush starts at ${hour(nxt.a)}`) : T(`साँझको भिड ${num(nxt.a % 12 || 12)} बजे सुरु हुन्छ`, `The evening rush starts at ${hour(nxt.a)}`) };
    let k = 1; while (k < 7 && off.includes((dow + k) % 7)) k++;
    const nd = (dow + k) % 7, f = W[0];
    return { k: "calm", head: T("आजको भिडको समय सकियो", "Today's rush hours are over"), sub: !f ? "" : k === 1 ? T(`भोलि ${hour(f.a)} फेरि सुरु हुन्छ`, `It starts again at ${hour(f.a)} tomorrow`) : T(`${WN[nd]} ${hour(f.a)} फेरि सुरु हुन्छ`, `It starts again at ${hour(f.a)} on ${WE[nd]}`) };
  }

  $("disc").textContent = T("आधिकारिक स्रोतबाट", "From official sources");
  const get = (p) => fetch("../data/" + p).then((r) => { if (!r.ok) throw new Error(p + " " + r.status); return r.json(); }), soft = (p) => get(p).catch(() => null);
  const cards = show !== "alerts";
  Promise.all([get("alerts.json"), get("districts.json"), soft("weather.json"), cards ? soft("roads.json") : null, cards ? soft("traffic.json") : null, cards ? soft("road-shared.json") : null]).then(([data, D, WX, RD, TF, RS]) => {
    /* wxareas:start */
    const wxAreas = (d, DN) => { if (!d) return null; if (d.level === "green") return {};
    if (d.areas && ["red", "orange", "yellow"].some((l) => (d.areas[l] || []).length)) return d.areas;
    const raw = String(d.en || ""), t = raw.replace(/;[^;]*\b(?:(?:is|are) green|have no alert)\b/gi, ""), LVW = { possible: "yellow", likely: "orange", expected: "red" };
    if (/\b(?:all|every)(?: 77)? districts?\b|\bnationwide\b/i.test(raw) && !/\bgreen\b|\bno alert\b|\d+ (?:[a-z]+ )?districts?\b/i.test(raw)) return { [d.level]: DN.map((x) => x[0]) };
    const hits = [...t.matchAll(/(\d+) (?:[a-z]+ )?districts? (yellow|orange|red)(?: \([^)]*\))?:|\b(possible|likely|expected)(?: \([^)]*\))? in (\d+) (?:[a-z]+ )?districts?(?: \([^)]*\))*:/gi)].map((m) => ({ lv: m[2] ? m[2].toLowerCase() : LVW[m[3].toLowerCase()], n: Number(m[1] || m[4]), at: m.index, from: m.index + m[0].length }));
    if (!hits.some((h) => h.lv === d.level)) return null;
    const out = {}; for (let i = 0; i < hits.length; i++) { const h = hits[i], body = t.slice(h.from, i + 1 < hits.length ? hits[i + 1].at : t.length).split(/;\s*(?:green|no alert) elsewhere/i)[0], codes = DN.filter((x) => new RegExp("\\b" + x[1] + "\\b", "i").test(body)).map((x) => x[0]);
      if (codes.length !== h.n || /\b(?:yellow|orange|red|possible|likely|expected)\b/i.test(body)) return null; out[h.lv] = (out[h.lv] || []).concat(codes); }
    return out; };
    /* wxareas:end */
    /* a road marked "closed" counts as blocked, as on the site (G.roadStatus in common.js) */
    if (RD && RD.routes) RD.routes.forEach((r) => { if (/^(closed|shut|block)$/i.test(r.status)) r.status = "blocked"; });
    /* roads that share another road's closed stretch are closed while that one is (G.roadShare in common.js) */
    if (RD && RD.routes && RS) (RS.closures || []).forEach((c) => { const by = (id) => RD.routes.find((r) => r.id === id), src = by(c.road), on = src && src.status === "blocked" && (src.note_en || "").includes(c.names) && Date.now() <= [...(src.note_en || "").matchAll(/\b(\d{1,2} [JFMASOND][a-z]{2})[a-z]* (\d{4})/g)].reduce((m, x) => Math.max(m, Date.parse(`${x[1]} ${x[2]} 23:59:59 GMT+0545`) || 0), Date.parse(c.until));
      c.also.map(by).forEach((r) => { if (r && on && r.status === "open") r.status = "blocked"; else if (r && !on && r.status === "blocked" && [c.part_en, c.later_en].some((x) => (r.note_en || "").startsWith(x))) r.status = "open"; }); });
    const dq = q.get("district"), d = dq && D.find((x) => x.id === dq || x.code === dq), where = d ? esc(T(d.ne, d.en)) : "";
    $("dn").innerHTML = svg(IC.pin, 15) + `<b>${where || T("सबै नेपाल", "All Nepal")}</b>`;
    if (d) $("badge").href = site + "old/?district=" + d.id;
    const now = Date.now(), ORD = Object.keys(SEV);
    const act = data.alerts.filter((a) => new Date(a.expires) > now && !a.supersededBy && a.msgType !== "Cancel" && !calm5(a) && (!d || !a.districts.length || a.districts.includes(d.code)) && (!hz || a.hazard === hz))
      .sort((x, y) => ORD.indexOf(x.severity) - ORD.indexOf(y.severity) || y.sent.localeCompare(x.sent));
    const today = np(now).toISOString().slice(0, 10), b5 = WX && WX.bulletin5, td = b5 && b5.days ? b5.days.find((x) => x.ad === today) : null;
    const LVT = { yellow: "yel", orange: "warn", red: "bad" }, LVC = { yellow: "#C79A00", orange: "#E07A1F", red: "#D43A3A" }, wxwarn = td && LVT[td.level] ? td : null;

    /* one status line: shown when nothing is in force, and above today's cards */
    const stat = (cls, col, icon, path, title, sub) => `<a class="st ${cls}" style="--k:${col}" ${out(path)}><span class="si">${svg(IC[icon], cls === "slim" ? 18 : 21)}</span><span class="sx"><b>${title}</b>${sub ? `<span class="ss">${sub}</span>` : ""}</span></a>`;
    const calm = T("यसको अर्थ खतरा छैन भन्ने होइन।", "This is not an all clear.");
    $("st").innerHTML = act.length ? (show === "today" ? stat("", (SEV[act[0].severity] || SEV.Unknown)[2], "warn", "alerts/", T(`${num(act.length)} सूचना जारी`, `${act.length} alert${act.length === 1 ? "" : "s"} active`), where) : "")
      : hz ? stat("slim", "#1E9E6A", "ok", "alerts/", T("यो प्रकोपको कुनै सूचना अहिले जारी छैन", "No notice for this hazard is active right now"), calm)
        : wxwarn ? stat("", LVC[td.level], "warn", "weather/", T("आज मौसमको सतर्कता छ", "There is a weather alert today"), "")
          : stat("slim", "#1E9E6A", "ok", "alerts/", T("अहिले कुनै आपत्कालीन सूचना जारी छैन", "No emergency alert is active right now"), calm);

    /* the alerts in force */
    $("ls").innerHTML = show === "today" ? "" : act.slice(0, MAX).map((a) => { const i = a.info[lang] || a.info.ne || a.info.en, s = SEV[a.severity] || SEV.Unknown, t = TR[a.trust];
      const st = (i.params || {})["gati:sourceTime"] || a.sent;
      return `<li class="it" style="--k:${s[2]}"><h3><a ${out("alerts/" + esc(a.identifier) + "/")}>${esc(headline(a))}</a></h3>
        <p class="m"><span class="chip">${T(s[0], s[1])}</span>${t ? `<span class="tr">${T(t[0], t[1])}</span>` : ""}</p>
        <p class="m"><span>${T("स्रोत", "Source")}: <a href="${esc(i.web)}" target="_blank" rel="noopener">${esc(String(i.senderName || "").split(" — ")[0].split(" · ")[0])}</a></span><span>${stamp(st)}</span></p></li>`; }).join("") +
      (act.length > MAX ? `<li class="more"><a ${out(d ? "old/?district=" + d.id : "alerts/")}>${T(`थप ${num(act.length - MAX)} सूचना हेर्नुहोस्`, `${act.length - MAX} more`)} →</a></li>` : "");

    /* today's cards, worded as on the home screen */
    if (!cards) return;
    const tile = (tone, icon, path, label, value, sub, foot) => `<a class="tile t-${tone}" ${out(path)}><span class="ti">${svg(IC[icon], 20)}</span><span class="tt"><span class="tl">${label}</span><b>${value}</b>${sub ? `<span class="ts">${sub}</span>` : ""}${foot ? `<span class="tf">${foot}</span>` : ""}</span></a>`;
    const tiles = [];
    if (RD && RD.as_of && RD.routes) { const old = now - Date.parse(RD.as_of) > 24 * 3600000, blocked = RD.routes.filter((r) => r.status === "blocked").length, oneway = RD.routes.filter((r) => r.status === "oneway").length;
      const nm = (r) => esc(String(T(r.name_ne, r.name_en) || "").split(":")[0]), hit = RD.routes.filter((r) => r.status === (blocked ? "blocked" : "oneway"));
      tiles.push(tile(blocked ? "bad" : oneway ? "warn" : old ? "mute" : "ok", "roads", "roads/", T("राजमार्ग", "Highways"),
        blocked ? T(`${num(blocked)} सडक बन्द`, `${blocked} road${blocked === 1 ? "" : "s"} closed`) : oneway ? T(`${num(oneway)} खण्ड एकतर्फी`, `${oneway} section${oneway === 1 ? "" : "s"} one-way`) : old ? T("जाँच्दा मुख्य सडक बन्द थिएन", "No main road was closed when checked") : T("मुख्य सडक बन्द छैन", "No main road closed"),
        hit.slice(0, 2).map(nm).join(", ") + (hit.length > 2 ? T(` र अरू ${num(hit.length - 2)}`, ` and ${hit.length - 2} more`) : ""), T(`नेपाल प्रहरीको सूची · ${sday(RD.as_of)}`, `Nepal Police lists · ${sday(RD.as_of)}`))); }
    if (b5 && b5.days) { const lab = T("मौसम सतर्कता", "Weather alert"), src = T(`आधिकारिक · ${when(b5.issued)}`, `Official · ${when(b5.issued)}`);
      /* the chosen district's own line from the day's bulletin (wxAreas above, as on the site) */
      const own = td ? wxAreas(td, D.map((x) => [x.code, x.en])) : null, ar = own || {}, lv = !d || !td ? "green" : own ? ["red", "orange", "yellow"].find((l) => (ar[l] || []).includes(d.code)) || "green" : (td.provinces || []).length ? (td.provinces.includes(d.code.slice(0, 4)) ? td.level : "green") : "unknown";
      const mine = !td || !d ? "" : lv === "unknown" ? T(`${where}को अवस्था मौसम पृष्ठमा हेर्नुहोस्`, `See the Weather page for ${where}`) : lv === "green" ? (td.level === "green" ? T(`${where} सहित सबै ७७ जिल्लामा सतर्कता छैन`, `None in ${where} or any other district`) : T(`${where}मा आज सतर्कता छैन`, `No alert for ${where} today`)) : `${where}: ${T(...wxSay(lv, td))}`;
      if (wxwarn) { const parts = ["red", "orange", "yellow"].map((l) => [l, ar[l] ? ar[l].length : 0]).filter((x) => x[1]).map(([l, n]) => T(`${num(n)} जिल्लामा ${wxSay(l, td)[0]}`, `${wxSay(l, td)[1]} in ${n} district${n === 1 ? "" : "s"}`));
        tiles.push(tile(LVT[td.level], "weather", "weather/", lab, parts.length ? parts.join(" · ") : T(...wxSay(td.level, td)), mine, src)); }
      else if (td) tiles.push(tile("ok", "weather", "weather/", lab, T("आज सतर्कता छैन", "No alert today"), mine || T("सबै ७७ जिल्लामा सतर्कता छैन", "No alert in any of the 77 districts"), src));
      else tiles.push(tile("mute", "weather", "weather/", lab, T("आजको बुलेटिन गतिमा छैन", "Gati does not hold today's bulletin"), T("मौसम विभागको साइटमा हेर्नुहोस्", "Check the weather department's site"), T(`आधिकारिक · ${sday(b5.issued)}`, `Official · ${sday(b5.issued)}`))); }
    /* Valley traffic is for the Valley: shown for all Nepal and for Kathmandu, Lalitpur and Bhaktapur */
    if (TF && TF.rush && (!d || ["kathmandu", "lalitpur", "bhaktapur"].includes(d.id))) { try { const s = rush(TF, now), src = TF.rush.src, sd = src && src.date ? src.date.split("-").map(Number) : null;
      const sdt = sd ? T(`${MN[sd[1] - 1]} ${num(sd[2])}`, `${sd[2]} ${ME[sd[1] - 1]}`) + (sd[0] !== np(now).getUTCFullYear() ? ", " + num(sd[0]) : "") : "";
      tiles.push(tile(s.k === "rush" ? "warn" : s.k === "calm" ? "ok" : "mute", "traffic", "traffic/", T("उपत्यकाको ट्राफिक · घडीअनुसार", "Valley traffic · by the clock"), esc(s.head), esc(s.sub), src ? esc(T(src.ne, src.en)) + (sdt ? " · " + sdt : "") : "")); } catch (e) { /* an unfamiliar file: no card */ } }
    $("td").innerHTML = (tiles.length && show === "all" && act.length ? `<p class="sec">${T("आजका मुख्य कुरा", "Today's key updates")}</p>` : "") + tiles.join("");
  }).catch(() => { $("st").innerHTML = ""; $("ls").innerHTML = `<li class="empty">${T("सूचना खुलेन।", "Could not load.")}</li>`; });
})();
