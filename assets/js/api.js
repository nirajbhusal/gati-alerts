/* Open data page: filter the data files by category, copy an address, and build the embed code with a live preview. */
(function () {
  "use strict";
  const G = window.Gati, grid = document.getElementById("apgrid"); if (!G || !grid) return;
  const T = (ne, en) => (G.lang === "ne" ? ne : en), $ = (id) => document.getElementById(id), SITE = "https://gatialerts.com/";
  /* categories */
  const chips = $("apchips");
  chips.addEventListener("click", (e) => { const b = e.target.closest("button[data-cat]"); if (!b) return; const c = b.dataset.cat;
    chips.querySelectorAll("button").forEach((x) => { const on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-pressed", String(on)); });
    grid.querySelectorAll(".apcard").forEach((li) => { li.hidden = !!c && li.dataset.cat !== c; }); });
  /* copy buttons */
  const copy = async (text, b) => { let ok = false; try { await navigator.clipboard.writeText(text); ok = true; } catch (e) { /* no clipboard here */ } const old = b.innerHTML; b.textContent = ok ? T("कपी भयो ✓", "Copied ✓") : T("कपी हुन सकेन", "Could not copy"); setTimeout(() => { b.innerHTML = old; }, 1800); };
  document.addEventListener("click", (e) => { const b = e.target.closest(".apcopy"); if (b) copy(b.dataset.copy, b); });
  /* embed builder */
  const d = $("emd"), h = $("emh"), s = $("ems"), l = $("eml"), t = $("emt"), code = $("emcode"), prev = $("emprev"); if (!d || !code) return;
  const SIZE = { s: [320, 220], m: [360, 420], l: [420, 640] };
  let D = [], H = [];
  const fill = () => { const dv = d.value, hv = h.value;
    d.innerHTML = `<option value="">${T("सबै नेपाल", "All Nepal")}</option>` + D.map((x) => `<option value="${G.esc(x.id)}">${G.esc(T(x.ne, x.en))}</option>`).join(""); d.value = dv;
    h.innerHTML = `<option value="">${T("सबै प्रकोप", "All hazards")}</option>` + H.map((x) => `<option value="${G.esc(x.id)}">${G.esc(T(x.ne, x.en))}</option>`).join(""); h.value = hv;
    [s, t].forEach((el) => [...el.options].forEach((o) => { o.textContent = T(o.dataset.ne, o.dataset.en); })); };
  const build = () => { const q = new URLSearchParams(); if (d.value) q.set("district", d.value); if (h.value) q.set("hazard", h.value); q.set("size", s.value); if (l.value !== "ne") q.set("lang", l.value); if (t.value !== "light") q.set("theme", t.value);
    const [w, ht] = SIZE[s.value], qs = q.toString();
    code.value = `<iframe src="${SITE}embed/?${qs}"\n  width="${w}" height="${ht}" style="border:0" loading="lazy" title="Gati alerts"></iframe>`;
    prev.width = w; prev.height = ht; prev.src = "../embed/?" + qs; };
  [d, h, s, l, t].forEach((el) => el.addEventListener("change", build));
  $("emcopy").onclick = () => copy(code.value, $("emcopy"));
  code.addEventListener("focus", () => code.select());
  l.value = G.lang === "en" ? "en" : "ne";
  Promise.all([G.json("data/districts.json"), G.json("data/hazards.json")]).then(([a, b]) => { D = a.slice().sort((x, y) => x.en.localeCompare(y.en)); H = b; fill(); build(); }).catch(() => { fill(); build(); });
  G.onLang(fill);
})();
