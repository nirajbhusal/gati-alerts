/* Welcome page extras: the numbers that count up, and three sample pictures from What to do.
   The numbers are read from the live data files, never typed in: alerts in the archive, registered sources,
   districts with boundaries, and named places baked into the road and trek packs. */
(function () {
  "use strict";
  const G = window.Gati, nums = document.getElementById("wlnums"), sv = document.getElementById("wlsv"); if (!G) return;
  const N = (v) => G.num(String(v)), J = (p) => G.json(p).catch(() => null);
  const still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function count(el, to) { if (!to && to !== 0) { el.textContent = "–"; return; } if (still) { el.textContent = N(to); return; }
    const t0 = performance.now(), dur = 1400; const step = (t) => { const k = Math.max(0, Math.min(1, (t - t0) / dur)), e = 1 - Math.pow(1 - k, 3); el.textContent = N(Math.round(to * e)); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }
  if (nums) {
    Promise.all([J("data/alerts.json"), J("data/sources.json"), J("data/districts.geojson"), J("data/geo/drive/stats.json")]).then(([al, src, dg, idx]) => {
      const V = { alerts: al && al.alerts ? al.alerts.length : null, sources: Array.isArray(src) ? src.length : null, districts: dg && dg.features ? dg.features.length : null, places: idx && idx.places != null ? idx.places : null };
      const run = () => nums.querySelectorAll("b[data-n]").forEach((b) => { if (V[b.dataset.n] == null) b.closest("div").hidden = true; else count(b, V[b.dataset.n]); });
      if (window.IntersectionObserver) { const io = new IntersectionObserver((en) => { if (en.some((x) => x.isIntersecting)) { io.disconnect(); run(); } }, { threshold: 0.4 }); io.observe(nums); } else run();
      G.onLang(() => nums.querySelectorAll("b[data-n]").forEach((b) => { if (V[b.dataset.n] != null) b.textContent = N(V[b.dataset.n]); }));
    });
  }
  /* "And more": each chip gets the picture of its page */
  { const IC = { "contacts/": "contacts", "rivers/": "rivers", "earthquakes/": "earthquakes", "trek/": "trek", "flights/": "route", "health/": "health", "ask/": "ask", "report/": "report" };
    document.querySelectorAll(".wlchips a").forEach((a) => { const k = Object.keys(IC).find((h) => a.getAttribute("href").endsWith(h)); if (k && G.MIC && !a.querySelector("svg")) a.insertAdjacentHTML("afterbegin", G.MIC(IC[k], 18)); }); }
  /* "Try the drive": the Nagdhunga tunnel opens here, in a window over the page, already driving */
  { const T = (ne, en) => (G.lang === "ne" ? ne : en), ph = document.getElementById("wlph"), link = document.querySelector(".wltry");
    const load = (f) => new Promise((ok, no) => { if (G.drive3d) return ok(); const s = document.createElement("script"); s.src = G.root + "assets/js/" + f; s.onload = ok; s.onerror = no; document.body.appendChild(s); });
    const openDrive = () => { if (document.querySelector(".wldrive")) return; const d = document.createElement("div"); d.className = "wldrive"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-label", T("नागढुंगा सुरुङ: चलाएर हेर्नुहोस्", "Nagdhunga tunnel: test drive"));
      d.innerHTML = `<div class="wldin"><div class="wldh"><b>${T("नागढुंगा सुरुङ · चलाएर हेर्नुहोस्", "Nagdhunga tunnel · test drive")}</b><a href="${G.root}route/?from=ktm&to=mugling">${T("पूरा बाटो", "The whole road")} →</a><button type="button" class="wldx" aria-label="${T("बन्द", "Close")}">✕</button></div><div class="hwscene"><p class="hwwait">${T("दृश्य तयार हुँदै छ…", "Preparing the view…")}</p></div><p class="wldn">${T("सुरुङ पस्नुअघिदेखि निस्किएपछिसम्म मात्र। वास्तविक सडक रेखा र उचाइ; गाडी, रूख, स्वागत बोर्ड र टोल बुथ चित्रण हुन् र तिनको ठ्याक्कै स्थान नक्सामा छैन। सुरुङ खुला छ कि छैन भनी गतिले पुष्टि गर्दैन।", "Only from just before the tunnel to just after it. Real road line and heights; the vehicles, trees, gate banner and toll booths are illustrations, and their exact positions are not mapped. Gati does not confirm whether the tunnel is open to traffic.")}</p></div>`;
      let h = null; const close = () => { try { if (h && h.end) h.end(); } catch (e) { /* closing anyway */ } d.remove(); document.body.classList.remove("sheet-open"); };
      d.addEventListener("click", (e) => { if (e.target === d || e.target.closest(".wldx")) close(); }); document.addEventListener("keydown", function esc(e) { if (e.key === "Escape") { close(); document.removeEventListener("keydown", esc); } });
      document.body.append(d); document.body.classList.add("sheet-open"); d.querySelector(".wldx").focus();
      const sc = d.querySelector(".hwscene");
      load("drive3d.js").then(() => G.drive3d.open(sc, { legs: [{ id: "prithvi", from: [27.7172, 85.324], to: [27.8561, 84.561], status: "open", name: T("काठमाडौँ–मुग्लिङ (पृथ्वी)", "Kathmandu–Mugling (Prithvi)") }], places: [], label: "", startAt: 16560, endAt: 20060, auto: "drive", endText: () => T("सुरुङ पार भयो। फेरि हेर्न ▶ थिच्नुहोस्।", "Through the tunnel. Press ▶ to drive it again."),
        props: [{ s: 16900, k: "gate", ne: "नागढुंगा सुरुङमार्ग", en: "Nagdhunga Tunnel" }, { s: 19900, k: "toll", ne: "टोल प्लाजा", en: "Toll plaza" }] })).then((x) => { h = x; }).catch(() => { location.href = G.root + "route/?from=ktm&to=mugling"; });   /* no 3D on this device: the Route check page still shows the road */
      if (G.pulse && G.pulse.track) G.pulse.track("welcome-drive"); };
    if (ph) { ph.addEventListener("click", openDrive); ph.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openDrive(); } }); }
    if (link) link.addEventListener("click", (e) => { e.preventDefault(); openDrive(); }); }
  if (sv) { const fill = () => { if (!G.svPic) return; sv.querySelectorAll("[data-sv]").forEach((a) => { if (!a.firstChild) a.innerHTML = G.svPic(a.dataset.sv, 0); }); };
    fill(); document.addEventListener("gati:svpic", fill); }
  /* What to do, as pictures: a picture guide. Hazard tabs on top, then every step of the chosen hazard as a picture card
     (do / do not / know, step number, the official sentence). The sentences are read from the Safety page itself, so the
     words stay the same in both places; if that page can't be read, or its points and the pictures fall out of step,
     the three sample cards above stay as they are. The tab that opens first follows the season in Nepal. */
  if (sv) {
    const HZ = [["flood", "#2F6FED"], ["earthquake", "#C27C0E"], ["landslide", "#4E8A3E"], ["lightning", "#7C3AED"], ["coldwave", "#0E8AA8"], ["fire", "#E0531F"]];
    const DV = "०१२३४५६७८९", dn = (n) => String(n).replace(/\d/g, (c) => DV[c]), bb = (ne, en) => `<span class="ne-only">${ne}</span><span class="en-only">${en}</span>`;
    const mo = new Date(Date.now() + 345 * 60000).getUTCMonth() + 1;   /* Nepal time */
    const season = mo === 12 || mo <= 2 ? "coldwave" : mo <= 4 ? "fire" : mo === 5 ? "lightning" : mo <= 9 ? "flood" : "earthquake";
    const build = (doc) => {
      if (!G.svSteps) return;
      const H = HZ.map(([id, hz]) => { const c = doc.getElementById(id), st = G.svSteps(id); if (!c || !st.length) return null;
        const tips = [...c.querySelectorAll("li")].map((li) => li.innerHTML), h2 = c.querySelector("h2");
        return tips.length === st.length && h2 ? { id, hz, st, tips, head: h2.innerHTML.replace(/<span aria-hidden="true">[^<]*<\/span>\s*/, "") } : null; }).filter(Boolean);
      if (H.length < 3) return;
      const sec = sv.closest("section"), agn = sec && sec.querySelector(".wlagn");
      let cur = Math.max(0, H.findIndex((h) => h.id === season));
      const tabs = document.createElement("div"); tabs.className = "pgtabs"; tabs.setAttribute("role", "tablist"); tabs.setAttribute("aria-label", "जोखिम / Hazards");
      tabs.innerHTML = H.map((h, i) => `<button type="button" role="tab" id="pgt-${h.id}" aria-controls="wlsv" style="--hz:${h.hz}" data-i="${i}"><span class="pgti">${h.st[0].thumb}</span><span class="pgtn">${h.head}</span>${h.id === season ? `<i class="pgnow">${bb("यो मौसम", "This season")}</i>` : ""}</button>`).join("");
      sv.before(tabs); sv.className = "wlpg"; sv.setAttribute("role", "tabpanel");
      const draw = () => { const h = H[cur];
        tabs.querySelectorAll("[role=tab]").forEach((b, i) => { b.setAttribute("aria-selected", String(i === cur)); b.tabIndex = i === cur ? 0 : -1; });
        sv.setAttribute("aria-labelledby", "pgt-" + h.id); sv.style.setProperty("--hz", h.hz);
        sv.innerHTML = h.st.map((s, i) => `<a class="pgstep" href="./safety/#${h.id}" style="--k:${s.col}"><span class="pgpic">${s.pic}<span class="pgk">${s.mark}${bb(s.ne, s.en)}</span><span class="pgno" aria-hidden="true">${bb(dn(i + 1), i + 1)}</span></span><span class="pgtx">${h.tips[i]}</span></a>`).join("");
        sv.scrollLeft = 0;
        const a = agn && agn.querySelector("a"); if (a) a.href = "./safety/#" + h.id; };
      tabs.addEventListener("click", (e) => { const b = e.target.closest("[role=tab]"); if (!b) return; cur = +b.dataset.i; draw(); });
      tabs.addEventListener("keydown", (e) => { const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!d) return; e.preventDefault(); cur = (cur + d + H.length) % H.length; draw(); const b = tabs.querySelector(`[data-i="${cur}"]`); if (b) { b.focus(); if (b.scrollIntoView) b.scrollIntoView({ block: "nearest", inline: "nearest" }); } });
      draw(); const first = tabs.querySelector(`[data-i="${cur}"]`); if (first && cur > 2) tabs.scrollLeft = first.offsetLeft - 12; };
    const go = () => { if (!G.svSteps || sv.dataset.pg) return; sv.dataset.pg = "1";
      fetch(G.root + "safety/index.html", { credentials: "same-origin" }).then((r) => (r.ok ? r.text() : Promise.reject(r.status))).then((t) => build(new DOMParser().parseFromString(t, "text/html"))).catch(() => { /* the sample cards stay */ }); };
    go(); document.addEventListener("gati:svpic", go); }
})();
