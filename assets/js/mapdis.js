/* Nepal Now as a disaster map: the map fills the screen, the hazards are one row of buttons over it, and
   "Report a hazard" is always in reach. The buttons press the same switches as the Filters panel (assets/js/mapx.js),
   so the address, the legend and the list beside the map all stay in step. */
(function () {
  "use strict";
  const G = window.Gati, main = document.querySelector("main.mxpage"), bar = document.getElementById("mxchipbar"), wrap = document.querySelector(".mxwrap"); if (!G || !main || !bar || !wrap) return;
  const T = (ne, en) => (G.lang === "ne" ? ne : en);
  const HZ = [["alerts", "alerts", "सूचना", "Alerts", "#DC2626"], ["wx", "weather", "मौसम चेतावनी", "Weather warnings", "#0F7C86"], ["rd", "roads", "सडक", "Roads", "#EA7A0C"], ["rv", "rivers", "नदी", "Rivers", "#2B7BD6"], ["eq", "earthquakes", "भूकम्प", "Earthquakes", "#7C3AED"], ["fire", "safety", "आगो (भू-उपग्रह)", "Fires (satellite)", "#B45309"]];
  const src = (k) => document.querySelector(`.mxpanel .mxchip[data-g="L"][data-v="${k}"]`);
  function draw() { bar.innerHTML = HZ.map(([k, ic, ne, en, c]) => { const s = src(k), n = s && s.querySelector(".mxn"); return `<button type="button" data-k="${k}" aria-pressed="${s ? s.getAttribute("aria-pressed") : "false"}" style="--c:${c}">${G.MIC ? G.MIC(ic, 18) : ""}<span>${T(ne, en)}</span>${n ? `<b>${n.textContent}</b>` : ""}</button>`; }).join("") + `<button type="button" class="mxmorel" data-k="more">${T("थप तह र फिल्टर", "More layers and filters")}</button>`; }
  bar.addEventListener("click", (e) => { const b = e.target.closest("button[data-k]"); if (!b) return; if (b.dataset.k === "more") { document.getElementById("mxsheetbtn").click(); return; } const s = src(b.dataset.k); if (s) s.click(); });
  const body = document.querySelector(".mxpanel .mxbody"); if (body && window.MutationObserver) new MutationObserver(draw).observe(body, { childList: true });
  draw(); G.onLang(draw);
  /* the map takes what is left of the screen under the header and the title row */
  const fitH = () => { if (main.classList.contains("vp")) return; const top = wrap.getBoundingClientRect().top + window.scrollY, phone = innerWidth <= 860, h = Math.max(phone ? 420 : 480, innerHeight - Math.min(top, innerHeight * 0.45) - (phone ? 124 : 0)); wrap.style.setProperty("--mxh", h + "px"); if (G._mxmap) G._mxmap.invalidateSize(); };
  fitH(); addEventListener("resize", fitH); setTimeout(fitH, 400); setTimeout(fitH, 1500);
  /* the legend starts open where there is room for it */
  const lg = document.getElementById("mxlegw"); if (lg && innerWidth > 860) lg.open = true;
  /* on a wide screen the list sits over the right of the map: keep the country clear of it on arrival */
  const frame = () => { const m = G._mxmap; if (!m || innerWidth <= 860 || /(^|[#&])(d|pr)=/.test(location.hash)) return; m.invalidateSize(); m.fitBounds(G.country.map.bounds, { paddingTopLeft: [16, 64], paddingBottomRight: [372, 16] }); };
  let tries = 0; const wait = setInterval(() => { if (G._mxmap || ++tries > 40) { clearInterval(wait); fitH(); frame(); setTimeout(frame, 900); } }, 150);
})();
