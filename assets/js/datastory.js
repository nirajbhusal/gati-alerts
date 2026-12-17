/* Data stories. One scrolling story per disaster, told only from the official messages Gati relayed (data/alerts.json).
   Every chart is drawn here as plain SVG from those records, so a chart can never say more than the archive does.
   A chart can be shared as a link to its chapter or saved as a picture. The list page (data-stories/) and each story
   page (data-stories/<id>/) both load this file. */
(function () {
  const G = window.Gati; if (!G) return;
  const T = (ne, en) => (G.lang === "ne" ? ne : en), N = (v) => G.num(String(v)), E = G.esc, R = G.root, H = 36e5, DAY = 864e5;
  const $ = (id) => document.getElementById(id);
  const MN = ["जनवरी", "फेब्रुअरी", "मार्च", "अप्रिल", "मे", "जुन", "जुलाई", "अगस्ट", "सेप्टेम्बर", "अक्टोबर", "नोभेम्बर", "डिसेम्बर"], ME = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const RK = { Extreme: 4, Severe: 3, Moderate: 2, Minor: 1, Unknown: 0 }, LV = ["Unknown", "Minor", "Moderate", "Severe", "Extreme"];
  const KIND = [["weather", "मौसम", "Weather", "#2563EB"], ["flood", "बाढी र नदी", "Floods and rivers", "#0E7490"], ["landslide", "पहिरो", "Landslides", "#92400E"], ["road", "सडक", "Roads", "#64748B"]];
  const FONT = "system-ui,-apple-system,'Noto Sans Devanagari','Segoe UI',sans-serif", INK = "#0B1424", SL = "#5B6B7F";
  const SRC = () => T("स्रोत: गतिले प्रसारण गरेका आधिकारिक सूचना · gatialerts.com", "Source: official messages relayed by Gati · gatialerts.com");

  const STORIES = [{
    id: "cyclone-arnab", from: "2026-10-25T00:00:00+05:45", days: 10,
    ne: "चक्रवात अर्नब, दस दिनमा", en: "Cyclone Arnab in ten days",
    sne: "चार दिनअघिको सूचनादेखि भोलिपल्टका सडक सूचनासम्म: आधिकारिक सूचना कसरी बढ्दै र घट्दै गए।", sen: "From four days of notice to the road notices the morning after: how the official messages rose and fell.",
    outlook: "np.gati.dhm-ffs-arnab-advisory-2026-10-27", roadsAt: "2026-11-01T12:00:00+05:45",
    gauges: [["कोड्कु खोला, झरुवारसी", "Kodku Khola, Jharuwarasi", "ललितपुर", "Lalitpur", 11 + 10 / 60], ["रोशी खोला, पनौती", "Roshi Khola, Panauti", "काभ्रे", "Kavre", 11 + 50 / 60], ["बागमती नदी, खोकना", "Bagmati River, Khokana", "ललितपुर", "Lalitpur", 11 + 50 / 60], ["लाल बकैया खोला, झुरेलीबजार", "Lal Bakaiya Khola, Jhurelibazar", "मकवानपुर", "Makwanpur", 13]],
    ch: [
      { id: "notice", k: ["अक्टोबर २५ र २६", "25 and 26 October"], h: ["चार दिनअघि नै खबर", "Four days of notice"], fig: "perday",
        p: ["अक्टोबर २५ को पाँच दिने मौसम बुलेटिनले अक्टोबर २९ मा भारी वर्षा वा हिमपात हुन सक्ने बतायो। भोलिपल्ट दिउँसो जल तथा मौसम विज्ञान विभागको विशेष बुलेटिनले चक्रवात अर्नबको नाम लिँदै यसको असर अक्टोबर २९ देखि नेपालमा पर्ने जनायो। त्यही साँझ राष्ट्रिय विपद् जोखिम न्यूनीकरण तथा व्यवस्थापन प्राधिकरणले अक्टोबर २९ देखि ३१ सम्म उच्च सतर्कता अपनाउन आग्रह गर्‍यो।",
          "On 25 October the five-day weather bulletin said heavy rain or snow was possible on 29 October. The next afternoon a special bulletin from the Department of Hydrology and Meteorology named Cyclone Arnab and said its effect would reach Nepal from 29 October. That evening the national disaster authority asked for high alert from 29 to 31 October."],
        rec: ["np.gati.dhm-5day-bulletin-2026-10-25", "np.gati.dhm-5day-bulletin-2026-10-26", "np.gati.dhm-special-bulletin-2-cyclone-arnab-2026-10-26", "np.gati.ndrrma-high-alert-cyclone-arnab-2026-10-26"] },
      { id: "level", k: ["अक्टोबर २७", "27 October"], h: ["तह बढ्यो", "The level goes up"], fig: "level",
        p: ["अक्टोबर २७ बिहानको पाँच दिने बुलेटिनले गण्डकी, बागमती र कोशीका उत्तरी हिमाली भेगमा अक्टोबर ३० का लागि तुरुन्त सुरक्षित हुन भन्यो, र अक्टोबर २९ देखि ३१ सम्म देशका धेरैजसो भागमा भारीदेखि अति भारी वर्षा वा हिमपात हुन सक्ने जनायो। अक्टोबर २६ देखि ३१ सम्म हरेक दिन गतिको अभिलेखमा \"गम्भीर\" तहको सूचना लागू थियो।",
          "On the morning of 27 October the five-day bulletin asked people in the northern mountains of Gandaki, Bagmati and Koshi to take action on 30 October, and said heavy to very heavy rain or snow was possible across most of the country from 29 to 31 October. An alert that Gati files as Severe was in force every day from 26 to 31 October."],
        rec: ["np.gati.dhm-5day-bulletin-2026-10-27", "np.gati.ndrrma-high-alert-cyclone-arnab-2026-10-27"] },
      { id: "districts", k: ["अक्टोबर २७, साँझ ६:१०", "27 October, 6:10 PM"], h: ["आकस्मिक बाढीका लागि {D} जिल्लाको नाम", "{D} districts named for flash floods"], fig: "map",
        p: ["त्यही साँझ बाढी पूर्वानुमान महाशाखाले अक्टोबर ३० मा नारायणी, कोशी, बागमती, कमला र तिनाउ जलाधारका नदीमा पानीको सतह उल्लेख्य बढ्न सक्ने जनायो। नेपालका ७७ मध्ये {D} जिल्लाको नाम लियो: {HI} जिल्लामा आकस्मिक बाढीको उच्च जोखिम र {MO} जिल्लामा मध्यम जोखिम।",
          "That evening the flood forecasting division said rivers in the Narayani, Koshi, Bagmati, Kamala and Tinau basins could rise significantly on 30 October. It named {D} of Nepal's 77 districts: {HI} at high risk of flash floods and {MO} at moderate risk."],
        rec: ["np.gati.dhm-ffs-arnab-advisory-2026-10-27"] },
      { id: "rivers", k: ["अक्टोबर २९ देखि ३१", "29 to 31 October"], h: ["वर्षा, अनि चार नदीले सतर्कता तह नाघे", "Rain, then four rivers past the alert level"], fig: "gauges",
        p: ["अक्टोबर २९ मा प्राधिकरणले चक्रवातको असर नेपालमा देखिन थालेको जनायो। अक्टोबर ३१ बिहान पहिरोको सूचनाले पूर्व-पश्चिम र बीपी राजमार्गका खण्डको नाम लियो, र बिहान ११:१० देखि दिउँसो १:०० सम्ममा चार नदीका मापन केन्द्रले सतर्कता तह नाघे। कुनै केन्द्रले खतरा तह नाघेको सूचना आएन।",
          "On 29 October the disaster authority said the cyclone's effects were now felt in Nepal. On the morning of 31 October a landslide notice named sections of the East-West and BP highways, and between 11:10 AM and 1:00 PM four river gauges crossed the alert level. No gauge was reported above the danger level."],
        rec: ["np.gati.ndrrma-high-alert-cyclone-arnab-2026-10-29", "np.gati.dhm-landslide-highways-arnab-2026-10-31", "np.gati.dhm-rivers-warning-level-2026-10-31", "np.gati.dhm-ffs-arnab-advisory-2026-10-31"] },
      { id: "roads", k: ["नोभेम्बर १", "1 November"], h: ["भोलिपल्ट बिहान: {RD} सडक खण्ड", "The morning after: {RD} road sections"], fig: "roads",
        p: ["नोभेम्बर १ मा प्रहरीका सडक सूचनामा {RB} खण्ड पूर्ण अवरुद्ध र {RO} खण्ड एकतर्फी थिए। तीमध्ये गोरखाको आरुघाट–सोती खण्ड चक्रवातअघि नै अवरुद्ध थियो। सूचनाहरूमा पहिरो, लेदो र नदीको बढेको पानी कारणका रूपमा उल्लेख छन्।",
          "On 1 November police road notices listed {RB} sections fully blocked and {RO} with one-way traffic. One of them, Aarughat to Soti in Gorkha, had been blocked since before the cyclone. The notices give landslides, debris and high water among the causes."],
        rec: "roads" },
      { id: "after", k: ["अक्टोबर ३१ देखि नोभेम्बर ३", "31 October to 3 November"], h: ["फेरि सामान्य", "Back to no alert"], fig: "",
        p: ["अक्टोबर ३१ साँझको बुलेटिनले चक्रवातको बाँकी प्रणाली कमजोर हुँदै गएको जनायो। त्यही दिनको बाढी पूर्वानुमानले नोभेम्बर १ देखि प्रमुख नदी सामान्य हुने बतायो। नोभेम्बर २ र ३ का बुलेटिनमा पाँच दिनसम्म देशभर कुनै मौसम सतर्कता थिएन।",
          "On the evening of 31 October the bulletin said the cyclone's remnants were weakening. The flood outlook that day said major rivers would be normal from 1 November. The bulletins of 2 and 3 November listed no weather alert anywhere in Nepal for five days."],
        rec: ["np.gati.dhm-5day-bulletin-2026-10-31", "np.gati.dhm-5day-bulletin-2026-11-02", "np.gati.dhm-5day-bulletin-2026-11-03"] }
    ]
  }];

  let ALL = [], BY = {}, GEO = null, loaded = false;
  /* in force from sent until expiry or the next message of the same chain */
  const span = (a) => { const s = Date.parse(a.sent); let e = Date.parse(a.expires || "") || s + 24 * H; (a.chain || []).forEach((c) => { const cs = Date.parse(c.sent); if (c.id !== a.identifier && cs > s && cs < e) e = cs; }); return [s, e]; };
  const dname = (c) => { const f = GEO && GEO.features.find((x) => (x.id || x.properties.code) === c); return f ? T(f.properties.ne, f.properties.en) : c; };
  const dlabel = (ms) => { const d = new Date(ms + G.tzMs); return [d.getUTCDate(), d.getUTCMonth()]; };

  function facts(S) {
    const t0 = Date.parse(S.from), t1 = t0 + S.days * DAY, off = ALL.filter((a) => a.trust === "Official" && a.hazard !== "earthquake");
    const inwin = off.filter((a) => { const s = Date.parse(a.sent); return s >= t0 && s < t1; });
    const days = []; for (let i = 0; i < S.days; i++) { const d0 = t0 + i * DAY, d1 = d0 + DAY, c = {}; let mx = -1;
      inwin.forEach((a) => { const s = Date.parse(a.sent); if (s >= d0 && s < d1) c[a.hazard] = (c[a.hazard] || 0) + 1; });
      off.forEach((a) => { if (a.hazard === "road") return; const [s, e] = span(a); if (s < d1 && e > d0) mx = Math.max(mx, RK[a.severity] || 0); });
      days.push({ d0, c, n: Object.values(c).reduce((x, y) => x + y, 0), mx }); }
    const o = BY[S.outlook], hi = [], mo = []; ((o && o.areas) || []).forEach((x) => { if (!x.code) return; (/moderate/i.test(x.en) ? mo : hi).push(x.code); });
    const rt = Date.parse(S.roadsAt), seen = {}, roads = [];
    off.forEach((a) => { if (a.hazard !== "road") return; const [s, e] = span(a); if (!(s <= rt && rt < e)) return; const key = (a.chain && a.chain[0] && a.chain[0].id) || a.identifier; if (seen[key]) return; seen[key] = 1; roads.push({ a, blocked: (RK[a.severity] || 0) >= 2 }); });
    roads.sort((x, y) => y.blocked - x.blocked || dname((x.a.districts || [])[0]).localeCompare(dname((y.a.districts || [])[0])));
    return { t0, t1, days, total: inwin.length, hi, mo, roads, rb: roads.filter((r) => r.blocked).length, ro: roads.filter((r) => !r.blocked).length };
  }
  const fill = (s, F) => s.replace(/\{D\}/g, N(F.hi.length + F.mo.length)).replace(/\{HI\}/g, N(F.hi.length)).replace(/\{MO\}/g, N(F.mo.length)).replace(/\{RD\}/g, N(F.roads.length)).replace(/\{RB\}/g, N(F.rb)).replace(/\{RO\}/g, N(F.ro));

  /* ---------- charts (plain SVG, literal colours so a saved picture looks the same) ---------- */
  const tx = (x, y, s, o) => { o = o || {}; return `<text x="${x}" y="${y}" font-size="${o.z || 14}" font-weight="${o.w || 400}" fill="${o.c || INK}" text-anchor="${o.a || "start"}">${E(String(s))}</text>`; };
  const frame = (w, h, title, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" font-family="${FONT}" role="img" aria-label="${E(title)}"><rect width="${w}" height="${h}" fill="#fff"/>${tx(14, 26, title, { z: 16.5, w: 700 })}${body}${tx(14, h - 10, SRC(), { z: 11, c: SL })}</svg>`;
  const legend = (items, y) => { let x = 14, o = ""; items.forEach(([c, l]) => { o += `<rect x="${x}" y="${y - 10}" width="11" height="11" rx="2.5" fill="${c}"${c === "#EEF2F6" ? ' stroke="#C9D3DD"' : ""}/>` + tx(x + 16, y, l, { z: 12.5, c: SL }); x += 16 + String(l).length * (G.lang === "ne" ? 7.4 : 6.9) + 14; }); return o; };
  const dayAxis = (F, x0, bw, gap, y) => F.days.map((d, i) => { const [dd, m] = dlabel(d.d0), first = i === 0 || dd === 1; return tx(x0 + i * (bw + gap) + bw / 2, y, N(dd), { z: 13, a: "middle", w: 600 }) + (first ? tx(x0 + i * (bw + gap) + bw / 2, y + 15, T(MN[m], ME[m]), { z: 11, a: "middle", c: SL }) : ""); }).join("");

  function figPerDay(F) {
    const W = 480, Hh = 300, x0 = 22, bw = 32, gap = 12, base = 228, top = 78, mx = Math.max(1, ...F.days.map((d) => d.n)), u = (base - top) / mx; let b = legend(KIND.map((k) => [k[3], T(k[1], k[2])]), 52);
    F.days.forEach((d, i) => { let y = base; const x = x0 + i * (bw + gap); KIND.forEach((k) => { const v = d.c[k[0]] || 0; if (!v) return; const h = v * u; y -= h; b += `<rect x="${x}" y="${y.toFixed(1)}" width="${bw}" height="${Math.max(1, h - 1.5).toFixed(1)}" rx="3" fill="${k[3]}"/>`; });
      b += d.n ? tx(x + bw / 2, y - 6, N(d.n), { z: 13, w: 700, a: "middle" }) : `<rect x="${x}" y="${base - 2}" width="${bw}" height="2" fill="#C9D3DD"/>`; });
    b += `<rect x="${x0 - 6}" y="${base}" width="${F.days.length * (bw + gap)}" height="1" fill="#C9D3DD"/>` + dayAxis(F, x0, bw, gap, base + 18);
    return frame(W, Hh, T("दिनैपिच्छे आधिकारिक सूचना, किसिम अनुसार", "Official messages each day, by kind"), b);
  }
  function figLevel(F) {
    const W = 480, Hh = 190, x0 = 22, bw = 38, gap = 6, y = 66; let b = "";
    F.days.forEach((d, i) => { const s = d.mx < 0 ? "" : LV[d.mx], c = s && d.mx >= 2 ? G.SEVCOLOR[s] : "#EEF2F6"; b += `<rect x="${x0 + i * (bw + gap)}" y="${y}" width="${bw}" height="44" rx="6" fill="${c}"${c === "#EEF2F6" ? ' stroke="#C9D3DD"' : ""}/>`; });
    b += dayAxis(F, x0, bw, gap, y + 62);
    const used = [...new Set(F.days.filter((d) => d.mx >= 2).map((d) => d.mx))].sort((p, q) => q - p).map((r) => [G.SEVCOLOR[LV[r]], T(G.SEV[LV[r]][0], G.SEV[LV[r]][1])]);
    b += legend(used.concat([["#EEF2F6", T("सामान्य वा कुनै छैन", "Lowest level or none")]]), 46);
    return frame(W, Hh, T("हरेक दिन लागू सबैभन्दा माथिल्लो तह", "Highest level in force each day"), b);
  }
  function figMap(F) {
    const W = 480, Hh = 352, px = (lo) => 10 + ((lo - 80.0) / 8.25) * 460, py = (la) => 62 + ((30.5 - la) / 4.2) * 262; let b = "";
    const ring = (r) => { let o = "", lx = -9, ly = -9; r.forEach((p, i) => { const x = px(p[0]), y = py(p[1]); if (i && Math.abs(x - lx) + Math.abs(y - ly) < 0.7) return; o += (o ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1); lx = x; ly = y; }); return o + "Z"; };
    ((GEO && GEO.features) || []).forEach((f) => { const c = f.id || f.properties.code, g = f.geometry, polys = g.type === "Polygon" ? [g.coordinates] : g.coordinates, col = F.hi.includes(c) ? "#0E7490" : F.mo.includes(c) ? "#7CCBDB" : "#EEF2F6";
      b += `<path d="${polys.map((p) => p.map(ring).join("")).join("")}" fill="${col}" stroke="#fff" stroke-width="0.8"><title>${E(dname(c))}</title></path>`; });
    b += legend([["#0E7490", T(`उच्च जोखिम: ${N(F.hi.length)}`, `High risk: ${F.hi.length}`)], ["#7CCBDB", T(`मध्यम जोखिम: ${N(F.mo.length)}`, `Moderate risk: ${F.mo.length}`)], ["#EEF2F6", T("नाम नपरेको", "Not named")]], 50);
    return frame(W, Hh, T("अक्टोबर ३० का लागि आकस्मिक बाढीको जोखिम भनिएका जिल्ला", "Districts named at flash flood risk for 30 October"), b);
  }
  function figGauges(S) {
    const W = 480, g = S.gauges, Hh = 96 + g.length * 46, x0 = 24, x1 = 456, h0 = 10, h1 = 14, X = (h) => x0 + ((h - h0) / (h1 - h0)) * (x1 - x0); let b = "";
    const clock = (h) => { const hh = Math.floor(h + 1e-6), mm = Math.round((h - hh) * 60), h12 = ((hh + 11) % 12) + 1; return G.lang === "ne" ? `${N(h12)}:${N(String(mm).padStart(2, "0"))}` : `${h12}:${String(mm).padStart(2, "0")} ${hh < 12 ? "AM" : "PM"}`; };
    for (let h = h0; h <= h1; h++) b += `<rect x="${X(h)}" y="52" width="1" height="${g.length * 46 + 4}" fill="#E2E8F0"/>` + tx(X(h), 48, clock(h), { z: 11, a: h === h0 ? "start" : h === h1 ? "end" : "middle", c: SL });
    g.forEach((r, i) => { const y = 74 + i * 46, x = X(r[4]); b += tx(x0, y - 4, T(r[0], r[1]) + " · " + T(r[2], r[3]), { z: 13, w: 600 }) + `<rect x="${x0}" y="${y + 9}" width="${x1 - x0}" height="5" rx="2.5" fill="#EEF2F6"/><rect x="${x}" y="${y + 9}" width="${x1 - x}" height="5" rx="2.5" fill="#F28C1E"/><circle cx="${x}" cy="${y + 11.5}" r="6.5" fill="#F28C1E" stroke="#fff" stroke-width="2"/>` + tx(x - 10, y + 27, clock(r[4]), { z: 11.5, a: "end", c: SL }); });
    return frame(W, Hh, T("अक्टोबर ३१: नदीले सतर्कता तह नाघेको समय", "31 October: when each river crossed the alert level"), b);
  }
  function figRoads(F) {
    const W = 480, n = Math.max(1, F.roads.length), cw = Math.min(56, 452 / n), Hh = 196; let b = legend([["#D93025", T(`पूर्ण अवरुद्ध: ${N(F.rb)}`, `Fully blocked: ${F.rb}`)], ["#F2B21E", T(`एकतर्फी: ${N(F.ro)}`, `One way: ${F.ro}`)]], 50);
    F.roads.forEach((r, i) => { const x = 14 + i * cw; b += `<rect x="${x}" y="70" width="${cw - 8}" height="${cw - 8}" rx="9" fill="${r.blocked ? "#D93025" : "#F2B21E"}"/>` + tx(x + (cw - 8) / 2, 70 + cw + 10, dname((r.a.districts || [])[0]), { z: 11, a: "middle", c: INK }); });
    b += tx(14, 70 + cw + 36, T("हरेक कोठा एउटा सडक खण्ड हो, मुनि जिल्लाको नाम।", "Each square is one road section, with its district below."), { z: 11.5, c: SL });
    return frame(W, Hh, T("नोभेम्बर १: प्रहरीका सडक सूचना", "1 November: police road notices"), b);
  }
  const FIG = { perday: (S, F) => figPerDay(F), level: (S, F) => figLevel(F), map: (S, F) => figMap(F), gauges: (S) => figGauges(S), roads: (S, F) => figRoads(F) };
  const FNOTE = { level: ["सडक सूचना यो चार्टमा गनिएका छैनन्। कुनै सतर्कता छैन भन्ने बुलेटिन सबैभन्दा तल्लो तहमा राखिन्छ।", "Road notices are not counted in this chart. A bulletin that says there is no alert is filed at the lowest level."],
    perday: ["भूकम्पका सूचना गनिएका छैनन्। एउटै सडकको दोहोरिएको सूचना हरेक पटक गनिएको छ।", "Earthquake messages are not counted. A repeated notice for the same road is counted each time."],
    gauges: ["समय जल तथा मौसम विज्ञान विभागको अक्टोबर ३१ को सूचनाबाट। त्यसपछिको तह गतिको अभिलेखमा छैन।", "Times are from the Department of Hydrology and Meteorology's notice of 31 October. Gati's archive has no later levels for these gauges."] };

  /* ---------- save or share a chart as a picture ---------- */
  function picture(svg, name, title) {
    const vb = svg.viewBox.baseVal, c = svg.cloneNode(true), k = 2.5; c.setAttribute("width", vb.width); c.setAttribute("height", vb.height);
    const img = new Image();
    img.onload = () => { const cv = document.createElement("canvas"); cv.width = vb.width * k; cv.height = vb.height * k; const x = cv.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(img, 0, 0, cv.width, cv.height);
      cv.toBlob(async (b) => { if (!b) return; let f = null; try { f = new File([b], name + ".png", { type: "image/png" }); } catch (e) { f = null; }
        if (f && navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], title }); return; } catch (e) { if (e && e.name === "AbortError") return; } }
        const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = name + ".png"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, "image/png"); };
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(c));
  }

  const recRow = (a) => { const i = a.info[G.lang] || a.info.ne; return `<li><span class="xdot" style="--c:${G.SEVCOLOR[a.severity] || G.SEVCOLOR.Unknown}" aria-hidden="true"></span><div><a href="${R}alerts/${E(a.identifier)}/"><b>${E(G.headline(a, i))}</b></a><span>${E(G.agencyOf(a))} · ${G.npt(a.sent)}</span></div></li>`; };

  function story(S) {
    const el = $("dstory"); if (!el) return;
    if (!loaded) { el.innerHTML = `<div class="na">${T("लोड हुँदै…", "Loading…")}</div>`; return; }
    if (!ALL.length) { el.innerHTML = `<div class="na">${T("अभिलेख अहिले खुलेन। केही बेरमा फेरि हेर्नुहोस्।", "The archive could not be loaded just now. Try again in a little while.")}</div>`; return; }
    const F = facts(S), base = location.href.split("#")[0];
    el.innerHTML = `<div class="xstat"><div><b>${N(F.total)}</b><span>${T("दस दिनमा आधिकारिक सूचना", "official messages in ten days")}</span></div><div><b>${N(F.hi.length + F.mo.length)}</b><span>${T("बाढी पूर्वानुमानमा नाम परेका जिल्ला", "districts named in the flood outlook")}</span></div><div><b>${N(F.roads.length)}</b><span>${T("नोभेम्बर १ का सडक सूचना", "road notices on 1 November")}</span></div></div>
      <p class="meta" style="margin:0 0 14px">${T("यहाँका सबै कुरा ती दस दिनमा गतिले प्रसारण गरेका आधिकारिक सूचनाबाट लिइएका हुन्। गतिको अभिलेखमा वर्षाको मात्रा र क्षतिको विवरण छैन, त्यसैले यो कथाले ती दिँदैन।", "Everything here comes from the official messages Gati relayed in those ten days. Gati's archive has no rainfall totals and no damage or casualty figures, so this story gives none.")}</p>
      <nav class="xtoc" aria-label="${T("अध्याय", "Chapters")}">${S.ch.map((c, i) => `<a href="#${c.id}">${N(i + 1)}. ${E(fill(T(c.h[0], c.h[1]), F))}</a>`).join("")}</nav>
      ${S.ch.map((c) => { const recs = c.rec === "roads" ? F.roads.map((r) => r.a) : c.rec.map((id) => BY[id]).filter(Boolean), note = FNOTE[c.fig];
        return `<section class="xch" id="${c.id}"><span class="xchk">${T(c.k[0], c.k[1])}</span><h2>${E(fill(T(c.h[0], c.h[1]), F))}</h2><p>${E(fill(T(c.p[0], c.p[1]), F))}</p>
        ${c.fig ? `<figure class="xfig" data-fig="${c.fig}">${FIG[c.fig](S, F)}</figure>${note ? `<p class="meta" style="margin:0 0 10px">${T(note[0], note[1])}</p>` : ""}
        <div class="xfact"><button type="button" class="xbtn" data-lnk="${c.id}">${T("यो चार्ट सेयर गर्नुहोस्", "Share this chart")}</button><button type="button" class="xbtn" data-pic="${c.id}">${T("तस्बिर बचत गर्नुहोस्", "Save as picture")}</button></div>` : ""}
        ${recs.length ? `<details class="xrecs"><summary>${T(`यो अध्यायका सूचना (${N(recs.length)})`, `The messages behind this chapter (${recs.length})`)}</summary><ul class="xlist">${recs.map(recRow).join("")}</ul></details>` : ""}</section>`; }).join("")}
      <section class="card"><h2 style="margin-top:0">${T("आफैँ हेर्नुहोस्", "See it for yourself")}</h2><p>${T("समय घुमाएर यी दस दिन घण्टा-घण्टामा हेर्न सकिन्छ: कुन बेला कुन जिल्लामा के लागू थियो।", "The time slider replays these ten days hour by hour: what was in force, where and when.")}</p>
      <div class="xfact"><a class="xbtn go" href="${R}replay/?e=arnab">${T("समय घुमाउनुहोस्", "Open the time slider")}</a><a class="xbtn" href="${R}data-stories/">${T("सबै डेटा कथा", "All data stories")}</a></div></section>`;
    el.querySelectorAll("[data-lnk]").forEach((b) => (b.onclick = () => { const c = S.ch.find((x) => x.id === b.dataset.lnk); G.share({ url: base + "#" + c.id, title: T(S.ne, S.en), text: fill(T(c.h[0], c.h[1]), F) + " · " + T(S.ne, S.en) }); }));
    el.querySelectorAll("[data-pic]").forEach((b) => (b.onclick = () => { const sec = $(b.dataset.pic), svg = sec && sec.querySelector("svg"); if (svg) picture(svg, "gati-" + S.id + "-" + b.dataset.pic + "-" + G.lang, T(S.ne, S.en)); }));
    if (location.hash && !story.jumped) { story.jumped = 1; const t = $(location.hash.slice(1)); if (t) setTimeout(() => t.scrollIntoView(), 60); }
  }
  function list() {
    const el = $("dslist"); if (!el) return;
    el.innerHTML = STORIES.map((S) => { const F = loaded && ALL.length ? facts(S) : null, a = dlabel(Date.parse(S.from)), z = dlabel(Date.parse(S.from) + (S.days - 1) * DAY);
      return `<a class="xdsc" href="${R}data-stories/${S.id}/"><span class="xchk" style="display:inline-block;padding:2px 10px;border-radius:999px;background:var(--surface2);font-size:.8rem;font-weight:700;color:var(--slate)">${T(`${MN[a[1]]} ${N(a[0])} देखि ${MN[z[1]]} ${N(z[0])}, २०२६`, `${a[0]} ${ME[a[1]]} to ${z[0]} ${ME[z[1]]} 2026`)}</span><h2>${T(S.ne, S.en)}</h2><p>${T(S.sne, S.sen)}</p>
      ${F ? `<div class="xdsn"><div><b>${N(F.total)}</b><span>${T("आधिकारिक सूचना", "official messages")}</span></div><div><b>${N(F.hi.length + F.mo.length)}</b><span>${T("जिल्लाको नाम", "districts named")}</span></div><div><b>${N(S.ch.filter((c) => c.fig).length)}</b><span>${T("चार्ट", "charts")}</span></div></div>` : ""}</a>`; }).join("")
      + `<p class="meta" style="grid-column:1/-1">${T("डेटा कथा गतिले प्रसारण गरेका आधिकारिक सूचनाबाट मात्र बन्छन्। थप कथा थपिँदै जानेछन्।", "Data stories are built only from the official messages Gati relayed. More stories will be added.")}</p>`;
  }
  const S0 = ($("dstory") && STORIES.find((s) => s.id === $("dstory").dataset.story)) || null;
  const draw = () => { if (S0) story(S0); list(); };
  draw();
  Promise.all([G.json("data/alerts.json").catch(() => null), G.json("data/districts.geojson").catch(() => null)]).then(([al, geo]) => { ALL = (al && al.alerts) || []; ALL.forEach((a) => (BY[a.identifier] = a)); GEO = geo; loaded = true; draw(); });
  G.onLang(draw);
})();
