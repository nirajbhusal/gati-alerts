/* Ask chat answers from Gati's own data (assets/js/askdata.js). Run: node --test scripts/tests/askdata.test.mjs
   Uses small made-up data, so a data refresh never breaks it; the last test runs every topic on the real files. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url), root = new URL("../../", import.meta.url);
const M = require("../../assets/js/askdata.js"), BS = require("../../assets/js/bs.js");
const real = (p) => JSON.parse(readFileSync(new URL(p, root), "utf8"));
const NOW = Date.parse("2026-12-29T22:00:00+05:45");
const eng = (over = {}, now = NOW, my = "") => M.engine({ BS, now: () => now, uiLang: () => "ne", my: () => my, json: async (p) => { if (p in over) { if (over[p] === null) throw new Error("missing"); return structuredClone(over[p]); } return real(p); } });
/* the real road file with every road open and no notes, then the changes a test needs */
const roads = (ch = {}) => { const R = real("data/roads.json"); R.as_of = "2026-12-29T09:00:00+05:45"; R.routes.forEach((r) => { r.status = "open"; r.note_en = "Open."; r.note_ne = "खुला।"; Object.assign(r, ch[r.id] || {}); }); return R; };
const none = { alerts: [] };
const first = async (e, q) => (await e.ask(q)).answers[0];

test("answers in the language of the question", async () => {
  const e = eng({ "data/roads.json": roads(), "data/alerts.json": none });
  assert.equal((await e.ask("Is Kathmandu Pokhara road open?")).lang, "en");
  assert.equal((await e.ask("काठमाडौँ पोखरा सडक खुला छ?")).lang, "ne");
  assert.equal((await e.ask("pokhara jane bato khula cha?")).lang, "ne");
});
test("an open road reads open; closed and blocked both read closed", async () => {
  assert.equal((await first(eng({ "data/roads.json": roads(), "data/alerts.json": none }), "Kathmandu to Pokhara road")).status, "clear");
  for (const status of ["closed", "blocked"]) {
    const e = eng({ "data/roads.json": roads({ "mugling-pokhara": { status, note_en: "Fully blocked at Damauli by a landslide.", note_ne: "दमौलीमा पहिरोले पूर्ण अवरुद्ध।" } }), "data/alerts.json": none });
    const A = await first(e, "Kathmandu to Pokhara road"); assert.equal(A.status, "alert", status); assert.match(A.headline, /closed on part/); assert.ok(A.points.some((p) => /Damauli/.test(p.text)));
    assert.match((await first(e, "Which roads are closed right now?")).headline, /closed in 1 place\b/);
  }
});
test("one closed stretch written on several roads is one place, said once", async () => {
  const c = { status: "blocked", note_en: "Closed on part of the route: Dhulikhel to Khawa, to all vehicles until Poush 25 (9 Jan 2027).", note_ne: "मार्गको केही भाग बन्द: धुलिखेल–खावा खण्ड, पुस २५ (९ जनवरी २०२७) सम्म।" };
  const e = eng({ "data/roads.json": roads({ araniko: c, "hq-charikot": c, "hq-chautara": c }), "data/alerts.json": none });
  const A = await first(e, "Which roads are closed right now?"); assert.match(A.headline, /closed in 1 place\b/); assert.match(A.points[0].text, /Kodari.*Charikot.*Chautara.*Dhulikhel to Khawa/);
  for (const q of ["Is Dhulikhel to Charikot open?", "Kathmandu to Chautara road", "Is Kathmandu to Kodari open?"]) { const B = await first(e, q); assert.equal(B.status, "alert", q); assert.equal(B.points.filter((p) => /Dhulikhel to Khawa/.test(p.text)).length, 1, q); }
});
test("a summary note keeps the notice's second closed section and later limits", async () => {
  const note_en = "Closed on part of the route: Kagbeni to Muktinath, by snowfall. Nepal Police's notice says that the Kagbeni–Muktinath road section was fully blocked, and the Jomsom–Korala road section at Samar, ward 3 of the same rural municipality, was also fully blocked.";
  const note_ne = "मार्गको केही भाग बन्द: कागबेनी–मुक्तिनाथ खण्ड, हिमपातका कारण। नेपाल प्रहरीको सूचना अनुसार कागबेनी–मुक्तिनाथ सडक खण्ड पूर्ण रूपमा अवरुद्ध भएको छ, र ऐ. वडा नं. ३ समरस्थित जोमसोम–कोरला सडक खण्ड पनि पूर्ण रूपमा अवरुद्ध भएको छ।";
  const e = eng({ "data/roads.json": roads({ "jomsom-muktinath": { status: "blocked", note_en, note_ne } }), "data/alerts.json": none });
  for (const q of ["Korala road open?", "कोरला जाने बाटो खुला छ?"]) { const A = await first(e, q); assert.notEqual(A.status, "clear"); assert.ok(A.points.some((p) => /Korala road section at Samar is also fully closed|जोमसोम–कोरला सडक खण्ड पनि पूरै बन्द/.test(p.text)), q); }
});
test("a place Gati does not know is said first, never guessed", async () => {
  const A = await first(eng({ "data/roads.json": roads(), "data/alerts.json": none }), "road to Xanadu open?"); assert.equal(A.status, "no_info"); assert.match(A.headline, /no place called "Xanadu"/);
});
test("a question outside the data gets a plain no", async () => {
  const e = eng(); for (const q of ["who is the prime minister", "what is the bitcoin price"]) { const r = await e.ask(q); assert.equal(r.answers[0].topic, "none"); assert.equal(r.answers[0].status, "no_info"); }
});
test("a call for help shows the emergency numbers at once", async () => {
  const e = eng({ "data/contacts.json": null }); for (const q of ["help we are trapped", "बचाउनुहोस्"]) { const A = await first(e, q); assert.equal(A.topic, "help"); assert.ok(A.call); assert.match(A.headline, /1234|१२३४/); }
});
test("a river above its danger level is an alert", async () => {
  const V = real("data/rivers.json"); V.as_of_iso = "2026-12-29T20:00:00+05:45"; V.gauges[0].level = V.gauges[0].danger + 1; assert.equal((await first(eng({ "data/rivers.json": V, "data/alerts.json": none }), "river levels")).status, "alert");
});
test("old data carries its date in the first line", async () => {
  const A = await first(eng({ "data/roads.json": roads(), "data/alerts.json": none }, NOW + 20 * 864e5), "Kathmandu to Pokhara road"); assert.match(A.headline, /^As of 29 Dec/);
  const W = await first(eng({}, NOW + 200 * 864e5), "weather in Kathmandu"); assert.equal(W.status, "no_info");
});
test("missing files never break the chat", async () => {
  const gone = Object.fromEntries(["alerts", "roads", "rivers", "weather", "power", "fuel", "contacts", "calendar", "traffic", "trek-permits", "travel-advisory"].map((k) => [`data/${k}.json`, null])), e = eng(gone);
  for (const q of QS) { const r = await e.ask(q); assert.ok(r.answers[0].headline, q); }
  await assert.rejects(eng({ "data/ask-places.json": null }).ask("weather"));   /* askpop.js then uses its short answers */
});
const QS = ["Kathmandu to Pokhara road", "roads closed", "weather in Kathmandu", "भोलि मौसम", "river levels", "any alert", "Is my district affected?", "pokhara", "latest earthquake", "power cut", "ambulance number", "Gorkha police number", "petrol price", "next holiday", "aaja kati gate", "Is trekking suspended?", "TIMS card fee", "traffic jam", "AQI", "flight to Lukla", "hospital", "hello", "landslide", "नमस्ते"];
test("every topic answers on today's files, with sources that exist", async () => {
  const e = eng({}, Date.now(), "chitwan");
  for (const q of QS) for (const A of (await e.ask(q)).answers) { assert.ok(A.headline, q); A.points.forEach((p) => { assert.ok(!/undefined|NaN|\[object/.test(p.text), `${q}: ${p.text}`); p.cite.forEach((i) => assert.ok(A.cites[i], q)); }); assert.ok(!/—|\bwarnings?\b/i.test(A.headline), q); }
});
