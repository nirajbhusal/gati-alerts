/* /feed/ (canonical; /stories/ redirects here): "सूचना फिड · Feed". Vertical swipe-up feed, one alert per screen, CSS scroll-snap.
   Active alerts first, then alerts sent in the last 30 days marked expired/superseded, then an "all caught up" card.
   Everything comes from data/alerts.json (the CAP messages). Nothing is invented. */
(function () {
  const G = window.Gati, b = G.b, esc = G.esc, R = G.root, SITE = G.country.site;
  const feed = document.getElementById("feed"), sheet = document.getElementById("sheet"), sb = document.getElementById("sheetbody");
  const dash = document.getElementById("stdash");
  const T = (ne, en) => (G.lang === "ne" ? ne : en);
  const SR = { Extreme: 0, Severe: 1, Moderate: 2, Minor: 3, Unknown: 4 };
  const MT = { Alert: ["मूल सूचना", "Original"], Update: ["अद्यावधिक", "Update"], Cancel: ["रद्द", "Cancel"] };
  const isActive = (a) => new Date(a.expires) > Date.now() && !a.supersededBy && a.msgType !== "Cancel";
  const agency = (i) => (i.senderName || "").split(" — ")[0].split(" · ")[0];
  const srcTime = (a, i) => i.params["gati:sourceTime"] || a.sent;
  let items = [], by = {};
  /* Cards view shows active alerts, then the "all seen" card; past alerts follow only when asked for. */
  /* The feed never ends on an empty screen: after the active alerts come today's items (the same ones the home page shows:
     weather, rain, highways, power, rivers), then the last 30 days' past alerts, each still marked as past. */
  let showOld = true, TODAY = [];
  const TONE = { ok: "#16a34a", info: "#2B7BD6", warn: "#F28C1E", yel: "#CA8A04", bad: "#DC2626", mute: "#64748B" };
  const today = () => { const t = G.today && G.today.get(); if (!t) return;
    TODAY = (t.head && t.head.kind !== "alert" ? [{ tone: t.head.kind === "ok" ? "ok" : "warn", icon: G.MIC ? G.MIC(t.head.kind === "ok" ? "safety" : "weather", 20) : "", href: t.head.href, label: T("अहिले · आधिकारिक स्रोतअनुसार", "Right now · per official sources"), value: t.head.title, sub: t.head.sub, foot: "" }] : []).concat(t.items); };
  function todayCard(x, n) { const big = x.icon.replace(/width="20" height="20"/, 'width="160" height="160"'), av = x.icon;
    return `<div class="gft" style="--k:${TONE[x.tone] || TONE.info}"><div class="gftbg"></div><div class="gftwm" aria-hidden="true">${big}</div>
      <div class="gftcap"><p class="gftk"><span class="gftav" aria-hidden="true">${av}</span><span>${T("आज", "Today")}</span><small>${G.num(String(n + 1))}/${G.num(String(TODAY.length))}</small></p>
        <p class="gftl">${x.label}</p><h2>${x.value}</h2>${x.sub ? `<p class="gfts">${x.sub}</p>` : ""}${x.foot ? `<p class="gftf">${x.foot}</p>` : ""}
        <p><a class="gftgo" href="${R}${x.href}">${T("पूरा हेर्नुहोस्", "See it in full")} →</a></p></div>
      <div class="gftrail"><a href="${R}affected/"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-6.500-5.800-6.500-10.500a6.500 6.500 0 0 1 13 0C18.500 15.200 12 21 12 21z"/><circle cx="12" cy="10.500" r="2.400"/></svg>${T("म प्रभावित?", "Affected?")}</a>
        <button type="button" data-tshare="${esc(x.href)}">${G.SHAREICON || ""}${T("सेयर", "Share")}</button></div></div>`; }
  const nAct = () => items.filter(isActive).length;
  const url = (a) => (a.demo ? "?demo=0" : `${SITE}alerts/${a.identifier}/`);

  function status(a) {
    if (isActive(a)) return `<span class="tag">${T("चालु", "Active")}</span>`;
    return `<span class="tag exp">${new Date(a.expires) <= Date.now() ? T("म्याद सकियो", "Expired") : T("पछि अद्यावधिक भयो", "Superseded")}</span>`;
  }
  /* Hazard art (inline SVG line icons on a severity-tinted disc) */
  const HZ = {
    flood: '<path d="M4 30c4 0 4-3 8-3s4 3 8 3 4-3 8-3 4 3 8 3 4-3 8-3"/><path d="M4 38c4 0 4-3 8-3s4 3 8 3 4-3 8-3 4 3 8 3 4-3 8-3"/><path d="M14 22V12l10-6 10 6v10"/><path d="M21 22v-6h6v6"/>',
    landslide: '<path d="M4 40 22 10l10 14 6-6 8 22z"/><circle cx="30" cy="34" r="2.5"/><circle cx="37" cy="30" r="2"/><circle cx="24" cy="36" r="1.8"/>',
    earthquake: '<path d="M4 26h8l4-12 6 24 6-18 4 6h12"/><path d="M10 40l6-4 6 4 6-4 6 4"/>',
    weather: '<path d="M14 30a8 8 0 1 1 2-15.8A11 11 0 0 1 37 18a6 6 0 0 1-1 12z"/><path d="M16 36l-2 5M24 36l-2 5M32 36l-2 5"/>',
    road: '<path d="M18 6 10 42M30 6l8 36"/><path d="M24 8v6M24 20v6M24 32v6"/><path d="M20 30h8l3 8H17z" fill="currentColor" opacity=".25"/>',
    fire: '<path d="M24 42c-8 0-13-5-13-12 0-8 7-11 8-20 5 4 6 8 6 11 2-2 3-5 3-7 5 4 9 9 9 16 0 7-5 12-13 12z"/>',
    lightning: '<path d="M27 4 12 26h11l-4 18 17-24H25z"/>',
    cold: '<path d="M24 4v40M7 14l34 20M41 14 7 34"/><path d="m19 8 5 4 5-4M19 40l5-4 5 4"/>',
    glof: '<path d="M4 22 14 10l8 8 6-6 16 10"/><path d="M4 32c4 0 4-3 8-3s4 3 8 3 4-3 8-3 4 3 8 3 4-3 8-3"/><path d="M4 40c4 0 4-3 8-3s4 3 8 3 4-3 8-3 4 3 8 3 4-3 8-3"/>',
    other: '<path d="M24 6 4 42h40z"/><path d="M24 20v10M24 35v.01"/>',
  };
  const HZN = { flood: ["बाढी", "Flood"], landslide: ["पहिरो", "Landslide"], earthquake: ["भूकम्प", "Earthquake"], weather: ["मौसम", "Weather"], road: ["सडक", "Road"], fire: ["आगलागी", "Fire"], lightning: ["चट्याङ", "Lightning"], cold: ["शीतलहर", "Cold wave"], glof: ["हिमताल", "GLOF"] };
  const art = (a) => `<div class="fart" aria-hidden="true"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${HZ[a.hazard] || HZ.other}</svg></div>`;
  /* Mini map of affected districts, projected from data/districts.geojson */
  let DP = null;
  G.json("data/districts.geojson").then((g) => {
    const W = 200, H = 100, X = (x) => (((x - 80) / 8.3) * W).toFixed(1), Y = (y) => (((30.5 - y) / 4.2) * H).toFixed(1);
    DP = g.features.map((f) => { const P = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
      return [f.id, P.map((p) => "M" + p[0].filter((_, k) => k % 3 === 0).map(([x, y]) => X(x) + " " + Y(y)).join("L") + "Z").join("")]; });
    feed.querySelectorAll(".fmini[data-k]").forEach((m) => { const a = items[+m.dataset.k]; if (a) m.innerHTML = mini(a); });
  }).catch(() => {});
  function mini(a) {
    if (!DP) return "";
    const all = !a.districts.length, c = G.SEVCOLOR[a.severity] || G.SEVCOLOR.Unknown;
    const dots = a.areas.flatMap((x) => x.circles).map((cc) => { const [y, x] = cc.split(" ")[0].split(",").map(Number); return `<circle cx="${((x - 80) / 8.3) * 200}" cy="${((30.5 - y) / 4.2) * 100}" r="3.5" fill="${c}" stroke="#fff" stroke-width="1.2"/>`; }).join("");
    return `<svg viewBox="0 0 200 100" role="img" aria-label="${esc(T("प्रभावित जिल्ला नक्सा", "Map of affected districts"))}">${DP.map(([id, d]) => `<path d="${d}" fill="${all || a.districts.includes(id) ? c : "rgba(120,128,138,.18)"}" fill-opacity="${all ? ".45" : "1"}" stroke="rgba(255,255,255,.35)" stroke-width=".4"/>`).join("")}${dots}</svg>`;
  }
  const LV = { Extreme: 5, Severe: 4, Moderate: 3, Minor: 2, Unknown: 1 };
  function left(a) {
    const ms = Date.parse(a.expires) - Date.now();
    if (ms <= 0) return [T("सकियो", "Ended"), T("म्याद", "Expiry")];
    const h = Math.round(ms / 36e5); return h < 48 ? [`${G.num(String(h))} ${T("घण्टा", "h")}`, T("बाँकी", "left")] : [`${G.num(String(Math.round(h / 24)))} ${T("दिन", "days")}`, T("बाँकी", "left")];
  }
  function card(a, k) {
    const i = a.info[G.lang] || a.info.ne, sev = G.SEV[a.severity] ? a.severity : "Unknown", act = isActive(a);
    const areas = a.areas.map((x) => x[G.lang] || x.en).filter(Boolean).join(" · ");
    const lv = LV[sev], tl = left(a), nd = a.districts.length;
    const na = nAct(), PIN = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-6.5-5.8-6.5-10.5a6.5 6.5 0 0 1 13 0C18.5 15.2 12 21 12 21z"/><circle cx="12" cy="10.5" r="2.4"/></svg>';
    /* the reel: the map fills the top, the words sit at the bottom left like a caption, the actions run down the right */
    const IC = (d) => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`, sv = saved().includes(a.identifier);
    const hz = `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${HZ[a.hazard] || HZ.other}</svg>`;
    return `<div class="rl" data-k="${k}"><div class="rlbg"></div><div class="rlwm" aria-hidden="true">${hz}</div>
      <div class="rlvis">${mini(a)}</div>
      ${act && na > 1 && na <= 14 ? `<div class="rlprog" aria-hidden="true">${Array.from({ length: na }, (_, n) => `<i${n <= k ? ' class="on"' : ""}></i>`).join("")}</div>` : ""}
      <div class="rlcap">
        <p class="rlby"><span class="rlav" aria-hidden="true">${hz}</span><a href="${esc(i.web)}" target="_blank" rel="noopener" title="${esc(agency(i))}">${esc(G.agencyOf(a))}</a>${a.trust === "Official" ? `<span class="fok" title="${T("आधिकारिक स्रोत", "Official source")}">✓<span class="vh"> ${T("आधिकारिक", "Official")}</span></span>` : G.trustChip(a.trust)}<small title="${esc(G.npt(srcTime(a, i)))}">· ${G.ago(srcTime(a, i))}</small>${act ? `<span class="rlpos">${G.num(String(k + 1))}/${G.num(String(na))}</span>` : ""}</p>
        <div class="rlchips">${G.sevChip(sev)}${status(a)}${G.roadOngoingChip(a)}${G.district && G.district.get() && a.districts.includes(G.district.get()) ? `<span class="tag fmine">📍 ${T("मेरो जिल्ला", "My district")}</span>` : ""}<span class="tag">#${esc(T(...(HZN[a.hazard] || [i.event, i.event])))}</span><span class="tag">${nd ? `${G.num(String(nd))} ${T("जिल्ला", nd === 1 ? "district" : "districts")}` : T("देशभर", "All Nepal")}</span>${act ? `<span class="tag">${tl[0]} ${tl[1]}</span>` : ""}</div>
        <h2 title="${esc(i.headline)}">${esc(G.headline(a, i))}</h2>
        ${G.roadOngoingLine(a)}
        ${i.instruction ? `<button type="button" class="rlins" data-act="details" data-k="${k}"><strong>${act ? T("के गर्ने", "What to do") : T("त्यति बेलाको निर्देशन", "Instruction at the time")}:</strong> ${esc(i.instruction)} <u>${T("थप", "more")}</u></button>` : ""}
        <p class="rlrelay"><a class="relaylink" href="${G.root}about/">${T("गतिले आधिकारिक स्रोत मात्र प्रसारण गर्छ", "Gati relays official sources")}</a></p>
      </div>
      <div class="rail">
        <a class="railaf" href="${R}affected/">${PIN}${T("म प्रभावित?", "Affected?")}</a>
        <button type="button" data-act="save" data-k="${k}" aria-pressed="${sv}">${IC('<path d="M6.5 3.5h11a1 1 0 0 1 1 1V21l-6.500-4.300L5.500 21V4.500a1 1 0 0 1 1-1z"/>')}<i class="rll">${sv ? T("राखियो", "Saved") : T("राख्नुहोस्", "Save")}</i></button>
        <button type="button" data-act="follow" data-k="${k}">${IC('<path d="M12 5v14M5 12h14"/>')}${T("पछ्याउ", "Follow")}</button>
        <button type="button" data-act="share" data-k="${k}">${G.SHAREICON || ""}${T("सेयर", "Share")}</button>
        <button type="button" data-act="details" data-k="${k}">${IC('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.500v.500"/>')}${T("विवरण", "Details")}</button>
      </div><div class="rlburst" aria-hidden="true">${IC('<path d="M6.5 3.5h11a1 1 0 0 1 1 1V21l-6.500-4.300L5.500 21V4.500a1 1 0 0 1 1-1z"/>')}</div></div>`;
  }
  /* saved notices stay on this device (localStorage "gati-saved"); a double tap on the picture saves too */
  const saved = () => { try { return JSON.parse(localStorage.getItem("gati-saved") || "[]"); } catch (e) { return []; } };
  function toggleSave(a, on) { let L = saved(); const has = L.includes(a.identifier); if (on === true && has) return true; L = has ? L.filter((x) => x !== a.identifier) : [a.identifier].concat(L).slice(0, 100); try { localStorage.setItem("gati-saved", JSON.stringify(L)); } catch (e) { /* still shown as saved for this visit */ }
    feed.querySelectorAll(`.rail [data-act=save][data-k="${items.indexOf(a)}"]`).forEach((b) => { b.setAttribute("aria-pressed", !has); const t = b.querySelector(".rll"); if (t) t.textContent = !has ? T("राखियो", "Saved") : T("राख्नुहोस्", "Save"); }); return !has; }
  function endCard(nAct) { const nOld = items.length - nAct;
    return `<div class="fmain fend"><h2>${nAct ? T("चालु सूचना सबै हेरिसक्नुभयो", "You have seen all active alerts") : T("अहिले गतिमा कुनै चालु सूचना छैन", "No active alert in Gati right now")}</h2>
      <p>${T("यसको अर्थ खतरा छैन भन्ने होइन। आफ्नो क्षेत्रको आधिकारिक सूचना र मौसम हेरिरहनुहोस्।", "This is not an all clear and implies no absence of risk. Keep checking official notices and the weather for your area.")}</p>
      <p><a href="${R}alerts/">${T("सबै सूचनाको अभिलेख", "Archive of all alerts")}</a> · <a href="${R}">${T("गृहपृष्ठ", "Home")}</a> · <a href="${R}patro/">${T("पात्रो", "Patro")}</a></p>
      ${nOld && !showOld ? `<p><button type="button" class="btn alt" data-act="older">${T(`पछिल्ला ३० दिनका पुराना सूचना हेर्नुहोस् (${G.num(String(nOld))})`, `See past alerts from the last 30 days (${nOld})`)}</button></p>` : ""}
      <p class="fdisc">${T("आपत्कालमा १००, १०१, १०२ वा १२३४ मा फोन गर्नुहोस्।", "In an emergency call 100, 101, 102 or 1234.")}</p></div>`;
  }
  function openSheet(html, label) { sb.innerHTML = html; sheet.hidden = false; sheet.setAttribute("aria-label", label); document.getElementById("sheetx").focus(); }
  const closeSheet = () => { sheet.hidden = true; };
  document.getElementById("sheetx").onclick = closeSheet;
  sheet.addEventListener("click", (e) => { if (e.target === sheet) closeSheet(); });
  function shareSheet(a) {
    const i = a.info[G.lang] || a.info.ne; G.share({ url: url(a), title: i.headline, text: i.headline });
  }

  /* Follow: add the alert's districts to My watchlist (localStorage "gati-watch", same as /me/ watchlist). */
  const wget = () => { try { const w = JSON.parse(localStorage.getItem("gati-watch") || "{}"); return { d: w.d || [], r: w.r || [] }; } catch (e) { return { d: [], r: [] }; } };
  function followSheet(a) {
    if (!a.districts.length) { openSheet(`<h3>${T("जिल्ला पछ्याउनुहोस्", "Follow district")}</h3><p>${T("यो सूचना देशभरका लागि हो।", "This alert covers all of Nepal.")}</p>`, T("पछ्याउनुहोस्", "Follow")); return; }
    Promise.all(a.districts.map((c) => G.district.name(c).then((n) => [c, n]))).then((L) => { const w = wget();
      openSheet(`<h3>${T("जिल्ला पछ्याउनुहोस्", "Follow district")}</h3><p class="meta">${T("पछ्याएका जिल्ला मेरो सूची र सूचना पृष्ठमा देखिन्छन्। यही ब्राउजरमा मात्र।", "Followed districts show in My watchlist and on the notifications page. This browser only.")}</p><p><a href="${G.root}notifications/">🔔 ${T("सूचना र नोटिफिकेसन", "Alerts & notifications")}</a></p>
        <div class="fopts">${L.map(([c, n]) => `<button type="button" class="fopt" data-c="${esc(c)}" aria-pressed="${w.d.includes(c)}">📍 ${esc(n)}</button>`).join("")}</div><p><a href="${R}me/">${T("मेरो सूची", "My watchlist")} →</a></p>`, T("पछ्याउनुहोस्", "Follow"));
      sb.querySelectorAll(".fopt[data-c]").forEach((o) => (o.onclick = () => { const w = wget(), c = o.dataset.c; w.d = w.d.includes(c) ? w.d.filter((x) => x !== c) : w.d.concat(c); try { localStorage.setItem("gati-watch", JSON.stringify(w)); } catch (e) {} o.setAttribute("aria-pressed", w.d.includes(c)); }));
    });
  }
  function qrSheet(a) {
    openSheet(`<h3>QR · ${T("स्थायी लिङ्क", "Permalink")}</h3>${a.demo ? `<p>DEMO</p>` : `<img class="fqr" src="${R}stories/qr/${esc(a.identifier)}.svg" alt="QR" width="220" height="220">
      <p><a href="${esc(url(a))}">${esc(url(a))}</a></p><p><a href="${R}stories/img/${esc(a.identifier)}.png" download>${T("फिड तस्बिर (१०८०×१९२०)", "Feed image (1080×1920)")}</a></p>`}`, "QR");
  }
  function detailSheet(a) {
    const i = a.info[G.lang] || a.info.ne;
    const chain = (a.chain || []).map((c, k) => { const lab = `${G.num(k + 1)}. ${T(MT[c.msgType][0], MT[c.msgType][1])} · ${G.npt(c.sent)}`;
      return c.id === a.identifier ? `<li><strong>${lab}</strong></li>` : `<li><a href="${a.demo ? "#" : R + "alerts/" + esc(c.id) + "/"}">${lab}</a></li>`; }).join("");
    const corr = i.params["gati:correction"];
    openSheet(`<div class="chips">${G.sevChip(a.severity)}${G.trustChip(a.trust)}${a.state ? G.trustChip(a.state) : ""}${status(a)}</div>
      <h3>${esc(i.headline)}</h3>
      <p class="meta">🕒 ${T("स्रोतको समय", "Source time")}: ${G.npt(srcTime(a, i))} · ${T("म्याद", "Expires")}: ${G.npt(a.expires)}</p>
      ${corr ? `<div class="correction">✎ ${esc(corr)}</div>` : ""}
      <p>${esc(i.description)}</p>
      ${i.instruction ? `<div class="instr"><strong>${T("निर्देशन", "Instruction")}:</strong> ${esc(i.instruction)}</div>` : ""}
      ${chain ? `<h4>🔗 ${T("संस्करण", "Versions")}</h4><ol class="plist">${chain}</ol>` : ""}
      <p class="meta src">${T("स्रोत", "Source")}: <strong>${esc(agency(i))}</strong> · <a href="${esc(i.web)}" target="_blank" rel="noopener">${T("मूल सूचना", "Original notice")} ↗</a>
      ${a.demo ? "" : ` · <a href="${R}alerts/${esc(a.identifier)}/">${T("पूरा पृष्ठ", "Full page")}</a> · <a href="${R}cap/${esc(a.identifier)}.xml">CAP</a>`}</p>
      <p class="frb"><button type="button" class="fopt" id="dsfollow">＋ ${T("जिल्ला पछ्याउनुहोस्", "Follow district")}</button> <button type="button" class="fopt" id="dsqr">▦ ${T("QR र तस्बिर", "QR and image")}</button></p>`, T("विवरण", "Details"));
    sb.querySelector("#dsfollow").onclick = () => followSheet(a); sb.querySelector("#dsqr").onclick = () => qrSheet(a);
  }
  feed.addEventListener("click", (e) => {
    const t = e.target.closest("[data-act]"); if (!t) return;
    if (t.dataset.act === "older") { showOld = true; draw(); const first = feed.querySelector(".fcard.old"); if (first) first.scrollIntoView({ behavior: "smooth" }); return; }
    const a = items[+t.dataset.k]; if (t.dataset.act === "save") { toggleSave(a); return; }
    ({ share: shareSheet, qr: qrSheet, details: detailSheet, follow: followSheet })[t.dataset.act](a);
  });
  { let lastTap = 0; const burst = (rl) => { const k = +rl.dataset.k; if (!items[k]) return; toggleSave(items[k], true); const bx = rl.querySelector(".rlburst"); if (bx) { bx.classList.remove("go"); void bx.offsetWidth; bx.classList.add("go"); } };
    feed.addEventListener("dblclick", (e) => { const rl = e.target.closest(".rl"); if (rl && !e.target.closest(".rail,a,button")) burst(rl); });
    feed.addEventListener("touchend", (e) => { const rl = e.target.closest && e.target.closest(".rl"); if (!rl || e.target.closest(".rail,a,button")) return; const n = Date.now(); if (n - lastTap < 300) { burst(rl); lastTap = 0; } else lastTap = n; }, { passive: true }); }
  /* Lazy-load: each screen is an empty shell until it nears the viewport. */
  /* the card on screen gets .in, which plays its entrance once */
  const seen = new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) en.target.classList.add("in"); }), { root: feed, threshold: 0.55 });
  const io = new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) { fill(en.target); seen.observe(en.target); } }), { root: feed, rootMargin: "100% 0px" });
  function fill(el) {
    if (el.dataset.done) return; el.dataset.done = "1"; io.unobserve(el);
    if (el.dataset.k[0] === "t") { const n = +el.dataset.k.slice(1); el.innerHTML = TODAY[n] ? todayCard(TODAY[n], n) : ""; return; }
    const k = +el.dataset.k; el.innerHTML = k < items.length ? card(items[k], k) : endCard(items.filter(isActive).length);
  }
  /* Compact view: a plain list grouped by day of source time (NPT), newest day first within active/older. Saved locally. */
  const VK = "gati-feed-view", vb = document.getElementById("fview");
  let compact = (() => { try { return localStorage.getItem(VK) === "list"; } catch (e) { return false; } })();
  vb.onclick = () => { compact = !compact; try { localStorage.setItem(VK, compact ? "list" : ""); } catch (e) {} draw(); };
  const dayKey = (t) => new Date(Date.parse(t) + G.tzMs).toISOString().slice(0, 10);
  const MN = ["जनवरी", "फेब्रुअरी", "मार्च", "अप्रिल", "मे", "जुन", "जुलाई", "अगस्ट", "सेप्टेम्बर", "अक्टोबर", "नोभेम्बर", "डिसेम्बर"], WN = ["आइत", "सोम", "मङ्गल", "बुध", "बिहि", "शुक्र", "शनि"];
  const dayLab = (k) => { const d = new Date(k + "T12:00:00Z"); if (G.lang === "ne") return `${WN[d.getUTCDay()]}, ${MN[d.getUTCMonth()]} ${G.num(String(d.getUTCDate()))}, ${G.num(String(d.getUTCFullYear()))}`;
    return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }); };
  function row(a, k) { const i = a.info[G.lang] || a.info.ne, sev = G.SEV[a.severity] ? a.severity : "Unknown";
    return `<li class="frow${isActive(a) ? "" : " old"}" style="--sc:${G.SEVCOLOR[sev]}"><div class="ftags">${G.sevChip(sev)}${status(a)}${G.roadOngoingChip(a)}<span class="tag">${esc(T(...(HZN[a.hazard] || [i.event, i.event])))}</span></div>
      <a class="frh" href="${esc(url(a))}">${esc(G.headline(a, i))}</a>
      ${G.roadOngoingLine(a)}
      <p class="meta">🕒 ${G.npt(srcTime(a, i))} · <a href="${esc(i.web)}" target="_blank" rel="noopener" title="${esc(agency(i))}">${esc(G.agencyOf(a))} ↗</a> ${G.trustChip(a.trust)}</p>
      <p class="frb"><button type="button" class="fopt" data-act="share" data-k="${k}">${T("सेयर", "Share")}</button> <button type="button" class="fopt" data-act="follow" data-k="${k}">${T("जिल्ला पछ्याउनुहोस्", "Follow district")}</button> <button type="button" class="fopt" data-act="details" data-k="${k}">${T("विवरण", "Details")}</button></p></li>`; }
  function drawList() {
    feed.classList.add("flist"); let html = "", cur = "", sect = "";
    items.forEach((a, k) => { const s = isActive(a) ? "a" : "o", d = dayKey(srcTime(a, a.info.en || a.info.ne));
      if (s !== sect) { if (sect) html += "</ul>"; html += `<h3 class="fgrp">${s === "a" ? T("चालु सूचना", "Active alerts") : T("पछिल्ला ३० दिन (संग्रह)", "Last 30 days (archive)")}</h3><ul class="flistul">`; sect = s; cur = ""; }
      if (d !== cur) { html += `<li class="fday">${esc(dayLab(d))}</li>`; cur = d; }
      html += row(a, k); });
    feed.innerHTML = (html ? html + "</ul>" : "") + `<div class="fendl">${endCard(items.filter(isActive).length)}</div>`;
  }
  /* ===== Two lanes, never mixed =====
     Official: agency alerts from data/alerts.json (everything above).
     Community: citizen reports a moderator has checked (GitHub issues labelled "verified"). Every community card
     carries a fixed "not an official warning" band and its own colour, so it cannot be mistaken for an agency alert. */
  const LK = "lane", laneBox = document.getElementById("flane"), mainEl = document.getElementById("main");
  let lane = new URLSearchParams(location.search).get(LK) === "community" ? "community" : "official";
  let CR = null, crFailed = false;
  const REPO = G.country.repository;
  const cparse = (body) => { const o = {}; (body || "").split(/^### /m).slice(1).forEach((s) => { const nl = s.indexOf("\n"), k = s.slice(0, nl).trim(); let v = s.slice(nl + 1).trim(); if (v === "_No response_") v = ""; o[k] = v.split("\n---")[0].trim(); }); return o; };
  const cpick = (o, start) => { const k = Object.keys(o).find((x) => x.startsWith(start)); return k ? o[k] : ""; };
  /* Defence in depth: never show contact details even if someone typed them into the public text. */
  const cscrub = (s) => String(s || "").replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "[…]").replace(/(\+?977[-\s]?)?\b9[678]\d{8}\b/g, "[…]").replace(/\b\d[\d\s-]{8,}\d\b/g, "[…]").replace(/!\[[^\]]*\]\([^)]*\)|<img[^>]*>/g, "").replace(/https?:\/\/\S+/g, "");
  const CBAND = () => `<p class="cband" role="note">${T("समुदायको रिपोर्ट · आधिकारिक सूचना होइन", "Community report · not an official warning")}</p>`;
  function ccard(i, n, total) {
    const o = cparse(i.body), corrected = i.labels.some((l) => l.name.toLowerCase() === "corrected");
    const hz = cscrub(cpick(o, "जोखिम")).split(" / ")[G.lang === "ne" ? 0 : 1] || "";
    const dist = cscrub(cpick(o, "जिल्ला")).split(" / ")[G.lang === "ne" ? 0 : 1] || cscrub(cpick(o, "जिल्ला"));
    const where = [cpick(o, "ठाउँ"), cpick(o, "नगर"), cpick(o, "वडा") && T("वडा ", "Ward ") + cpick(o, "वडा")].filter(Boolean).map(cscrub).join(", ");
    const head = [hz, dist].filter(Boolean).join(" · ") || cscrub(i.title.replace(/^\[Report\]\s*/, ""));
    return `<section class="fcard comm" style="--sc:#0F7C86" aria-label="${G.num(String(n))} / ${G.num(String(total))}">
      <div class="fmain">${CBAND()}
        <div class="fhero"><div class="ftags">${G.trustChip(corrected ? "Corrected" : "Verified")}<span class="tag">${T("मोडेरेटरले जाँचेको", "Checked by a moderator")}</span></div><span class="fpos">${G.num(String(n))} / ${G.num(String(total))}</span></div>
        <h2>${esc(head)}</h2>
        ${where ? `<p class="cwhere">📍 ${esc(where)}</p>` : ""}
        <p class="cdesc">${esc(cscrub(cpick(o, "के देख्नुभयो")).slice(0, 420))}</p>
        <p class="meta">🕒 ${T("देखेको", "Observed")}: ${esc(cpick(o, "देखेको").replace(/[^0-9:\- NPTnpt]/g, "").slice(0, 24))} · ${T("पठाएको", "Sent")}: ${G.npt(i.created_at)}</p>
        <p class="cnote">${T("एक नागरिकले देखेको कुरा हो। निर्णय लिनुअघि आधिकारिक सूचना हेर्नुहोस्; आपत्कालमा १०० वा १२३४ मा फोन गर्नुहोस्।", "This is what one citizen saw. Check official notices before acting; in an emergency call 100 or 1234.")}</p>
      </div>
      <div class="rail">
        <button type="button" data-cact="share" data-u="${esc(i.html_url)}" data-t="${esc(head)}">${G.SHAREICON || ""}${T("सेयर", "Share")}</button>
        <a href="${esc(i.html_url)}" target="_blank" rel="noopener"><span aria-hidden="true">≡</span>${T("पूरा रिपोर्ट", "Full report")}</a>
      </div></section>`;
  }
  const cend = (n) => `<section class="fcard comm fendc" style="--sc:#0F7C86"><div class="fmain fend">${CBAND()}
      <h2>${crFailed ? T("समुदायका रिपोर्ट अहिले ल्याउन सकिएन", "Community reports could not be loaded right now") : n ? T("जाँचिएका रिपोर्ट सबै हेरिसक्नुभयो", "You have seen all checked reports") : T("अहिले जाँचिएको कुनै समुदाय रिपोर्ट छैन", "No checked community reports right now")}</h2>
      <p>${T("यहाँ मोडेरेटरले जाँचेका नागरिक रिपोर्ट मात्र देखिन्छन्। जाँच नभएका रिपोर्ट देखाइँदैनन्।", "Only citizen reports a moderator has checked appear here. Unchecked reports are not shown.")}</p>
      <p><a class="btn" href="${R}report/">${T("खतराबारे खबर गर्नुहोस्", "Report a hazard")}</a></p>
      <p><a href="${R}report/#verified">${T("नागरिक रिपोर्ट पेज", "Citizen reports page")}</a> · <a href="${R}about/#trust">${T("गतिले कसरी जाँच्छ", "How Gati checks")}</a></p>
      <p class="fdisc">${T("आपत्कालमा १००, १०१, १०२ वा १२३४ मा फोन गर्नुहोस्।", "In an emergency call 100, 101, 102 or 1234.")}</p></div></section>`;
  function drawCommunity() {
    feed.classList.remove("flist"); chips.hidden = true;
    if (CR === null && !crFailed) { feed.innerHTML = `<section class="fcard comm fendc" style="--sc:#0F7C86"><div class="fmain fend">${CBAND()}<p>…</p></div></section>`;
      G.gh(`https://api.github.com/repos/${REPO}/issues?state=all&per_page=30&labels=verified`, { headers: { Accept: "application/vnd.github+json" } })
        .then((L) => { CR = (L || []).filter((i) => !i.pull_request && !i.labels.some((l) => l.name.toLowerCase() === "retracted")).sort((a, b) => b.created_at.localeCompare(a.created_at)); })
        .catch(() => { crFailed = true; CR = []; }).then(() => { if (lane === "community") drawCommunity(); });
      return; }
    feed.innerHTML = CR.map((i, k) => ccard(i, k + 1, CR.length)).join("") + cend(CR.length); feed.scrollTop = 0;
  }
  function drawLane() {
    laneBox.innerHTML = [["official", T("आधिकारिक", "Official")], ["community", T("समुदाय", "Community")]].map(([k, l]) => `<button type="button" data-lane="${k}" aria-pressed="${k === lane}">${l}</button>`).join("");
    mainEl.classList.toggle("lane-comm", lane === "community");
  }
  laneBox.addEventListener("click", (e) => { const b = e.target.closest("[data-lane]"); if (!b || b.dataset.lane === lane) return; lane = b.dataset.lane;
    try { const u = new URL(location.href); lane === "community" ? u.searchParams.set(LK, "community") : u.searchParams.delete(LK); history.replaceState(null, "", u.pathname + u.search + u.hash); } catch (x) {}
    draw(); if (lane === "official") feed.scrollTop = 0; });
  feed.addEventListener("click", (e) => { const s = e.target.closest("[data-tshare]"); if (s) G.share({ url: new URL(R + s.dataset.tshare, location.href).href, title: document.title }); });
  if (G.today) G.today.load().then(() => { if (lane === "official" && !compact) draw(); });
  feed.addEventListener("click", (e) => { const s = e.target.closest("[data-cact=share]"); if (s) G.share({ url: s.dataset.u, title: s.dataset.t, text: T("समुदायको रिपोर्ट (आधिकारिक सूचना होइन): ", "Community report (not an official warning): ") + s.dataset.t }); });
  function draw() {
    drawLane();
    if (lane === "community") return drawCommunity();
    vb.textContent = compact ? T("कार्ड", "Cards") : T("सूची", "List"); vb.title = compact ? T("कार्ड दृश्य", "Card view") : T("सूची दृश्य", "List view"); vb.setAttribute("aria-pressed", compact);
    dash.textContent = T("ड्यासबोर्ड", "Dashboard");
    if (compact) return drawList();
    feed.classList.remove("flist");
    const pos = feed.scrollTop;
    today();
    const na = nAct(), idx = items.map((a, k) => k), order = idx.filter((k) => k < na).concat(nF() ? [] : TODAY.map((x, n) => "t" + n), showOld ? idx.filter((k) => k >= na) : [], [items.length]);
    feed.innerHTML = order.map((k, n) => { const td = typeof k === "string", a = td ? null : items[k]; return `<section class="fcard${a && !isActive(a) ? " old" : ""}${td ? " ftoday" : a ? "" : " fendc"}" data-k="${k}" style="--sc:${td ? TONE[TODAY[+k.slice(1)].tone] || TONE.info : a ? G.SEVCOLOR[a.severity] || G.SEVCOLOR.Unknown : "#0F7C86"}"
      aria-label="${G.num(n + 1)} / ${G.num(order.length)}"></section>`; }).join("");
    feed.querySelectorAll(".fcard").forEach((s) => io.observe(s));
    feed.scrollTop = pos;
    dash.textContent = T("ड्यासबोर्ड", "Dashboard");
  }
  const go = (d) => feed.scrollBy({ top: d * feed.clientHeight, behavior: "smooth" });
  /* swipe hint until the first move, and previous/next buttons for mouse users */
  const wrap = feed.parentNode, hint = document.createElement("div"); hint.className = "fhint"; hint.setAttribute("aria-hidden", "true"); wrap.append(hint);
  const nav = document.createElement("div"); nav.className = "fnav"; wrap.append(nav);
  const chrome = () => { hint.innerHTML = `<span>⌃</span>${T("माथि स्वाइप गर्नुहोस्", "Swipe up for the next")}`;
    nav.innerHTML = `<button type="button" data-d="-1" aria-label="${T("अघिल्लो", "Previous")}">↑</button><button type="button" data-d="1" aria-label="${T("अर्को", "Next")}">↓</button>`;
    nav.querySelectorAll("button").forEach((b) => (b.onclick = () => go(+b.dataset.d))); };
  chrome(); G.onLang(chrome);
  feed.addEventListener("scroll", () => { if (feed.scrollTop > 40) hint.classList.add("gone"); }, { passive: true });
  addEventListener("keydown", (e) => {
    if (!sheet.hidden) { if (e.key === "Escape") closeSheet(); return; }
    if (compact) return;
    if (e.key === "ArrowDown" || e.key === "PageDown" || e.key === "j") { e.preventDefault(); go(1); }
    else if (e.key === "ArrowUp" || e.key === "PageUp" || e.key === "k") { e.preventDefault(); go(-1); }
  });
  /* Mouse wheel on desktop: one card per gesture. */
  let lock = 0;
  feed.addEventListener("wheel", (e) => { if (compact || Math.abs(e.deltaY) < 4) return; e.preventDefault(); const n = Date.now(); if (n - lock < 600) return; lock = n; go(e.deltaY > 0 ? 1 : -1); }, { passive: false });
  const dp = document.getElementById("fdist");
  const dpDraw = () => { const c = G.district.get(); (c ? G.district.name(c) : Promise.resolve("")).then((n) => { dp.innerHTML = `📍 <b>${n ? esc(n) : T("मेरो जिल्ला", "My district")}</b> ▾`; dp.setAttribute("aria-label", T("मेरो जिल्ला", "My district") + (n ? ": " + n : "")); dp.title = n || T("मेरो जिल्ला छान्नुहोस्", "Choose my district"); }); };
  dp.onclick = () => G.district.open(() => location.reload());
  dpDraw(); G.onLang(dpDraw);
  G.json("data/alerts.json").then((d) => {
    by = Object.fromEntries(d.alerts.map((a) => [a.identifier, a]));
    G.alertById = by;
    const cut = Date.now() - 30 * 864e5;
    const act = d.alerts.filter(isActive).sort((x, y) => SR[x.severity] - SR[y.severity] || (y.sent > x.sent ? 1 : -1));
    const old = d.alerts.filter((a) => !isActive(a) && Date.parse(a.sent) >= cut).sort((x, y) => (y.sent > x.sent ? 1 : -1));
    const my = G.district ? G.district.get() : "";
    const mine = (a) => my && a.districts.includes(my);
    ALL = act.filter(mine).concat(act.filter((a) => !mine(a)), old.filter(mine), old.filter((a) => !mine(a))); apply();
  }).catch(() => { ALL = []; apply(); });
  /* Filters: category (hazard), severity, agency, only active, my district only. Saved in this browser; URL ?hz=&sev=&ag=&act=1&mine=1 also works. */
  const FK = "gati-feed-filter";
  let ALL = [], F = (() => { try { return JSON.parse(localStorage.getItem(FK) || "{}"); } catch (e) { return {}; } })();
  (() => { const q = new URLSearchParams(location.search); ["hz", "sev", "ag"].forEach((k) => { if (q.get(k)) F[k] = q.get(k).split(","); }); ["act", "mine"].forEach((k) => { if (q.get(k)) F[k] = q.get(k) === "1"; }); })();
  const agk = (a) => { const n = agency(a.info.en || a.info.ne); if (/^BIPAD/.test(n)) return "BIPAD"; const m = n.match(/\(([A-Z]{2,})\)/); return m ? m[1] : n.replace(/ Headquarters$/, ""); };
  const fsave = () => { try { localStorage.setItem(FK, JSON.stringify(F)); } catch (e) {} };
  const nF = () => (F.hz || []).length + (F.sev || []).length + (F.ag || []).length + (F.act ? 1 : 0) + (F.mine ? 1 : 0);
  const pass = (a) => { const my = G.district ? G.district.get() : "";
    return (!(F.hz || []).length || F.hz.includes(a.hazard || "other")) && (!(F.sev || []).length || F.sev.includes(G.SEV[a.severity] ? a.severity : "Unknown"))
      && (!(F.ag || []).length || F.ag.includes(agk(a))) && (!F.act || isActive(a)) && (!F.mine || (my && (a.districts.includes(my) || !a.districts.length))); };
  const fb = document.getElementById("ffilt"), chips = document.getElementById("fchips");
  function apply() { items = ALL.filter(pass); draw(); fdraw(); }
  function fdraw() { const n = nF();
    fb.innerHTML = `${T("फिल्टर", "Filter")}${n ? ` <b class="fcount">${G.num(String(n))}</b>` : ""}`;
    fb.setAttribute("aria-label", T("फिड छान्नुहोस्", "Filter the feed") + (n ? ` (${n})` : ""));
    chips.innerHTML = n ? `<span>${G.num(String(items.length))} / ${G.num(String(ALL.length))} ${T("सूचना", "alerts")}</span> <button type="button" class="fclr" id="fclr">${T("सबै देखाउनुहोस्", "Show all")} ✕</button>` : "";
    chips.hidden = !n; const c = document.getElementById("fclr"); if (c) c.onclick = () => { F = {}; fsave(); apply(); }; }
  const chip = (grp, v, lab) => `<button type="button" class="fopt" data-g="${grp}" data-v="${esc(v)}" aria-pressed="${(F[grp] || []).includes(v)}">${lab}</button>`;
  fb.onclick = () => {
    const hz = [...new Set(ALL.map((a) => a.hazard || "other"))], ags = [...new Set(ALL.map(agk))].sort();
    openSheet(`<h3>${T("फिड छान्नुहोस्", "Filter the feed")}</h3>
      <h4>${T("प्रकार", "Category")}</h4><div class="fopts">${hz.map((h) => chip("hz", h, esc(T(...(HZN[h] || ["अन्य", "Other"]))))).join("")}</div>
      <h4>${T("गम्भीरता", "Severity")}</h4><div class="fopts">${Object.keys(SR).map((s) => chip("sev", s, G.sevChip(s))).join("")}</div>
      <h4>${T("स्रोत निकाय", "Source agency")}</h4><div class="fopts">${ags.map((g) => chip("ag", g, esc(g))).join("")}</div>
      <div class="fopts"><label class="ftog"><input type="checkbox" id="fact"${F.act ? " checked" : ""}> ${T("चालु मात्र", "Only active")}</label>
      <label class="ftog"><input type="checkbox" id="fmine"${F.mine ? " checked" : ""}> ${T("मेरो जिल्ला मात्र", "My district only")}</label></div>
      <p class="meta">${T("छनोट यही ब्राउजरमा मात्र सुरक्षित हुन्छ। म्याद सकिएका सूचना हटाइँदैनन्, संग्रहमा रहन्छन्।", "Choices are saved in this browser only. Expired alerts are never removed; they stay in the archive.")}</p>
      <p><button type="button" class="btn" id="fdone">${T("देखाउनुहोस्", "Show")}</button> <button type="button" class="stbtn" id="freset">${T("सबै हटाउनुहोस्", "Clear all")}</button></p>`, T("छान्नुहोस्", "Filter"));
    sb.querySelectorAll(".fopt").forEach((o) => (o.onclick = () => { const g = o.dataset.g, v = o.dataset.v, L = F[g] || []; F[g] = L.includes(v) ? L.filter((x) => x !== v) : L.concat(v); o.setAttribute("aria-pressed", F[g].includes(v)); fsave(); apply(); }));
    sb.querySelector("#fact").onchange = (e) => { F.act = e.target.checked; fsave(); apply(); };
    sb.querySelector("#fmine").onchange = (e) => { if (e.target.checked && !G.district.get()) { e.target.checked = false; closeSheet(); G.district.open(() => { F.mine = true; fsave(); location.reload(); }); return; } F.mine = e.target.checked; fsave(); apply(); };
    sb.querySelector("#fdone").onclick = closeSheet;
    sb.querySelector("#freset").onclick = () => { F = {}; fsave(); apply(); closeSheet(); };
  };
  G.onLang(fdraw); fdraw();
  G.onLang(draw);
  draw();
})();
