/* Map and Patro on one page: the same alerts seen by place (the map) or by day (the calendar).
   ?view=patro opens the calendar; the map keeps the # part of the address for its own filters. */
(function () {
  "use strict";
  const main = document.getElementById("main"), sw = document.getElementById("mpsw"); if (!main || !sw) return;
  const set = (v, push) => { const p = v === "patro"; main.classList.toggle("vp", p); sw.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === v ? "true" : "false"));
    if (push) { const u = new URL(location.href); if (p) u.searchParams.set("view", "patro"); else u.searchParams.delete("view"); try { history.replaceState(null, "", u); } catch (e) { /* the view still changes */ } }
    if (!p) setTimeout(() => window.dispatchEvent(new Event("resize")), 60);   /* the map measures itself again once it is on screen */
    if (window.Gati && window.Gati.pulse && push) window.Gati.pulse.track("mapview-" + v); };
  sw.addEventListener("click", (e) => { const b = e.target.closest("button[data-v]"); if (b) set(b.dataset.v, true); });
  set(main.classList.contains("vp") ? "patro" : "map", false);
})();
