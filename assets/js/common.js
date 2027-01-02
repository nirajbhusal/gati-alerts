/* Gati shared shell: header, nav, disclaimer, footer, language toggle, helpers. */
(function () {
  const ROOT = document.body.dataset.root || "./";
  const PAGE = document.body.dataset.page;
  const saved = localStorage.getItem("gati-lang");
  const G = (window.Gati = { root: ROOT, lang: saved === "en" ? "en" : "ne", /* Nepali is the default for a first visit; a saved gati-lang wins */ listeners: [] });
  document.documentElement.lang = G.lang;
  /* country:begin (written by scripts/country.py from data/country.json; edit that file, not this block) */
  G.country = {"code":"NP","name":{"ne":"नेपाल","en":"Nepal"},"project":{"name":{"ne":"गति","en":"Gati"},"identifierPrefix":"np.gati"},"site":"https://gatialerts.com/","repository":"nirajbhusal/gati-alerts","languages":{"primary":"ne","secondary":"en","regional":["mai","bho","new","the","taj"]},"timezone":{"name":"Asia/Kathmandu","offsetMinutes":345,"label":"NPT"},"map":{"bounds":[[26.3,80.0],[30.48,88.2]],"maxBounds":[[25.5,79],[31.2,89]],"center":[28.2,84.1],"zoom":6},"adminLevels":{"district":{"geocode":"NP-DISTRICT","file":"data/districts.json","geometry":"data/districts.geojson"}},"helplines":[{"number":"100","ne":"प्रहरी","en":"Police"},{"number":"101","ne":"दमकल","en":"Fire"},{"number":"102","ne":"एम्बुलेन्स","en":"Ambulance"},{"number":"1234","ne":"विपद्","en":"Disaster"}],"law":{"ne":"विपद् जोखिम न्यूनीकरण तथा व्यवस्थापन ऐन, २०७४","en":"Disaster Risk Reduction and Management Act 2074 (2017)"},"channels":{"telegram":"https://t.me/gatialerts"},"sources":"data/sources.json"};
  /* country:end */
  /* Derived from the country facts: time zone offset, and the helpline links used in the footer and on pages. */
  G.tzMs = G.country.timezone.offsetMinutes * 60000;
  G.tzIso = ((m) => (m < 0 ? "-" : "+") + String(Math.floor(Math.abs(m) / 60)).padStart(2, "0") + ":" + String(Math.abs(m) % 60).padStart(2, "0"))(G.country.timezone.offsetMinutes);
  G.helplinesHtml = (short) => G.country.helplines.map((h) => `<a href="tel:${h.number}">${short ? h.number : `<span class="ne-only">${h.ne} ${h.number.replace(/[0-9]/g, (d) => "०१२३४५६७८९"[d])}</span><span class="en-only">${h.en} ${h.number}</span>`}</a>`).join("");
  /* Pages mark a helpline block with data-helplines ("short" = numbers only); the static links inside are the no-script fallback. */
  document.querySelectorAll("[data-helplines]").forEach((el) => { el.innerHTML = G.helplinesHtml(el.dataset.helplines === "short"); });
  /* Agency names, defined first so every page script (Today card included) can use them, even on cached loads */
  const BAG = { "hydrology.gov.np": "DHM", "dhm.gov.np": "DHM", "ndrrma.gov.np": "NDRRMA", "neoc.moha.gov.np": "NEOC", "nepalpolice.gov.np": ["नेपाल प्रहरी", "Nepal Police"], "bipadportal.gov.np": "BIPAD", "seismonepal.gov.np": "NSC", "earthquake.usgs.gov": "USGS", "nirajbhusal.github.io": ["गति (प्रमाणित)", "Gati (verified)"], "gatialerts.com": ["गति", "Gati"], "mofa.gov.np": ["परराष्ट्र मन्त्रालय", "MoFA"] };
  G.agencyOf = (a) => { const v = BAG[a.sender] || a.sender; return Array.isArray(v) ? (G.lang === "ne" ? v[0] : v[1]) : v; };
  /* Lists and cards show the short agency name once, as a label; the full name stays on the alert's own page and in
     Details. A headline that starts with that same short name ("DHM: …") drops the repeat. */
  G.agencyFull = (i) => String((i && i.senderName) || "").split(" — ")[0].split(" · ")[0];
  /* DHM's five-day bulletin speaks in map colours ("yellow (be updated)"). For the public the same notice is said in
     plain words: what may happen, where, on which days, and, from the middle level up, whether to be prepared or act. Only the
     wording of the headline changes; the notice, its colour and DHM's own text stay in the details. An unfamiliar
     headline is shown as it is. */
  const WXCOL = { ne: [["पहेँलो", "अद्यावधिक रहनुहोस्", "हुन सक्छ", ""], ["सुन्तले", "तयार रहनुहोस्", "हुने सम्भावना बढी छ", "तयार रहनुहोस्"], ["रातो", "प्रतिकार्य गर्नुहोस्", "हुँदै छ", "तुरुन्त सुरक्षित हुनुहोस्"]],
    en: [["yellow", "be updated", "possible", ""], ["orange", "be prepared", "likely", "be prepared"], ["red", "take action", "expected", "act now to stay safe"]] };
  const wxPlain = (a, i, h) => { if (!/dhm-5day-bulletin/.test(a.identifier || "") || i.headline0) return null; const ne = /[ऀ-ॿ]/.test(h), d = String(i.description || ""), cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
    if (ne) { if (/देशभर कुनै मौसम (चेतावनी|सतर्कता) छैन/.test(h)) return h.replace(/\s*\(हरियो\)/, "").replace("पाँचै दिन ", "").replace(/चेतावनी/g, "सतर्कता") + "।";
      const hz = /हिमपात/.test(d) ? "हिमपात" : /वर्षा/.test(d) ? "भारी वर्षा" : /हावाहुरी|आँधी/.test(d) ? "हावाहुरी" : "मौसम खराब";
      for (const c of WXCOL.ne) { const m = h.match(new RegExp("^(.*?)\\s+(मा|सम्म)\\s+(.*?)\\s*भाग\\s+" + c[0] + "\\s*\\([^)]*\\),?\\s*(.*)$")); if (m) return `${m[1]} ${m[2]} ${m[3]} भागमा ${hz} ${c[2]}${c[3] ? "; " + c[3] : ""}।${m[4] ? " " + m[4].replace(/चेतावनी छैन$/, "मौसम सतर्कता छैन") + "।" : ""}`; }   /* "… मा" for named days, "… देखि … सम्म" for a run of days */
      return null; }
    if (/no (weather )?(?:warning|alert) anywhere|no (?:warning|alert) .* (all|five) /i.test(h) && !/yellow|orange|red/i.test(h)) return cap(h.replace(/\s*\(green\)/i, "")) + ".";
    const hz = /snow/i.test(d) ? "Snow" : /rain/i.test(d) ? "Heavy rain" : /wind|storm/i.test(d) ? "Strong wind" : "Bad weather";
    for (const c of WXCOL.en) { const m = h.match(new RegExp("^(.*?)\\s+" + c[0] + "\\s*\\([^)]*\\)\\s+(on|from)\\s+(.*?)(?:;\\s*(.*))?$", "i")); if (m) return `${hz} ${c[2]} in ${m[1]} ${m[2].toLowerCase()} ${m[3]}${c[3] ? "; " + c[3] : ""}.${m[4] ? " " + cap(m[4]).replace(/^No (?:warning|alert)/, "No weather alert") + "." : ""}`; }
    return null; };
  /* Any other wording of the bulletin (a headline wxPlain does not know, a day's line, the long text): the map colour
     words are taken out and the plain words put in their place, so no page says "yellow (be updated)". The colour itself
     is shown by the design: the chip, the card's edge, the map. Hazard words (fog, snow) and every name and date stay. */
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
  G.wxWords = (t) => { const s0 = String(t == null ? "" : t); let s = s0; if (!s) return s; const ne = /[ऀ-ॿ]/.test(s);
    for (const [re, to] of WXW[ne ? "ne" : "en"]) s = s.replace(re, to);
    return s === s0 ? s0 : s.replace(/\s{2,}/g, " ").replace(/\s+([,;:.।])/g, "$1").replace(/(^|[.।]\s+)([a-z])/g, (m, a, c) => a + c.toUpperCase()); };
  /* Which districts a day of the five-day bulletin names, by level: { orange: ["NP0701", …], yellow: […] }. {} on a day with
     no alert. The daily file lists them only in its English line ("10 districts orange (be prepared): Bajhang, …"), so they
     are read from there, and counted against the number the line itself gives. null when the line does not say, or does not
     add up: a page then points to the bulletin and never says "no alert". This is the one rule for every page: weather.json
     gets each day's "areas" here as it loads, or "areasNA" when they can't be read. The widget (embed.js) holds the same
     lines, since it loads no other script; scripts/tests/wxareas.test.mjs keeps the two alike and reads the real file. */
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
  G.WXDN = "0101 Taplejung,0102 Panchthar,0103 Ilam,0104 Jhapa,0105 Morang,0106 Sunsari,0107 Dhankuta,0108 Terhathum,0109 Sankhuwasabha,0110 Bhojpur,0111 Solukhumbu,0112 Khotang,0113 Okhaldhunga,0114 Udayapur; 0215 Saptari,0216 Siraha,0217 Dhanusha,0218 Mahottari,0219 Sarlahi,0232 Rautahat,0233 Bara,0234 Parsa; 0320 Sindhuli,0321 Ramechhap,0322 Dolakha,0323 Sindhupalchok,0324 Kavrepalanchok,0325 Lalitpur,0326 Bhaktapur,0327 Kathmandu,0328 Nuwakot,0329 Rasuwa,0330 Dhading,0331 Makwanpur,0335 Chitwan; 0436 Gorkha,0437 Lamjung,0438 Manang,0439 Kaski,0440 Tanahu,0441 Syangja,0442 Parbat,0443 Baglung,0444 Myagdi,0445 Mustang,0447 Nawalparasi East; 0546 Palpa,0547 Nawalparasi West,0548 Rupandehi,0549 Kapilbastu,0550 Arghakhanchi,0551 Gulmi,0552 Rukum East,0554 Rolpa,0555 Pyuthan,0556 Dang,0557 Banke,0558 Bardiya; 0652 Rukum West,0653 Salyan,0659 Surkhet,0660 Jajarkot,0661 Dailekh,0662 Dolpa,0663 Jumla,0664 Kalikot,0665 Mugu,0666 Humla; 0767 Bajhang,0768 Bajura,0769 Achham,0770 Doti,0771 Kailali,0772 Kanchanpur,0773 Dadeldhura,0774 Baitadi,0775 Darchula".split(/[,;] ?/).map((x) => ["NP" + x.slice(0, 4), x.slice(5)]);
  G.wxAreas = (d) => wxAreas(d, G.WXDN);
  const wxDays = (b) => { for (const d of (b && b.days) || []) { if (!d || d.level === "green" || (d.provinces || []).length) continue; const a = G.wxAreas(d); if (a) d.areas = a; else { delete d.areas; d.areasNA = true; } } };
  /* the same, for the two files as pages load them: every line of the five-day bulletin in weather.json, and the headline,
     long text, area line and short summary of its notice in alerts.json. The headline as published stays in headline0. */
  const wxDeep = (o) => { if (!o || typeof o !== "object") return; for (const k of Object.keys(o)) { const v = o[k]; if (typeof v === "string") { if (!/^(?:id|url|url_map|level|issued|posted|trust|ad|bs|hazard)$/.test(k) && !/^https?:/.test(v)) o[k] = G.wxWords(v); } else wxDeep(v); } };
  const wxFile = (p, d) => { try {
    if (p === "data/weather.json" && d) { wxDays(d.bulletin5); wxDeep(d.bulletin5); for (const k of ["advisory_ne", "advisory_en", "note_ne", "note_en"]) if (typeof d[k] === "string") d[k] = G.wxWords(d[k]); }
    if (p === "data/alerts.json" && d && d.alerts) for (const a of d.alerts) { if (!/dhm-5day-bulletin|dhm-weather-\d/.test(a.identifier || "")) continue;
      for (const l of ["ne", "en"]) { const i = (a.info || {})[l]; if (!i) continue;
        if (i.headline && !i.headline0) { const h = String(i.headline), m = h.match(/^[A-Z]{2,8}:\s*/), bare = m ? h.slice(m[0].length) : h, px = wxPlain(a, i, bare) || G.wxWords(bare); i.headline0 = h; i.headline = (m ? m[0] : "") + px; }
        for (const k of ["description", "instruction"]) if (i[k]) i[k] = G.wxWords(i[k]);
        if (i.params && i.params["gati:summary160"]) i.params["gati:summary160"] = G.wxWords(i.params["gati:summary160"]);
        for (const ar of i.areas || []) if (ar && ar.desc) ar.desc = G.wxWords(ar.desc); }
      for (const ar of a.areas || []) for (const l of ["ne", "en"]) if (ar && typeof ar[l] === "string") ar[l] = G.wxWords(ar[l]); }
  } catch (e) {} return d; };
  /* DHM's five-day bulletin on a day it shows no warning anywhere is a forecast, not an alert in force: it stays in the
     alert list and the feed, but the homepage's top card, its alert count and the Nepal Now count leave it out */
  G.calm5 = (a) => { if (!/dhm-5day-bulletin/.test((a && a.identifier) || "")) return false; const ne = (a.info || {}).ne || {}, h = String(ne.headline0 || ne.headline || "");
    return /देशभर कुनै मौसम (चेतावनी|सतर्कता) छैन/.test(h) && !/पहेँलो|सुन्तले|सुन्तला|रातो/.test(h); };
  G.headline = (a, i) => { const h0 = String((i && i.headline) || ""), s0 = String(G.agencyOf(a) || ""), bare = /^[A-Z]{2,8}$/.test(s0) && h0.indexOf(s0 + ":") === 0 ? h0.slice(s0.length + 1).trim() : h0, px = i ? wxPlain(a, i, bare) : null; if (px) return px;
    if (/dhm-5day-bulletin/.test((a && a.identifier) || "")) return G.wxWords(bare);
    const h = String((i && i.headline) || ""), s = String(G.agencyOf(a) || ""); return /^[A-Z]{2,8}$/.test(s) && h.indexOf(s + ":") === 0 ? h.slice(s.length + 1).trim().replace(/^[a-z]/, (c) => c.toUpperCase()) : h; };
  G.srcLabel = (a, i) => `<abbr class="srcl" title="${String(G.agencyFull(i)).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]))}">${String(G.agencyOf(a)).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]))}</abbr>`;
  /* Display preferences, kept in this browser only. */
  const pref = (k, d) => { try { return localStorage.getItem(k) || d; } catch (e) { return d; } };
  /* Numerals follow the language (Nepali: Devanagari, English: Western). The old gati-num override is dropped. */
  G.numPref = ""; try { localStorage.removeItem("gati-num"); } catch (e) {}
  G.cal = pref("gati-cal", "ad");              // "ad" or "bs"
  /* Themes: paper (default), light, dark, system ("system" follows the device). */
  /* Paper is the default for first-time visitors; a saved choice always wins (retired crimson maps to light). */
  G.THEMES = [["paper", "कागज", "Paper"], ["light", "उज्यालो", "Light"], ["dark", "अँध्यारो", "Dark"], ["system", "स्वतः", "Auto"]];
  G.themePref = pref("gati-theme-pref", pref("gati-theme", "paper"));
  if (!G.THEMES.some((t) => t[0] === G.themePref)) G.themePref = "light";
  const mq = matchMedia("(prefers-color-scheme: dark)");
  const applyTheme = () => { G.theme = G.themePref === "system" ? (mq.matches ? "dark" : "light") : G.themePref; document.documentElement.dataset.theme = G.theme; };
  applyTheme(); mq.addEventListener && mq.addEventListener("change", () => G.themePref === "system" && applyTheme());

  /* Item 18: desktop nav; Map, Rivers and Roads are sections of the dashboard. */
  const NAV = [
    ["alerts", "alerts/", "सूचना", "Alerts"],
    ["map", "map/", "नेपाल अहिले", "Nepal Now"],
    ["weather", "weather/", "मौसम र हावा", "Weather & air"],
    ["roads", "roads/", "सडक", "Roads"],
    ["route", "route/", "मार्ग जाँच", "Route check"],
    ["contacts", "contacts/", "आपतकालीन नम्बर", "Emergency numbers"],
    ["ask", "ask/", "सोध्नुहोस्", "Ask"],
  ];
  /* "More" menu (desktop). Pages in the same area also link to each other through the strip under the header (AREAS). */
  const MORE = [
    ["stories", "feed/", "फिड", "Feed"],
    ["rivers", "rivers/", "नदी", "Rivers"],
    ["earthquakes", "earthquakes/", "भूकम्प", "Earthquakes"],
    ["lightning", "lightning/", "चट्याङ", "Lightning"],
    ["numbers", "numbers/", "नेपाल अङ्कमा", "Nepal in numbers"],
    ["replay", "replay/", "समय घुमाउनुहोस्", "Time slider"],
    ["data-stories", "data-stories/", "डेटा कथा", "Data stories"],
    ["trek", "trek/", "पदमार्ग", "Trekking"],
    ["flights", "flights/", "उडान", "Flights"],
    ["traffic", "traffic/", "उपत्यकाको ट्राफिक", "Valley traffic"],
    ["health", "health/", "अस्पताल बेड र ब्लड बैंक", "Hospital beds & blood"],
    ["power", "power/", "बिजुली कटौती", "Power cuts"],
    ["safety", "safety/", "के गर्ने", "What to do"],
    ["sources", "sources/", "स्रोत", "Sources"],
    ["log", "log/", "परिवर्तन लग", "Change log"],
    ["about", "about/", "बारेमा", "About"],
  ];
  /* Areas: pages that belong together. Used for the phone menu groups, the bottom bar highlight and the strip of sibling links. */
  const AREAS = [
    ["alerts", "सूचना", "Alerts", [["alerts", "alerts/", "सबै सूचना", "All alerts"], ["stories", "feed/", "फिड", "Feed"], ["notifications", "notifications/", "मेरा लागि", "For me"], ["affected", "affected/", "के म प्रभावित छु?", "Am I affected?"], ["map", "map/", "नेपाल अहिले", "Nepal Now"], ["power", "power/", "बिजुली कटौती", "Power cuts"]]],
    ["hazards", "मौसम र जोखिम", "Hazards", [["weather", "weather/", "मौसम र हावा", "Weather & air"], ["rivers", "rivers/", "नदी", "Rivers"], ["earthquakes", "earthquakes/", "भूकम्प", "Earthquakes"], ["lightning", "lightning/", "चट्याङ", "Lightning"]]],
    ["explore", "हेर्नुहोस् र बुझ्नुहोस्", "Explore", [["numbers", "numbers/", "नेपाल अङ्कमा", "Nepal in numbers"], ["replay", "replay/", "समय घुमाउनुहोस्", "Time slider"], ["data-stories", "data-stories/", "डेटा कथा", "Data stories"], ["quake-size", "quake-size/", "भूकम्प कति ठूलो?", "How big is that quake?"]]],
    ["travel", "यात्रा", "Travel", [["travel", "travel/", "नेपाल घुम्दा", "Travelling in Nepal"], ["roads", "roads/", "सडक", "Roads"], ["route", "route/", "मार्ग जाँच", "Route check"], ["traffic", "traffic/", "उपत्यकाको ट्राफिक", "Valley traffic"], ["flights", "flights/", "उडान", "Flights"], ["trek", "trek/", "पदमार्ग", "Trekking"]]],
    ["help", "सहायता", "Help", [["contacts", "contacts/", "आपतकालीन नम्बर", "Emergency numbers"], ["health", "health/", "अस्पताल बेड र ब्लड बैंक", "Hospital beds & blood"], ["safety", "safety/", "के गर्ने", "What to do"]]],
    ["reports", "नागरिक रिपोर्ट", "Reports", [["report", "report/", "नागरिक रिपोर्ट", "Citizen reports"]]],
    ["about", "बारेमा र थप", "About and more", [["about", "about/", "बारेमा", "About"], ["impact", "impact/", "प्रभाव", "Impact"], ["get-involved", "get-involved/", "सहभागी हुनुहोस्", "Get involved"], ["sources", "sources/", "स्रोत", "Sources"], ["api", "api/", "खुला डेटा (API)", "Open data (API)"], ["log", "log/", "परिवर्तन लग", "Change log"], ["privacy", "privacy/", "गोपनीयता", "Privacy"], ["account", "account/", "खाता", "Account"], ["lite", "lite/", "गति Lite", "Gati Lite"], ["contact", "contact/", "सम्पर्क", "Contact"]]],
  ];
  const DSHORT = { about: "About" };   /* shorter English group names for the desktop menu */
  const areaOf = (id) => AREAS.find((a) => a[3].some((x) => x[0] === id));
  /* shorter English labels for the desktop menu row only */
  const SHORT = { travel: "Travel", fuel: "Fuel", notifications: "Notifications", trek: "Trekking", air: "Air", route: "Route", weather: "Weather", contacts: "Emergency", health: "Beds & blood", safety: "Safety", log: "Changes" };
  /* A link to "page/#section": the header and late-drawn parts move the page after the browser has jumped, so go to the section again once things settle. A "#k=v" address is page state, not a section. */
  (function () { const land = () => { const h = decodeURIComponent(location.hash.slice(1)); if (!h || /[=&]/.test(h)) return; const el = document.getElementById(h); if (!el) return; if (el.tagName === "DETAILS") el.open = true; const d = el.closest("details"); if (d) d.open = true; el.scrollIntoView({ block: "start" }); };
    addEventListener("load", () => { setTimeout(land, 60); setTimeout(land, 700); }); addEventListener("hashchange", land); })();
  G.PAGES = [...NAV, ...MORE, ["notifications", "notifications/", "सूचना र नोटिफिकेसन", "Alerts & notifications"], ["affected", "affected/", "के म प्रभावित छु?", "Am I affected?"], ["privacy", "privacy/", "गोपनीयता", "Privacy"], ["report", "report/", "नागरिक रिपोर्ट", "Citizen reports"], ["account", "account/", "खाता", "Account"], ["api", "api/", "खुला डेटा (API)", "Open data (API)"], ["impact", "impact/", "प्रभाव", "Impact"], ["get-involved", "get-involved/", "सहभागी हुनुहोस्", "Get involved"], ["lite", "lite/", "गति Lite", "Gati Lite"], ["quake-size", "quake-size/", "भूकम्प कति ठूलो?", "How big is that quake?"]];
  /* Mobile bottom bar */
  /* Mobile bottom bar: Home, Alerts, Route, Feed, Map, Hazards. Line icons (24px, 1.8 stroke). */
  /* The phone's bottom tab bar: the five places people open most. Icons come from the menu set (MI) below. */
  const TABS = [["home", "./", "गृह", "Home"], ["weather", "weather/", "मौसम", "Weather"], ["roads", "roads/", "सडक", "Roads"], ["stories", "feed/", "फिड", "Feed"], ["affected", "affected/", "मेरो ठाउँ", "My area"]];
  /* Menu line icons: one set, 24 grid, 1.8 stroke, round caps (same as the tab bar) */
  const MI = {
    notifications: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/><circle cx="18" cy="5.5" r="2.5"/>',
    home: '<path d="M3.5 10.5 12 4l8.5 6.5"/><path d="M5.5 9v10.5h13V9"/><path d="M10 19.5v-5.5h4v5.5"/>',
    alerts: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
    stories: '<rect x="5" y="6" width="14" height="14.5" rx="2.5"/><path d="M8 3.5h8"/><path d="m10.5 10.5 4 2.75-4 2.75z"/>',
    affected: '<circle cx="12" cy="10" r="3"/><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/>',
    map: '<path d="M9 4.5 3.5 6.5v13L9 17.5l6 2 5.5-2v-13L15 6.5z"/><path d="M9 4.5v13M15 6.5v13"/>',
    reports: '<path d="M4.5 5.5h15v10h-8l-4.5 4v-4h-2.5z"/><path d="M8.5 9.5h7M8.5 12.5h4.5"/>',
    weather: '<path d="M7 18.5h10a4 4 0 0 0 .4-8 5.5 5.5 0 0 0-10.6 1.6A3.2 3.2 0 0 0 7 18.5z"/>',
    air: '<path d="M3.5 9h11a2.5 2.5 0 1 0-2.5-2.5"/><path d="M3.5 13h15a2.5 2.5 0 1 1-2.5 2.5"/><path d="M3.5 17h6"/>',
    rivers: '<path d="M3 8c2 0 2-1.5 4.5-1.5S9.5 8 12 8s2.5-1.5 4.5-1.5S19 8 21 8"/><path d="M3 13c2 0 2-1.5 4.5-1.5S9.5 13 12 13s2.5-1.5 4.5-1.5S19 13 21 13"/><path d="M3 18c2 0 2-1.5 4.5-1.5S9.5 18 12 18s2.5-1.5 4.5-1.5S19 18 21 18"/>',
    earthquakes: '<path d="M2.5 12h4l2-5 3.5 11 3-8 1.5 2h5"/>',
    lightning: '<path d="M7 15.5a4.5 4.5 0 0 1 .6-8.96A5.5 5.5 0 0 1 18.2 8a3.8 3.8 0 0 1-.7 7.5"/><path d="m12.5 11-2.5 4.5h3.5l-2 4.5"/>',
    numbers: '<rect x="3.5" y="4.5" width="7" height="7" rx="1.8"/><rect x="13.5" y="4.5" width="7" height="7" rx="1.8"/><rect x="3.5" y="14.5" width="7" height="5" rx="1.8"/><rect x="13.5" y="14.5" width="7" height="5" rx="1.8"/>',
    replay: '<path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 4.5v4h4"/><path d="M12 8v4.5l3 1.8"/>',
    "data-stories": '<path d="M4 19.5h16"/><path d="M7 16v-5M12 16V6M17 16V9"/>',
    "quake-size": '<circle cx="6.5" cy="16" r="2.5"/><circle cx="15" cy="11" r="6.5"/>',
    roads: '<path d="M8 3.5 5 20.5M16 3.5l3 17"/><path d="M12 5v2.5M12 11v2.5M12 17v2.5"/>',
    traffic: '<rect x="7" y="2" width="10" height="17" rx="2.6"/><circle cx="12" cy="6.2" r="1.45" fill="currentColor" stroke="none"/><circle cx="12" cy="10.5" r="1.45" fill="currentColor" stroke="none"/><circle cx="12" cy="14.8" r="1.45" fill="currentColor" stroke="none"/><path d="M12 19v3M7 6.2H4.4M7 10.5H4.4M17 6.2h2.6M17 10.5h2.6"/>',
    route: '<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h7.5a3 3 0 0 0 0-6h-7a3 3 0 0 1 0-6H16"/>',
    trek: '<path d="m3 19.5 6.5-11 4 6 2.5-3.5 5 8.5z"/><path d="m8 11 1.5 1.5L11 11"/>',
    travel: '<circle cx="12" cy="12" r="8.5"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
    health: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8v8M8 12h8"/>',
    power: '<path d="M13 2.5 5.5 13.5H11l-1 8 7.5-11.5H12z"/>',
    fuel: '<path d="M5 20.5V5.5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v15"/><path d="M4 20.5h12M7.5 7.5h5v4h-5z"/><path d="M15 10h2a1.5 1.5 0 0 1 1.5 1.5V17a1.5 1.5 0 0 0 3 0V9l-3-3"/>',
    contacts: '<path d="M6.5 3.5h3l1.5 4.5-2 1.5a11 11 0 0 0 5.5 5.5l1.5-2 4.5 1.5v3a2 2 0 0 1-2 2A16 16 0 0 1 4.5 5.5a2 2 0 0 1 2-2z"/>',
    safety: '<path d="M12 3.5 5 6v5.5c0 4.3 3 7.6 7 9 4-1.4 7-4.7 7-9V6z"/><path d="m9 12 2 2 4-4"/>',
    patro: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/><path d="M7.5 13h1M11.5 13h1M15.5 13h1M7.5 16.5h1M11.5 16.5h1"/>',
    ask: '<path d="M4.5 6.5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H10l-4.5 3.5v-3.5h0a1 1 0 0 1-1-1z"/><path d="M10 9.2a2 2 0 1 1 2.8 1.8c-.5.3-.8.7-.8 1.2"/><path d="M12 14.3h0"/>',
    report: '<path d="M12 4v10M7.5 9.5 12 14l4.5-4.5"/><path d="M4.5 16.5v3h15v-3"/>',
    lite: '<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 17.5h2"/>',
    about: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.8h0"/>',
    impact: '<path d="M4 19.5h16"/><path d="M6.5 16v-4M11 16V8M15.500 16v-6M20 16V5"/>',
    "get-involved": '<circle cx="9" cy="8.5" r="3"/><path d="M3.500 19c.8-3.200 3-4.800 5.500-4.800s4.700 1.600 5.500 4.800"/><path d="M17.500 8v6M14.500 11h6"/>',
    sources: '<path d="M9.5 14.5a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14.5 9.5a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    api: '<path d="m8.5 7.5-4.5 4.5 4.5 4.5M15.5 7.5l4.5 4.5-4.5 4.5"/>',
    log: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    contact: '<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="m4 7 8 6 8-6"/>',
    me: '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c1.2-3.6 4-5.5 7-5.5s5.8 1.9 7 5.5"/>',
    account: '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c1.2-3.6 4-5.5 7-5.5s5.8 1.9 7 5.5"/><path d="M16.5 7.5h4M18.5 5.5v4"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    chev: '<path d="m9.5 6 6 6-6 6"/>',
  };
  const MIC = (id, w = 20) => `<svg class="mic mic-${id}" viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${MI[id] || MI.about}</svg>`;
  G.MIC = MIC;
  const b = (ne, en) => `<span class="ne-only">${ne}</span><span class="en-only">${en}</span>`;
  G.b = b;
  /* Phone menu: every page grouped by purpose, Home as a full row, current page highlighted. Desktop keeps the inline row + More. */
  const GRP = AREAS.map(([, ne, en, it]) => [ne, en, it]);
  const mgroups = `<div class="mgroups"><a class="mghome" href="${ROOT}./"${PAGE === "welcome" ? ' aria-current="page"' : ""}>${b("गृहपृष्ठ", "Home")}</a>${GRP.map(([ne, en, it]) => `<div class="mg"><p class="mgh">${b(ne, en)}</p><div class="mgl">${it.map(([id, href, n, e]) => `<a href="${ROOT}${href}"${id === PAGE ? ' aria-current="page"' : ""}>${b(n, e)}</a>`).join("")}</div></div>`).join("")}</div>`;
  const header = document.createElement("header");
  header.className = "top";
  /* सोध्नुहोस् with a joiner after ध्, so every font draws the half ध beside न and not one stacked letter, which is hard to read in a small label */
  const ASKNE = "सोध्\u200dनुहोस्";
  header.innerHTML = `<a class="skip" href="#main">${b("मुख्य भागमा जानुहोस्", "Skip to content")}</a>
  <div class="bar">
    <div class="hl">
    <button class="menubtn" type="button" aria-expanded="false" aria-controls="mainnav" aria-label="मेनु / Menu">☰</button>
    <button class="langbtn" type="button" id="langbtn" aria-haspopup="menu" aria-expanded="false" aria-label="भाषा · Language"><span class="lglobe" aria-hidden="true">🌐</span><span class="lfull">${b("नेपाली", "English")}</span><span class="lcar" aria-hidden="true">▾</span></button>
    </div>
    <a class="brand" href="${ROOT}" aria-label="गति Gati"><span class="logo logo-l lgw" aria-hidden="true"><img class="lgb" src="${ROOT}assets/img/brand/logo-h-base.png" alt="" width="88" height="40"><img class="lga a1" src="${ROOT}assets/img/brand/logo-h-arc1.png" alt="" width="88" height="40"><img class="lga a2" src="${ROOT}assets/img/brand/logo-h-arc2.png" alt="" width="88" height="40"><img class="lga a3" src="${ROOT}assets/img/brand/logo-h-arc3.png" alt="" width="88" height="40"></span><span class="logo logo-d lgw" aria-hidden="true"><img class="lgb" src="${ROOT}assets/img/brand/logo-h-white-base.png" alt="" width="88" height="40"><img class="lga a1" src="${ROOT}assets/img/brand/logo-h-white-arc1.png" alt="" width="88" height="40"><img class="lga a2" src="${ROOT}assets/img/brand/logo-h-white-arc2.png" alt="" width="88" height="40"><img class="lga a3" src="${ROOT}assets/img/brand/logo-h-white-arc3.png" alt="" width="88" height="40"></span><small class="tagline">${b("सही सूचना, सही समयमा ।", "The right alert, right on time.")}</small></a>
    <div class="hr">
    <a class="askbtn" href="${ROOT}ask/" data-ask${PAGE === "ask" ? ' aria-current="page"' : ""}>${MIC("ask", 20)}${b(ASKNE, "Ask")}</a>
    <button class="mebtn srchbtn" type="button" id="srchbtn" aria-haspopup="dialog" aria-label="खोज्नुहोस् / Search (/)" title="खोज्नुहोस् / Search (/)"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg></button>
    <a class="mebtn bellbtn" id="bellbtn" href="${ROOT}notifications/" aria-label="सूचना र नोटिफिकेसन / Alerts & notifications" title="सूचना र नोटिफिकेसन / Alerts & notifications"${PAGE === "notifications" ? ' aria-current="page"' : ""}><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/></svg><i class="bdot" hidden></i></a>
    <a class="mebtn profbtn" id="profbtn" href="${ROOT}me/" aria-label="प्रोफाइल र सेटिङ / Profile & Settings" title="प्रोफाइल र सेटिङ / Profile & Settings"${PAGE === "me" ? ' aria-current="page"' : ""}><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c1.2-3.6 4-5.5 7-5.5s5.8 1.9 7 5.5"/></svg></a>
    </div>
  </div>
  <nav class="main" id="mainnav" aria-label="Main"><div class="navtop"><a class="navtopbtn" href="${ROOT}me/"${PAGE === "me" ? ' aria-current="page"' : ""}>👤 ${b("प्रोफाइल र सेटिङ", "Profile & Settings")}</a></div>${mgroups}<a class="navhome" href="${ROOT}" aria-label="गृहपृष्ठ / Home" title="गृहपृष्ठ / Home"${PAGE === "home" ? ' aria-current="page"' : ""}><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5"/></svg></a>${AREAS.map(([aid, ne, en, it]) => { const cur = it.some((x) => x[0] === PAGE); return it.length < 2 ? `<a href="${ROOT}${it[0][1]}"${cur ? ' aria-current="page"' : ""}>${MIC(it[0][0], 18)}${b(it[0][2], it[0][3])}</a>` : `<div class="more" data-area="${aid}"><button type="button" class="morebtn" aria-expanded="false" aria-haspopup="true"${cur ? ' aria-current="page"' : ""}>${MIC(it[0][0], 18)}${b(ne, DSHORT[aid] || en)} <span class="mcar" aria-hidden="true">▾</span></button><div class="moremenu" role="menu" hidden>${it.map(([id, href, n, e]) => `<a role="menuitem" data-id="${id}" href="${ROOT}${href}"${id === PAGE ? ' aria-current="page"' : ""}>${MIC(id, 18)}${b(n, e)}</a>`).join("")}</div></div>`; }).join("")}<a class="mebtn navme" id="mebtn" href="${ROOT}me/" aria-label="प्रोफाइल र सेटिङ / Profile & Settings"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c1.2-3.6 4-5.5 7-5.5s5.8 1.9 7 5.5"/></svg><span>${b("प्रोफाइल र सेटिङ", "Profile & Settings")}</span></a></nav>`;
  /* Phone menu drawer: a fixed sheet over the page (no layout shift), Ask Gati card on top, grouped icon rows, Profile & Settings at the bottom */
  const cur = (id) => (id === PAGE || (id === "home" && PAGE === "welcome") ? ' aria-current="page"' : "");
  const mrow = ([id, href, n, e]) => `<a class="mrow" href="${ROOT}${href}"${cur(id)}><span class="mri">${MIC(id, 22)}</span><span class="mrl">${b(n, e)}</span></a>`;
  const drawer = document.createElement("div");
  drawer.className = "mdrawer"; drawer.id = "mdrawer"; drawer.setAttribute("role", "dialog"); drawer.setAttribute("aria-modal", "true"); drawer.setAttribute("aria-label", "मेनु / Menu"); drawer.hidden = true;
  drawer.innerHTML = `<div class="mdscrim" data-close></div><div class="mdsheet" tabindex="-1">
    <div class="mdtop"><span class="mdtitle">${b("मेनु", "Menu")}</span><button type="button" class="mdx" data-close aria-label="बन्द गर्नुहोस् / Close">${MIC("close", 22)}</button></div>
    <div class="mdscroll">
      <a class="mdask" href="${ROOT}ask/"${cur("ask")}><span class="mdaski">${MIC("ask", 26)}</span><span class="mdaskt"><b>${b("गतिलाई सोध्नुहोस्", "Ask Gati")}</b><small>${b("आधिकारिक स्रोतबाट मात्र जवाफ", "Answers from official sources only")}</small></span>${MIC("chev", 18)}</a>
      <nav aria-label="पृष्ठहरू / Pages">${mrow(["home", "./", "गृहपृष्ठ", "Home"])}${mrow(["route", "route/", "मार्ग जाँच", "Route check"])}
      ${GRP.map(([ne, en, it]) => `<section class="mdg"><h2 class="mdh">${b(ne, en)}</h2>${it.filter((x) => x[0] !== "route").map(mrow).join("")}</section>`).join("")}</nav>
      <div class="mdfoot">${mrow(["me", "me/", "प्रोफाइल र सेटिङ", "Profile & Settings"])}</div>
    </div></div>`;
  document.body.append(drawer);
  /* Strip of sibling links at the top of a page, so pages in one area work like tabs of one section. */
  (() => { const ar = areaOf(PAGE), main = document.getElementById("main"); if (!ar || !main || ar[3].length < 2 || PAGE === "map" || PAGE === "stories") return;   /* the map and the full-screen Feed keep their own top bar */
    const nav = document.createElement("nav"); nav.className = "sibs"; nav.setAttribute("aria-label", ar[1] + " / " + ar[2]);
    nav.innerHTML = `<span class="sibs-t">${b(ar[1], ar[2])}</span>` + ar[3].filter((x) => x[0] !== "fuel" || PAGE === "fuel").map(([id, href, ne, en]) => `<a href="${ROOT}${href}"${id === PAGE ? ' aria-current="page"' : ""}>${b(ne, en)}</a>`).join("");
    main.prepend(nav); const cur = nav.querySelector("[aria-current]"); if (cur && cur.offsetLeft + cur.offsetWidth > nav.clientWidth) nav.scrollLeft = cur.offsetLeft - 60; })();
  /* Long lists show their first items with a "Show all" button. Any search or filter on the page, or a link to an
     item further down, opens the full list, so nothing can be hidden from a search. */
  (() => { const main = document.getElementById("main"); if (!main) return;
    const RULES = [["#expired", 5], ["ol#updates", 8], ["ul.archive", 10], ["ul.hlist", 20], ["ol#log", 25], ["#srcHealth tbody", 12]];
    const setup = (box, n) => { if (box.dataset.pg) return; box.dataset.pg = n; box.classList.add("pgcut", "pg" + n);
      const btn = document.createElement("button"); btn.type = "button"; btn.className = "btn alt pgmore";
      const lab = () => { const extra = box.children.length - n; btn.hidden = extra <= 0 || !box.classList.contains("pgcut"); btn.innerHTML = b(`सबै देखाउनुहोस् (थप ${G.num ? G.num(String(extra)) : extra})`, `Show all (${extra} more)`); };
      const open = () => { box.classList.remove("pgcut"); btn.hidden = true; };
      btn.onclick = open; (box.tagName === "TBODY" ? box.closest("table") : box).after(btn); lab(); new MutationObserver(lab).observe(box, { childList: true });
      main.addEventListener("input", open); main.addEventListener("change", open);
      const jump = () => { try { const el = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1))); if (el && box.contains(el)) { open(); el.scrollIntoView(); } } catch (e) {} };
      addEventListener("hashchange", jump); jump(); };
    const scan = () => RULES.forEach(([sel, n]) => main.querySelectorAll(sel).forEach((box) => box.children.length > n + 3 && setup(box, n)));
    scan(); new MutationObserver(scan).observe(main, { childList: true, subtree: true }); })();
  const OCTOVERSE = "https://github.blog/news-insights/octoverse/octoverse-commits-pushes-reach-new-highs-in-2026-as-developers-build-with-agents/";
  const footer = document.createElement("footer");
  footer.innerHTML = `<div class="wrap">
    <p class="fdisclaimer">${b("गतिले जिम्मेवार सरकारी निकायका सूचना, स्रोतसहित, फैलाउने र जाँच्ने काम गर्छ। आपत्कालमा १००, १०१, १०२ वा १२३४ मा फोन गर्नुहोस्।", "Gati relays and verifies notices from the mandated government agencies, always with the source. In an emergency call 100, 101, 102 or 1234.")}</p>
    ${PAGE === "home" ? `<p class="frecog"><a class="recog" href="${OCTOVERSE}" rel="noopener"><span class="recogs" aria-hidden="true">★</span><span class="en-only">Top Open Source Project of the Year 2026</span><span class="ne-only">२०२६ को शीर्ष ओपन सोर्स परियोजना</span><span class="recogd" aria-hidden="true"></span><img src="${ROOT}assets/img/brand/github-octoverse-2026-white.png" width="1087" height="96" alt="GitHub Octoverse 2026" loading="lazy"></a> <a class="recogm" href="${ROOT}about/#recognition">${b("यसबारे थप", "About this")}</a></p>` : ""}
    <div class="helplines" aria-label="Emergency helplines">
      ${G.helplinesHtml()}</div>
    ${PAGE === "home" ? "" : `<p class="foldl"><a href="${ROOT}old/">${b("पुरानो गृहपृष्ठ", "Classic homepage")} →</a></p>`}
    <div class="fabout"><p class="find">${b("गति एउटा स्वतन्त्र नागरिक परियोजना हो, कुनै सरकारी निकायको आधिकारिक प्रणाली होइन।", "Gati is an independent citizen project, not an official system of any government agency.")}</p>
      <p class="fwho"><strong>${b("नीरज भुसाल", "Niraj Bhusal")}</strong><span>${b("सिर्जनाकर्ता र सम्पादक", "Creator and Maintainer")}</span></p>
      <nav class="flinks" aria-label="${G.lang === "ne" ? "थप लिङ्क" : "More links"}"><a href="https://nirajbhusal.github.io/rasuwa-flood-bulletin/">${b("रसुवा–भोटेकोशी बुलेटिन", "Rasuwa–Bhotekoshi bulletin")}</a><a href="${ROOT}report/">${b("रिपोर्ट गर्नुहोस्", "Report")}</a><a href="${ROOT}report/#verified">${b("नागरिक रिपोर्ट", "Reports")}</a><a href="${ROOT}contact/">${b("सम्पर्क", "Contact")}</a><a href="${ROOT}privacy/">${b("गोपनीयता", "Privacy")}</a><a href="${ROOT}lite/">${b("हल्का संस्करण", "Lite")}</a><a href="${ROOT}alerts/">${b("अभिलेख", "Archive")}</a>${G.country.channels && G.country.channels.telegram ? `<a href="${G.country.channels.telegram}" rel="noopener">Telegram</a>` : ""}<a href="${ROOT}atom.xml">${b("CAP Atom फिड", "CAP Atom feed")}</a><a href="${ROOT}data/alerts.json">JSON</a><a href="https://github.com/${G.country.repository}">GitHub</a></nav></div></div>`;
  const tabs = document.createElement("nav");
  tabs.className = "gatabs"; tabs.setAttribute("aria-label", "Quick / छिटो");
  tabs.innerHTML = TABS.map(([id, href, ne, en]) => `<a class="gatab" href="${ROOT}${href}"${(id === "home" ? PAGE === "welcome" || PAGE === "home" : id === PAGE) ? ' aria-current="page"' : ""}><span class="gatabi">${MIC(id, 24)}</span><span class="gatabl">${b(ne, en)}</span></a>`).join("");
  document.body.classList.add("has-tabbar");
  document.body.append(tabs);
  /* Ask: one labelled button in the same place on every page. On a phone it sits beside the tabs, under the thumb, so it
     covers nothing; on a wide screen it is in the pinned header (.askbtn). Both are plain links to ask/, and askpop.js
     opens the chat over the page instead when it is loaded. */
  const askb = document.createElement("a");
  askb.className = "gaask"; askb.href = ROOT + "ask/"; askb.dataset.ask = ""; if (PAGE === "ask") askb.setAttribute("aria-current", "page");
  askb.innerHTML = `<span class="gatabi">${MIC("ask", 24)}</span><span class="gatabl">${b(ASKNE, "Ask")}</span>`;
  document.body.append(askb);
  document.body.prepend(header); document.body.classList.add("ghdr");
  /* Site banner for the MoFA West Asia notice. Text and expiry match data/banner.json. Shown on every page until the item expires, and dismissible. */
  (() => {
    const BAN = { id: "np.gati.mofa-west-asia-advisory-2027-01-02", href: "alerts/np.gati.mofa-west-asia-advisory-2027-01-02/", expires: "2027-01-09T20:00:00+05:45",
      ne: "परराष्ट्र मन्त्रालय: पश्चिम एसियामा रहेका नेपाली उच्च सतर्कतामा रहनुहोस्, आवतजावत सीमित गर्नुहोस्, यात्रा स्थगित गर्नुहोस्। थप",
      en: "MoFA: Nepalis in West Asia, take maximum caution, limit movement, postpone travel. More" };
    if (PAGE === "embed" || Date.now() >= Date.parse(BAN.expires)) return;
    try { if (localStorage.getItem("gati-banner-" + BAN.id) === "1") return; } catch (e) {}
    const bar = document.createElement("div");
    bar.className = "siteban"; bar.setAttribute("role", "region");
    bar.setAttribute("aria-label", G.lang === "ne" ? "परराष्ट्र मन्त्रालयको सूचना" : "Ministry of Foreign Affairs notice");
    bar.innerHTML = `<a class="sitebanl" href="${ROOT}${BAN.href}"><span class="ne-only">${BAN.ne} →</span><span class="en-only">${BAN.en} →</span></a><button type="button" class="sitebanx" aria-label="${G.lang === "ne" ? "यो सूचना लुकाउनुहोस्" : "Dismiss this notice"}">×</button>`;
    bar.querySelector(".sitebanx").addEventListener("click", () => { try { localStorage.setItem("gati-banner-" + BAN.id, "1"); } catch (e) {} bar.remove(); });
    document.body.prepend(bar);
  })();
  /* Date block: below the pinned bar, scrolls away with the page so it never covers content */
  if (document.body.dataset.page !== "embed") { const gd = document.createElement("div"); gd.className = "gdatebar"; gd.innerHTML = `<p class="gdate" id="gdate" aria-live="off"><span class="gbs">&nbsp;</span><span class="gsub">&nbsp;</span></p>`; header.after(gd); }
  /* Clean address bar: drop a trailing index.html and leftover ?home or empty query */
  try { const u = new URL(location.href); let ch = false; if (/\/index\.html$/.test(u.pathname)) { u.pathname = u.pathname.replace(/index\.html$/, ""); ch = true; } if (u.searchParams.has("home")) { u.searchParams.delete("home"); ch = true; } if (location.href.endsWith("?") || (u.search === "" && location.search !== "")) ch = true; if (ch) history.replaceState(history.state, "", u.pathname + u.search + u.hash); } catch (x) {}
  /* Breaking: official, active, issued in the last 24h, severity Moderate or higher. Dismissible per alert. */
  const brk = document.createElement("div"); brk.className = "breaking"; brk.hidden = true; (document.querySelector(".gdatebar") || header).after(brk);
  /* Fix sweep: paint the last Breaking bar from this browser's cache straight away, so content below does not jump when the fresh one arrives */
  const BRK_KEY = "gati-brk-cache";
  try { const c = JSON.parse(localStorage.getItem(BRK_KEY) || "null"); if (c && c.l === G.lang && c.r === ROOT && Date.now() - c.t < 6 * 3600e3 && ["home", "alerts"].includes(document.body.dataset.page || "")) { brk.innerHTML = c.h; brk.hidden = !c.h; const bl = document.getElementById("breakinglist"); if (bl && c.lh && !bl.innerHTML.trim()) bl.innerHTML = c.lh; } } catch (e) {}
  /* CLS: on Home and Alerts with no cached Breaking bar, keep the page invisible (space kept) until the bar is known, at most 1.5 s */
  if (["home", "alerts"].includes(document.body.dataset.page || "") && brk.hidden && !brk.innerHTML) { document.body.classList.add("brkwait"); setTimeout(() => document.body.classList.remove("brkwait"), 1500); }
  G.breaking = () => G.json("data/alerts.json").then((d) => { const now = Date.now(), SV = ["Moderate", "Severe", "Extreme"];
    G.alertById = Object.fromEntries(d.alerts.map((a) => [a.identifier, a]));
    /* "Breaking" means new, not re-sent. An event counts from its FIRST message, so a closure that an agency
       reconfirms every morning does not return to the top each day. An update breaks again only when it raises
       the severity above everything sent before it for that event. */
    const RK = ["Unknown", "Minor", "Moderate", "Severe", "Extreme"];
    const began = (a) => { const c = a.chain && a.chain[0] && Date.parse(a.chain[0].sent); return c && !isNaN(c) ? Math.min(c, Date.parse(a.sent)) : Date.parse(a.sent); };
    const raised = (a) => { const prev = (a.chain || []).filter((c) => c.id !== a.identifier).map((c) => G.alertById[c.id]).filter(Boolean); return prev.length > 0 && prev.every((p) => RK.indexOf(p.severity) < RK.indexOf(a.severity)); };
    /* One exception to "new only": a highway notice with a daily closure window stays on the banner for as long as
       it is in force, because it changes what a traveller can do today. Its tag says "In force today"; a new alert carries no tag. */
    /* A daily closure that the agency says runs "until further notice" does not end when the day's notice expires at the
       close of the window. It stays on the banner until a newer notice replaces it (a reopening supersedes it), for at
       most seven days after the last notice Gati holds, and the banner then says which notice that was. */
    const UFN = /until (further|another) notice|until another notice is published/i;
    const standing = (a) => !!brkWin(a) && !a.supersededBy && UFN.test(((a.info.en || {}).headline || "") + " " + ((a.info.en || {}).description || "")) && now - Date.parse(a.sent) < 7 * 864e5;
    const live = (a) => !a.expired && Date.parse(a.expires) > now;
    return d.alerts.filter((a) => a.identifier !== "np.gati.mofa-west-asia-advisory-2027-01-02" && a.trust === "Official" && !a.supersededBy && SV.includes(a.severity) && ((live(a) && ((now - Date.parse(a.sent) < 864e5 && (now - began(a) < 864e5 || raised(a))) || !!brkWin(a))) || standing(a)))
      .map((a) => { a._held = !live(a); return a; })
      .map((a) => { a._ongoing = !(now - Date.parse(a.sent) < 864e5 && (now - began(a) < 864e5 || raised(a))); return a; })
      .sort((a, b) => SV.indexOf(b.severity) - SV.indexOf(a.severity) || b.sent.localeCompare(a.sent)); });
  const dismissed = () => { try { return JSON.parse(sessionStorage.getItem("gati-brk-dismissed") || "[]"); } catch (e) { return []; } };
  /* 'Am I affected?' chip: links to /affected/ prefilled with the alert's district(s) */
  /* BS day label for bulletin days: Nepali as given, English as 'Kartik 12 (29 Oct)' */
  G.bsDay = (d) => { if (G.lang === "ne") return d.bs; const [y, m, dd] = d.ad.split("-").map(Number), MO = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"], b = window.BS && BS.toBS(y, m, dd);
    return (b ? `${BS.ME[b.m - 1]} ${b.d}` : "") + ` (${dd} ${MO[m - 1]})`; };
  /* DHM warning level for one district on one day of the 5-day bulletin. A day lists districts by level (areas,
     see G.wxAreas) or provinces. With neither the level is "unknown": say so and point to the bulletin, never "no alert". */
  G.wxLevel = (d, code) => { if (!d || d.level === "green") return "green"; if (d.areas) return ["red", "orange", "yellow"].find((l) => (d.areas[l] || []).includes(code)) || "green"; return !(d.provinces || []).length ? "unknown" : d.provinces.includes(String(code).slice(0, 4)) ? d.level : "green"; };
  /* A warning level said in plain words. The colour (yellow, orange, red) is the issuing department's indicator: it stays
     in the data and as a colour cue on the page, and is never used as wording. With a hazard on the day ("snow") the
     words say what may happen; without one they say what to do. Each returns [Nepali, English]. */
  G.WXHZ = { snow: ["हिमपात", "Snow"], rain: ["भारी वर्षा", "Heavy rain"], wind: ["हावाहुरी", "Strong wind"], fog: ["बाक्लो कुहिरो", "Dense fog"], cold: ["शीतलहर", "Cold wave"] };
  G.wxDo = (lv) => ({ green: ["सतर्कता छैन", "No alert"], yellow: ["मौसम खराब हुन सक्छ", "Bad weather possible"], orange: ["तयार रहनुहोस्", "Be prepared"], red: ["तुरुन्त सुरक्षित हुनुहोस्", "Act now to stay safe"], unknown: ["मौसम पृष्ठ हेर्नुहोस्", "See the Weather page"] }[lv] || ["", ""]);
  G.wxSay = (lv, d) => { const h = G.WXHZ[d && d.hazard]; if (!h || lv === "green" || lv === "unknown" || !G.wxDo(lv)[0]) return G.wxDo(lv);
    return { yellow: [h[0] + " हुन सक्छ", h[1] + " possible"], orange: [h[0] + "को सम्भावना बढी", h[1] + " likely"], red: [h[0] + " हुँदै छ", h[1] + " expected"] }[lv]; };
  /* Stale chip: data whose source time is older than 24 h, in the Reported colour */
  G.isStale = (iso, h = 24) => !iso || Date.now() - Date.parse(iso) > h * 36e5;
  G.staleChip = (iso, h = 24) => { if (!G.isStale(iso, h)) return ""; const d = new Date(Date.parse(iso) + 345 * 6e4), MO = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"], MN = ["जनवरी","फेब्रुअरी","मार्च","अप्रिल","मे","जुन","जुलाई","अगस्ट","सेप्टेम्बर","अक्टोबर","नोभेम्बर","डिसेम्बर"];
    return `<span class="stalechip">${G.lang === "ne" ? MN[d.getUTCMonth()] + " " + G.num(String(d.getUTCDate())) + " को डेटा" : "Data from " + d.getUTCDate() + " " + MO[d.getUTCMonth()]}</span>`; };
  G.affChip = (codes) => { const c = (codes || []).filter(Boolean); return `<a class="afx" href="${ROOT}affected/${c.length ? "#d=" + encodeURIComponent(c[0]) + (c.length > 1 ? "&ds=" + encodeURIComponent(c.join(",")) : "") : ""}"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="10" r="3"/><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/></svg>${G.lang === "ne" ? "के म प्रभावित छु?" : "Am I affected?"}</a>`; };
  /* A road closure that is a CAP Update, still in force, whose chain started more than 3 days ago. */
  G.roadOngoing = (a) => {
    const en = a && a.info && a.info.en;
    if (!a || a.hazard !== "road" || a.msgType !== "Update" || !en || en.responseType !== "Avoid" || !a.chain || a.chain.length < 2 || !window.BS) return null;
    const times = a.chain.map((c) => Date.parse(c.sent)).filter((n) => !isNaN(n));
    const first = G.alertById && G.alertById[a.chain[0].id];
    const onset = first && first.info && first.info.en && Date.parse(first.info.en.onset || first.info.en.effective || "");
    if (!isNaN(onset)) times.push(onset);
    if (!times.length || Date.now() - Math.min.apply(null, times) <= 3 * 864e5) return null;
    const npt = (ms) => { const t = new Date(ms + G.tzMs); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), h: t.getUTCHours(), mi: t.getUTCMinutes() }; };
    const key = (p) => p.y + "-" + p.m + "-" + p.d;
    const s = npt(Math.min.apply(null, times)), u = npt(Date.parse(a.sent)), today = npt(Date.now()), yday = npt(Date.now() - 864e5);
    const bs = BS.toBS(s.y, s.m, s.d); if (!bs) return null;
    const h12 = u.h % 12 || 12, mi = String(u.mi).padStart(2, "0");
    const part = u.h < 4 || u.h >= 20 ? "राति" : u.h < 12 ? "बिहान" : u.h < 17 ? "दिउँसो" : "साँझ";
    const neClock = part + " " + G.num(String(h12)) + ":" + G.num(mi);
    const enClock = h12 + ":" + mi + " " + (u.h < 12 ? "AM" : "PM");
    let whenNe, whenEn;
    if (key(u) === key(today)) { whenNe = "आज"; whenEn = "today"; }
    else if (key(u) === key(yday)) { whenNe = "हिजो"; whenEn = "yesterday"; }
    else { const b = BS.toBS(u.y, u.m, u.d); whenNe = b ? BS.MN[b.m - 1] + " " + G.num(String(b.d)) : ""; whenEn = b ? "on " + BS.ME[b.m - 1] + " " + b.d : ""; }
    const whoNe = a.sender === "nepalpolice.gov.np" ? "प्रहरी" : G.agencyOf(a);
    const whoEn = a.sender === "nepalpolice.gov.np" ? "Police" : G.agencyOf(a);
    return {
      ne: BS.MN[bs.m - 1] + " " + G.num(String(bs.d)) + " देखि " + whoNe + " सूचनामा · " + whenNe + " " + neClock + " मा पुष्टि",
      en: "On " + whoEn + " notices since " + BS.ME[bs.m - 1] + " " + bs.d + " · reconfirmed " + enClock + (whenEn ? " " + whenEn : "")
    };
  };
  G.roadOngoingChip = (a) => (G.roadOngoing(a) ? `<span class="tag ong">${G.lang === "ne" ? "चलिरहेको" : "Ongoing"}</span>` : "");
  G.roadOngoingLine = (a) => { const o = G.roadOngoing(a); return o ? `<p class="ongline">${G.esc(G.lang === "ne" ? o.ne : o.en)}</p>` : ""; };
  /* A road notice with a daily closure window ("closed daily 11 AM to 4 PM") gets a wide banner: place, the window on a
     24-hour line with the time now, what to do, source and time. The window is read from the notice's own English
     headline; nothing is added to it. Any other alert keeps the plain row. */
  const brkWin = (a) => { if (a.hazard !== "road" || !a.info.en) return null; const m = /daily[^0-9]{0,12}(\d{1,2})(?::(\d\d))?\s*(AM|PM)\s*(?:to|until|–|-)\s*(\d{1,2})(?::(\d\d))?\s*(AM|PM)/i.exec(a.info.en.headline || ""); if (!m) return null;
    const mn = (h, mi, ap) => ((+h % 12) + (/pm/i.test(ap) ? 12 : 0)) * 60 + (+mi || 0), s = mn(m[1], m[2], m[3]), e = mn(m[4], m[5], m[6]); return e > s ? { s, e } : null; };
  const brkClock = (min) => { const h = Math.floor(min / 60), mm = String(min % 60).padStart(2, "0"); return G.lang === "ne" ? G.num(`${h}:${mm}`) : `${h % 12 || 12}${mm === "00" ? "" : ":" + mm} ${h < 12 ? "AM" : "PM"}`; };
  /* notices that have a baked road scene: part of the alert identifier, then the file in data/geo/spots */
  /* the Gati mark on a notice: it says Gati relayed this, never that Gati issued it; the issuing agency is named beside it */
  G.mark = (word) => `<span class="gmark" title="${G.lang === "ne" ? "गतिले फैलाएको; जारी गर्ने निकाय छेउमा छ" : "Relayed by Gati; the issuing agency is named alongside"}"><img src="${ROOT}assets/img/brand/mark-192.png" width="22" height="22" alt="">${word ? `<b>${G.lang === "ne" ? "गति सूचना" : "Gati Alerts"}</b>` : ""}</span>`;
  const BRK_SPOTS = [["ghopte-bhir", "ghopte-bhir", { road: "prithvi", from: [27.85, 84.56], to: [27.71, 85.32], name: ["पृथ्वी राजमार्ग", "Prithvi Highway"], places: [{ ll: [27.85, 84.56], ne: "मुग्लिङ", en: "Mugling" }, { ll: [27.8724, 84.6228], ne: "कुरिनटार", en: "Kurintar" }] }]];
  /* the same notices as stretches on the road, for the 3D road view: both ends of the stretch, the daily window, and whether it is in force now */
  /* slide: the notice, or an earlier official notice for the same place, says the cause is a landslide */
  G.brkMarks = () => Promise.all([G.breaking(), G.json("data/alerts.json").catch(() => ({ alerts: [] }))]).then(([L, ALL]) => Promise.all(L.map((a) => { const sp = (BRK_SPOTS.find((p) => a.identifier.indexOf(p[0]) >= 0) || [])[1]; if (!sp) return null;
    return G.json("data/geo/spots/" + sp + ".json").then((D) => { const kx = 111320 * Math.cos(D.centre[0] * Math.PI / 180), ll = (i) => [D.centre[0] + D.road[i * 2 + 1] / 110540, D.centre[1] + D.road[i * 2] / kx], w = brkWin(a), d = new Date(Date.now() + G.tzMs), now = d.getUTCHours() * 60 + d.getUTCMinutes();
      const key = (BRK_SPOTS.find((p) => a.identifier.indexOf(p[0]) >= 0) || [])[0], SL = /landslide|पहिरो/i, txt = (x) => ((x.info.en || {}).headline || "") + " " + ((x.info.en || {}).description || "");
      return { id: a.identifier, road: ((BRK_SPOTS.find((p) => a.identifier.indexOf(p[0]) >= 0) || [])[2] || {}).road, slide: SL.test(txt(a)) || (ALL.alerts || []).some((x) => x.trust === "Official" && x.identifier.indexOf(key) >= 0 && SL.test(txt(x))), a: ll(D.stretch[0]), b: ll(D.stretch[1]), win: w, from: w ? brkClock(w.s) : "", to: w ? brkClock(w.e) : "", inside: !!w && now >= w.s && now < w.e, alert: a }; }).catch(() => null); }))).then((x) => x.filter(Boolean)).catch(() => []);
  const brkHero = (a, x, w) => { const i = a.info[G.lang] || a.info.ne, c = G.SEVCOLOR[a.severity], T = (ne, en) => (G.lang === "ne" ? ne : en), E = G.esc;
    const hd = String(i.headline || ""), k = hd.indexOf(":"), place = k > 0 ? hd.slice(0, k).trim() : hd, rest = k > 0 ? hd.slice(k + 1).trim() : "";
    const d = new Date(Date.now() + G.tzMs), now = d.getUTCHours() * 60 + d.getUTCMinutes(), on = Date.parse((a.info.en || i).onset || (a.info.en || i).effective || a.sent) <= Date.now(), inside = !!w && on && now >= w.s && now < w.e;
    const tag = a._ongoing ? `<span class="brktag">${T("आज लागू", "In force today")}</span>` : "", src = (i.params && i.params["gati:sourceTime"]) || a.sent, pc = (v) => (v / 1440 * 100).toFixed(2);
    const side = `<div class="bhside">${i.instruction ? `<p class="bhdo"><b>${T("के गर्ने", "What to do")}:</b> ${E(i.instruction)}</p>` : ""}<p class="bhsrc">${G.trustChip(a.trust)} ${E(G.agencyOf(a))} · ${G.npt(src)}</p>${a._held ? `<p class="bhheld">${T(`अर्को सूचना नआएसम्म हरेक दिन लागू। गतिसँग भएको प्रहरीको पछिल्लो सूचना: ${G.npt(a.sent)}। यात्रा अघि १०० मा बुझ्नुहोस्।`, `In force every day until further notice. Last police notice Gati holds: ${G.npt(a.sent)}. Check with police (100) before you travel.`)}</p>` : ""}
        <p class="bhact"><a class="bhbtn main" href="${ROOT}alerts/${a.identifier}/">${T("पूरा सूचना", "Full notice")}</a><button type="button" class="bhbtn bhshare" data-id="${E(a.identifier)}"><img src="${ROOT}assets/img/brand/mark-192.png" width="20" height="20" alt="">${T("सूचना कार्ड सेयर", "Share alert card")}</button>${a.hazard === "road" ? `<a class="bhbtn" href="${ROOT}route/">${T("मार्ग जाँच", "Route check")}</a>` : `<a class="bhbtn" href="${ROOT}affected/${a.districts && a.districts.length ? "#d=" + encodeURIComponent(a.districts[0]) : ""}">${T("के म प्रभावित छु?", "Am I affected?")}</a>`}${i.web ? `<a class="bhbtn" href="${E(i.web)}" target="_blank" rel="noopener">${T("स्रोत", "Source")} ↗</a>` : ""}</p></div>`;
    const close = x ? `<button type="button" class="brkx" data-id="${E(a.identifier)}" aria-label="${T("यो सूचना लुकाउनुहोस्", "Dismiss this alert")}">×</button>` : "";
    /* a road view of the place, where Gati holds real road lines for it (data/geo/spots, assets/js/roadscene.js) */
    const spot = (BRK_SPOTS.find((p) => a.identifier.indexOf(p[0]) >= 0) || [])[1];
    const view = spot ? `<div class="bhmap" data-id="${E(a.identifier)}" data-spot="${spot}" data-col="${c}" data-now="${inside ? 1 : 0}" data-label="${E(place.split(/[,،]/).pop().trim())}"></div>` : "";
    if (!w) return `<li class="brkhero nowin${view ? " hasmap" : ""}" style="--sc:${c}">${view}<div class="bhmain"><p class="bhk">${tag}${G.sevChip(a.severity)}${i.event ? `<span class="bhkind">${E(i.event)}</span>` : ""}</p>
        <a class="bhh" href="${ROOT}alerts/${a.identifier}/">${E(place)}</a>${rest ? `<p class="bhsub">${E(rest)}</p>` : ""}</div>${side}${close}</li>`;
    const stat = !on ? T(`दैनिक ${brkClock(w.s)}–${brkClock(w.e)} बाटो बन्द`, `Road closed daily ${brkClock(w.s)} to ${brkClock(w.e)}`) : inside ? T(`अहिले बाटो बन्द छ · ${brkClock(w.e)} बजे खुल्छ`, `Road is closed now · opens at ${brkClock(w.e)}`) : now < w.s ? T(`अहिले बाटो खुला छ · ${brkClock(w.s)} बजे बन्द हुन्छ`, `Road is open now · closes at ${brkClock(w.s)}`) : T(`अहिले बाटो खुला छ · भोलि ${brkClock(w.s)} बजे फेरि बन्द`, `Road is open now · closes again at ${brkClock(w.s)} tomorrow`);
    return `<li class="brkhero${inside ? " in" : ""}${view ? " hasmap" : ""}" style="--sc:${c}">${view}<div class="bhmain"><p class="bhk">${tag}${G.sevChip(a.severity)}<span class="bhkind">${T("समय तोकिएको सडक बन्द", "Timed road closure")}</span></p>
        <a class="bhh" href="${ROOT}alerts/${a.identifier}/">${E(place)}</a>${rest ? `<p class="bhsub">${E(rest)}</p>` : ""}</div>
      <div class="bhtime" role="img" aria-label="${E(T(`हरेक दिन ${brkClock(w.s)} देखि ${brkClock(w.e)} सम्म बन्द`, `Closed every day from ${brkClock(w.s)} to ${brkClock(w.e)}`))}"><p class="bhnow"><i></i>${E(stat)}</p>
        <div class="bhbar"><span class="bhwin" style="left:${pc(w.s)}%;width:${pc(w.e - w.s)}%"><b>${brkClock(w.s)}–${brkClock(w.e)}</b></span><span class="bhpin" style="left:${pc(now)}%"><em>${T("अहिले", "Now")}</em></span></div>
        <div class="bhax" aria-hidden="true">${[0, 6, 12, 18, 24].map((h) => `<span style="left:${pc(h * 60)}%">${h === 24 ? "" : brkClock(h * 60)}</span>`).join("")}</div>
        <p class="bhleg"><span><i class="c"></i>${T("सवारी पूर्ण बन्द", "All vehicles stopped")}</span><span><i class="o"></i>${T("अन्य समय: सूचना अनुसार खुला", "Other hours: open, by the notice")}</span></p></div>
      ${side}${close}</li>`; };
  const brkItem = (a, x) => brkHero(a, x, brkWin(a));
  /* Breaking bar only on Home and Alerts; dismissal lasts for this browser session, per alert identifier */
  const BRK_PAGES = ["home", "alerts"];
  const drawBreaking = () => !BRK_PAGES.includes(PAGE) ? Promise.resolve(brk.hidden = true) : G.breaking().then((L) => {
    /* Closing the banner hides that event, including later updates to it, for the rest of the visit */
    const rootOf = (a) => (a.chain && a.chain[0] && a.chain[0].id) || a.identifier;
    const dis = dismissed(), show = L.filter((a) => !dis.includes(a.identifier) && !dis.includes(rootOf(a)));
    brk.hidden = !show.length; brk.innerHTML = show.length ? `<ul class="wrap" aria-label="${G.lang === "ne" ? "सूचना" : "Alerts"}">${show.map((a) => brkItem(a, true)).join("")}</ul>` : "";
    /* the share card: a picture of the notice under the Gati mark (assets/js/alertcard.js, loaded on first use) */
    document.querySelectorAll(".bhshare").forEach((b) => (b.onclick = () => { const al = L.find((q) => q.identifier === b.dataset.id); if (!al) return; const w = brkWin(al), host = (b.closest(".brkhero") || document).querySelector(".bhmap"), o = { win: w, from: w ? brkClock(w.s) : "", to: w ? brkClock(w.e) : "", view: host && host._d3 && host._d3.snap ? host._d3.snap() : null }, lab = b.lastChild, say = (t) => { if (lab) lab.textContent = t; };
      const go = () => G.alertCardShare(al, o).then((r) => say(r === "saved+link" ? (G.lang === "ne" ? "तस्बिर सेभ, लिङ्क कपी भयो" : "Picture saved, link copied") : r === "saved" ? (G.lang === "ne" ? "तस्बिर सेभ भयो" : "Picture saved") : G.lang === "ne" ? "सूचना कार्ड सेयर" : "Share alert card")).catch(() => say(G.lang === "ne" ? "बनाउन सकिएन" : "Could not make the card"));
      if (G.alertCardShare) go(); else { const sc = document.createElement("script"); sc.src = ROOT + "assets/js/alertcard.js"; sc.onload = go; document.body.appendChild(sc); } }));
    brk.querySelectorAll(".brkx").forEach((x) => (x.onclick = () => { try { const hit = L.find((a) => a.identifier === x.dataset.id); sessionStorage.setItem("gati-brk-dismissed", JSON.stringify([...dismissed(), x.dataset.id, hit ? rootOf(hit) : x.dataset.id].slice(-100))); } catch (e) {} drawBreaking(); }));
    const list = document.getElementById("breakinglist"); if (list) list.innerHTML = `<h2>${G.lang === "ne" ? "सूचना" : "Alerts"}</h2>` + (L.length ? `<ul class="brklist">${L.map((a) => brkItem(a, false)).join("")}</ul>` : `<p class="meta">${G.lang === "ne" ? "पछिल्लो २४ घण्टामा मध्यम वा सोभन्दा माथिको चालु आधिकारिक सूचना छैन।" : "No active official alert of Moderate or higher severity issued in the last 24 hours."}</p>`);
    /* the road view loads only when a banner asks for one; if it cannot be drawn the banner keeps its plain layout */
    const hosts = [...document.querySelectorAll(".bhmap")].filter((h) => !h._on), drop = (h) => { const li = h.closest(".brkhero"); if (li) li.classList.remove("hasmap"); h.remove(); };
    if (hosts.length) { const js = (f, k) => (G[k] ? Promise.resolve() : new Promise((ok, no) => { const sc = document.createElement("script"); sc.src = ROOT + "assets/js/" + f; sc.onload = ok; sc.onerror = no; document.body.appendChild(sc); }));
      const flat = (h) => js("roadscene.js", "roadscene").then(() => G.roadscene.mount(h, { spot: h.dataset.spot, color: h.dataset.col, label: h.dataset.label, closedNow: h.dataset.now === "1" })).then((ok) => { if (!ok) drop(h); }).catch(() => drop(h));
      /* the real view: the highway's true line on its hills, framed on the stretch the notice names; the flat road view if it cannot be drawn */
      const real = (h) => { const cfg = (BRK_SPOTS.find((p) => p[1] === h.dataset.spot) || [])[2], T2 = (ne, en) => (G.lang === "ne" ? ne : en); if (!cfg || (navigator.connection && navigator.connection.saveData)) return flat(h);
        return js("drive3d.js", "drive3d").then(() => G.brkMarks()).then((M) => { const k = M.findIndex((m) => m.id === h.dataset.id); if (k < 0) throw new Error("no mark"); const m = M[k], lab = h.dataset.label;
          return Promise.resolve(G.drive3d.open(h, { legs: [{ id: cfg.road, from: cfg.from, to: cfg.to, status: "open", name: T2(...cfg.name) }], places: cfg.places, label: lab, focus: 0,
            marks: [{ a: m.a, b: m.b, stop: m.inside, win: !!m.win, slide: m.slide, text: () => lab + ": " + (m.win ? T2(`दैनिक ${m.from}–${m.to} बन्द (प्रहरी)`, `closed daily ${m.from}–${m.to} (police)`) : T2("प्रहरीको सूचना", "police notice")) }],
            note: () => `<b style="color:#f59e0b">▬</b> ${T2("सूचनाले नाम लिएको वडाभित्रको राजमार्ग; ठ्याक्कै बिन्दु सूचनामा छैन।", "The highway inside the ward the notice names; the notice gives no exact point.")} <span>${T2("वास्तविक सडक रेखा, उचाइ र भवन। रूख र गाडी सजावट हुन्।", "Real road line, heights and buildings. Trees and vehicles are decoration.")} © OpenStreetMap · Mapzen</span> <a href="${ROOT}route/?from=mugling&to=ktm">${T2("पूरा बाटो", "The whole road")} →</a>` })).then((d3) => { h._d3 = d3; return d3; }); }).catch(() => { h.innerHTML = ""; h.className = "bhmap"; return flat(h); }); };
      hosts.forEach((h) => { h._on = 1; setTimeout(() => { if (h.isConnected) real(h); }, 500); }); }
    try { const bl = document.getElementById("breakinglist"); localStorage.setItem(BRK_KEY, JSON.stringify({ t: Date.now(), l: G.lang, r: ROOT, h: brk.innerHTML, lh: bl ? bl.innerHTML : "" })); } catch (e) {}
  }).catch(() => { brk.hidden = true; }).then(() => document.body.classList.remove("brkwait"));
  if (document.body.dataset.page !== "embed") setTimeout(() => { drawBreaking(); G.onLang(drawBreaking); }, 0);
  /* Weather notice bar: today's line from DHM's 5-day bulletin, with the season's general tips (data/weather.json,
     notice). It is drawn from data only: a DHM warning shows as DHM's, with its level; a day without one says so; the
     tips are labelled as Gati's general advice, never as DHM's words. No notice in the data, or outside its dates: no bar. */
  const wxn = document.createElement("div"); wxn.className = "wxn"; wxn.hidden = true; brk.before(wxn);
  const WXN_PAGES = ["welcome", "home", "alerts", "weather"], WXN_KEY = "gati-wxn-dismissed";
  const WXN_IC = { snow: '<path d="M12 2.5v19M3.8 7.2l16.4 9.6M20.2 7.2 3.8 16.8"/><path d="m9.5 4.5 2.5 2 2.5-2M9.5 19.5l2.5-2 2.5 2M4.3 10.5l3-1.2-.5-3.2M19.7 13.5l-3 1.2.5 3.2M19.7 10.5l-3-1.2.5-3.2M4.3 13.5l3 1.2-.5 3.2"/>',
    fog: '<path d="M7.5 13.5a4 4 0 1 1 .7-7.9 5.5 5.5 0 0 1 10.5 2.1 3 3 0 0 1-.7 5.8z"/><path d="M4 17h16M7 20.5h10"/>',
    warm: '<path d="M10 13.5V5a2 2 0 1 1 4 0v8.5a4 4 0 1 1-4 0z"/><path d="M12 9.5v7"/><path d="M17.5 5.5h2M17.5 9h2"/>',
    vent: '<rect x="4" y="3.5" width="16" height="17" rx="2"/><path d="M12 3.5v17M4 12h16"/><path d="M14.5 9.5 17.5 6.5M14.5 6.5h3v3"/>',
    peak: '<path d="m3 19.5 6.5-11 4 6 2.5-3.5 5 8.5z"/><path d="m8 11 1.5 1.5L11 11"/>',
    phone: '<path d="M6.5 3.5h3l1.5 4.5-2 1.5a11 11 0 0 0 5.5 5.5l1.5-2 4.5 1.5v3a2 2 0 0 1-2 2A16 16 0 0 1 4.5 5.5a2 2 0 0 1 2-2z"/>',
    ok: '<path d="M12 3.5 5 6v5.5c0 4.3 3 7.6 7 9 4-1.4 7-4.7 7-9V6z"/><path d="m9 12 2 2 4-4"/>',
    rain: '<path d="M7.5 14a4 4 0 1 1 .7-7.9 5.5 5.5 0 0 1 10.5 2.1 3 3 0 0 1-.7 5.8z"/><path d="M8.5 17.5l-1 3M12.5 17.5l-1 3M16.5 17.5l-1 3"/>' };
  const wxnIc = (k, w) => `<svg class="wxnic" viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${WXN_IC[k] || WXN_IC.fog}</svg>`;
  const drawWxNotice = () => !WXN_PAGES.includes(PAGE) ? Promise.resolve(wxn.hidden = true) : G.json("data/weather.json").then((wx) => {
    const T = (ne, en) => (G.lang === "ne" ? ne : en), E = G.esc, nt = wx && wx.notice, now = Date.now();
    if (!nt || now < Date.parse(nt.from) || (nt.until && now >= Date.parse(nt.until))) { wxn.hidden = true; wxn.innerHTML = ""; return; }
    const b5 = wx.bulletin5, today = new Date(now + G.tzMs).toISOString().slice(0, 10), d0 = b5 && b5.days ? b5.days.find((x) => x.ad === today) : null;
    const st = d0 && d0.level !== "green" ? "warn" : d0 ? "calm" : "season", id = today + ":" + st + ":" + (b5 ? b5.mfd_id || b5.issued : "");
    let off = ""; try { off = sessionStorage.getItem(WXN_KEY) || ""; } catch (e) {}
    if (off === id) { wxn.hidden = true; wxn.innerHTML = ""; return; }
    const lv = st === "warn" ? d0.level : st === "calm" ? "green" : "info", txt = st === "warn" ? d0.ne + " " + d0.en : "";
    const icon = st === "warn" ? (/snow|हिमपात/i.test(txt) ? "snow" : /fog|कुहिरो|हुस्सु/i.test(txt) ? "fog" : "rain") : st === "calm" ? "ok" : "snow";
    const kick = st === "warn" ? T("आजको मौसम सतर्कता", "Today's weather alert") : T(nt.kicker_ne, nt.kicker_en);
    const head = st === "warn" ? T(d0.head_ne || G.wxSay(d0.level, d0)[0], d0.head_en || G.wxSay(d0.level, d0)[1]) : st === "calm" ? T("आज मौसम सतर्कता छैन", "No weather alert today") : T(nt.head_ne, nt.head_en);
    const body = st === "warn" ? T(d0.ne, d0.en) + T("।", ".")
      : T(nt.body_ne, nt.body_en) + (st === "season" ? " " + T("आजको मौसम बुलेटिन गतिमा छैन; मौसम विभागको साइटमा हेर्नुहोस्।", "Gati does not hold today's weather bulletin; check the weather department's site.") : "");
    const src = b5 && st !== "season" ? `<span class="wxnsrc">${G.trustChip(b5.trust || "Official")}<span>${T("जल तथा मौसम विज्ञान विभाग", "Dept. of Hydrology and Meteorology")} · ${T("जारी", "issued")} ${G.npt(b5.issued)}</span></span>` : "";
    const tips = (nt.tips || []).map((t) => `<li>${wxnIc(t.icon, 18)}<span>${E(T(t.ne, t.en))}</span></li>`).join("");
    wxn.hidden = false;
    wxn.innerHTML = `<div class="wrap"><section class="wxnc lv-${lv}" aria-label="${E(T("मौसम सूचना", "Weather notice"))}">
      <span class="wxnart" aria-hidden="true">${wxnIc(icon, 34)}</span>
      <div class="wxnt"><p class="wxnk"><i aria-hidden="true"></i>${E(kick)}${st === "warn" ? `<b>${E(T(...G.wxDo(d0.level)))}</b>` : ""}</p>
        <p class="wxnh">${E(head)}</p><p class="wxns">${E(body)}</p>${src}</div>
      <div class="wxnact">${PAGE === "weather" ? "" : `<a class="wxnbtn" href="${ROOT}weather/">${T("मौसम पृष्ठ", "Weather page")} →</a>`}${b5 ? `<a class="wxnlink" href="${E(b5.url)}" target="_blank" rel="noopener">${T("आधिकारिक स्रोत", "Official source")} ↗</a>` : ""}</div>
      ${tips ? `<details class="wxntips"><summary>${wxnIc("warm", 18)}<span>${E(T(nt.tips_label_ne, nt.tips_label_en))}</span></summary><ul>${tips}</ul></details>` : ""}
      <button type="button" class="wxnx" aria-label="${E(T("यो सूचना बन्द गर्नुहोस्", "Close this notice"))}">×</button></section></div>`;
    /* tips open on a wide screen, folded on a phone so the bar stays short */
    const dt = wxn.querySelector(".wxntips"); if (dt && window.matchMedia && window.matchMedia("(min-width:821px)").matches) dt.open = true;
    wxn.querySelector(".wxnx").onclick = () => { try { sessionStorage.setItem(WXN_KEY, id); } catch (e) {} wxn.hidden = true; wxn.innerHTML = ""; };
  }).catch(() => { wxn.hidden = true; });
  if (document.body.dataset.page !== "embed") setTimeout(() => { drawWxNotice(); G.onLang(drawWxNotice); }, 0);
  document.body.append(footer);

  const mb = header.querySelector(".menubtn"), nav = header.querySelector("nav");
  /* desktop menu: one dropdown per area (the same groups as the phone menu). One is open at a time; a click outside, Escape or a choice closes it. */
  const drops = [...header.querySelectorAll("nav.main .more")], shut = (but) => drops.forEach((d) => { if (d !== but) { d.querySelector(".moremenu").hidden = true; d.querySelector(".morebtn").setAttribute("aria-expanded", "false"); } });
  drops.forEach((d) => { const btn = d.querySelector(".morebtn"), menu = d.querySelector(".moremenu"), items = () => [...menu.querySelectorAll("a")];
    const open = (v) => { shut(d); menu.hidden = !v; btn.setAttribute("aria-expanded", String(v)); if (v) { menu.classList.remove("flip"); if (menu.getBoundingClientRect().right > innerWidth - 8) menu.classList.add("flip"); } };
    btn.onclick = (e) => { e.stopPropagation(); open(menu.hidden); };
    btn.addEventListener("keydown", (e) => { if (e.key === "ArrowDown") { e.preventDefault(); open(true); items()[0].focus(); } });
    menu.addEventListener("keydown", (e) => { const L = items(), k = L.indexOf(document.activeElement); if (e.key === "ArrowDown") { e.preventDefault(); L[(k + 1) % L.length].focus(); } else if (e.key === "ArrowUp") { e.preventDefault(); L[(k - 1 + L.length) % L.length].focus(); } });
    d.addEventListener("mouseenter", () => { if (matchMedia("(hover:hover) and (min-width:721px)").matches) open(true); });
    d.addEventListener("mouseleave", () => { if (matchMedia("(hover:hover) and (min-width:721px)").matches) open(false); }); });
  document.addEventListener("click", () => shut(null));
  document.addEventListener("keydown", (e) => { if (e.key !== "Escape") return; const d = drops.find((x) => !x.querySelector(".moremenu").hidden); if (d) { shut(null); d.querySelector(".morebtn").focus(); } });
  const fitNav = () => {};
  /* language button: left of the logo on mobile, in the right cluster (after search) on desktop */
  const lb = header.querySelector("#langbtn"), hl = header.querySelector(".bar .hl"), hrr = header.querySelector(".bar .hr"), mqm = matchMedia("(max-width:720px)");
  const placeLang = () => { if (mqm.matches) hl.append(lb); else hrr.querySelector(".srchbtn").after(lb); };
  placeLang(); mqm.addEventListener && mqm.addEventListener("change", () => { placeLang(); fitNav(); });
  G.fitNav = fitNav; fitNav(); addEventListener("resize", fitNav); setTimeout(() => G.onLang(fitNav), 0); document.fonts && document.fonts.ready.then(fitNav);
  /* Drawer open/close: focus moves in and is trapped, Esc or scrim closes, focus goes back to the menu button */
  const sheet = drawer.querySelector(".mdsheet");
  const focusables = () => [...drawer.querySelectorAll("a[href],button")].filter((e) => e.offsetParent);
  let lastFocus = null;
  const openDrawer = () => { lastFocus = document.activeElement; drawer.hidden = false; document.documentElement.classList.add("md-lock"); mb.setAttribute("aria-expanded", true);
    requestAnimationFrame(() => { drawer.classList.add("on"); (drawer.querySelector(".mrow[aria-current], .mdask[aria-current]") || sheet).focus({ preventScroll: true }); const c = drawer.querySelector("[aria-current]"); if (c) c.scrollIntoView({ block: "nearest" }); }); };
  const closeDrawer = (f = true) => { if (drawer.hidden) return; drawer.classList.remove("on"); mb.setAttribute("aria-expanded", false); document.documentElement.classList.remove("md-lock");
    const done = () => { drawer.hidden = true; }; matchMedia("(prefers-reduced-motion: reduce)").matches ? done() : setTimeout(done, 200); if (f) (lastFocus && lastFocus.focus ? lastFocus : mb).focus(); };
  G.closeDrawer = closeDrawer;
  drawer.addEventListener("click", (e) => { if (e.target.closest("[data-close]")) closeDrawer(); const a = e.target.closest("a[href]"); if (a && a.hash && a.pathname === location.pathname) closeDrawer(false); });
  drawer.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); closeDrawer(); } if (e.key !== "Tab") return; const f = focusables(); if (!f.length) return; const i = f.indexOf(document.activeElement);
    if (e.shiftKey && (i <= 0)) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } });
  mb.setAttribute("aria-controls", "mdrawer"); mb.setAttribute("aria-haspopup", "dialog");
  mb.innerHTML = `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>`;
  mb.onclick = () => (drawer.hidden ? openDrawer() : closeDrawer());
  mqm.addEventListener && mqm.addEventListener("change", () => { if (!mqm.matches) closeDrawer(false); });
  /* Fix sweep 8: the phone menu closes with Escape (focus back on ☰) and when one of its in-page links is used */
  const closeNav = (f) => { if (!nav.classList.contains("open")) return; nav.classList.remove("open"); mb.setAttribute("aria-expanded", false); if (f) mb.focus(); };
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeNav(true); });
  nav.addEventListener("click", (e) => { const a = e.target.closest("a[href]"); if (a && a.hash && a.pathname === location.pathname) closeNav(false); });
  /* the globe opens the language menu (assets/js/locale.js, loaded on first use); if it cannot load, it flips Nepali and English */
  lb.onclick = () => { if (G.localeMenu) return G.localeMenu(lb); addEventListener("gati:locale-ready", () => G.localeMenu(lb), { once: true });
    if (G.localeReady || document.querySelector("script[data-locale]")) return; const s = document.createElement("script"); s.src = ROOT + "assets/js/locale.js"; s.dataset.locale = "1"; s.onerror = () => G.setLang(G.lang === "ne" ? "en" : "ne"); document.body.appendChild(s); };
  G.setLang = (l) => { G.lang = l; localStorage.setItem("gati-lang", l); document.documentElement.lang = l; G.listeners.forEach((f) => f(l)); };
  /* Regional interface language (Maithili, Bhojpuri, ...): loaded only when chosen, or on the settings page to offer it. */
  try { if (localStorage.getItem("gati-locale") || PAGE === "me") addEventListener("DOMContentLoaded", () => { const s = document.createElement("script"); s.src = ROOT + "assets/js/locale.js"; s.dataset.locale = "1"; document.body.appendChild(s); }); } catch (e) {}
  const save = (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (e) {} };
  G.toggleNum = () => {}; /* retired: numerals follow the language */
  G.setNum = () => {}; /* retired */
  G.setCal = (v) => { G.cal = v; save("gati-cal", v === "bs" ? "bs" : ""); G.listeners.forEach((f) => f(G.lang)); };
  G.setTheme = (t) => { G.themePref = t; save("gati-theme-pref", t); save("gati-theme", ""); applyTheme(); G.listeners.forEach((f) => f(G.lang)); };
  /* Visual swatch picker, reused by the My Gati drawer */
  G.themePicker = () => `<div class="setseg" role="radiogroup" aria-label="${G.lang === "ne" ? "रूप" : "Theme"}">${G.THEMES.map(([k, ne, en]) => `<button type="button" role="radio" class="thsw" data-th="${k}" aria-checked="${G.themePref === k}">${G.lang === "ne" ? ne : en}</button>`).join("")}</div>`;
  G.bindThemePicker = (el) => el.querySelectorAll(".thsw").forEach((b) => (b.onclick = () => { G.setTheme(b.dataset.th); el.querySelectorAll(".thsw").forEach((x) => x.setAttribute("aria-checked", x.dataset.th === G.themePref)); }));
  /* Notifications tab: pushes received (stored by sw.js in the Cache API under gati-pushlog), newest first, plus district subscription */
  const pushLog = () => ("caches" in window ? caches.open("gati-pushlog").then((c) => c.match("pushlog")).then((r) => (r ? r.json() : [])).catch(() => []) : Promise.resolve([]));
  /* Notification centre (in-app, works without any server): active official alerts from data/alerts.json that match this browser's
     choices (followed districts + my district, categories, minimum severity). Unread = sent after the last visit to the centre.
     Optional browser notifications are shown only while a Gati tab is open and only after the person taps "Turn on"; never prompted on load.
     Background push stays behind the push flag until a sender service exists. Gati relays; every item keeps its source and source time. */
  const NP = "gati-notif-prefs", NSEEN = "gati-notif-seen", NDONE = "gati-notif-shown";
  const SEVR = { Extreme: 4, Severe: 3, Moderate: 2, Minor: 1, Unknown: 0 };
  G.notifPrefs = () => { let p = {}; try { p = JSON.parse(localStorage.getItem(NP) || "{}"); } catch (e) {} return { hz: p.hz || [], min: p.min || "Unknown", qf: p.qf || "", qt: p.qt || "", local: !!p.local, nation: p.nation !== false, snd: p.snd !== false, vib: p.vib !== false }; };
  const savePrefs = (p) => { try { localStorage.setItem(NP, JSON.stringify(p)); } catch (e) {} };
  const followed = () => { let w = {}; try { w = JSON.parse(localStorage.getItem("gati-watch") || "{}"); } catch (e) {} const d = (w.d || []).slice(), m = G.district && G.district.get && G.district.get(); if (m && !d.includes(m)) d.unshift(m); return d; };
  const nptMin = () => { const d = new Date(Date.now() + G.tzMs); return d.getUTCHours() * 60 + d.getUTCMinutes(); };
  const hm = (s) => { const m = /^(\d\d):(\d\d)$/.exec(s || ""); return m ? +m[1] * 60 + +m[2] : -1; };
  G.inQuiet = (p) => { const f = hm(p.qf), t = hm(p.qt), n = nptMin(); if (f < 0 || t < 0 || f === t) return false; return f < t ? n >= f && n < t : n >= f || n < t; };
  G.inbox = async () => { const p = G.notifPrefs(), D = followed(); let al = [];
    try { al = (await G.json("data/alerts.json")).alerts; } catch (e) { return { items: [], unread: 0, D }; }
    const seen = (() => { try { return localStorage.getItem(NSEEN) || ""; } catch (e) { return ""; } })(), rd = (() => { try { return JSON.parse(localStorage.getItem("gati-notif-read") || "[]"); } catch (e) { return []; } })();
    const items = al.filter((a) => Date.parse(a.expires) > Date.now() && !a.supersededBy && a.msgType !== "Cancel" && (a.info.en.params || {})["gati:demo"] !== "true")
      .filter((a) => (a.districts.length ? a.districts.some((c) => D.includes(c)) : p.nation) && (!p.hz.length || p.hz.includes(a.hazard || "other")) && (SEVR[a.severity] || 0) >= (SEVR[p.min] || 0))
      .sort((x, y) => (y.sent > x.sent ? 1 : -1)).map((a) => Object.assign({ unread: (!seen || Date.parse(a.sent) > Date.parse(seen)) && !rd.includes(a.identifier), mine: a.districts.some((c) => D.includes(c)) }, a))
      .sort((x, y) => (y.mine - x.mine) || (y.sent > x.sent ? 1 : -1));
    return { items, unread: items.filter((x) => x.unread && !G.calm5(x)).length, D, seen }; };
  /* logo signal pulses faster only while a Severe/Extreme alert is active for the user's own district */
  G.logoHot = async () => { try { const m = G.district && G.district.get && G.district.get(); if (!m) return; const al = (await G.json("data/alerts.json")).alerts || [];
    const hot = al.some((a) => Date.parse(a.expires) > Date.now() && !a.supersededBy && a.msgType !== "Cancel" && (a.info.en.params || {})["gati:demo"] !== "true" && (SEVR[a.severity] || 0) >= 3 && (a.districts || []).includes(m));
    document.documentElement.classList.toggle("alert-hot", hot); } catch (e) {} };
  setTimeout(() => G.logoHot(), 1500);
  async function localNotify() { const p = G.notifPrefs();
    if (!p.local || !("Notification" in window) || Notification.permission !== "granted" || G.inQuiet(p) || !("serviceWorker" in navigator)) return;
    const { items } = await G.inbox(); let done = []; try { done = JSON.parse(localStorage.getItem(NDONE) || "[]"); } catch (e) {}
    const fresh = items.filter((a) => !done.includes(a.identifier)).slice(0, 3); if (!fresh.length) return;
    const reg = await navigator.serviceWorker.getRegistration(); if (!reg) return;
    fresh.forEach((a) => { const i = a.info[G.lang] || a.info.ne; reg.showNotification(i.headline, { body: `${(i.senderName || "").split(" · ")[0]} · ${G.npt(i.params["gati:sourceTime"] || a.sent)}`, tag: a.identifier, silent: !p.snd, vibrate: p.vib ? [200, 100, 200] : [], data: { url: `${ROOT}alerts/${a.identifier}/` }, icon: `${ROOT}assets/img/brand/favicon-64.png` }); });
    try { localStorage.setItem(NDONE, JSON.stringify(done.concat(fresh.map((a) => a.identifier)).slice(-300))); } catch (e) {} }
  /* The notification page itself lives in notif.js (notifications/). */
  G.pushLog = pushLog; G.saveNotifPrefs = savePrefs; G.NDONE = NDONE; G.markDot = () => markDot();
  const setbtn = header.querySelector("#bellbtn");
  const markDot = () => Promise.all([pushLog(), G.inbox()]).then(([PL, ib]) => { const seen = localStorage.getItem(NSEEN) || ""; const n = ib.unread + PL.filter((x) => (x.received || "") > seen).length;
    let d = setbtn.querySelector(".bdot"); if (d) { d.hidden = !n; d.textContent = n ? (n > 9 ? "9+" : G.num(String(n))) : ""; d.classList.toggle("bnum", !!n); }
    setbtn.setAttribute("aria-label", n ? `सूचना र नोटिफिकेसन, ${G.num(String(n))} नयाँ / Alerts & notifications, ${n} new` : "सूचना र नोटिफिकेसन / Alerts & notifications"); }).catch(() => {});
  G.markNotifSeen = () => { try { localStorage.setItem(NSEEN, new Date().toISOString()); } catch (e) {} markDot(); };
  addEventListener("load", () => { markDot(); localNotify().catch(() => {}); });
  /* Accessibility: text size A- / A / A+ (87.5% to 150%, saved) */
  const TS = [87.5, 100, 112.5, 125, 137.5, 150];
  let ts = parseFloat(pref("gati-tsize", "")); if (!TS.includes(ts)) ts = pref("gati-text", "") === "large" ? 125 : 100;
  G.textSize = () => ts;
  G.setTextSize = (v) => { ts = TS.includes(v) ? v : 100; document.documentElement.style.fontSize = ts === 100 ? "" : ts + "%"; document.documentElement.dataset.text = ts > 100 ? "large" : "";
    save("gati-tsize", ts === 100 ? "" : String(ts)); save("gati-text", ""); G.bigText = ts > 100;
    document.querySelectorAll(".tsize").forEach((g) => { g.querySelector('[data-ts="-1"]').disabled = ts <= TS[0]; g.querySelector('[data-ts="1"]').disabled = ts >= TS[TS.length - 1]; g.querySelector('[data-ts="0"]').setAttribute("aria-pressed", ts === 100); const o = g.querySelector("output"); if (o) o.textContent = G.num(String(ts)) + "%"; }); };
  G.stepText = (d) => G.setTextSize(d === 0 ? 100 : TS[Math.max(0, Math.min(TS.length - 1, TS.indexOf(ts) + d))]);
  G.bindTsize = (root) => root.querySelectorAll(".tsize [data-ts]").forEach((b) => (b.onclick = () => G.stepText(+b.dataset.ts)));
  G.bindTsize(header); G.setTextSize(ts);
  G.onLang = (f) => G.listeners.push(f);
  /* Tagline in the tab title follows the language */
  const TAG = ["सही सूचना, सही समयमा ।", "The right alert, right on time."];
  const tagTitle = (l) => { const t = document.title; document.title = l === "en" ? t.replace(TAG[0], TAG[1]) : t.replace(TAG[1], TAG[0]); };
  G.listeners.push(tagTitle); tagTitle(G.lang);

  const DEV = "०१२३४५६७८९";
  G.devNum = () => G.lang === "ne";
  G.num = (s) => (G.devNum() ? String(s).replace(/\d/g, (d) => DEV[d]) : String(s));
  G.esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const MON_NE = ["जनवरी","फेब्रुअरी","मार्च","अप्रिल","मे","जुन","जुलाई","अगस्ट","सेप्टेम्बर","अक्टोबर","नोभेम्बर","डिसेम्बर"];
  const MON_EN = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  /* Format any ISO time in Nepal Time (UTC+5:45). */
  G.npt = (iso) => {
    const d = new Date(new Date(iso).getTime() + G.tzMs);
    const day = d.getUTCDate(), m = d.getUTCMonth(), y = d.getUTCFullYear();
    let h = d.getUTCHours(); const mi = String(d.getUTCMinutes()).padStart(2, "0");
    const bs = G.cal === "bs" && window.BS ? window.BS.toBS(y, m + 1, day) : null;
    if (G.lang === "ne") return G.num(bs ? `${window.BS.MN[bs.m - 1]} ${bs.d}, ${bs.y} · ${h}:${mi}` : `${MON_NE[m]} ${day}, ${y} · ${h}:${mi}`) + " NPT";
    const ap = h >= 12 ? "PM" : "AM"; h = h % 12 || 12;
    return G.num(bs ? `${bs.d} ${window.BS.ME[bs.m - 1]} ${bs.y} BS · ${h}:${mi} ${ap}` : `${day} ${MON_EN[m]} ${y} · ${h}:${mi} ${ap}`) + " NPT";
  };
  G.ago = (iso) => {
    const m = Math.round((Date.now() - new Date(iso)) / 60000);
    if (m < 60) return G.lang === "ne" ? G.num(m) + " मिनेट अघि" : m + " min ago";
    const h = Math.round(m / 60); if (h < 48) return G.lang === "ne" ? G.num(h) + " घण्टा अघि" : h + " h ago";
    const d = Math.round(h / 24); return G.lang === "ne" ? G.num(d) + " दिन अघि" : d + " days ago";
  };
  G.SEV = { Extreme: ["अत्यन्त गम्भीर", "Extreme", "⬢"], Severe: ["गम्भीर", "Severe", "▲"], Moderate: ["मध्यम", "Moderate", "◆"],
            Minor: ["सामान्य", "Minor", "●"], Unknown: ["सूचना", "Info", "ℹ"] };
  G.SEVORDER = ["Extreme", "Severe", "Moderate", "Minor", "Unknown"];
  /* Road status look, shared by dashboard cards, Roads page, map and Route check.
     "none" is kept only for a road whose sources disagree; legends list it only when a road carries it. */
  G.ROADST = { open: ["खुला", "Open"], oneway: ["आंशिक खुला", "Partly open"], blocked: ["बन्द", "Closed"], none: ["पुष्टि नभएको", "Not confirmed"] };
  G.roadStrip = (segs, label, i) => `<span class="rdstrip" role="img" aria-label="${G.esc(label)}" style="--i:${i || 0}"><span class="rdlane">${segs.map((s) => `<i class="rdseg rd-${s.st}" style="flex:${s.w || 1}" title="${G.esc(s.t)}"></i>`).join("")}</span></span>`;
  /* A road closed on one part only: its note opens with "Closed on part of the route: <section>." G.roadWord gives the
     label for one road ("Partly closed"), G.roadPart the section itself when the note names it in a short first sentence. */
  G.roadIsPart = (r) => !!r && r.status === "blocked" && (/^Closed on part of the route/i.test(r.note_en || "") || /^मार्गको केही भाग बन्द/.test(r.note_ne || ""));
  G.roadWord = (r) => { const w = G.roadIsPart(r) ? ["केही भाग बन्द", "Partly closed"] : G.ROADST[r && r.status] || G.ROADST.none; return G.lang === "ne" ? w[0] : w[1]; };
  G.roadPart = (r) => { if (!G.roadIsPart(r)) return ""; const m = /^[^:]{5,60}:\s*([^.।]{5,140})[.।]/.exec(String((G.lang === "ne" ? r.note_ne : r.note_en) || "")); return m ? m[1].trim() : ""; };
  G.roadLegend = (counts) => `<p class="rdleg">${["open", "oneway", "blocked", "none"].filter((k) => k !== "none" || (counts && counts.none)).map((k) => `<span><i class="rdsw rd-${k}"></i>${G.lang === "ne" ? G.ROADST[k][0] : G.ROADST[k][1]}${counts ? ` <b>${G.num(String(counts[k] || 0))}</b>` : ""}</span>`).join("")}</p>`;
  G.SEVCOLOR = { Extreme: "#8E1B14", Severe: "#D93025", Moderate: "#F28C1E", Minor: "#F2C94C", Unknown: "#8F9BB3" };
  G.TRUST = { Official: ["आधिकारिक", "Official", "🛡"], Verified: ["प्रमाणित", "Verified", "✓"], Reported: ["रिपोर्ट गरिएको", "Reported", "❝"],
              Unverified: ["पुष्टि नभएको", "Unverified", "◌"], Corrected: ["सच्याइएको", "Corrected", "✎"], Retracted: ["फिर्ता लिइएको", "Retracted", "✕"],
              Model: ["मोडेल", "Model", "🧮"] };
  G.sevChip = (s) => { const v = G.SEV[s] || G.SEV.Unknown; return `<span class="sev sev-${G.SEV[s] ? s : "Unknown"}"><span aria-hidden="true">${v[2]}</span>${G.lang === "ne" ? v[0] : v[1]}</span>`; };
  G.trustChip = (t) => { const v = G.TRUST[t]; return v ? `<span class="trust t-${t}"><span aria-hidden="true">${v[2]}</span>${G.lang === "ne" ? v[0] : v[1]}</span>` : ""; };
  /* Routine forecast highlight only. A match is not a warning and never becomes a CAP alert. */
  G.stormFlag = (text) => {
    const s = String(text || "");
    const hail = /असिना|\bhail\b/i.test(s), thunder = /मेघगर्जन|चट्याङ|चट्याङ्ग|thunder|lightning/i.test(s);
    if (!hail && !thunder) return "";
    const ne = G.lang === "ne";
    const label = hail && thunder ? (ne ? "मेघगर्जन, चट्याङ वा असिना उल्लेख छ" : "Mentions thunderstorm, lightning or hail")
      : hail ? (ne ? "असिना उल्लेख छ" : "Mentions hail") : (ne ? "मेघगर्जन वा चट्याङ उल्लेख छ" : "Mentions thunderstorm or lightning");
    const svg = `<svg class="wxbolt" width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M13.2 2.2 5 13.2h6.2L9.6 21.8 19.2 9.6h-6.4L13.2 2.2z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>`;
    return `<p class="wxflag">${svg}<span>${label}. ${ne ? "यो सतर्कता सूचना होइन।" : "This is not an alert."}</span></p>`;
  };
  /* Shared verdict scale for Ask Gati answers and Route check: alert (blocked or warning) / caution / clear (open) / info / no_info */
  G.VERDICT = { alert: ["Severe", "सतर्क: अवरोध वा सतर्कता सूचना", "Alert: closed or a notice in force", '<path d="M12 4 2.5 20h19z"/><path d="M12 10v4.5M12 17.5h0"/>'], caution: ["Moderate", "सावधानी", "Caution", '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v5.5M12 16.5h0"/>'], clear: ["Clear", "खुला वा सामान्य", "Open or normal", '<circle cx="12" cy="12" r="8.5"/><path d="m8 12.5 2.8 2.8L16 10"/>'], info: ["Info", "जानकारी", "Information", '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.8h0"/>'], no_info: ["Unknown", "आधिकारिक जानकारी छैन", "No official information", '<circle cx="12" cy="12" r="8.5"/><path d="M9.8 9.5a2.3 2.3 0 1 1 3.2 2.1c-.6.3-1 .8-1 1.4v.5M12 16.8h0"/>'] };
  G.verdictColor = (k) => (k === "Clear" ? "#2E8B57" : k === "Info" ? "#2F6FED" : G.SEVCOLOR[k]);
  G.verdictBadge = (k) => { const v = G.VERDICT[k] || G.VERDICT.no_info; return `<span class="vbadge v-${G.VERDICT[k] ? k : "no_info"}" style="--sc:${G.verdictColor(v[0])}"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${v[3]}</svg>${G.lang === "ne" ? v[1] : v[2]}</span>`; };
  /* Source health: planned | ok | stale | down. Stale = last success older than 3x pollMinutes. */
  G.srcStatus = (src, h) => {
    if (src.status === "live" || src.status === "link" || src.status === "nofeed" || src.status === "listed") return src.status;
    if (src.status === "planned" || !src.url) return "planned";
    h = h || {};
    if (!h.lastSuccess) return "down";
    const age = (Date.now() - new Date(h.lastSuccess)) / 60000;
    if (age > 3 * src.pollMinutes) return "stale";
    return h.lastChecked && h.lastChecked > h.lastSuccess ? "stale" : "ok";
  };
  /* Several scripts on one page ask for the same file (the home page asked for alerts.json about ten times).
     Each file is downloaded once per burst and every caller gets its own parsed copy, so one script changing its
     copy cannot affect another. The shared download is forgotten after 20 seconds, so later refreshes still fetch. */
  const JTXT = {};
  const rawText = (p) => { const hit = JTXT[p]; if (hit && Date.now() - hit.t < 20000) return hit.p;
    /* Hourly readings (scripts/fetch_rivers.py) are published on the bot/live branch. Use them when they can be reached
       and are newer than the copy this site shipped with; otherwise the shipped copy, which states its own date. */
    const live = LIVE[p] && navigator.onLine !== false ? Promise.all([shipped(p), liveText(LIVE[p])]).then(([own, lv]) => {
      try { const a = JSON.parse(own), b = lv && JSON.parse(lv); if (!b || b.error) return own;
        if (p === "data/rivers.json") return b.gauges && b.gauges.length && String(b.as_of_iso || "") > String(a.as_of_iso || a.as_of || "") ? lv : own;
        return b.series && Object.keys(b.series).length ? lv : own; } catch (e) { return own; } }) : null;
    const req = live || shipped(p);
    JTXT[p] = { t: Date.now(), p: req }; req.catch(() => { if (JTXT[p] && JTXT[p].p === req) delete JTXT[p]; });
    return req; };
  const LIVE = { "data/rivers.json": "rivers.json", "data/river-history.json": "river-history.json" };
  const liveText = (f) => { const c = new AbortController(), k = setTimeout(() => c.abort(), 4000);
    return fetch("https://raw.githubusercontent.com/nirajbhusal/gati-alerts/bot/live/" + f, { cache: "no-store", signal: c.signal }).then((r) => (r.ok ? r.text() : null)).catch(() => null).finally(() => clearTimeout(k)); };
  const shipped = (p) => fetch(ROOT + p, { cache: "no-cache" }).then((r) => {
      if (p === "data/alerts.json" && navigator.onLine) try { localStorage.setItem("gati-last-sync", new Date().toISOString()); } catch (e) {}
      return r.text(); });
  /* Road status words. The pages count, colour and warn on "blocked" alone, so a file that says "closed" (or the like)
     must never read as an open road: it is turned into "blocked" as it is loaded, and a missing or unknown word reads
     "not confirmed". scripts/road_status.py keeps the same list for the data files. */
  const ROADSAME = { open: "open", oneway: "oneway", blocked: "blocked", none: "none", night: "night", closed: "blocked", block: "blocked", shut: "blocked", "one-way": "oneway", partial: "oneway" };
  G.roadStatus = (s) => { const k = String(s == null ? "" : s).trim().toLowerCase(); return Object.prototype.hasOwnProperty.call(ROADSAME, k) ? ROADSAME[k] : "none"; };
  const rdFile = (p, d) => { if (p === "data/roads.json" && d && Array.isArray(d.routes)) d.routes.forEach((r) => { r.status = G.roadStatus(r.status); }); return d; };
  /* data/road-shared.json: a closed stretch that several roads use, when the police notice names only one of them. The roads
     under "also" follow the named road: closed while it is closed there, open again when that ends. The daily update writes
     them as open, since the notice does not name them, so this runs on every read. scripts/road_status.py does the same. */
  G.roadShare = (d, S, now) => { const t = now || Date.now(), by = {}; if (!d || !Array.isArray(d.routes) || !S || !Array.isArray(S.closures)) return d; d.routes.forEach((r) => { by[r.id] = r; });
    S.closures.forEach((c) => { const src = by[c.road] || {}, note = src.note_en || "", named = note.includes(c.names), until = Date.parse(c.until); let end = until;
      if (named) for (const m of note.matchAll(/\b(\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* (\d{4})/g)) end = Math.max(end, Date.UTC(+m[3], "JanFebMarAprMayJunJulAugSepOctNovDec".indexOf(m[2]) / 3, +m[1] + 1) - 20700e3 - 1e3);
      const st = G.roadStatus(src.status), on = (st === "blocked" || st === "oneway") && named && t <= end, k = end > until ? "later_" : "part_";
      c.also.forEach((id) => { const r = by[id]; if (!r) return; const mine = [c.part_en, c.later_en].some((x) => (r.note_en || "").startsWith(x)), s = G.roadStatus(r.status);
        if (on && (s === "open" || s === "none" || mine)) { r.status = st; r.note_ne = c[k + "ne"] + " " + c.rest_ne; r.note_en = c[k + "en"] + " " + c.rest_en; }
        else if (!on && mine) { r.status = "open"; r.note_ne = c.open_ne; r.note_en = c.open_en; } }); });
    return d; };
  const rawJson = (p) => p !== "data/roads.json" ? rawText(p).then((s) => wxFile(p, JSON.parse(s)))
    : Promise.all([rawText(p), rawText("data/road-shared.json").then(JSON.parse).catch(() => null)]).then(([s, S]) => G.roadShare(rdFile(p, JSON.parse(s)), S));
  G.rawJson = rawJson;   /* the file as published, without the road overlay G.json adds to roads.json */
  /* DoR NAVIGATE overlay: data/navigate.json "routes" (resolved by scripts/fetch_navigate.py: newer report wins,
     disagreement in the same window = not confirmed with both sources) is applied on top of data/roads.json. */
  G.json = (p) => p !== "data/roads.json" ? rawJson(p) : Promise.all([rawJson(p), rawJson("data/navigate.json").catch(() => null)]).then(([RD, NV]) => {
    if (!RD || !NV) return RD;
    RD.navigate = NV;
    const LB = { open: ["खुला", "open"], oneway: ["आंशिक", "partial"], blocked: ["बन्द", "closed"], none: ["पुष्टि नभएको", "not confirmed"] };
    (RD.routes || []).forEach((r) => { const x = NV.routes && NV.routes[r.id]; if (!x || x.winner === "agree" || x.winner === "police") return;
      x.police = G.roadStatus(x.police); x.status = G.roadStatus(x.status); if (x.navigate !== "partial") x.navigate = G.roadStatus(x.navigate);
      r.nav = x; r.status = x.status; r.sources = [...new Set([...(r.sources || []), "dor"])];
      const it = (NV.items || []).find((i) => i.id === x.item) || {};
      const ne = x.winner === "conflict" ? `पुष्टि नभएको: नेपाल प्रहरी (${LB[x.police][0]}) र सडक विभाग NAVIGATE (${LB[x.navigate === "partial" ? "oneway" : x.navigate][0]}) उही समयमा फरक भन्छन्; दुवै स्रोत हेर्नुहोस्।` : `सडक विभाग NAVIGATE (${LB[x.status][0]}, ${it.location || ""}) नेपाल प्रहरीको सूचनाभन्दा नयाँ छ।`;
      const en = x.winner === "conflict" ? `Not confirmed: Nepal Police (${LB[x.police][1]}) and DoR NAVIGATE (${LB[x.navigate === "partial" ? "oneway" : x.navigate][1]}) disagree in the same window; see both sources.` : `DoR NAVIGATE (${LB[x.status][1]}, ${it.location || ""}) is newer than the Nepal Police notice.`;
      r.note_ne = ne + " " + (r.note_ne || ""); r.note_en = en + " " + (r.note_en || ""); });
    return RD;
  });

  /* Demo mode (?demo=1): load the client-side scenario before page scripts run. */
  if (/[?&]demo=/.test(location.search) || sessionStorage.getItem("gati-demo-start")) {
    const x = new XMLHttpRequest(); x.open("GET", ROOT + "assets/js/demo.js", false);
    try { x.send(); if (x.status === 200) (0, eval)(x.responseText); } catch (e) {}
  }
  /* PWA: manifest, service worker, offline banner with the last-known state. */
  const mf = document.createElement("link"); mf.rel = "manifest"; mf.href = ROOT + "manifest.webmanifest"; document.head.append(mf);
  if ("serviceWorker" in navigator && location.protocol === "https:") { const hadCtl = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register(ROOT + "sw.js", { scope: ROOT }).catch(() => {});
    /* New build took over: offer a refresh (only when an older version was controlling this page) */
    navigator.serviceWorker.addEventListener("controllerchange", () => { if (!hadCtl || document.querySelector(".swtoast")) return;
      const t = document.createElement("button"); t.type = "button"; t.className = "swtoast"; t.textContent = "नयाँ संस्करण उपलब्ध · New version, tap to refresh"; t.onclick = () => location.reload(); document.body.append(t); }); }
  const off = document.createElement("div"); off.className = "offline"; off.setAttribute("role", "status"); off.hidden = true;
  (document.querySelector(".gdatebar") || header).after(off);
  const offDraw = () => {
    const last = localStorage.getItem("gati-last-sync");
    off.innerHTML = `<div class="wrap">${G.lang === "ne"
      ? `हजुर अहिले अफलाइन हुनुहुन्छ। यहाँ पछिल्लो पटक सुरक्षित गरिएको अवस्था देखाइएको छ${last ? " (" + G.npt(last) + ")" : ""}। यो पुरानो हुन सक्छ।`
      : `You are offline. This shows the last saved state${last ? " (" + G.npt(last) + ")" : ""}. It may be out of date.`}</div>`;
    off.hidden = navigator.onLine;
  };
  addEventListener("online", offDraw); addEventListener("offline", offDraw); G.onLang(offDraw); offDraw();

})();
/* Accessibility: read aloud with speechSynthesis on alert cards and Feed cards (ne-NP voice if the device has one, else English) */
(function () {
  const G = window.Gati; if (!G || !("speechSynthesis" in window)) return;
  const T = (ne, en) => (G.lang === "ne" ? ne : en);
  let cur = null;
  const voice = () => { const v = speechSynthesis.getVoices(); return v.find((x) => /^ne(-|_|$)/i.test(x.lang)) || null; };
  function stop() { speechSynthesis.cancel(); if (cur) { cur.setAttribute("aria-pressed", "false"); cur = null; } }
  function speak(btn, el) {
    if (cur === btn) { stop(); return; } stop();
    const clone = el.cloneNode(true); clone.querySelectorAll(".tts,.rail,button,.fbg,script,.tdkey,.tdwx,.tdggs,.trust,.stalechip,svg").forEach((n) => n.remove());
    const words = (n) => { if (!n) return ""; const c = n.cloneNode(true); c.querySelectorAll(".tts,button,svg,.trust,.stalechip,.tdwx,.tdtb,.tdsep" + (n.closest(".td-rd") ? ",.tdseg" : "") + (n.closest(".td-rv") ? ",.tdkey" : "")).forEach((x) => x.remove()); c.querySelectorAll("*").forEach((x) => x.append(" ")); return c.textContent.replace(/\s+/g, " ").trim(); };
    const today = el.classList.contains("tdcard") ? [words(el.querySelector(".tdhead")), ...[...el.querySelectorAll(".tdrow")].map((r) => `${words(r.querySelector(".tdk"))}: ${words(r.querySelector(".tdv"))}.`)].join(" ") : "";
    const text = (today || clone.innerText).replace(/\s+/g, " ").trim().slice(0, 1500).replace(/NPT/g, G.lang === "ne" ? "नेपाली समय" : "Nepal time").replace(/°/g, G.lang === "ne" ? " डिग्री" : " degrees");
    const nv = voice(), u = new SpeechSynthesisUtterance(nv || G.lang === "en" ? text : text);
    if (G.lang === "ne" && nv) { u.voice = nv; u.lang = nv.lang; } else if (G.lang === "ne") { u.lang = "ne-NP"; } else u.lang = "en-US";
    if (G.lang === "ne" && !nv) { const en = speechSynthesis.getVoices().find((x) => /^en/i.test(x.lang)); if (!speechSynthesis.getVoices().some((x) => /^(ne|hi)/i.test(x.lang)) && en) { u.voice = en; u.lang = en.lang; } }
    u.onend = u.onerror = () => { if (cur === btn) stop(); };
    cur = btn; btn.setAttribute("aria-pressed", "true"); speechSynthesis.speak(u);
  }
  function mk(el, cls) {
    if (el.dataset.tts) return; el.dataset.tts = "1";
    const b = document.createElement("button"); b.type = "button"; b.className = "tts " + cls; b.setAttribute("aria-pressed", "false");
    const lab = () => { b.innerHTML = `<span aria-hidden="true">🔊</span><span class="ttsl">${T("सुन्नुहोस्", "Listen")}</span>`; b.setAttribute("aria-label", T("ठूलो स्वरमा पढ्नुहोस्", "Read aloud")); };
    lab(); G.onLang && G.onLang(lab);
    b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); speak(b, el.classList.contains("rail") ? el.parentElement : el); };
    if (el.classList.contains("rail")) el.prepend(b); else { const h = el.querySelector(".ahead") || el.querySelector(".tdhead"); if (h) { b.classList.add("ttsi"); h.appendChild(b); } else el.appendChild(b); }
  }
  function scan() { document.querySelectorAll("article.alert").forEach((a) => mk(a, "ttsa")); document.querySelectorAll(".rail").forEach((r) => mk(r, "ttsr")); document.querySelectorAll(".tdcard").forEach((c) => mk(c, "ttsd")); }
  new MutationObserver(() => { clearTimeout(scan.t); scan.t = setTimeout(scan, 150); }).observe(document.body, { childList: true, subtree: true });
  scan(); speechSynthesis.getVoices(); addEventListener("pagehide", stop);
})();
(function () { const G = window.Gati; if (!G || G.push) return; const s = document.createElement("script"); s.src = G.root + "assets/js/push.js"; document.body.appendChild(s); if (!G.motion) { G.motion = 1; const m = document.createElement("script"); m.src = G.root + "assets/js/motion.js"; document.body.appendChild(m); } })();
/* Home screen install: the browser's own prompt is kept so a page can offer it from a button (G.install). Nothing is shown here. */
(function () { const G = window.Gati; if (!G) return; let ev = null;
  const alone = () => { try { return matchMedia("(display-mode: standalone)").matches || navigator.standalone === true; } catch (e) { return false; } };
  if (alone()) document.documentElement.classList.add("ga-alone");
  G.install = { alone, can: () => !!ev, ios: () => /iphone|ipad|ipod/i.test(navigator.userAgent || "") && !alone(), go: () => { if (!ev) return Promise.resolve(false); const e = ev; ev = null; e.prompt(); return e.userChoice.then((c) => c && c.outcome === "accepted").catch(() => false); } };
  addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); ev = e; try { dispatchEvent(new Event("gati:install")); } catch (x) {} });
  addEventListener("appinstalled", () => { ev = null; document.documentElement.classList.add("ga-alone"); try { dispatchEvent(new Event("gati:install")); } catch (x) {} });
})();
/* Ask pop-up (loaded on every page that uses common.js) */
(function () { const G = window.Gati; if (!G) return; const q = document.createElement("script"); q.src = G.root + "assets/js/search.js"; q.defer = true; document.body.appendChild(q); })();
(function () { const G = window.Gati; if (!G) return; const s = document.createElement("script"); s.src = G.root + "assets/js/askpop.js"; s.defer = true; document.body.appendChild(s); })();
/* Profile & Settings: the old My Gati drawer and Settings sheet are one page now (me/). */
(function () { const G = window.Gati; if (G) G.myGati = { open: () => { location.href = G.root + "me/"; } }; })();

/* Share: native Web Share where available, otherwise a minimal sheet (copy link, Facebook, X, WhatsApp, Viber) with monochrome icons. */
(function () {
  const G = window.Gati; if (!G) return;
  const T = (ne, en) => (G.lang === "ne" ? ne : en);
  const SV = (d, fill) => `<svg viewBox="0 0 24 24" width="22" height="22" ${fill ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"'} aria-hidden="true">${d}</svg>`;
  const IC = {
    link: SV('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'),
    fb: SV('<path d="M14 8h2.5V4.5H14A3.5 3.5 0 0 0 10.5 8v2.5H8V14h2.5v6H14v-6h2.5l.5-3.5h-3V8.5c0-.3.2-.5.5-.5z"/>'),
    x: SV('<path d="M4 4l16 16M20 4 4 20"/>'),
    wa: SV('<path d="M4.5 19.5l1.2-3.6A8 8 0 1 1 8.4 18.6z"/><path d="M9.2 8.6c.2 2.6 3.6 6 6.2 6.2l.9-1.6-2-1-1 .8a5 5 0 0 1-2.3-2.3l.8-1-1-2z"/>'),
    vb: SV('<path d="M12 3.5c4.7 0 8 2.3 8 7s-3.3 7-8 7c-.8 0-1.5 0-2.2-.2L6.5 20v-3.3C4.9 15.5 4 13.3 4 10.5c0-4.7 3.3-7 8-7z"/><path d="M9.5 8.5c.3 2.6 2.4 4.7 5 5l.8-1.2-1.6-.9-.8.6a3.6 3.6 0 0 1-1.9-1.9l.6-.8-.9-1.6z"/>'),
    share: SV('<circle cx="6" cy="12" r="2.3"/><circle cx="18" cy="6" r="2.3"/><circle cx="18" cy="18" r="2.3"/><path d="m8 11 8-4M8 13l8 4"/>') };
  G.SHAREICON = IC.share;
  let sh = null;
  function sheet(url, text) {
    const u = encodeURIComponent(url), tx = encodeURIComponent(text || document.title);
    if (!sh) { sh = document.createElement("div"); sh.className = "shs"; sh.setAttribute("role", "dialog"); sh.setAttribute("aria-modal", "true"); sh.hidden = true; document.body.appendChild(sh); }
    sh.innerHTML = `<div class="shback"></div><div class="shpanel"><div class="shhead"><h2>${T("सेयर गर्नुहोस्", "Share")}</h2><button type="button" class="shx" aria-label="${T("बन्द", "Close")}">×</button></div>
      <p class="shurl">${G.esc(url)}</p>
      <div class="shgrid"><button type="button" class="shb" data-copy>${IC.link}<span>${T("लिङ्क कपी", "Copy link")}</span></button>
      <a class="shb" target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=${u}">${IC.fb}<span>Facebook</span></a>
      <a class="shb" target="_blank" rel="noopener" href="https://x.com/intent/post?text=${tx}&url=${u}">${IC.x}<span>X</span></a>
      <a class="shb" target="_blank" rel="noopener" href="https://wa.me/?text=${tx}%20${u}">${IC.wa}<span>WhatsApp</span></a>
      <a class="shb" href="viber://forward?text=${tx}%20${u}">${IC.vb}<span>Viber</span></a></div>
      <p class="meta">${T("सेयर गर्दा मूल स्रोत पनि उल्लेख गर्नुहोस्।", "When sharing, mention the original source.")}</p></div>`;
    const close = () => (sh.hidden = true);
    sh.querySelector(".shback").onclick = close; sh.querySelector(".shx").onclick = close; sh.onkeydown = (e) => e.key === "Escape" && close();
    sh.querySelector("[data-copy]").onclick = async (e) => { const b = e.currentTarget; try { await navigator.clipboard.writeText(url); } catch (x) { const t = document.createElement("textarea"); t.value = url; document.body.append(t); t.select(); document.execCommand("copy"); t.remove(); } b.querySelector("span").textContent = T("कपी भयो", "Copied"); };
    sh.hidden = false; sh.querySelector(".shx").focus();
  }
  G.share = async ({ url = location.href, title = document.title, text = "" } = {}) => {
    if (navigator.share && !G.forceShareSheet) { try { await navigator.share({ title, text, url }); return; } catch (e) { if (e && e.name === "AbortError") return; } }
    sheet(url, text || title);
  };
  /* any element with data-share opens it */
  document.addEventListener("click", (e) => { const b = e.target.closest("[data-share]"); if (!b) return; e.preventDefault(); G.share({ url: b.dataset.share || location.href.split("#")[0], title: b.dataset.title || document.title, text: b.dataset.text || "" }); });
  /* page-level share button at the end of every page */
  const main = document.getElementById("main"), page = document.body.dataset.page;
  if (main && !["stories", "embed"].includes(page)) { const p = document.createElement("div"); p.className = "pgshare"; p.innerHTML = `<button type="button" class="shbtn" data-share="">${IC.share}<span>${T("यो पृष्ठ सेयर गर्नुहोस्", "Share this page")}</span></button>`; main.appendChild(p);
    G.onLang(() => (p.querySelector("span").textContent = T("यो पृष्ठ सेयर गर्नुहोस्", "Share this page"))); }
})();

/* Alert permalink pages: 'Am I affected?' chip under the headline, prefilled with the alert's districts */
(function () { const G = window.Gati; if (!G || document.body.dataset.page !== "alert") return;
  const id = decodeURIComponent(location.pathname.replace(/\/$/, "").split("/").pop());
  G.json("data/alerts.json").then((d) => { const a = d && d.alerts.find((x) => x.identifier === id); if (!a || a.hazard === "earthquake") return;
    const put = () => { const old = document.querySelector(".afxrow"); if (old) old.remove(); const h = document.querySelector("main h1"); if (h) h.insertAdjacentHTML("afterend", `<p class="afxrow">${G.affChip(a.districts)}</p>`); };
    put(); G.onLang(put); }).catch(() => {});
})();

/* Fix sweep: one focus trap for every open modal (Settings, search, district, feed QR/Details, Patro day, share).
   Tab and Shift+Tab cycle inside the topmost visible [aria-modal=true] dialog, and focus that has escaped is pulled back in. */
(function () {
  const vis = (e) => { if (e.hidden || e.closest("[hidden]")) return false; const r = e.getBoundingClientRect(); const c = getComputedStyle(e); return r.width > 0 && r.height > 0 && c.display !== "none" && c.visibility !== "hidden"; };
  const top = () => { const ds = [...document.querySelectorAll('[aria-modal="true"]')].filter(vis); return ds[ds.length - 1]; };
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Tab") return; const d = top(); if (!d) return;
    const f = [...d.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea,[tabindex]:not([tabindex="-1"]),summary')].filter(vis);
    if (!f.length) return; const first = f[0], last = f[f.length - 1], a = document.activeElement;
    if (!d.contains(a)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
    else if (e.shiftKey && a === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
  }, true);
})();

/* Fix sweep: GitHub's unauthenticated search API allows about 10 calls a minute per visitor, so a few page views hit 403.
   G.gh caches each GitHub API answer for 15 minutes and falls back to the last good answer when GitHub refuses. */
(function () { const G = window.Gati; if (!G || G.gh) return;
  G.gh = async (url, opt) => { const k = "gati-gh:" + url; let c = null; try { c = JSON.parse(localStorage.getItem(k) || "null"); } catch (e) {}
    if (c && Date.now() - c.t < 15 * 60e3) return c.j;
    try { const r = await fetch(url, opt); if (!r.ok) throw new Error(r.status); const j = await r.json(); try { localStorage.setItem(k, JSON.stringify({ t: Date.now(), j })); } catch (e) {} return j; }
    catch (e) { if (c) return c.j; throw e; } };
})();

/* Date block directly below the logo, three lines: today in Bikram Sambat, then Gregorian, then live Nepal time (UTC+5:45, no DST), whatever the device zone. */
(function () { const G = window.Gati, el = document.getElementById("gdate"); if (!G || !el) return;
  const GN = ["जनवरी", "फेब्रुअरी", "मार्च", "अप्रिल", "मे", "जुन", "जुलाई", "अगस्ट", "सेप्टेम्बर", "अक्टोबर", "नोभेम्बर", "डिसेम्बर"], GE = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const WS = ["आइत", "सोम", "मङ्गल", "बुध", "बिही", "शुक्र", "शनि"], WSE = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  let tm = 0;
  function draw() { if (!window.BS) return; const ne = G.lang === "ne", N = (x) => G.num(String(x)), t = new Date(Date.now() + G.tzMs);
    const y = t.getUTCFullYear(), m = t.getUTCMonth(), d = t.getUTCDate(), w = t.getUTCDay(), h = t.getUTCHours(), mi = String(t.getUTCMinutes()).padStart(2, "0"), b = BS.toBS(y, m + 1, d);
    const bs = b ? (ne ? `${BS.WN[w]}, ${N(b.d)} ${BS.MN[b.m - 1]} ${N(b.y)} वि.सं.` : `${BS.WE[w]}, ${b.d} ${BS.ME[b.m - 1]} ${b.y} BS`) : "";
    const ad = ne ? `${WS[w]}, ${N(d)} ${GN[m]} ${N(y)}` : `${WSE[w]}, ${d} ${GE[m]} ${y}`;
    const h12 = h % 12 || 12, tt = ne ? `${h < 4 ? "राति" : h < 12 ? "बिहान" : h < 17 ? "दिउँसो" : h < 20 ? "साँझ" : "राति"} ${N(h12)}:${N(mi)} नेपाली समय` : `${h12}:${mi} ${h < 12 ? "AM" : "PM"} NPT`;
    el.innerHTML = `<span class="gbs">${bs}</span><span class="gsub"><span>${ad}</span><span class="gsep" aria-hidden="true"></span><time datetime="${t.toISOString().slice(0, 16)}" + G.tzIso>${tt}</time></span>`;
    clearTimeout(tm); tm = setTimeout(draw, 60000 - (Date.now() % 60000) + 50); }
  if (window.BS) draw(); else { const s = document.createElement("script"); s.src = G.root + "assets/js/bs.js"; s.onload = draw; document.head.appendChild(s); }
  G.listeners.push(() => setTimeout(draw, 0));
  document.addEventListener("visibilitychange", () => { if (!document.hidden) draw(); });
})();

/* Ambient sky (weather card only; the header stays plain), loaded after the shell. gati-sky = "off" turns it off (Profile and settings, Display). */
(function () { const G = window.Gati; if (!G || G.sky) return;
  G.skyOn = () => { try { return localStorage.getItem("gati-sky") !== "off"; } catch (e) { return true; } };
  G.setSky = (on) => { try { if (on) localStorage.removeItem("gati-sky"); else localStorage.setItem("gati-sky", "off"); } catch (e) {} if (G.sky) G.sky.apply(); };
  const s = document.createElement("script"); s.src = G.root + "assets/js/sky.js"; s.defer = true; document.body.appendChild(s); })();

/* Sound (assets/js/sound.js): on unless a person turns it off; a browser lets it play only after the page has been touched. */
(function () { const G = window.Gati; if (!G || G.sound) return; const s = document.createElement("script"); s.src = G.root + "assets/js/sound.js"; s.defer = true; document.body.appendChild(s); })();

/* Page totals and one-tap feedback (assets/js/pulse.js): no cookies, no identifiers; off when the browser asks not to be tracked. */
(function () { const G = window.Gati; if (!G || G.pulse) return; const s = document.createElement("script"); s.src = G.root + "assets/js/pulse.js"; s.defer = true; document.body.appendChild(s); })();

/* One page header for every inner page: the section's picture in its colour, the title, and one line that says what
   the page is for. It reuses the page's own heading and lead, so nothing is reworded; Home, the Feed and Nepal Now
   keep their own tops. The colour is also handed to the page (--pc) so card headings can carry it. */
(function () {
  const G = window.Gati, pg = document.body.dataset.page, main = document.getElementById("main"); if (!G || !main || !pg || /^(home|stories|map|welcome)$/.test(pg) || main.querySelector(".phd")) return;
  const PC = { alerts: "#DC2626", notifications: "#DC2626", weather: "#0F7C86", rivers: "#2B7BD6", earthquakes: "#7C3AED", roads: "#EA7A0C", route: "#EA7A0C", traffic: "#E4572E", flights: "#0EA5E9", trek: "#0F7C86", travel: "#13867F", contacts: "#E11D48", health: "#E11D48", power: "#D97706", safety: "#16a34a", affected: "#0F7C86", report: "#EA7A0C", reports: "#EA7A0C", ask: "#0B1424", lightning: "#D97706", numbers: "#0B1424", replay: "#2B7BD6", "data-stories": "#0E7490", "quake-size": "#7C3AED" };
  const IC = { flights: "route", privacy: "about", reports: "report", settings: "me", account: "account" };
  const h1 = main.querySelector("h1"); if (!h1 || h1.classList.contains("vh")) return;
  const pc = PC[pg] || "#334155"; document.body.style.setProperty("--pc", pc);
  const hero = h1.closest(".hero"), lead = (hero && hero.querySelector(".lead")) || (h1.nextElementSibling && h1.nextElementSibling.matches("p.lead,p.sub") ? h1.nextElementSibling : null);
  const hd = document.createElement("header"); hd.className = "phd"; hd.innerHTML = `<span class="phdi" aria-hidden="true">${G.MIC ? G.MIC(IC[pg] || pg, 28) || G.MIC("about", 28) : ""}</span><div class="phdt"></div>`;
  let top = hero || h1; while (top.parentElement && top.parentElement !== main) top = top.parentElement;   /* the header is always a direct child of the page, never inside a column */
  top.before(hd); const t = hd.querySelector(".phdt"); t.append(h1); if (lead) t.append(lead);
  if (hero) { [...hero.childNodes].forEach((n) => hd.after(n)); hero.remove(); }
  main.classList.add("hasphd");
})();
