/* Roads, redesigned top: the state of the main highways as four big counts that also filter the list, one plain
   sentence, and a way straight into Route check. Counts come from data/roads.json (Nepal Police and Department of
   Roads, as Gati relays them). A road with no blockage on the police notice counts as open; the "not confirmed"
   count shows only if a road in the data still carries that status (sources that disagree). */
(function () {
  "use strict";
  const G = window.Gati, main = document.querySelector("body[data-page=roads] main"); if (!G || !main) return;
  const T = (ne, en) => (G.lang === "ne" ? ne : en), N = (v) => G.num(String(v)), E = G.esc, R = G.root;
  const box = document.createElement("section"); box.id = "rdhero"; box.className = "rdhero"; box.setAttribute("aria-live", "polite");
  (main.querySelector(".phd") || main.firstElementChild).after(box);
  const ST = [["blocked", "बन्द", "Closed", "#DC2626"], ["oneway", "एकतर्फी", "One-way", "#EA7A0C"], ["open", "खुला", "Open", "#16a34a"], ["none", "पुष्टि नभएको", "Not confirmed", "#7FA98C"]];
  let RD = null, pick = "";
  const apply = () => { const by = {}; (RD.routes || []).forEach((r) => (by[r.id] = r.status || "none")); document.querySelectorAll("#roadList li").forEach((li) => { const b = li.querySelector("button[data-r]"), st = b ? by[b.dataset.r] || "none" : ""; li.hidden = !!pick && st !== pick; li.dataset.st = st; }); };
  function draw() { if (!RD) return; const rs = RD.routes || [], c = {}; rs.forEach((r) => { const k = r.status || "none"; c[k] = (c[k] || 0) + 1; });
    const bl = rs.filter((r) => r.status === "blocked"), ow = rs.filter((r) => r.status === "oneway"), names = (L) => L.slice(0, 3).map((r) => T(r.name_ne, r.name_en)).join("; ") + (L.length > 3 ? " +" + N(L.length - 3) : "");
    const part = bl.length && G.roadIsPart && bl.every(G.roadIsPart);
    const line = part ? T(`${N(bl.length)} सडकको केही भाग बन्द: ${names(bl)}`, `${bl.length} road${bl.length === 1 ? " is" : "s are"} partly closed: ${names(bl)}`) : bl.length ? T(`${N(bl.length)} खण्ड बन्द: ${names(bl)}`, `${bl.length} section${bl.length === 1 ? " is" : "s are"} closed: ${names(bl)}`) : ow.length ? T(`कुनै खण्ड बन्द छैन। एकतर्फी: ${names(ow)}`, `No section is closed. One-way: ${names(ow)}`) : T("गतिले हेरेका कुनै पनि मुख्य सडक बन्द छैनन्।", "None of the main roads Gati follows is closed.");
    const v = bl.length ? "#DC2626" : ow.length ? "#EA7A0C" : "#16a34a";
    box.innerHTML = `<div class="rdtop" style="--v:${v}"><p class="rdk">${T("अहिले, प्रहरी र सडक विभागअनुसार", "Right now, per Police and Department of Roads")}</p><h2>${E(line)}</h2><p class="rdas">${E(T(RD.as_of_ne, RD.as_of_en))}</p>
        <p class="rdgo"><a class="rdbtn" href="${R}route/">${T("मेरो बाटो जाँच्नुहोस्", "Check my route")} →</a><a class="rdbtn alt" href="#fuel">${T("इन्धन मूल्य", "Fuel prices")}</a></p></div>
      <div class="rdtiles" role="group" aria-label="${T("स्थितिअनुसार छान्नुहोस्", "Filter by status")}"${c.none ? "" : ' style="grid-template-columns:repeat(3,minmax(0,1fr))"'}>${ST.filter(([k]) => k !== "none" || c.none).map(([k, ne, en, col]) => `<button type="button" data-st="${k}" aria-pressed="${pick === k}" style="--c:${col}"><b>${N(c[k] || 0)}</b><span>${T(ne, en)}</span></button>`).join("")}</div>
      <p class="rdhint">${pick ? `<button type="button" class="rdclear">✕ ${T("सबै देखाउनुहोस्", "Show all")}</button>` : T("गन्तीमा थिच्दा तलको सूची छानिन्छ।", "Tap a count to filter the list below.")}</p>`;
    apply(); }
  box.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; if (b.dataset.st) pick = pick === b.dataset.st ? "" : b.dataset.st; else if (b.classList.contains("rdclear")) pick = ""; else return; draw(); const l = document.querySelector(".roadlist"); if (pick && l) l.scrollIntoView({ behavior: "smooth", block: "nearest" }); });
  const list = document.getElementById("roadList"); if (list && window.MutationObserver) new MutationObserver(() => { if (RD) apply(); }).observe(list, { childList: true });
  G.json("data/roads.json").then((d) => { RD = d; main.classList.add("hasrdhero"); draw(); G.onLang(draw); }).catch(() => box.remove());
})();
