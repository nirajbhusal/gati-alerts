import test from "node:test"; import assert from "node:assert/strict";
import worker from "../src/index.js";
import { JOBS, due, tick } from "../src/clock.js";
const at = (iso) => Date.parse(iso);
const names = (ms) => due(ms).map((j) => j.file).sort();
function env(extra) { const kv = new Map(); return { KV: { get: async (k) => kv.get(k) ?? null, put: async (k, v) => { kv.set(k, v); } }, _kv: kv, ...extra }; }
function fake(status = 204) { const calls = []; const f = async (url, init) => { calls.push({ url, init, body: JSON.parse(init.body) }); return new Response(null, { status: typeof status === "function" ? status(url) : status }); }; return { f, calls }; }

test("due: each job starts on the first tick of its period", () => {
  assert.deepEqual(names(at("2026-12-15T06:08:00Z")), ["broadcast.yml", "dhm-watch.yml", "flights.yml", "poll.yml", "rivers.yml"]);
  assert.deepEqual(names(at("2026-12-15T06:38:00Z")), ["broadcast.yml", "flights.yml"]);
  assert.deepEqual(names(at("2026-12-15T07:08:00Z")), ["broadcast.yml", "flights.yml", "rivers.yml"]);
  assert.deepEqual(names(at("2026-12-15T07:38:00Z")), ["broadcast.yml", "flights.yml"]);
});

test("due: over a day every job starts as often as its period says", () => {
  const n = {}; for (let i = 0; i < 48; i++) for (const j of due(at("2026-12-15T00:08:00Z") + i * 30 * 60000)) n[j.file] = (n[j.file] || 0) + 1;
  for (const j of JOBS) assert.equal(n[j.file], 1440 / j.every, j.file);
});

test("tick: does nothing and calls nobody without the token", async () => {
  const { f, calls } = fake(); const e = env();
  assert.deepEqual(await tick(e, at("2026-12-15T06:08:00Z"), f), { ok: false, reason: "not_configured", started: [] });
  assert.equal(calls.length, 0); assert.equal(e._kv.size, 0);
});

test("tick: starts the due jobs on main with the token, and poll keeps to the sources that are due", async () => {
  const { f, calls } = fake(); const e = env({ CLOCK_TOKEN: " t0ken ", REPORT_REPO: "someone/fork" });
  const out = await tick(e, at("2026-12-15T06:08:00Z"), f);
  assert.equal(out.ok, true); assert.equal(calls.length, 5);
  for (const c of calls) { assert.match(c.url, /^https:\/\/api\.github\.com\/repos\/someone\/fork\/actions\/workflows\/[a-z-]+\.yml\/dispatches$/); assert.equal(c.init.method, "POST"); assert.equal(c.init.headers.Authorization, "Bearer t0ken"); assert.equal(c.body.ref, "main"); }
  assert.deepEqual(calls.find((c) => c.url.includes("/poll.yml/")).body.inputs, { all: "false" });
  assert.equal(calls.find((c) => c.url.includes("/rivers.yml/")).body.inputs, undefined);
  const saved = JSON.parse(e._kv.get("clock:last")); assert.equal(saved.at, "2026-12-15T06:08:00.000Z"); assert.equal(saved.started.length, 5);
  assert.ok(!e._kv.get("clock:last").includes("t0ken"));
});

test("tick: one job that fails to start does not stop the others", async () => {
  const { f, calls } = fake((u) => (u.includes("/flights.yml/") ? 403 : 204));
  const out = await tick(env({ CLOCK_TOKEN: "t" }), at("2026-12-15T06:38:00Z"), f);
  assert.equal(calls.length, 2); assert.equal(out.ok, false);
  assert.deepEqual(out.started, [{ file: "flights.yml", status: 403 }, { file: "broadcast.yml", status: 204 }]);
  const boom = async () => { throw new Error("network"); };
  assert.deepEqual((await tick(env({ CLOCK_TOKEN: "t" }), at("2026-12-15T06:38:00Z"), boom)).started.map((s) => s.status), [0, 0]);
});

test("the Worker has a scheduled handler that hands the tick to waitUntil", async () => {
  assert.equal(typeof worker.scheduled, "function"); let waited = null;
  worker.scheduled({ scheduledTime: at("2026-12-15T06:08:00Z"), cron: "8,38 * * * *" }, env(), { waitUntil: (p) => { waited = p; } });
  assert.deepEqual(await waited, { ok: false, reason: "not_configured", started: [] });
});
