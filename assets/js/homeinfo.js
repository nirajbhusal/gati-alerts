/* Home info strip below Nepal Now: quick checks, source freshness, per-agency cards, rivers, latest NSC quake, emergency numbers.
   Gati relays, never issues. Every item carries its source and time. Counts are per agency and never added together. */
(function () {
  const box = document.getElementById("hinfo"), G = window.Gati; if (!box || !G) return;
  const R = G.root, T = (ne, en) => (G.lang === "ne" ? ne : en), E = G.esc, N = (s) => G.num(String(s));
  const tm = (iso) => (iso ? `<time datetime="${E(iso)}">${E(G.npt(iso))}</time>` : T("समय छैन", "no time"));
  const J = (p) => G.rawJson(p).catch(() => null)   /* shared loader: one download per file per page */;
  const B = {};
  /* Before you travel: three illustrated steps, each a 44px link (replaces the three quick-check pills) */
  const STEP = { pin: '<path d="M12 21s-6.5-5.8-6.5-10.5a6.5 6.5 0 0 1 13 0C18.5 15.2 12 21 12 21z"/><circle cx="12" cy="10.5" r="2.4"/>',
    route: '<circle cx="6" cy="18" r="2.2"/><circle cx="18" cy="6" r="2.2"/><path d="M8 18h6.5a3.5 3.5 0 0 0 0-7h-5a3.5 3.5 0 0 1 0-7H16"/>',
    trek: '<path d="M2.5 19.5 9 8l4 6 2.5-3.5 6 9z"/><path d="M14.5 6.5l1-2 1 2"/>' };
  const sic = (k) => `<svg class="mic mic-${k === "pin" ? "affected" : k}" viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${STEP[k]}</svg>`;
  /* Before you travel: four actions, each a card with a filled icon tile, a title, a line of what it gives, and an arrow */
  const STEP2 = { plan: '<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M8.5 3v4M15.5 3v4M8 14h3M8 17h6"/>' };
  const stile = (k, col) => `<span class="hgico" style="--c:${col}"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${STEP[k] || STEP2[k]}</svg></span>`;
  const step = (href, k, col, t, d) => `<li><a href="${href}">${stile(k, col)}<span class="hgtx"><b>${t}</b><small>${d}</small></span><span class="hgarr" aria-hidden="true">→</span></a></li>`;
  B.quick = () => `<section class="hgtrav" aria-label="${E(T("यात्रा अघि", "Before you travel"))}"><h2 class="hgt0">${T("यात्रा अघि", "Before you travel")}</h2><p class="hgsub">${T("निस्कनु अघि यी चार कुरा हेर्नुहोस्।", "Four things to check before you set out.")}</p><ol class="hgsteps hgsteps2">
    ${step(R + "affected/", "pin", "#DC143C", T("के म प्रभावित छु?", "Am I affected?"), T("मेरो जिल्लाका चालु आधिकारिक सूचना", "Active official alerts for my district"))}
    ${step(R + "route/", "route", "#F28C1E", T("सडक मार्ग जाँच्नुहोस्", "Check a road route"), T("हरेक खण्डको प्रहरीको सडक अवस्था", "Police road status, section by section"))}
    ${step(R + "trek/", "trek", "#0F7C86", T("पदमार्ग जाँच्नुहोस्", "Check a trek"), T("मौसम, अनुमति, सम्पर्क", "Weather, permits, contacts"))}
    ${step(R + "route/", "plan", "#14202B", T("मेरो यात्रा योजना", "Plan my trip"), T("दिन, समय र सवारी राखेर कार्ड बनाउनुहोस्", "Set the day, time and vehicle, and make a card"))}</ol></section>`;
  /* what Gati holds from each agency and how old it is, read from the data files themselves */
  B.fresh = (D) => { const out = [], last = (f) => D.al.filter(f).reduce((m, a) => (a.sent > m ? a.sent : m), "");
    if (D.wx && D.wx.bulletin5) out.push(`${T("मौसम", "Weather")}: ${tm(D.wx.bulletin5.issued)}`);
    if (D.rv) out.push(`${T("नदी", "Rivers")}: ${E(T(D.rv.as_of_ne, D.rv.as_of_en))}`);
    if (D.rd) out.push(`${T("सडक (प्रहरी, सडक विभाग)", "Roads (Police, DoR)")}: ${E(T(D.rd.as_of_ne, D.rd.as_of_en))}`);
    const pol = last((a) => a.sender === "nepalpolice.gov.np"), nsc = last((a) => a.sender === "seismonepal.gov.np");
    if (pol) out.push(`${T("नेपाल प्रहरी सूचना", "Nepal Police notice")}: ${tm(pol)}`);
    if (nsc) out.push(`NSC: ${tm(nsc)}`);
    return out.length ? `<details class="hifd"><summary>${T("गतिसँग भएको पछिल्लो जानकारी, स्रोत अनुसार", "Latest data Gati holds, by source")}</summary>` + out.map((x) => `<span class="hifs">${x}</span>`).join(" · ") + ` · <a href="${R}sources/">${T("स्रोत स्थिति", "Source health")}</a></details>` : ""; };
  /* Today at a glance: one tile per source, each with its own small graphic, source and time. Counts stay per agency, never added. */
  const IC = { river: '<path d="M3 8c2.5-2 4.5-2 7 0s4.5 2 7 0 3-1.5 4-1"/><path d="M3 13c2.5-2 4.5-2 7 0s4.5 2 7 0 3-1.5 4-1"/><path d="M3 18c2.5-2 4.5-2 7 0s4.5 2 7 0 3-1.5 4-1"/>',
    road: '<path d="M8 3 5 21M16 3l3 18"/><path d="M12 4v3M12 10.5v3M12 17v3"/>', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>',
    bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>' };
  G.hic = (k) => `<svg class="hgi" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k] || ""}</svg>`;
  const tile = (ic, ne, en, href, big, graphic, src) => `<a class="hgt" href="${href}"><span class="hgh">${G.hic(ic)}<b>${T(ne, en)}</b></span><span class="hgbig">${big}</span>${graphic}<span class="meta">${src}</span></a>`;
  const LV = { green: ["#2E9E5B", "सतर्कता छैन", "No alert"], yellow: ["#E8B500", "सतर्क", "Be aware"], orange: ["#F28C1E", "तयार रहनुहोस्", "Be prepared"], red: ["#D7263D", "कदम चाल्नुहोस्", "Take action"] };
  B.agency = (D) => { const act = (f) => D.al.filter((a) => !a.expired && Date.parse(a.expires) > Date.now() && !a.supersededBy && f(a)), last = (xs) => xs.map((a) => a.sent).sort().pop();
    const out = [];
    const v = D.rv; if (v && v.gauges.length) { const g = v.gauges, ok = g.filter((x) => x.level < x.warning).length;
      out.push(tile("river", "नदी", "Rivers", R + "rivers/", `${N(ok)}/${N(g.length)} <small>${T("गेज सतर्कता तहमुनि", "gauges below alert")}</small>`,
        `<span class="hgbars" aria-hidden="true">${g.map((x) => `<i style="--h:${Math.min(100, Math.round((x.level / x.danger) * 100))}%;--c:${x.level >= x.danger ? "#D7263D" : x.level >= x.warning ? "#F28C1E" : "#2E9E5B"}" title="${E(T(x.ne, x.en))}"></i>`).join("")}</span><span class="hgkey">${T("बार = सतह, खतरा तहको तुलनामा", "Bar = level against danger line")}</span>`,
        `${T("स्रोत", "Source")}: <span>${T("जल तथा मौसम विज्ञान विभाग", "Dept. of Hydrology and Meteorology")}</span> · ${E(T(v.as_of_ne, v.as_of_en))}`)); }
    const b5 = D.wx && D.wx.bulletin5; if (b5 && b5.days) { const worst = b5.days.reduce((m, d) => (["green", "yellow", "orange", "red"].indexOf(d.level) > ["green", "yellow", "orange", "red"].indexOf(m) ? d.level : m), "green"), lv = LV[worst] || LV.green;
      out.push(tile("sun", "५ दिनको सतर्कता", "5-day alert", R + "weather/", `<small>${T(lv[1], lv[2])}</small>`,
        `<span class="hgdots" aria-hidden="true">${b5.days.map((d) => `<i style="--c:${(LV[d.level] || LV.green)[0]}"></i>`).join("")}</span>`,
        `${T("स्रोत", "Source")}: ${T("जल तथा मौसम विज्ञान विभाग", "Dept. of Hydrology and Meteorology")} · ${T("जारी", "issued")} ${tm(b5.issued)}`)); }
    const rd = D.rd; if (rd && rd.routes) { const c = { open: 0, oneway: 0, blocked: 0, none: 0 }; rd.routes.forEach((r) => (c[r.status] = (c[r.status] || 0) + 1)); const n = rd.routes.length, pc = (k) => ((c[k] || 0) / n) * 100;
      out.push(tile("road", "सडक", "Roads", R + "roads/", `${N(c.open)}/${N(n)} <small>${T("मुख्य सडक खुला", "main roads open")}</small>`,
        `<span class="hgstack" aria-hidden="true"><i style="width:${pc("open")}%;--c:#2E9E5B"></i><i style="width:${pc("oneway")}%;--c:#F28C1E"></i><i style="width:${pc("blocked")}%;--c:#D7263D"></i><i style="width:${pc("none")}%;--c:#C9D3DD"></i></span><span class="hgkey">${T("एकतर्फी", "One way")} ${N(c.oneway)} · ${T("बन्द", "Blocked")} ${N(c.blocked || 0)}${c.none ? ` · ${T("पुष्टि छैन", "Not confirmed")} ${N(c.none)}` : ""}</span>`,
        `${T("स्रोत", "Source")}: ${T("नेपाल प्रहरी", "Nepal Police")} · ${E(T(rd.as_of_ne, rd.as_of_en))}`)); }
    const dhm = act((a) => a.sender === "hydrology.gov.np"), nd = act((a) => a.sender === "ndrrma.gov.np"), pol = act((a) => a.sender === "nepalpolice.gov.np"), c = D.caan;
    const row = (n, cnt, when) => `<li><span>${n}</span><b>${N(cnt)}</b>${when ? `<span class="meta">${when}</span>` : ""}</li>`;
    out.push(`<a class="hgt" href="${R}alerts/"><span class="hgh">${G.hic("bell")}<b>${T("चालु सूचना, निकाय अनुसार", "Active notices by agency")}</b></span><ul class="hgag">${row("DHM", dhm.length, dhm.length ? tm(last(dhm)) : "")}${row("NDRRMA", nd.length, nd.length ? tm(last(nd)) : "")}${row(T("नेपाल प्रहरी", "Nepal Police"), pol.length, pol.length ? tm(last(pol)) : "")}${c ? row("CAAN", c.notices, T("जाँचेको", "checked") + " " + tm(c.checked)) : ""}</ul><span class="meta">${T("प्रत्येक निकायको संख्या छुट्टै; कहिल्यै जोडिँदैन।", "Each agency's count is separate; never added together.")}</span></a>`);
    return `<h2 class="hgt0">${T("आजको झलक", "Today at a glance")}</h2><div class="hglg">${out.join("")}</div>`; };
  B.rivers = (D) => { const v = D.rv; if (!v) return ""; const hot = v.gauges.filter((g) => g.level >= g.warning); if (!hot.length) return "";
    const src = `<span class="meta">${T("स्रोत", "Source")}: <a href="${E(v.url)}" target="_blank" rel="noopener">${T("जल तथा मौसम विज्ञान विभाग", "Dept. of Hydrology and Meteorology")}</a> · ${E(T(v.as_of_ne, v.as_of_en))}</span>`;
    return `<b>${T("नदी", "Rivers")}:</b> ` + (hot.length ? hot.map((g) => `${E(T(g.ne, g.en))} ${N(g.level)} m ${g.level >= g.danger ? `<span class="sev sev-Extreme">${T("खतरा तह", "danger level")}</span>` : `<span class="sev sev-Moderate">${T("सतर्कता तह", "alert level")}</span>`}`).join(" · ") : T("सतर्कता वा खतरा तहमा कुनै नदी मापन केन्द्र छैन।", "No river gauge at alert or danger level.")) + " " + src; };
  B.quake = (D) => { const q = D.al.filter((a) => a.sender === "seismonepal.gov.np" && parseFloat((a.info.en.params || {})["gati:magnitude"]) >= 4).sort((a, b) => (a.sent < b.sent ? 1 : -1))[0];
    if (!q) return `<b>${T("भूकम्प", "Earthquake")}:</b> ${T("NSC को M4 माथिको हालको भूकम्प छैन।", "No recent NSC quake above M4.")}`;
    const i = q.info[G.lang === "ne" ? "ne" : "en"] || q.info.en;
    return `<b>${T("पछिल्लो भूकम्प (M4 माथि)", "Latest quake (M4+)")}:</b> <a href="${R}alerts/${E(q.identifier)}/">${E(i.headline)}</a> <span class="meta">· ${T("स्रोत", "Source")}: <a href="${E(i.web)}" target="_blank" rel="noopener">NSC</a> · ${tm(q.sent)}</span>`; };
  /* Services row: fuel price (NOC), hospital beds and blood (MoHP), emergency numbers. Each with its own source and time. */
  const IC2 = { fuel: '<path d="M5 20.5V5.5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v15"/><path d="M4 20.5h12M7.5 7.5h5v4h-5z"/><path d="M15 10h2a1.5 1.5 0 0 1 1.5 1.5V17a1.5 1.5 0 0 0 3 0V9l-3-3"/>',
    bed: '<path d="M3 18.5V7M3 14h18v4.5M21 14v-2.5a3 3 0 0 0-3-3h-7v5.5"/><circle cx="7" cy="11" r="2"/>', drop: '<path d="M12 3.5s6 6.4 6 10.5a6 6 0 0 1-12 0c0-4.1 6-10.5 6-10.5z"/><path d="M12 11v6M9 14h6"/>',
    phone: '<path d="M6.5 3.5h3l1.5 4.5-2 1.5a11 11 0 0 0 5.5 5.5l1.5-2 4.5 1.5v3a2 2 0 0 1-2 2A16 16 0 0 1 4.5 5.5a2 2 0 0 1 2-2z"/>' };
  const ic2 = (k) => `<svg class="hgi" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC2[k]}</svg>`;
  B.sos = (D) => { const out = [];
    const f = D.fu, g0 = f && f.groups && f.groups[0];
    if (g0) out.push(`<a class="hgt" href="${R}roads/#fuel"><span class="hgh">${ic2("fuel")}<b>${T("इन्धन मूल्य", "Fuel price")}</b></span><span class="hgbig">${T("रु.", "NPR")} ${N(g0.price.petrol)} <small>${T("पेट्रोल/लिटर", "petrol/litre")}</small></span><span class="hgkey">${T("डिजेल", "Diesel")} ${N(g0.price.diesel)} · ${E(T(g0.name_ne, g0.name_en))}</span><span class="meta">${T("स्रोत", "Source")}: NOC · ${T("लागू", "effective")} ${E(G.npt(f.effective).split(" · ")[0])}</span></a>`);
    const h = D.hl; if (h && h.beds) out.push(`<a class="hgt" href="${R}health/"><span class="hgh">${ic2("bed")}<b>${T("अस्पताल बेड र ब्लड बैंक", "Hospital beds & blood")}</b></span><span class="hgbig">${N(h.beds.items.length)} <small>${T("अस्पताल", "hospitals")}</small> · ${N((h.blood.items || []).length)} <small>${T("ब्लड बैंक", "blood banks")}</small></span><span class="hgkey">${T("नि:शुल्क बेड र रगतको मौज्दात हेर्नुहोस्", "See free beds and blood stock")}</span><span class="meta">${T("स्रोत", "Source")}: ${T("स्वास्थ्य मन्त्रालय", "MoHP")} · ${T("जाँचेको", "checked")} ${tm(h.checked)}</span></a>`);
    const c = D.ct; if (c) { const L = c.national.filter((x) => x.num !== "1149").slice(0, 4);
      out.push(`<div class="hgt"><span class="hgh">${ic2("phone")}<b>${T("आपतकालीन नम्बर", "Emergency numbers")}</b></span><span class="hgcall">${L.map((x) => `<a href="tel:${E(x.num)}"><b>${N(x.num)}</b> ${E(T(x.ne, x.en))}</a>`).join("")}</span><span class="meta"><a href="${R}contacts/">${T("सबै नम्बर", "All numbers")}</a> · ${T("निकायले सूचीकृत", "as listed by the agencies")}</span></div>`); }
    return `<div class="hglg hgsv">${out.join("")}</div>`; };
  /*BLOCKS*/
  Promise.all(["data/source-health.json", "data/alerts.json", "data/caan.json", "data/rivers.json", "data/contacts.json", "data/roads.json", "data/weather.json", "data/fuel.json", "data/health.json"].map(J)).then(([sh, al, caan, rv, ct, rd, wx, fu, hl]) => {
    const D = { sh, al: al ? al.alerts : [], caan, rv, ct, rd, wx, fu, hl };
    const draw = () => Object.keys(B).forEach((k) => { const el = box.querySelector(`[data-b="${k}"]`); if (el) { try { el.innerHTML = B[k](D); } catch (e) { el.innerHTML = ""; } } });
    draw(); G.onLang(draw);
  });
})();
/* Home, first line: what is active right now, from official alerts only, with a jump to the map.
   It never says "safe": with nothing active it says so and adds that this is not an all clear. */
(function () {
  const G = window.Gati, el = document.getElementById("hstat"); if (!G || !el) return;
  const T = (ne, en) => (G.lang === "ne" ? ne : en), RK = { Extreme: 4, Severe: 3, Moderate: 2, Minor: 1 };
  Promise.all([G.json("data/alerts.json"), G.json("data/districts.json")]).then(([al, ds]) => {
    const DN = {}; (Array.isArray(ds) ? ds : []).forEach((d) => (DN[d.code] = d));
    const draw = () => { const act = (al.alerts || []).filter((a) => a.trust === "Official" && !a.expired && !a.supersededBy && Date.parse(a.expires || "2999-01-01") > Date.now());
      const top = {}; act.forEach((a) => a.districts.forEach((c) => { if ((RK[a.severity] || 0) > (RK[top[c]] || 0)) top[c] = a.severity; }));
      const named = Object.keys(top).sort((a, b) => (RK[top[b]] || 0) - (RK[top[a]] || 0)), nat = act.filter((a) => !a.districts.length).length;
      const nm = (c) => (DN[c] ? T(DN[c].ne, DN[c].en) : c), n = named.length, more = n > 3 ? T(` र अन्य ${G.num(String(n - 3))}`, ` and ${n - 3} more`) : "";
      const sev = n ? top[named[0]] : "", col = n ? (G.SEVCOLOR[sev] || "#F28C1E") : "#6B5E5B";
      const main = n ? T(`${G.num(String(n))} जिल्लामा सक्रिय आधिकारिक सूचना: ${named.slice(0, 3).map(nm).join(", ")}${more}`, `${n} district${n === 1 ? "" : "s"} under an active official alert: ${named.slice(0, 3).map(nm).join(", ")}${more}`)
        : T("अहिले कुनै जिल्लालाई नाम लिएको सक्रिय आधिकारिक सूचना छैन। यसको अर्थ खतरा छैन भन्ने होइन।", "No active official alert names a district right now. This is not an all clear.");
      const sub = nat ? T(` · देशव्यापी सूचना ${G.num(String(nat))}`, ` · ${nat} nationwide notice${nat === 1 ? "" : "s"}`) : "";
      el.style.setProperty("--c", col); el.className = "hstat" + (n ? " on" : "");
      el.innerHTML = `<i aria-hidden="true"></i><span><b>${G.esc(main)}</b>${n && sev ? ` <em>${G.esc(T(G.SEV[sev][0], G.SEV[sev][1]))}</em>` : ""}<small>${G.esc(sub.replace(/^ · /, ""))}</small></span><span class="hstgo" aria-hidden="true">${T("नक्सा", "Map")} ↓</span>`;
      el.hidden = false; };
    el.onclick = (e) => { const m = document.getElementById("hmap"); if (!m) return; e.preventDefault(); m.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }); };
    draw(); G.onLang(draw);
  }).catch(() => {});
})();
