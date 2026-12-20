/* How big is that quake? A small explainer of the magnitude scale: slide a magnitude and compare its energy with an
   earthquake from Gati's own list, or with Gorkha 2015. Arithmetic only (USGS: one whole step of magnitude is ten times
   the wave size on a seismogram and about 32 times, 10^1.5, the energy). It says nothing about shaking at any place. */
(function () {
  const G = window.Gati; if (!G) return;
  const T = (ne, en) => (G.lang === "ne" ? ne : en), N = (v) => G.num(String(v)), E = G.esc, R = G.root, $ = (id) => document.getElementById(id);
  const USGS1 = "https://earthquake.usgs.gov/education/how_much_bigger.php", USGS2 = "https://www.usgs.gov/programs/earthquake-hazards/earthquake-magnitude-energy-release-and-shaking-intensity", USGS3 = "https://earthquake.usgs.gov/earthquakes/eventpage/us20002926";
  const GORKHA = { k: "gorkha", m: 7.8, ne: "गोरखा भूकम्प, २०१५", en: "Gorkha earthquake, 2015", sne: "अप्रिल २५, २०१५ · USGS", sen: "25 April 2015 · USGS" };
  let A = 6.0, refs = [GORKHA], ref = "gorkha", Q = [];
  const sig = (r) => { if (r < 10) return Math.round(r * 10) / 10; const p = Math.pow(10, Math.floor(Math.log10(r)) - 1); return Math.round(r / p) * p; };
  const grp = (v) => N(Number(v).toLocaleString("en-US", { maximumFractionDigits: 1 }));
  const big = (r) => { r = sig(r); if (G.lang === "ne") { if (r >= 1e9) return grp(sig(r / 1e9)) + " अर्ब"; if (r >= 1e7) return grp(sig(r / 1e7)) + " करोड"; if (r >= 1e5) return grp(sig(r / 1e5)) + " लाख"; return grp(r); }
    if (r >= 1e9) return grp(sig(r / 1e9)) + " billion"; if (r >= 1e6) return grp(sig(r / 1e6)) + " million"; return grp(r); };
  const mag = (m) => N(m.toFixed(1));
  const B = () => refs.find((x) => x.k === ref) || refs[0];

  function balls(a, b, lb) {
    const W = 480, Hh = 250, d = a - b, hi = Math.max(a, b), R1 = 96, small = Math.max(0.6, R1 / Math.pow(10, 0.5 * Math.abs(d))), ra = a >= b ? R1 : small, rb = a >= b ? small : R1, base = 212;
    const ball = (cx, r, c, l1, l2) => `<circle cx="${cx}" cy="${(base - Math.max(r, 2)).toFixed(1)}" r="${Math.max(r, 2).toFixed(1)}" fill="${c}"/><text x="${cx}" y="${base + 20}" text-anchor="middle" font-size="15" font-weight="700" fill="#0B1424">${E(l1)}</text><text x="${cx}" y="${base + 37}" text-anchor="middle" font-size="12" fill="#5B6B7F">${E(l2)}</text>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="${E(T("दुई भूकम्पको ऊर्जा तुलना", "Energy of the two earthquakes compared"))}" font-family="system-ui,-apple-system,'Noto Sans Devanagari',sans-serif"><rect x="20" y="${base}" width="440" height="1.5" fill="#C9D3DD"/>${ball(130, ra, "#7C3AED", T("म्याग्निच्युड ", "Magnitude ") + mag(a), T("तपाईंले रोजेको", "Your pick"))}${ball(350, rb, "#F59E0B", T("म्याग्निच्युड ", "Magnitude ") + mag(b), lb)}${hi - Math.min(a, b) > 4 ? `<text x="240" y="18" text-anchor="middle" font-size="12" fill="#5B6B7F">${E(T("सानो गोला यहाँ देखिएभन्दा अझ सानो हुनुपर्ने हो।", "The small ball should be even smaller than it can be drawn."))}</text>` : ""}</svg>`;
  }
  function say(a, b) {
    const d = a - b, r = Math.pow(10, 1.5 * Math.abs(d)), amp = Math.pow(10, Math.abs(d));
    if (Math.abs(d) < 0.05) return T(`दुवै म्याग्निच्युड ${mag(a)} का हुन्: ऊर्जा बराबर।`, `Both are magnitude ${mag(a)}: the same energy.`);
    if (d > 0) return T(`म्याग्निच्युड ${mag(a)} को भूकम्पले ${mag(b)} को भन्दा करिब <b>${big(r)} गुणा</b> ऊर्जा निकाल्छ। यसको बराबर हुन ${mag(b)} का करिब ${big(r)} वटा भूकम्प चाहिन्छ। सिस्मोग्राफमा यसको तरङ्ग करिब ${big(amp)} गुणा ठूलो देखिन्छ।`,
      `A magnitude ${mag(a)} earthquake releases about <b>${big(r)} times</b> the energy of a magnitude ${mag(b)}. It would take about ${big(r)} quakes of ${mag(b)} to match it. On a seismograph its waves are about ${big(amp)} times as large.`);
    return T(`एउटा म्याग्निच्युड ${mag(b)} को भूकम्प बराबर ऊर्जा हुन ${mag(a)} का करिब <b>${big(r)} वटा</b> भूकम्प चाहिन्छ। सिस्मोग्राफमा ${mag(b)} को तरङ्ग करिब ${big(amp)} गुणा ठूलो देखिन्छ।`,
      `It would take about <b>${big(r)}</b> earthquakes of magnitude ${mag(a)} to match the energy of one magnitude ${mag(b)}. On a seismograph the ${mag(b)} makes waves about ${big(amp)} times as large.`);
  }
  function box() {
    const b = B();
    $("qsbox").innerHTML = `<p class="meta" style="margin:0;text-align:center">${T("म्याग्निच्युड", "Magnitude")}</p><div class="xqm"><b id="qsm">${mag(A)}</b></div>
      <input type="range" id="qsr" min="2" max="9" step="0.1" value="${A}" aria-label="${T("म्याग्निच्युड", "Magnitude")}">
      <div class="xqticks" aria-hidden="true">${[2, 3, 4, 5, 6, 7, 8, 9].map((v) => `<span>${N(v)}</span>`).join("")}</div>
      <p class="meta" style="margin:14px 0 0">${T("यससँग तुलना गर्नुहोस्", "Compare with")}</p>
      <div class="xqpick qfilt">${refs.map((x) => `<button type="button" aria-pressed="${x.k === ref}" data-k="${x.k}">${T(x.ne, x.en)} · ${mag(x.m)}</button>`).join("")}</div>
      <div class="xqfig" id="qsfig">${balls(A, b.m, T(b.ne, b.en))}</div>
      <p class="xqsay" id="qssay">${say(A, b.m)}</p>
      <p class="meta" style="margin:8px 0 0">${T("गोलाको आयतनले ऊर्जा देखाउँछ। दायाँको भूकम्प: ", "The volume of each ball stands for energy. The quake on the right: ")}${T(b.ne, b.en)}, ${T(b.sne, b.sen)}</p>`;
    $("qsr").oninput = (e) => { A = +e.target.value; const bb = B(); $("qsm").textContent = mag(A); $("qsfig").innerHTML = balls(A, bb.m, T(bb.ne, bb.en)); $("qssay").innerHTML = say(A, bb.m); ladder(); };
    $("qsbox").querySelectorAll("[data-k]").forEach((x) => (x.onclick = () => { ref = x.dataset.k; box(); ladder(); }));
  }
  function ladder() {
    const b = B(), rows = [3, 4, 5, 6, 7, 8, 9].map((m) => ({ m, me: false })); if (!rows.some((r) => Math.abs(r.m - A) < 0.05)) rows.push({ m: A, me: true }); else rows.forEach((r) => { if (Math.abs(r.m - A) < 0.05) r.me = true; });
    rows.sort((x, y) => x.m - y.m);
    const cell = (m) => { const d = m - b.m, r = Math.pow(10, 1.5 * Math.abs(d)); return Math.abs(d) < 0.05 ? T("बराबर", "the same") : d > 0 ? T(`${big(r)} गुणा`, `${big(r)} times`) : T(`${big(r)} भागको १ भाग`, `1/${big(r)}`); };
    $("qslist").innerHTML = `<h2 style="margin-top:0">${T("म्याग्निच्युडको भर्‍याङ", "The magnitude ladder")}</h2><p>${T("हरेक एक अङ्कमा तरङ्ग १० गुणा र ऊर्जा करिब ३२ गुणा बढ्छ। दुई अङ्कमा ऊर्जा करिब १,००० गुणा।", "Each whole step means waves ten times as large and about 32 times the energy. Two steps is about 1,000 times the energy.")}</p>
      <table class="xqtab"><thead><tr><th>${T("म्याग्निच्युड", "Magnitude")}</th><th>${T(`ऊर्जा, ${mag(b.m)} को तुलनामा`, `Energy, compared with ${mag(b.m)}`)}</th></tr></thead><tbody>${rows.map((r) => `<tr${r.me ? ' class="me"' : ""}><td>${mag(r.m)}${r.me ? " · " + T("तपाईंले रोजेको", "your pick") : ""}</td><td>${cell(r.m)}</td></tr>`).join("")}</tbody></table>
      ${Q.length ? `<h3>${T("गतिको सूचीका भूकम्पसँग", "Against earthquakes in Gati's list")}</h3><table class="xqtab"><tbody>${Q.slice(0, 6).map((q) => `<tr><td><a href="${R}alerts/${E(q.id)}/">${E((q.a.info[G.lang] || q.a.info.ne).headline)}</a><br><span class="meta">${G.npt(q.t)}</span></td><td>${cell2(q.m)}</td></tr>`).join("")}</tbody></table><p class="meta">${T(`दायाँको अङ्क: म्याग्निच्युड ${mag(A)} को ऊर्जा त्यो भूकम्पको कति गुणा हो।`, `Right column: how many times that quake's energy a magnitude ${mag(A)} would be.`)} <a href="${R}earthquakes/">${T("भूकम्पको सूची", "Earthquake list")}</a></p>` : ""}`;
  }
  function cell2(m) { const d = A - m, r = Math.pow(10, 1.5 * Math.abs(d)); return Math.abs(d) < 0.05 ? T("बराबर", "the same") : d > 0 ? T(`${big(r)} गुणा`, `${big(r)} times`) : T(`${big(r)} भागको १ भाग`, `1/${big(r)}`); }
  function note() {
    $("qsnote").innerHTML = `<h2 style="margin-top:0">${T("यो अङ्कले के भन्दैन", "What the number does not tell you")}</h2>
      <ul class="xlist" style="list-style:disc;padding-left:20px"><li>${T("म्याग्निच्युड भूकम्पको आफ्नै आकार हो। तपाईं भएको ठाउँमा कति हल्लिन्छ भन्ने कुरा दूरी, गहिराइ र जमिनमा भर पर्छ।", "Magnitude is the size of the earthquake itself. How hard the ground shakes where you are depends on distance, depth and the ground under you.")}</li>
      <li>${T("स्केल फरक-फरक छन्। राष्ट्रिय भूकम्प मापन तथा अनुसन्धान केन्द्रले स्थानीय म्याग्निच्युड (ML) दिन्छ, USGS ले प्रायः अरू स्केल। त्यसैले एउटै भूकम्पको अङ्क अलिकति फरक पर्न सक्छ, र यहाँको तुलना करिब-करिबको हो।", "Scales differ. Nepal's National Earthquake Monitoring and Research Centre reports local magnitude (ML) and USGS mostly uses other scales, so the same quake can carry slightly different numbers and the comparisons here are approximate.")}</li>
      <li>${T("यो हिसाब मात्र हो, पूर्वानुमान होइन।", "This is arithmetic, not a forecast.")}</li></ul>
      <p><a class="xbtn" href="${R}safety/#earthquake">${T("भूकम्प आउँदा के गर्ने", "What to do in an earthquake")}</a></p>
      <p class="meta">${T("स्रोत", "Sources")}: <a href="${USGS1}" rel="noopener">USGS, How much bigger…?</a> · <a href="${USGS2}" rel="noopener">USGS, Earthquake Magnitude, Energy Release, and Shaking Intensity</a> · <a href="${USGS3}" rel="noopener">USGS, M 7.8 Nepal, 2015</a></p>`;
  }
  const draw = () => { box(); ladder(); note(); };
  draw();
  G.json("data/alerts.json").then((d) => {
    Q = ((d && d.alerts) || []).filter((a) => a.hazard === "earthquake" && a.trust === "Official").map((a) => { const p = (a.info.en && a.info.en.params) || {}, m = parseFloat((String(p["gati:magnitude"] || "").match(/\d+(\.\d+)?/) || [""])[0]); return { id: a.identifier, m, t: p["gati:sourceTime"] || a.sent, a }; }).filter((q) => q.m > 0).sort((x, y) => Date.parse(y.t) - Date.parse(x.t));
    if (Q.length) { const last = Q[0], top = Q.slice().sort((x, y) => y.m - x.m)[0];
      refs = [{ k: "last", m: last.m, ne: "गतिको सूचीको पछिल्लो", en: "Latest in Gati's list", get sne() { return G.npt(last.t); }, get sen() { return G.npt(last.t); } }];
      if (top.id !== last.id) refs.push({ k: "top", m: top.m, ne: "गतिको सूचीको सबैभन्दा ठूलो", en: "Largest in Gati's list", get sne() { return G.npt(top.t); }, get sen() { return G.npt(top.t); } });
      refs.push(GORKHA); ref = "last"; }
    draw();
  }).catch(() => {});
  G.onLang(draw);
})();
