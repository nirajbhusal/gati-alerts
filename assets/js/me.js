/* Profile & Settings (me/): one page for what used to be the My Gati drawer and the Settings sheet.
   Same storage keys as before: gati-district, gati-district-recent, gati-aff-radius (affectcore), gati-watch,
   gati-push-district, gati-notif-seen, gati-lang, gati-theme-pref, gati-cal, gati-tsize, gati-sky. Nothing leaves this browser. */
(function () {
  const G = window.Gati; if (!G || document.body.dataset.page !== "me") return;
  const R = G.root, E = G.esc, T = (ne, en) => (G.lang === "ne" ? ne : en), $ = (id) => document.getElementById(id);
  const seg = (k, opts, cur, lab) => `<div class="setseg" role="radiogroup" aria-label="${E(lab)}" data-k="${k}">${opts.map(([v, l]) => `<button type="button" role="radio" data-v="${v}" aria-checked="${v === cur}">${l}</button>`).join("")}</div>`;
  const watch = () => { try { const w = JSON.parse(localStorage.getItem("gati-watch") || "{}"); return (w.d || []).length + (w.r || []).length; } catch (e) { return 0; } };
  /* The profile card at the top: a picture, the name the person gave this browser (optional, never sent anywhere), their district
     and three counts. It is what makes the page read as a profile; the settings sit under it as groups. */
  const NK = "gati-name", nm = () => { try { return (localStorage.getItem(NK) || "").slice(0, 30); } catch (e) { return ""; } };
  const savedN = () => { try { return JSON.parse(localStorage.getItem("gati-saved") || "[]").length; } catch (e) { return 0; } };
  const PERSON = '<svg viewBox="0 0 24 24" width="44" height="44" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8.500" r="3.500"/><path d="M5 20c1.200-3.600 4-5.500 7-5.500s5.800 1.900 7 5.500"/></svg>';
  let editing = false;
  async function head() {
    const box = $("me-head"); if (!box) return; const code = G.district.get(), n = nm();
    let dn = ""; try { dn = code ? await G.district.name(code) : ""; } catch (e) {}
    const first = n ? Array.from(n.trim())[0] || "" : "";
    box.innerHTML = `<div class="gaprotop"><span class="gaproa${first ? " has" : ""}" aria-hidden="true">${first ? E(first) : PERSON}</span>
        <div class="gaprot">${editing ? `<form class="gaprof" id="me-namef"><input id="me-name" maxlength="30" autocomplete="off" value="${E(n)}" aria-label="${T("नाम", "Name")}" placeholder="${T("तपाईंको नाम", "Your name")}"><button type="submit" class="btn">${T("राख्नुहोस्", "Save")}</button></form>`
          : `<b class="gapron">${n ? E(n) : T("मेरो गति", "My Gati")}</b><button type="button" class="gaproe" id="me-nameb">${n ? T("नाम बदल्नुहोस्", "Change name") : T("नाम राख्नुहोस्", "Add your name")}</button>`}
          <button type="button" class="gaprod" id="me-headpick"><span aria-hidden="true">📍</span> ${dn ? E(dn) : T("जिल्ला छान्नुहोस्", "Choose a district")}</button></div></div>
      <div class="gapros"><a href="${R}affected/${code ? "#d=" + encodeURIComponent(code) : ""}"><b>${dn ? E(dn) : "–"}</b><span>${T("मेरो जिल्ला", "My district")}</span></a><a href="${R}old/#watch"><b>${G.num(String(watch()))}</b><span>${T("निगरानी सूची", "Watchlist")}</span></a><a href="${R}feed/"><b>${G.num(String(savedN()))}</b><span>${T("राखिएका सूचना", "Saved alerts")}</span></a></div>
      <p class="gaprono">${T("खाता चाहिँदैन। नाम र छनोट यही ब्राउजरमा मात्र रहन्छन्।", "No account needed. Your name and choices stay in this browser only.")}</p>`;
    const nb = $("me-nameb"); if (nb) nb.onclick = () => { editing = true; head().then(() => { const i = $("me-name"); if (i) i.focus(); }); };
    const nf = $("me-namef"); if (nf) nf.onsubmit = (e) => { e.preventDefault(); const v = $("me-name").value.trim().slice(0, 30); try { v ? localStorage.setItem(NK, v) : localStorage.removeItem(NK); } catch (x) {} editing = false; head(); };
    $("me-headpick").onclick = () => G.district.open(() => { head(); place(); });
  }
  async function place() {
    const box = $("me-place"), code = G.district.get();
    let dn = ""; try { dn = code ? await G.district.name(code) : ""; } catch (e) {}
    box.innerHTML = `<div class="merow2"><span class="melab">📍 ${T("मेरो जिल्ला", "My district")}</span><b class="meval" id="me-dname">${dn ? E(dn) : T("छानिएको छैन", "Not chosen")}</b>
      <button type="button" class="btn" id="me-pick">${dn ? T("बदल्नुहोस्", "Change") : T("छान्नुहोस्", "Choose")}</button></div>
      <div id="me-rad">${G.affect ? G.affect.radiusUI(G.affect.getR()) : ""}</div>
      <p class="meta">${T("गृहपृष्ठ र 'के म प्रभावित छु?' मा प्रयोग हुन्छ।", "Used on Home and in 'Am I affected?'.")} <a href="${R}affected/${code ? "#d=" + encodeURIComponent(code) : ""}">${T("के म प्रभावित छु?", "Am I affected?")} →</a></p>
      <div class="merow2"><span class="melab">⭐ ${T("मेरो निगरानी सूची", "My watchlist")}</span><b class="meval">${G.num(String(watch()))}</b><a href="${R}old/#watch">${T("हेर्नुहोस्", "Open")}</a></div>`;
    $("me-pick").onclick = () => G.district.open(() => { place(); head(); });
    if (G.affect) G.affect.bindRadius($("me-rad"), () => dispatchEvent(new Event("gati:radius")));
  }
  function alerts() {
    const box = $("me-alerts");
    box.innerHTML = `<div class="merow2"><span class="melab">🔔 ${T("सूचनाको सूची र सेटिङ", "Alert list and settings")}</span><b class="meval"></b><a href="${R}notifications/">${T("खोल्नुहोस्", "Open")}</a></div>
      <p class="meta">${T("कुन जिल्ला, कस्तो खतरा र कति गम्भीर सूचना चाहिन्छ, त्यहीँ छान्नुहोस्। माथिको 'मेरो जिल्ला' त्यहाँ पनि लागू हुन्छ।", "Choose districts, hazard types and severity there. 'My district' above applies there too.")}</p>`;
    return Promise.resolve();
  }
  function display() {
    const box = $("me-display");
    box.innerHTML = `<h3>${T("भाषा", "Language")}</h3>${seg("lang", [["ne", "नेपाली"], ["en", "English"]], G.lang, T("भाषा", "Language"))}<div id="me-locale"></div>
      <h3>${T("रूप", "Theme")}</h3>${seg("theme", G.THEMES.map(([k, ne, en]) => [k, T(ne, en)]), G.themePref, T("रूप", "Theme"))}
      <h3>${T("आकाशको झल्को", "Sky look")}</h3>${seg("sky", [["on", T("खुला", "On")], ["off", T("बन्द", "Off")]], G.skyOn && !G.skyOn() ? "off" : "on", T("आकाशको झल्को", "Sky look"))}<p class="meta">${T("मौसम कार्डमा समय र आधिकारिक मौसमअनुसार हल्का रङ। गम्भीर सूचना हुँदा आफैँ बन्द हुन्छ।", "A light tint in the weather card by time of day and the official weather. Turns off by itself during a severe alert.")}</p>
      <h3>${T("अङ्क", "Numerals")}</h3><p class="meta">${T("अङ्क भाषासँगै बदलिन्छन्: नेपालीमा ०१२३, अङ्ग्रेजीमा 0123।", "Numerals follow the language: ०१२३ in Nepali, 0123 in English.")}</p>
      <h3>${T("मिति", "Calendar")}</h3>${seg("cal", [["bs", T("वि.सं.", "BS")], ["ad", T("ई.सं.", "AD")]], G.cal === "bs" ? "bs" : "ad", T("मिति", "Calendar"))}
      <h3>${T("अक्षरको आकार", "Text size")}</h3><span class="tsize setseg" role="group" aria-label="${T("अक्षरको आकार", "Text size")}"><button type="button" data-ts="-1" aria-label="${T("सानो अक्षर", "Smaller text")}">A−</button><button type="button" data-ts="0" aria-label="${T("सामान्य अक्षर", "Default text size")}">A</button><button type="button" data-ts="1" aria-label="${T("ठूलो अक्षर", "Larger text")}">A+</button><output>${G.num(String(G.textSize()))}%</output></span>`;
    box.querySelectorAll(".setseg[data-k] button").forEach((b) => (b.onclick = () => { const k = b.parentElement.dataset.k, v = b.dataset.v;
      if (k === "lang") G.setLang(v); else if (k === "cal") { G.setCal(v); alerts(); } else if (k === "theme") G.setTheme(v); else if (k === "sky" && G.setSky) G.setSky(v === "on");
      display(); const nb = box.querySelector(`[data-k="${k}"] [data-v="${v}"]`); if (nb) nb.focus(); }));
    G.bindTsize(box); G.setTextSize(G.textSize());
  }
  let lastLang = G.lang; const all = () => { display(); return Promise.all([head(), place(), alerts()]).catch(() => {}); };
  G.onLang((l) => { if (l !== lastLang) { lastLang = l; all(); } });
  /* CLS: sections stay hidden (space kept by min-height on main) until every async part is filled, then show at once */
  const m = $("main"); m.classList.add("mewait"); const done = () => m.classList.remove("mewait"); setTimeout(done, 1500); all().then(done);
  if (location.hash) { const t = document.querySelector(location.hash); if (t) t.scrollIntoView(); }
})();
