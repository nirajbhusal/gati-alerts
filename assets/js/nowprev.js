/* Homepage: Nepal Now, as a light preview. One drawing of the country from the district outlines (no map tiles):
   districts an official notice names are filled in its severity colour; a blinking mark stands where a notice names
   a place, on a road that is blocked or one-way, and at a river gauge above its warning level. Everything opens the
   full Nepal Now map. Nothing here is Gati's own judgement: each mark is read from the same data files as the map. */
(function () {
  "use strict";
  const G = window.Gati, box = document.getElementById("npmap"), side = document.getElementById("npside"); if (!G || !box || !side) return;
  const T = (ne, en) => (G.lang === "ne" ? ne : en), N = (v) => G.num(String(v)), E = G.esc, R = G.root, J = (p) => G.json(p).catch(() => null);
  const RK = { Minor: 1, Moderate: 2, Severe: 3, Extreme: 4 }, X0 = 80.0, X1 = 88.25, Y0 = 26.3, Y1 = 30.5, W = 760, H = Math.round(W * (Y1 - Y0) / ((X1 - X0) * Math.cos(28.2 * Math.PI / 180)));
  const px = (lon, lat) => [((lon - X0) / (X1 - X0)) * W, H - ((lat - Y0) / (Y1 - Y0)) * H];
  const path = (g) => (g.type === "Polygon" ? [g.coordinates] : g.coordinates).map((q) => q[0].filter((_, k) => k % 2 === 0).map((c, k) => (k ? "L" : "M") + px(c[0], c[1]).map((v) => v.toFixed(1)).join(" ")).join("") + "Z").join("");
  const RDC = { blocked: "#D93025", oneway: "#F28C1E" }, RVC = { warning: "#F28C1E", danger: "#D93025" };
  let D = null;
  function draw() {
    const [dg, al, rdj, rv, marks, wx] = D, now = Date.now(), K = box.clientWidth && box.clientWidth < 520 ? 1.9 : 1;   /* a narrow screen shrinks the drawing, so the marks are drawn larger */
    if (!dg || !dg.features) { box.innerHTML = `<p class="npwait">${T("नक्सा खुलेन।", "The map could not be drawn.")} <a href="${R}map/">${T("पूरा नक्सा खोल्नुहोस्", "Open the full map")} →</a></p>`; side.innerHTML = ""; return; }
    const act = al && al.alerts ? al.alerts.filter((a) => a.trust === "Official" && !a.expired && !a.supersededBy && a.msgType !== "Cancel" && Date.parse(a.expires || "2999-01-01") > now && a.hazard !== "earthquake" && !(G.calm5 && G.calm5(a))) : [];
    const hit = {}; act.forEach((a) => (a.districts || []).forEach((c) => { if (!hit[c] || (RK[a.severity] || 0) > (RK[hit[c]] || 0)) hit[c] = a.severity; }));
    const nodes = (rdj && rdj.nodes) || {}, roads = ((rdj && rdj.routes) || []).filter((r) => RDC[r.status]).map((r) => { const s = (r.segs || [])[0] || [], a = nodes[s[0]], b = nodes[s[1]]; return a && b ? { r, ll: [(a.ll[0] + b.ll[0]) / 2, (a.ll[1] + b.ll[1]) / 2] } : null; }).filter(Boolean);
    const gst = (g) => (g.level >= g.danger ? "danger" : g.level >= g.warning ? "warning" : ""), rivers = ((rv && rv.gauges) || []).filter((g) => gst(g) && g.ll);
    const dot = (ll, c, href, title, cls) => { const q = px(ll[1], ll[0]).map((v) => v.toFixed(1)); return `<a href="${href}" class="npm ${cls}"><title>${E(title)}</title><circle cx="${q[0]}" cy="${q[1]}" r="${22 * K}" class="hitc"/><circle cx="${q[0]}" cy="${q[1]}" r="${7 * K}" class="ping" style="stroke:${c};stroke-width:${2.5 * K}"/><circle cx="${q[0]}" cy="${q[1]}" r="${6.5 * K}" class="dot" style="fill:${c};stroke-width:${2.2 * K}"/></a>`; };
    const head = (x) => { const i = x.info[G.lang] || x.info.ne; return G.headline ? G.headline(x, i) : i.headline; };
    const svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${E(T("नेपालको नक्सा: सूचना भएका जिल्ला र चिह्न लगाइएका ठाउँ", "Map of Nepal: districts under a notice and the places marked"))}">` +
      dg.features.map((f) => { const c = f.id || f.properties.code, s = hit[c]; return s ? `<a href="${R}map/#d=${E(c)}"><path d="${path(f.geometry)}" class="on" style="fill:${G.SEVCOLOR[s] || "#F28C1E"}"/></a>` : `<path d="${path(f.geometry)}"/>`; }).join("") +
      roads.map((x) => dot(x.ll, RDC[x.r.status], R + "roads/", T(x.r.name_ne, x.r.name_en) + " · " + (x.r.status === "blocked" ? T("बन्द", "blocked") : T("एकतर्फी", "one-way")), "rd")).join("") +
      rivers.map((g) => dot(g.ll, RVC[gst(g)], R + "rivers/", T(g.ne, g.en) + " · " + (gst(g) === "danger" ? T("खतरा तहमाथि", "above danger level") : T("सतर्कता तहमाथि", "above warning level")), "rv")).join("") +
      (marks || []).map((m) => dot(m.a, G.SEVCOLOR[m.alert.severity] || "#F28C1E", R + "alerts/" + E(m.alert.identifier) + "/", head(m.alert), "al")).join("") + "</svg>";
    const nb = roads.filter((x) => x.r.status === "blocked").length, no = roads.length - nb, nd = Object.keys(hit).length;
    box.innerHTML = svg + `<p class="npleg"><span><i class="dst"></i>${T("सूचना भएको जिल्ला", "District under a notice")}</span><span><i style="background:#F28C1E"></i>${T("सडक वा सूचनाको ठाउँ", "Road or notice location")}</span><span><i style="background:#D93025"></i>${T("बन्द / खतरा तह", "Blocked / danger level")}</span></p><a class="npopen" href="${R}map/">${T("नक्सा खोल्नुहोस्", "Open the map")} →</a>`;
    const b5 = wx && wx.bulletin5, today = new Date(now + G.tzMs).toISOString().slice(0, 10), td = b5 && b5.days ? b5.days.find((x) => x.ad === today) : null;
    const WL = { green: T("आज सतर्कता छैन", "No warning today"), yellow: T("खराब हुन सक्छ", "may turn bad"), orange: T("तयार रहनुहोस्", "Be prepared"), red: T("तुरुन्त सुरक्षित हुनुहोस्", "Act now") };
    const tiles = [["al", act.length, T("आधिकारिक सूचना चालु", "official notices in force"), nd ? T(`${N(nd)} जिल्लामा`, `in ${nd} district${nd === 1 ? "" : "s"}`) : act.length ? T("क्षेत्र सूचनामै हेर्नुहोस्", "area as the notice describes it") : T("अहिले कुनै छैन", "none right now"), "alerts/", act.length ? "warn" : "ok"],
      ["rd", nb + no, T("सडक खण्ड बन्द वा एकतर्फी", "road sections blocked or one-way"), nb || no ? T(`${N(nb)} बन्द · ${N(no)} एकतर्फी`, `${nb} blocked · ${no} one-way`) : T("सूचीमा कुनै छैन", "none on the list"), "roads/", nb ? "bad" : no ? "warn" : "ok"],
      ["rv", rivers.length, T("नदी सतर्कता तहमाथि", "rivers above warning level"), rv && rv.gauges && rv.gauges.length ? T(`${N(rv.gauges.length)} नापी केन्द्रमध्ये`, `of ${rv.gauges.length} gauges`) : T("तह उपलब्ध छैन", "levels not available"), "rivers/", rivers.length ? "bad" : "ok"]];
    side.innerHTML = `<ul class="nptiles">${tiles.map(([k, n, l, s, h, t]) => `<li><a class="${t}" href="${R}${h}"><b>${N(n)}</b><span>${E(l)}</span><small>${E(s)}</small></a></li>`).join("")}</ul>` +
      (td && WL[td.level] ? `<p class="npwx ${td.level}"><a href="${R}weather/"><i></i><span>${T("मौसम", "Weather")}: ${E(WL[td.level])}</span></a></p>` : "") +
      `<p class="npasof">${rdj && (rdj.as_of_ne || rdj.as_of_en) ? T("सडक: ", "Roads: ") + E(T(rdj.as_of_ne || rdj.as_of_en, rdj.as_of_en || rdj.as_of_ne)) + " · " : ""}${T("सूचना नभएको ठाउँ सुरक्षित भन्ने अर्थ होइन।", "A place with no mark is not an all clear.")}</p>` +
      `<p class="npgo"><a class="ghbtn" href="${R}map/">${T("नेपाल अहिले खोल्नुहोस्", "Open Nepal Now")} →</a><a class="ghbtn alt" href="${R}affected/">${T("म प्रभावित छु?", "Am I affected?")}</a></p>`;
  }
  Promise.all([J("data/districts.geojson"), J("data/alerts.json"), J("data/roads.json"), J("data/rivers.json"), G.brkMarks ? G.brkMarks().catch(() => []) : [], J("data/weather.json")]).then((d) => { D = d; draw(); G.onLang(draw); let w = box.clientWidth; addEventListener("resize", () => { if ((box.clientWidth < 520) !== (w < 520)) draw(); w = box.clientWidth; }); });
})();
