/* A picture of one official notice to share: the notice's own words, its agency and time, under the Gati mark.
   The mark says Gati relayed it; the card names the agency that issued it and says Gati does not issue warnings.
   Drawn on a canvas in the browser; nothing is uploaded. */
(function () {
  const G = window.Gati; if (!G) return;
  const T = (ne, en) => (G.lang === "ne" ? ne : en);
  const img = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  const wrap = (c, text, x, y, maxW, lh, maxLines) => { const words = String(text || "").split(/\s+/); let line = "", n = 0;
    for (let k = 0; k < words.length; k++) { const t = line ? line + " " + words[k] : words[k];
      if (c.measureText(t).width > maxW && line) { n++; if (n === maxLines) { c.fillText(line.replace(/.{0,2}$/, "…"), x, y); return y + lh; } c.fillText(line, x, y); y += lh; line = words[k]; } else line = t; }
    if (line) { c.fillText(line, x, y); y += lh; } return y; };
  const rr = (c, x, y, w, h, r) => { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); };
  /* a: the alert; o: { win: {s,e} minutes or null, from, to (clock words), held } */
  G.alertCard = async (a, o) => {
    o = o || {}; const i = a.info[G.lang] || a.info.ne || a.info.en, W = 1080, H = 1350, P = 72, cv = document.createElement("canvas"); cv.width = W; cv.height = H; const c = cv.getContext("2d");
    try { await document.fonts.ready; } catch (e) {}
    const F = (w, s) => `${w} ${s}px Inter, Mukta, sans-serif`, sev = G.SEVCOLOR[a.severity] || "#F28C1E", mark = await img(G.root + "assets/img/brand/mark-512.png");
    const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, "#0B1424"); g.addColorStop(1, "#16304A"); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = sev; c.fillRect(0, 0, 18, H);
    if (mark) { c.save(); rr(c, P, P, 104, 104, 26); c.clip(); c.drawImage(mark, P, P, 104, 104); c.restore(); }
    c.fillStyle = "#fff"; c.textBaseline = "alphabetic"; c.font = F(800, 44); c.fillText(T("गति सूचना", "GATI ALERTS"), P + 128, P + 52);
    c.fillStyle = "#9FB3C8"; c.font = F(500, 26); c.fillText(T("आधिकारिक सूचना, गतिले फैलाएको", "An official notice, relayed by Gati"), P + 128, P + 92);
    let y = P + 190;
    const chip = (txt, bg, fg, x) => { c.font = F(800, 28); const w = c.measureText(txt).width + 44; c.fillStyle = bg; rr(c, x, y - 40, w, 56, 28); c.fill(); c.fillStyle = fg; c.fillText(txt, x + 22, y - 2); return x + w + 14; };
    let x = chip(a._ongoing ? T("आज लागू", "IN FORCE TODAY") : T("ताजा चेतावनी", "BREAKING"), "#fff", "#B3261E", P); chip(T(...(G.SEV[a.severity] || G.SEV.Unknown)), sev, "#14202B", x);
    const hd = String(i.headline || ""), k = hd.indexOf(":"), place = k > 0 ? hd.slice(0, k).trim() : hd, rest = k > 0 ? hd.slice(k + 1).trim() : "";
    y += 96; c.fillStyle = "#fff"; c.font = F(800, 76); y = wrap(c, place, P, y, W - 2 * P, 86, 2);
    if (rest) { c.fillStyle = "#D7E1EC"; c.font = F(500, 40); y = wrap(c, rest, P, y + 6, W - 2 * P, 54, 4); }
    if (o.win) { y += 40; const bx = P, bw = W - 2 * P; c.fillStyle = "rgba(255,255,255,.16)"; rr(c, bx, y, bw, 26, 13); c.fill(); c.fillStyle = sev; rr(c, bx + bw * o.win.s / 1440, y, bw * (o.win.e - o.win.s) / 1440, 26, 13); c.fill();
      c.fillStyle = "#fff"; c.font = F(800, 34); c.fillText(T(`हरेक दिन ${o.from}–${o.to} बन्द`, `Closed every day ${o.from}–${o.to}`), P, y + 82); c.fillStyle = "#9FB3C8"; c.font = F(500, 26); c.fillText(T("अन्य समयमा खुला रहने अपेक्षा", "Expected open at other hours"), P, y + 122); y += 150; }
    if (i.instruction) { y += 26; c.font = F(500, 34); const top = y; c.fillStyle = "rgba(255,255,255,.08)"; rr(c, P, top, W - 2 * P, 250, 28); c.fill(); c.fillStyle = "#fff"; c.font = F(800, 32); c.fillText(T("के गर्ने", "What to do"), P + 30, top + 54); c.font = F(500, 32); c.fillStyle = "#E6EDF5"; wrap(c, i.instruction, P + 30, top + 104, W - 2 * P - 60, 44, 3); y = top + 250; }
    const src = (i.params && i.params["gati:sourceTime"]) || a.sent; c.fillStyle = "#fff"; c.font = F(800, 32); c.fillText(`${T("स्रोत", "Source")}: ${G.agencyOf(a)}`, P, H - 190); c.fillStyle = "#9FB3C8"; c.font = F(500, 28); c.fillText(`${T(...(G.TRUST[a.trust] || ["", a.trust]).slice(0, 2))} · ${G.npt(src)}`, P, H - 146);
    c.fillStyle = "rgba(255,255,255,.18)"; c.fillRect(P, H - 112, W - 2 * P, 2);
    c.fillStyle = "#fff"; c.font = F(800, 30); c.fillText("gatialerts.com", P, H - 62); c.fillStyle = "#9FB3C8"; c.font = F(500, 24); c.textAlign = "right"; c.fillText(T("गतिले चेतावनी जारी गर्दैन; आधिकारिक सूचना फैलाउँछ।", "Gati does not issue warnings; it relays official notices."), W - P, H - 62); c.textAlign = "left";
    return new Promise((ok) => cv.toBlob((b) => ok(b), "image/png"));
  };
  /* share the picture where the device can, otherwise save it */
  G.alertCardShare = async (a, o) => { const b = await G.alertCard(a, o); if (!b) return "fail"; const f = new File([b], "gati-" + a.identifier.replace(/[^\w-]+/g, "-").slice(-60) + ".png", { type: "image/png" }), i = a.info[G.lang] || a.info.ne, url = new URL(G.root + "alerts/" + a.identifier + "/", location.href).href;
    try { if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: i.headline, text: `${i.headline} ${T("स्रोत", "Source")}: ${G.agencyOf(a)}. ${url}` }); return "shared"; } } catch (e) { if (e && e.name === "AbortError") return "cancel"; }
    const u = URL.createObjectURL(b), l = document.createElement("a"); l.href = u; l.download = f.name; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); return "saved"; };
})();
