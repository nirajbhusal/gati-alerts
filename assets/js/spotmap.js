/* A small real map of one place, inside the Breaking banner: OpenStreetMap streets, the main highways in the
   colour of their official status, and a marker with the circle the notice's location is known to.
   Leaflet is loaded only if the page does not have it yet. The map is skipped, and the caller keeps its plain
   layout, on a data-saving or very slow connection. Highway lines are Gati's approximate corridor lines. */
(function () {
  const G = window.Gati; if (!G || G.spotmap) return;
  const T = (ne, en) => (G.lang === "ne" ? ne : en), E = G.esc;
  const RCOL = { open: "#1e8e3e", oneway: "#C77700", blocked: "#D93025", none: "#5f6b7a" };
  const slow = () => { const c = navigator.connection; return !!(c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || ""))); };
  let ready = null, RG = null, RD = null;
  const leaflet = () => ready || (ready = new Promise((ok, no) => { if (window.L) return ok();
    const css = document.createElement("link"); css.rel = "stylesheet"; css.href = G.root + "assets/vendor/leaflet/leaflet.css"; document.head.appendChild(css);
    const s = document.createElement("script"); s.src = G.root + "assets/vendor/leaflet/leaflet.js"; s.onload = () => ok(); s.onerror = no; document.body.appendChild(s); }));

  async function mount(el, o) {
    if (!el || slow() || isNaN(o.lat) || isNaN(o.lon)) return false;
    await leaflet();
    [RG, RD] = await Promise.all([RG || G.rawJson("data/geo/roads.geojson").catch(() => null), RD || G.rawJson("data/roads.json").catch(() => null)]);
    if (!el.isConnected || !window.L) return false;
    const L = window.L, touch = matchMedia("(pointer: coarse)").matches;
    el.classList.add("smon");
    const map = L.map(el, { zoomControl: true, scrollWheelZoom: false, dragging: !touch, tap: false, zoomSnap: 0.5, attributionControl: true });
    map.attributionControl.setPrefix("");
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 16, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(map);
    const at = [o.lat, o.lon], rM = (o.radiusKm || 0) * 1000;
    map.setView(at, 12);
    const ring = rM ? L.circle(at, { radius: rM, color: o.color, weight: 2, dashArray: "6 6", fillColor: o.color, fillOpacity: 0.08, interactive: false }).addTo(map) : null;
    if (ring) map.fitBounds(ring.getBounds().pad(0.12)); else map.setView(at, 13);

    /* highways near the place, drawn over the street map in the colour of their official status */
    const stat = {}, name = {}; ((RD && RD.routes) || []).forEach((r) => { stat[r.id] = r.status; name[r.id] = T(r.name_ne, r.name_en); });
    const box = map.getBounds().pad(0.6), feats = ((RG && RG.features) || []).filter((f) => { const ls = f.geometry.type === "LineString" ? [f.geometry.coordinates] : f.geometry.coordinates; return ls.some((l) => l.some((p) => box.contains([p[1], p[0]]))); });
    if (feats.length) { const fc = { type: "FeatureCollection", features: feats };
      L.geoJSON(fc, { style: { color: "#fff", weight: 9, opacity: 0.9 }, interactive: false }).addTo(map);
      L.geoJSON(fc, { style: (f) => ({ color: RCOL[stat[f.properties.id]] || RCOL.none, weight: 5, opacity: 0.95, lineCap: "round" }),
        onEachFeature: (f, l) => l.bindTooltip(E(name[f.properties.id] || ""), { sticky: true }) }).addTo(map); }

    L.marker(at, { icon: L.divIcon({ className: "smpin", html: `<i style="--c:${E(o.color)}"></i>`, iconSize: [28, 28], iconAnchor: [14, 14] }), keyboard: false, interactive: false }).addTo(map)
      .bindTooltip(E(o.label) + (o.approx ? " · " + T("अनुमानित स्थान", "approximate location") : ""), { permanent: true, direction: "top", offset: [0, -14], className: "smtip" });
    const leg = L.control({ position: "bottomleft" });
    leg.onAdd = () => { const d = L.DomUtil.create("div", "smleg"); d.innerHTML = `<span><i style="background:${RCOL.open}"></i>${T("खुला", "Open")}</span><span><i style="background:${RCOL.oneway}"></i>${T("एकतर्फी", "One-way")}</span><span><i style="background:${RCOL.blocked}"></i>${T("अवरुद्ध", "Blocked")}</span><a href="${G.root}map/">${T("पूरा नक्सा", "Full map")} →</a>`; return d; };
    leg.addTo(map);
    if ("ResizeObserver" in window) new ResizeObserver(() => map.invalidateSize()).observe(el);
    setTimeout(() => { map.invalidateSize(); if (ring) map.fitBounds(ring.getBounds().pad(0.12)); }, 60);
    return true;
  }
  G.spotmap = { mount };
})();
