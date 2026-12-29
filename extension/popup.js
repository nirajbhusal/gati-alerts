/* Popup: the same answer as Gati's home screen, in the toolbar. The day (district, date, Nepal time), one status line,
   any alert in force, today's cards (highways, weather, Valley traffic), the five-day weather outlook, quick actions and
   the emergency numbers. Everything is read from Gati's public data files; the wording follows the site's. */
(async function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const DEV = "०१२३४५६७८९";
  let st = await getStore(["district", "notify", "lang", "theme"]);
  let theme = ["auto", "light", "dark"].includes(st.theme) ? st.theme : "auto";
  const applyTheme = () => { document.documentElement.dataset.theme = theme; try { localStorage.setItem("gati-theme", theme); } catch (e) { /* storage is off */ } };
  applyTheme();
  let lang = st.lang === "en" ? "en" : "ne", district = st.district || "", DATA = null, WX = null, RD = null, TF = null, err = "";
  const T = (ne, en) => (lang === "ne" ? ne : en), N = (v) => (lang === "ne" ? String(v).replace(/\d/g, (d) => DEV[d]) : String(v));
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], MONN = ["जनवरी", "फेब्रुअरी", "मार्च", "अप्रिल", "मे", "जुन", "जुलाई", "अगस्ट", "सेप्टेम्बर", "अक्टोबर", "नोभेम्बर", "डिसेम्बर"];
  const MOL = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  /* always Nepal time, whatever the computer's clock is set to */
  const loc = (iso) => new Date(Date.parse(iso) + TZ_MS), nowNP = () => new Date(Date.now() + TZ_MS);
  const part = (h) => (h < 4 ? "राति" : h < 12 ? "बिहान" : h < 16 ? "दिउँसो" : h < 19 ? "साँझ" : "राति");
  const tm = (x) => { const h = x.getUTCHours(), mi = String(x.getUTCMinutes()).padStart(2, "0"), h12 = h % 12 || 12; return T(`${part(h)} ${N(h12)}:${N(mi)}`, `${h12}:${mi} ${h < 12 ? "AM" : "PM"}`); };
  const sday = (iso) => { const x = loc(iso); return T(`${MONN[x.getUTCMonth()]} ${N(x.getUTCDate())}`, `${x.getUTCDate()} ${MON[x.getUTCMonth()]}`); };
  const isToday = (iso) => !!iso && loc(iso).toISOString().slice(0, 10) === nowNP().toISOString().slice(0, 10);
  const when = (iso) => (isToday(iso) ? T(`आज ${tm(loc(iso))}`, `today ${tm(loc(iso))}`) : sday(iso));
  const stale = (iso) => !iso || Date.now() - Date.parse(iso) > 24 * 3600000;
  const svg = (d, w) => `<svg viewBox="0 0 24 24" width="${w || 20}" height="${w || 20}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${d}</svg>`;
  const IC = { roads: '<path d="M8 3.5 5 20.5M16 3.5l3 17"/><path d="M12 5v2.5M12 11v2.5M12 17v2.5"/>',
    weather: '<path d="M7 18.5h10a4 4 0 0 0 .4-8 5.5 5.5 0 0 0-10.6 1.6A3.2 3.2 0 0 0 7 18.5z"/>',
    traffic: '<rect x="7" y="2" width="10" height="17" rx="2.6"/><circle cx="12" cy="6.2" r="1.45" fill="currentColor" stroke="none"/><circle cx="12" cy="10.5" r="1.45" fill="currentColor" stroke="none"/><circle cx="12" cy="14.8" r="1.45" fill="currentColor" stroke="none"/><path d="M12 19v3M7 6.2H4.4M7 10.5H4.4M17 6.2h2.6M17 10.5h2.6"/>',
    route: '<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h7.5a3 3 0 0 0 0-6h-7a3 3 0 0 1 0-6H16"/>',
    map: '<path d="M9 4.5 3.5 6.5v13L9 17.5l6 2 5.5-2v-13L15 6.5z"/><path d="M9 4.5v13M15 6.5v13"/>',
    report: '<path d="M4.5 5.5h15v10h-8l-4.5 4v-4h-2.5z"/><path d="M8.5 9.5h7M8.5 12.5h4.5"/>',
    call: '<path d="M6.5 3.5h3l1.5 4.5-2 1.5a11 11 0 0 0 5.5 5.5l1.5-2 4.5 1.5v3a2 2 0 0 1-2 2A16 16 0 0 1 4.5 5.5a2 2 0 0 1 2-2z"/>',
    ok: '<path d="M12 3.5 5 6v5.5c0 4.3 3 7.6 7 9 4-1.4 7-4.700 7-9V6z"/><path d="m9 12 2 2 4-4"/>',
    warn: '<path d="M12 4 2.5 20h19z"/><path d="M12 10v4.5M12 17.3v.2"/>',
    pin: '<circle cx="12" cy="10" r="3"/><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/>',
    chev: '<path d="m9.5 6 6 6-6 6"/>' };
  const LVT = { yellow: "yel", orange: "warn", red: "bad" }, LVC = { green: "#1E9E6A", yellow: "#C79A00", orange: "#E07A1F", red: "#D43A3A" };
  const out = (path) => `href="${SITE}${path}" target="_blank" rel="noopener"`;

  function card(a) { const s = SEV[a.severity] || SEV.Unknown;
    return `<a class="al" style="--k:${s[2]}" ${out("alerts/" + encodeURIComponent(a.identifier) + "/")}><b>${esc(headlineOf(a, lang))}</b>
      <span class="m"><span class="chip">${T(s[0], s[1])}</span><span class="tr">${a.trust === "Official" ? T("आधिकारिक", "Official") : T("प्रमाणित", "Verified")}</span><span>${esc(agencyOf(a, lang))}</span><span>${when(a.sent)}</span></span></a>`; }
  const tile = (tone, icon, path, label, value, sub, foot, wide) => `<a class="tile t-${tone}${wide ? " wide" : ""}" ${out(path)}><span class="ti">${svg(IC[icon], 20)}</span><span class="tt"><span class="tl">${label}</span><b>${value}</b>${sub ? `<span class="ts">${sub}</span>` : ""}${foot ? `<span class="tf">${foot}</span>` : ""}</span></a>`;

  /* the day: the Bikram Sambat date large, the Gregorian date and Nepal time small */
  function day() { const t = nowNP(), y = t.getUTCFullYear(), m = t.getUTCMonth(), d = t.getUTCDate(), w = t.getUTCDay(), B = window.BS; let b = null;
    try { b = B && B.toBS ? B.toBS(y, m + 1, d) : null; } catch (e) { b = null; }
    const bs = b ? T(`${B.WN[w]}, ${N(b.d)} ${B.MN[b.m - 1]} ${N(b.y)}`, `${B.WE[w]}, ${b.d} ${B.ME[b.m - 1]} ${b.y} BS`) : "", ad = T(`${N(d)} ${MONN[m]} ${N(y)}`, `${d} ${MOL[m]} ${y}`);
    return `<b>${bs || ad}</b><span>${bs ? ad + " · " : ""}${T("नेपाल समय", "Nepal time")} <time id="clock">${tm(t)}</time></span>`; }

  function draw() {
    document.documentElement.lang = lang;
    $("home").href = SITE; $("lang").textContent = lang === "ne" ? "English" : "नेपाली";
    const TH = { auto: ["स्वचालित", "Auto"], light: ["उज्यालो", "Light"], dark: ["अँध्यारो", "Dark"] };
    $("theme").textContent = T(TH[theme][0], TH[theme][1]); $("theme").title = T("रङ: स्वचालित, उज्यालो वा अँध्यारो", "Colours: automatic, light or dark"); $("theme").setAttribute("aria-label", $("theme").title + ": " + T(TH[theme][0], TH[theme][1]));
    $("pin").innerHTML = svg(IC.pin, 16); $("dlabel").textContent = T("मेरो जिल्ला", "My district");
    $("district").innerHTML = `<option value="">${T("सबै नेपाल", "All Nepal")}</option>` + DISTRICTS.map((d) => `<option value="${d[0]}"${d[0] === district ? " selected" : ""}>${esc(lang === "ne" ? d[1] : d[2])}</option>`).join("");
    $("date").href = SITE + "patro/"; $("date").innerHTML = day();
    $("nlabel").textContent = T("नयाँ सूचना आउँदा जानकारी दिनुहोस्", "Notify me of new alerts"); $("notify").checked = !!st.notify;
    $("refresh").textContent = T("ताजा गर्नुहोस्", "Refresh");
    const dn = district ? DISTRICTS.find((d) => d[0] === district) : null, where = dn ? (lang === "ne" ? dn[1] : dn[2]) : "";
    const today = nowNP().toISOString().slice(0, 10), b5 = WX && WX.bulletin5, td = b5 && b5.days ? b5.days.find((x) => x.ad === today) : null;
    const wxwarn = td && td.level !== "green" && LVT[td.level] ? td : null;
    /* status and alerts */
    const S = $("status"), L = $("list"), kick = `<span class="sk"><i></i>${T("अहिले · आधिकारिक स्रोतअनुसार", "Right now · per official sources")}</span>`;
    const stat = (cls, col, icon, path, title, sub) => `<a class="st ${cls}" style="--k:${col}" ${out(path)}><span class="si">${svg(IC[icon], cls === "slim" ? 18 : 22)}</span><span class="sx">${kick}<b>${title}</b>${sub ? `<span class="ss">${sub}</span>` : ""}</span><span class="sc">${svg(IC.chev, 16)}</span></a>`;
    if (!DATA) { S.innerHTML = err ? `<p class="note err">${T("गतिबाट जानकारी ल्याउन सकिएन। इन्टरनेट जाँच्नुहोस्।", "Could not reach Gati. Check your connection.")}</p>` : `<p class="note">${T("लोड हुँदै…", "Loading…")}</p>`; L.innerHTML = ""; }
    else { const all = activeAlerts(DATA, district), local = all.filter(named), nation = all.filter((a) => !named(a)), n = all.length, top = all[0];
      S.innerHTML = n ? stat("", (SEV[top.severity] || SEV.Unknown)[2], "warn", "alerts/", T(`${N(n)} सूचना जारी`, `${n} alert${n === 1 ? "" : "s"} active`), local.length && where ? T(`${esc(where)}: ${N(local.length)}`, `${esc(where)}: ${local.length}`) : "")
        : wxwarn ? stat("", LVC[td.level], "warn", "weather/", T("आज मौसमको सतर्कता छ", "There is a weather alert today"), "")
          : stat("slim", "#1E9E6A", "ok", "alerts/", T("अहिले कुनै आपत्कालीन सूचना जारी छैन", "No emergency alert is active right now"), "");
      L.innerHTML = (local.length ? `<p class="sec">${where ? esc(where) : T("जिल्ला तोकिएका सूचना", "Alerts that name a district")}</p>` + local.slice(0, 4).map(card).join("") : "")
        + (nation.length ? `<p class="sec">${T("देशभरका सूचना", "Nationwide notices")}</p>` + nation.slice(0, 2).map(card).join("") : "")
        + (local.length > 4 || nation.length > 2 ? `<p class="more"><a ${out("alerts/")}>${T("सबै सूचना हेर्नुहोस्", "See all alerts")} →</a></p>` : ""); }
    /* today's cards */
    const tiles = [];
    if (RD && RD.as_of && RD.routes) { const old = stale(RD.as_of), shut = RD.routes.filter((r) => r.status === "blocked"), oneway = RD.routes.filter((r) => r.status === "oneway"), part = shut.filter(roadIsPart), full = shut.length - part.length, n = shut.length, s = n === 1 ? "" : "s";
      const nm = (r) => esc(String(T(r.name_ne, r.name_en) || "").split(":")[0]);
      /* fully closed roads first, then the ones the notice names, then the ones that share a closed stretch */
      const rank = (r) => (!roadIsPart(r) ? 0 : r.shared ? 2 : 1), hit = shut.length ? shut.slice().sort((x, y) => rank(x) - rank(y)) : oneway, show = shut.length ? 3 : 2;
      const row = (r) => { const sec = esc(roadPart(r, lang)); return `<span class="rw">${nm(r)}${sec ? `: ${sec}` : ""}</span>`; };
      const head = !n ? "" : !part.length ? T(`${N(n)} सडक बन्द`, `${n} road${s} closed`) : !full ? T(`${N(n)} सडकको केही भाग बन्द`, `${n} road${s} partly closed`) : T(`${N(full)} सडक बन्द, ${N(part.length)} को केही भाग बन्द`, `${full} road${full === 1 ? "" : "s"} closed, ${part.length} partly closed`);
      tiles.push(["roads", n ? "bad" : oneway.length ? "warn" : old ? "mute" : "ok", "roads/", T("राजमार्ग", "Highways"),
        head || (oneway.length ? T(`${N(oneway.length)} खण्ड एकतर्फी`, `${oneway.length} section${oneway.length === 1 ? "" : "s"} one-way`) : old ? T("जाँच्दा मुख्य सडक बन्द थिएन", "No main road was closed when checked") : T("मुख्य सडक बन्द छैन", "No main road closed")),
        (n ? hit.slice(0, show).map(row).join("") : hit.slice(0, show).map(nm).join(", ")) + (hit.length > show ? T(` र अरू ${N(hit.length - show)}`, ` and ${hit.length - show} more`) : ""), T(`नेपाल प्रहरीको सूची · ${sday(RD.as_of)}`, `Nepal Police lists · ${sday(RD.as_of)}`)]); }
    if (b5 && b5.days) { const lab = T("मौसम सतर्कता", "Weather alert"), src = T(`आधिकारिक · ${when(b5.issued)}`, `Official · ${when(b5.issued)}`);
      /* my district's own line from the day's bulletin, when a district is chosen; never "no alert" when the file does not say which districts */
      const known = wxAreas(td), a = known || {}, lv = ["red", "orange", "yellow"].find((l) => (a[l] || []).includes(district)) || "green";
      const mine = !td || !where ? "" : !known ? T(`${esc(where)}को अवस्था मौसम पृष्ठमा हेर्नुहोस्`, `See the Weather page for ${esc(where)}`) : lv === "green" ? (td.level === "green" ? T(`${esc(where)} सहित सबै ७७ जिल्लामा सतर्कता छैन`, `None in ${esc(where)} or any other district`) : T(`${esc(where)}मा आज सतर्कता छैन`, `No alert for ${esc(where)} today`)) : `${esc(where)}: ${T(...wxSay(lv, td))}`;
      if (wxwarn) { const parts = ["red", "orange", "yellow"].map((l) => [l, a[l] ? a[l].length : 0]).filter((x) => x[1]).map(([l, n]) => T(`${N(n)} जिल्लामा ${wxSay(l, td)[0]}`, `${wxSay(l, td)[1]} in ${n} district${n === 1 ? "" : "s"}`));
        tiles.push(["weather", LVT[td.level], "weather/", lab, parts.length ? parts.join(" · ") : T(...wxSay(td.level, td)), mine, src]); }
      else if (td) tiles.push(["weather", "ok", "weather/", lab, T("आज सतर्कता छैन", "No alert today"), mine || T("सबै ७७ जिल्लामा सतर्कता छैन", "No alert in any of the 77 districts"), src]);
      else tiles.push(["weather", "mute", "weather/", lab, T("आजको बुलेटिन गतिमा छैन", "Gati does not hold today's bulletin"), T("मौसम विभागको साइटमा हेर्नुहोस्", "Check the weather department's site"), T(`आधिकारिक · ${sday(b5.issued)}`, `Official · ${sday(b5.issued)}`)]); }
    if (TF && TF.rush) { try { const s = rushStatus(TF, Date.now(), lang), src = TF.rush.src, sd = src && src.date ? src.date.split("-").map(Number) : null;
      const sdt = sd ? T(`${MONN[sd[1] - 1]} ${N(sd[2])}`, `${MOL[sd[1] - 1]} ${sd[2]}`) + (sd[0] !== nowNP().getUTCFullYear() ? ", " + N(sd[0]) : "") : "";
      tiles.push(["traffic", s.k === "rush" ? "warn" : s.k === "calm" ? "ok" : "mute", "traffic/", T("उपत्यकाको ट्राफिक · घडीअनुसार", "Valley traffic · by the clock"), esc(s.head), esc(s.sub), src ? esc(T(src.ne, src.en)) + (sdt ? " · " + sdt : "") : ""]); } catch (e) { /* an unfamiliar file: no tile */ } }
    $("htoday").textContent = T("आजका मुख्य कुरा", "Today's key updates"); $("htoday").hidden = !tiles.length;
    $("tiles").innerHTML = tiles.map((t, i) => tile(t[1], t[0], t[2], t[3], t[4], t[5], t[6], tiles.length % 2 === 1 && i === 0)).join("");
    /* the five days ahead, in plain words */
    const W = $("wx");
    if (b5 && b5.days && b5.days.length) { W.hidden = false; const days = b5.days.slice(0, 5), calm = days.every((d) => d.level === "green"), src = T(`आधिकारिक · ${when(b5.issued)}`, `Official · ${when(b5.issued)}`);
      const dl = (d) => (lang === "ne" && d.bs ? esc(d.bs) : `${N(Number(d.ad.slice(8)))} ${lang === "ne" ? MONN[Number(d.ad.slice(5, 7)) - 1] : MON[Number(d.ad.slice(5, 7)) - 1]}`);
      W.innerHTML = `<p class="sec">${T("आउँदा ५ दिनको मौसम", "Weather, the next 5 days")}</p>` + (calm
        ? `<a class="calm" ${out("weather/")}><span class="dot" style="--k:${LVC.green}"></span><span class="tt"><b>${T("पाँचै दिन देशभर मौसम सतर्कता छैन", "No weather alert anywhere on all five days")}</b><span class="ts">${T(`${dl(days[0])} देखि ${dl(days[days.length - 1])} सम्म`, `${dl(days[0])} to ${dl(days[days.length - 1])}`)} · ${src}</span></span></a>`
        : `<a class="days" ${out("weather/")} title="${T("मौसम पृष्ठ खोल्नुहोस्", "Open the Weather page")}">${days.map((d) => `<span class="dy" style="--k:${LVC[d.level] || LVC.green}"><b>${dl(d)}</b><i></i>${esc(T(...wxSay(d.level, d)))}</span>`).join("")}</a><p class="src">${src}</p>`); }
    else W.hidden = true;
    $("quick").innerHTML = [["route/", "route", T("बाटो जाँच", "Route check"), "#13867F"], ["map/", "map", T("नेपाल अहिले", "Nepal Now"), "#3B6FE0"], ["report/", "report", T("रिपोर्ट", "Report"), "#E07A1F"], ["contacts/", "call", T("सहयोग बोलाउनुहोस्", "Call for help"), "#D43A3A"]]
      .map((q) => `<a ${out(q[0])} style="--k:${q[3]}"><span class="qi">${svg(IC[q[1]], 20)}</span>${q[2]}</a>`).join("");
    $("sos").innerHTML = [["100", T("प्रहरी", "Police")], ["101", T("दमकल", "Fire")], ["102", T("एम्बुलेन्स", "Ambulance")], ["1234", T("विपद्", "Disaster")]].map((s) => `<a ${out("contacts/")}><b>${N(s[0])}</b>${s[1]}</a>`).join("");
    $("foot").innerHTML = T("गतिले अधिकार पाएका निकायको सूचना, स्रोत र समयसहित, फैलाउँछ।", "Gati relays the notices of the mandated agencies, with their source and time.")
      + (DATA && DATA.generated ? ` <span>${T("गतिको फिड", "Gati's feed")} · ${when(DATA.generated)}</span>` : "");
  }

  $("theme").onclick = async () => { theme = theme === "auto" ? "light" : theme === "light" ? "dark" : "auto"; applyTheme(); await setStore({ theme }); draw(); };
  $("lang").onclick = async () => { lang = lang === "ne" ? "en" : "ne"; await setStore({ lang }); draw(); askCheck(); };
  $("district").onchange = async (e) => { district = e.target.value; await setStore({ district }); draw(); askCheck(); };
  $("notify").onchange = async (e) => { st.notify = e.target.checked; await setStore({ notify: st.notify }); };
  $("refresh").onclick = () => load(true);
  const soft = (p) => loadJson(p).catch(() => null);
  async function load(ping) { err = "";
    try { let RS = null; [DATA, WX, RD, TF, RS] = await Promise.all([loadJson("data/alerts.json"), soft("data/weather.json"), soft("data/roads.json"), soft("data/traffic.json"), soft("data/road-shared.json")]);
      RD = roadFile(RD, RS); } catch (e) { err = String(e); }
    draw(); if (ping) askCheck(); }
  /* the clock moves with the minute while the popup is open */
  setInterval(() => { const c = $("clock"); if (c) c.textContent = tm(nowNP()); }, 20000);
  draw(); load(true);
})();
