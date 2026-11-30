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
    c.fillStyle = "#fff"; c.textBaseline = "alphabetic"; c.font = F(800, 44); c.fillText(T("गति", "GATI"), P + 128, P + 52);
    c.fillStyle = "#9FB3C8"; c.font = F(500, 26); c.fillText(T("सही सूचना, सही समयमा ।", "The right alert, right on time."), P + 128, P + 92);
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
  /* the same notice drawn as the banner itself: the 3D view on the left, the notice on the right, in the page's theme */
  G.alertBanner = async (a, o) => {
    const i = a.info[G.lang] || a.info.ne || a.info.en, W = 1600, H = 900, cv = document.createElement("canvas"); cv.width = W; cv.height = H; const c = cv.getContext("2d");
    try { await document.fonts.ready; } catch (e) {}
    const dark = document.documentElement.dataset.theme === "dark", F = (w, s) => `${w} ${s}px Inter, Mukta, sans-serif`, sev = G.SEVCOLOR[a.severity] || "#F28C1E", mark = await img(G.root + "assets/img/brand/mark-512.png");
    const ink = dark ? "#F3F6FA" : "#231F1C", sub = dark ? "#A9B8C8" : "#6B625C", lineC = dark ? "rgba(255,255,255,.16)" : "rgba(35,31,28,.12)", panel = dark ? "rgba(255,255,255,.06)" : "#fff";
    c.fillStyle = dark ? "#0B1424" : "#FBF7F4"; c.fillRect(0, 0, W, H);
    /* the card */
    const X = 36, Y = 36, CW = W - 72, CH = H - 150; c.save(); rr(c, X, Y, CW, CH, 34); c.clip(); const g = c.createLinearGradient(X, Y, X + CW, Y + CH); g.addColorStop(0, dark ? "#1A2A3D" : "#FFF1E3"); g.addColorStop(0.5, dark ? "#111E30" : "#FFFDFB"); c.fillStyle = g; c.fillRect(X, Y, CW, CH); c.fillStyle = sev; c.fillRect(X, Y, 14, CH); c.restore();
    /* the view */
    const VX = X + 50, VY = Y + 36, VW = 700, VH = CH - 72; c.save(); rr(c, VX, VY, VW, VH, 22); c.clip();
    if (o.view) { const s = Math.max(VW / o.view.width, VH / o.view.height), dw = o.view.width * s, dh = o.view.height * s; c.drawImage(o.view, VX + (VW - dw) / 2, VY + (VH - dh) / 2, dw, dh); } else { c.fillStyle = dark ? "#172029" : "#D8C49C"; c.fillRect(VX, VY, VW, VH); }
    c.restore();
    const hd = String(i.headline || ""), k = hd.indexOf(":"), place = k > 0 ? hd.slice(0, k).trim() : hd, rest = k > 0 ? hd.slice(k + 1).trim() : "", spot = place.split(/[,،]/).pop().trim();
    /* the pin with the Gati mark, as on the page */
    { c.font = F(800, 26); const tw = c.measureText(spot).width, pw = tw + 86, px = VX + VW / 2 - pw / 2, py = VY + VH * 0.42; c.fillStyle = "#E2362B"; c.fillRect(VX + VW / 2 - 2, py + 50, 4, 26); c.fillStyle = "#fff"; rr(c, px, py, pw, 52, 26); c.fill(); c.strokeStyle = "#E2362B"; c.lineWidth = 3; c.stroke();
      if (mark) { c.save(); c.beginPath(); c.arc(px + 27, py + 26, 21, 0, 7); c.clip(); c.drawImage(mark, px + 6, py + 5, 42, 42); c.restore(); } c.fillStyle = "#14202B"; c.fillText(spot, px + 60, py + 35); }
    /* the notice */
    const TX = VX + VW + 48, TW = X + CW - 44 - TX; let y = VY + 36;
    c.font = F(800, 22); c.fillStyle = "#B3261E"; const tag = a._ongoing ? T("आज लागू", "IN FORCE TODAY") : T("ताजा चेतावनी", "BREAKING"); c.fillText(tag, TX, y); let x = TX + c.measureText(tag).width + 18;
    const chip = (txt, bg, fg, st) => { c.font = F(700, 22); const w = c.measureText(txt).width + 34; rr(c, x, y - 28, w, 40, 20); if (bg) { c.fillStyle = bg; c.fill(); } if (st) { c.strokeStyle = st; c.lineWidth = 1.5; c.stroke(); } c.fillStyle = fg; c.fillText(txt, x + 17, y); x += w + 10; };
    chip("◆ " + T(...(G.SEV[a.severity] || G.SEV.Unknown)), sev, "#14202B"); if (o.win && x + 250 < TX + TW) chip(T("समय तोकिएको सडक बन्द", "Timed road closure"), panel, ink, lineC);
    y += 78; c.fillStyle = ink; c.font = F(800, 58); y = wrap(c, place, TX, y, TW, 64, 2); c.fillStyle = sub; c.font = F(500, 28); y = wrap(c, rest, TX, y - 6, TW, 38, 3);
    if (o.win) { const d = new Date(Date.now() + G.tzMs), nowM = d.getUTCHours() * 60 + d.getUTCMinutes(), inside = nowM >= o.win.s && nowM < o.win.e;
      y += 26; c.fillStyle = inside ? sev : "#16a34a"; c.beginPath(); c.arc(TX + 11, y - 9, 11, 0, 7); c.fill(); c.fillStyle = ink; c.font = F(800, 28); c.fillText(inside ? T(`अहिले बाटो बन्द छ · ${o.to} बजे खुल्छ`, `Road is closed now · opens at ${o.to}`) : nowM < o.win.s ? T(`अहिले बाटो खुला छ · ${o.from} बजे बन्द हुन्छ`, `Road is open now · closes at ${o.from}`) : T(`अहिले बाटो खुला छ · भोलि ${o.from} बजे फेरि बन्द`, `Road is open now · closes again at ${o.from} tomorrow`), TX + 34, y);
      y += 52; c.font = F(800, 22); c.textAlign = "center"; c.fillText(`${o.from}–${o.to}`, TX + TW * (o.win.s + o.win.e) / 2880, y); c.textAlign = "left"; y += 14;
      c.fillStyle = lineC; rr(c, TX, y, TW, 18, 9); c.fill(); c.fillStyle = sev; rr(c, TX + TW * o.win.s / 1440, y, TW * (o.win.e - o.win.s) / 1440, 18, 9); c.fill(); c.fillStyle = ink; c.fillRect(TX + TW * nowM / 1440 - 2, y - 6, 4, 30);
      c.fillStyle = sub; c.font = F(500, 18); ["12 AM", "6 AM", "12 PM", "6 PM"].forEach((t, q) => c.fillText(G.lang === "ne" ? G.num(String(q * 6)) + ":००" : t, TX + TW * q / 4, y + 46)); y += 66; }
    if (i.instruction) { y += 14; c.font = F(500, 24); const h0 = 150; c.fillStyle = panel; rr(c, TX, y, TW, h0, 20); c.fill(); c.strokeStyle = lineC; c.lineWidth = 1.5; c.stroke(); c.fillStyle = ink; c.font = F(800, 24); c.fillText(T("के गर्ने:", "What to do:"), TX + 22, y + 42); c.font = F(500, 24); wrap(c, i.instruction, TX + 22, y + 78, TW - 44, 32, 2); y += h0; }
    const src = (i.params && i.params["gati:sourceTime"]) || a.sent; y += 44; c.font = F(700, 24); c.fillStyle = ink; const off = T(...(G.TRUST[a.trust] || ["", a.trust]).slice(0, 2)), ow = c.measureText(off).width + 40; rr(c, TX, y - 30, ow, 42, 21); c.strokeStyle = ink; c.lineWidth = 2; c.stroke(); c.fillText(off, TX + 20, y); c.fillStyle = sub; c.font = F(500, 24); c.fillText(`${G.agencyOf(a)} · ${G.npt(src)}`, TX + ow + 14, y);
    /* foot: the Gati mark and what it means */
    if (mark) { c.save(); rr(c, X + 8, H - 96, 64, 64, 16); c.clip(); c.drawImage(mark, X + 8, H - 96, 64, 64); c.restore(); }
    c.fillStyle = ink; c.font = F(800, 30); const bn = T("गति", "GATI"); c.fillText(bn, X + 90, H - 62); const bw = c.measureText(bn).width; c.fillStyle = sub; c.font = F(600, 22); c.fillText(T("सही सूचना, सही समयमा ।", "The right alert, right on time."), X + 90 + bw + 14, H - 64); c.fillStyle = "#B3261E"; c.font = F(700, 22); c.fillText("gatialerts.com", X + 90, H - 32);
    c.fillStyle = sub; c.font = F(500, 22); c.textAlign = "right"; c.fillText(T("गतिले चेतावनी जारी गर्दैन; आधिकारिक सूचना फैलाउँछ।", "Gati does not issue warnings; it relays official notices."), W - X - 8, H - 62); c.fillText(T("दृश्य: वास्तविक सडक रेखा र उचाइ; पहिरो चित्रण मात्र।", "View: real road line and heights; the landslide is an illustration."), W - X - 8, H - 32); c.textAlign = "left";
    return new Promise((ok) => cv.toBlob((b) => ok(b), "image/png"));
  };
  /* share the picture where the device can, otherwise save it */
  G.alertCardShare = async (a, o) => { const b = o && o.view ? await G.alertBanner(a, o) : await G.alertCard(a, o); if (!b) return "fail"; const f = new File([b], "gati-" + a.identifier.replace(/[^\w-]+/g, "-").slice(-60) + ".png", { type: "image/png" }), i = a.info[G.lang] || a.info.ne, url = new URL(G.root + "alerts/" + a.identifier + "/", location.href).href, txt = `${i.headline}\n${T("स्रोत", "Source")}: ${G.agencyOf(a)}\n${url}\n\n${T("गति", "Gati")} · ${T("सही सूचना, सही समयमा ।", "The right alert, right on time.")}\nhttps://gatialerts.com/`;   /* the words sent with the picture: the notice, its source and page, then Gati and its address */
    try { if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: i.headline, text: txt }); return "shared"; } } catch (e) { if (e && e.name === "AbortError") return "cancel"; }
    let copied = false; try { await navigator.clipboard.writeText(txt); copied = true; } catch (e) { /* the picture is still saved */ }
    const u = URL.createObjectURL(b), l = document.createElement("a"); l.href = u; l.download = f.name; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); return copied ? "saved+link" : "saved"; };
})();
