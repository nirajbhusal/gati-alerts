/* Welcome page extras: the numbers that count up, and three sample pictures from What to do.
   The numbers are read from the live data files, never typed in: alerts in the archive, registered sources,
   districts with boundaries, and named places baked into the road and trek packs. */
(function () {
  "use strict";
  const G = window.Gati, nums = document.getElementById("wlnums"), sv = document.getElementById("wlsv"); if (!G) return;
  const N = (v) => G.num(String(v)), J = (p) => G.json(p).catch(() => null);
  const still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function count(el, to) { if (!to && to !== 0) { el.textContent = "–"; return; } if (still) { el.textContent = N(to); return; }
    const t0 = performance.now(), dur = 1400; const step = (t) => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = N(Math.round(to * e)); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }
  if (nums) {
    Promise.all([J("data/alerts.json"), J("data/sources.json"), J("data/districts.geojson"), J("data/geo/drive/stats.json")]).then(([al, src, dg, idx]) => {
      const V = { alerts: al && al.alerts ? al.alerts.length : null, sources: Array.isArray(src) ? src.length : null, districts: dg && dg.features ? dg.features.length : null, places: idx && idx.places != null ? idx.places : null };
      const run = () => nums.querySelectorAll("b[data-n]").forEach((b) => { if (V[b.dataset.n] == null) b.closest("div").hidden = true; else count(b, V[b.dataset.n]); });
      if (window.IntersectionObserver) { const io = new IntersectionObserver((en) => { if (en.some((x) => x.isIntersecting)) { io.disconnect(); run(); } }, { threshold: 0.4 }); io.observe(nums); } else run();
      G.onLang(() => nums.querySelectorAll("b[data-n]").forEach((b) => { if (V[b.dataset.n] != null) b.textContent = N(V[b.dataset.n]); }));
    });
  }
  if (sv) { const fill = () => { if (!G.svPic) return; sv.querySelectorAll("a[data-sv]").forEach((a) => { if (!a.firstChild) a.innerHTML = G.svPic(a.dataset.sv, 0); }); };
    fill(); document.addEventListener("gati:svpic", fill); }
})();
