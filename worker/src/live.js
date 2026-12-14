/* Live citizen reports, phase 1 (design: docs "Live citizen reports").
   A person standing at a hazard reports its kind; it is public at once, marked "reported", and the people who pass
   say "still there" or "not there". Nothing here is an official alert and nothing is pushed to anyone.

   Kept deliberately small:
   - no free text and no photo are published, so there is nothing to moderate for wording;
   - the point is rounded to about 100 m and no address of the sender is stored, only a salted hash used to stop
     double votes, which expires with the report;
   - every report expires on its own (roads 2 h, flood 6 h, fire 3 h, a traffic jam 1 h) unless people keep confirming it;
   - two "not there" answers that outnumber the "still there" ones remove it.
   Storage is one small KV document. KV is eventually consistent, so two writes in the same second can lose one
   vote; that is accepted for phase 1 and is the reason phase 2 moves to a database. */
const json = (o, status, h) => new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...(h || {}) } });

export const KINDS = { road_blocked: 2, road_oneway: 2, landslide: 2, accident: 2, flood: 6, fire: 3, jam: 1 };   /* hours a report lives without confirmation */
const KEY = "live:v1", NEAR_M = 10000, SAME_M = 300, CONFIRM_AT = 2, MAX_ACTIVE = 400;
const BOX = { s: 26.3, n: 30.5, w: 80.0, e: 88.3 };

export const metres = (a, b) => { const r = Math.PI / 180, x = (b[1] - a[1]) * r * Math.cos(((a[0] + b[0]) / 2) * r), y = (b[0] - a[0]) * r; return Math.sqrt(x * x + y * y) * 6371000; };
const num = (v) => (typeof v === "number" && Number.isFinite(v) ? v : NaN);
const inNepal = (p) => p[0] >= BOX.s && p[0] <= BOX.n && p[1] >= BOX.w && p[1] <= BOX.e;

/** Checks a report body. Returns { report } or { error }. */
export function validLive(b) {
  if (!b || typeof b !== "object") return { error: "bad_request" };
  if (b.website) return { error: "rejected" };                                           // honeypot field
  if (!(num(b.elapsed) >= 2500)) return { error: "too_fast" };
  if (!Object.prototype.hasOwnProperty.call(KINDS, b.kind)) return { error: "kind" };
  const p = [num(b.lat), num(b.lon)], h = Array.isArray(b.here) ? [num(b.here[0]), num(b.here[1])] : [NaN, NaN];
  if (!(p[0] === p[0] && p[1] === p[1]) || !inNepal(p)) return { error: "place" };
  if (!(h[0] === h[0] && h[1] === h[1])) return { error: "location_needed" };
  if (metres(p, h) > NEAR_M) return { error: "too_far" };                                // you report what you can see
  return { report: { kind: b.kind, lat: Math.round(p[0] * 1000) / 1000, lon: Math.round(p[1] * 1000) / 1000 } };
}

export async function who(ip, salt) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(salt || "gati-live") + "|" + ip));
  return [...new Uint8Array(d)].slice(0, 9).map((x) => x.toString(16).padStart(2, "0")).join("");
}

/** Drops what has expired or been voted away. */
export function prune(list, now) { return list.filter((r) => r.exp > now && !(r.no >= 2 && r.no > r.yes)); }

/** Applies one answer to a report: yes extends its life (never past three lifetimes from the start), no counts against it. */
export function applyVote(r, v, now) {
  const ttl = KINDS[r.kind] * 3600e3;
  if (v === "yes") { r.yes++; r.exp = Math.min(r.t + ttl * 3, now + ttl); if (r.yes >= CONFIRM_AT) r.st = "confirmed"; }
  else r.no++;
  return r;
}

const pub = (r) => ({ id: r.id, kind: r.kind, lat: r.lat, lon: r.lon, t: r.t, exp: r.exp, yes: r.yes, no: r.no, st: r.st });
const load = async (env) => { try { return JSON.parse((await env.KV.get(KEY)) || "[]"); } catch (e) { return []; } };
const save = (env, list) => env.KV.put(KEY, JSON.stringify(list), { expirationTtl: 7 * 86400 });

export async function handleLive(req, env, cors, bump) {
  const url = new URL(req.url), now = Date.now();
  if (!env.KV || String(env.LIVE_REPORTS || "") !== "on") return json({ error: "not_configured" }, 503, cors || {});
  if (url.pathname === "/live/reports" && req.method === "GET") {
    const list = prune(await load(env), now);
    return new Response(JSON.stringify({ now, reports: list.map(pub) }), { headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=20", ...(cors || {}) } });
  }
  if (url.pathname === "/live/pull" && req.method === "POST") {                          // a moderator removes a report
    const want = String(env.MOD_TOKEN || ""), got = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    if (!want || got !== want) return json({ error: "forbidden" }, 403);
    let b; try { b = await req.json(); } catch (e) { return json({ error: "bad_request" }, 400); }
    const list = prune(await load(env), now), left = list.filter((r) => r.id !== String(b && b.id));
    await save(env, left); return json({ ok: true, removed: list.length - left.length }, 200);
  }
  if (!cors) return json({ error: "origin_not_allowed" }, 403);
  if (req.method !== "POST") return json({ error: "not_found" }, 404, cors);
  let b; try { b = await req.json(); } catch (e) { return json({ error: "bad_request" }, 400, cors); }
  const ip = req.headers.get("CF-Connecting-IP") || "0", me = await who(ip, env.LIVE_SALT), day = new Date(now).toISOString().slice(0, 10), hour = new Date(now).toISOString().slice(0, 13);
  let list = prune(await load(env), now);

  if (url.pathname === "/live/vote") {
    const v = b && b.v === "yes" ? "yes" : b && b.v === "no" ? "no" : "", r = list.find((x) => x.id === String(b && b.id));
    if (!v) return json({ error: "bad_request" }, 400, cors);
    if (!r) return json({ error: "gone" }, 404, cors);
    if (!(await bump(env, `lvh:${me}:${hour}`, 3700, +env.LIVE_VOTES_PER_HOUR || 30))) return json({ error: "rate_limited" }, 429, cors);
    const vk = `lv:${r.id}:${me}`;
    if (await env.KV.get(vk)) return json({ error: "already", report: pub(r) }, 409, cors);   // one answer each, and not on your own report
    await env.KV.put(vk, v, { expirationTtl: 3 * KINDS[r.kind] * 3600 + 600 });
    applyVote(r, v, now); list = prune(list, now); await save(env, list);
    return json({ ok: true, report: list.includes(r) ? pub(r) : null }, 200, cors);
  }

  if (url.pathname === "/live/report") {
    const { report, error } = validLive(b); if (error) return json({ error }, 400, cors);
    if (!(await bump(env, `lrh:${me}:${hour}`, 3700, +env.LIVE_PER_IP_PER_HOUR || 3)) || !(await bump(env, `lrd:${me}:${day}`, 90000, +env.LIVE_PER_IP_PER_DAY || 8))) return json({ error: "rate_limited" }, 429, cors);
    if (!(await bump(env, `lcap:${day}`, 90000, +env.LIVE_DAILY_CAP || 500))) return json({ error: "daily_cap" }, 429, cors);
    /* the same thing reported again from the same spot is a second person saying "still there", not a second pin */
    const same = list.find((x) => x.kind === report.kind && metres([x.lat, x.lon], [report.lat, report.lon]) <= SAME_M);
    if (same) { const vk = `lv:${same.id}:${me}`; if (!(await env.KV.get(vk))) { await env.KV.put(vk, "yes", { expirationTtl: 3 * KINDS[same.kind] * 3600 + 600 }); applyVote(same, "yes", now); await save(env, list); }
      return json({ ok: true, merged: true, report: pub(same) }, 200, cors); }
    if (list.length >= MAX_ACTIVE) return json({ error: "daily_cap" }, 429, cors);
    const r = { id: now.toString(36) + Math.floor(Math.random() * 1296).toString(36).padStart(2, "0"), ...report, t: now, exp: now + KINDS[report.kind] * 3600e3, yes: 0, no: 0, st: "reported" };
    await env.KV.put(`lv:${r.id}:${me}`, "own", { expirationTtl: 3 * KINDS[r.kind] * 3600 + 600 });
    list.push(r); await save(env, list);
    return json({ ok: true, report: pub(r) }, 201, cors);
  }
  return json({ error: "not_found" }, 404, cors);
}
