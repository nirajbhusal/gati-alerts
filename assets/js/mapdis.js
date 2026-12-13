/* Nepal Now as a disaster map. The map fills the screen; a panel beside it (a pull-up sheet on a phone) says what is
   in force, lists what is on the map and holds the switches; "Report a hazard" is always in reach. The switches press
   the same buttons as the Filters panel (assets/js/mapx.js), so the address, the legend and the list stay in step. */
(function () {
  "use strict";
  const G = window.Gati, main = document.querySelector("main.mxpage"), bar = document.getElementById("mxchipbar"), wrap = document.querySelector(".mxwrap"), side = document.getElementById("mxside"); if (!G || !main || !bar || !wrap || !side) return;
  const T = (ne, en) => (G.lang === "ne" ? ne : en), N = (v) => G.num(String(v)), $ = (id) => document.getElementById(id);
  const HZ = [["alerts", "alerts", "सूचना", "Alerts", "#DC2626"], ["wx", "weather", "मौसम सतर्कता", "Weather warnings", "#0F7C86"], ["rd", "roads", "बन्द सडक", "Road trouble", "#EA7A0C"], ["rv", "rivers", "नदी सतर्कता", "River warnings", "#2B7BD6"], ["eq", "earthquakes", "भूकम्प", "Earthquakes", "#7C3AED"], ["fire", "safety", "आगो", "Fires", "#B45309"], ["trek", "trek", "पदमार्ग", "Trekking routes", "#15803D"]];
  const src = (k) => document.querySelector(`.mxpanel .mxchip[data-g="L"][data-v="${k}"]`);
  /* the other layers: same switches, kept one tap away so the main tiles stay in view */
  const MORE = [["aq", "हावा (AQI)", "Air quality (AQI)"], ["sat", "भू-उपग्रह वर्षा", "Satellite rain"], ["air", "विमानस्थलको मौसम", "Airport weather"], ["hos", "अस्पताल", "Hospitals"], ["heli", "हेलिप्याड", "Helipads"], ["lab", "ठाउँका नाम", "Place names"]];
  const TM = [["24h", "२४ घण्टा", "24 hours"], ["7d", "७ दिन", "7 days"], ["30d", "३० दिन", "30 days"], ["all", "सबै", "All"]];
  const any = (g, v) => document.querySelector(`.mxpanel .mxchip[data-g="${g}"][data-v="${v}"]`);
  let moreOpen = false;
  const tile = (k, ne, en, c, ic) => { const s = src(k), n = s && s.querySelector(".mxn"); return `<button type="button" role="switch" data-k="${k}" aria-checked="${s ? s.getAttribute("aria-pressed") : "false"}"${c ? ` style="--c:${c}"` : ""}>${ic ? `<i>${G.MIC ? G.MIC(ic, 18) : ""}</i>` : ""}<span>${T(ne, en)}</span><b>${n ? n.textContent : ""}</b><u aria-hidden="true"></u></button>`; };
  function draw() { const on = MORE.filter(([k]) => { const s = src(k); return s && s.getAttribute("aria-pressed") === "true"; }).length;
    bar.innerHTML = HZ.map(([k, ic, ne, en, c]) => tile(k, ne, en, c, ic)).join("")
      + `<details class="mxmore"${moreOpen ? " open" : ""}><summary>${T("थप तह", "More layers")}${on ? ` <b>${N(on)}</b>` : ""}</summary><div class="mxmoreg">${MORE.map(([k, ne, en]) => tile(k, ne, en)).join("")}</div></details>`
      + `<div class="mxtm" role="group" aria-label="${T("समय", "Time")}"><span>${T("समय", "Time")}</span>${TM.map(([v, ne, en]) => { const s = any("tm", v); return `<button type="button" data-tm="${v}" aria-pressed="${s ? s.getAttribute("aria-pressed") : "false"}">${T(ne, en)}</button>`; }).join("")}</div>`
      + `<button type="button" class="mxmorel" data-k="more">${T("साँघुरो पार्नुहोस्: गम्भीरता, निकाय, अवस्था", "Narrow down: severity, agency, status")} →</button>`;
    const dt = bar.querySelector(".mxmore"); if (dt) dt.addEventListener("toggle", () => { moreOpen = dt.open; }); }
  const filters = () => $("mxsheetbtn").click();
  bar.addEventListener("click", (e) => { const t = e.target.closest("button[data-tm]"); if (t) { const s = any("tm", t.dataset.tm); if (s) s.click(); return; } const b = e.target.closest("button[data-k]"); if (!b) return; if (b.dataset.k === "more") return filters(); const s = src(b.dataset.k); if (s) s.click(); });
  const body = document.querySelector(".mxpanel .mxbody"); if (body && window.MutationObserver) new MutationObserver(() => { draw(); find(); }).observe(body, { childList: true });
  /* find a district: the same choice as the Filters panel */
  const fd = $("mxfind");
  function find() { const d = document.getElementById("mxd"); if (!fd || !d) return; fd.innerHTML = d.innerHTML; fd.value = d.value; if (fd.options[0]) fd.options[0].textContent = T("जिल्ला खोज्नुहोस्…", "Find a district…"); }
  if (fd) fd.onchange = () => { const d = document.getElementById("mxd"); if (!d) return; d.value = fd.value; d.dispatchEvent(new Event("change")); sheet(false); };
  /* the pill over the map: how many official alerts are in force */
  const pill = $("mxpill"); let act = null;
  const BELL = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M12 22a2.300 2.300 0 0 0 2.300-2.300H9.700A2.300 2.300 0 0 0 12 22zm7-5.500-1.500-2V11a5.500 5.500 0 0 0-4.300-5.400V4.800a1.200 1.200 0 0 0-2.400 0v.8A5.500 5.500 0 0 0 6.500 11v3.500l-1.500 2v1h14z"/></svg>';
  function drawPill() { if (!pill || act == null) return; pill.className = "mxpill" + (act ? " on" : ""); pill.innerHTML = BELL + `<span>${act ? T(`${N(act)} आधिकारिक सूचना लागू`, `${act} official alert${act === 1 ? "" : "s"} in force`) : T("कुनै आधिकारिक सूचना लागू छैन", "No official alert in force")}</span>`; }
  G.json("data/alerts.json").then((d) => { const now = Date.now(); act = (d.alerts || []).filter((a) => !a.expired && !a.supersededBy && Date.parse(a.expires) > now).length; drawPill(); }).catch(() => { if (pill) pill.hidden = true; });
  if (pill) pill.onclick = () => { sheet(true); const l = $("mxacclist"); if (l) { l.open = true; l.scrollIntoView({ behavior: "smooth", block: "start" }); } };
  /* phone: the panel is a sheet pulled up over the map */
  const grab = $("mxsgrab"), phone = () => innerWidth <= 860;
  function sheet(v) { if (!phone()) return; side.classList.toggle("open", v); grab.setAttribute("aria-expanded", String(v)); if (!v) side.scrollTop = 0; }
  if (grab) grab.onclick = () => sheet(!side.classList.contains("open"));
  side.addEventListener("click", (e) => { if (phone() && !side.classList.contains("open") && !e.target.closest("a,button,select,summary")) sheet(true); });
  wrap.addEventListener("click", (e) => { if (e.target.closest(".mxitem")) sheet(false); });   /* an item was chosen: show it on the map */
  /* round buttons on the map, and the calendar */
  /* the layers button chooses the background map */
  const lb = $("mxlayers"), BASE = [["street", "सडक", "Street"], ["terrain", "भू-बनोट", "Terrain"], ["sat", "भू-उपग्रह", "Satellite"]];
  if (lb) { const pop = document.createElement("div"); pop.className = "mxbase"; pop.id = "mxbase"; pop.hidden = true; pop.setAttribute("role", "radiogroup"); lb.parentNode.appendChild(pop); lb.setAttribute("aria-haspopup", "true"); lb.setAttribute("aria-expanded", "false"); lb.setAttribute("aria-label", "Background map / पृष्ठभूमि नक्सा"); lb.title = "Background map / पृष्ठभूमि नक्सा";
    const paint = () => { const cur = G._mxbase ? G._mxbase() : "street"; pop.innerHTML = `<p>${T("पृष्ठभूमि नक्सा", "Background map")}</p>` + BASE.map(([k, ne, en]) => `<button type="button" role="radio" data-b="${k}" aria-checked="${k === cur}"><i class="mxb-${k}"></i>${T(ne, en)}</button>`).join("") + `<small>${T("भू-उपग्रह तस्विर सन् २०१६ को बादलरहित मोज्याक हो, अहिलेको होइन।", "Satellite is a cloud-free mosaic from 2016, not a current picture.")}</small>`; };
    const show = (v) => { pop.hidden = !v; lb.setAttribute("aria-expanded", String(v)); if (v) paint(); };
    lb.onclick = (e) => { e.stopPropagation(); show(pop.hidden); };
    pop.addEventListener("click", (e) => { e.stopPropagation(); const b = e.target.closest("button[data-b]"); if (!b || !G._mxbase) return; G._mxbase(b.dataset.b); paint(); });
    document.addEventListener("click", () => show(false)); document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !pop.hidden) { show(false); lb.focus(); } });
    G.onLang(() => { if (!pop.hidden) paint(); }); }
  if ($("mxlocate")) $("mxlocate").onclick = () => { const b = document.querySelector(".mxpanel .mxmine"); if (b) b.click(); };
  if ($("mxspatro")) $("mxspatro").onclick = () => { const b = document.querySelector('#mpsw button[data-v="patro"]'); if (b) b.click(); scrollTo(0, 0); };
  /* the map takes what is left of the screen under the header */
  const fitH = () => { if (main.classList.contains("vp")) return; const top = wrap.getBoundingClientRect().top + window.scrollY, h = Math.max(phone() ? 440 : 500, innerHeight - Math.min(top, innerHeight * 0.4) - (phone() ? 62 : 0)); wrap.style.setProperty("--mxh", h + "px"); if (G._mxmap) G._mxmap.invalidateSize(); };
  fitH(); addEventListener("resize", fitH); setTimeout(fitH, 400); setTimeout(fitH, 1500);
  const frame = () => { const m = G._mxmap; if (!m || /(^|[#&])(d|pr)=/.test(location.hash)) return; m.invalidateSize(); m.fitBounds(G.country.map.bounds, phone() ? { paddingTopLeft: [8, 60], paddingBottomRight: [8, 340] } : { paddingTopLeft: [16, 64], paddingBottomRight: [16, 90] }); };
  let tries = 0; const wait = setInterval(() => { if (G._mxmap || ++tries > 40) { clearInterval(wait); fitH(); frame(); setTimeout(frame, 900); } }, 150);
  draw(); find(); G.onLang(() => { draw(); find(); drawPill(); });
})();
