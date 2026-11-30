/* Home: Nepal Now. One sentence for the day, a small map that fills in only the districts an official alert names,
   and a row of what is actually in force (largest first). On a quiet day the row is one calm line, not a wall of
   green cards. The steady numbers and charts follow in Nepal at a glance. Everything here is the official data Gati
   already relays (alerts, roads, the DHM 5-day warning); nothing is inferred. */
(function () {
  const G = window.Gati, main = document.querySelector("main.homev3"), old = document.getElementById("hmap"); if (!G || !main || !old) return;
  const T = (ne, en) => (G.lang === "ne" ? ne : en), E = G.esc, N = (v) => G.num(String(v)), R = G.root;
  const box = document.createElement("section"); box.id = "hnow"; box.className = "hnow"; box.setAttribute("aria-live", "polite"); old.before(box);
  const RK = { Extreme: 4, Severe: 3, Moderate: 2, Minor: 1, Unknown: 0 }, WLC = { yellow: "#d4a100", orange: "#f28c1e", red: "#dc2626" }, WLN = { yellow: ["पहेँलो", "Yellow"], orange: ["सुन्तले", "Orange"], red: ["रातो", "Red"] };
  let D = null;
  const ico = (id, col) => `<span class="hnico" style="--c:${col}" aria-hidden="true">${G.MIC ? G.MIC(id, 22) : ""}</span>`;
  const place = (a) => { const i = a.info[G.lang] || a.info.ne, hd = String(i.headline || ""), k = hd.indexOf(":"); return [k > 0 ? hd.slice(0, k).trim() : hd, k > 0 ? hd.slice(k + 1).trim() : ""]; };
  /* a small map of Nepal: only districts under an alert are filled, and a dot marks a place a notice names */
  function mini(hit, dots) {
    const DG = D.dg; if (!DG) return ""; const X0 = 80.0, X1 = 88.25, Y0 = 26.3, Y1 = 30.5, K = Math.cos(28.2 * Math.PI / 180), W = 300, H = Math.round(W * (Y1 - Y0) / ((X1 - X0) * K));
    const px = (x, y) => [((x - X0) / (X1 - X0)) * W, H - ((y - Y0) / (Y1 - Y0)) * H], path = (g) => (g.type === "Polygon" ? [g.coordinates] : g.coordinates).map((p) => p[0].filter((_, k) => k % 3 === 0).map((c, k) => (k ? "L" : "M") + px(c[0], c[1]).map((v) => v.toFixed(1)).join(" ")).join("") + "Z").join("");
    return `<a class="hnmap" href="${R}map/" aria-label="${T("पूरा नक्सा खोल्नुहोस्", "Open the full map")}"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${T("सूचना भएका जिल्ला", "Districts under an alert")}">${DG.features.map((f) => `<path d="${path(f.geometry)}" class="${hit[f.id] ? "on" : ""}"${hit[f.id] ? ` style="fill:${G.SEVCOLOR[hit[f.id]] || G.SEVCOLOR.Unknown}"` : ""}/>`).join("")}${dots.map((d) => { const q = px(d.ll[1], d.ll[0]); return `<circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="5" class="dot" style="fill:${d.c}"/><circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="5" class="ping" style="stroke:${d.c}"/>`; }).join("")}</svg><span>${T("पूरा नक्सा", "Full map")} →</span></a>`;
  }
  function draw() {
    if (!D) return; const now = Date.now(), al = (D.al && D.al.alerts) || [];
    const act = al.filter((a) => a.trust === "Official" && !a.expired && !a.supersededBy && a.msgType !== "Cancel" && Date.parse(a.expires || "2999-01-01") > now && a.hazard !== "earthquake");
    const named = act.filter((a) => a.districts && a.districts.length).sort((a, b) => (RK[b.severity] || 0) - (RK[a.severity] || 0) || b.sent.localeCompare(a.sent));
    const hit = {}; named.forEach((a) => a.districts.forEach((c) => { if (!hit[c] || (RK[a.severity] || 0) > (RK[hit[c]] || 0)) hit[c] = a.severity; })); const nd = Object.keys(hit).length;
    const brk = D.marks || [], rs = (D.rd && D.rd.routes) || [], blocked = rs.filter((r) => r.status === "blocked"), oneway = rs.filter((r) => r.status === "oneway");
    const b5 = D.wx && D.wx.bulletin5, wdays = b5 ? b5.days.filter((x) => x.level !== "green") : [], worst = ["red", "orange", "yellow"].find((k) => wdays.some((x) => x.level === k));
    /* the sentence, and its colour from the worst thing in force */
    const bits = []; if (nd) bits.push(T(`${N(nd)} जिल्लामा आधिकारिक सूचना`, `${nd} district${nd === 1 ? "" : "s"} under an official alert`));
    brk.forEach((m) => bits.push(`${place(m.alert)[0]}: ${m.win ? T(`दैनिक ${m.from}–${m.to} बन्द`, `closed daily ${m.from}–${m.to}`) : T("सूचना लागू", "notice in force")}`));
    if (blocked.length) bits.push(T(`${N(blocked.length)} सडक खण्ड अवरुद्ध`, `${blocked.length} road section${blocked.length === 1 ? "" : "s"} blocked`));
    const sev = named[0] ? named[0].severity : brk[0] ? brk[0].alert.severity : null, quiet = !bits.length, col = quiet ? "#5f6670" : blocked.length && !sev ? "#dc2626" : G.SEVCOLOR[sev] || "#F28C1E";
    const line = quiet ? T("शान्त: अहिले कुनै जिल्लालाई नाम लिएको आधिकारिक सूचना छैन।", "Quiet: no district is under an official alert right now.") : bits.join(" · ");
    /* what is in force, largest first */
    const cards = [];
    brk.forEach((m) => { const p = place(m.alert), c = G.SEVCOLOR[m.alert.severity] || "#F28C1E", pc = (v) => (v / 1440 * 100).toFixed(2);
      cards.push(`<a class="hnc" href="${R}alerts/${m.alert.identifier}/" style="--c:${c}">${ico("roads", c)}<div><p class="hnk">${m.inside ? T("अहिले बाटो बन्द", "Road closed now") : m.win ? T("अहिले बाटो खुला", "Road open now") : T("आज लागू", "In force today")}</p><b>${E(p[0])}</b><span>${E(p[1])}</span>${m.win ? `<i class="hnbar"><u style="left:${pc(m.win.s)}%;width:${pc(m.win.e - m.win.s)}%"></u></i>` : ""}<small>${E(G.agencyOf(m.alert))} · ${G.npt(m.alert.sent)}</small></div></a>`); });
    named.slice(0, 4).forEach((a) => { const p = place(a), c = G.SEVCOLOR[a.severity] || G.SEVCOLOR.Unknown, ds = a.districts.map((x) => (D.names[x] ? T(D.names[x].ne, D.names[x].en) : x));
      cards.push(`<a class="hnc" href="${R}alerts/${a.identifier}/" style="--c:${c}">${ico("alerts", c)}<div><p class="hnk">${T(...(G.SEV[a.severity] || G.SEV.Unknown))}</p><b>${E(p[0])}</b><span>${E(p[1] || ds.slice(0, 4).join(", "))}</span><small>${E(G.agencyOf(a))} · ${G.npt(a.sent)}</small></div></a>`); });
    if (blocked.length || oneway.length) { const L = [...blocked, ...oneway], c = blocked.length ? "#dc2626" : "#f59e0b";
      cards.push(`<a class="hnc" href="${R}roads/" style="--c:${c}">${ico("roads", c)}<div><p class="hnk">${T("सडक", "Roads")}</p><b>${blocked.length ? T(`${N(blocked.length)} अवरुद्ध`, `${blocked.length} blocked`) + (oneway.length ? " · " : "") : ""}${oneway.length ? T(`${N(oneway.length)} एकतर्फी`, `${oneway.length} one-way`) : ""}</b><span>${E(L.slice(0, 2).map((r) => T(r.name_ne, r.name_en)).join("; "))}${L.length > 2 ? " +" + N(L.length - 2) : ""}</span><small>${E(T(D.rd.as_of_ne, D.rd.as_of_en))}</small></div></a>`); }
    if (worst) cards.push(`<a class="hnc" href="${R}weather/" style="--c:${WLC[worst]}">${ico("weather", WLC[worst])}<div><p class="hnk">${T("DHM मौसम चेतावनी", "DHM weather warning")}</p><b>${T(...WLN[worst])}: ${wdays.map((x) => G.lang === "ne" ? x.bs : new Date(x.ad + "T12:00:00" + G.tzIso).toLocaleDateString("en-GB", { day: "numeric", month: "short" })).join(", ")}</b><span>${E(T(wdays[0].ne, wdays[0].en))}</span><i class="hndays">${b5.days.map((x) => `<u style="background:${x.level === "green" ? "#16a34a" : WLC[x.level]}"></u>`).join("")}</i><small>DHM · ${G.npt(b5.issued)}</small></div></a>`);
    const nat = act.filter((a) => !a.districts || !a.districts.length).length;
    box.innerHTML = `<div class="hnhead"><h2>${T("नेपाल अहिले", "Nepal Now")}</h2><a class="more" href="${R}alerts/">${T("सबै सूचना", "All alerts")} →</a></div>
      <div class="hntop" style="--vc:${col}"><div class="hnsay"><p class="hnk">${T("आधिकारिक स्रोतअनुसार, अहिले", "Per official sources, right now")}</p><p class="hnline">${E(line)}</p>
        <p class="hnsub">${quiet ? T("यसको अर्थ खतरा छैन भन्ने होइन। तल स्थिर तथ्याङ्क छन्।", "This is not an all clear. The steady figures are below.") : T("तल लागू भएका कुरा छन्, ठूलो पहिले।", "What is in force is below, largest first.")}${nat ? " " + T(`देशभरका सूचना: ${N(nat)}।`, `Nationwide notices: ${nat}.`) : ""} <span>${D.al ? T("अद्यावधिक", "Updated") + " " + G.npt(D.al.generated) : ""}</span></p></div>${mini(hit, brk.map((m) => ({ ll: m.a, c: G.SEVCOLOR[m.alert.severity] || "#F28C1E" })))}</div>
      ${cards.length ? `<div class="hncards">${cards.join("")}</div>` : ""}`;
  }
  Promise.all([G.json("data/alerts.json").catch(() => null), G.json("data/roads.json").catch(() => null), G.json("data/weather.json").catch(() => null), G.json("data/districts.geojson").catch(() => null), G.brkMarks ? G.brkMarks() : []]).then(([al, rd, wx, dg, marks]) => {
    const names = {}; if (dg) dg.features.forEach((f) => (names[f.id] = f.properties)); D = { al, rd, wx, dg, marks, names }; main.classList.add("hasnow"); draw(); G.onLang(draw); }).catch(() => { box.remove(); });
})();
