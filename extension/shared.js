/* Shared by the popup and the background worker. No data leaves the browser: the extension only reads
   Gati's public files and keeps the chosen district, language and seen alerts in chrome.storage.
   The wording here follows the site's own (assets/js/common.js, hero.js, traffic.js): plain words for what
   may happen, no colour level names, no agency short name on Gati's own lines. */
const SITE = "https://gatialerts.com/";
const TZ_MS = 345 * 60000;                                                    /* Nepal time, UTC+5:45 */
const SEV = { Extreme: ["अत्यन्त गम्भीर", "Extreme", "#8E1B14", 4], Severe: ["गम्भीर", "Severe", "#D93025", 3], Moderate: ["मध्यम", "Moderate", "#F28C1E", 2], Minor: ["सामान्य", "Minor", "#C79A00", 1], Unknown: ["जानकारी", "Info", "#8A99A8", 0] };
const AGENCY = { "hydrology.gov.np": "DHM", "dhm.gov.np": "DHM", "ndrrma.gov.np": "NDRRMA", "neoc.moha.gov.np": "NEOC", "nepalpolice.gov.np": ["नेपाल प्रहरी", "Nepal Police"], "bipadportal.gov.np": "BIPAD", "seismonepal.gov.np": "NSC", "earthquake.usgs.gov": "USGS", "nirajbhusal.github.io": ["गति (प्रमाणित)", "Gati (verified)"] };

/* The five-day weather bulletin on a day it shows nothing anywhere is a forecast, not an alert in force: the site keeps it
   off its top card and out of its counts, and so does the extension (same test as G.calm5 on the site). */
const calm5 = (a) => { if (!/dhm-5day-bulletin/.test((a && a.identifier) || "")) return false; const h = String(((a.info || {}).ne || {}).headline || "");
  return /देशभर कुनै मौसम (चेतावनी|सतर्कता) छैन/.test(h) && !/पहेँलो|सुन्तले|सुन्तला|रातो/.test(h); };

/* An alert counts when it is still in force, has not been replaced, and is Official or Verified.
   Citizen reports that are only "Reported" never reach the extension. */
function activeAlerts(data, district) {
  const now = Date.now();
  return (data && data.alerts ? data.alerts : [])
    .filter((a) => (a.trust === "Official" || a.trust === "Verified") && a.msgType !== "Cancel" && !a.supersededBy && Date.parse(a.expires) > now && !calm5(a))
    .filter((a) => !district || !a.districts || !a.districts.length || a.districts.includes(district))
    .sort((x, y) => (SEV[y.severity] || SEV.Unknown)[3] - (SEV[x.severity] || SEV.Unknown)[3] || (y.sent > x.sent ? 1 : -1));
}
/* Nationwide bulletins name no district; they are listed but do not raise the badge on their own. */
const named = (a) => a.districts && a.districts.length > 0;
const agencyOf = (a, lang) => { const v = AGENCY[a.sender] || a.sender; return Array.isArray(v) ? v[lang === "ne" ? 0 : 1] : v; };

/* Weather levels in plain words (the site's G.wxDo and G.wxSay) */
const WXHZ = { snow: ["हिमपात", "Snow"], rain: ["भारी वर्षा", "Heavy rain"], wind: ["हावाहुरी", "Strong wind"], fog: ["बाक्लो कुहिरो", "Dense fog"], cold: ["शीतलहर", "Cold wave"] };
const wxDo = (lv) => ({ green: ["सतर्कता छैन", "No alert"], yellow: ["मौसम खराब हुन सक्छ", "Bad weather possible"], orange: ["तयार रहनुहोस्", "Be prepared"], red: ["तुरुन्त सुरक्षित हुनुहोस्", "Act now to stay safe"] }[lv] || ["", ""]);
const wxSay = (lv, d) => { const h = WXHZ[d && d.hazard]; if (!h || lv === "green" || !wxDo(lv)[0]) return wxDo(lv);
  return { yellow: [h[0] + " हुन सक्छ", h[1] + " possible"], orange: [h[0] + "को सम्भावना बढी", h[1] + " likely"], red: [h[0] + " हुँदै छ", h[1] + " expected"] }[lv]; };

/* A headline as the site shows it: the agency's short name off the front, and the five-day bulletin's colour names
   turned into what may happen (the site's G.headline). An unfamiliar headline is shown as it is. */
const WXCOL = { ne: [["पहेँलो", "हुन सक्छ", ""], ["सुन्तले", "हुने सम्भावना बढी छ", "तयार रहनुहोस्"], ["रातो", "हुँदै छ", "तुरुन्त सुरक्षित हुनुहोस्"]],
  en: [["yellow", "possible", ""], ["orange", "likely", "be prepared"], ["red", "expected", "act now to stay safe"]] };
function headlineOf(a, lang) {
  const i = (a.info || {})[lang] || (a.info || {}).ne || (a.info || {}).en || {}, h0 = String(i.headline || ""), s = AGENCY[a.sender], cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  const h = typeof s === "string" && h0.indexOf(s + ":") === 0 ? h0.slice(s.length + 1).trim() : h0;
  if (!/dhm-5day-bulletin/.test(a.identifier || "")) return h === h0 ? h : cap(h);
  const ne = /[ऀ-ॿ]/.test(h), d = String(i.description || "");
  if (ne) { if (/देशभर कुनै मौसम (चेतावनी|सतर्कता) छैन/.test(h)) return h.replace(/\s*\(हरियो\)/, "").replace("पाँचै दिन ", "").replace(/चेतावनी/g, "सतर्कता") + "।";
    const hz = /हिमपात/.test(d) ? "हिमपात" : /वर्षा/.test(d) ? "भारी वर्षा" : /हावाहुरी|आँधी/.test(d) ? "हावाहुरी" : "मौसम खराब";
    for (const c of WXCOL.ne) { const m = h.match(new RegExp("^(.*?)\\s+(मा|सम्म)\\s+(.*?)\\s*भाग\\s+" + c[0] + "\\s*\\([^)]*\\),?\\s*(.*)$")); if (m) return `${m[1]} ${m[2]} ${m[3]} भागमा ${hz} ${c[1]}${c[2] ? "; " + c[2] : ""}।${m[4] ? " " + m[4].replace(/चेतावनी छैन$/, "मौसम सतर्कता छैन") + "।" : ""}`; }
    return h; }
  if (/no (weather )?(?:warning|alert) anywhere|no (?:warning|alert) .* (all|five) /i.test(h) && !/yellow|orange|red/i.test(h)) return cap(h.replace(/\s*\(green\)/i, "")) + ".";
  const hz = /snow/i.test(d) ? "Snow" : /rain/i.test(d) ? "Heavy rain" : /wind|storm/i.test(d) ? "Strong wind" : "Bad weather";
  for (const c of WXCOL.en) { const m = h.match(new RegExp("^(.*?)\\s+" + c[0] + "\\s*\\([^)]*\\)\\s+(on|from)\\s+(.*?)(?:;\\s*(.*))?$", "i")); if (m) return `${hz} ${c[1]} in ${m[1]} ${m[2].toLowerCase()} ${m[3]}${c[2] ? "; " + c[2] : ""}.${m[4] ? " " + cap(m[4]).replace(/^No (?:warning|alert)/, "No weather alert") + "." : ""}`; }
  return cap(h);
}

/* Valley traffic: where the clock stands against the rush hours the traffic police gave (data/traffic.json, the site's
   traffic.js). The extension measures nothing. k: "rush" inside a window, "calm" outside one, "off" on a day offices are closed. */
function rushStatus(doc, now, lang) {
  const DEV = "०१२३४५६७८९", T = (ne, en) => (lang === "ne" ? ne : en), N = (v) => (lang === "ne" ? String(v).replace(/\d/g, (c) => DEV[c]) : String(v));
  const WN = ["आइतबार", "सोमबार", "मङ्गलबार", "बुधबार", "बिहीबार", "शुक्रबार", "शनिबार"], WE = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const hour = (h) => { const h12 = h % 12 || 12; return lang === "ne" ? `${h < 12 ? "बिहान" : "साँझ"} ${N(h12)} बजे` : `${h12} ${h < 12 ? "AM" : "PM"}`; };
  const d = new Date(now + TZ_MS), h = d.getUTCHours() + d.getUTCMinutes() / 60, dow = d.getUTCDay(), off = doc.rush.offdays || [];
  const W = (doc.rush.windows || []).map(([a, b]) => ({ a, b, am: a < 12 }));
  const span = () => W.map((w) => T(`${hour(w.a)}देखि ${N(w.b % 12 || 12)} बजेसम्म`, `${w.a % 12 || 12} to ${hour(w.b)}`)).join(T(" र ", " and "));
  if (off.includes(dow)) return { k: "off", head: T(`आज ${WN[dow]}, कार्यालय बिदा`, `It is ${WE[dow]}, offices are closed`), sub: T(`कार्यालय खुल्ने दिन ${span()} भिड हुन्छ`, `On office days the rush is ${span()}`) };
  const cur = W.find((w) => h >= w.a && h < w.b);
  if (cur) return { k: "rush", head: cur.am ? T("अहिले बिहानको भिडको समय हो", "It is the morning rush now") : T("अहिले साँझको भिडको समय हो", "It is the evening rush now"), sub: T(`${hour(cur.b)}सम्म`, `Until ${hour(cur.b)}`) };
  const nxt = W.find((w) => h < w.a);
  if (nxt) return { k: "calm", head: T("अहिले भिडको समय होइन", "It is not rush hour now"), sub: nxt.am ? T(`बिहानको भिड ${N(nxt.a % 12 || 12)} बजे सुरु हुन्छ`, `The morning rush starts at ${hour(nxt.a)}`) : T(`साँझको भिड ${N(nxt.a % 12 || 12)} बजे सुरु हुन्छ`, `The evening rush starts at ${hour(nxt.a)}`) };
  let k = 1; while (k < 7 && off.includes((dow + k) % 7)) k++;
  const nd = (dow + k) % 7, f = W[0];
  return { k: "calm", head: T("आजको भिडको समय सकियो", "Today's rush hours are over"), sub: !f ? "" : k === 1 ? T(`भोलि ${hour(f.a)} फेरि सुरु हुन्छ`, `It starts again at ${hour(f.a)} tomorrow`) : T(`${WN[nd]} ${hour(f.a)} फेरि सुरु हुन्छ`, `It starts again at ${hour(f.a)} on ${WE[nd]}`) };
}

/* Inside Chrome the data comes from the Gati site and the settings live in chrome.storage. Opened as a plain page
   (a preview of the popup in a tab), the same files are read from the copy beside this folder, the settings stay in that
   page, and ?lang=, ?theme= and ?district= set them. */
const IN_EXT = typeof chrome !== "undefined" && !!(chrome.runtime && chrome.runtime.id);
const PLAIN = {};
if (!IN_EXT) { try { const q = new URLSearchParams(location.search); ["lang", "theme", "district"].forEach((k) => { if (q.has(k)) PLAIN[k] = q.get(k); }); } catch (e) { /* no address to read */ } }
async function loadJson(path) { const r = await fetch((IN_EXT ? SITE : "../") + path, { cache: "no-store" }); if (!r.ok) throw new Error(path + " " + r.status); return r.json(); }
const getStore = (keys) => (IN_EXT ? new Promise((res) => chrome.storage.local.get(keys, res)) : Promise.resolve(Object.assign({}, PLAIN)));
const setStore = (obj) => (IN_EXT ? new Promise((res) => chrome.storage.local.set(obj, res)) : Promise.resolve(Object.assign(PLAIN, obj)));
const askCheck = () => { if (IN_EXT) chrome.runtime.sendMessage("check"); };
