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
  const d = $("emd"), h = $("emh"), v = $("emv"), s = $("ems"), w = $("emw"), l = $("eml"), t = $("emt"), k = $("emk"), code = $("emcode"), prev = $("emprev"); if (!d || !code || !v || !w || !k) return;
  /* width and height for the alert list; today's cards add about 95 px each (Valley traffic shows for all Nepal and the three Valley districts) */
  const SIZE = { s: [320, 220], m: [360, 420], l: [420, 640] }, VALLEY = ["kathmandu", "lalitpur", "bhaktapur"];
  let D = [], H = [];
  const fill = () => { const dv = d.value, hv = h.value;
    d.innerHTML = `<option value="">${T("सबै नेपाल", "All Nepal")}</option>` + D.map((x) => `<option value="${G.esc(x.id)}">${G.esc(T(x.ne, x.en))}</option>`).join(""); d.value = dv;
    h.innerHTML = `<option value="">${T("सबै प्रकोप", "All hazards")}</option>` + H.map((x) => `<option value="${G.esc(x.id)}">${G.esc(T(x.ne, x.en))}</option>`).join(""); h.value = hv;
    [v, s, w, t, k].forEach((el) => [...el.options].forEach((o) => { o.textContent = T(o.dataset.ne, o.dataset.en); })); };
  const build = () => { const q = new URLSearchParams(); if (d.value) q.set("district", d.value); if (h.value && v.value !== "today") q.set("hazard", h.value); if (v.value !== "alerts") q.set("show", v.value); q.set("size", s.value); if (l.value !== "ne") q.set("lang", l.value); if (t.value !== "light") q.set("theme", t.value); if (k.value !== "glass") q.set("style", k.value);
    const cards = !d.value || VALLEY.includes(d.value) ? 3 : 2, wd = w.value === "full" ? "100%" : SIZE[s.value][0], qs = q.toString();
    const ht = v.value === "alerts" ? SIZE[s.value][1] : v.value === "today" ? 165 + cards * 95 : SIZE[s.value][1] + 20 + cards * 95;
    h.disabled = v.value === "today";
    code.value = `<iframe src="${SITE}embed/?${qs}"\n  width="${wd}" height="${ht}" style="border:0;max-width:100%" loading="lazy" title="Gati alerts"></iframe>`;
    prev.width = wd; prev.height = ht; prev.src = "../embed/?" + qs; };
  [d, h, v, s, w, l, t, k].forEach((el) => el.addEventListener("change", build));
  $("emcopy").onclick = () => copy(code.value, $("emcopy"));
  code.addEventListener("focus", () => code.select());
  l.value = G.lang === "en" ? "en" : "ne";
  Promise.all([G.json("data/districts.json"), G.json("data/hazards.json")]).then(([a, b]) => { D = a.slice().sort((x, y) => x.en.localeCompare(y.en)); H = b; fill(); build(); }).catch(() => { fill(); build(); });
  G.onLang(fill);
})();
