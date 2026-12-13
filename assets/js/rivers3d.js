/* River levels page: the 3D terrain view. Loaded only when a visitor asks for it (rivers.js).
   The land is drawn from open elevation data (Terrain Tiles on AWS Open Data), so the Tarai, the hills and the Himalaya
   show as they stand; the rivers and DHM's gauges sit on top. The readings are the same ones as on the cards below.
   The height is stretched so the relief reads on a small screen; this is said on the page. */
(function () {
  "use strict";
  const G = window.Gati; if (!G) return;
  const T = (ne, en) => (G.lang === "ne" ? ne : en), N = (v) => G.num(String(v)), E = G.esc, R = G.root;
  const DEM = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png", EXAG = 1.6;
  const PEAKS = [["सगरमाथा", "Sagarmatha (Everest)", 86.925, 27.988, "8848.86"], ["कञ्चनजङ्घा", "Kanchenjunga", 88.147, 27.703, "8586"], ["धौलागिरि", "Dhaulagiri", 83.493, 28.698, "8167"], ["मनास्लु", "Manaslu", 84.56, 28.55, "8163"]];
  let lib = null, map = null;
  const load = () => lib || (lib = new Promise((ok, no) => { const c = document.createElement("link"); c.rel = "stylesheet"; c.href = R + "assets/vendor/maplibre/maplibre-gl.css"; document.head.appendChild(c);
    const s = document.createElement("script"); s.src = R + "assets/vendor/maplibre/maplibre-gl.js"; s.onload = () => (window.maplibregl ? ok(window.maplibregl) : no()); s.onerror = no; document.head.appendChild(s); }).catch((e) => { lib = null; throw e; }));
  const mk = (cls, html) => { const d = document.createElement("div"); d.className = cls; d.innerHTML = html; return d; };
  /* X: { gs: gauges west to east, geo: river lines, dg: districts, st: state(g), col: colour(g) } */
  G.river3d = function (box, X) { if (map) { try { map.remove(); } catch (e) {} map = null; }
    box.innerHTML = `<p class="rvwait">${T("थ्रीडी नक्सा खुल्दै छ…", "Opening the 3D map…")}</p>`;
    return load().then((ML) => { box.innerHTML = `<div class="rv3map"></div><p class="rv3info" aria-live="polite">${T("केन्द्रको अङ्क थिच्नुहोस्: त्यहाँ पुगिन्छ र पछिल्लो सतह देखिन्छ।", "Tap a gauge number to fly there and see its last level.")}</p>`;
      const el = box.firstChild, info = box.lastChild, dem = { type: "raster-dem", tiles: [DEM], encoding: "terrarium", tileSize: 256, maxzoom: 12 };
      map = new ML.Map({ container: el, bounds: [[80.0, 26.2], [88.3, 29.6]], fitBoundsOptions: { padding: innerWidth < 560 ? 4 : 24 }, pitch: innerWidth < 560 ? 45 : 52, bearing: 0, maxPitch: 78, minZoom: 4.2, maxZoom: 12.5, maxBounds: [[76.5, 23.5], [92, 33.5]], cooperativeGestures: true, attributionControl: false,
        style: { version: 8, sources: { dem, shade: dem, nepal: { type: "geojson", data: X.dg || { type: "FeatureCollection", features: [] } }, rivers: { type: "geojson", data: X.geo || { type: "FeatureCollection", features: [] } } },
          sky: { "sky-color": "#9cc7ee", "horizon-color": "#eaf2f8", "fog-color": "#eaf2f8", "sky-horizon-blend": 0.6, "horizon-fog-blend": 0.6, "fog-ground-blend": 0.25 },
          terrain: { source: "dem", exaggeration: EXAG },
          layers: [{ id: "bg", type: "background", paint: { "background-color": "#dfe7e2" } },
            { id: "relief", type: "color-relief", source: "dem", paint: { "color-relief-color": ["interpolate", ["linear"], ["elevation"], 0, "#bcd9a8", 300, "#cfe0ad", 1200, "#e3dcae", 2500, "#d2b98e", 4000, "#b9a48f", 5000, "#c9c7c6", 5600, "#f1f4f7", 8900, "#ffffff"] } },
            { id: "shade", type: "hillshade", source: "shade", paint: { "hillshade-exaggeration": 0.45, "hillshade-shadow-color": "#3d3528", "hillshade-highlight-color": "#ffffff" } },
            { id: "districts", type: "line", source: "nepal", paint: { "line-color": "#ffffff", "line-width": 0.7, "line-opacity": 0.55 } },
            { id: "rv-case", type: "line", source: "rivers", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#ffffff", "line-width": ["interpolate", ["linear"], ["zoom"], 5, 3.5, 11, 9], "line-opacity": 0.9 } },
            { id: "rv", type: "line", source: "rivers", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#1f6fd1", "line-width": ["interpolate", ["linear"], ["zoom"], 5, 1.8, 11, 5] } }] } });
      map.addControl(new ML.NavigationControl({ visualizePitch: true }), "top-right");
      map.addControl(new ML.AttributionControl({ compact: true, customAttribution: `${T("उचाइ", "Elevation")}: <a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noopener">Terrain Tiles</a> (Mapzen, AWS Open Data; SRTM, ASTER, ETOPO1) · ${T("पठन", "Readings")}: ${T("जल तथा मौसम विज्ञान विभाग", "Dept. of Hydrology and Meteorology")}` }));
      if (innerWidth < 560) { const at = el.querySelector(".maplibregl-ctrl-attrib"); if (at) at.classList.remove("maplibregl-compact-show"); at && at.removeAttribute("open"); }
      const say = (g, i) => { const st = X.st(g); info.innerHTML = `<b class="rvno" style="background:${X.col(g)}">${N(i + 1)}</b> <b>${E(T(g.ne, g.en))}</b>: ${N(g.level)} ${T("मि", "m")} · ${T("सतर्कता", "warning")} ${N(g.warning)} ${T("मि", "m")}${g.danger ? ` · ${T("खतरा", "danger")} ${N(g.danger)} ${T("मि", "m")}` : ""} · <span style="color:${X.col(g)};font-weight:800">${E(X.label(st))}</span> · <a href="#rvg${i + 1}">${T("कार्ड हेर्नुहोस्", "See its card")} ↓</a>`; };
      X.gs.forEach((g, i) => { const d = mk("rv3pin", `<button type="button" style="background:${X.col(g)}" aria-label="${E(T(g.ne, g.en))}"><span>${N(i + 1)}</span></button>`);
        d.addEventListener("click", () => { say(g, i); map.flyTo({ center: [g.ll[1], g.ll[0]], zoom: 9.6, pitch: 66, bearing: -12, duration: 2600, essential: false }); });
        new ML.Marker({ element: d, anchor: "bottom" }).setLngLat([g.ll[1], g.ll[0]]).addTo(map); });
      PEAKS.forEach((p) => new ML.Marker({ element: mk("rv3peak", `<span>▲ ${E(T(p[0], p[1]))}<small>${N(p[4])} ${T("मि", "m")}</small></span>`), anchor: "bottom" }).setLngLat([p[2], p[3]]).addTo(map));
      ((X.geo && X.geo.features) || []).forEach((f) => { const cs = f.geometry.type === "MultiLineString" ? f.geometry.coordinates[0] : f.geometry.coordinates, m = cs[Math.floor(cs.length * 0.35)];
        new ML.Marker({ element: mk("rv3name", `<span>${E(T(f.properties.ne, f.properties.en))}</span>`), anchor: "left", offset: [8, 0] }).setLngLat(m).addTo(map); });
      map.on("error", () => { if (!box.querySelector(".rv3err")) box.insertAdjacentHTML("beforeend", `<p class="meta rv3err">${T("उचाइको डेटाको केही भाग आएन; नक्सा अपूरो देखिन सक्छ।", "Some elevation data did not load; the map may look incomplete.")}</p>`); });
      G._rv3 = map; return map;
    }).catch(() => { box.innerHTML = `<p class="rvwait">${T("यो उपकरणमा थ्रीडी नक्सा खुलेन। समतल नक्सा हेर्नुहोस्।", "The 3D map could not open on this device. Use the flat map.")}</p>`; return null; }); };
  G.river3dOff = function () { if (map) { try { map.remove(); } catch (e) {} map = null; } };
})();
