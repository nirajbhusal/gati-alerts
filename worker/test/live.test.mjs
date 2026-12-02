import test from "node:test"; import assert from "node:assert/strict";
import { validLive, metres, prune, applyVote, KINDS } from "../src/live.js";
import { handle } from "../src/index.js";

const ORIGIN = "https://nirajbhusal.github.io";
const kv = () => { const m = new Map(); return { m, get: async (k) => (m.has(k) ? m.get(k) : null), put: async (k, v) => void m.set(k, v) }; };
const env = (o = {}) => ({ ALLOWED_ORIGINS: ORIGIN, KV: kv(), LIVE_REPORTS: "on", LIVE_SALT: "s", MOD_TOKEN: "mod", ...o });
const req = (path, body, ip = "1.1.1.1", h = {}) => new Request("https://w.example" + path, { method: body ? "POST" : "GET", headers: { Origin: ORIGIN, "Content-Type": "application/json", "CF-Connecting-IP": ip, ...h }, body: body ? JSON.stringify(body) : undefined });
const good = (o = {}) => ({ kind: "road_blocked", lat: 27.8061, lon: 84.6012, here: [27.807, 84.602], elapsed: 6000, website: "", ...o });

test("validation: kind, place in Nepal, sender near the spot, honeypot, speed", () => {
  assert.deepEqual(validLive(good()).report, { kind: "road_blocked", lat: 27.806, lon: 84.601 });
  assert.equal(validLive(good({ kind: "aliens" })).error, "kind");
  assert.equal(validLive(good({ lat: 40, lon: 2, here: [40, 2] })).error, "place");
  assert.equal(validLive(good({ here: null })).error, "location_needed");
  assert.equal(validLive(good({ here: [27.7, 85.3] })).error, "too_far");
  assert.equal(validLive(good({ website: "x" })).error, "rejected");
  assert.equal(validLive(good({ elapsed: 100 })).error, "too_fast");
  assert.ok(Math.abs(metres([27.8, 84.6], [27.8, 84.61]) - 984) < 15);
});

test("votes: yes extends and confirms, no removes once it outnumbers yes", () => {
  const t = 1e12, r = { kind: "flood", t, exp: t + KINDS.flood * 3600e3, yes: 0, no: 0, st: "reported" };
  applyVote(r, "yes", t + 1000); assert.equal(r.st, "reported"); applyVote(r, "yes", t + 2000); assert.equal(r.st, "confirmed");
  applyVote(r, "yes", t + 40 * 3600e3); assert.equal(r.exp, t + 3 * KINDS.flood * 3600e3);          // never past three lifetimes
  const q = { kind: "fire", t, exp: t + 1e7, yes: 0, no: 0, st: "reported" };
  applyVote(q, "no", t); assert.equal(prune([q], t).length, 1); applyVote(q, "no", t); assert.equal(prune([q], t).length, 0);
  assert.equal(prune([{ exp: t - 1, yes: 5, no: 0 }], t).length, 0);                                 // expired
});

test("off unless switched on", async () => {
  assert.equal((await handle(req("/live/reports"), env({ LIVE_REPORTS: "off" }))).status, 503);
});

test("report, list, vote once each, merge a repeat, moderator pull", async () => {
  const e = env();
  const made = await handle(req("/live/report", good()), e); assert.equal(made.status, 201);
  const id = (await made.json()).report.id;
  let list = await (await handle(req("/live/reports"), e)).json(); assert.equal(list.reports.length, 1); assert.equal(list.reports[0].st, "reported");
  assert.equal(JSON.stringify(list).includes("1.1.1.1"), false);                                      // no address is published
  assert.equal((await handle(req("/live/vote", { id, v: "yes" }), e)).status, 409);                   // not on your own report
  assert.equal((await handle(req("/live/vote", { id, v: "yes" }, "2.2.2.2"), e)).status, 200);
  assert.equal((await handle(req("/live/vote", { id, v: "yes" }, "2.2.2.2"), e)).status, 409);        // once each
  const again = await (await handle(req("/live/report", good({ lat: 27.8065, lon: 84.6015 }), "3.3.3.3"), e)).json();
  assert.equal(again.merged, true); assert.equal(again.report.id, id); assert.equal(again.report.st, "confirmed");
  assert.equal((await handle(req("/live/vote", { id, v: "maybe" }, "4.4.4.4"), e)).status, 400);
  assert.equal((await handle(req("/live/pull", { id }, "9.9.9.9"), e)).status, 403);
  assert.equal((await handle(req("/live/pull", { id }, "9.9.9.9", { Authorization: "Bearer mod" }), e)).status, 200);
  list = await (await handle(req("/live/reports"), e)).json(); assert.equal(list.reports.length, 0);
});

test("rate limit per sender and origin check", async () => {
  const e = env({ LIVE_PER_IP_PER_HOUR: "2" }); let last;
  for (let i = 0; i < 3; i++) last = await handle(req("/live/report", good({ lat: 27.8 + i * 0.05, here: [27.8 + i * 0.05, 84.602] }), "5.5.5.5"), e);
  assert.equal(last.status, 429);
  const bad = new Request("https://w.example/live/report", { method: "POST", headers: { Origin: "https://evil.example", "Content-Type": "application/json" }, body: JSON.stringify(good()) });
  assert.equal((await handle(bad, env())).status, 403);
});
