/* Welcome page: the live strip in the hero. One sentence on what is in force right now and three counts, all taken
   from the same official data the rest of Gati shows. The sentence is the one Nepal Now uses. */
(function () {
  "use strict";
  const G = window.Gati, box = document.getElementById("wlnow"); if (!G || !box) return;
  const T = (ne, en) => (G.lang === "ne" ? ne : en), N = (v) => G.num(String(v)), E = G.esc;
  let D = null;
  function draw() {
    if (!D) return; const [al, rd, src, marks] = D, now = Date.now();
    const act = al ? al.alerts.filter((a) => a.trust === "Official" && !a.expired && !a.supersededBy && a.msgType !== "Cancel" && Date.parse(a.expires || "2999-01-01") > now && a.hazard !== "earthquake") : [];
    const blocked = rd ? rd.routes.filter((r) => r.status === "blocked").length : 0;
    const m = (marks || [])[0], top = act.slice().sort((a, b) => b.sent.localeCompare(a.sent))[0];
    const head = (a) => { const i = a.info[G.lang] || a.info.ne; return G.headline ? G.headline(a, i) : i.headline; };
    const line = m ? head(m.alert) : top ? head(top) : T("अहिले कुनै आधिकारिक सूचना चालु छैन। यसको अर्थ खतरा छैन भन्ने होइन।", "No official notice is in force right now. That is not an all clear.");
    box.querySelector(".wlline").textContent = line;
    const st = [[N(act.length), T("चालु आधिकारिक सूचना", "official notices in force")], [N(blocked), T("मुख्य सडक बन्द", "main roads blocked")], [N(Array.isArray(src) ? src.length : 0), T("दर्ता भएका स्रोत", "registered sources")]];
    box.querySelector(".wlstats").innerHTML = st.map(([v, l]) => `<div><b>${E(v)}</b><small>${E(l)}</small></div>`).join("");
  }
  const J = (p) => G.json(p).catch(() => null);
  Promise.all([J("data/alerts.json"), J("data/roads.json"), J("data/sources.json"), G.brkMarks ? G.brkMarks().catch(() => []) : []]).then((d) => { D = d; draw(); G.onLang(draw); });
})();
