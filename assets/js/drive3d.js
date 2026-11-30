/* The real view of a road: its true line and height, on the hills around it, in WebGL.
   Data: one pack per road under data/geo/drive/ (scripts/bake_drive.py): the road line from OpenStreetMap with
   heights from open elevation tiles, and a height grid of the corridor. Everything is on Gati's own site; no map
   tiles and no outside request.
   What is real: the line of the road, its heights, bridges and tunnels, the shape of the hills, the place names,
   the official status of each section (data/roads.json), and the light (the sun's position over Nepal now).
   What is not: trees and other vehicles are decoration; there is no live traffic, weather or road surface.
   A pack marked approx keeps Gati's simplified line; no slope figures are shown for it.
   Watching the road and the test drive are both optional; the view opens as a still scene you can turn. */
(function () {
  const G = window.Gati; if (!G) return;
  const T = (ne, en) => (G.lang === "ne" ? ne : en), N = (v) => G.num(String(v)), E = (s) => G.esc(s);
  const RAD = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
  const STC = { open: [0.09, 0.64, 0.29], oneway: [0.96, 0.62, 0.04], blocked: [0.86, 0.15, 0.15], none: [0.53, 0.85, 0.63] };
  const STHEX = { open: "#16a34a", oneway: "#f59e0b", blocked: "#dc2626", none: "#86D8A0" };
  const STN = { open: ["खुला", "Open"], oneway: ["एकतर्फी / आंशिक", "One-way / partly open"], blocked: ["बन्द", "Blocked"], none: ["आधिकारिक स्थिति छैन", "No official status"] };
  const coarse = matchMedia("(pointer:coarse)").matches || innerWidth < 700;

  /* ---------- packs ---------- */
  const cache = {};
  const img = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  function pack(id) {
    return cache[id] || (cache[id] = Promise.all([G.json("data/geo/drive/" + id + ".json"), img(G.root + "data/geo/drive/" + id + ".png")]).then(([J, im]) => {
      const g = J.grid, c = document.createElement("canvas"); c.width = g.w; c.height = g.h; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0);
      const d = x.getImageData(0, 0, g.w, g.h).data, h = new Float32Array(g.w * g.h);
      for (let j = 0; j < g.h; j++) for (let i = 0; i < g.w; i++) { const k = ((g.h - 1 - j) * g.w + i) * 4, v = d[k] * 256 + d[k + 1]; h[j * g.w + i] = v ? v / 8 - 500 : NaN; }   /* image row 0 is the north edge */
      J.h = h; return J;
    }).catch((e) => { delete cache[id]; throw e; }));
  }
  /* height of the grid surface at a point, on the same triangles the mesh draws */
  function hOf(P, x, y) {
    const g = P.g, fx = (x - g.x0) / g.res, fy = (y - g.y0) / g.res, i = Math.floor(fx), j = Math.floor(fy); if (i < 0 || j < 0 || i >= g.w - 1 || j >= g.h - 1) return NaN;
    const h = P.h, a = h[j * g.w + i], b = h[j * g.w + i + 1], c = h[(j + 1) * g.w + i + 1], d = h[(j + 1) * g.w + i], u = fx - i, v = fy - j;
    if (a !== a || b !== b || c !== c || d !== d) return NaN;
    return u >= v ? a + (b - a) * u + (c - b) * v : a + (c - d) * u + (d - a) * v;
  }

  /* ---------- small matrix kit ---------- */
  const persp = (fov, asp, n, f) => { const t = 1 / Math.tan(fov / 2); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; };
  const look = (e, f, r, u) => [r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -(r[0] * e[0] + r[1] * e[1] + r[2] * e[2]), -(u[0] * e[0] + u[1] * e[1] + u[2] * e[2]), f[0] * e[0] + f[1] * e[1] + f[2] * e[2], 1];
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };

  /* ---------- the sun over Nepal now ---------- */
  function sun(force) {
    const d = new Date(), day = Math.floor((d - Date.UTC(d.getUTCFullYear(), 0, 0)) / 864e5), dec = -23.44 * Math.cos(2 * Math.PI * (day + 10) / 365) * RAD, lat = 28 * RAD;
    const hr = d.getUTCHours() + d.getUTCMinutes() / 60 + 84.5 / 15, ha = (hr - 12) * 15 * RAD;
    let el = Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(ha)), az = Math.atan2(-Math.sin(ha), Math.tan(dec) * Math.cos(lat) - Math.sin(lat) * Math.cos(ha));
    if (force) { el = 42 * RAD; az = 150 * RAD; }
    const night = el < -4 * RAD, e2 = night ? 35 * RAD : Math.max(el, 7 * RAD), a2 = night ? az + Math.PI : az;
    const dir = [Math.sin(a2) * Math.cos(e2), Math.cos(a2) * Math.cos(e2), Math.sin(e2)], gold = clamp(1 - el / (16 * RAD), 0, 1);
    if (night) return { dir, night, sunC: [0.34, 0.4, 0.55], amb: [0.2, 0.24, 0.34], zen: [0.03, 0.05, 0.11], hor: [0.1, 0.14, 0.22] };
    return { dir, night, sunC: [mix(1.0, 1.05, gold), mix(0.97, 0.72, gold), mix(0.9, 0.5, gold)], amb: [mix(0.46, 0.4, gold), mix(0.5, 0.38, gold), mix(0.56, 0.42, gold)], zen: [mix(0.42, 0.36, gold), mix(0.66, 0.5, gold), mix(0.9, 0.72, gold)], hor: [mix(0.86, 0.98, gold), mix(0.9, 0.78, gold), mix(0.92, 0.62, gold)] };
  }

  /* ---------- shaders ---------- */
  const FOG = "vec3 fog(vec3 c,float d){float f=1.-exp(-pow(d*uFog,1.6));return mix(c,uHor,clamp(f,0.,1.));}";
  const VS_T = "attribute vec3 p;attribute vec3 n;attribute float e;uniform mat4 vp;uniform vec3 eye;varying vec3 vp_;varying vec3 vn;varying float vd,ve;void main(){vp_=p;vn=n;ve=e;vd=distance(p,eye);gl_Position=vp*vec4(p,1.);}";
  const FS_T = "precision highp float;varying vec3 vp_;varying vec3 vn;varying float vd,ve;uniform vec3 uSun,uSunC,uAmb,uHor;uniform float uFog;" + FOG +
    "float hash(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}" +
    "void main(){vec3 n=normalize(vn);float h=vp_.z;vec2 g=vp_.xy/140.;vec2 gi=floor(g),gf=fract(g);gf=gf*gf*(3.-2.*gf);float k=mix(mix(hash(gi),hash(gi+vec2(1.,0.)),gf.x),mix(hash(gi+vec2(0.,1.)),hash(gi+vec2(1.,1.)),gf.x),gf.y)*.07-.035;" +
    "vec3 c=mix(vec3(.80,.74,.52),vec3(.43,.58,.33),smoothstep(180.,900.,h));c=mix(c,vec3(.33,.47,.30),smoothstep(900.,2400.,h));c=mix(c,vec3(.58,.54,.42),smoothstep(2800.,3800.,h));" +
    "float sl=1.-n.z;c=mix(c,vec3(.56,.50,.43),smoothstep(.22,.55,sl)*.75);c=mix(c,vec3(.95,.96,.98),smoothstep(4300.,5100.,h+sl*-600.));c+=k;" +
    "vec3 l=uAmb+uSunC*max(dot(n,uSun),0.)*.85;gl_FragColor=vec4(mix(uHor,fog(c*l,vd),smoothstep(0.,1.,ve)),1.);}";
  const VS_R = "attribute vec3 p;attribute vec2 sd;attribute vec3 a;attribute vec4 zc;uniform mat4 vp;uniform vec3 eye;uniform float uF,uPx,uReal;varying vec2 va;varying float vs,vh,vd,vf;varying vec4 vz;" +
    "void main(){vec4 c=vp*vec4(p,1.);float hw=max(uReal,uPx*c.w/uF);vec3 q=p+vec3(sd*a.x*hw*1.42,.6+hw*.02);vec3 tc=normalize(eye-q);vec4 o=vp*vec4(q,1.);vec4 o2=vp*vec4(q+tc*min(max(0.,hw-4.)*2.5+1.2,distance(q,eye)*.3),1.);" +
    "va=vec2(a.x*1.42,hw);vs=a.y;vf=a.z;vz=zc;vd=distance(q,eye);gl_Position=vec4(o.xy,o2.z/o2.w*o.w,o.w);}";
  const FS_R = "precision highp float;varying vec2 va;varying float vs,vd,vf;varying vec4 vz;uniform vec3 uSunC,uAmb,uHor;uniform float uFog,uBand;" + FOG +
    "void main(){float x=abs(va.x),hw=va.y;vec3 c=vec3(.30,.30,.33);if(vf>2.5)c=vec3(.55,.47,.36);else if(vf>1.5)c=vec3(.2,.2,.23);else if(vf>.5)c=vec3(.42,.42,.45);" +
    "float per=max(18.,hw*4.);if(vf<2.5){if(x<.045&&fract(vs/per)<.45)c=vec3(.95,.93,.86);if(x>.86&&x<.93)c=vec3(.93,.92,.88);}" +
    "if(x>1.)c=vf>.5&&vf<1.5?vec3(.8,.8,.82):vec3(.17,.17,.2);if(x>1.1){if(x>uBand)discard;c=vz.rgb;}" +
    "vec3 l=uAmb+uSunC*.7;if(x>1.1)l=max(l,vec3(.8));gl_FragColor=vec4(fog(c*l,vd),1.);}";
  const VS_B = "attribute vec3 p;attribute vec4 c;uniform mat4 vp;uniform vec3 eye;varying vec4 vc;varying float vd;void main(){vc=c;vd=distance(p,eye);vec4 o=vp*vec4(p,1.);vec4 o2=vp*vec4(p+normalize(eye-p)*min(2.6,vd*.3),1.);gl_Position=vec4(o.xy,o2.z/o2.w*o.w,o.w);}";
  const FS_B = "precision highp float;varying vec4 vc;varying float vd;uniform vec3 uSunC,uAmb,uHor;uniform float uFog;" + FOG + "void main(){vec3 l=uAmb+uSunC*.75;vec3 c=vc.a>.5?vc.rgb:vc.rgb*l;gl_FragColor=vec4(fog(c,vd*(vc.a>.5?.5:1.)),1.);}";
  const VS_S = "attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,.9999,1.);}";
  const FS_S = "precision mediump float;varying vec2 v;uniform vec3 uZen,uHor;uniform float uHz;void main(){float t=clamp((v.y-uHz)/max(.001,1.-uHz),0.,1.);gl_FragColor=vec4(mix(uHor,uZen,pow(t,.7)),1.);}";

  function open(el, o) {
    const cv = document.createElement("canvas"); let gl = null;
    try { gl = cv.getContext("webgl", { antialias: true, alpha: false, powerPreference: "low-power" }); } catch (e) {}
    if (!gl || !gl.getExtension("OES_element_index_uint")) return Promise.reject(new Error("no webgl"));
    return Promise.all(o.legs.map((l) => pack(l.id))).then((packs) => build(el, o, packs, cv, gl));
  }

  function build(el, o, packs, cv, gl) {
    /* decimate the grids on small devices or long routes */
    const cells = packs.reduce((s, p) => s + p.grid.w * p.grid.h, 0); let st = coarse ? 2 : 1; while (cells / (st * st) > (coarse ? 170000 : 480000)) st++;
    const seen = new Map(), PK = packs.map((J) => { if (seen.has(J.id)) return seen.get(J.id); const g0 = J.grid, w = Math.floor((g0.w - 1) / st) + 1, h = Math.floor((g0.h - 1) / st) + 1, H = new Float32Array(w * h);
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) H[j * w + i] = J.h[j * st * g0.w + i * st];
      const P = { J, g: { x0: g0.x0, y0: g0.y0, res: g0.res * st, w, h }, h: H }; seen.set(J.id, P); return P; });
    const uniq = [...seen.values()];
    /* origin: keep numbers small for the GPU */
    let bx0 = 1e12, bx1 = -1e12, by0 = 1e12, by1 = -1e12;
    const fr = packs[0].frame, fwd = (ll) => [(ll[1] - fr[0]) * fr[2], (ll[0] - fr[1]) * fr[3]];
    /* the road: each leg cut between its two places, in travel order */
    const R = [], zones = [], runs = [], feats = [], unp = []; let S = 0, approx = false;
    o.legs.forEach((l, li) => {
      const P = PK[li], J = P.J, n = J.road.length / 3, pt = (i) => [J.road[i * 3], J.road[i * 3 + 1], J.road[i * 3 + 2] / 10];
      const nearI = (ll) => { if (!ll) return -1; const q = fwd(ll); let b = 0, bd = 1e18; for (let i = 0; i < n; i++) { const d = (J.road[i * 3] - q[0]) ** 2 + (J.road[i * 3 + 1] - q[1]) ** 2; if (d < bd) { bd = d; b = i; } } return b; };
      let i0 = nearI(l.from), i1 = nearI(l.to); if (i0 < 0) i0 = 0; if (i1 < 0) i1 = n - 1; if (i0 === i1) { i0 = 0; i1 = n - 1; }
      const dir = i1 > i0 ? 1 : -1, s0 = S; approx = approx || J.approx;
      const fl = new Array(n).fill(null); J.runs.forEach((r) => { for (let i = r[0]; i <= r[1]; i++) fl[i] = r; });
      for (let i = i0; i !== i1 + dir; i += dir) { const p = pt(i); if (R.length) { const a = R[R.length - 1]; const d = i === i0 ? Math.hypot(a.x - p[0], a.y - p[1]) : Math.abs(J.len[i] - J.len[i - dir]); if (i === i0 && d < 2) continue; S += d; }
        let z = hOf(P, p[0], p[1]); if (z !== z) z = p[2]; const run = fl[i]; if (run && run[2] === "b") z = Math.max(z, p[2]);
        R.push({ x: p[0], y: p[1], z, zr: p[2], s: S, leg: li, run }); bx0 = Math.min(bx0, p[0]); bx1 = Math.max(bx1, p[0]); by0 = Math.min(by0, p[1]); by1 = Math.max(by1, p[1]); }
      const stt = STC[l.status] ? l.status : "none"; zones.push({ s0, s1: S, status: stt, name: l.name, approx: J.approx });
      const la = J.len[i0], lo = Math.min(la, J.len[i1]), hi = Math.max(la, J.len[i1]);   /* real things on the road, from OpenStreetMap: crossings, signals, speed breakers, stops; and unpaved stretches */
      (J.feat || []).forEach(([d, k]) => { if (d >= lo && d <= hi) feats.push({ s: s0 + Math.abs(d - la), k }); });
      (J.unpaved || []).forEach(([d0, d1]) => { if (d1 >= lo && d0 <= hi) { const a = s0 + Math.abs(Math.max(lo, Math.min(hi, d0)) - la), b = s0 + Math.abs(Math.max(lo, Math.min(hi, d1)) - la); unp.push({ s0: Math.min(a, b), s1: Math.max(a, b) }); } });
    });
    R.forEach((p, i) => { if (p.run && (!i || R[i - 1].run !== p.run)) { let j = i; while (j + 1 < R.length && R[j + 1].run === p.run) j++; runs.push({ s0: p.s, s1: R[j].s, kind: p.run[2], name: p.run[3] }); } });
    const LEN = S, OX = (bx0 + bx1) / 2, OY = (by0 + by1) / 2;
    const idx = (s) => { let lo = 0, hi = R.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (R[m].s <= s) lo = m; else hi = m; } return lo; };
    const at = (s) => { s = clamp(s, 0, LEN); const lo = idx(s), hi = Math.min(R.length - 1, lo + 1), a = R[lo], b = R[hi], t = (s - a.s) / ((b.s - a.s) || 1), dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1; return { x: a.x + dx * t, y: a.y + dy * t, z: a.z + (b.z - a.z) * t, zr: a.zr + (b.zr - a.zr) * t, dx: dx / L, dy: dy / L, leg: a.leg }; };
    const zoneAt = (s) => zones.find((z) => s >= z.s0 && s <= z.s1), runAt = (s) => runs.find((r) => s >= r.s0 - 20 && s <= r.s1 + 20);
    const grade = (s) => { const a = at(s - 60), b = at(s + 90); return (b.zr - a.zr) / 150 * 100; };
    const bend = (s, d) => { const a = at(s), b = at(s + d); let t = Math.atan2(b.dx, b.dy) - Math.atan2(a.dx, a.dy); while (t > Math.PI) t -= 2 * Math.PI; while (t < -Math.PI) t += 2 * Math.PI; return t / RAD; };
    const ground = (x, y, li) => { let z = hOf(PK[li], x, y); if (z === z) return z; for (const P of uniq) { z = hOf(P, x, y); if (z === z) return z; } return NaN; };
    const pls = (o.places || []).map((p) => { const q = fwd(p.ll); let b = 0, bd = 1e18; for (let i = 0; i < R.length; i++) { const d = (R[i].x - q[0]) ** 2 + (R[i].y - q[1]) ** 2; if (d < bd) { bd = d; b = i; } } return { ne: p.ne, en: p.en, s: R[b].s, x: R[b].x, y: R[b].y, z: R[b].z, near: bd < 3000 * 3000 }; }).filter((p) => p.near);

    /* ---------- GL ---------- */
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
    const prog = (v, f) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); } return { p, u, a: (k) => gl.getAttribLocation(p, k) }; };
    const PT = prog(VS_T, FS_T), PR = prog(VS_R, FS_R), PB = prog(VS_B, FS_B), PS = prog(VS_S, FS_S);
    const buf = (data, tgt) => { const b = gl.createBuffer(); gl.bindBuffer(tgt || gl.ARRAY_BUFFER, b); gl.bufferData(tgt || gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b; };
    /* terrain meshes */
    const meshes = uniq.map((P) => { const g = P.g, w = g.w, h = g.h, H = P.h, V = new Float32Array(w * h * 6), EDGE = new Float32Array(w * h);
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = (j * w + i) * 6, z = H[j * w + i], zz = z === z ? z : 0;
        const zl = H[j * w + Math.max(0, i - 1)], zr = H[j * w + Math.min(w - 1, i + 1)], zd = H[Math.max(0, j - 1) * w + i], zu = H[Math.min(h - 1, j + 1) * w + i];
        let nx = ((zl === zl ? zl : zz) - (zr === zr ? zr : zz)), ny = ((zd === zd ? zd : zz) - (zu === zu ? zu : zz)), nz = 2 * g.res; const L = Math.hypot(nx, ny, nz);
        V[k] = g.x0 + i * g.res - OX; V[k + 1] = g.y0 + j * g.res - OY; V[k + 2] = zz; V[k + 3] = nx / L; V[k + 4] = ny / L; V[k + 5] = nz / L; }
      /* how far each cell is from the edge of the corridor, so the edge can fade into the haze */
      const D = new Uint8Array(w * h); for (let k = 0; k < w * h; k++) D[k] = H[k] === H[k] ? 255 : 0;
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = j * w + i; if (!D[k]) continue; let m = (i && j) ? Math.min(D[k - 1], D[k - w]) : 0; if (m + 1 < D[k]) D[k] = m + 1; }
      for (let j = h - 1; j >= 0; j--) for (let i = w - 1; i >= 0; i--) { const k = j * w + i; if (!D[k]) continue; let m = (i < w - 1 && j < h - 1) ? Math.min(D[k + 1], D[k + w]) : 0; if (m + 1 < D[k]) D[k] = m + 1; }
      const fadeN = Math.max(3, Math.round(1500 / g.res)); for (let k = 0; k < w * h; k++) { EDGE[k] = Math.min(1, D[k] / fadeN); }
      const I = new Uint32Array((w - 1) * (h - 1) * 6); let q = 0;
      for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i, b = a + 1, c = a + w + 1, d = a + w; if (H[a] !== H[a] || H[b] !== H[b] || H[c] !== H[c] || H[d] !== H[d]) continue; I[q++] = a; I[q++] = b; I[q++] = c; I[q++] = a; I[q++] = c; I[q++] = d; }
      return { v: buf(V), e: buf(EDGE), i: buf(I.subarray(0, q), gl.ELEMENT_ARRAY_BUFFER), n: q }; });
    /* road ribbon: a point at least every 25 m, two vertices each */
    const rv = [], ri = []; let vn = 0;
    const push = (x, y, z, sx, sy, s, f, zc) => { for (const sd of [-1, 1]) rv.push(x - OX, y - OY, z, sx, sy, sd, s, f, zc[0], zc[1], zc[2], 1); vn += 2; if (vn >= 4) ri.push(vn - 4, vn - 3, vn - 2, vn - 3, vn - 1, vn - 2); };
    for (let i = 0; i < R.length; i++) { const a = R[i], b = R[Math.min(R.length - 1, i + 1)], p0 = R[Math.max(0, i - 1)]; const z = zoneAt(a.s) || zones[0], zc = STC[z.status], f = a.run ? (a.run[2] === "t" ? 2 : 1) : unp.some((q) => a.s >= q.s0 && a.s <= q.s1) ? 3 : 0;
      let tx = b.x - p0.x, ty = b.y - p0.y; const L = Math.hypot(tx, ty) || 1; tx /= L; ty /= L; push(a.x, a.y, a.z, -ty, tx, a.s, f, zc);
      if (i < R.length - 1) { const d = Math.hypot(b.x - a.x, b.y - a.y), k = Math.floor(d / 25); const ex = (b.x - a.x) / (d || 1), ey = (b.y - a.y) / (d || 1);
        for (let q = 1; q <= k; q++) { const t = q / (k + 1), x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t; let zz = ground(x, y, a.leg); const lin = a.z + (b.z - a.z) * t; if (zz !== zz || a.run) zz = lin; push(x, y, Math.max(zz, a.run && a.run[2] === "b" ? lin : zz), -ey, ex, a.s + (b.s - a.s) * t, f, zc); } } }
    const RV = buf(new Float32Array(rv)), RI = buf(new Uint32Array(ri), gl.ELEMENT_ARRAY_BUFFER), RN = ri.length;
    const SKY = buf(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])), BOX = gl.createBuffer(), TREE = gl.createBuffer(); let treeN = 0, treeAt = -1e9;

    /* ---------- page furniture ---------- */
    el.classList.add("rsbox", "d3");
    el.innerHTML = `<div class="d3labs" aria-hidden="true"></div>
      <div class="rsctl"><button type="button" data-a="in" aria-label="${T("ठूलो", "Zoom in")}">+</button><button type="button" data-a="out" aria-label="${T("सानो", "Zoom out")}">−</button><button type="button" data-a="rot" aria-label="${T("घुमाउनुहोस्", "Rotate")}">⟳</button><button type="button" data-a="home" aria-label="${T("सुरुको दृश्य", "Reset view")}">⌂</button><button type="button" data-a="sun" aria-label="${T("दिनको उज्यालो", "Daylight")}">☀</button></div>
      <div class="d3acts"><button type="button" class="rsdrive" data-m="fly"></button><button type="button" class="rsdrive rsalt" data-m="drive"></button></div><div class="rshud" hidden></div><p class="rsnote"></p>`;
    cv.className = "rscv"; cv.setAttribute("role", "img"); cv.setAttribute("aria-label", T(`${o.label} को वास्तविक सडक दृश्य`, `Real road view: ${o.label}`)); cv.tabIndex = 0; el.prepend(cv);
    const labs = el.querySelector(".d3labs"), hud = el.querySelector(".rshud"), note = el.querySelector(".rsnote"), bFly = el.querySelector("[data-m=fly]"), bDrive = el.querySelector("[data-m=drive]");
    const labEls = pls.map((p) => { const d = document.createElement("span"); d.className = "d3lab"; labs.appendChild(d); return d; });

    /* ---------- camera ---------- */
    const span = Math.max(bx1 - bx0, (by1 - by0) * 1.7, 1500), east = (bx1 - bx0) >= (by1 - by0), midp = at(LEN / 2);
    let W = 0, H = 0, dpr = 1, FOV = 46 * RAD;
    const HOME = { tx: (bx0 + bx1) / 2, ty: (by0 + by1) / 2, tz: midp.z, yaw: east ? 0 : 90 * RAD, pitch: 38 * RAD, dist: 0 }, MAXD = Math.max(40000, span * 2.2);
    let touched = false, cam = Object.assign({}, HOME), raf = 0, last = 0, vis = true, dirty = true, sim = null, light = sun(false), forceDay = false, VP = null, eye = [0, 0, 0], Fpx = 1;
    const fit = () => { const ex = bx1 - bx0 + 3000, ey = by1 - by0 + 3000, wide = W >= H * 0.95, alongX = wide === east;   /* the long side of the road along the long side of the frame */
      HOME.yaw = alongX ? 0 : 90 * RAD; const across = alongX ? ex : ey, depth = alongX ? ey : ex, th = Math.tan(FOV / 2);
      HOME.dist = clamp(Math.max(across / (2 * th * (W / H)) * 1.22, depth / (2 * th) * 0.8), 900, MAXD); };
    const size = () => { const r = el.getBoundingClientRect(); dpr = Math.min(coarse ? 1.5 : 2, devicePixelRatio || 1); W = Math.max(200, r.width); H = Math.max(160, r.height); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); fit(); if (!touched && !sim) cam = Object.assign({}, HOME); dirty = true; };   /* until the reader moves it, the view follows the frame */
    const proj = (x, y, z) => { const a = x - OX, b = y - OY, w = VP[3] * a + VP[7] * b + VP[11] * z + VP[15]; if (w < 1) return null; return [(VP[0] * a + VP[4] * b + VP[8] * z + VP[12]) / w * W / 2 + W / 2, H / 2 - (VP[1] * a + VP[5] * b + VP[9] * z + VP[13]) / w * H / 2, w]; };

    /* ---------- decoration: trees near the road, other vehicles ---------- */
    const hash = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
    const box = (out, c, ax, ay, hl, hw, z0, z1, col, flat) => { const nx = -ay, ny = ax, P = [[c[0] - ax * hl + nx * hw, c[1] - ay * hl + ny * hw], [c[0] + ax * hl + nx * hw, c[1] + ay * hl + ny * hw], [c[0] + ax * hl - nx * hw, c[1] + ay * hl - ny * hw], [c[0] - ax * hl - nx * hw, c[1] - ay * hl - ny * hw]];
      const v = (p, z, k) => out.push(p[0] - OX, p[1] - OY, z, col[0] * k, col[1] * k, col[2] * k, flat ? 1 : 0), quad = (a, za, b, zb, c2, zc, d, zd, k) => { v(a, za, k); v(b, zb, k); v(c2, zc, k); v(a, za, k); v(c2, zc, k); v(d, zd, k); };
      quad(P[0], z1, P[1], z1, P[2], z1, P[3], z1, 1); for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 1) % 4]; quad(a, z0, b, z0, b, z1, a, z1, i % 2 ? 0.78 : 0.62); } };
    /* real building footprints beside the road (OpenStreetMap), fetched the first time the view comes close */
    let BLD = null, bldReq = null;
    const BCOL = [[0.82, 0.6, 0.48], [0.9, 0.86, 0.77], [0.76, 0.78, 0.8], [0.87, 0.79, 0.6], [0.72, 0.8, 0.84], [0.8, 0.7, 0.62]];
    const loadBld = () => bldReq || (bldReq = Promise.all([...new Set(o.legs.map((l) => l.id))].map((id) => G.json("data/geo/drive/" + id + ".b.json").catch(() => null))).then((arr) => {
      const L = []; arr.forEach((J) => { if (!J || !J.b) return; const b = J.b; for (let i = 0; i < b.length; i += 6) L.push(b[i], b[i + 1], b[i + 2] / 10, b[i + 3] / 10, b[i + 4] * RAD, b[i + 5]); });
      BLD = new Float32Array(L); treeAt = -1e9; kick(); }));
    function trees(s) {
      loadBld();
      treeAt = s; const out = [], a0 = Math.max(0, s - 500), a1 = Math.min(LEN, s + 2600), done = new Set();
      if (BLD) { const f0 = at(s + 700), near = []; for (let i = 0; i < BLD.length; i += 6) { const dx = BLD[i] - f0.x, dy = BLD[i + 1] - f0.y; if (dx > -1900 && dx < 1900 && dy > -1900 && dy < 1900) near.push([dx * dx + dy * dy, i]); }
        near.sort((u1, u2) => u1[0] - u2[0]); near.slice(0, coarse ? 1400 : 3200).forEach(([, i]) => { const x = BLD[i], y = BLD[i + 1], g = ground(x, y, f0.leg); if (g !== g) return;
          const ca = Math.cos(BLD[i + 4]), sa = Math.sin(BLD[i + 4]), ht = (BLD[i + 5] || 2) * 3.1, c = BCOL[Math.floor(hash(Math.round(x), Math.round(y)) * BCOL.length) % BCOL.length];
          box(out, [x, y], ca, sa, BLD[i + 2], BLD[i + 3], g - 1, g + ht, c); box(out, [x, y], ca, sa, BLD[i + 2] + 0.3, BLD[i + 3] + 0.3, g + ht, g + ht + 0.35, [c[0] * 0.62, c[1] * 0.55, c[2] * 0.52]); }); }
      for (let q = a0; q < a1; q += 28) { const p = at(q), ci = Math.round(p.x / 34), cj = Math.round(p.y / 34), town = feats.some((ft) => Math.abs(ft.s - q) < 350);   /* no invented trees where the road is marked as a built-up street */
        for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) { const k = (ci + i) + ":" + (cj + j); if (done.has(k)) continue; done.add(k); const r = hash(ci + i, cj + j); if (r > 0.16 || town) continue;
          const x = (ci + i) * 34 + (hash(cj + j, ci + i) - 0.5) * 26, y = (cj + j) * 34 + (hash(ci + i + 7, cj + j) - 0.5) * 26;
          let dmin = 1e9; for (let t = Math.max(a0, q - 220); t <= Math.min(a1, q + 220); t += 22) { const w = at(t); dmin = Math.min(dmin, Math.hypot(w.x - x, w.y - y)); } if (dmin < 13) continue;
          const z = ground(x, y, p.leg); if (z !== z || z > 3300) continue; const hgt = 7 + r * 26, wd = 2.2 + r * 5, g = [0.2 + r * 0.25, 0.42 + r * 0.3, 0.22];
          box(out, [x, y], 1, 0, 0.5, 0.5, z, z + hgt * 0.3, [0.36, 0.27, 0.2]); box(out, [x, y], 1, 0, wd, wd, z + hgt * 0.25, z + hgt * 0.62, g); box(out, [x, y], 1, 0, wd * 0.62, wd * 0.62, z + hgt * 0.62, z + hgt, [g[0] * 1.12, g[1] * 1.12, g[2] * 1.1]); } }
      /* what OpenStreetMap marks on the road itself */
      const WH = [0.95, 0.95, 0.92], GY = [0.72, 0.73, 0.75], DK = [0.13, 0.14, 0.17];
      const side = (a, off, along) => [a.x - a.dy * off + a.dx * (along || 0), a.y + a.dx * off + a.dy * (along || 0)];
      const zebra = (a) => { for (let k = -3; k <= 3; k++) box(out, side(a, k * 1.02), a.dx, a.dy, 1.7, 0.3, a.z + 0.62, a.z + 0.68, WH, true); };
      feats.forEach((ft) => { if (ft.s < a0 || ft.s > a1) return; const a = at(ft.s), z = a.z + 0.6;
        if (ft.k === "x") zebra(a);
        else if (ft.k === "s") { zebra(a); [[5.2, 1], [-5.2, -1]].forEach(([off, d]) => { const c = side(a, off, -d * 3); box(out, c, a.dx, a.dy, 0.1, 0.1, z, z + 4.6, DK); box(out, c, a.dx, a.dy, 0.24, 0.24, z + 3.5, z + 4.8, DK);
          [[1, 0.2, 0.15], [1, 0.75, 0.1], [0.2, 0.9, 0.35]].forEach((col, q) => box(out, [c[0] - a.dx * d * 0.26, c[1] - a.dy * d * 0.26], a.dx, a.dy, 0.03, 0.15, z + 4.38 - q * 0.38, z + 4.66 - q * 0.38, col, true)); }); }
        else if (ft.k === "b") { for (let k = -4; k < 4; k++) box(out, side(a, (k + 0.5) * 0.95), a.dx, a.dy, 0.4, 0.475, a.z + 0.6, a.z + 0.75, (k + 4) % 2 ? [0.95, 0.78, 0.1] : DK, true); }
        else if (ft.k === "u") { const c = side(a, 6.4); box(out, side(a, 6.4, -1.6), a.dx, a.dy, 0.08, 0.08, z, z + 2.4, DK); box(out, side(a, 6.4, 1.6), a.dx, a.dy, 0.08, 0.08, z, z + 2.4, DK); box(out, c, a.dx, a.dy, 2, 0.9, z + 2.4, z + 2.55, [0.17, 0.36, 0.62]); box(out, side(a, 7.1), a.dx, a.dy, 1.9, 0.05, z + 0.4, z + 2.3, [0.75, 0.85, 0.9]); }
        else if (ft.k === "g") { [5.4, -5.4].forEach((off) => box(out, side(a, off), a.dx, a.dy, 0.2, 0.2, z, z + 5.4, GY)); box(out, [a.x, a.y], a.dx, a.dy, 0.25, 5.6, z + 5.1, z + 5.6, [0.17, 0.36, 0.62]); }
        else if (ft.k === "l") { [5, -5].forEach((off) => { const c = side(a, off); box(out, c, a.dx, a.dy, 0.08, 0.08, z, z + 2.6, WH); box(out, c, a.dx, a.dy, 0.05, 0.6, z + 2.2, z + 2.5, [0.9, 0.15, 0.15], true); }); box(out, [a.x, a.y], -a.dy, a.dx, 60, 0.1, a.z + 0.66, a.z + 0.74, [0.4, 0.4, 0.42]); box(out, side(a, 0, 1.4), -a.dy, a.dx, 60, 0.1, a.z + 0.66, a.z + 0.74, [0.4, 0.4, 0.42]); }
        else if (ft.k === "p") { const c = side(a, 5); box(out, c, a.dx, a.dy, 0.06, 0.06, z, z + 2.3, GY); box(out, c, a.dx, a.dy, 0.04, 0.38, z + 1.9, z + 2.65, [0.85, 0.12, 0.12], true); } });
      /* bridges: railings, and piers down to the ground below */
      runs.forEach((r) => { if (r.kind !== "b" || r.s1 < a0 || r.s0 > a1) return; for (let q = Math.max(r.s0, a0); q <= Math.min(r.s1, a1); q += 5) { const a = at(q), nx = at(Math.min(r.s1, q + 5));
          [4.4, -4.4].forEach((off) => { box(out, side(a, off), a.dx, a.dy, 0.1, 0.1, a.z + 0.5, a.z + 1.7, GY); box(out, side(a, off, 2.5), a.dx, a.dy, 2.5, 0.06, (a.z + nx.z) / 2 + 1.5, (a.z + nx.z) / 2 + 1.66, GY); });
          if (Math.round((q - r.s0) / 5) % 6 === 3) { const g = ground(a.x, a.y, a.leg); if (g === g && a.z - g > 3) box(out, [a.x, a.y], a.dx, a.dy, 0.9, 3.2, g, a.z + 0.3, [0.62, 0.62, 0.64]); } } });
      gl.bindBuffer(gl.ARRAY_BUFFER, TREE); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out), gl.STATIC_DRAW); treeN = out.length / 7;
    }
    const CARCOL = [[0.95, 0.55, 0.12], [0.06, 0.49, 0.53], [0.96, 0.95, 0.91], [0.17, 0.36, 0.62], [0.78, 0.81, 0.84], [0.88, 0.7, 0.29]];
    const cars = []; for (let i = 0; i < clamp(Math.round(LEN / 900), 12, 140); i++) cars.push({ s: (i + 0.5) / clamp(Math.round(LEN / 900), 12, 140) * LEN, dir: i % 2 ? 1 : -1, c: CARCOL[i % 6], k: 0.8 + (i * 37 % 10) / 25, bus: i % 5 === 0 });
    const carBox = (out, s, dir, off, col, own, bus) => { const a = at(s), c = [a.x - a.dy * off, a.y + a.dx * off], z = a.z + 0.7, L = bus ? 5.2 : own ? 2.25 : 2.1, Wd = bus ? 1.25 : 0.95;
      box(out, c, a.dx, a.dy, L, Wd, z + 0.3, z + (bus ? 3.1 : 1.05), col); if (!bus) box(out, [c[0] - a.dx * dir * 0.3, c[1] - a.dy * dir * 0.3], a.dx, a.dy, L * 0.5, Wd * 0.88, z + 1.05, z + 1.75, own ? [0.92, 0.94, 0.97] : [0.16, 0.2, 0.26]);
      if (own || light.night) { box(out, [c[0] - a.dx * dir * L, c[1] - a.dy * dir * L], a.dx, a.dy, 0.06, Wd * 0.9, z + 0.6, z + 0.95, [1, 0.25, 0.2], true); box(out, [c[0] + a.dx * dir * L, c[1] + a.dy * dir * L], a.dx, a.dy, 0.06, Wd * 0.9, z + 0.55, z + 0.85, [1, 0.96, 0.75], true); } };

    /* ---------- draw ---------- */
    function draw() {
      dirty = false; const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch), sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw), f = [sy * cp, cy * cp, -sp], r = [cy, -sy, 0], u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
      eye = [cam.tx - OX - f[0] * cam.dist, cam.ty - OY - f[1] * cam.dist, cam.tz - f[2] * cam.dist];
      const g = ground(eye[0] + OX, eye[1] + OY, 0); if (g === g && eye[2] < g + 3) eye[2] = g + 3;                       /* never under the hill */
      const near = Math.max(1.5, cam.dist * 0.03), far = cam.dist * 14 + 30000, Pm = persp(FOV, W / H, near, far); VP = mul(Pm, look(eye, f, r, u)); Fpx = H / 2 / Math.tan(FOV / 2);
      gl.viewport(0, 0, cv.width, cv.height); gl.disable(gl.DEPTH_TEST); gl.depthMask(false);
      gl.useProgram(PS.p); gl.bindBuffer(gl.ARRAY_BUFFER, SKY); const sa = PS.a("p"); gl.enableVertexAttribArray(sa); gl.vertexAttribPointer(sa, 2, gl.FLOAT, false, 0, 0);
      gl.uniform3fv(PS.u.uZen, light.zen); gl.uniform3fv(PS.u.uHor, light.hor); gl.uniform1f(PS.u.uHz, clamp(Math.tan(cam.pitch) / Math.tan(FOV / 2), -1, 0.98)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disableVertexAttribArray(sa);
      gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
      const fogK = 1 / (sim && sim.mode === "drive" ? 9000 : cam.dist * 5 + 16000);
      const com = (Pg) => { gl.useProgram(Pg.p); gl.uniformMatrix4fv(Pg.u.vp, false, VP); gl.uniform3fv(Pg.u.eye, eye); gl.uniform3fv(Pg.u.uSunC, light.sunC); gl.uniform3fv(Pg.u.uAmb, light.amb); gl.uniform3fv(Pg.u.uHor, light.hor); gl.uniform1f(Pg.u.uFog, fogK); };
      com(PT); gl.uniform3fv(PT.u.uSun, light.dir); const tp = PT.a("p"), tn = PT.a("n"), te = PT.a("e"); gl.enableVertexAttribArray(tp); gl.enableVertexAttribArray(tn); gl.enableVertexAttribArray(te);
      meshes.forEach((m) => { gl.bindBuffer(gl.ARRAY_BUFFER, m.v); gl.vertexAttribPointer(tp, 3, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(tn, 3, gl.FLOAT, false, 24, 12); gl.bindBuffer(gl.ARRAY_BUFFER, m.e); gl.vertexAttribPointer(te, 1, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.i); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0); });
      gl.disableVertexAttribArray(tp); gl.disableVertexAttribArray(tn); gl.disableVertexAttribArray(te); gl.disable(gl.CULL_FACE);
      com(PR); gl.uniform1f(PR.u.uF, Fpx); gl.uniform1f(PR.u.uPx, sim && sim.mode === "drive" ? 0 : 3.2); gl.uniform1f(PR.u.uReal, 4.0); gl.uniform1f(PR.u.uBand, sim && sim.mode === "drive" ? 1.19 : 1.42);
      gl.bindBuffer(gl.ARRAY_BUFFER, RV); const at4 = [["p", 3, 0], ["sd", 2, 12], ["a", 3, 20], ["zc", 4, 32]].map(([k, n2, off]) => { const l = PR.a(k); if (l >= 0) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n2, gl.FLOAT, false, 48, off); } return l; });
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, RI); gl.drawElements(gl.TRIANGLES, RN, gl.UNSIGNED_INT, 0); at4.forEach((l) => l >= 0 && gl.disableVertexAttribArray(l));
      /* boxes: trees, vehicles */
      const close = sim || cam.dist < 2600, focus = sim ? sim.s : null;
      if (close) { com(PB); const bp = PB.a("p"), bc = PB.a("c"); gl.enableVertexAttribArray(bp); gl.enableVertexAttribArray(bc);
        let fs = focus; if (fs == null) { let b = 0, bd = 1e18; for (let i = 0; i < R.length; i += 3) { const d = (R[i].x - cam.tx) ** 2 + (R[i].y - cam.ty) ** 2; if (d < bd) { bd = d; b = i; } } fs = R[b].s; }
        if (Math.abs(fs - treeAt) > 700) trees(fs);
        if (treeN) { gl.bindBuffer(gl.ARRAY_BUFFER, TREE); gl.vertexAttribPointer(bp, 3, gl.FLOAT, false, 28, 0); gl.vertexAttribPointer(bc, 4, gl.FLOAT, false, 28, 12); gl.drawArrays(gl.TRIANGLES, 0, treeN); }
        const out = []; cars.forEach((c) => { if (c.s < fs - 600 || c.s > fs + 2600) return; carBox(out, c.s, c.dir, c.dir * 1.8, c.c, false, c.bus); }); if (sim && sim.mode === "drive") carBox(out, sim.s, 1, 1.8, [0.86, 0.08, 0.24], true);
        if (out.length) { gl.bindBuffer(gl.ARRAY_BUFFER, BOX); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out), gl.DYNAMIC_DRAW); gl.vertexAttribPointer(bp, 3, gl.FLOAT, false, 28, 0); gl.vertexAttribPointer(bc, 4, gl.FLOAT, false, 28, 12); gl.drawArrays(gl.TRIANGLES, 0, out.length / 7); }
        gl.disableVertexAttribArray(bp); gl.disableVertexAttribArray(bc); }
      /* place names */
      pls.forEach((p, i) => { const q = proj(p.x, p.y, p.z + 4), d = labEls[i]; const show = q && q[0] > 20 && q[0] < W - 20 && q[1] > 60 && q[1] < H - 46 && (!sim || Math.abs(p.s - sim.s) < 9000); d.style.display = show ? "" : "none"; if (show) { d.style.transform = `translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px) translate(-50%,-120%)`; const t = T(p.ne, p.en); if (d.textContent !== t) d.textContent = t; } });
    }

    /* ---------- watching and driving ---------- */
    const kmh = (v) => Math.round(v * 3.6);
    /* the panel is built once per change of mode or language; the numbers are then updated in place, so its buttons stay put */
    let hudKey = "";
    function hudDraw() {
      if (!sim) { hud.hidden = true; hudKey = ""; return; } hud.hidden = false;
      const drive = sim.mode === "drive", k = [sim.mode, G.lang, sim.paused, sim.warp, sim.want].join("|");
      if (k !== hudKey) { hudKey = k;
        hud.innerHTML = `<div class="rsh1"><b class="hv"></b><small>${drive ? T("कि.मि./घण्टा", "km/h") : T("मिटर उचाइ", "m elevation")}</small></div>
          <div class="rsh2"><p class="rsprog"><span class="hp1"></span><span class="hp2"></span></p>
            <div class="rsbar"><i></i>${zones.filter((x) => x.status !== "open").map((x) => `<u style="left:${(x.s0 / LEN * 100).toFixed(2)}%;width:${Math.max(0.6, (x.s1 - x.s0) / LEN * 100).toFixed(2)}%;background:${STHEX[x.status]}"></u>`).join("")}</div>
            <p class="rszone"></p><p class="rsfacts"></p><div class="hbits"></div></div>
          <div class="rsh3"><button type="button" data-k="pause" aria-label="${sim.paused ? T("चलाउनुहोस्", "Resume") : T("रोक्नुहोस्", "Pause")}">${sim.paused ? "▶" : "❚❚"}</button>${drive ? `<button type="button" data-k="slow" aria-label="${T("बिस्तारै", "Slower")}">−</button><span>${N(sim.want)}</span><button type="button" data-k="fast" aria-label="${T("छिटो", "Faster")}">+</button>` : ""}<button type="button" data-k="warp" aria-label="${T("समय छिटो", "Time speed")}">${N(sim.warp)}×</button><button type="button" data-k="end">${T("अन्त्य", "End")}</button></div>`;
        hud.querySelectorAll("button").forEach((b2) => (b2.onclick = () => key(b2.dataset.k))); }
      const z = zoneAt(sim.s), nx = pls.filter((p) => p.s > sim.s + 80)[0], a = at(sim.s), run = runAt(sim.s), gr = z && z.approx ? null : grade(sim.s), b = Math.abs(bend(sim.s + 20, 140)), q = (c) => hud.querySelector(c);
      const set = (c, h) => { const e = q(c); if (e && e._h !== h) { e._h = h; e.innerHTML = h; } };
      set(".hv", drive ? N(kmh(sim.v)) : N(Math.round(a.zr)));
      set(".hp1", `${N((sim.s / 1000).toFixed(1))} / ${N((LEN / 1000).toFixed(0))} ${T("कि.मि.", "km")}`); set(".hp2", nx ? `→ ${E(T(nx.ne, nx.en))} · ${N(((nx.s - sim.s) / 1000).toFixed(1))} ${T("कि.मि.", "km")}` : "");
      q(".rsbar i").style.width = (sim.s / LEN * 100).toFixed(2) + "%";
      set(".rszone", z ? `<i style="background:${STHEX[z.status]}"></i>${E(z.name || "")} · <b>${T(...STN[z.status])}</b>` : "");
      set(".rsfacts", `${drive ? `<span>${N(Math.round(a.zr))} ${T("मि.", "m")}</span>` : ""}${gr == null ? "" : `<span>${Math.abs(gr) < 1.5 ? T("समथर", "Level") : (gr > 0 ? "↗ " + T("उकालो", "Uphill") : "↘ " + T("ओरालो", "Downhill")) + " " + T("करिब ", "about ") + N(Math.round(Math.abs(gr))) + "%"}</span>`}`);
      const FN = { x: ["जेब्रा क्रसिङ", "Zebra crossing"], s: ["ट्राफिक बत्ती", "Traffic lights"], b: ["गति अवरोधक", "Speed breaker"], u: ["बस बिसौनी", "Bus stop"], g: ["टोल", "Toll point"], l: ["रेल क्रसिङ", "Level crossing"], p: ["रोक्ने चिह्न", "Stop sign"], r: ["सानो चक्रपथ", "Mini roundabout"] };
      const nf = drive ? feats.filter((ft) => ft.s > sim.s - 5 && ft.s < sim.s + 160).sort((u1, u2) => u1.s - u2.s)[0] : null, dirt = unp.some((u1) => sim.s >= u1.s0 && sim.s <= u1.s1);
      set(".hbits", (run ? `<p class="rsbend">${run.kind === "t" ? T("सुरुङ", "Tunnel") : T("पुल", "Bridge")}${run.name ? ": " + E(run.name) : ""}</p>` : nf && FN[nf.k] ? `<p class="rsbend">${T(...FN[nf.k])} · ${N(Math.max(0, Math.round((nf.s - sim.s) / 10) * 10))} ${T("मि.", "m")}</p>` : drive && b > 60 ? `<p class="rsbend">⚠ ${T("कडा घुम्ती", "Sharp bend")}</p>` : "") + (dirt ? `<p class="rsbend">${T("कच्ची सतह (OpenStreetMap अनुसार)", "Unpaved surface (per OpenStreetMap)")}</p>` : "") + (sim.stop ? `<p class="rsstop">${E(sim.stop)}</p>` : ""));
    }
    const key = (k) => { if (!sim) return; if (k === "end") return end(); if (k === "pause") { sim.paused = !sim.paused; if (!sim.paused && sim.stop && !sim.hard) sim.stop = ""; if (!sim.paused && sim.s >= LEN - 10) { sim.s = 0; sim.stop = ""; sim.hard = false; } } else if (k === "slow") sim.want = Math.max(10, sim.want - 10); else if (k === "fast") sim.want = Math.min(80, sim.want + 10); else if (k === "warp") { const L = sim.mode === "drive" ? [1, 5, 20] : [1, 2, 4]; sim.warp = L[(L.indexOf(sim.warp) + 1) % L.length]; } hudDraw(); kick(); };
    const text = () => {
      bFly.innerHTML = `▶ ${T("बाटो हेर्नुहोस्", "Watch the road")}`; bDrive.innerHTML = `${T("चलाएर हेर्नुहोस्", "Test drive")}`; el.classList.toggle("sim", !!sim);
      note.innerHTML = sim && sim.mode === "drive" ? T("अभ्यास मात्र: वास्तविक बाटो, उचाइ र आधिकारिक अवस्था देखिन्छ, तर सडकको सतह, मौसम र वास्तविक सवारी देखिँदैन। रूख र गाडी सजावट हुन्।", "A simulation: the real line, heights, buildings and official status, but not the road surface, weather or live traffic. Trees and vehicles are decoration.")
        : `${[...new Set(zones.map((z) => z.status))].map((k) => `<b style="color:${STHEX[k]}">▬</b> ${T(...STN[k])}`).join(" &nbsp;")} <span>${approx ? T("केही खण्डको रेखा सरलीकृत छ। ", "Some sections use a simplified line. ") : T("वास्तविक सडक रेखा र उचाइ। ", "Real road line and heights. ")}${T("भवन OpenStreetMap का वास्तविक आकार हुन् (तला नलेखिएकामा दुई तला मानिएको)। रूख र गाडी सजावट हुन्।", "Buildings are real OpenStreetMap footprints (two storeys assumed where floors are not mapped). Trees and vehicles are decoration.")} © OpenStreetMap · Mapzen</span>`;
    };
    let hudT = 0;
    function frame(t) {
      raf = 0; const dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t;
      if (sim) {
        const drive = sim.mode === "drive";
        if (!sim.paused) {
          if (drive) { const z = zoneAt(sim.s + 12), b = Math.abs(bend(sim.s + 8, 90)), gr = grade(sim.s); let target = sim.want / 3.6; if (b > 18) target = Math.min(target, Math.max(4, target * (1 - (b - 18) / 85))); if (gr > 6) target *= 0.85;
            if (z && z.status === "oneway") target = Math.min(target, 20 / 3.6);
            if (feats.some((ft) => ft.s > sim.s && ft.s < sim.s + 30 && "xsbl".indexOf(ft.k) >= 0)) target = Math.min(target, 18 / 3.6);
            if (z && z.status === "blocked" && !sim.hard) { sim.hard = true; sim.stop = T("यो खण्ड आधिकारिक सूचना अनुसार बन्द छ। यात्रा अघि प्रहरी (१००) मा बुझ्नुहोस्।", "This section is blocked by official notice. Check with police (100) before you travel."); sim.paused = true; sim.v = 0; }
            sim.v += clamp(target - sim.v, -5.5 * dt, 2.4 * dt); sim.s += sim.v * dt * sim.warp; cars.forEach((c) => { c.s += c.dir * 12 * c.k * dt * Math.min(sim.warp, 4); if (c.s > LEN) c.s -= LEN; if (c.s < 0) c.s += LEN; }); }
          else sim.s += Math.max(140, LEN / 70) * dt * sim.warp;
          if (sim.s >= LEN - 6) { sim.s = LEN - 6; sim.paused = true; sim.v = 0; sim.stop = T("पुगियो।", "You have arrived."); }
        }
        const a = at(sim.s), ah = at(sim.s + (drive ? 30 : 700)), want = Math.atan2(ah.x - a.x, ah.y - a.y); let d = want - cam.yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
        const e = Math.min(1, dt * (drive ? 2.6 + sim.warp * 0.3 : 1.4)), k = Math.min(1, dt * (drive ? 6 : 3));
        cam.yaw += d * e; cam.tx += (a.x + a.dx * (drive ? 6 : 350) - cam.tx) * k; cam.ty += (a.y + a.dy * (drive ? 6 : 350) - cam.ty) * k; cam.tz += (a.z + (drive ? 1.6 : 0) - cam.tz) * k;
        cam.dist += ((drive ? 19 : 1000) - cam.dist) * Math.min(1, dt * 1.6); cam.pitch += ((drive ? 12 : 21) * RAD - cam.pitch) * Math.min(1, dt * 1.6);
        dirty = true; if (t - hudT > 220) { hudT = t; hudDraw(); }
      }
      if (dirty) draw();
      if (vis && sim) raf = requestAnimationFrame(frame);
    }
    const kick = () => { dirty = true; if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    const start = (mode) => { sim = { mode, s: 0, v: 0, want: 40, warp: mode === "drive" ? (LEN > 30000 ? 5 : 1) : 1, paused: false, stop: "", hard: false }; text(); hudDraw(); if (G.pulse && G.pulse.track) G.pulse.track("drive3d-" + mode); kick(); };
    const end = () => { if (!sim) return; sim = null; touched = false; cam = Object.assign({}, HOME); text(); hudDraw(); kick(); };
    bFly.onclick = () => start("fly"); bDrive.onclick = () => start("drive");
    el.querySelectorAll(".rsctl button").forEach((b) => (b.onclick = () => { const a = b.dataset.a; if (a === "sun") { forceDay = !forceDay; light = sun(forceDay); b.classList.toggle("on", forceDay); return kick(); } if (sim) return end();
      touched = a !== "home"; if (a === "in") cam.dist = Math.max(60, cam.dist / 1.5); else if (a === "out") cam.dist = Math.min(MAXD, cam.dist * 1.5); else if (a === "rot") cam.yaw += 30 * RAD; else cam = Object.assign({}, HOME); kick(); }));
    cv.addEventListener("keydown", (e) => { if (!sim) return; const k = { ArrowUp: "fast", ArrowDown: "slow", " ": "pause", Escape: "end" }[e.key]; if (k) { e.preventDefault(); key(k); } });
    const pts = new Map(); let pinch = 0;
    cv.addEventListener("pointerdown", (e) => { pts.set(e.pointerId, [e.clientX, e.clientY]); try { cv.setPointerCapture(e.pointerId); } catch (x) {} });
    cv.addEventListener("pointermove", (e) => {
      const p = pts.get(e.pointerId); if (!p || sim) return; touched = true; const dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) cam.dist = clamp(cam.dist * pinch / d, 60, MAXD); pinch = d; }
      else if (e.pointerType === "touch" || e.shiftKey || e.buttons === 2) { cam.yaw += dx * 0.006; if (e.pointerType !== "touch") cam.pitch = clamp(cam.pitch + dy * 0.004, 8 * RAD, 82 * RAD); }
      else { const k = cam.dist / Fpx, sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw), fy = dy / Math.max(0.35, Math.sin(cam.pitch)); cam.tx = clamp(cam.tx + (-dx * cy + fy * sy) * k, bx0 - 6000, bx1 + 6000); cam.ty = clamp(cam.ty + (dx * sy + fy * cy) * k, by0 - 6000, by1 + 6000); const z = ground(cam.tx, cam.ty, 0); if (z === z) cam.tz = z; }
      kick();
    });
    const up = (e) => { pts.delete(e.pointerId); pinch = 0; }; cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
    cv.addEventListener("contextmenu", (e) => e.preventDefault());
    cv.addEventListener("wheel", (e) => { if (sim || (!e.ctrlKey && !e.metaKey)) return; e.preventDefault(); touched = true; cam.dist = clamp(cam.dist * (e.deltaY > 0 ? 1.15 : 0.87), 60, MAXD); kick(); }, { passive: false });
    cv.addEventListener("webglcontextlost", (e) => e.preventDefault());
    if (window.ResizeObserver) new ResizeObserver(() => { if (!el.isConnected) return; size(); kick(); }).observe(el);
    if (window.IntersectionObserver) new IntersectionObserver((en) => { vis = en[0].isIntersecting; if (vis) kick(); }).observe(el);
    G.onLang(() => { if (!el.isConnected) return; text(); hudDraw(); kick(); });
    size(); text(); kick();
    return { end, len: LEN, approx };
  }
  /* the same road as numbers, for the short route view: distance and height along it, sections, bridges and tunnels */
  function course(o) {
    return Promise.all(o.legs.map((l) => G.json("data/geo/drive/" + l.id + ".json"))).then((packs) => {
      const fr = packs[0].frame, fwd = (ll) => [(ll[1] - fr[0]) * fr[2], (ll[0] - fr[1]) * fr[3]], pts = [], zones = [], runs = [], feats = []; let S = 0, approx = false, unpaved = 0;
      o.legs.forEach((l, li) => { const J = packs[li], n = J.road.length / 3; approx = approx || J.approx;
        const nearI = (ll) => { if (!ll) return -1; const q = fwd(ll); let b = 0, bd = 1e18; for (let i = 0; i < n; i++) { const d = (J.road[i * 3] - q[0]) ** 2 + (J.road[i * 3 + 1] - q[1]) ** 2; if (d < bd) { bd = d; b = i; } } return b; };
        let i0 = nearI(l.from), i1 = nearI(l.to); if (i0 < 0) i0 = 0; if (i1 < 0) i1 = n - 1; if (i0 === i1) { i0 = 0; i1 = n - 1; } const dir = i1 > i0 ? 1 : -1, s0 = S, at = {};
        for (let i = i0; i !== i1 + dir; i += dir) { if (i !== i0) S += Math.abs(J.len[i] - J.len[i - dir]); at[i] = S; pts.push([S, J.road[i * 3 + 2] / 10, J.road[i * 3], J.road[i * 3 + 1]]); }
        zones.push({ s0, s1: S, status: STC[l.status] ? l.status : "none", name: l.name, approx: J.approx });
        const la = J.len[i0], lo2 = Math.min(la, J.len[i1]), hi2 = Math.max(la, J.len[i1]); (J.feat || []).forEach(([d, k]) => { if (d >= lo2 && d <= hi2) feats.push({ s: s0 + Math.abs(d - la), k }); }); (J.unpaved || []).forEach(([d0, d1]) => { const c0 = Math.max(lo2, d0), c1 = Math.min(hi2, d1); if (c1 > c0) unpaved += c1 - c0; });
        J.runs.forEach((r) => { if (at[r[0]] != null && at[r[1]] != null) runs.push({ s0: Math.min(at[r[0]], at[r[1]]), s1: Math.max(at[r[0]], at[r[1]]), kind: r[2], name: r[3] }); }); });
      let climb = 0, drop = 0, hi = pts[0], lo = pts[0]; for (let i = 1; i < pts.length; i++) { const d = pts[i][1] - pts[i - 1][1]; if (d > 0) climb += d; else drop -= d; if (pts[i][1] > hi[1]) hi = pts[i]; if (pts[i][1] < lo[1]) lo = pts[i]; }
      const places = (o.places || []).map((p) => { const q = fwd(p.ll); let b = 0, bd = 1e18; pts.forEach((t, i) => { const d = (t[2] - q[0]) ** 2 + (t[3] - q[1]) ** 2; if (d < bd) { bd = d; b = i; } }); return { ne: p.ne, en: p.en, s: pts[b][0], z: pts[b][1], near: bd < 3000 * 3000 }; }).filter((p) => p.near);
      return { len: S, pts, zones, runs: runs.sort((a, b) => a.s0 - b.s0), places, approx, climb, drop, hi, lo, feats, unpaved };
    });
  }
  G.drive3d = { open, pack, course, STHEX, STN };
})();
