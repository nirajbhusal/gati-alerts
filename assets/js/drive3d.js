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
  const STC = { open: [0.09, 0.64, 0.29], oneway: [0.96, 0.62, 0.04], blocked: [0.86, 0.15, 0.15], none: [0.53, 0.85, 0.63], trail: [0.95, 0.55, 0.12] };
  const STHEX = { open: "#16a34a", oneway: "#f59e0b", blocked: "#dc2626", none: "#86D8A0", trail: "#F28C1E" };
  const STN = { open: ["खुला", "Open"], oneway: ["एकतर्फी / आंशिक", "One-way / partly open"], blocked: ["बन्द", "Blocked"], none: ["आधिकारिक स्थिति छैन", "No official status"], trail: ["पदमार्ग", "Trail"] };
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
  const NOISE = "float hash(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}" +
    "float vnz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}" +
    "float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<" + (coarse ? 2 : 4) + ";i++){s+=a*vnz(p);p=p*2.03+17.;a*=.5;}return s;}";
  const FOG = "uniform vec3 uHor,uZen;uniform float uFog;vec3 fog(vec3 c,float d){float f=1.-exp(-pow(d*uFog,1.5));return mix(c,mix(uHor,uZen,.22),clamp(f,0.,1.));}";
  const VS_T = "attribute vec3 p;attribute vec3 n;attribute float e;uniform mat4 vp;uniform vec3 eye;varying vec3 vp_;varying vec3 vn;varying float vd,ve;void main(){vp_=p;vn=n;ve=e;vd=distance(p,eye);gl_Position=vp*vec4(p,1.);}";
  /* ground: forest and terraced fields by height and slope, rock on steep faces, snow high up; all procedural, none of it mapped land cover */
  const FS_T = "precision highp float;varying vec3 vp_;varying vec3 vn;varying float vd,ve;uniform vec3 uSun,uSunC,uAmb;" + FOG + NOISE +
    "void main(){vec3 n=normalize(vn);float h=vp_.z,sl=1.-n.z;float big=fbm(vp_.xy/900.),mid=fbm(vp_.xy/140.),fine=vnz(vp_.xy/7.);" +
    "vec3 forest=mix(vec3(.15,.31,.16),vec3(.29,.45,.21),mid);vec3 field=mix(vec3(.58,.64,.33),vec3(.74,.70,.43),mid);vec3 terai=mix(vec3(.66,.70,.40),vec3(.50,.62,.32),mid);" +
    "float fm=smoothstep(.50,.60,big)*(1.-smoothstep(.16,.34,sl))*(1.-smoothstep(1900.,2600.,h));vec3 c=mix(forest,field,fm);" +
    "float ter=smoothstep(0.,.14,abs(fract(h/7.)-.5));c*=mix(1.,.84+.16*ter,fm*smoothstep(.03,.12,sl)*(1.-smoothstep(600.,2500.,vd)));" +
    "c=mix(terai,c,smoothstep(150.,420.,h));c=mix(c,vec3(.50,.47,.36),smoothstep(2900.,3700.,h));" +
    "c=mix(c,mix(vec3(.45,.41,.36),vec3(.58,.54,.48),mid),smoothstep(.30,.58,sl)*.85);c=mix(c,vec3(.95,.96,.98),smoothstep(4400.,5100.,h-sl*600.));" +
    "c*=.9+.2*fine*(1.-smoothstep(60.,900.,vd));" +
    "vec3 l=uAmb*(.72+.28*n.z)+uSunC*max(dot(n,uSun),0.)*.95;gl_FragColor=vec4(mix(mix(uHor,uZen,.22),fog(c*l,vd),smoothstep(0.,1.,ve)),1.);}";
  const VS_R = "attribute vec3 p;attribute vec2 sd;attribute vec3 a;attribute vec4 zc;uniform mat4 vp;uniform vec3 eye;uniform float uF,uPx,uReal;varying vec2 va,vw;varying float vs,vd,vf;varying vec4 vz;" +
    "void main(){vec4 c=vp*vec4(p,1.);float hw=max(uReal,uPx*c.w/uF);vec3 q=p+vec3(sd*a.x*hw*1.42,.6+hw*.02);vec3 tc=normalize(eye-q);vec4 o=vp*vec4(q,1.);vec4 o2=vp*vec4(q+tc*min(max(0.,hw-4.)*2.5+1.2,distance(q,eye)*.3),1.);" +
    "va=vec2(a.x*1.42,hw);vw=q.xy;vs=a.y;vf=a.z;vz=zc;vd=distance(q,eye);gl_Position=vec4(o.xy,o2.z/o2.w*o.w,o.w);}";
  /* road: grained asphalt with wheel tracks and worn paint; gravel shoulders in a drive, the status colour as the edge band from afar */
  const FS_R = "precision highp float;varying vec2 va,vw;varying float vs,vd,vf;varying vec4 vz;uniform vec3 uSunC,uAmb;uniform float uBand,uOver,uTrail,uThr,uEnd;" + FOG + NOISE +
    "void main(){float x=abs(va.x),hw=va.y;if(vf>5.5){if(x>1.||fract(vs/70.)<.45)discard;gl_FragColor=vec4(fog(vec3(.16,.17,.2)*(uAmb+uSunC*.7),vd),1.);return;}if(vf>4.5)discard;if(vf>3.5){if(x>1.)discard;float gr=fbm(vw/2.3);vec3 rc=vec3(.22,.22,.24)+(gr-.5)*.07;float d0=vs-uThr,d1=uEnd-vs;" +
    "if(x<.035&&fract(vs/60.)<.5&&d0>70.&&d1>70.)rc=vec3(.93);if(x>.9&&x<.95)rc=vec3(.9);if(((d0>6.&&d0<36.)||(d1>6.&&d1<36.))&&x<.82&&fract(x*5.5)<.55)rc=vec3(.93);" +
    "if(((d0>150.&&d0<172.)||(d1>150.&&d1<172.))&&x>.3&&x<.6)rc=vec3(.93);gl_FragColor=vec4(fog(rc*(uAmb+uSunC*.75),vd),1.);return;}float g=fbm(vw/1.7),g2=vnz(vw/.33),nearv=1.-smoothstep(40.,260.,vd);vec3 c=vec3(.25,.25,.27)+((g-.5)*.08+(g2-.5)*.05)*nearv;" +
    "c*=1.-.09*exp(-pow((x-.5)/.17,2.))*nearv;if(vf>2.5)c=mix(vec3(.50,.42,.31),vec3(.61,.53,.41),g)+(g2-.5)*.09*nearv;else if(vf>1.5)c*=.62;else if(vf>.5)c=vec3(.41,.41,.43)+(g-.5)*.05;" +
    "if(uTrail>.5)c=mix(vec3(.50,.42,.31),vec3(.63,.55,.43),g)+(g2-.5)*.1*nearv;float per=max(18.,hw*4.),w=mix(1.,.72+.28*vnz(vw/.8),nearv);if(vf<2.5&&uTrail<.5){if(x<.042&&fract(vs/per)<.45)c=mix(c,vec3(.93,.91,.84),w);if(x>.87&&x<.92)c=mix(c,vec3(.9,.9,.86),w*.92);}" +
    "vec3 l=uAmb+uSunC*.75;if(x>1.){if(uOver>.5){c=vec3(.17,.17,.2);if(x>1.1){c=vz.rgb;l=max(l,vec3(.8));}}else{if(x>uBand||uTrail>.5)discard;c=mix(vec3(.44,.40,.34),vec3(.56,.52,.45),g2);if(vf>.5&&vf<1.5)c=vec3(.76,.76,.78);}}" +
    "gl_FragColor=vec4(fog(c*l,vd),1.);}";
  const VS_B = "attribute vec3 p;attribute vec4 c;uniform mat4 vp;uniform vec3 eye;varying vec4 vc;varying vec3 vw;varying float vd;void main(){vc=c;vw=p;vd=distance(p,eye);vec4 o=vp*vec4(p,1.);vec4 o2=vp*vec4(p+normalize(eye-p)*min(2.6,vd*.3),1.);gl_Position=vec4(o.xy,o2.z/o2.w*o.w,o.w);}";
  /* solids: flag 0 lit, 1 glows (lamps, paint), .25 a building wall (windows drawn in), .6 a shadow */
  const FS_B = "precision highp float;varying vec4 vc;varying vec3 vw;varying float vd;uniform vec3 uSunC,uAmb;uniform float uNight;" + FOG + NOISE +
    "void main(){float fl=vc.a;if(fl>.5&&fl<.7){gl_FragColor=vec4(0.,0.,0.,.30*exp(-pow(vd*uFog,1.5)));return;}vec3 l=uAmb+uSunC*.78;vec3 c=fl>.9?vc.rgb:vc.rgb*l;float dd=fl>.9?vd*.5:vd;" +
    "if(fl>.2&&fl<.3){float h1=(vw.x*.8+vw.y*.6)/2.7,fy=fract(vw.z/3.1),fx=fract(h1);float win=step(.30,fy)*step(fy,.72)*step(.22,fx)*step(fx,.78)*(1.-smoothstep(260.,600.,vd));" +
    "vec3 gl2=uNight>.5?mix(vec3(.05,.06,.09),vec3(1.,.80,.42),step(.55,hash(floor(vec2(h1,vw.z/3.1))))):vec3(.20,.27,.33)*l;c=mix(c,gl2,win*.9);}" +
    "gl_FragColor=vec4(fog(c,dd),1.);}";
  const VS_S = "attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,.9999,1.);}";
  /* sky: gradient, the sun (or moon) where it really is, and drifting cloud */
  const FS_S = "precision highp float;varying vec2 v;uniform vec3 uZen,uHor,uFw,uRt,uUp,uSun,uSunC;uniform vec2 uTan;uniform float uT,uNight;" + NOISE +
    "void main(){vec3 d=normalize(uFw+uRt*v.x*uTan.x+uUp*v.y*uTan.y);vec3 haze=mix(uHor,uZen,.22);vec3 c=mix(uHor,uZen,pow(clamp(d.z,0.,1.),.55));" +
    "float sd=max(dot(d,uSun),0.);c+=uSunC*(pow(sd,900.)*2.5+pow(sd,14.)*.20)*(uNight>.5?.6:1.);" +
    "if(d.z>.015){vec2 uv=d.xy/(d.z+.09)*1.25+uT*vec2(.006,.002);float cl=smoothstep(.50,.78,fbm(uv));c=mix(c,mix(vec3(1.),uHor,.3)*(uNight>.5?.22:1.),cl*smoothstep(.015,.22,d.z)*.78);}" +
    "if(d.z<0.)c=haze;gl_FragColor=vec4(c,1.);}";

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
    const R = [], zones = [], runs = [], feats = [], unp = [], wayp = []; let S = 0, approx = false;
    o.legs.forEach((l, li) => {
      const P = PK[li], J = P.J, n = J.road.length / 3, pt = (i) => [J.road[i * 3], J.road[i * 3 + 1], J.road[i * 3 + 2] / 10];
      const nearI = (ll) => { if (!ll) return -1; const q = fwd(ll); let b = 0, bd = 1e18; for (let i = 0; i < n; i++) { const d = (J.road[i * 3] - q[0]) ** 2 + (J.road[i * 3 + 1] - q[1]) ** 2; if (d < bd) { bd = d; b = i; } } return b; };
      let i0 = nearI(l.from), i1 = nearI(l.to); if (i0 < 0) i0 = 0; if (i1 < 0) i1 = n - 1; if (i0 === i1) { i0 = 0; i1 = n - 1; } if (l.up && J.road[i0 * 3 + 2] > J.road[i1 * 3 + 2]) { const t0 = i0; i0 = i1; i1 = t0; }
      const dir = i1 > i0 ? 1 : -1, s0 = S; approx = approx || J.approx;
      const fl = new Array(n).fill(null); J.runs.forEach((r) => { for (let i = r[0]; i <= r[1]; i++) fl[i] = r; });
      for (let i = i0; i !== i1 + dir; i += dir) { const p = pt(i); if (R.length) { const a = R[R.length - 1]; const d = i === i0 ? Math.hypot(a.x - p[0], a.y - p[1]) : Math.abs(J.len[i] - J.len[i - dir]); if (i === i0 && d < 2) continue; S += d; }
        let z = hOf(P, p[0], p[1]); if (z !== z) z = p[2]; const run = fl[i], deep = !!run && run[2] === "t" && Math.abs(J.len[run[1]] - J.len[run[0]]) >= 150; if (run && run[2] === "b") z = Math.max(z, p[2]); else if (deep) z = p[2];   /* a tunnel of 150 m or more runs at its own height under the hill; a short underpass stays on the surface */
        R.push({ x: p[0], y: p[1], z, zr: p[2], s: S, leg: li, run, deep }); bx0 = Math.min(bx0, p[0]); bx1 = Math.max(bx1, p[0]); by0 = Math.min(by0, p[1]); by1 = Math.max(by1, p[1]); }
      const stt = STC[l.status] ? l.status : "none"; zones.push({ s0, s1: S, status: stt, name: l.name, approx: J.approx, slide: l.slide });
      const la = J.len[i0], lo = Math.min(la, J.len[i1]), hi = Math.max(la, J.len[i1]);   /* real things on the road, from OpenStreetMap: crossings, signals, speed breakers, stops; and unpaved stretches */
      (J.feat || []).forEach(([d, k]) => { if (d >= lo && d <= hi) feats.push({ s: s0 + Math.abs(d - la), k }); });
      (J.places || []).forEach(([d, nm, rk]) => { if (d >= lo && d <= hi) { const t = String(nm).split("|"); wayp.push({ s: s0 + Math.abs(d - la), en: t[0], ne: t[1] || t[0], rk }); } });   /* named places along the road, from OpenStreetMap */
      (J.unpaved || []).forEach(([d0, d1]) => { if (d1 >= lo && d0 <= hi) { const a = s0 + Math.abs(Math.max(lo, Math.min(hi, d0)) - la), b = s0 + Math.abs(Math.max(lo, Math.min(hi, d1)) - la); unp.push({ s0: Math.min(a, b), s1: Math.max(a, b) }); } });
    });
    R.forEach((p, i) => { if (p.run && (!i || R[i - 1].run !== p.run)) { let j = i; while (j + 1 < R.length && R[j + 1].run === p.run) j++; runs.push({ s0: p.s, s1: R[j].s, kind: p.run[2], name: String(p.run[3] || "").split("|")[G.lang === "ne" ? 1 : 0] || String(p.run[3] || "").split("|")[0], deep: p.deep }); } });
    const LEN = S, OX = (bx0 + bx1) / 2, OY = (by0 + by1) / 2, trail = !!o.trail, air = packs.length === 1 && packs[0].air ? packs[0].air : null;   /* a trekking route: a footpath, walked, with no traffic or road furniture */
    const signs = (o.trail || air ? [] : zones).map((z) => ({ s: Math.min(S, z.s0 + 45), status: z.status, text: () => `${z.name || ""} · ${T(...STN[z.status])}` }));
    /* marked stretches: a place on the road that an official notice names, such as a daily timed closure */
    const marks = (o.marks || []).map((m) => { const near = (ll) => { const q = fwd(ll); let b = 0, bd = 1e18; for (let i = 0; i < R.length; i++) { const d = (R[i].x - q[0]) ** 2 + (R[i].y - q[1]) ** 2; if (d < bd) { bd = d; b = i; } } return bd < 600 * 600 ? R[b].s : null; }, a = near(m.a), b = near(m.b);
      return a == null || b == null || Math.abs(a - b) < 50 ? null : { s0: Math.min(a, b), s1: Math.max(a, b), text: m.text, stop: m.stop, win: m.win, slide: m.slide }; }).filter(Boolean);
    marks.forEach((m) => { signs.push({ s: Math.max(0, m.s0 - 30), status: "oneway", stop: m.stop, text: () => m.text() }); signs.push({ s: Math.min(S, m.s1 + 30), status: "open", text: () => T("बन्द हुने खण्ड सकियो", "End of the closure stretch") }); });
    const markAt = (s) => marks.find((m) => s >= m.s0 && s <= m.s1);
    const slides = [...marks.filter((m) => m.slide).map((m) => ({ s: Math.min(S, m.s0 + 16), full: !!m.stop })), ...zones.filter((z) => z.status === "blocked" && z.slide).map((z) => ({ s: Math.min(S, z.s0 + 110), full: true }))];
    const idx = (s) => { let lo = 0, hi = R.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (R[m].s <= s) lo = m; else hi = m; } return lo; };
    const at = (s) => { s = clamp(s, 0, LEN); const lo = idx(s), hi = Math.min(R.length - 1, lo + 1), a = R[lo], b = R[hi], t = (s - a.s) / ((b.s - a.s) || 1), dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1; return { x: a.x + dx * t, y: a.y + dy * t, z: a.z + (b.z - a.z) * t, zr: a.zr + (b.zr - a.zr) * t, dx: dx / L, dy: dy / L, leg: a.leg }; };
    const zoneAt = (s) => zones.find((z) => s >= z.s0 && s <= z.s1), runAt = (s) => runs.find((r) => s >= r.s0 - 20 && s <= r.s1 + 20);
    const grade = (s) => { const a = at(s - 60), b = at(s + 90); return (b.zr - a.zr) / 150 * 100; };
    const bend = (s, d) => { const a = at(s), b = at(s + d); let t = Math.atan2(b.dx, b.dy) - Math.atan2(a.dx, a.dy); while (t > Math.PI) t -= 2 * Math.PI; while (t < -Math.PI) t += 2 * Math.PI; return t / RAD; };
    const ground = (x, y, li) => { let z = hOf(PK[li], x, y); if (z === z) return z; for (const P of uniq) { z = hOf(P, x, y); if (z === z) return z; } return NaN; };
    const pls = (o.places || []).map((p) => { const q = fwd(p.ll); let b = 0, bd = 1e18; for (let i = 0; i < R.length; i++) { const d = (R[i].x - q[0]) ** 2 + (R[i].y - q[1]) ** 2; if (d < bd) { bd = d; b = i; } } return { ne: p.ne, en: p.en, s: R[b].s, x: R[b].x, y: R[b].y, z: R[b].z, near: bd < 3000 * 3000 }; }).filter((p) => p.near);
    const own = pls.slice(); wayp.forEach((w) => { if (own.some((p) => Math.abs(p.s - w.s) < 1500 || p.en === w.en)) return; const m = at(w.s); pls.push({ ne: w.ne, en: w.en, s: w.s, x: m.x, y: m.y, z: m.z, near: true, way: true, rk: w.rk }); }); pls.sort((a, b) => a.s - b.s);   /* the places passed on the way, between the ones the page itself names */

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
    for (let i = 0; i < R.length; i++) { const a = R[i], b = R[Math.min(R.length - 1, i + 1)], p0 = R[Math.max(0, i - 1)]; const z = zoneAt(a.s) || zones[0], zc = marks.some((m) => a.s >= m.s0 && a.s <= m.s1) ? STC.oneway : STC[z.status], f = air ? (a.s < air.thr - 1 ? 5 : 4) : a.run ? (a.run[2] === "t" ? 2 : 1) : unp.some((q) => a.s >= q.s0 && a.s <= q.s1) ? 3 : 0;
      let tx = b.x - p0.x, ty = b.y - p0.y; const L = Math.hypot(tx, ty) || 1; tx /= L; ty /= L; push(a.x, a.y, a.z, -ty, tx, a.s, f, zc);
      if (i < R.length - 1) { const d = Math.hypot(b.x - a.x, b.y - a.y), k = Math.floor(d / 25); const ex = (b.x - a.x) / (d || 1), ey = (b.y - a.y) / (d || 1);
        for (let q = 1; q <= k; q++) { const t = q / (k + 1), x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t; let zz = ground(x, y, a.leg); const lin = a.z + (b.z - a.z) * t; if (zz !== zz || a.run) zz = lin; push(x, y, Math.max(zz, a.run && a.run[2] === "b" ? lin : zz), -ey, ex, a.s + (b.s - a.s) * t, f, zc); } } }
    /* where a tunnel runs, its line is also laid on the surface as a dashed trace, for the far and 2D views */
    const ri2 = []; { let first = true; for (let i = 0; i < R.length; i++) { const a = R[i]; if (!a.deep) { first = true; continue; } const b = R[Math.min(R.length - 1, i + 1)], p0 = R[Math.max(0, i - 1)]; let tx = b.x - p0.x, ty = b.y - p0.y; const L = Math.hypot(tx, ty) || 1; tx /= L; ty /= L;
        const g2 = ground(a.x, a.y, a.leg); for (const sd of [-1, 1]) rv.push(a.x - OX, a.y - OY, g2 === g2 ? g2 : a.z, -ty, tx, sd, a.s, 6, 0.2, 0.2, 0.24, 1); vn += 2; if (!first) ri2.push(vn - 4, vn - 3, vn - 2, vn - 3, vn - 1, vn - 2); first = false; } }
    const RV = buf(new Float32Array(rv)), RI = buf(new Uint32Array(ri.concat(ri2)), gl.ELEMENT_ARRAY_BUFFER), RN = ri.length, RN2 = ri2.length;
    const SKY = buf(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])), BOX = gl.createBuffer(), TREE = gl.createBuffer(), SHB = gl.createBuffer(), SHD = gl.createBuffer(); let treeN = 0, shN = 0, treeAt = -1e9;

    /* ---------- page furniture ---------- */
    el.classList.add("rsbox", "d3");
    el.innerHTML = `<div class="d3labs" aria-hidden="true"></div><p class="d3now" hidden></p>
      <div class="rsctl"><button type="button" data-a="in" aria-label="${T("ठूलो", "Zoom in")}">+</button><button type="button" data-a="out" aria-label="${T("सानो", "Zoom out")}">−</button><button type="button" data-a="rot" aria-label="${T("घुमाउनुहोस्", "Rotate")}">⟳</button><button type="button" data-a="home" aria-label="${T("सुरुको दृश्य", "Reset view")}">⌂</button><button type="button" data-a="sun" aria-label="${T("दिनको उज्यालो", "Daylight")}">☀</button></div>
      <div class="d3acts"><button type="button" class="rsdrive" data-m="fly"></button><button type="button" class="rsdrive rsalt" data-m="drive"></button></div><div class="d3cock" hidden aria-hidden="true"><i class="pl"></i><i class="pr"></i><div class="dash"><div class="vent"><i></i><i></i></div><div class="clu"><svg class="spd" viewBox="0 0 120 120"><circle cx="60" cy="60" r="56" class="face"/><g class="tk"><line x1="60" y1="12" x2="60" y2="20" transform="rotate(-120 60 60)"/><line x1="60" y1="12" x2="60" y2="16" transform="rotate(-108 60 60)"/><line x1="60" y1="12" x2="60" y2="20" transform="rotate(-96 60 60)"/><line x1="60" y1="12" x2="60" y2="16" transform="rotate(-84 60 60)"/><line x1="60" y1="12" x2="60" y2="20" transform="rotate(-72 60 60)"/><line x1="60" y1="12" x2="60" y2="16" transform="rotate(-60 60 60)"/><line x1="60" y1="12" x2="60" y2="20" transform="rotate(-48 60 60)"/><line x1="60" y1="12" x2="60" y2="16" transform="rotate(-36 60 60)"/><line x1="60" y1="12" x2="60" y2="20" transform="rotate(-24 60 60)"/><line x1="60" y1="12" x2="60" y2="16" transform="rotate(-12 60 60)"/><line x1="60" y1="12" x2="60" y2="20" transform="rotate(0 60 60)"/><line x1="60" y1="12" x2="60" y2="16" transform="rotate(12 60 60)"/><line x1="60" y1="12" x2="60" y2="20" transform="rotate(24 60 60)"/><line x1="60" y1="12" x2="60" y2="16" transform="rotate(36 60 60)"/><line x1="60" y1="12" x2="60" y2="20" transform="rotate(48 60 60)"/><line x1="60" y1="12" x2="60" y2="16" transform="rotate(60 60 60)"/><line x1="60" y1="12" x2="60" y2="20" transform="rotate(72 60 60)"/><line x1="60" y1="12" x2="60" y2="16" transform="rotate(84 60 60)"/><line x1="60" y1="12" x2="60" y2="20" transform="rotate(96 60 60)"/><line x1="60" y1="12" x2="60" y2="16" transform="rotate(108 60 60)"/><line x1="60" y1="12" x2="60" y2="20" transform="rotate(120 60 60)"/></g><line class="ndl" x1="60" y1="64" x2="60" y2="20"/><circle cx="60" cy="60" r="5" class="cap"/></svg><b class="dkm"></b><small>km/h</small></div><svg class="whl" viewBox="0 0 200 200"><circle cx="100" cy="100" r="84" class="rim"/><path class="spk" d="M100 100 24 86M100 100 176 86M100 100v80"/><circle cx="100" cy="100" r="26" class="hub"/></svg></div></div><div class="rshud" hidden></div><p class="rsnote"></p>`;
    cv.className = "rscv"; cv.setAttribute("role", "img"); cv.setAttribute("aria-label", T(`${o.label} को वास्तविक सडक दृश्य`, `Real road view: ${o.label}`)); cv.tabIndex = 0; el.prepend(cv);
    const cock = el.querySelector(".d3cock"), whl = el.querySelector(".d3cock .whl"), ndl = el.querySelector(".d3cock .ndl"), dkm = el.querySelector(".d3cock .dkm"); let steer = 0;
    const labs = el.querySelector(".d3labs"), hud = el.querySelector(".rshud"), note = el.querySelector(".rsnote"), bFly = el.querySelector("[data-m=fly]"), bDrive = el.querySelector("[data-m=drive]");
    /* the Gati mark on the scene's own markers: the pin on a place a notice names, and the boards on the road */
    const MARK = `<img class="d3mark" src="${G.root}assets/img/brand/mark-192.png" width="22" height="22" alt="Gati">`;
    const mkLab = (p) => { const d = document.createElement("span"); d.className = "d3lab" + (p.pin ? " d3pin" : "") + (p.way ? " d3way" : ""); labs.appendChild(d); return d; }, labEls = [];   /* made on first use: the banner adds its own pin to the list later */
    const signEls = signs.map((sg) => { const d = document.createElement("span"); d.className = "d3sign st-" + sg.status; d.style.display = "none"; labs.appendChild(d); return d; });

    /* ---------- camera ---------- */
    const foc = o.focus != null ? marks[o.focus] : null;
    if (foc) { bx0 = by0 = 1e12; bx1 = by1 = -1e12; R.forEach((p) => { if (p.s < foc.s0 - 400 || p.s > foc.s1 + 400) return; bx0 = Math.min(bx0, p.x); bx1 = Math.max(bx1, p.x); by0 = Math.min(by0, p.y); by1 = Math.max(by1, p.y); });
      const m = at(Math.min(S, foc.s0 + 16)); pls.push({ ne: o.label, en: o.label, s: Math.min(S, foc.s0 + 16), x: m.x, y: m.y, z: m.z, near: true, pin: true, st: foc.stop ? "c" : foc.win ? "o" : "" }); }
    const spotS = foc ? Math.min(S, foc.s0 + 16) : 0;
    /* a route opened zoomed in: on the place a notice names if there is one on the way, else on where the route starts */
    const zoomS = marks[0] ? Math.min(S, marks[0].s0 + 16) : Math.min(S, 180);
    const startS = o.startAt != null ? clamp(+o.startAt || 0, 0, S - 20) : foc ? Math.max(0, foc.s0 - 900) : 0, endS = o.endAt != null ? clamp(+o.endAt || 0, startS + 50, S - 6) : S - 6, clipped = o.endAt != null;   /* a caller may cut the ride to one stretch */
    /* a trek's own scenery. Suspension bridges stand where the trail dips to a low point and climbs again (where it would cross a stream); tea houses stand at the places the map names. Both are illustration: neither is a mapped bridge or lodge. */
    const tbr = [], tea = [];
    if (o.trail) { const Z = [], st = 50; for (let q = 0; q <= S; q += st) Z.push(at(q).z); const W1 = 12, W2 = 30;
      for (let i = W2; i < Z.length - W2; i++) { let low = true; for (let j = i - W1; j <= i + W1 && low; j++) if (Z[j] < Z[i]) low = false; if (!low) continue; let m0 = -1e9, m1 = -1e9; for (let j = i - W2; j < i; j++) m0 = Math.max(m0, Z[j]); for (let j = i + 1; j <= i + W2; j++) m1 = Math.max(m1, Z[j]);
        if (m0 - Z[i] >= 45 && m1 - Z[i] >= 45 && (!tbr.length || i * st - tbr[tbr.length - 1] > 1800)) tbr.push(i * st); }
      wayp.forEach((w, i) => { if (w.s > 20 && w.s < S - 20 && !tbr.some((b) => Math.abs(b - w.s) < 60) && !tea.some((t) => Math.abs(t.s - w.s) < 250)) tea.push({ s: w.s, i }); }); }
    const props = (o.props || []).filter((p) => p.s > 0 && p.s < S);   /* a gate banner or toll booths a caller asks for: drawn as illustration, with their words */
    const propEls = props.map((p) => { const d = document.createElement("span"); d.className = "d3gate d3g-" + p.k; d.style.display = "none"; labs.appendChild(d); return d; });   /* a caller may start the ride at a given distance along the road */
    const span = Math.max(bx1 - bx0, (by1 - by0) * 1.7, 1500), east = (bx1 - bx0) >= (by1 - by0), midp = at(foc ? (foc.s0 + foc.s1) / 2 : LEN / 2);
    let W = 0, H = 0, dpr = 1, FOV = 46 * RAD;
    const HOME = { tx: (bx0 + bx1) / 2, ty: (by0 + by1) / 2, tz: midp.z, yaw: east ? 0 : 90 * RAD, pitch: 38 * RAD, dist: 0 }, MAXD = Math.max(40000, span * 2.2);
    const HOME2 = {}; let flat = false, touched = false, cam = Object.assign({}, HOME), raf = 0, last = 0, vis = true, dirty = true, sim = null, light = sun(false), forceDay = false, VP = null, eye = [0, 0, 0], Fpx = 1;
    const fit = () => { const ex = bx1 - bx0 + (foc ? 1200 : 3000), ey = by1 - by0 + (foc ? 1200 : 3000), wide = W >= H * 0.95, alongX = wide === east;   /* the long side of the road along the long side of the frame */
      HOME.yaw = alongX ? 0 : 90 * RAD; const across = alongX ? ex : ey, depth = alongX ? ey : ex, th = Math.tan(FOV / 2);
      HOME.dist = clamp(Math.max(across / (2 * th * (W / H)) * 1.22, depth / (2 * th) * 0.8), 900, MAXD);
      /* 2D: straight down, north up, the whole road in the frame */
      Object.assign(HOME2, { tx: HOME.tx, ty: HOME.ty, tz: HOME.tz, yaw: 0, pitch: 88 * RAD, dist: clamp(Math.max(ex / (2 * th * (W / H)), ey / (2 * th)) * 1.3, 900, MAXD) });
      /* a view opened for one place starts close on that place, at an angle along the road, not on the whole stretch */
      if (air) { const a = at(air.thr + air.length * 0.3); Object.assign(HOME, { tx: a.x, ty: a.y, tz: a.z, yaw: Math.atan2(a.dx, a.dy) + 0.6, pitch: 20 * RAD, dist: Math.max(480, air.length * 0.4) }); }
      if (foc || !air) { const a = at(foc ? spotS : zoomS); Object.assign(HOME, { tx: a.x, ty: a.y, tz: a.z, yaw: Math.atan2(a.dx, a.dy) + 0.55, pitch: 24 * RAD, dist: trail ? (W < 500 ? 150 : 110) : (W < 500 ? 260 : 200) }); } };   /* every view opens close on a spot; 2D shows the whole line */
    const home = () => Object.assign({}, flat ? HOME2 : HOME);
    const size = () => { const r = el.getBoundingClientRect(); dpr = Math.min(coarse ? 1.25 : 2, devicePixelRatio || 1); W = Math.max(200, r.width); H = Math.max(160, r.height); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); fit(); if (!touched && !sim) cam = home(); dirty = true; };   /* until the reader moves it, the view follows the frame */
    const proj = (x, y, z) => { const a = x - OX, b = y - OY, w = VP[3] * a + VP[7] * b + VP[11] * z + VP[15]; if (w < 1) return null; return [(VP[0] * a + VP[4] * b + VP[8] * z + VP[12]) / w * W / 2 + W / 2, H / 2 - (VP[1] * a + VP[5] * b + VP[9] * z + VP[13]) / w * H / 2, w]; };

    /* ---------- decoration: trees near the road, other vehicles ---------- */
    const hash = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
    const box = (out, c, ax, ay, hl, hw, z0, z1, col, flat) => { const nx = -ay, ny = ax, P = [[c[0] - ax * hl + nx * hw, c[1] - ay * hl + ny * hw], [c[0] + ax * hl + nx * hw, c[1] + ay * hl + ny * hw], [c[0] + ax * hl - nx * hw, c[1] + ay * hl - ny * hw], [c[0] - ax * hl - nx * hw, c[1] - ay * hl - ny * hw]];
      const v = (p, z, k) => out.push(p[0] - OX, p[1] - OY, z, col[0] * k, col[1] * k, col[2] * k, flat === true ? 1 : (flat || 0)), quad = (a, za, b, zb, c2, zc, d, zd, k) => { v(a, za, k); v(b, zb, k); v(c2, zc, k); v(a, za, k); v(c2, zc, k); v(d, zd, k); };
      quad(P[0], z1, P[1], z1, P[2], z1, P[3], z1, 1); for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 1) % 4]; quad(a, z0, b, z0, b, z1, a, z1, i % 2 ? 0.78 : 0.62); } };
    /* tapered solid with n sides (a cone when the top radius is 0): tree crowns, posts */
    const ngon = (out, c, r0, r1, z0, z1, col, n, flag) => { const sx = light.dir[0], sy = light.dir[1]; for (let i = 0; i < n; i++) { const a0 = i / n * 6.2832, a1 = (i + 1) / n * 6.2832, am = (a0 + a1) / 2, k = 0.58 + 0.42 * Math.max(0, Math.cos(am) * sx + Math.sin(am) * sy + 0.35);
        const p = (a, r, z) => out.push(c[0] + Math.cos(a) * r - OX, c[1] + Math.sin(a) * r - OY, z, col[0] * k, col[1] * k, col[2] * k, flag || 0);
        p(a0, r0, z0); p(a1, r0, z0); p(a1, r1, z1); if (r1 > 0) { p(a0, r0, z0); p(a1, r1, z1); p(a0, r1, z1); const t = (a, r) => out.push(c[0] + Math.cos(a) * r - OX, c[1] + Math.sin(a) * r - OY, z1, col[0], col[1], col[2], flag || 0); out.push(c[0] - OX, c[1] - OY, z1, col[0], col[1], col[2], flag || 0); t(a0, r1); t(a1, r1); } } };
    /* a box whose top is smaller than its base and may sit forward or back: vehicle cabins */
    const taper = (out, c, ax, ay, hl, hw, tl, tw, sh, z0, z1, col) => { const nx = -ay, ny = ax, P = (l, w2, s2) => [[c[0] + ax * (s2 - l) + nx * w2, c[1] + ay * (s2 - l) + ny * w2], [c[0] + ax * (s2 + l) + nx * w2, c[1] + ay * (s2 + l) + ny * w2], [c[0] + ax * (s2 + l) - nx * w2, c[1] + ay * (s2 + l) - ny * w2], [c[0] + ax * (s2 - l) - nx * w2, c[1] + ay * (s2 - l) - ny * w2]], B = P(hl, hw, 0), Tp = P(tl, tw, sh);
      const v = (p, z, k) => out.push(p[0] - OX, p[1] - OY, z, col[0] * k, col[1] * k, col[2] * k, 0), q = (a, za, b, zb, c2, zc, d, zd, k) => { v(a, za, k); v(b, zb, k); v(c2, zc, k); v(a, za, k); v(c2, zc, k); v(d, zd, k); };
      q(Tp[0], z1, Tp[1], z1, Tp[2], z1, Tp[3], z1, 1); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; q(B[i], z0, B[j], z0, Tp[j], z1, Tp[i], z1, i % 2 ? 0.8 : 0.6); } };
    /* shadows: the footprint swept away from the sun, laid on the ground */
    const SV = () => { const e = Math.max(0.28, light.dir[2]); return [-light.dir[0] / e, -light.dir[1] / e]; };
    const shadow = (out, c, ax, ay, hl, hw, ht, leg, zf) => { const s = SV(), L = Math.min(ht, 45), nx = -ay, ny = ax, P = [[c[0] - ax * hl + nx * hw, c[1] - ay * hl + ny * hw], [c[0] + ax * hl + nx * hw, c[1] + ay * hl + ny * hw], [c[0] + ax * hl - nx * hw, c[1] + ay * hl - ny * hw], [c[0] - ax * hl - nx * hw, c[1] - ay * hl - ny * hw]], Q = P.map((p) => [p[0] + s[0] * L, p[1] + s[1] * L]);
      const z = (p) => { if (zf != null) return zf; const g = ground(p[0], p[1], leg); return (g === g ? g : 0) + 0.25; }, v = (p) => out.push(p[0] - OX, p[1] - OY, z(p), 0, 0, 0, 0.6), q = (a, b, c2, d) => { v(a); v(b); v(c2); v(a); v(c2); v(d); };
      q(Q[0], Q[1], Q[2], Q[3]); for (let i = 0; i < 4; i++) q(P[i], P[(i + 1) % 4], Q[(i + 1) % 4], Q[i]); };
    /* real building footprints beside the road (OpenStreetMap), fetched the first time the view comes close */
    let BLD = null, bldReq = null;
    const BCOL = [[0.82, 0.6, 0.48], [0.9, 0.86, 0.77], [0.76, 0.78, 0.8], [0.87, 0.79, 0.6], [0.72, 0.8, 0.84], [0.8, 0.7, 0.62]];
    const loadBld = () => bldReq || (bldReq = Promise.all([...new Set(o.legs.map((l) => l.id))].map((id) => G.json("data/geo/drive/" + id + ".b.json").catch(() => null))).then((arr) => {
      const L = []; arr.forEach((J) => { if (!J || !J.b) return; const b = J.b; for (let i = 0; i < b.length; i += 6) L.push(b[i], b[i + 1], b[i + 2] / 10, b[i + 3] / 10, b[i + 4] * RAD, b[i + 5]); });
      BLD = new Float32Array(L); treeAt = -1e9; kick(); }));
    function trees(s) {
      loadBld();
      treeAt = s; const out = [], sh = [], a0 = Math.max(0, s - 500), a1 = Math.min(LEN, s + 2600), done = new Set();
      if (BLD) { const f0 = at(s + 700), fc = at(s + 150), dxy = (i) => (BLD[i] - fc.x) ** 2 + (BLD[i + 1] - fc.y) ** 2, near = []; for (let i = 0; i < BLD.length; i += 6) { const dx = BLD[i] - f0.x, dy = BLD[i + 1] - f0.y; if (dx > -1900 && dx < 1900 && dy > -1900 && dy < 1900) near.push([dx * dx + dy * dy, i]); }
        near.sort((u1, u2) => u1[0] - u2[0]); near.slice(0, coarse ? 1400 : 3200).forEach(([, i]) => { const x = BLD[i], y = BLD[i + 1], g = ground(x, y, f0.leg); if (g !== g) return;
          const ca = Math.cos(BLD[i + 4]), sa = Math.sin(BLD[i + 4]), ht = (BLD[i + 5] || 2) * 3.1, c = BCOL[Math.floor(hash(Math.round(x), Math.round(y)) * BCOL.length) % BCOL.length];
          box(out, [x, y], ca, sa, BLD[i + 2], BLD[i + 3], g - 1, g + ht, c, 0.25); box(out, [x, y], ca, sa, BLD[i + 2] + 0.3, BLD[i + 3] + 0.3, g + ht, g + ht + 0.35, [c[0] * 0.62, c[1] * 0.55, c[2] * 0.52]); if (dxy(i) < 700 * 700) shadow(sh, [x, y], ca, sa, BLD[i + 2], BLD[i + 3], ht, f0.leg); }); }
      for (let q = a0; q < a1; q += 28) { const p = at(q), ci = Math.round(p.x / 34), cj = Math.round(p.y / 34), town = !!air || feats.some((ft) => Math.abs(ft.s - q) < 350);   /* no invented trees where the road is marked as a built-up street */
        for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) { const k = (ci + i) + ":" + (cj + j); if (done.has(k)) continue; done.add(k); const r = hash(ci + i, cj + j); if (r > 0.16 || town) continue;
          const x = (ci + i) * 34 + (hash(cj + j, ci + i) - 0.5) * 26, y = (cj + j) * 34 + (hash(ci + i + 7, cj + j) - 0.5) * 26;
          let dmin = 1e9; for (let t = Math.max(a0, q - 220); t <= Math.min(a1, q + 220); t += 22) { const w = at(t); dmin = Math.min(dmin, Math.hypot(w.x - x, w.y - y)); } if (dmin < 13) continue;
          const z = ground(x, y, p.leg); if (z !== z || z > 3300) continue; const hgt = 7 + r * 60, wd = 2 + r * 14, g = [0.13 + r * 0.6, 0.36 + r * 0.7, 0.16 + r * 0.3], h2 = hash(cj + j + 3, ci + i);
          ngon(out, [x, y], 0.35, 0.25, z - 0.5, z + hgt * 0.35, [0.33, 0.25, 0.18], 5);
          if (z > 1700 || h2 > 0.72) { ngon(out, [x, y], wd, 0, z + hgt * 0.22, z + hgt * 0.62, g, 7); ngon(out, [x, y], wd * 0.72, 0, z + hgt * 0.48, z + hgt * 0.84, [g[0] * 1.08, g[1] * 1.08, g[2]], 7); ngon(out, [x, y], wd * 0.45, 0, z + hgt * 0.7, z + hgt, [g[0] * 1.15, g[1] * 1.15, g[2]], 7); }
          else { ngon(out, [x, y], wd * 0.75, wd * 1.25, z + hgt * 0.3, z + hgt * 0.55, [g[0] * 0.9, g[1] * 0.9, g[2] * 0.9], 7); ngon(out, [x, y], wd * 1.25, wd * 1.05, z + hgt * 0.55, z + hgt * 0.8, g, 7); ngon(out, [x, y], wd * 1.05, wd * 0.4, z + hgt * 0.8, z + hgt, [g[0] * 1.12, g[1] * 1.12, g[2]], 7); }
          shadow(sh, [x + SV()[0] * hgt * 0.3, y + SV()[1] * hgt * 0.3], 1, 0, wd, wd, hgt * 0.35, p.leg); } }
      /* roadside furniture a driver would see: delineator posts, a guard rail where the ground drops away, kilometre stones, and a board where the official status changes */
      if (!trail && !air) for (let q = Math.ceil(Math.max(0, s - 150) / 25) * 25; q < Math.min(LEN, s + 1500); q += 25) { const a = at(q), run = runAt(q); if (run) continue;
        [5.1, -5.1].forEach((off) => { const c = [a.x - a.dy * off, a.y + a.dx * off], g1 = ground(a.x - a.dy * off * 3.2, a.y + a.dx * off * 3.2, a.leg), drop = g1 === g1 && a.z - g1 > 4.5;
          box(out, c, a.dx, a.dy, 0.06, 0.06, a.z + 0.4, a.z + 1.45, [0.93, 0.93, 0.9]); box(out, c, a.dx, a.dy, 0.07, 0.07, a.z + 1.15, a.z + 1.35, off > 0 ? [0.9, 0.15, 0.12] : [0.95, 0.95, 0.95], true);
          if (drop) { const b = at(Math.min(LEN, q + 25)), c2 = [b.x - b.dy * off, b.y + b.dx * off], mx = (c[0] + c2[0]) / 2, my = (c[1] + c2[1]) / 2, L = Math.hypot(c2[0] - c[0], c2[1] - c[1]) || 1; box(out, [mx, my], (c2[0] - c[0]) / L, (c2[1] - c[1]) / L, L / 2, 0.05, (a.z + b.z) / 2 + 0.95, (a.z + b.z) / 2 + 1.25, [0.72, 0.74, 0.76]); } }); }
      for (let q = Math.ceil(Math.max(0, s - 300) / 1000) * 1000; q < Math.min(LEN, s + 2600); q += 1000) { if (!q || trail || air) continue; const a = at(q), c = [a.x - a.dy * 5.9, a.y + a.dx * 5.9]; box(out, c, a.dx, a.dy, 0.16, 0.3, a.z + 0.3, a.z + 1.0, [0.95, 0.95, 0.93]); box(out, c, a.dx, a.dy, 0.17, 0.31, a.z + 1.0, a.z + 1.22, [0.96, 0.78, 0.1], true); }
      signs.forEach((sg) => { if (sg.s < a0 || sg.s > a1) return; const a = at(sg.s), col = STC[sg.status] || [0.17, 0.36, 0.62]; [5.4, 8.6].forEach((off) => box(out, [a.x - a.dy * off, a.y + a.dx * off], a.dx, a.dy, 0.08, 0.08, a.z + 0.4, a.z + 3.2, [0.6, 0.62, 0.64]));
        box(out, [a.x - a.dy * 7, a.y + a.dx * 7], a.dx, a.dy, 0.07, 1.9, a.z + 3.0, a.z + 4.5, col, true); box(out, [a.x - a.dy * 7, a.y + a.dx * 7], a.dx, a.dy, 0.05, 2.0, a.z + 2.92, a.z + 4.58, [0.96, 0.96, 0.94], true);
        if (sg.status === "blocked" || sg.stop) for (let k = -4; k < 4; k++) box(out, [a.x - a.dy * (k + 0.5) * 1.05, a.y + a.dx * (k + 0.5) * 1.05], a.dx, a.dy, 0.12, 0.52, a.z + 1.2, a.z + 1.6, (k + 4) % 2 ? [0.95, 0.95, 0.95] : [0.86, 0.15, 0.15], true); });
      /* a landslide named by an official notice, drawn as one: a scar up the slope, earth and boulders, cones. The notice gives no exact point, so this is an illustration at the start of the stretch; the note under the view says so. */
      const fq = (p0, p1, p2, p3, col, leg) => { const zz = (p) => { const g = ground(p[0], p[1], leg); return (g === g ? g : 0) + 0.45; }, v = (p, k) => out.push(p[0] - OX, p[1] - OY, zz(p), col[0] * k, col[1] * k, col[2] * k, 0); v(p0, 1); v(p1, 1); v(p2, 0.9); v(p0, 1); v(p2, 0.9); v(p3, 0.9); };
      /* while the notice's closure is in force: an excavator at the debris, as a sign of works. An illustration, like the slide itself. */
      slides.forEach((sl) => { if (!sl.full || sl.s < a0 || sl.s > a1) return; const q = at(clamp(sl.s - 17, 0, LEN)), c = [q.x, q.y], Y = [0.96, 0.72, 0.1], DK = [0.14, 0.14, 0.16], z = q.z + 0.45, f = (d, l) => [c[0] + q.dx * d - q.dy * l, c[1] + q.dy * d + q.dx * l];
        [-1.15, 1.15].forEach((l) => box(out, f(0, l), q.dx, q.dy, 2.3, 0.36, z, z + 0.75, DK)); box(out, f(-0.2, 0), q.dx, q.dy, 1.9, 1.25, z + 0.75, z + 1.9, Y); box(out, f(-1.5, 0), q.dx, q.dy, 0.5, 1.2, z + 1.9, z + 2.3, DK); box(out, f(0.3, 0.55), q.dx, q.dy, 0.75, 0.6, z + 1.9, z + 3.2, Y); box(out, f(0.34, 0.55), q.dx, q.dy, 0.78, 0.5, z + 2.35, z + 3.0, [0.2, 0.3, 0.38]);
        for (let k = 0; k < 5; k++) box(out, f(1.5 + k * 0.95, -0.35), q.dx, q.dy, 0.6, 0.2, z + 1.9 + k * 0.72, z + 2.5 + k * 0.72, Y); for (let k = 0; k < 4; k++) box(out, f(6.1 + k * 0.5, -0.35), q.dx, q.dy, 0.34, 0.16, z + 4.4 - k * 0.95, z + 5.4 - k * 0.95, Y); box(out, f(7.9, -0.35), q.dx, q.dy, 0.6, 0.55, z + 0.5, z + 1.5, DK);
        shadow(sh, c, q.dx, q.dy, 2.6, 1.6, 2.4, q.leg, q.z + 0.68); });
      slides.forEach((sl) => { if (sl.s < a0 || sl.s > a1) return; const a = at(sl.s), gl = ground(a.x - a.dy * 24, a.y + a.dx * 24, a.leg), gr = ground(a.x + a.dy * 24, a.y - a.dx * 24, a.leg), up = gl === gl && gr === gr && gr > gl ? -1 : 1, ux = -a.dy * up, uy = a.dx * up, E1 = [0.5, 0.39, 0.28], E2 = [0.42, 0.33, 0.25];
        for (let k = 0; k < 10; k++) { const d0 = 5 + k * 9, d1 = d0 + 9.5, w0 = 12 - k * 0.95, w1 = 12 - (k + 1) * 0.95, j0 = (hash(k, 7) - 0.5) * 4, j1 = (hash(k + 1, 7) - 0.5) * 4, c0 = [a.x + ux * d0 + a.dx * j0, a.y + uy * d0 + a.dy * j0], c1 = [a.x + ux * d1 + a.dx * j1, a.y + uy * d1 + a.dy * j1];
          fq([c0[0] - a.dx * w0, c0[1] - a.dy * w0], [c0[0] + a.dx * w0, c0[1] + a.dy * w0], [c1[0] + a.dx * w1, c1[1] + a.dy * w1], [c1[0] - a.dx * w1, c1[1] - a.dy * w1], k % 2 ? E1 : E2, a.leg); }
        const mc = sl.full ? 0.5 : 6.5, mr = sl.full ? 12 : 7.5, mh = sl.full ? 3.8 : 2.6; ngon(out, [a.x + ux * mc, a.y + uy * mc], mr, 1.4, a.z + 0.2, a.z + mh, E1, 9); ngon(out, [a.x + ux * (mc + 5) + a.dx * 4, a.y + uy * (mc + 5) + a.dy * 4], mr * 0.7, 1, a.z + 0.2, a.z + mh * 1.25, E2, 8);
        for (let i = 0; i < (sl.full ? 34 : 20); i++) { const t = (hash(i, 3) - 0.5) * 2 * (sl.full ? 13 : 9), lat = sl.full ? 9 - hash(i, 5) * 15 : 3.4 + hash(i, 5) * 8, r = 0.35 + hash(i, 9) * hash(i, 11) * 1.9, x = a.x + ux * lat + a.dx * t, y = a.y + uy * lat + a.dy * t, g2 = hash(i, 13);
          ngon(out, [x, y], r, r * 0.5, a.z + 0.45, a.z + 0.45 + r * 1.25, g2 > 0.5 ? [0.5, 0.48, 0.45] : [0.4, 0.34, 0.28], 5); if (r > 0.9) shadow(sh, [x, y], 1, 0, r, r, r, a.leg, a.z + 0.68); }
        [-1, 1].forEach((dd) => { const q = at(clamp(sl.s + dd * (sl.full ? 20 : 16), 0, LEN)); for (let k = -3; k <= 3; k++) { if (!sl.full && k * up > 0) continue; ngon(out, [q.x - q.dy * k * 1.15, q.y + q.dx * k * 1.15], 0.24, 0.04, q.z + 0.6, q.z + 1.35, [1, 0.42, 0.05], 6, 1); } });
        /* a digger at the edge of the pile (decoration) */
        { const c = [a.x + ux * (sl.full ? -1.5 : 5.2) - a.dx * 11, a.y + uy * (sl.full ? -1.5 : 5.2) - a.dy * 11], Y = [0.95, 0.72, 0.08], z = a.z + 0.62; box(out, c, a.dx, a.dy, 1.9, 1.15, z, z + 0.7, [0.12, 0.12, 0.13]); box(out, c, a.dx, a.dy, 1.6, 1.1, z + 0.7, z + 1.9, Y); box(out, [c[0] - a.dx * 0.5, c[1] - a.dy * 0.5], a.dx, a.dy, 0.75, 0.8, z + 1.9, z + 3.0, [0.2, 0.26, 0.32]);
          box(out, [c[0] + a.dx * 2.6, c[1] + a.dy * 2.6], a.dx, a.dy, 1.9, 0.18, z + 2.4, z + 2.85, Y); box(out, [c[0] + a.dx * 4.6, c[1] + a.dy * 4.6], a.dx, a.dy, 0.2, 0.18, z + 0.9, z + 2.6, Y); box(out, [c[0] + a.dx * 4.8, c[1] + a.dy * 4.8], a.dx, a.dy, 0.45, 0.5, z + 0.4, z + 1.0, [0.2, 0.2, 0.22]); shadow(sh, c, a.dx, a.dy, 1.9, 1.15, 2.6, a.leg, a.z + 0.68); } });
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
      /* tunnels: the lined tube with its lamps, and a concrete portal at each mouth */
      runs.forEach((r) => { if (!r.deep || r.s1 < a0 || r.s0 > a1) return; const CON = [0.66, 0.66, 0.68];
        for (let q = Math.max(r.s0, a0); q < Math.min(r.s1, a1); q += 12) { const a = at(q + 6), k = Math.round(q / 12);
          [5.3, -5.3].forEach((off) => { box(out, side(a, off), a.dx, a.dy, 6.1, 0.2, a.z + 0.4, a.z + 5.4, [0.4, 0.4, 0.42]); box(out, side(a, off * 0.955), a.dx, a.dy, 6.1, 0.03, a.z + 1.5, a.z + 1.75, [0.93, 0.93, 0.9], true); });
          box(out, [a.x, a.y], a.dx, a.dy, 6.1, 5.5, a.z + 5.4, a.z + 5.8, [0.24, 0.24, 0.26]);
          if (k % 2 === 0) [2.2, -2.2].forEach((off) => box(out, side(a, off), a.dx, a.dy, 1.4, 0.22, a.z + 5.28, a.z + 5.4, [1, 0.92, 0.68], true)); }
        [r.s0, r.s1].forEach((q) => { if (q < a0 || q > a1) return; const a = at(q); [6.1, -6.1].forEach((off) => box(out, side(a, off), a.dx, a.dy, 0.8, 0.7, a.z - 1, a.z + 6.6, CON)); box(out, [a.x, a.y], a.dx, a.dy, 0.8, 6.8, a.z + 5.6, a.z + 7.4, CON); box(out, [a.x, a.y], a.dx, a.dy, 0.82, 3.2, a.z + 6.2, a.z + 6.9, [0.17, 0.36, 0.62], true); }); });
      tbr.forEach((b) => { if (b < a0 - 40 || b > a1 + 40) return; const H = 24, ST2 = [0.5, 0.52, 0.55], FL = [[0.17, 0.36, 0.62], [0.96, 0.95, 0.91], [0.86, 0.08, 0.24], [0.09, 0.64, 0.29], [0.95, 0.8, 0.15]];
        [-H, H].forEach((e) => { const a = at(b + e); [1.05, -1.05].forEach((off) => { box(out, side(a, off), a.dx, a.dy, 0.14, 0.14, a.z - 0.6, a.z + 3.4, ST2); }); box(out, [a.x, a.y], a.dx, a.dy, 0.14, 1.2, a.z + 3.2, a.z + 3.4, ST2); box(out, [a.x, a.y], a.dx, a.dy, 0.7, 1.3, a.z - 0.5, a.z + 0.62, [0.58, 0.56, 0.52]); });
        for (let q = -H; q < H; q += 1.5) { const a = at(b + q + 0.75), u = (q + 0.75) / H, sag = 0.62 + (1 - u * u) * 0 + 1.25 + u * u * 1.5, k = Math.round((q + H) / 1.5);
          box(out, [a.x, a.y], a.dx, a.dy, 0.7, 0.72, a.z + 0.5, a.z + 0.64, k % 2 ? [0.5, 0.42, 0.32] : [0.44, 0.37, 0.28]);
          [0.86, -0.86].forEach((off) => { box(out, side(a, off), a.dx, a.dy, 0.76, 0.025, a.z + sag, a.z + sag + 0.06, ST2); box(out, side(a, off), a.dx, a.dy, 0.76, 0.02, a.z + 1.05, a.z + 1.09, ST2); if (k % 2 === 0) box(out, side(a, off), a.dx, a.dy, 0.02, 0.02, a.z + 0.6, a.z + sag, ST2); });
          if (k % 2 === 0) box(out, side(a, k % 4 ? 0.9 : -0.9), a.dx, a.dy, 0.16, 0.02, a.z + sag - 0.3, a.z + sag - 0.04, FL[(k / 2) % 5], true); } });
      tea.forEach((t) => { if (t.s < a0 || t.s > a1) return; const a = at(t.s), sd = t.i % 2 ? 1 : -1, c = side(a, sd * 6.2), g = ground(c[0], c[1], a.leg), z = (g === g ? Math.min(g, a.z) : a.z) - 0.3, top = (g === g ? Math.max(g, a.z) : a.z) + 0.4, RF = [[0.17, 0.36, 0.62], [0.09, 0.45, 0.3], [0.72, 0.12, 0.14]][t.i % 3];
        box(out, c, a.dx, a.dy, 4.2, 2.9, z, top, [0.6, 0.57, 0.52]); box(out, c, a.dx, a.dy, 3.6, 2.3, top, top + 2.7, [0.93, 0.9, 0.84]); box(out, c, a.dx, a.dy, 3.9, 2.6, top + 2.7, top + 3.0, RF); box(out, c, a.dx, a.dy, 3.3, 1.5, top + 3.0, top + 3.35, RF);
        const f = side(a, sd * 3.88); [-2.2, 0, 2.2].forEach((w, j) => box(out, [f[0] + a.dx * w, f[1] + a.dy * w], a.dx, a.dy, j === 1 ? 0.45 : 0.6, 0.03, top + (j === 1 ? 0 : 1.0), top + (j === 1 ? 1.95 : 1.9), j === 1 ? [0.36, 0.24, 0.14] : [0.17, 0.3, 0.42]));
        const y = side(a, sd * 2.6); box(out, [y[0] + a.dx * 1.4, y[1] + a.dy * 1.4], a.dx, a.dy, 0.9, 0.3, a.z + 0.6, a.z + 1.05, [0.45, 0.36, 0.26]); box(out, [y[0] - a.dx * 2.6, y[1] - a.dy * 2.6], a.dx, a.dy, 0.05, 0.05, a.z + 0.4, a.z + 4.6, [0.7, 0.7, 0.7]);
        for (let k = 0; k < 5; k++) box(out, [y[0] - a.dx * (2.6 - 0.02), y[1] - a.dy * (2.6 - 0.02)], a.dx, a.dy, 0.03, 0.22, a.z + 4.5 - (k + 1) * 0.55, a.z + 4.5 - k * 0.55 - 0.08, [[0.17, 0.36, 0.62], [0.96, 0.95, 0.91], [0.86, 0.08, 0.24], [0.09, 0.64, 0.29], [0.95, 0.8, 0.15]][k], true); });
      props.forEach((p) => { if (p.s < a0 || p.s > a1) return; const a = at(p.s), ST = [0.78, 0.79, 0.8];
        if (p.k === "gate") { [6.4, -6.4].forEach((off) => box(out, side(a, off), a.dx, a.dy, 0.22, 0.22, a.z - 0.5, a.z + 7.6, ST)); box(out, [a.x, a.y], a.dx, a.dy, 0.16, 6.5, a.z + 5.7, a.z + 7.5, [0.1, 0.3, 0.58], true); box(out, [a.x, a.y], a.dx, a.dy, 0.18, 6.5, a.z + 7.5, a.z + 7.66, [0.96, 0.96, 0.94], true); }
        else { /* toll: a roof over the road, a booth on the centre line and one on each verge, a raised bar on each lane */
          box(out, [a.x, a.y], a.dx, a.dy, 4.2, 7.6, a.z + 5.3, a.z + 5.75, [0.92, 0.93, 0.94]); box(out, [a.x, a.y], a.dx, a.dy, 4.25, 7.65, a.z + 5.05, a.z + 5.3, [0.86, 0.08, 0.24], true);
          [0, 5.6, -5.6].forEach((off) => { const c = side(a, off); box(out, c, a.dx, a.dy, 3.2, 0.62, a.z + 0.3, a.z + 0.62, [0.95, 0.8, 0.15], true); box(out, c, a.dx, a.dy, 1.15, 0.5, a.z + 0.62, a.z + 2.7, [0.9, 0.91, 0.92]); box(out, c, a.dx, a.dy, 1.17, 0.52, a.z + 1.5, a.z + 2.2, [0.1, 0.13, 0.17]); [2.6, -2.6].forEach((f) => box(out, [c[0] + a.dx * f, c[1] + a.dy * f], a.dx, a.dy, 0.12, 0.12, a.z + 0.62, a.z + 5.3, ST)); });
          [[0.75, 1], [-0.75, -1]].forEach(([off, d]) => { const c = side(a, off); box(out, [c[0] + a.dx * 1.7 * d, c[1] + a.dy * 1.7 * d], a.dx, a.dy, 0.07, 0.07, a.z + 0.62, a.z + 3.9, [0.9, 0.15, 0.12], true); }); } });
      /* bridges: railings, and piers down to the ground below */
      runs.forEach((r) => { if (r.kind !== "b" || r.s1 < a0 || r.s0 > a1) return; for (let q = Math.max(r.s0, a0); q <= Math.min(r.s1, a1); q += 5) { const a = at(q), nx = at(Math.min(r.s1, q + 5));
          [4.4, -4.4].forEach((off) => { box(out, side(a, off), a.dx, a.dy, 0.1, 0.1, a.z + 0.5, a.z + 1.7, GY); box(out, side(a, off, 2.5), a.dx, a.dy, 2.5, 0.06, (a.z + nx.z) / 2 + 1.5, (a.z + nx.z) / 2 + 1.66, GY); });
          if (Math.round((q - r.s0) / 5) % 6 === 3) { const g = ground(a.x, a.y, a.leg); if (g === g && a.z - g > 3) box(out, [a.x, a.y], a.dx, a.dy, 0.9, 3.2, g, a.z + 0.3, [0.62, 0.62, 0.64]); } } });
      gl.bindBuffer(gl.ARRAY_BUFFER, TREE); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out), gl.STATIC_DRAW); treeN = out.length / 7;
      gl.bindBuffer(gl.ARRAY_BUFFER, SHB); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(sh), gl.STATIC_DRAW); shN = sh.length / 7;
    }
    const TUNL = { dir: [0, 0, 1], night: true, sunC: [0.1, 0.09, 0.07], amb: [0.62, 0.58, 0.5], zen: [0.03, 0.03, 0.04], hor: [0.05, 0.05, 0.06] };
    const CARCOL = [[0.95, 0.55, 0.12], [0.06, 0.49, 0.53], [0.96, 0.95, 0.91], [0.17, 0.36, 0.62], [0.78, 0.81, 0.84], [0.88, 0.7, 0.29], [0.72, 0.12, 0.14], [0.2, 0.22, 0.26]];
    const KIND = ["car", "bus", "car", "truck", "bike", "jeep", "car", "micro", "bike", "truck"];
    const TKIND = ["walk", "porter", "walk", "mule", "walk", "porter", "walk"];
    const cars = []; for (let i = 0, n = air ? 0 : trail ? clamp(Math.round(LEN / 1100), 6, 70) : clamp(Math.round(LEN / 700), 14, 180); i < n; i++) cars.push({ s: (i + 0.5) / n * LEN, dir: i % 2 ? 1 : -1, c: CARCOL[(i * 5) % CARCOL.length], k: 0.8 + (i * 37 % 10) / 25, kind: trail ? TKIND[i % TKIND.length] : KIND[i % KIND.length] });   /* on a trail the others are people on foot, porters and mule trains */
    /* everything in a lane keeps its distance: nothing drives or walks through anything else. The reader's own car or walker is part of the lane: what is behind stays behind, what is ahead is followed. */
    const HALF = { car: 2.1, jeep: 2.2, micro: 2.6, bus: 5.6, truck: 4.2, bike: 1.0, walk: 0.3, porter: 0.45, mule: 4.4 }, CSPD = trail ? 1.15 : 12, gapOf = (u, v) => (HALF[u.kind] || 2.1) + (HALF[v.kind] || 2.1) + (trail ? 1.6 : 4.5);
    function flow(dt) { cars.forEach((c) => { c.s += c.dir * CSPD * c.k * (c.kind === "porter" ? 0.75 : c.kind === "mule" ? 0.85 : 1) * dt; });
      [1, -1].forEach((dir) => { const L = cars.filter((c) => c.dir === dir), me = dir === 1 && sim && sim.mode === "drive" ? { s: sim.s, kind: trail ? "walk" : "car", me: true } : null; if (me) L.push(me); L.sort((u, v) => (u.s - v.s) * dir);   /* L[0] is the last in the lane, the end of the list is the one in front */
        if (me) { for (let i = L.indexOf(me) + 1; i < L.length; i++) { const need = L[i - 1].s + gapOf(L[i - 1], L[i]); if (L[i].s < need) L[i].s = need; else break; } }   /* the reader caught up: those ahead are followed, not driven through */
        for (let i = L.length - 2; i >= 0; i--) { if (L[i].me) continue; const lim = L[i + 1].s * dir - gapOf(L[i], L[i + 1]); if (L[i].s * dir > lim) L[i].s = lim * dir; } });
      cars.forEach((c) => { if (c.s > LEN) c.s -= LEN; if (c.s < 0) c.s += LEN; }); }
    const lead = () => { let b = null; cars.forEach((c) => { if (c.dir === 1 && c.s > sim.s && c.s < sim.s + 26 && (!b || c.s < b.s)) b = c; }); return b; };
    /* a porter: a walker under a tall doko basket held by a head strap */
    const porter = (out, dsh, s, dir, off, col) => { walker(out, dsh, s, dir, off, col, [0.55, 0.42, 0.24]); const a = at(s), dx = a.dx * dir, dy = a.dy * dir, c = [a.x - a.dy * off - dx * 0.34, a.y + a.dx * off - dy * 0.34], z = a.z + 0.6; box(out, c, dx, dy, 0.24, 0.3, z + 0.8, z + 1.95, [0.62, 0.48, 0.27]); box(out, c, dx, dy, 0.26, 0.32, z + 1.95, z + 2.2, [0.2 + col[0] * 0.6, 0.2 + col[1] * 0.6, 0.2 + col[2] * 0.6]); };
    /* a mule train: three loaded mules nose to tail and their driver behind */
    const mules = (out, dsh, s, dir, off, col) => { const MU = [[0.36, 0.27, 0.2], [0.5, 0.4, 0.3], [0.27, 0.22, 0.19]];
      for (let k = 0; k < 3; k++) { const q = s + dir * (2.6 - k * 2.5), a = at(q), dx = a.dx * dir, dy = a.dy * dir, c = [a.x - a.dy * off, a.y + a.dx * off], z = a.z + 0.6, m = MU[k], sw = Math.sin(q * 2.6) * 0.12;
        [[0.42, sw], [0.42, -sw], [-0.42, -sw], [-0.42, sw]].forEach(([f, w], j) => box(out, [c[0] + dx * (f + w) - dy * (j % 2 ? 0.11 : -0.11), c[1] + dy * (f + w) + dx * (j % 2 ? 0.11 : -0.11)], dx, dy, 0.05, 0.05, z, z + 0.62, [m[0] * 0.7, m[1] * 0.7, m[2] * 0.7]));
        box(out, c, dx, dy, 0.62, 0.2, z + 0.6, z + 1.08, m); box(out, [c[0] + dx * 0.72, c[1] + dy * 0.72], dx, dy, 0.14, 0.1, z + 0.95, z + 1.4, m); box(out, [c[0] + dx * 0.92, c[1] + dy * 0.92], dx, dy, 0.17, 0.09, z + 1.22, z + 1.46, m);
        box(out, [c[0] + dx * 0.9, c[1] + dy * 0.9], dx, dy, 0.03, 0.03, z + 1.46, z + 1.62, m); box(out, [c[0] + dx * 0.8, c[1] + dy * 0.8], dx, dy, 0.03, 0.11, z + 1.12, z + 1.2, [0.86, 0.08, 0.24], true);
        [0.3, -0.3].forEach((w) => box(out, [c[0] - dy * w, c[1] + dx * w], dx, dy, 0.4, 0.13, z + 0.75, z + 1.25, k === 1 ? [0.17, 0.36, 0.62] : col)); box(out, c, dx, dy, 0.42, 0.34, z + 1.08, z + 1.14, [0.75, 0.2, 0.2]);
        shadow(dsh, c, dx, dy, 0.7, 0.4, 1.3, a.leg, a.z + 0.66); }
      walker(out, dsh, s - dir * 4.0, dir, off, [0.3, 0.33, 0.4], [0.5, 0.4, 0.3]); };
    const walker = (out, dsh, s, dir, off, col, pack2) => { const a = at(s), dx = a.dx * dir, dy = a.dy * dir, c = [a.x - a.dy * off, a.y + a.dx * off], z = a.z + 0.6, sw = Math.sin(s * 2.2) * 0.18; box(out, [c[0] + dx * sw, c[1] + dy * sw], dx, dy, 0.1, 0.09, z, z + 0.85, [0.2, 0.22, 0.3]); box(out, [c[0] - dx * sw, c[1] - dy * sw], dx, dy, 0.1, 0.09, z, z + 0.85, [0.2, 0.22, 0.3]); box(out, c, dx, dy, 0.16, 0.24, z + 0.85, z + 1.5, col); box(out, [c[0] - dx * 0.2, c[1] - dy * 0.2], dx, dy, 0.13, 0.2, z + 0.9, z + 1.45, pack2); box(out, c, dx, dy, 0.11, 0.11, z + 1.5, z + 1.75, [0.85, 0.68, 0.52]); shadow(dsh, c, dx, dy, 0.2, 0.25, 1.7, a.leg, a.z + 0.66); };
    /* a vehicle from a few solids: body, tapered cabin with dark glass, wheels, lamps; and its shadow */
    const shut = marks.filter((m) => m.stop), held = []; shut.forEach((m) => { for (let k = 0; k < 4; k++) { if (m.s0 - 46 - k * 13 > 0) held.push({ s: m.s0 - 46 - k * 13, dir: 1, c: CARCOL[(k * 3 + 1) % CARCOL.length], kind: KIND[(k * 2 + 1) % KIND.length] }); if (m.s1 + 46 + k * 13 < LEN) held.push({ s: m.s1 + 46 + k * 13, dir: -1, c: CARCOL[(k * 5 + 2) % CARCOL.length], kind: KIND[(k * 3) % KIND.length] }); } });   /* closed now: vehicles wait at both ends, none pass */
    const live = !!foc && !trail && !air && !(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches); let liveT = 0;   /* a spot view keeps its traffic moving */
    const carBox = (out, sh, s, dir, off, col, own, kind, hoodOnly) => { const a = at(s), dx = a.dx * dir, dy = a.dy * dir, c = [a.x - a.dy * off, a.y + a.dx * off], z = a.z + 0.62, GL = [0.1, 0.13, 0.17], DK = [0.07, 0.07, 0.08];
      const D = { car: [2.1, 0.86, 0.72, 1.32], jeep: [2.2, 0.92, 0.9, 1.75], micro: [2.6, 0.95, 1.0, 2.1], bus: [5.6, 1.22, 1.3, 3.15], truck: [4.2, 1.2, 1.3, 2.9], bike: [1.0, 0.22, 0.6, 1.0] }[kind] || [2.1, 0.86, 0.72, 1.32], L = D[0], Wd = D[1];
      if (hoodOnly) { taper(out, [c[0] + dx * 2.5, c[1] + dy * 2.5], dx, dy, 0.6, Wd * 0.95, 0.55, Wd * 0.86, 0.04, z + 0.3, z + 0.58, [col[0] * 0.8, col[1] * 0.8, col[2] * 0.8]); return; }
      shadow(sh, c, dx, dy, L, Wd, D[3] * 0.8, a.leg, a.z + 0.66);
      const wheels = (xs) => xs.forEach((wx) => [Wd - 0.08, -(Wd - 0.08)].forEach((wy) => box(out, [c[0] + dx * wx - dy * wy, c[1] + dy * wx + dx * wy], dx, dy, kind === "bus" || kind === "truck" ? 0.48 : 0.33, 0.13, z, z + (kind === "bus" || kind === "truck" ? 0.96 : 0.66), DK)));
      if (kind === "bike") { box(out, c, dx, dy, 0.85, 0.12, z + 0.25, z + 0.8, col); box(out, [c[0] - dx * 0.1, c[1] - dy * 0.1], dx, dy, 0.22, 0.2, z + 0.8, z + 1.55, [0.2, 0.25, 0.35]); box(out, [c[0] - dx * 0.1, c[1] - dy * 0.1], dx, dy, 0.14, 0.14, z + 1.55, z + 1.82, [0.85, 0.2, 0.15]); [0.75, -0.75].forEach((wx) => box(out, [c[0] + dx * wx, c[1] + dy * wx], dx, dy, 0.3, 0.06, z, z + 0.6, DK)); }
      else if (kind === "bus" || kind === "micro") { wheels([L * 0.62, -L * 0.6]); box(out, c, dx, dy, L, Wd, z + 0.35, z + D[2] + 0.2, col); box(out, c, dx, dy, L * 0.985, Wd * 1.01, z + D[2] + 0.2, z + D[3] - 0.45, GL); box(out, c, dx, dy, L, Wd, z + D[3] - 0.45, z + D[3], [col[0] * 0.92, col[1] * 0.92, col[2] * 0.92]); box(out, [c[0] + dx * (L - 0.02), c[1] + dy * (L - 0.02)], dx, dy, 0.04, Wd * 0.9, z + D[2] + 0.1, z + D[3] - 0.5, GL); }
      else if (kind === "truck") { wheels([L * 0.7, -L * 0.35, -L * 0.72]); box(out, [c[0] + dx * (L - 0.9), c[1] + dy * (L - 0.9)], dx, dy, 0.9, Wd, z + 0.45, z + 2.5, col); box(out, [c[0] + dx * (L - 0.02), c[1] + dy * (L - 0.02)], dx, dy, 0.04, Wd * 0.88, z + 1.5, z + 2.3, GL); box(out, [c[0] - dx * 1.0, c[1] - dy * 1.0], dx, dy, L - 1.05, Wd, z + 0.9, z + D[3], [0.2 + col[2] * 0.5, 0.35 + col[0] * 0.3, 0.3 + col[1] * 0.4]); box(out, [c[0] - dx * 1.0, c[1] - dy * 1.0], dx, dy, L - 1.0, Wd * 1.02, z + 1.7, z + 1.9, [0.95, 0.8, 0.15], true); }
      else { wheels([L * 0.62, -L * 0.6]); box(out, c, dx, dy, L, Wd, z + 0.28, z + D[2] + 0.22, col); taper(out, [c[0] - dx * 0.25, c[1] - dy * 0.25], dx, dy, L * 0.62, Wd * 0.96, L * 0.4, Wd * 0.82, -0.05, z + D[2] + 0.22, z + D[3], GL); box(out, [c[0] - dx * 0.3, c[1] - dy * 0.3], dx, dy, L * 0.4, Wd * 0.84, z + D[3], z + D[3] + 0.06, col); }
      if (kind !== "bike") { [0.6, -0.6].forEach((wy) => { box(out, [c[0] - dx * L - dy * wy * Wd, c[1] - dy * L + dx * wy * Wd], dx, dy, 0.05, 0.16, z + 0.55, z + 0.78, own ? [1, 0.2, 0.15] : [0.7, 0.1, 0.08], true); box(out, [c[0] + dx * L - dy * wy * Wd, c[1] + dy * L + dx * wy * Wd], dx, dy, 0.05, 0.16, z + 0.5, z + 0.72, light.night ? [1, 0.96, 0.75] : [0.92, 0.92, 0.85], true); }); } };

    /* ---------- draw ---------- */
    function draw() {
      const tun = sim ? runs.find((r) => r.deep && sim.s > r.s0 - 30 && sim.s < r.s1 + 30) : null, day = light; if (tun) light = TUNL;   /* in a tunnel: no sky, no hill, the tube's own light */
      dirty = false; const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch), sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw), f = [sy * cp, cy * cp, -sp], r = [cy, -sy, 0], u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
      eye = [cam.tx - OX - f[0] * cam.dist, cam.ty - OY - f[1] * cam.dist, cam.tz - f[2] * cam.dist];
      const g = ground(eye[0] + OX, eye[1] + OY, sim ? at(sim.s).leg : 0); { const lift = sim ? 0.9 : 3; if (!tun && g === g && eye[2] < g + lift) eye[2] = g + lift; }                       /* never under the hill */
      const near = Math.max(1.5, cam.dist * 0.03), far = cam.dist * 14 + 30000, Pm = persp(FOV, W / H, near, far); VP = mul(Pm, look(eye, f, r, u)); Fpx = H / 2 / Math.tan(FOV / 2);
      gl.viewport(0, 0, cv.width, cv.height); gl.disable(gl.DEPTH_TEST); gl.depthMask(false);
      if (tun) { gl.clearColor(0.03, 0.03, 0.04, 1); gl.clear(gl.COLOR_BUFFER_BIT); }
      gl.useProgram(PS.p); gl.bindBuffer(gl.ARRAY_BUFFER, SKY); const sa = PS.a("p"); gl.enableVertexAttribArray(sa); gl.vertexAttribPointer(sa, 2, gl.FLOAT, false, 0, 0);
      { const th = Math.tan(FOV / 2); gl.uniform3fv(PS.u.uZen, light.zen); gl.uniform3fv(PS.u.uHor, light.hor); gl.uniform3fv(PS.u.uFw, f); gl.uniform3fv(PS.u.uRt, r); gl.uniform3fv(PS.u.uUp, u); gl.uniform3fv(PS.u.uSun, light.dir); gl.uniform3fv(PS.u.uSunC, light.sunC); gl.uniform2f(PS.u.uTan, th * W / H, th); gl.uniform1f(PS.u.uT, (performance.now() / 1000) % 4000); gl.uniform1f(PS.u.uNight, light.night ? 1 : 0); } if (!tun) gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disableVertexAttribArray(sa);
      gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
      const fogK = 1 / (tun ? 420 : sim ? 9000 : cam.dist * 5 + 16000);
      const com = (Pg) => { gl.useProgram(Pg.p); gl.uniformMatrix4fv(Pg.u.vp, false, VP); gl.uniform3fv(Pg.u.eye, eye); gl.uniform3fv(Pg.u.uSunC, light.sunC); gl.uniform3fv(Pg.u.uAmb, light.amb); gl.uniform3fv(Pg.u.uHor, light.hor); gl.uniform3fv(Pg.u.uZen, light.zen); gl.uniform1f(Pg.u.uFog, fogK); if (Pg.u.uNight) gl.uniform1f(Pg.u.uNight, light.night ? 1 : 0); };
      com(PT); gl.uniform3fv(PT.u.uSun, light.dir); const tp = PT.a("p"), tn = PT.a("n"), te = PT.a("e"); gl.enableVertexAttribArray(tp); gl.enableVertexAttribArray(tn); gl.enableVertexAttribArray(te);
      if (!tun) meshes.forEach((m) => { gl.bindBuffer(gl.ARRAY_BUFFER, m.v); gl.vertexAttribPointer(tp, 3, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(tn, 3, gl.FLOAT, false, 24, 12); gl.bindBuffer(gl.ARRAY_BUFFER, m.e); gl.vertexAttribPointer(te, 1, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.i); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0); });
      gl.disableVertexAttribArray(tp); gl.disableVertexAttribArray(tn); gl.disableVertexAttribArray(te); gl.disable(gl.CULL_FACE);
      com(PR); gl.uniform1f(PR.u.uF, Fpx); gl.uniform1f(PR.u.uPx, sim ? 0 : 3.2); gl.uniform1f(PR.u.uReal, air ? air.width / 2 : trail ? 0.9 : 4.0); gl.uniform1f(PR.u.uThr, air ? air.thr : 0); gl.uniform1f(PR.u.uEnd, LEN); gl.uniform1f(PR.u.uTrail, trail ? 1 : 0); gl.uniform1f(PR.u.uBand, sim ? 1.3 : 1.42); gl.uniform1f(PR.u.uOver, sim ? 0 : 1);
      gl.bindBuffer(gl.ARRAY_BUFFER, RV); const at4 = [["p", 3, 0], ["sd", 2, 12], ["a", 3, 20], ["zc", 4, 32]].map(([k, n2, off]) => { const l = PR.a(k); if (l >= 0) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n2, gl.FLOAT, false, 48, off); } return l; });
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, RI); gl.drawElements(gl.TRIANGLES, RN, gl.UNSIGNED_INT, 0); if (RN2 && !sim) gl.drawElements(gl.TRIANGLES, RN2, gl.UNSIGNED_INT, RN * 4); at4.forEach((l) => l >= 0 && gl.disableVertexAttribArray(l));
      /* boxes: trees, vehicles */
      const close = sim || cam.dist < 2600, focus = sim ? sim.s : null;
      if (close) { com(PB); const bp = PB.a("p"), bc = PB.a("c"); gl.enableVertexAttribArray(bp); gl.enableVertexAttribArray(bc);
        let fs = focus; if (fs == null) { let b = 0, bd = 1e18; for (let i = 0; i < R.length; i += 3) { const d = (R[i].x - cam.tx) ** 2 + (R[i].y - cam.ty) ** 2; if (d < bd) { bd = d; b = i; } } fs = R[b].s; }
        if (Math.abs(fs - treeAt) > 700) trees(fs);
        const out = [], dsh = []; if (tun) { const e = at(Math.min(LEN, tun.s1 + 4)), b0 = at(Math.max(0, tun.s0 - 4)); box(out, [e.x, e.y], e.dx, e.dy, 0.1, 5.1, e.z + 0.6, e.z + 5.3, day.hor, true); box(out, [b0.x, b0.y], b0.dx, b0.dy, 0.1, 5.1, b0.z + 0.6, b0.z + 5.3, day.hor, true); }   /* daylight at both mouths */
        held.forEach((h) => carBox(out, dsh, h.s, h.dir, h.dir * 1.8, h.c, false, h.kind));
        cars.forEach((c) => { if (c.s < fs - 600 || c.s > fs + 2600 || shut.some((m) => c.s > m.s0 - 110 && c.s < m.s1 + 110)) return; if (c.kind === "walk") walker(out, dsh, c.s, c.dir, c.dir * 0.55, c.c, CARCOL[(Math.round(c.k * 25)) % CARCOL.length]); else if (c.kind === "porter") porter(out, dsh, c.s, c.dir, c.dir * 0.55, c.c); else if (c.kind === "mule") mules(out, dsh, c.s, c.dir, c.dir * 0.5, c.c); else carBox(out, dsh, c.s, c.dir, c.dir * 1.8, c.c, false, c.kind); }); if (sim && sim.mode === "drive" && trail) { if (sim.view !== "seat") walker(out, dsh, sim.s, 1, 0.55, [0.86, 0.08, 0.24], [0.06, 0.49, 0.53]); }
        else if (sim && sim.mode === "drive") carBox(out, dsh, sim.s, 1, 1.8, [0.86, 0.08, 0.24], true, "car", sim.view === "seat");
        /* shadows first, blended onto the ground and the road */
        gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        if (shN && !light.night) { gl.bindBuffer(gl.ARRAY_BUFFER, SHB); gl.vertexAttribPointer(bp, 3, gl.FLOAT, false, 28, 0); gl.vertexAttribPointer(bc, 4, gl.FLOAT, false, 28, 12); gl.drawArrays(gl.TRIANGLES, 0, shN); }
        if (dsh.length && !light.night) { gl.bindBuffer(gl.ARRAY_BUFFER, SHD); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(dsh), gl.DYNAMIC_DRAW); gl.vertexAttribPointer(bp, 3, gl.FLOAT, false, 28, 0); gl.vertexAttribPointer(bc, 4, gl.FLOAT, false, 28, 12); gl.drawArrays(gl.TRIANGLES, 0, dsh.length / 7); }
        gl.disable(gl.BLEND);
        if (treeN) { gl.bindBuffer(gl.ARRAY_BUFFER, TREE); gl.vertexAttribPointer(bp, 3, gl.FLOAT, false, 28, 0); gl.vertexAttribPointer(bc, 4, gl.FLOAT, false, 28, 12); gl.drawArrays(gl.TRIANGLES, 0, treeN); }
        if (out.length) { gl.bindBuffer(gl.ARRAY_BUFFER, BOX); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out), gl.DYNAMIC_DRAW); gl.vertexAttribPointer(bp, 3, gl.FLOAT, false, 28, 0); gl.vertexAttribPointer(bc, 4, gl.FLOAT, false, 28, 12); gl.drawArrays(gl.TRIANGLES, 0, out.length / 7); }
        gl.disableVertexAttribArray(bp); gl.disableVertexAttribArray(bc); }
      if (tun) light = day;
      /* the words on the status boards, while driving up to them */
      signs.forEach((sg, i) => { const d = signEls[i]; let show = false; if (sim && sg.s > sim.s + 6 && sg.s < sim.s + 260) { const a = at(sg.s), q = proj(a.x - a.dy * 7, a.y + a.dx * 7, a.z + 3.75); if (q && q[0] > 60 && q[0] < W - 60 && q[1] > 150 && q[1] < H - 60) { show = true; const k = clamp(46 / q[2], 0.45, 1.5); d.style.transform = `translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px) translate(-50%,-50%) scale(${k.toFixed(2)})`; const t = sg.text(); if (d._t !== t) { d._t = t; d.innerHTML = MARK + `<span>${E(t)}</span>`; } } } d.style.display = show ? "" : "none"; });
      props.forEach((p, i) => { const d = propEls[i]; let show = false; if (sim && p.s > sim.s + 4 && p.s < sim.s + 320) { const a = at(p.s), q = proj(a.x, a.y, a.z + (p.k === "gate" ? 6.6 : 6.6)); if (q && q[0] > 40 && q[0] < W - 40 && q[1] > 50 && q[1] < H - 60) { show = true; const k = clamp(52 / q[2], 0.4, 1.6); d.style.transform = `translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px) translate(-50%,-50%) scale(${k.toFixed(2)})`; const t = T(p.ne, p.en); if (d._t !== t) { d._t = t; d.textContent = t; } } } d.style.display = show ? "" : "none"; });
      /* place names */
      const tunL = sim ? runAt(sim.s) : null;
      pls.forEach((p, i) => { const q = proj(p.x, p.y, p.z + 4), d = labEls[i] || (labEls[i] = mkLab(p)); const show = q && q[0] > 20 && q[0] < W - 20 && q[1] > 60 && q[1] < H - 46 && (!sim || Math.abs(p.s - sim.s) < 9000) && (!p.way || (sim ? p.s > sim.s - 150 && p.s < sim.s + 2500 && !(tunL && tunL.deep) : p.rk >= 3 || cam.dist < 5000)); d.style.display = show ? "" : "none"; if (show) { d.style.transform = `translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px) translate(-50%,-120%)`; const t = T(p.ne, p.en); if (d._t !== t) { d._t = t; if (p.pin) d.innerHTML = MARK + `<span>${E(t)}</span>` + (p.st ? `<em class="pst ${p.st}">${p.st === "c" ? T("बाटो बन्द", "Road closed") : T("बाटो खुला", "Road open")}</em>` : ""); else d.textContent = t; } } });
    }

    /* ---------- watching and driving ---------- */
    const kmh = (v) => Math.round(v * 3.6);
    /* the panel is built once per change of mode or language; the numbers are then updated in place, so its buttons stay put */
    let hudKey = "";
    function hudDraw() {
      { const ck = !!sim && !trail && sim.mode === "drive" && sim.view === "seat"; cock.hidden = !ck; el.classList.toggle("cockpit", ck); }   /* the driver's cockpit: dashboard, wheel on the right, speedometer */
      if (!sim) { hud.hidden = true; hudKey = ""; return; } hud.hidden = false;
      const drive = sim.mode === "drive", k = [sim.mode, G.lang, sim.paused, sim.warp, sim.want, sim.view].join("|");
      if (k !== hudKey) { hudKey = k;
        hud.innerHTML = `<div class="rsh1"><b class="hv"></b><small>${T("कि.मि./घण्टा", "km/h")}</small></div>
          <div class="rsh2"><p class="rsprog"><span class="hp1"></span><span class="hp2"></span></p>
            <div class="rsbar"><i></i>${zones.filter((x) => x.status !== "open").map((x) => `<u style="left:${(x.s0 / LEN * 100).toFixed(2)}%;width:${Math.max(0.6, (x.s1 - x.s0) / LEN * 100).toFixed(2)}%;background:${STHEX[x.status]}"></u>`).join("")}</div>
            <p class="rszone"></p><p class="rsfacts"></p><div class="hbits"></div></div>
          <div class="rsh3"><button type="button" data-k="pause" aria-label="${sim.paused ? T("चलाउनुहोस्", "Resume") : T("रोक्नुहोस्", "Pause")}">${sim.paused ? "▶" : "❚❚"}</button>${drive ? `<button type="button" data-k="slow" aria-label="${T("बिस्तारै", "Slower")}">−</button><span>${N(sim.want)}</span><button type="button" data-k="fast" aria-label="${T("छिटो", "Faster")}">+</button>` : ""}${drive ? `<button type="button" data-k="view">${sim.view === "seat" ? T("पछाडिबाट", "From behind") : trail ? T("आँखाबाट", "Eye level") : T("चालकको सिट", "Cockpit")}</button>` : ""}<button type="button" data-k="warp" aria-label="${T("समय छिटो", "Time speed")}">${N(sim.warp)}×</button><button type="button" data-k="end">${T("अन्त्य", "End")}</button></div>`;
        hud.querySelectorAll("button").forEach((b2) => (b2.onclick = () => key(b2.dataset.k))); }
      const z = zoneAt(sim.s), mk = markAt(sim.s), nx = pls.filter((p) => p.s > sim.s + 80)[0], a = at(sim.s), run = runAt(sim.s), gr = z && z.approx ? null : grade(sim.s), b = Math.abs(bend(sim.s + 20, 140)), q = (c) => hud.querySelector(c);
      const set = (c, h) => { const e = q(c); if (e && e._h !== h) { e._h = h; e.innerHTML = h; } };
      set(".hv", N(kmh(sim.v)));
      set(".hp1", clipped ? `${N((Math.max(0, sim.s - startS) / 1000).toFixed(1))} / ${N(((endS - startS) / 1000).toFixed(1))} ${T("कि.मि.", "km")}` : `${N((sim.s / 1000).toFixed(1))} / ${N((LEN / 1000).toFixed(0))} ${T("कि.मि.", "km")}`); const here = pls.find((p) => !p.pin && Math.abs(p.s - sim.s) < 300), nowEl = el.querySelector(".d3now"), ht = here ? T(here.ne, here.en) : ""; if (nowEl._t !== ht) { nowEl._t = ht; nowEl.textContent = ht; nowEl.hidden = !ht; }   /* the name of the place being passed, shown on the view */ set(".hp2", here ? `<b class="hhere">${E(T(here.ne, here.en))}</b>` : nx ? `→ ${E(T(nx.ne, nx.en))} · ${N(((nx.s - sim.s) / 1000).toFixed(1))} ${T("कि.मि.", "km")}` : "");
      q(".rsbar i").style.width = (clipped ? clamp((sim.s - startS) / (endS - startS), 0, 1) * 100 : sim.s / LEN * 100).toFixed(2) + "%";
      set(".rszone", air ? `<b>${E(o.label || "")}</b>${air.ref ? " · " + T("धावनमार्ग ", "Runway ") + E(air.ref) : ""}` : z ? `<i style="background:${STHEX[z.status]}"></i>${E(z.name || "")} · <b>${T(...STN[z.status])}</b>` : "");
      set(".rsfacts", air ? `<span>${sim.s < air.thr ? T("धावनमार्गसम्म ", "to the runway ") + N(((air.thr - sim.s) / 1000).toFixed(1)) + " " + T("कि.मि.", "km") + " · " + N(Math.round(Math.max(0, air.thr - sim.s) * Math.tan(3.2 * RAD))) + " " + T("मि. माथि", "m above it") : T("धावनमार्गमा", "on the runway")}</span>` : `<span>${N(Math.round(a.zr))} ${T("मि.", "m")}</span>${gr == null ? "" : `<span>${Math.abs(gr) < 1.5 ? T("समथर", "Level") : (gr > 0 ? "↗ " + T("उकालो", "Uphill") : "↘ " + T("ओरालो", "Downhill")) + " " + T("करिब ", "about ") + N(Math.round(Math.abs(gr))) + "%"}</span>`}`);
      const FN = { x: ["जेब्रा क्रसिङ", "Zebra crossing"], s: ["ट्राफिक बत्ती", "Traffic lights"], b: ["गति अवरोधक", "Speed breaker"], u: ["बस बिसौनी", "Bus stop"], g: ["टोल", "Toll point"], l: ["रेल क्रसिङ", "Level crossing"], p: ["रोक्ने चिह्न", "Stop sign"], r: ["सानो चक्रपथ", "Mini roundabout"] };
      const nf = drive ? feats.filter((ft) => ft.s > sim.s - 5 && ft.s < sim.s + 160).sort((u1, u2) => u1.s - u2.s)[0] : null, dirt = unp.some((u1) => sim.s >= u1.s0 && sim.s <= u1.s1);
      set(".hbits", (run ? `<p class="rsbend">${run.kind === "t" ? (run.deep ? T("सुरुङ", "Tunnel") : T("अन्डरपास", "Underpass")) : T("पुल", "Bridge")}${run.name && (run.kind !== "t" || run.deep) ? ": " + E(run.name) : ""}</p>` : nf && FN[nf.k] ? `<p class="rsbend">${T(...FN[nf.k])} · ${N(Math.max(0, Math.round((nf.s - sim.s) / 10) * 10))} ${T("मि.", "m")}</p>` : drive && b > 60 ? `<p class="rsbend">⚠ ${T("कडा घुम्ती", "Sharp bend")}</p>` : "") + (mk ? `<p class="rsmark">${E(mk.text())}</p>` : "") + (dirt ? `<p class="rsbend">${T("कच्ची सतह (OpenStreetMap अनुसार)", "Unpaved surface (per OpenStreetMap)")}</p>` : "") + (sim.stop ? `<p class="rsstop">${E(sim.stop)}</p>` : ""));
    }
    const key = (k) => { if (!sim) return; if (k === "end") return end(); if (k === "pause") { sim.paused = !sim.paused; if (!sim.paused && sim.stop && !sim.hard) sim.stop = ""; if (!sim.paused && sim.s >= endS - 4) { sim.s = startS; sim.stop = ""; sim.hard = false; } } else if (k === "slow") sim.want = trail ? Math.max(2, sim.want - 1) : Math.max(10, sim.want - 10); else if (k === "fast") sim.want = trail ? Math.min(8, sim.want + 1) : Math.min(80, sim.want + 10); else if (k === "view") sim.view = sim.view === "seat" ? "chase" : "seat"; else if (k === "warp") { const L = trail ? (sim.mode === "drive" ? [1, 20, 100] : [1, 3, 10]) : sim.mode === "drive" ? [1, 5, 20] : [1, 3, 10]; sim.warp = L[(L.indexOf(sim.warp) + 1) % L.length]; } hudDraw(); kick(); };
    const text = () => {
      bDrive.hidden = !!air; bFly.innerHTML = air ? `▶ ${T("धावनमार्गतिर हेर्नुहोस्", "Look along the approach")}` : `▶ ${trail ? T("पदमार्ग हेर्नुहोस्", "Watch the trail") : T("बाटो हेर्नुहोस्", "Watch the road")}`; bDrive.innerHTML = `${trail ? T("हिँडेर हेर्नुहोस्", "Walk it") : T("चलाएर हेर्नुहोस्", "Test drive")}`; el.classList.toggle("sim", !!sim);
      note.innerHTML = air ? T("धावनमार्गतिर सिधा रेखा, वरपर हेर्नका लागि। यो उडान प्रक्रिया होइन; उडान, मौसम र ट्राफिक देखिँदैन।", "A straight line in toward the runway, to look at the surroundings. It is not a flight procedure; flights, weather and traffic are not shown.") + (air.clear < 0 ? " " + T("यो सिधा रेखामा जमिन ३.२° को बाटोभन्दा माथि आउँछ; यहाँ वास्तविक अवतरण घुमेर हुन्छ।", "On this straight line the ground rises above a 3.2° path; real approaches here curve.") : "") + " <span>© OpenStreetMap · Mapzen</span>" : trail ? `<b style="color:${STHEX.trail}">▬</b> ${T("पदमार्ग", "Trail")} ` + T("पदमार्गको रेखा देखाउनका लागि सरलीकृत छ, बाटो पत्ता लगाउन होइन। उचाइ वास्तविक हो; रूख, अरू पदयात्री, भरिया र खच्चर सजावट हुन्। झोलुङ्गे पुल पदमार्गका होचा बिन्दुमा र चिया घर नक्साले नाम दिएका ठाउँमा चित्रण मात्र हुन्; ती नक्सामा भएका पुल वा लज होइनन्। हिउँ, मौसम र बाटोको अवस्था देखिँदैन।", "The trail line is simplified for display, not for navigation. Heights are real; trees, other walkers, porters and mules are decoration. Suspension bridges are drawn at the trail\u2019s low points and tea houses at the places the map names, as illustration only; they are not mapped bridges or lodges. Snow, weather and trail conditions are not shown.") + " <span>© OpenStreetMap · Mapzen</span>" : sim && sim.mode === "drive" ? T("अभ्यास मात्र: वास्तविक बाटो, उचाइ र आधिकारिक अवस्था देखिन्छ, तर सडकको सतह, मौसम र वास्तविक सवारी देखिँदैन। रूख र गाडी सजावट हुन्।", "A simulation: the real line, heights, buildings and official status, but not the road surface, weather or live traffic. Trees and vehicles are decoration.")
        : o.note ? o.note() : `${[...new Set(zones.map((z) => z.status))].map((k) => `<b style="color:${STHEX[k]}">▬</b> ${T(...STN[k])}`).join(" &nbsp;")} <span>${slides.length ? T("पहिरो चित्रण मात्र हो: सूचनाले ठ्याक्कै बिन्दु दिएको छैन। ", "The landslide is an illustration: the notice gives no exact point. ") : ""}${approx ? T("केही खण्डको रेखा सरलीकृत छ। ", "Some sections use a simplified line. ") : T("वास्तविक सडक रेखा र उचाइ। ", "Real road line and heights. ")}${T("भवन OpenStreetMap का वास्तविक आकार हुन् (तला नलेखिएकामा दुई तला मानिएको)। रूख र गाडी सजावट हुन्।", "Buildings are real OpenStreetMap footprints (two storeys assumed where floors are not mapped). Trees and vehicles are decoration.")} © OpenStreetMap · Mapzen</span>`;
    };
    let hudT = 0;
    function frame(t) {
      raf = 0; const dt = Math.min(0.25, (t - last) / 1000 || 0.016); last = t;
      if (sim) {
        const drive = sim.mode === "drive";
        if (!sim.paused) {
          if (drive) { const z = zoneAt(sim.s + 12), b = Math.abs(bend(sim.s + 8, 90)), gr = grade(sim.s); let target = sim.want / 3.6; if (trail) { target = sim.want / 3.6 * (gr > 8 ? 0.6 : gr > 3 ? 0.8 : 1); } if (b > 18) target = Math.min(target, Math.max(4, target * (1 - (b - 18) / 85))); if (gr > 6) target *= 0.85;
            if (z && z.status === "oneway") target = Math.min(target, 20 / 3.6);
            if (runs.some((r) => r.deep && sim.s > r.s0 - 60 && sim.s < r.s1)) target = Math.min(target, 40 / 3.6);   /* tunnels are driven slowly; Nagdhunga is signed 40 km/h in OpenStreetMap */
            { const m = marks.find((q) => q.stop && !q.done && sim.s < q.s0 && sim.s + 22 >= q.s0); if (m) { m.done = true; sim.stop = T("अहिले बाटो बन्द छ: प्रहरीको सूचना अनुसार यहाँ सवारी रोकिन्छ।", "The road is closed now: by police notice, vehicles are stopped here."); sim.paused = true; sim.v = 0; } }
            if (feats.some((ft) => ft.s > sim.s && ft.s < sim.s + 30 && "xsbl".indexOf(ft.k) >= 0)) target = Math.min(target, 18 / 3.6);
            if (z && z.status === "blocked" && !sim.hard) { sim.hard = true; sim.stop = T("यो खण्ड आधिकारिक सूचना अनुसार बन्द छ। यात्रा अघि प्रहरी (१००) मा बुझ्नुहोस्।", "This section is blocked by official notice. Check with police (100) before you travel."); sim.paused = true; sim.v = 0; }
            if (props.some((p) => p.k === "toll" && p.s > sim.s - 6 && p.s < sim.s + 45)) target = Math.min(target, 15 / 3.6);   /* slowly through the toll booths */
            { const ld = lead(); if (ld) target = Math.min(target, CSPD * ld.k * (ld.s - sim.s < gapOf(ld, { kind: trail ? "walk" : "car" }) + 3 ? 0.98 : 1.15)); }   /* behind another vehicle: its speed, not through it */
            sim.v += clamp(target - sim.v, -5.5 * dt, 2.4 * dt); sim.s += sim.v * dt * sim.warp; flow(dt * Math.min(sim.warp, 4)); }
          else { const bw = Math.abs(bend(sim.s + 10, 110)), tv = air ? Math.min(62, Math.sqrt(Math.max(0, 2 * 2.4 * (LEN - 140 - sim.s)))) : trail ? 9 : Math.max(9, 22 * (1 - Math.min(0.6, bw / 120))); sim.v += clamp(tv - sim.v, -8 * dt, 5 * dt); sim.s += sim.v * dt * sim.warp; }   /* about 80 km/h on the straight, slower through bends */
          if (air && sim.s > air.thr && sim.v < 0.6 && !sim.paused) { sim.paused = true; sim.v = 0; sim.stop = T("धावनमार्गमा।", "On the runway."); }
          if (sim.s >= endS) { sim.s = endS; sim.paused = true; sim.v = 0; sim.stop = clipped && o.endText ? o.endText() : T("पुगियो।", "You have arrived."); }
        }
        const a = at(sim.s), ah = at(sim.s + (drive ? 30 : 45)), want = Math.atan2(ah.x - a.x, ah.y - a.y); let d = want - cam.yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
        const e = Math.min(1, dt * ((drive ? (sim.view === "seat" ? 9 : 2.6) : 2.2) + sim.warp * 0.8)), k = Math.min(1, dt * (drive ? 6 : 3));
        if (air) { /* the eye rides a 3.2 degree line down to the runway, then along it */
          const th = at(air.thr), hy = Math.atan2(th.dx, th.dy), before = sim.s < air.thr, ez = th.z + Math.max(0, air.thr - sim.s) * Math.tan(3.2 * RAD) + (before ? 14 : 3.4), pw = (before ? 5.5 : 2.4) * RAD, kk = Math.min(1, dt * 5);
          let dd = hy - cam.yaw; while (dd > Math.PI) dd -= 2 * Math.PI; while (dd < -Math.PI) dd += 2 * Math.PI; cam.yaw += dd * kk; cam.pitch += (pw - cam.pitch) * kk; cam.dist += (22 - cam.dist) * kk;
          const cp2 = Math.cos(cam.pitch); cam.tx += (a.x + Math.sin(cam.yaw) * cp2 * cam.dist - cam.tx) * kk; cam.ty += (a.y + Math.cos(cam.yaw) * cp2 * cam.dist - cam.ty) * kk; cam.tz += (ez - Math.sin(cam.pitch) * cam.dist - cam.tz) * kk; }
        else { const seat = drive && sim.view === "seat";
          if (seat) { /* the driver's eye sits in the car, in the left lane; the view point is set from the eye, not the other way round */
            const a2 = at(sim.s + 14), hy = Math.atan2(a2.x - a.x, a2.y - a.y); let dd = hy - cam.yaw; while (dd > Math.PI) dd -= 2 * Math.PI; while (dd < -Math.PI) dd += 2 * Math.PI; cam.yaw += dd * Math.min(1, dt * 6);
            const kk = Math.min(1, dt * 8), cp2 = Math.cos(cam.pitch), ex = a.x - a.dy * (trail ? 0 : 1.42), ey = a.y + a.dx * (trail ? 0 : 1.42), ez = a.z + (trail ? 2.3 : 2.05);   /* left lane, and the driver sits on the right of the car, as in Nepal */
            cam.tx += (ex + Math.sin(cam.yaw) * cp2 * cam.dist - cam.tx) * kk; cam.ty += (ey + Math.cos(cam.yaw) * cp2 * cam.dist - cam.ty) * kk; cam.tz += (ez - Math.sin(cam.pitch) * cam.dist - cam.tz) * kk; }
          else { cam.yaw += d * e; const ah2 = drive ? (trail ? 2 : 6) : 12, lo = drive || trail ? 0 : 1.8;   /* Nepal keeps left: the ride looks along the left lane, not down the middle */
            cam.tx += (a.x + a.dx * ah2 - a.dy * lo - cam.tx) * k; cam.ty += (a.y + a.dy * ah2 + a.dx * lo - cam.ty) * k; cam.tz += (a.z + (drive ? 1.6 : 2.2) - cam.tz) * k; } }
        if (!air) { const seat = drive && sim.view === "seat"; cam.dist += ((seat ? 22 : drive ? (trail ? 8 : 19) : (trail ? 26 : 34)) - cam.dist) * Math.min(1, dt * (seat ? 4 : 1.6)); cam.pitch += ((seat ? 2.2 : drive ? 12 : 13) * RAD - cam.pitch) * Math.min(1, dt * (seat ? 4 : 1.6)); }
        if (!cock.hidden) { const st = clamp(bend(sim.s, 22) * 2.4, -120, 120); steer += (st - steer) * Math.min(1, dt * 5); whl.style.transform = `rotate(${steer.toFixed(1)}deg)`; ndl.setAttribute("transform", `rotate(${(-120 + Math.min(100, kmh(sim.v)) * 2.4).toFixed(1)} 60 60)`); const kk2 = N(kmh(sim.v)); if (dkm.textContent !== kk2) dkm.textContent = kk2; }
        dirty = true; if (t - hudT > 220) { hudT = t; hudDraw(); }
      }
      if (!sim && live && vis && !flat) { if (t - liveT > 60) { const d2 = Math.min(0.2, (t - liveT) / 1000); liveT = t; flow(d2); dirty = true; } }
      if (dirty) draw();
      if (vis && (sim || (live && !flat))) raf = requestAnimationFrame(frame);
    }
    const kick = () => { dirty = true; if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    const start = (mode) => { if (flat) { flat = false; el.classList.remove("flat2d"); el.querySelectorAll(".d3mode button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === "3d" ? "true" : "false")); } sim = { mode, view: mode === "drive" ? "seat" : "chase", s: startS, v: 0, want: trail ? 5 : 40, warp: trail && mode === "drive" ? 20 : 1, paused: false, stop: "", hard: false }; text(); hudDraw(); if (G.pulse && G.pulse.track) G.pulse.track("drive3d-" + mode); kick(); };
    const end = () => { if (!sim) return; sim = null; touched = false; cam = home(); text(); hudDraw(); kick(); };
    bFly.onclick = () => start("fly"); bDrive.onclick = () => start("drive");
    el.querySelectorAll(".rsctl button").forEach((b) => (b.onclick = () => { const a = b.dataset.a; if (a === "sun") { forceDay = !forceDay; light = sun(forceDay); b.classList.toggle("on", forceDay); return kick(); } if (sim) return end();
      touched = a !== "home"; if (a === "in") cam.dist = Math.max(60, cam.dist / 1.5); else if (a === "out") cam.dist = Math.min(MAXD, cam.dist * 1.5); else if (a === "rot") { if (!flat) cam.yaw += 30 * RAD; } else cam = home(); kick(); }));
    /* 3D or 2D: 3D is the default; watching or driving always happens in 3D */
    const mode = (m) => { flat = m === "2d"; el.classList.toggle("flat2d", flat); el.querySelectorAll(".d3mode button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === m ? "true" : "false")); };
    el.querySelectorAll(".d3mode button").forEach((b) => (b.onclick = () => { if (sim) return; mode(b.dataset.v); touched = false; cam = home(); kick(); }));
    cv.addEventListener("keydown", (e) => { if (!sim) return; const k = { ArrowUp: "fast", ArrowDown: "slow", " ": "pause", Escape: "end" }[e.key]; if (k) { e.preventDefault(); key(k); } });
    const pts = new Map(); let pinch = 0;
    cv.addEventListener("pointerdown", (e) => { pts.set(e.pointerId, [e.clientX, e.clientY]); try { cv.setPointerCapture(e.pointerId); } catch (x) {} });
    cv.addEventListener("pointermove", (e) => {
      const p = pts.get(e.pointerId); if (!p || sim) return; touched = true; const dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) cam.dist = clamp(cam.dist * pinch / d, 60, MAXD); pinch = d; }
      else if (!flat && (e.pointerType === "touch" || e.shiftKey || e.buttons === 2)) { cam.yaw += dx * 0.006; if (e.pointerType !== "touch") cam.pitch = clamp(cam.pitch + dy * 0.004, 8 * RAD, 82 * RAD); }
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
    el._scenery = { bridges: tbr, tea: tea.map((t) => t.s), others: cars };   /* for the checks */
    el._seek = (q) => { if (sim) { sim.s = clamp(q, 0, LEN - 10); kick(); } };   /* move the ride along the road (used by the checks) */
    if (o.auto === "drive" || o.auto === "fly") setTimeout(() => start(o.auto), 350);   /* a caller may open straight into the ride */
    return { end, len: LEN, approx, snap: () => { draw(); const c2 = document.createElement("canvas"); c2.width = cv.width; c2.height = cv.height; c2.getContext("2d").drawImage(cv, 0, 0); return c2; } };   /* snap: the view as it stands, drawn this instant so it can be copied */
  }
  /* the same road as numbers, for the short route view: distance and height along it, sections, bridges and tunnels */
  function course(o) {
    return Promise.all(o.legs.map((l) => G.json("data/geo/drive/" + l.id + ".json"))).then((packs) => {
      const fr = packs[0].frame, fwd = (ll) => [(ll[1] - fr[0]) * fr[2], (ll[0] - fr[1]) * fr[3]], pts = [], zones = [], runs = [], feats = []; let S = 0, approx = false, unpaved = 0;
      o.legs.forEach((l, li) => { const J = packs[li], n = J.road.length / 3; approx = approx || J.approx;
        const nearI = (ll) => { if (!ll) return -1; const q = fwd(ll); let b = 0, bd = 1e18; for (let i = 0; i < n; i++) { const d = (J.road[i * 3] - q[0]) ** 2 + (J.road[i * 3 + 1] - q[1]) ** 2; if (d < bd) { bd = d; b = i; } } return b; };
        let i0 = nearI(l.from), i1 = nearI(l.to); if (i0 < 0) i0 = 0; if (i1 < 0) i1 = n - 1; if (i0 === i1) { i0 = 0; i1 = n - 1; } if (l.up && J.road[i0 * 3 + 2] > J.road[i1 * 3 + 2]) { const t0 = i0; i0 = i1; i1 = t0; } const dir = i1 > i0 ? 1 : -1, s0 = S, at = {};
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
