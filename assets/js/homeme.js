/* Home: "My place today". The verdict for the saved district, worded per official sources (the same verdict as
   Am I affected, from assets/js/affectcore.js), with the calls a person needs first. With no district saved it asks
   for one. The district is the one kept on this device; nothing is sent anywhere. */
(function () {
  const G = window.Gati, main = document.querySelector("main.homev3"), at = document.getElementById("hstat"); if (!G || !main || !at || !G.affect) return;
  const T = (ne, en) => (G.lang === "ne" ? ne : en), E = G.esc, N = (v) => G.num(String(v)), R = G.root;
  const box = document.createElement("section"); box.id = "hme"; box.className = "hme afhero"; box.setAttribute("aria-live", "polite"); at.after(box);
  const VICON = ['<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>', '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>', '<path d="M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>', '<path d="M12 3L2 20h20z"/><path d="M12 10v5M12 17.5v.5"/>'];
  const ring = (i) => `<div class="afring" aria-hidden="true"><svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${i}</svg></div>`;
  const calls = `<a class="afcall key" href="tel:1234">☎ ${T("१२३४ विपद्", "1234 Disaster")}</a><a class="afcall" href="tel:100">☎ ${T("१०० प्रहरी", "100 Police")}</a>`;
  const pick = () => G.district.open(draw);
  const HEAD = () => `<div class="hmehd"><h2>${T("के म प्रभावित छु?", "Am I affected?")}</h2><p>${T("हजुरको जिल्लाका लागि आधिकारिक निकायले अहिले के भनेका छन्।", "What official agencies say for your district, right now.")}</p></div>`;
  function draw() {
    const code = G.district.get();
    if (!code) {
      box.style.setProperty("--vc", "#0F7C86");
      box.innerHTML = HEAD() + `<div class="afhmain">${ring('<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.6"/>')}<div><p class="afk">${T("मेरो ठाउँ, आज", "My place, today")}</p><p class="afv"><b>${T("आफ्नो जिल्ला छान्नुहोस्", "Choose your district")}</b></p>
        <p class="afvsub">${T("त्यसपछि यहाँ हजुरको जिल्लाका लागि आधिकारिक निकायले के भनेका छन्, त्यही देखिन्छ। जिल्ला यही उपकरणमा मात्र रहन्छ।", "This card then shows what official agencies say for your district. The district stays on this device only.")}</p></div></div>
        <div class="afhact"><button type="button" class="afcall key" id="hmepick">📍 ${T("जिल्ला छान्नुहोस्", "Choose district")}</button>${calls}</div>`;
      box.querySelector("#hmepick").onclick = pick; return;
    }
    G.affect.load().then((d) => {
      const v = G.affect.verdict([code], d, 0), f = d.DG && d.DG.features.find((x) => x.id === code), nm = f ? T(f.properties.ne, f.properties.en) : code, V = G.affect.LV[v.lv];
      const calm = (a) => v.b5 && a.identifier === v.b5.id && !v.wx.length, loud = v.alerts.filter((a) => !calm(a)), worst = ["red", "orange", "yellow"].find((k) => v.wx.some((x) => x.level === k));
      const WLN = { yellow: ["पहेँलो", "Yellow", "#d4a100"], orange: ["सुन्तले", "Orange", "#f28c1e"], red: ["रातो", "Red", "#dc2626"] };
      const lead = [T(`गतिमा अहिले ${nm} लाई नाम लिएको कुनै चालु आधिकारिक चेतावनी छैन। यसको अर्थ खतरा छैन भन्ने होइन।`, `No active official alert in Gati names ${nm} right now. This is not an all clear.`),
        T("आधिकारिक निकायले यहाँका मानिसलाई अद्यावधिक रहन भनेका छन्।", "Official agencies ask people here to stay updated."), T("आधिकारिक निकायले यहाँका मानिसलाई तयार रहन भनेका छन्।", "Official agencies ask people here to be prepared."), T("आधिकारिक निकायले यहाँका मानिसलाई तुरुन्तै कदम चाल्न भनेका छन्।", "Official agencies ask people here to act now.")][v.lv];
      const fact = (col, big, small, href) => `<li><a href="${href}" style="--c:${col}"><i></i><b>${big}</b><span>${small}</span></a></li>`, to = `${R}affected/#d=${encodeURIComponent(code)}`;
      box.style.setProperty("--vc", V.c);
      box.innerHTML = HEAD() + `<div class="afhtop"><p class="afwhere"><span aria-hidden="true">📍</span> ${E(nm)} · ${T("आज", "today")}</p><button type="button" class="afbtn" id="hmepick">${T("जिल्ला बदल्नुहोस्", "Change district")}</button></div>
        <div class="afhmain">${ring(VICON[v.lv])}<div><p class="afk">${T("आधिकारिक स्रोतअनुसार", "Per official sources")}</p><p class="afv"><b>${E(T(V.ne, V.en))}</b></p><p class="afvsub">${E(lead)}</p></div></div>
        <ul class="affacts">${fact(loud.length ? V.c : "#5f6670", N(loud.length), T("चालु आधिकारिक सूचना", loud.length === 1 ? "active official notice" : "active official notices"), to + "")}${v.b5 ? fact(worst ? WLN[worst][2] : "#16a34a", worst ? T(WLN[worst][0], WLN[worst][1]) : T("हरियो", "Green"), T("DHM मौसम चेतावनी, ५ दिन", "DHM weather warning, 5 days"), to) : ""}</ul>
        <div class="afhact"><a class="afcall key" href="${to}">${T("मेरो जिल्लाको सबै कुरा", "Everything for my district")} →</a>${calls}</div>
        <p class="meta afhnote">${T("यो गतिको आफ्नै निर्णय होइन; आधिकारिक निकायका सूचनामा आधारित।", "This is not Gati's own judgement; it is based on notices from official agencies.")}${d.AL ? " " + T("डेटा", "Data") + " " + G.npt(d.AL.generated) : ""}</p>`;
      box.querySelector("#hmepick").onclick = pick;
    }).catch(() => { box.hidden = true; });
  }
  draw(); G.onLang(draw); addEventListener("gati:district", draw);
})();
