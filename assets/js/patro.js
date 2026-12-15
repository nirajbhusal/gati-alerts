/* /patro/: BS month view (Gregorian toggle), week view. Holidays only from data/calendar.json (cited);
   tithi omitted (no citable source); Kathmandu sunrise/sunset computed (NOAA solar equations);
   hazard dots from data/alerts.json (onset to expires). Seasonal bands are approximate. */
(async function () {
  const G = window.Gati, BS = window.BS, esc = G.esc, R = G.root;
  const T = (ne, en) => (G.lang === "ne" ? ne : en);
  const [cal, al] = await Promise.all([G.json("data/calendar.json").catch(() => ({ entries: [], seasons: [] })), G.json("data/alerts.json").catch(() => ({ alerts: [] }))]);
  let alerts = al.alerts;
  const MON_NE = ["जनवरी","फेब्रुअरी","मार्च","अप्रिल","मे","जुन","जुलाई","अगस्ट","सेप्टेम्बर","अक्टोबर","नोभेम्बर","डिसेम्बर"];
  const MON_EN = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  const WS_NE = ["आइत", "सोम", "मङ्गल", "बुध", "बिही", "शुक्र", "शनि"], WS_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const iso = (y, m, d) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  const DAY = 864e5;
  const t = BS.todayNP();
  let mode = G.cal === "ad" && localStorage.getItem("gati-patro-cal") === "ad" ? "ad" : (localStorage.getItem("gati-patro-cal") || "bs");
  let view = localStorage.getItem("gati-patro-view") || "month";
  const tb = BS.toBS(t.y, t.m, t.d);
  let cur = { y: mode === "bs" ? tb.y : t.y, m: mode === "bs" ? tb.m : t.m };
  let weekStart = Date.UTC(t.y, t.m - 1, t.d) - new Date(Date.UTC(t.y, t.m - 1, t.d)).getUTCDay() * DAY;
  let sel = null;

  /* Sunrise/sunset for Kathmandu (27.7172 N, 85.3240 E), NOAA algorithm, zenith 90.833 deg, output NPT. */
  const LAT = 27.7172, LON = 85.324, rad = Math.PI / 180;
  function sun(ms) {
    const n = Math.round(ms / DAY + 2440587.5 - 2451545.0 + 0.0008); /* ms = 00:00 UTC of the date */
    const Jt = n - LON / 360; const M = (357.5291 + 0.98560028 * Jt) % 360;
    const C = 1.9148 * Math.sin(M * rad) + 0.02 * Math.sin(2 * M * rad) + 0.0003 * Math.sin(3 * M * rad);
    const lam = (M + C + 180 + 102.9372) % 360;
    const Jtr = 2451545.0 + Jt + 0.0053 * Math.sin(M * rad) - 0.0069 * Math.sin(2 * lam * rad);
    const dec = Math.asin(Math.sin(lam * rad) * Math.sin(23.44 * rad));
    const cw = (Math.sin(-0.833 * rad) - Math.sin(LAT * rad) * Math.sin(dec)) / (Math.cos(LAT * rad) * Math.cos(dec));
    const w = Math.acos(cw) / rad;
    const toNPT = (j) => { const d = new Date((j - 2440587.5) * DAY + G.tzMs); return `${d.getUTCHours()}:${String(d.getUTCMinutes()).padStart(2, "0")}`; };
    return [toNPT(Jtr - w / 360), toNPT(Jtr + w / 360)];
  }
  const ms = (s) => Date.parse(s + "T00:00:00Z");
  const hol = {}; (cal.entries || []).forEach((e) => (hol[e.date_ad] = hol[e.date_ad] || []).push(e));
  function seasonsOn(adIso) {
    const md = adIso.slice(5);
    return (cal.seasons || []).filter((s) => s.from_ad ? adIso >= s.from_ad && adIso <= s.to_ad
      : s.from_md <= s.to_md ? md >= s.from_md && md <= s.to_md : md >= s.from_md || md <= s.to_md);
  }
  function alertsOn(adIso) {
    const a0 = ms(adIso) - G.tzMs, a1 = a0 + DAY;
    return alerts.filter((a) => {
      const i = a.info.en, s = Date.parse(i.onset || i.effective || a.sent), e = Date.parse(a.expires);
      return s < a1 && e > a0 && a.msgType !== "Cancel";
    });
  }
  const SR = { Extreme: 0, Severe: 1, Moderate: 2, Minor: 3, Unknown: 4 };
  function day(msUTC) {
    const d = new Date(msUTC), y = d.getUTCFullYear(), m = d.getUTCMonth() + 1, dd = d.getUTCDate();
    const b = BS.toBS(y, m, dd), ad = iso(y, m, dd);
    return { ms: msUTC, ad, y, m, d: dd, bs: b, wd: d.getUTCDay(), hol: hol[ad] || [], al: alertsOn(ad), se: seasonsOn(ad), sun: sun(msUTC) };
  }
  function range() {
    if (view === "week") return [...Array(7)].map((_, k) => weekStart + k * DAY);
    let a, n;
    if (mode === "bs") { const s = BS.toAD(cur.y, cur.m, 1); a = Date.UTC(s.y, s.m - 1, s.d); n = BS.len(cur.y, cur.m); }
    else { a = Date.UTC(cur.y, cur.m - 1, 1); n = new Date(Date.UTC(cur.y, cur.m, 0)).getUTCDate(); }
    return [...Array(n)].map((_, k) => a + k * DAY);
  }
  const bsLab = (b) => (G.lang === "ne" ? `${BS.MN[b.m - 1]} ${G.num(b.d)}, ${G.num(b.y)}` : `${b.d} ${BS.ME[b.m - 1]} ${b.y} BS`);
  const adLab = (x) => (G.lang === "ne" ? G.num(`${MON_NE[x.m - 1]} ${x.d}, ${x.y}`) : `${x.d} ${MON_EN[x.m - 1]} ${x.y}`);
  function title(days) {
    if (view === "week") return `${T("हप्ता", "Week")}: ${mode === "bs" ? bsLab(days[0].bs) : adLab(days[0])} – ${mode === "bs" ? bsLab(days[6].bs) : adLab(days[6])}`;
    if (mode === "bs") { const f = days[0], l = days[days.length - 1];
      return `${G.lang === "ne" ? BS.MN[cur.m - 1] + " " + G.num(cur.y) : BS.ME[cur.m - 1] + " " + cur.y + " BS"} <small>(${T(MON_NE[f.m - 1], MON_EN[f.m - 1].slice(0, 3))}${f.m !== l.m ? "/" + T(MON_NE[l.m - 1], MON_EN[l.m - 1].slice(0, 3)) : ""} ${G.num(l.y)})</small>`; }
    const f = days[0], l = days[days.length - 1];
    return `${T(MON_NE[cur.m - 1], MON_EN[cur.m - 1])} ${G.num(cur.y)} <small>(${T(BS.MN[f.bs.m - 1], BS.ME[f.bs.m - 1])}/${T(BS.MN[l.bs.m - 1], BS.ME[l.bs.m - 1])} ${G.num(l.bs.y)})</small>`;
  }
  const dots = (x) => [...new Set(x.al.map((a) => a.severity))].sort((p, q) => SR[p] - SR[q]).map((s) => `<i class="hdot" style="background:${G.SEVCOLOR[s] || G.SEVCOLOR.Unknown}" title="${esc(T(G.SEV[s][0], G.SEV[s][1]))}"></i>`).join("");
  const bands = (x) => x.se.map((s) => `<i class="band" style="background:${s.colour}" title="${esc(T(s.title_ne, s.title_en))}"></i>`).join("");
  /* Item 9: one holiday band spanning the days of a festival, drawn above each week row */
  const FEST = [["Dashain", "दशैं"], ["Tihar", "तिहार"], ["Chhath", "छठ"]];
  const festOf = (h) => { const f = FEST.find(([en]) => h.title_en.includes(en)); return f ? { k: f[0], ne: f[1], en: f[0] } : { k: h.title_en, ne: h.title_ne, en: h.title_en }; };
  function weeks(days) {
    const slots = [...Array(days[0].wd).fill(null), ...days], out = [];
    for (let i = 0; i < slots.length; i += 7) {
      const wk = slots.slice(i, i + 7), runs = [];
      wk.forEach((x, c) => { if (!x || !x.hol.length) return; const f = festOf(x.hol[0]), r = runs[runs.length - 1];
        if (r && r.k === f.k && r.e === c) r.e = c + 1; else runs.push({ ...f, s: c, e: c + 1, src: x.hol[0] }); });
      if (runs.length) out.push(`<div class="pfest" aria-hidden="true">${runs.map((r) => `<span class="pfb" style="grid-column:${r.s + 1}/${r.e + 1}" title="${esc(T(r.ne, r.en))}">${esc(T(r.ne, r.en))}</span>`).join("")}</div>`);
      out.push(wk.map((x) => (x ? cell(x) : "<div></div>")).join(""));
    }
    return out.join("");
  }
  function cell(x) {
    const today = x.ad === iso(t.y, t.m, t.d);
    const big = mode === "bs" ? G.num(x.bs.d) : G.num(x.d), small = mode === "bs" ? G.num(x.d) : G.num(x.bs.d);
    const aria = `${bsLab(x.bs)} · ${adLab(x)}${x.hol.length ? " · " + x.hol.map((h) => T(h.title_ne, h.title_en)).join(", ") : ""}${x.al.length ? " · " + G.num(x.al.length) + T(" सूचना", " alerts") : ""}`;
    return `<button type="button" class="pday${x.hol.length || x.wd === 6 ? " hol" : ""}${x.hol.length ? " fest" : ""}${x.wd === 6 ? " sat" : ""}${today ? " today" : ""}${sel === x.ad ? " sel" : ""}" data-ad="${x.ad}" aria-label="${esc(aria)}">
      <span class="pbig">${big}</span>${x.hol.length > 1 ? `<span class="pplus">+${G.num(x.hol.length - 1)}</span>` : ""}<span class="psmall">${small}</span>${x.hol.length ? `<span class="pholn" aria-hidden="true">${esc(T(x.hol[0].title_ne, x.hol[0].title_en))}</span>` : ""}
      <span class="pmarks">${dots(x)}</span><span class="pbands">${bands(x)}</span></button>`;
  }
  function weekRow(x) {
    return `<div class="pwrow${x.ad === iso(t.y, t.m, t.d) ? " today" : ""}">
      <div class="pwd"><strong>${T(BS.WN[x.wd], BS.WE[x.wd])}</strong><br>${bsLab(x.bs)}<br><span class="meta">${adLab(x)}</span></div>
      <div>${detail(x, true)}</div></div>`;
  }
  function detail(x, inline) {
    /* Sources for holidays, alerts and seasons are listed once in the notes at the foot, not on every line. */
    const h = x.hol.map((e) => `<li class="pvdh"><i aria-hidden="true"></i><strong>${esc(T(e.title_ne, e.title_en))}</strong><small>${T("सार्वजनिक बिदा", "Public holiday")}</small></li>`).join("");
    /* The same notice is often updated daily; show it once, with how many updates the day has. */
    const seen = new Map();
    x.al.forEach((a) => { const i = a.info[G.lang] || a.info.ne, k = i.headline; if (seen.has(k)) seen.get(k).n++; else seen.set(k, { a, i, n: 1 }); });
    const a = [...seen.values()].map(({ a, i, n }) => `<li class="pvda">${G.sevChip(a.severity)} <a href="${R}alerts/${esc(a.identifier)}/">${esc(i.headline)}</a>
      <small>${G.npt(i.params["gati:sourceTime"] || a.sent)}${n > 1 ? ` · ${T(`${G.num(n - 1)} पटक अद्यावधिक`, `updated ${n - 1} more times`)}` : ""}</small></li>`).join("");
    const s = x.se.map((s) => `<li class="pvds" style="--k:${esc(s.colour)}"><i aria-hidden="true"></i>${esc(T(s.title_ne, s.title_en))}</li>`).join("");
    const sun = `${T("सूर्योदय", "Sunrise")} <b>${t12(sec(x.sun[0]))}</b> · ${T("सूर्यास्त", "Sunset")} <b>${t12(sec(x.sun[1]))}</b>`;
    return `${inline ? "" : `<h3>${T(BS.WN[x.wd], BS.WE[x.wd])} · ${bsLab(x.bs)} · ${adLab(x)}</h3>`}
      <p class="pvdsun"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="13" r="4" fill="#F59E0B"/><path d="M12 4v2M4.9 6.9l1.4 1.4M19.1 6.9l-1.4 1.4M3 20h18" stroke="#F59E0B" stroke-width="2" stroke-linecap="round" fill="none"/></svg>${sun}${x.bs.provisional ? " · " + T("वि.सं. मिति अस्थायी", "BS date provisional") : ""}</p>
      ${h ? `<ul class="plist pvdl">${h}</ul>` : ""}
      ${a ? `<h4>${T("यो दिन लागू सूचना", "Alerts in force this day")}</h4><ul class="plist pvdl">${a}</ul>` : `<p class="meta">${T("यो दिनका लागि गतिमा कुनै सूचना छैन। यसको अर्थ खतरा छैन भन्ने होइन।", "No Gati alert covers this day. That does not mean there is no risk.")}</p>`}
      ${s ? `<ul class="plist pvdl">${s}</ul>` : ""}`;
  }
  /* The look of the Patro (pv2): today on a calendar leaf with the sun's path over Kathmandu, the month in a glass card,
     the seasons with a small picture each, upcoming holidays as small leaves. Sources stay in the notes at the foot. */
  const N = (x) => G.num(String(x));
  const sec = (hm) => { const [h, m] = hm.split(":").map(Number); return h * 60 + m; };
  const t12 = (mins) => { const h = Math.floor(mins / 60) % 24, m = String(mins % 60).padStart(2, "0"), h12 = h % 12 || 12;
    return T(`${h < 4 ? "राति" : h < 12 ? "बिहान" : h < 17 ? "दिउँसो" : h < 20 ? "साँझ" : "राति"} ${N(h12)}:${N(m)}`, `${h12}:${m} ${h < 12 ? "AM" : "PM"}`); };
  const leaf = (mon, d, wk, cls) => `<span class="pvleaf${cls ? " " + cls : ""}" aria-hidden="true"><small>${mon}</small><b>${d}</b><i>${wk}</i></span>`;
  function sunArc(rise, set, now) {
    /* the sun's path from sunrise to sunset as an arc over the horizon; the sun sits where it is now, the moon shows at night */
    const f = (now - rise) / (set - rise), day = f >= 0 && f <= 1, a = Math.PI * (1 - Math.min(1, Math.max(0, f)));
    const x = (150 + 120 * Math.cos(a)).toFixed(1), y = (92 - 78 * Math.sin(a)).toFixed(1);
    return `<svg class="pvarc" viewBox="0 0 300 104" aria-hidden="true" focusable="false">
      <defs><linearGradient id="pvsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F5B301" stop-opacity=".28"/><stop offset="1" stop-color="#F5B301" stop-opacity="0"/></linearGradient></defs>
      <path d="M30 92 A120 78 0 0 1 270 92Z" fill="url(#pvsky)"/>
      <path d="M30 92 A120 78 0 0 1 270 92" fill="none" stroke="currentColor" stroke-opacity=".28" stroke-width="2" stroke-dasharray="3 6" stroke-linecap="round"/>
      ${day ? `<path d="M30 92 A120 78 0 0 1 ${x} ${y}" fill="none" stroke="#F5A300" stroke-width="3.5" stroke-linecap="round"/>` : ""}
      <path d="M8 92H292" stroke="currentColor" stroke-opacity=".35" stroke-width="2" stroke-linecap="round"/>
      <path d="M8 92h40l18-14 12 8 16-18 20 16 14-8 22 16h142" fill="none" stroke="currentColor" stroke-opacity=".18" stroke-width="2" stroke-linejoin="round"/>
      ${day ? `<g transform="translate(${x} ${y})"><circle r="15" fill="#F5B301" opacity=".25"/><circle r="9.5" fill="#F5A300"/><circle r="9.5" fill="none" stroke="#fff" stroke-width="2"/></g>`
        : `<g transform="translate(246 30)"><path d="M6-10a11 11 0 1 0 6 20A13 13 0 0 1 6-10z" fill="#9AA6BE"/><circle cx="-26" cy="-8" r="1.6" fill="#9AA6BE"/><circle cx="-44" cy="10" r="1.2" fill="#9AA6BE"/></g>`}
    </svg>`;
  }
  const SEAS_ICON = [
    [/monsoon/i, `<path d="M12 27a8 8 0 0 1 1-16 10 10 0 0 1 19 3 7 7 0 0 1-1 13z" fill="#fff" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M15 32l-2 4M22 32l-2 4M29 32l-2 4" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>`],
    [/fog/i, `<circle cx="22" cy="15" r="7" fill="#fff" stroke="currentColor" stroke-width="2.2"/><path d="M8 23h28M11 28h24M8 33h20" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>`],
    [/avalanche/i, `<path d="M5 35l13-22 7 11 4-6 10 17z" fill="#fff" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M14 20l4-7 4 6-3 2-2-2z" fill="currentColor"/><circle cx="31" cy="12" r="1.8" fill="currentColor"/><circle cx="35" cy="17" r="1.4" fill="currentColor"/>`],
    [/fire/i, `<path d="M20 36c-6 0-9-4-9-9 0-6 6-9 6-15 4 3 5 6 4 9 2-1 3-3 3-5 4 3 6 7 6 11 0 5-4 9-10 9z" fill="#fff" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M20 33c-2 0-3-1.6-3-3.4 0-2.4 3-4 3-6 2 1.6 3 3.6 3 5.8 0 2-1 3.6-3 3.6z" fill="currentColor"/>`],
    [/travel/i, `<rect x="8" y="9" width="24" height="22" rx="5" fill="#fff" stroke="currentColor" stroke-width="2.2"/><path d="M8 20h24M12 13h16" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="14" cy="26" r="1.8" fill="currentColor"/><circle cx="26" cy="26" r="1.8" fill="currentColor"/><path d="M12 31v4M28 31v4" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>`]];
  const seasIcon = (s) => { const k = SEAS_ICON.find(([re]) => re.test(s.title_en || "")); return `<span class="pvsic" aria-hidden="true"><svg viewBox="0 0 40 40" width="40" height="40">${k ? k[1] : `<circle cx="20" cy="20" r="9" fill="#fff" stroke="currentColor" stroke-width="2.2"/>`}</svg></span>`; };
  function hero() {
    const td = day(Date.UTC(t.y, t.m - 1, t.d)), nowt = new Date(Date.now() + G.tzMs), now = nowt.getUTCHours() * 60 + nowt.getUTCMinutes();
    const rise = sec(td.sun[0]), set = sec(td.sun[1]), len = set - rise;
    const ev = td.hol.length ? `<span class="pvhol"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z" fill="currentColor"/></svg>${td.hol.map((h) => esc(T(h.title_ne, h.title_en))).join(", ")}</span>` : "";
    return `<div class="pvhero">
      <div class="pvhtop">${leaf(T(BS.MN[td.bs.m - 1], BS.ME[td.bs.m - 1].slice(0, 3)), T(N(td.bs.d), td.bs.d), T(BS.WN[td.wd], BS.WE[td.wd].slice(0, 3)))}
        <div class="pvhtx"><em>${T("आज", "Today")}</em><h2>${G.lang === "ne" ? `${BS.MN[td.bs.m - 1]} ${N(td.bs.d)}, ${N(td.bs.y)}` : `${td.bs.d} ${BS.ME[td.bs.m - 1]} ${td.bs.y} BS`}</h2>
          <p>${T(BS.WN[td.wd], BS.WE[td.wd])} · ${adLab(td)}</p>${ev}</div></div>
      <div class="pvsun">${sunArc(rise, set, now)}
        <div class="pvsunl"><span><small>${T("सूर्योदय", "Sunrise")}</small><b>${t12(rise)}</b></span>
          <span class="pvnow"><b id="pclock">${t12(now)}</b><small>${T("काठमाडौँ", "Kathmandu")} · ${T(`दिन ${N(Math.floor(len / 60))} घण्टा ${N(len % 60)} मिनेट`, `${Math.floor(len / 60)} h ${len % 60} min of daylight`)}</small></span>
          <span><small>${T("सूर्यास्त", "Sunset")}</small><b>${t12(set)}</b></span></div></div></div>`;
  }
  function upcoming() {
    const td = iso(t.y, t.m, t.d);
    const up = (cal.entries || []).filter((e) => e.type === "holiday" && e.date_ad > td).sort((a, b) => a.date_ad.localeCompare(b.date_ad)).slice(0, 6);
    return `<div class="pvup"><h3>${T("आउँदा बिदा", "Upcoming holidays")}</h3>${up.length ? `<ul class="pvupl">${up.map((e) => {
      const [y, m, d] = e.date_ad.split("-").map(Number), b = BS.toBS(y, m, d), n = Math.round((Date.parse(e.date_ad) - Date.parse(td)) / DAY), w = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
      return `<li><button type="button" class="pvupb" data-ad="${e.date_ad}">${leaf(T(BS.MN[b.m - 1], BS.ME[b.m - 1].slice(0, 3)), T(N(b.d), b.d), T(WS_NE[w], WS_EN[w]), "sm")}
        <span class="pvupt"><b>${esc(T(e.title_ne, e.title_en))}</b><span>${n === 1 ? T("भोलि", "Tomorrow") : T(`${N(n)} दिनपछि`, `In ${n} days`)}</span></span></button></li>`; }).join("")}</ul>`
      : `<p class="meta">${T("यो वर्षको सूचीमा अरू बिदा छैन", "No more holidays on this year's list")}</p>`}</div>`;
  }
  function side() {
    const el = document.getElementById("pside"); if (!el) return;
    el.innerHTML = hero() + upcoming();
    el.querySelectorAll(".pvupb").forEach((b) => (b.onclick = () => goTo(b.dataset.ad)));
  }
  /* open the month that holds a date and show that day */
  function goTo(ad) {
    const [y, m, d] = ad.split("-").map(Number), b = BS.toBS(y, m, d);
    view = "month"; cur = mode === "bs" ? { y: b.y, m: b.m } : { y, m }; sel = ad; draw();
  }
  function draw() {
    side();
    const days = range().map(day);
    document.getElementById("ptitle").innerHTML = title(days);
    /* Feature 6: seasonal readiness bands for the days in view (or the next one on quiet months) */
    const MO = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], MN = ["जनवरी", "फेब्रुअरी", "मार्च", "अप्रिल", "मे", "जुन", "जुलाई", "अगस्ट", "सेप्टेम्बर", "अक्टोबर", "नोभेम्बर", "डिसेम्बर"];
    const md = (x) => { const [m, d] = x.split("-").slice(-2).map(Number); return T(`${MN[m - 1]} ${G.num(String(d))}`, `${d} ${MO[m - 1]}`); };
    const inView = (cal.seasons || []).filter((s) => days.some((x) => x.se.includes(s)));
    const showS = inView.length ? inView : (cal.seasons || []).filter((s) => !s.from_ad).map((s) => { const y = new Date(days[days.length - 1].ms).getUTCFullYear(); let st = `${y}-${s.from_md}`; if (st <= days[days.length - 1].ad) st = `${y + 1}-${s.from_md}`; return [st, s]; }).sort((a, b) => a[0].localeCompare(b[0])).slice(0, 1).map((x) => x[1]);
    const seasonHTML = showS.length ? `<div class="pvseas"><h3>${inView.length ? T("यो बेलाको मौसमी जोखिम", "Seasonal risks now") : T("अर्को मौसमी जोखिम", "Next seasonal risk")}</h3><ul>${showS.map((s) => `<li style="--k:${esc(s.colour)}">${seasIcon(s)}<span><b>${esc(T(s.title_ne, s.title_en))}</b><small>${s.from_ad ? md(s.from_ad) : md(s.from_md)} ${T("देखि", "to")} ${s.to_ad ? md(s.to_ad) : md(s.to_md)}${T(" सम्म", "")}</small></span></li>`).join("")}</ul><a class="pvprep" href="${G.root}safety/">${T("तयारी कसरी गर्ने", "How to prepare")} <span aria-hidden="true">→</span></a></div>` : "";
    const g = document.getElementById("pgrid");
    if (view === "week") g.innerHTML = `<div class="pweek">${days.map(weekRow).join("")}</div>` + seasonHTML;
    else g.innerHTML = `<div class="pmonth">${(G.lang === "ne" ? WS_NE : WS_EN).map((w, k) => `<div class="pwh${k === 6 ? " hol" : ""}">${w}</div>`).join("")}
      ${weeks(days)}</div>` + seasonHTML;
    g.querySelectorAll(".pday").forEach((b) => (b.onclick = () => { sel = b.dataset.ad; draw(); }));
    const p = document.getElementById("ppanel");
    const sd = sel && days.find((d) => d.ad === sel);
    const open = !!sd && view !== "week";
    p.hidden = !open; document.getElementById("pback").hidden = !open; document.body.classList.toggle("sheet-open", open);
    if (open) p.innerHTML = `<div class="grab" aria-hidden="true"></div><button type="button" class="pclose" aria-label="${T("बन्द", "Close")}">✕</button>` + detail(sd);
    const pc = p.querySelector(".pclose"); if (pc) { pc.onclick = () => { const was = sel; sel = null; draw(); const d = g.querySelector(`.pday[data-ad="${was}"]`); if (d) d.focus(); }; if (!p.contains(document.activeElement)) pc.focus({ preventScroll: true }); }
    const chev = (d) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
    const pv = document.getElementById("pprev"), nx = document.getElementById("pnext");
    pv.innerHTML = chev("m14.5 6-6 6 6 6"); pv.setAttribute("aria-label", view === "week" ? T("अघिल्लो हप्ता", "Previous week") : T("अघिल्लो महिना", "Previous month"));
    nx.innerHTML = chev("m9.5 6 6 6-6 6"); nx.setAttribute("aria-label", view === "week" ? T("अर्को हप्ता", "Next week") : T("अर्को महिना", "Next month"));
    document.getElementById("ptoday").innerHTML = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/><circle cx="12" cy="15" r="1.6" fill="currentColor"/></svg>${T("आज", "Today")}`;
    const [cb, ca] = document.querySelectorAll("#pcal button"); cb.textContent = T("वि.सं.", "BS"); ca.textContent = T("ई.सं.", "AD");
    cb.setAttribute("aria-pressed", mode === "bs"); ca.setAttribute("aria-pressed", mode === "ad");
    const [vm, vw] = document.querySelectorAll("#pview button"); vm.textContent = T("महिना", "Month"); vw.textContent = T("हप्ता", "Week");
    vm.setAttribute("aria-pressed", view === "month"); vw.setAttribute("aria-pressed", view === "week");
    document.getElementById("plegend").innerHTML = `<div class="pvkey"><span><b class="pvkh">${N(7)}</b>${T("शनिबार र सार्वजनिक बिदा", "Saturday and public holiday")}</span><span><b class="pvkt">${N(mode === "bs" ? tb.d : t.d)}</b>${T("आज", "Today")}</span>
      <span>${G.SEVORDER.map((s) => `<i class="hdot" style="background:${G.SEVCOLOR[s]}" title="${esc(T(G.SEV[s][0], G.SEV[s][1]))}"></i>`).join("")}${T("त्यो दिन लागू सूचना", "Alerts in force that day")}</span><span><i class="pvkb"></i>${T("मौसमी जोखिम (अनुमानित)", "Seasonal risk (approximate)")}</span></div>`;
    const hs = (cal.entries || [])[0], srcs = [...new Map((cal.seasons || []).filter((x) => x.sourceUrl).map((x) => [x.source, x])).values()];
    const srcHTML = `<p><b>${T("स्रोत", "Sources")}</b></p><ul class="pvsrc">${hs ? `<li>${T("सार्वजनिक बिदा", "Public holidays")}: <a href="${esc(hs.sourceUrl)}" target="_blank" rel="noopener">${esc(T(hs.source, hs.source_en || hs.source))}</a></li>` : ""}${srcs.map((x) => `<li>${esc(T(x.title_ne, x.title_en))}: <a href="${esc(x.sourceUrl)}" target="_blank" rel="noopener">${esc(T(x.source_ne || x.source, x.source))}</a></li>`).join("")}</ul>`;
    document.getElementById("pnotes").innerHTML = `<p>${esc(T(cal.note_ne || "", cal.note_en || ""))}</p><p>${esc(T(cal.festivals_note_ne || "", cal.festivals_note_en || ""))}</p>
      <p>${esc(T(cal.tithi_note_ne || "", cal.tithi_note_en || ""))}</p><p>${esc(T(cal.seasons_note_ne || "", cal.seasons_note_en || ""))}</p>${srcHTML}
      <p>${T("सूर्योदय र सूर्यास्त काठमाडौँ (२७.७१७२° उ, ८५.३२४०° पू) का लागि NOAA सौर्य समीकरणबाट गणना गरिएको हो, एक दुई मिनेट फरक पर्न सक्छ।", "Sunrise and sunset are computed for Kathmandu (27.7172 N, 85.3240 E) with the NOAA solar equations and may differ by a minute or two.")}
      ${T("वि.सं. महिनाको लम्बाइ: ", "BS month lengths: ")}nepali-date-converter 3.4.0 / bikram-sambat 1.8.1 (${T("assets/js/bs.js मा उद्धृत", "cited in assets/js/bs.js")}). <a href="gati.ics">gati.ics</a></p>`;
  }
  function step(k) {
    sel = null;
    if (view === "week") weekStart += k * 7 * DAY;
    else { cur.m += k; if (cur.m > 12) { cur.m = 1; cur.y++; } if (cur.m < 1) { cur.m = 12; cur.y--; } }
    draw();
  }
  document.getElementById("pback").onclick = () => { sel = null; draw(); };
  addEventListener("keydown", (e) => { if (e.key === "Escape" && sel) { sel = null; draw(); } });
  /* Month swipe on touch screens, with a short slide animation. */
  const grid = document.getElementById("pgrid"); let tx = null, ty = 0;
  grid.addEventListener("touchstart", (e) => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
  grid.addEventListener("touchend", (e) => {
    if (tx === null) return; const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty; tx = null;
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.3) return;
    const k = dx < 0 ? 1 : -1; grid.classList.remove("swl", "swr"); void grid.offsetWidth; step(k); grid.classList.add(k > 0 ? "swl" : "swr");
  }, { passive: true });
  document.getElementById("pprev").onclick = () => step(-1);
  document.getElementById("pnext").onclick = () => step(1);
  document.getElementById("ptoday").onclick = () => { cur = { y: mode === "bs" ? tb.y : t.y, m: mode === "bs" ? tb.m : t.m }; weekStart = Date.UTC(t.y, t.m - 1, t.d) - new Date(Date.UTC(t.y, t.m - 1, t.d)).getUTCDay() * DAY; sel = iso(t.y, t.m, t.d); draw(); };
  document.querySelectorAll("#pcal button").forEach((b) => (b.onclick = () => {
    const days = range().map(day), mid = days[Math.min(10, days.length - 1)];
    mode = b.dataset.v; localStorage.setItem("gati-patro-cal", mode);
    cur = mode === "bs" ? { y: mid.bs.y, m: mid.bs.m } : { y: mid.y, m: mid.m }; draw();
  }));
  document.querySelectorAll("#pview button").forEach((b) => (b.onclick = () => { view = b.dataset.v; localStorage.setItem("gati-patro-view", view); draw(); }));
  G.patro = { setAlerts(list) { alerts = list; draw(); } };
  const root = document.getElementById("vpatro"); if (root) root.classList.add("pv2");
  setInterval(() => { if (!document.hidden) side(); }, 60000);
  G.onLang(draw);
  draw();
})();
