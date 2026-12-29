/* Ask pop-up: the chat panel behind the Ask button (header on a wide screen, beside the tabs on a phone; see common.js). Answers are built from Gati's own published data by askdata.js (no LLM).
   Every answer cites identifier, agency, source link and trust label. Hidden on /stories/; /ask/ shows the panel full-page. */
(function () {
  const G = window.Gati; if (!G) return;
  const PAGE = document.body.dataset.page, R = G.root, esc = G.esc, T = (ne, en) => (G.lang === "ne" ? ne : en);
  if (PAGE === "stories" || PAGE === "feed") return;
  const FULL = PAGE === "ask";
  const ICON = `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.9A8 8 0 1 1 21 12z"/><path d="M8.5 10.5h7M8.5 13.5h4.5"/></svg>`;
  const INT = [
    ["district", "के मेरो जिल्ला प्रभावित छ?", "Is my district affected?", /district|जिल्ला|affect|प्रभावित|my area|near|नजिक/i],
    ["road", "सडकको अवस्था", "Road status", /road|सडक|बाटो|highway|route|राजमार्ग|blocked|अवरुद्ध/i],
    ["river", "नदीको सतह", "River levels", /river|नदी|खोला|flood|बाढी|gauge|water level|सतह/i],
    ["weather", "मौसम", "Weather", /weather|मौसम|rain|वर्षा|पानी पर्|forecast|पूर्वानुमान|snow|हिमपात/i],
    ["numbers", "आपतकालीन नम्बर", "Emergency numbers", /number|नम्बर|call|फोन|helpline|हेल्पलाइन|police|प्रहरी|ambulance|एम्बुलेन्स|fire|दमकल|emergency|आपतकाल/i],
    ["holiday", "आउँदा बिदा", "Upcoming holidays", /holiday|बिदा|छुट्टी|festival|चाड|पर्व|patro|पात्रो|calendar/i],
  ];
  const cache = {}; const J = (p) => (cache[p] = cache[p] || G.json(p).catch(() => null));
  const link = (u, n) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)} ↗</a>`;
  const cite = (a) => { const i = a.info[G.lang] || a.info.en; return `<div class="aqcite">${G.trustChip(a.trust)}<span>${esc((i.senderName || "").split(" — ")[0])}</span>${link(i.web, T("स्रोत", "Source"))}<code>${esc(a.identifier)}</code></div>`; };
  const live = (a) => Date.parse(a.expires) > Date.now() && !a.supersededBy && (a.info.en.params || {})["gati:demo"] !== "true";
  async function answer(k) {
    const al = await J("data/alerts.json"), A = al ? al.alerts : [];
    if (k === "district") {
      const my = G.district && G.district.get();
      if (!my) return `<p>${T("पहिले \"मेरो जिल्ला\" छान्नुहोस्, वा नजिकका सूचना हेर्नुहोस्।", "Choose \"My district\" first, or check what is near you.")}</p><div class="aqacts"><button type="button" class="aqbtn" data-do="pick">📍 ${T("जिल्ला छान्नुहोस्", "Choose district")}</button><a class="aqbtn" href="${R}old/#nearbyslot">${T("के म प्रभावित छु?", "Am I affected?")}</a></div>`;
      const n = await G.district.name(my), L = A.filter(live), mine = L.filter((a) => a.districts.includes(my)), nat = L.filter((a) => !a.districts.length && !a.areas.some((x) => x.circles.length));
      return `<p><b>📍 ${esc(n)}</b>: ${mine.length ? T(`${G.num(mine.length)} चालु सूचना यो जिल्लामा।`, `${mine.length} active alert(s) name this district.`) : T("यो जिल्लाको नाम लिएको चालु सूचना गतिमा छैन। यसको अर्थ खतरा छैन भन्ने होइन।", "No active alert in Gati names this district. That does not mean there is no risk.")}</p>` +
        mine.concat(nat).slice(0, 4).map((a) => `<div class="aqitem">${G.sevChip(a.severity)} <a href="${R}alerts/${esc(a.identifier)}/">${esc(a.info[G.lang].headline)}</a>${a.districts.length ? "" : ` <span class="meta">(${T("देशभर", "nationwide")})</span>`}${cite(a)}</div>`).join("") +
        `<div class="aqacts"><button type="button" class="aqbtn" data-do="pick">${T("जिल्ला बदल्नुहोस्", "Change district")}</button></div>`;
    }
    if (k === "road") {
      const r = await J("data/roads.json"); if (!r) return na();
      const S = { open: ["खुला", "Open"], blocked: ["अवरुद्ध", "Blocked"], closed: ["बन्द", "Closed"], oneway: ["एकतर्फी", "One-way"], none: ["पुष्टि छैन", "Not confirmed"] };
      const c = {}; r.routes.forEach((x) => (c[x.status] = (c[x.status] || 0) + 1));
      const bad = r.routes.filter((x) => x.status !== "open");
      return `<p>${Object.entries(c).map(([s, n]) => `<b>${G.num(n)}</b> ${T(...(S[s] || S.none))}`).join(" · ")} <span class="meta">(${T("मुख्य करिडोर", "main corridors")})</span></p>` +
        bad.map((x) => `<div class="aqitem"><span class="tag rs-${esc(x.status)}">${T(...(S[x.status] || S.none))}</span> ${esc(T(x.name_ne, x.name_en))}</div>`).join("") +
        `<div class="aqcite">${Object.values(r.sources).map((s) => link(s.u, T(s.ne, s.en))).join(" ")}<span class="meta">${esc(T(r.as_of_ne, r.as_of_en))}</span></div><div class="aqacts"><a class="aqbtn" href="${R}roads/">${T("सडक पृष्ठ", "Roads page")}</a><a class="aqbtn" href="${R}route/">${T("मार्ग जाँच", "Route check")}</a></div>`;
    }
    if (k === "river") {
      const v = await J("data/rivers.json"); if (!v) return na();
      const g = v.gauges.slice().sort((a, b) => b.level / b.warning - a.level / a.warning).slice(0, 5);
      return `<p>${T("सतर्कता तहको नजिक रहेका केन्द्र:", "Gauges closest to their alert level:")}</p>` + g.map((x) => { const st = x.level >= x.danger ? ["खतरा", "Danger", "sev-Extreme"] : x.level >= x.warning ? ["सतर्कता", "Alert", "sev-Severe"] : ["सामान्य", "Normal", ""];
        return `<div class="aqitem aqrow"><span>💧 ${esc(T(x.ne, x.en))}</span><span class="meta">${G.num(x.level)} / ${G.num(x.warning)} ${T("मि.", "m")}</span>${st[2] ? `<span class="tag ${st[2]}">${T(st[0], st[1])}</span>` : `<span class="meta">${T(st[0], st[1])}</span>`}</div>`; }).join("") +
        `<div class="aqcite"><span class="trust t-Official">${T("आधिकारिक", "Official")}</span>${link(v.url, T(v.source_ne, v.source_en))}<span class="meta">${esc(T(v.as_of_ne, v.as_of_en))}</span></div><div class="aqacts"><a class="aqbtn" href="${R}rivers/">${T("नदी पृष्ठ", "Rivers page")}</a></div>`;
    }
    if (k === "weather") {
      const w = A.filter((a) => a.hazard === "weather").sort((a, b) => b.sent.localeCompare(a.sent))[0]; if (!w) return na();
      return `<div class="aqitem"><b>${esc(w.info[G.lang].headline)}</b>${live(w) ? "" : ` <span class="tag exp">${T("म्याद सकियो", "Expired")}</span>`}<p>${esc((w.info[G.lang].description || "").slice(0, 280))}…</p>${cite(w)}</div><div class="aqacts"><a class="aqbtn" href="${R}weather/">${T("मौसम पृष्ठ", "Weather page")}</a></div>`;
    }
    if (k === "numbers") {
      const c = await J("data/contacts.json"); if (!c) return na();
      return `<div class="aqnums">${c.national.slice(0, 6).map((x) => `<a class="aqcall" href="tel:${x.num}"><b>${G.num(x.num)}</b><span>${esc(T(x.ne, x.en))}</span></a>`).join("")}</div>
        <div class="aqcite"><span class="trust t-Official">${T("आधिकारिक", "Official")}</span>${link(c.national[0].src, "NTA")}${link(c.national[3].src, "NDRRMA (1234)")}</div><div class="aqacts"><a class="aqbtn" href="${R}contacts/">${T("सबै नम्बर", "All numbers")}</a></div>`;
    }
    if (k === "holiday") {
      const c = await J("data/calendar.json"); if (!c) return na();
      const today = new Date(Date.now() + 5.75 * 36e5).toISOString().slice(0, 10);
      const L = c.entries.filter((e) => e.type === "holiday" && e.date_ad >= today).sort((a, b) => a.date_ad.localeCompare(b.date_ad)).slice(0, 5);
      if (!L.length) return `<p>${T("आउँदा बिदा गतिको पात्रोमा छैनन्।", "No upcoming holidays in Gati's Patro.")}</p>`;
      return L.map((e) => `<div class="aqitem aqrow"><span>🗓 ${esc(T(e.title_ne, e.title_en))}</span><span class="meta">${G.npt ? G.npt(e.date_ad + "T00:00:00" + G.tzIso).split(" · ")[0] : e.date_ad}</span></div>`).join("") +
        `<div class="aqcite">${G.trustChip(L[0].trust)}<span>${esc(L[0].source)}</span>${link(L[0].sourceUrl, T("स्रोत", "Source"))}</div><div class="aqacts"><a class="aqbtn" href="${R}patro/">${T("पात्रो", "Patro")}</a></div>`;
    }
    return "";
  }
  const na = () => `<p class="meta">${T("उपलब्ध छैन।", "Not available.")}</p>`;
  const soon = () => `<p>${T("गतिको तथ्याङ्कमा यो प्रश्नको उत्तर भेटिएन। तलका विषय छान्नुहोस् वा प्रश्न अलि फरक तरिकाले सोध्नुहोस्:", "I could not find an answer to that in Gati's data. Try one of the topics below, or ask in a different way:")}</p>`;

  let panel, log, btn, lastFocus, tab = "ask" /* fixed: overlay is chat only */;
  const TABS = [["ask", "💬", "सोध्नुहोस्", "Ask"], ["wx", "⛅", "मौसम र हावा", "Weather & air"], ["call", "☎", "सम्पर्क", "Contacts"], ["mine", "📍", "मेरो जिल्ला", "My district"]];
  function setTab(k) { tab = k; render(); }
  async function pane() {
    const el = panel.querySelector(".aqpane"); el.setAttribute("aria-labelledby", "aqt-" + tab); el.innerHTML = `<p class="meta">…</p>`;
    if (tab === "call") { el.innerHTML = await answer("numbers"); return; }
    if (tab === "mine") {
      let w = { d: [], r: [] }; try { w = Object.assign(w, JSON.parse(localStorage.getItem("gati-watch") || "{}")); } catch (e) {}
      el.innerHTML = `<div class="aqmsg bot" style="width:100%">${await answer("district")}</div><div class="aqwatch"><b>⭐ ${T("मेरो निगरानी सूची", "My watchlist")}</b><span>${G.num(String((w.d || []).length))} ${T("जिल्ला", "districts")} · ${G.num(String((w.r || []).length))} ${T("नदी", "rivers")}</span><a class="aqbtn" href="${R}old/#watch">${T("खोल्नुहोस्", "Open")}</a></div>`;
      el.querySelectorAll("[data-do=pick]").forEach((b) => (b.onclick = () => G.district && G.district.open(() => pane())));
      return;
    }
    if (tab === "wx") {
      const dhm = await answer("weather");
      el.innerHTML = `<p class="aqsec">🏛 ${T("आधिकारिक स्रोत पहिले", "Official source first")}</p>${dhm}<p class="aqsec">🧮 ${T("मोडेल: Open-Meteo", "Model: Open-Meteo")}</p><div id="aqwxm"><p class="meta">…</p></div>`;
      const q = "latitude=27.7172&longitude=85.324&timezone=Asia%2FKathmandu";
      const [f, a] = await Promise.all([fetch(`https://api.open-meteo.com/v1/forecast?${q}&current=temperature_2m,weather_code`).then((r) => r.json()).catch(() => null), fetch(`https://air-quality-api.open-meteo.com/v1/air-quality?${q}&current=us_aqi,pm2_5`).then((r) => r.json()).catch(() => null)]);
      const m = el.querySelector("#aqwxm"); if (!m) return;
      if (!f && !a) { m.innerHTML = `<p class="meta">${T("उपलब्ध छैन।", "Not available.")}</p>`; return; }
      const v = a ? a.current.us_aqi : null, col = v == null ? "#999" : v <= 50 ? "#00a651" : v <= 100 ? "#d4b000" : v <= 150 ? "#f7941d" : v <= 200 ? "#e2231a" : "#8f3f97";
      m.innerHTML = `<div class="aqtiles">${f ? `<div class="aqtile"><b>${G.num(String(Math.round(f.current.temperature_2m)))}°C</b><span>${T("काठमाडौँ अहिले", "Kathmandu now")}</span></div>` : ""}${a ? `<div class="aqtile" style="--c:${col}"><b style="color:${col}">${G.num(String(v))}</b><span>US AQI · PM2.5 ${G.num(String(a.current.pm2_5))}</span></div>` : ""}</div>
        <div class="aqcite"><span class="trust t-Model">🧮 ${T("मोडेल", "Model")}</span><a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo ↗</a><span>${f ? G.npt(f.current.time + ":00" + G.tzIso) : ""}</span></div><div class="aqacts"><a class="aqbtn" href="${R}weather/">${T("मौसम र हावा पृष्ठ", "Weather and air page")}</a></div>`;
    }
  }
  /* Suggested questions from the page and live data (blocked roads, weather warnings, my district) */
  async function suggest() {
    const out = [], add = (ne, en) => { if (out.length < 4 && !out.some((x) => x[1] === en)) out.push([ne, en]); };
    const rd = await J("data/roads.json"), al = await J("data/alerts.json"), A = al ? al.alerts.filter(live) : [];
    const bad = rd ? rd.routes.filter((x) => x.status === "closed" || x.status === "blocked" || x.status === "oneway") : [];
    const roadQ = () => { bad.slice(0, 1).forEach((x) => add(`${x.name_ne} अहिले खुला छ?`, `Is ${x.name_en} open now?`)); add("काठमाडौँ–पोखरा सडक खुला छ?", "Is Kathmandu–Pokhara open?"); if (A.some((a) => a.hazard === "road")) add("अहिले कुन सडक बन्द छन्?", "Which roads are closed right now?"); };
    const wxQ = () => add("आउँदा ५ दिनमा मौसम सतर्कता छ?", "Any weather alert in the next 5 days?");
    if (PAGE === "route" || PAGE === "roads") roadQ();
    if (PAGE === "weather" || PAGE === "air") wxQ();
    if (PAGE === "rivers") add("कुन नदी सतर्कता तहमाथि छ?", "Which river is above alert level?");
    if (PAGE === "trek") add("पदयात्रा रोकिएको छ?", "Is trekking suspended?");
    const my = G.district && G.district.get && G.district.get();
    if (my) { try { const n = await G.district.name(my); add(`${n} मा अहिले सतर्कता छ?`, `Any alert in ${n} right now?`); } catch (e) {} }
    roadQ(); wxQ(); add("विपद्मा कुन नम्बरमा फोन गर्ने?", "Which number do I call in a disaster?");
    return out;
  }
  async function fillSuggest() { const el = log && log.querySelector(".aqsug"); if (!el) return; const L = await suggest();
    el.innerHTML = L.length ? `<span class="aqsugl">${T("सुझाव गरिएका प्रश्न", "Suggested questions")}</span>` + L.map(([ne, en]) => `<button type="button" class="aqchip aqfq" data-fq="${esc(T(ne, en))}">${esc(T(ne, en))}</button>`).join("") : ""; }
  function chips() { return INT.map(([k, ne, en]) => `<button type="button" class="aqchip" data-k="${k}">${T(ne, en)}</button>`).join(""); }
  function build(host) {
    panel = document.createElement("div");
    panel.className = "aqpanel" + (FULL ? " full" : ""); panel.id = "askpanel";
    if (!FULL) { panel.setAttribute("role", "dialog"); panel.setAttribute("aria-modal", "true"); panel.hidden = true; }
    panel.setAttribute("aria-labelledby", "aqtitle");
    host.appendChild(panel); render();
  }
  /* The other quick actions, one tap away inside the chat */
  const QI = (d) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const quick = () => `<nav class="aqquick" aria-label="${T("छिटो कार्य", "Quick actions")}"><button type="button" data-q="search">${QI('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>')}<span>${T("खोज्नुहोस्", "Search")}</span></button><a href="${R}report/">${QI('<path d="M12 4 3 20h18z"/><path d="M12 10v4.5M12 17.2v.1"/>')}<span>${T("खबर गर्नुहोस्", "Report")}</span></a><a href="${R}contacts/">${QI('<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>')}<span>${T("सबै नम्बर", "All numbers")}</span></a><a href="${R}affected/">${QI('<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>')}<span>${T("म प्रभावित छु?", "Am I affected?")}</span></a></nav>`;
  function render() {
    const keep = log && log.querySelector(".aqmsg:not(.aqhello)") ? log.innerHTML : "";
    panel.innerHTML = `<div class="aqhead"><img src="${R}assets/img/brand/mark-192.png" alt="" width="36" height="36"><div><h2 id="aqtitle">${T("गतिलाई सोध्नुहोस्", "Ask Gati")}</h2><small>${T("गतिकै तथ्याङ्कबाट उत्तर, स्रोतसहित", "Answers from Gati's own data, with sources")}</small></div>${FULL ? "" : `<button type="button" class="aqx" aria-label="${T("बन्द गर्नुहोस्", "Close")}">✕</button>`}</div>
      <!-- Item 11: no tab row; the floating button opens straight into chat -->
      <div class="aqpane" id="aqp-x" role="tabpanel" ${tab === "ask" ? "hidden" : ""}></div>
      <div class="aqbody" id="aqp-ask" role="tabpanel" ${tab === "ask" ? "" : "hidden"}><p class="aqdisc"><a class="relaylink" href="${R}about/">${T("गतिले आधिकारिक स्रोत मात्र प्रसारण गर्छ", "Gati relays official sources")}</a></p>
      <div class="aqhelp"><a href="tel:100" class="aqcall sm"><b>${G.num("100")}</b><span>${T("प्रहरी", "Police")}</span></a><a href="tel:1234" class="aqcall sm red"><b>${G.num("1234")}</b><span>${T("विपद् (NDRRMA)", "Disaster (NDRRMA)")}</span></a></div>
      ${FULL ? "" : quick()}
      <div class="aqlog" aria-live="polite">${keep || `<div class="aqmsg bot aqhello">${T("हजुर के जान्न चाहनुहुन्छ?", "What would you like to know?")}<div class="aqchips aqsug" role="group"></div></div>`}</div>
</div>
      <div class="aqdock"><div class="aqchips" role="group" aria-label="${T("छिटो प्रश्न", "Quick questions")}">${chips()}</div>
      <form class="aqform" ${tab === "ask" ? "" : "hidden"}><label class="sr-only" for="aqin">${T("प्रश्न लेख्नुहोस्", "Type a question")}</label><input id="aqin" type="text" autocomplete="off" placeholder="${T("जस्तै: गोरखा जाने सडक खुला छ?", "e.g. Is the road to Gorkha open?")}" enterkeyhint="send" maxlength="400"><button type="submit" aria-label="${T("पठाउनुहोस्", "Send")}"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/></svg></button></form></div>`;
    log = panel.querySelector(".aqlog");
    panel.querySelectorAll(".aqchip").forEach((c) => (c.onclick = () => ask(c.dataset.k, c.textContent, true)));
    panel.querySelector(".aqform").onsubmit = (e) => { e.preventDefault(); const i = panel.querySelector("#aqin"), q = i.value.trim(); if (!q) return; i.value = ""; const m = INT.find((x) => x[3].test(q)); ask(m ? m[0] : null, q); };
    const x = panel.querySelector(".aqx"); if (x) x.onclick = close;
    const qs = panel.querySelector("[data-q=search]"); if (qs) qs.onclick = () => { close(); if (G.search) G.search.open(); else { const sb = document.getElementById("srchbtn"); if (sb) sb.click(); } };
    panel.querySelectorAll(".aqtabs [role=tab]").forEach((b, n, all) => { b.onclick = () => setTab(b.dataset.t);
      b.onkeydown = (e) => { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { const j = (n + (e.key === "ArrowRight" ? 1 : all.length - 1)) % all.length; setTab(all[j].dataset.t); panel.querySelector(`#aqt-${all[j].dataset.t}`).focus(); } }; });
    if (tab !== "ask") pane();
    fillSuggest();
    log.addEventListener("click", (e) => { const rt = e.target.closest("[data-retry]"); if (rt) { const q = rt.dataset.retry, m = INT.find((x) => x[3].test(q)); ask(m ? m[0] : null, q); return; }
      const cx = e.target.closest("[data-cancel]"); if (cx && inflight) { inflight.abort(); return; }
      const f = e.target.closest("[data-fq]"); if (f) { const q = f.dataset.fq, m = INT.find((x) => x[3].test(q)); ask(m ? m[0] : null, q); return; }
      const cp = e.target.closest("[data-copy]"); if (cp) { const t = shareText(cp.closest(".aqans")); const ok = () => { cp.textContent = T("कपी भयो", "Copied"); setTimeout(() => (cp.textContent = T("उत्तर सेयर गर्नुहोस्", "Share answer")), 2000); };
        if (navigator.share) navigator.share({ text: t }).catch(() => {}); else if (navigator.clipboard) navigator.clipboard.writeText(t).then(ok, () => {}); } });
    log.onclick = (e) => { const b = e.target.closest("[data-do=pick]"); if (b && G.district) G.district.open(() => ask("district", T("के मेरो जिल्ला प्रभावित छ?", "Is my district affected?"))); };
  }
  /* Ask Gati with Claude, through Gati's Cloudflare Worker (data/ask-config.json "worker"). The key lives only in the Worker.
     Any failure (not configured, offline, rate limited, timeout) returns null and the local answers above are used. */
  /* Structured answer card (Worker card v1): status badge, headline, cited points, source to-dos, not covered, sources, time, follow-ups */
  const ST = G.VERDICT; /* shared with Route check (common.js) */
  const SC = G.verdictColor;
  const ago = (iso) => { const m = Math.round((Date.now() - Date.parse(iso)) / 6e4); if (!(m >= 0)) return ""; const n = (x) => G.num(String(x));
    if (m < 60) return T(`${n(Math.max(1, m))} मिनेट अघि`, `${Math.max(1, m)} min ago`); const h = Math.round(m / 60); if (h < 48) return T(`${n(h)} घण्टा अघि`, `${h} hour${h > 1 ? "s" : ""} ago`); const d = Math.round(h / 24); return T(`${n(d)} दिन अघि`, `${d} days ago`); };
  const when = (iso) => iso ? `<time datetime="${esc(iso)}">${ago(iso)} <span class="aqx2">(${esc(G.npt(iso))})</span></time>` : "";
  const FOLLOW = { A: [["मेरो जिल्लामा सतर्कता छ?", "Any alert in my district?"]], R: [["अरू कुन सडक बन्द छन्?", "Which other roads are blocked?"], ["काठमाडौँ–पोखरा सडक खुला छ?", "Is Kathmandu–Pokhara open?"]], F: [["कुन जिल्लामा बाढीको उच्च जोखिम छ?", "Which districts have high flood risk?"], ["नदीको सतह कस्तो छ?", "How are river levels now?"]], V: [["कुन नदी खतराको सतहमा छ?", "Which river is above danger level?"]], T: [["पदयात्रा रोकिएको छ?", "Is trekking suspended?"]], P: [["TIMS कार्ड चाहिन्छ?", "Do I need a TIMS card?"], ["अन्नपूर्ण पदयात्राको शुल्क कति हो?", "What are the Annapurna permit fees?"]], C: [["विपद्मा कुन नम्बरमा फोन गर्ने?", "Which number do I call in a disaster?"]] };
  const follow = (c) => { const ks = [...new Set((c || []).map((x) => x.id[0]))]; const L = (ks.length ? ks : ["A", "R", "F"]).flatMap((k) => FOLLOW[k] || []).slice(0, 3); return L.map(([ne, en]) => `<button type="button" class="aqchip aqfq" data-fq="${esc(T(ne, en))}">${esc(T(ne, en))}</button>`).join(""); };
  function cardHtml(j) {
    const c = j.card, st = ST[c.status] || ST.no_info, cites = j.citations || [], byId = Object.fromEntries(cites.map((x, i) => [x.id, [x, i + 1]]));
    const chip = (id) => { const v = byId[id]; if (!v) return ""; const [x, n] = v; return `<a class="aqsc${x.trust === "Reported" ? " rep" : ""}" href="${esc(x.url || "#")}" target="_blank" rel="noopener" title="${esc(x.agency || "")}">${G.num(String(n))} ${esc((x.agency || "").replace(/\s*\(.*\)$/, "").split(":")[0].slice(0, 28))}</a>`; };
    const li = (p) => `<li>${esc(p.text)} <span class="aqscs">${p.cite.map(chip).join("")}</span></li>`;
    const src = cites.map((x, i) => `<li class="aqcard">${G.trustChip(x.trust || "Official")}<b>${G.num(String(i + 1))}. ${esc(G.lang === "ne" && x.title_ne ? x.title_ne : x.title)}</b><span class="meta">${esc(x.agency || "")}${x.time ? " · " + when(x.time) : ""}</span>${x.url ? link(x.url, T("स्रोत खोल्नुहोस्", "Open source")) : ""}</li>`).join("");
    const refer = (c.refer || []).map((r) => `<a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.name)} ↗</a>`).join(", ");
    return `<article class="aqans s-${c.status}" style="--sc:${SC(st[0])}" aria-label="${T("उत्तर", "Answer")}">
      <p class="aqst"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${st[3]}</svg>${T(st[1], st[2])}</p>
      <h3 class="aqhl">${esc(c.headline)}</h3>
      ${c.status === "no_info" ? `<p class="aqnoinfo">${T("गतिसँग यस विषयमा कुनै आधिकारिक सूचना छैन। यसको अर्थ सुरक्षित वा असुरक्षित भन्ने होइन; जिम्मेवार निकायसँग बुझ्नुहोस् वा १०० / १२३४ मा फोन गर्नुहोस्।", "Gati has no official notice on this. That does not mean it is safe or unsafe; check with the responsible agency or call 100 / 1234.")}</p>` : ""}
      ${c.reported ? `<p class="aqrep">${T("केही जानकारी सञ्चारमाध्यमको हो, आधिकारिक पुष्टि भएको छैन।", "Some of this is reported, not officially confirmed.")}</p>` : ""}
      ${c.points && c.points.length ? `<ul class="aqpts">${c.points.map(li).join("")}</ul>` : ""}
      ${c.todo && c.todo.length ? `<div class="aqtodo"><b>${T("आधिकारिक स्रोतले के गर्न भनेको छ", "What official sources say to do")}</b><ul>${c.todo.map(li).join("")}</ul></div>` : ""}
      ${c.not_covered ? `<p class="aqnc"><b>${T("समेटिएको छैन:", "Not covered:")}</b> ${esc(c.not_covered)}</p>` : ""}
      ${refer ? `<p class="aqref">${T("जिम्मेवार निकाय:", "Responsible agency:")} ${refer}</p>` : ""}
      ${c.status === "alert" ? `<div class="aqhelp aqsos"><a href="tel:100" class="aqcall sm"><b>${G.num("100")}</b><span>${T("प्रहरी", "Police")}</span></a><a href="tel:1234" class="aqcall sm red"><b>${G.num("1234")}</b><span>${T("विपद्", "Disaster")}</span></a><a href="tel:102" class="aqcall sm"><b>${G.num("102")}</b><span>${T("एम्बुलेन्स", "Ambulance")}</span></a></div>` : ""}
      ${cites.length ? `<details class="aqsrcs"><summary>${T("स्रोत", "Sources")} (${G.num(String(cites.length))})${c.as_of ? ` · ${T("अद्यावधिक", "updated")} ${when(c.as_of)}` : ""}</summary><ol>${src}</ol></details>` : ""}
      <div class="aqfoot"><button type="button" class="aqbtn aqcopy" data-copy>${T("उत्तर सेयर गर्नुहोस्", "Share answer")}</button><span class="aqaim">${T("यो उत्तर AI ले आधिकारिक स्रोतबाट लेखेको हो। स्रोत जाँच्नुहोस्।", "Answer written by AI from official sources. Check the source.")}</span></div>
      <div class="aqchips aqfollow" role="group" aria-label="${T("सम्बन्धित प्रश्न", "Related questions")}">${follow(cites)}</div>
    </article>`;
  }
  /* The answer card for Gati's own data (askdata.js). It is written in the language of the question, so its labels are too. */
  const CALLS = [["100", "प्रहरी", "Police"], ["1234", "विपद्", "Disaster"], ["102", "एम्बुलेन्स", "Ambulance"]];
  function ownHtml(r) {
    const l = r.lang, t = (ne, en) => (l === "ne" ? ne : en), n = (x) => (l === "ne" ? String(x).replace(/\d/g, (d) => "०१२३४५६७८९"[d]) : String(x));
    const tel = (s, on) => (on ? esc(s).replace(/([\d०-९][\d०-९-]{2,})$/, (m) => `<a href="tel:${m.replace(/[०-९]/g, (d) => "०१२३४५६७८९".indexOf(d)).replace(/-/g, "")}">${m}</a>`) : esc(s));
    return r.answers.map((A, i) => { const st = ST[A.status] || ST.no_info, num = A.topic === "number", one = A.cites.length === 1; /* a single source is named once, under the answer */
      const chip = (k) => { const x = A.cites[k]; return x ? `<a class="aqsc${x.trust === "Reported" ? " rep" : ""}" ${x.url ? `href="${esc(x.url)}" target="_blank" rel="noopener"` : ""} title="${esc(x.name || "")}">${n(k + 1)} ${esc((x.name || "").replace(/\s*\(.*$/, "").split(":")[0].slice(0, 40))}</a>` : ""; };
      const src = A.cites.map((x, k) => `<li class="aqcard">${G.trustChip(x.trust || "Official")}<b>${n(k + 1)}. ${esc(x.name || "")}</b>${x.time ? `<span class="meta">${esc(eng.when(l, x.time))}</span>` : ""}${x.url ? link(x.url, t("स्रोत खोल्नुहोस्", "Open source")) : ""}</li>`).join("");
      const place = /^(road|weather|river|alert|quake)$/.test(A.topic) && A.status === "no_info", call = A.status === "alert" || A.call || place, at = A.as_of || (A.cites[0] || {}).time;
      const last = i === r.answers.length - 1, fol = last ? (A.follow || []).slice(0, 3) : [];
      return `<article class="aqans s-${A.status}" lang="${l}" style="--sc:${SC(st[0])}" aria-label="${t("उत्तर", "Answer")}">
      ${A.topic === "hello" || A.topic === "none" ? "" : `<p class="aqst"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${st[3]}</svg>${A.status === "no_info" ? t("गतिमा विवरण छैन", "Not in Gati's data") : A.topic === "help" ? t("आपतकाल", "Emergency") : t(st[1], st[2])}</p>`}
      <h3 class="aqhl">${tel(A.headline, num)}</h3>
      ${A.topic === "help" ? calls(l) : ""}
      ${A.points.length ? `<ul class="aqpts">${A.points.map((p) => `<li>${p.head && p.text.startsWith(p.head + ": ") ? `<details class="aqmore"><summary>${esc(p.head)} <span>${t("कुन भाग, कहिलेसम्म", "Which part, until when")}</span></summary>${esc(p.text.slice(p.head.length + 2))}</details>` : tel(p.text, num)} ${one ? "" : `<span class="aqscs">${p.cite.map(chip).join("")}</span>`}</li>`).join("")}</ul>` : ""}
      ${place ? `<p class="aqnoinfo">${t("यसको अर्थ सुरक्षित वा असुरक्षित भन्ने होइन। जोखिम देख्नुभयो भने १०० वा १२३४ मा फोन गर्नुहोस्।", "That does not mean it is safe or unsafe. If you see a danger, call 100 or 1234.")}</p>` : ""}
      ${A.notCovered ? `<p class="aqnc">${esc(A.notCovered)}</p>` : ""}
      ${call && A.topic !== "help" ? calls(l) : ""}
      ${A.cites.length ? `<details class="aqsrcs"><summary>${one ? `${t("स्रोत", "Source")}: ${esc(A.cites[0].name || "")}` : `${t("स्रोत", "Sources")} (${n(A.cites.length)})`}${at ? ` · ${esc(eng.when(l, at))}` : ""}</summary><ol>${src}</ol></details>` : ""}
      <div class="aqfoot">${A.needDistrict ? `<button type="button" class="aqbtn" data-do="pick">${t("जिल्ला छान्नुहोस्", "Choose district")}</button>` : ""}${(A.links || []).map(([h, ne, en]) => `<a class="aqbtn" href="${R}${esc(h)}">${esc(t(ne, en))}</a>`).join("")}${A.topic === "hello" || A.topic === "none" || A.needDistrict ? "" : `<button type="button" class="aqbtn aqcopy" data-copy>${t("उत्तर सेयर गर्नुहोस्", "Share answer")}</button>`}</div>
      ${fol.length ? `<div class="aqchips aqfollow" role="group" aria-label="${t("सम्बन्धित प्रश्न", "Related questions")}">${fol.map(([ne, en]) => `<button type="button" class="aqchip aqfq" data-fq="${esc(t(ne, en))}">${esc(t(ne, en))}</button>`).join("")}</div>` : ""}
    </article>`; }).join("");
  }
  const calls = (l) => `<div class="aqhelp aqsos">${CALLS.map(([x, ne, en]) => `<a href="tel:${x}" class="aqcall sm${x === "1234" ? " red" : ""}"><b>${l === "ne" ? x.replace(/\d/g, (d) => "०१२३४५६७८९"[d]) : x}</b><span>${l === "ne" ? ne : en}</span></a>`).join("")}</div>`;
  /* askdata.js and the calendar script load with the first question; null when they cannot, and the short answers above are used */
  let eng = null, engP = null; const fresh = {};
  const script = (src, ok) => new Promise((res) => { if (ok()) return res(true); const s = document.createElement("script"); s.src = R + src; s.onload = () => res(!!ok()); s.onerror = () => res(false); document.head.appendChild(s); });
  const load = () => (engP = engP || Promise.all([script("assets/js/askdata.js", () => window.GatiAsk), script("assets/js/bs.js", () => window.BS)]).then(([ok]) => { if (!ok) { engP = null; return null; }
    return (eng = window.GatiAsk.engine({ BS: window.BS, uiLang: () => G.lang, my: () => (G.district && G.district.get && G.district.get()) || "",
      json: (p) => { const h = fresh[p]; if (h && Date.now() - h.t < 18e4) return h.p; const q = G.json(p); fresh[p] = { t: Date.now(), p: q }; q.catch(() => delete fresh[p]); return q; } })); }));
  async function own(q) { try { const e = await load(); if (!e) return null; const r = await e.ask(q); return r && r.answers.length ? r : null; } catch (x) { return null; } }
  const shareText = (el) => { const h = el.querySelector(".aqhl"), pts = [...el.querySelectorAll(".aqpts li")].map((l) => { const c = l.cloneNode(true); c.querySelectorAll(".aqscs,summary span").forEach((x) => x.remove()); c.querySelectorAll("summary").forEach((x) => (x.textContent = x.textContent.trim() + ": ")); return "• " + c.textContent.trim(); }), srcs = [...el.querySelectorAll(".aqsrcs a[href^=http]")].map((a) => a.href);
    return [h ? h.textContent : "", ...pts, srcs.length ? T("स्रोत: ", "Sources: ") + [...new Set(srcs)].join(" ") : "", (el.querySelector(".aqaim") ? T("गति: AI ले आधिकारिक स्रोतबाट लेखेको उत्तर", "Gati: AI answer from official sources") : T("गति:", "Gati:")) + " " + G.country.site + "ask/"].filter(Boolean).join("\n"); };
  let inflight = null;
  async function claude(q) {
    const cf = await J("data/ask-config.json"); if (!cf || !cf.worker) return { off: true };
    if (navigator.onLine === false) return { err: "offline" };
    try {
      const ac = new AbortController(), to = setTimeout(() => { ac.timedOut = true; ac.abort(); }, 30000); inflight = ac;
      const r = await fetch(cf.worker, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ q, lang: G.lang }), signal: ac.signal }); clearTimeout(to);
      if (r.status === 429) return { err: "busy" };
      if (!r.ok) return { err: "down" }; const j = await r.json(); if (!j || typeof j.answer !== "string") return { err: "down" };
      const cards = (j.citations || []).map((c) => `<div class="aqcard">${G.trustChip(c.trust || "Official")}<b>${esc(G.lang === "ne" && c.title_ne ? c.title_ne : c.title)}</b><span class="meta">${esc(c.agency || "")}${c.time ? " · " + G.npt(c.time) : ""}</span>${c.url ? link(c.url, T("स्रोत", "Source")) : ""}</div>`).join("");
      if (j.card && j.card.v === 1) return { html: cardHtml(j) };
      return { html: `<p class="aqai">${esc(G.num(j.answer))}</p>${cards ? `<div class="aqcards">${cards}</div>` : `<p class="meta">${T("आधिकारिक स्रोत भेटिएन।", "No official source cited.")}</p>`}<p class="meta aqaim">${T("Claude ले गतिको आधिकारिक सूचनाबाट मात्र तयार गरेको उत्तर; स्रोत हेर्नुहोस्।", "Written by Claude from Gati's official items only; check the sources.")}</p>` };
    } catch (e) { return { err: e && e.name === "AbortError" ? (inflight && !inflight.timedOut ? "cancel" : "slow") : "down" }; } finally { inflight = null; }
  }
  const ERR = { offline: ["हजुर अफलाइन हुनुहुन्छ।", "You are offline."], busy: ["धेरै प्रश्न आए, केही बेरपछि फेरि सोध्नुहोस्।", "Too many questions right now, try again shortly."], slow: ["जवाफ आउन धेरै समय लाग्यो।", "The answer took too long."], down: ["प्रत्यक्ष जवाफ अहिले उपलब्ध छैन।", "Live answers are unavailable right now."], cancel: ["हजुरले रोक्नुभयो।", "You stopped this answer."] };
  const note = (e, q) => `<p class="aqnote" role="note">${T(ERR[e][0] + " गतिमा सुरक्षित जानकारी देखाउँदै।", ERR[e][1] + " Showing Gati's saved information.")}${q && e !== "offline" ? ` <button type="button" class="aqbtn aqretry" data-retry="${esc(q)}">↻ ${T("फेरि प्रयास गर्नुहोस्", "Try again")}</button>` : ""}</p>`;
  const STAGE = [[0, "आधिकारिक स्रोत हेर्दै…", "Checking official sources…"], [3, "नेपाल प्रहरी, मौसम विभाग र NDRRMA का सूचना पढ्दै…", "Reading Nepal Police, weather department and NDRRMA items…"], [9, "उत्तर लेख्दै, स्रोत जोड्दै…", "Writing the answer and attaching sources…"], [18, "अझै काम गर्दै; ३० सेकेन्डसम्म लाग्न सक्छ।", "Still working; this can take up to 30 seconds."]];
  const LOOK = () => `<span class="aqdots" aria-hidden="true"><i></i><i></i><i></i></span><span>${T("गतिको विवरणमा हेर्दै…", "Looking in Gati's data…")}</span>`;
  const WAIT = (ai) => `<span class="aqdots" aria-hidden="true"><i></i><i></i><i></i></span><span class="aqwt">${T(STAGE[0][1], STAGE[0][2])}</span>${ai ? `<span class="aqprog" aria-hidden="true"><i></i></span><button type="button" class="aqbtn aqstop" data-cancel>${T("रोक्नुहोस्", "Stop")}</button>` : ""}`;
  /* An answer from Gati's own data comes first and is normally the only one. The hosted AI model is a second step for a
     question that data cannot answer, and only when data/ask-config.json says "ai": true. It is off. */
  async function ask(k, q, chip) {
    log.insertAdjacentHTML("beforeend", `<div class="aqmsg me">${esc(q)}</div><div class="aqmsg bot aqwait" aria-busy="true">${LOOK()}</div>`);
    const w = log.lastElementChild; log.scrollTop = log.scrollHeight;
    const f = panel.querySelector(".aqform button"); if (f) f.disabled = true;
    let html = "";
    try {
      const r = chip && k === "numbers" ? null : await own(q), cf = chip ? null : await J("data/ask-config.json"), miss = !r || r.answers.every((A) => A.topic === "none");
      if (r) html = ownHtml(r);
      if (miss && cf && cf.ai === true && cf.worker) { const x = await hosted(w, q); if (x && x.html) html = x.html; else if (x && x.err) html = note(x.err, q) + html; }
      if (!r) html += k ? await answer(k) : html ? "" : soon() + `<div class="aqchips">${chips()}</div>`;
    } catch (e) { html = soon() + `<div class="aqchips">${chips()}</div>`; }
    w.innerHTML = html; w.classList.remove("aqwait"); w.removeAttribute("aria-busy");
    w.querySelectorAll(".aqchip[data-k]").forEach((c) => (c.onclick = () => ask(c.dataset.k, c.textContent, true)));
    if (f) f.disabled = false;
    if (FULL) log.scrollTop = w.offsetTop - log.offsetTop - 8; else w.scrollIntoView({ block: w.offsetHeight > 260 ? "start" : "nearest" });
  }
  async function hosted(w, q) {
    w.innerHTML = WAIT(true); const t0 = Date.now(), tick = setInterval(() => { const sec = (Date.now() - t0) / 1000, st = STAGE.filter((x) => sec >= x[0]).pop(), el = w.querySelector(".aqwt"), pb = w.querySelector(".aqprog i");
      if (el && el.dataset.s !== String(st[0])) { el.dataset.s = st[0]; el.textContent = T(st[1], st[2]); } if (pb) pb.style.width = Math.min(95, (sec / 30) * 100) + "%"; }, 500);
    try { return await claude(q); } finally { clearInterval(tick); }
  }
  /* Phone keyboard: keep the input dock just above the on-screen keyboard (visualViewport), hide the tab bar while typing */
  if (window.visualViewport) { const vv = visualViewport, fit = () => { const kb = Math.max(0, innerHeight - vv.height - vv.offsetTop); document.documentElement.style.setProperty("--kb", kb + "px"); document.documentElement.classList.toggle("kb-open", kb > 120); }; vv.addEventListener("resize", fit); vv.addEventListener("scroll", fit); }
  const askers = () => document.querySelectorAll("a[data-ask]");
  const mark = (on) => { askers().forEach((a) => a.setAttribute("aria-expanded", String(on))); if (btn) btn.setAttribute("aria-expanded", String(on)); };
  /* On a wide screen the panel opens under the pinned header, at the right edge of the page; on a phone it is a sheet
     from the bottom (CSS). A low window starts it just under the button, so there is room to read. */
  function place() {
    const a = document.querySelector("a.askbtn[data-ask]"), r = a && a.getBoundingClientRect();
    if (!r || !r.width) { panel.classList.remove("drop"); panel.style.top = panel.style.right = panel.style.maxHeight = ""; return; }
    const W = document.documentElement.clientWidth, head = a.closest("header"), hb = head ? head.getBoundingClientRect().bottom : r.bottom;
    const top = Math.max(8, Math.round((innerHeight - hb > 520 ? hb : r.bottom) + 10)), right = Math.max(12, Math.round(W - a.parentElement.getBoundingClientRect().right));
    panel.classList.add("drop"); panel.style.top = top + "px"; panel.style.right = right + "px"; panel.style.maxHeight = `min(680px, calc(100vh - ${top + 16}px))`;
  }
  /* With a mouse the cursor goes to the question box. On a touch screen that would bring the keyboard up over the
     emergency numbers and the suggestions, so the close button takes the focus and the box waits for a tap. */
  const touch = () => window.matchMedia && matchMedia("(pointer: coarse)").matches;
  function open(from) { lastFocus = from || document.activeElement; panel.hidden = false; place(); mark(true); if (btn) btn.hidden = true; document.body.classList.add("aq-open"); setTimeout(() => panel.querySelector(touch() ? ".aqx" : "#aqin").focus({ preventScroll: true }), 30); }
  function close() { panel.hidden = true; if (btn) btn.hidden = false; mark(false); document.body.classList.remove("aq-open"); if (lastFocus && lastFocus.focus) lastFocus.focus(); }
  const plain = (e) => !(e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey);   /* a new-tab click still opens the ask/ page */
  function init() {
    if (FULL) { const host = document.getElementById("askfull") || document.getElementById("main"); build(host); G.onLang(render);
      askers().forEach((a) => a.addEventListener("click", (e) => { if (plain(e)) { e.preventDefault(); panel.querySelector("#aqin").focus(); } })); return; }
    build(document.body);
    askers().forEach((a) => { a.setAttribute("aria-haspopup", "dialog"); a.setAttribute("aria-controls", "askpanel"); a.addEventListener("click", (e) => { if (!plain(e)) return; e.preventDefault(); if (panel.hidden) open(a); else close(); }); });
    /* An older saved common.js has no Ask button of its own: keep a floating one, which opens the chat straight away. */
    if (!askers().length) { btn = document.createElement("button"); btn.type = "button"; btn.className = "aqfab"; btn.setAttribute("aria-haspopup", "dialog"); btn.setAttribute("aria-controls", "askpanel"); btn.innerHTML = ICON;
      const lab = () => btn.setAttribute("aria-label", T("गतिलाई सोध्नुहोस्", "Ask Gati")); lab(); G.onLang(lab); btn.onclick = () => open(btn); document.body.appendChild(btn); }
    mark(false);
    addEventListener("resize", () => { if (!panel.hidden) place(); });
    panel.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { e.preventDefault(); close(); return; }
      if (e.key !== "Tab") return;
      const f = [...panel.querySelectorAll("a[href],button:not([disabled]),input")].filter((x) => x.offsetParent !== null);
      if (!f.length) return; const a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    });
    G.onLang(render);
  }
  if (!G.district) { const d = document.createElement("script"); d.src = R + "assets/js/district.js"; document.body.appendChild(d); }
  init();
})();
