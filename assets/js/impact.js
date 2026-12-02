/* Impact page: counts read from the open alert archive, never typed in. Each agency's count is its own. */
(function () {
  "use strict";
  const G = window.Gati, box = document.getElementById("imcount"); if (!G || !box) return;
  const T = (ne, en) => (G.lang === "ne" ? ne : en), N = (v) => G.num(String(v)), E = G.esc;
  const HZ = { road: ["सडक", "Roads", "#EA7A0C"], weather: ["मौसम", "Weather", "#0F7C86"], earthquake: ["भूकम्प", "Earthquakes", "#7C3AED"], flood: ["बाढी", "Floods", "#2B7BD6"], landslide: ["पहिरो", "Landslides", "#8B5E34"], fire: ["आगलागी", "Fires", "#B45309"], lightning: ["चट्याङ", "Lightning", "#CA8A04"], cold: ["शीतलहर", "Cold wave", "#0EA5E9"], glof: ["हिमताल", "GLOF", "#0369A1"] };
  let A = null;
  function draw() { if (!A || !A.length) { box.hidden = true; return; }
    const first = A.reduce((m, a) => (a.sent < m ? a.sent : m), A[0].sent), days = Math.max(1, Math.round((Date.now() - Date.parse(first)) / 864e5));
    const by = {}, ag = {}; A.forEach((a) => { by[a.hazard] = (by[a.hazard] || 0) + 1; const k = G.agencyOf(a); ag[k] = (ag[k] || 0) + 1; });
    const hz = Object.keys(by).sort((x, y) => by[y] - by[x]), max = by[hz[0]], ags = Object.keys(ag).sort((x, y) => ag[y] - ag[x]);
    const d0 = G.lang === "ne" ? N(first.slice(0, 10)) : new Date(first).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kathmandu" });   /* the archive keeps Nepal time, so its own date is the Nepal date */
    box.innerHTML = `<h2>${T("अभिलेखले के देखाउँछ", "What the archive shows")}</h2><p class="gvlead">${T(`पहिलो सूचना ${d0} मा; त्यसयता ${N(days)} दिन। तल सूचनाको प्रकार र तिनका प्रेषक निकाय छन्।`, `First notice on ${d0}; ${days} days since. Below: the kinds of notice, and the agencies that sent them.`)}</p>
      <div class="gvsplit"><div class="gvcard"><p class="gvk">${T("प्रकोपअनुसार", "By hazard")}</p><ul class="gvbars">${hz.map((h) => { const m = HZ[h] || [h, h, "#64748B"]; return `<li><span>${E(T(m[0], m[1]))}</span><i><u style="width:${(by[h] / max * 100).toFixed(1)}%;background:${m[2]}"></u></i><b>${N(by[h])}</b></li>`; }).join("")}</ul></div>
      <div class="gvcard"><p class="gvk">${T("प्रेषक निकायअनुसार", "By sending agency")}</p><ul class="gvags">${ags.map((k) => `<li><span>${E(k)}</span><b>${N(ag[k])}</b></li>`).join("")}</ul><p class="gvn">${T("हरेक सङ्ख्या त्यही निकायको आफ्नै हो। हरेक सूचनाको प्रेषक मूल निकाय नै रहन्छ; गति फैलाउने मात्र हो। “Gati (verified)” भनेको मध्यस्थकर्ताले जाँचेको नागरिक रिपोर्ट हो, आधिकारिक सूचना होइन।", "Each count is that agency's own. The sender of every notice stays the original agency; Gati only relays. “Gati (verified)” is a citizen report checked by a moderator, not an official notice.")}</p></div></div>`; }
  G.json("data/alerts.json").then((d) => { A = d.alerts || []; draw(); G.onLang(draw); }).catch(() => { box.hidden = true; });
})();
