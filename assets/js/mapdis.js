/* Nepal Now as a disaster map. The map fills the screen; a panel beside it (a pull-up sheet on a phone) says what is
   in force, lists what is on the map and holds the switches; "Report a hazard" is always in reach. The switches press
   the same buttons as the Filters panel (assets/js/mapx.js), so the address, the legend and the list stay in step. */
(function () {
  "use strict";
  const G = window.Gati, main = document.querySelector("main.mxpage"), bar = document.getElementById("mxchipbar"), wrap = document.querySelector(".mxwrap"), side = document.getElementById("mxside"); if (!G || !main || !bar || !wrap || !side) return;
  const T = (ne, en) => (G.lang === "ne" ? ne : en), N = (v) => G.num(String(v)), $ = (id) => document.getElementById(id);
  const HZ = [["alerts", "alerts", "सूचना", "Alerts", "#DC2626"], ["wx", "weather", "मौसम चेतावनी (DHM)", "Weather warnings (DHM)", "#0F7C86"], ["rd", "roads", "समस्या भएका सडक", "Roads with trouble", "#EA7A0C"], ["rv", "rivers", "चेतावनी तह नाघेका नदी", "Rivers above warning", "#2B7BD6"], ["eq", "earthquakes", "भूकम्प", "Earthquakes", "#7C3AED"], ["fire", "safety", "आगो (भू-उपग्रह)", "Fires (satellite)", "#B45309"]];
  const src = (k) => document.querySelector(`.mxpanel .mxchip[data-g="L"][data-v="${k}"]`);
  function draw() { bar.innerHTML = HZ.map(([k, ic, ne, en, c]) => { const s = src(k), n = s && s.querySelector(".mxn"); return `<button type="button" role="switch" data-k="${k}" aria-checked="${s ? s.getAttribute("aria-pressed") : "false"}" style="--c:${c}"><i>${G.MIC ? G.MIC(ic, 18) : ""}</i><span>${T(ne, en)}</span>${n ? `<b>${n.textContent}</b>` : ""}<u aria-hidden="true"></u></button>`; }).join("") + `<button type="button" class="mxmorel" data-k="more">${T("थप तह र फिल्टर", "More layers and filters")} →</button>`; }
  const filters = () => $("mxsheetbtn").click();
  bar.addEventListener("click", (e) => { const b = e.target.closest("button[data-k]"); if (!b) return; if (b.dataset.k === "more") return filters(); const s = src(b.dataset.k); if (s) s.click(); });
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
  if ($("mxlayers")) $("mxlayers").onclick = filters;
  if ($("mxlocate")) $("mxlocate").onclick = () => { const b = document.querySelector(".mxpanel .mxmine"); if (b) b.click(); };
  if ($("mxspatro")) $("mxspatro").onclick = () => { const b = document.querySelector('#mpsw button[data-v="patro"]'); if (b) b.click(); scrollTo(0, 0); };
  /* the map takes what is left of the screen under the header */
  const fitH = () => { if (main.classList.contains("vp")) return; const top = wrap.getBoundingClientRect().top + window.scrollY, h = Math.max(phone() ? 440 : 500, innerHeight - Math.min(top, innerHeight * 0.4) - (phone() ? 62 : 0)); wrap.style.setProperty("--mxh", h + "px"); if (G._mxmap) G._mxmap.invalidateSize(); };
  fitH(); addEventListener("resize", fitH); setTimeout(fitH, 400); setTimeout(fitH, 1500);
  const frame = () => { const m = G._mxmap; if (!m || /(^|[#&])(d|pr)=/.test(location.hash)) return; m.invalidateSize(); m.fitBounds(G.country.map.bounds, phone() ? { paddingTopLeft: [8, 60], paddingBottomRight: [8, 250] } : { paddingTopLeft: [16, 64], paddingBottomRight: [16, 90] }); };
  let tries = 0; const wait = setInterval(() => { if (G._mxmap || ++tries > 40) { clearInterval(wait); fitH(); frame(); setTimeout(frame, 900); } }, 150);
  draw(); find(); G.onLang(() => { draw(); find(); drawPill(); });
})();
