/* Roads that share another road's closed stretch: G.roadShare in assets/js/common.js. Run: node --test scripts/tests/roadshare.test.mjs */
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs";
const root = new URL("../../", import.meta.url), read = (p) => fs.readFileSync(new URL(p, root), "utf8"), src = read("assets/js/common.js");
const cut = (a, b) => src.slice(src.indexOf(a), src.indexOf(b, src.indexOf(a))), G = {};
new Function("G", cut("const ROADSAME", "const rdFile") + cut("G.roadShare =", "const rawJson"))(G);
const S = JSON.parse(read("data/road-shared.json")), day = (d) => Date.parse(d + "+05:45");
/* roads.json as the daily update may write it: the two roads the notice does not name come back as open */
const daily = (f) => { const d = JSON.parse(read("data/roads.json")); d.routes.forEach((r) => { if (S.closures[0].also.includes(r.id)) { r.status = "open"; r.note_en = "Open: not on the notice."; r.note_ne = "खुला"; } }); const a = d.routes.find((r) => r.id === "araniko"); a.status = "blocked"; if (f) f(a); return d; };
const two = (d) => S.closures[0].also.map((id) => d.routes.find((r) => r.id === id));
test("closed through 9 January, whatever the daily update wrote", () => { for (const t of ["2026-12-30T09:00", "2027-01-03T09:00", "2027-01-09T23:00"]) for (const w of ["blocked", "closed"]) two(G.roadShare(daily((a) => (a.status = w)), S, day(t))).forEach((r) => { assert.equal(r.status, "blocked"); assert.ok(r.note_en.startsWith(S.closures[0].part_en)); }); });
test("open again after the last day, or once the named road opens", () => {
  const d = G.roadShare(daily(), S, day("2026-12-30T09:00")); two(G.roadShare(d, S, day("2027-01-10T00:01"))).forEach((r) => assert.equal(r.status, "open"));
  two(G.roadShare(daily((a) => { a.status = "open"; a.note_en = "Open: not on the notice."; }), S, day("2026-12-31T09:00"))).forEach((r) => assert.equal(r.status, "open")); });
test("a later date in the notice keeps them closed; a missing file changes nothing", () => {
  two(G.roadShare(daily((a) => (a.note_en += " Extended to 20 Jan 2027.")), S, day("2027-01-15T09:00"))).forEach((r) => { assert.equal(r.status, "blocked"); assert.ok(r.note_en.startsWith(S.closures[0].later_en)); });
  two(G.roadShare(daily(), null, day("2026-12-31T09:00"))).forEach((r) => assert.equal(r.status, "open")); });
