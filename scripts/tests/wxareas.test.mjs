/* The rule that reads which districts the five-day weather bulletin names (wxAreas in assets/js/common.js and embed.js).
   Fails when the daily file names districts the pages can't read, so nobody is told "no alert" by mistake.
   Run: node --test scripts/tests/wxareas.test.mjs (test_wx_areas.py runs it with the other checks). */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
const read = (p) => readFileSync(new URL("../../" + p, import.meta.url), "utf8");
const rule = (p) => { const m = /\/\* wxareas:start \*\/\n([\s\S]*?)\n\s*\/\* wxareas:end \*\//.exec(read(p)); assert.ok(m, p + " has the rule"); return m[1].split("\n").map((l) => l.trim()).join("\n"); };
const src = rule("assets/js/common.js"), wxAreas = vm.runInNewContext(`(() => { ${src}; return wxAreas; })()`);
const DL = JSON.parse(read("data/districts.json")), DN = DL.map((x) => [x.code, x.en]), code = (en) => DL.find((x) => x.en === en).code;
const get = (level, en, more) => { const a = wxAreas({ level, en, ...more }, DN); return a && JSON.parse(JSON.stringify(a)); };
const DEC29 = "10 districts orange (be prepared): Bajhang, Bajura, Darchula, Dolpa, Humla, Jumla, Kalikot, Manang, Mugu and Mustang; 18 districts yellow: Achham, Baitadi, Dadeldhura, Dailekh, Dolakha, Doti, Gorkha, Jajarkot, Kaski, Lamjung, Myagdi, Rasuwa, Rukum East, Rukum West, Sankhuwasabha, Sindhupalchok, Solukhumbu and Taplejung; green elsewhere";

test("the site and the widget hold the same rule, and the same 77 districts", () => {
  assert.equal(rule("assets/js/embed.js"), src);
  const m = /G\.WXDN = ("[^"]+")(\.split.+);$/m.exec(read("assets/js/common.js")); assert.ok(m);
  assert.deepEqual(JSON.parse(JSON.stringify(vm.runInNewContext(m[1] + m[2]))).sort(), DN.slice().sort());
});
test("today's file: every day that names districts can be read", () => {
  const days = JSON.parse(read("data/weather.json")).bulletin5.days, bad = [];
  for (const d of days) { if (d.level === "green" || (d.provinces || []).length || wxAreas(d, DN)) continue;
    const t = String(d.en || ""), named = DN.filter((x) => new RegExp("\\b" + x[1] + "\\b", "i").test(t)).map((x) => x[1]);
    if (named.length || /\d+ (?:[a-z]+ )?districts/i.test(t)) bad.push(`${d.ad}: "${t}"`); }
  assert.deepEqual(bad, [], 'data/weather.json names districts the pages cannot read. Write each day as "13 districts yellow (be updated): Bajhang, Bajura, ... and Myagdi; green elsewhere", with every district named and the right number.');
});
test("the browser extension reads today's file as the site does, or points to the Weather page", () => {
  const x = read("extension/shared.js"), at = x.indexOf("function wxAreas"); let i = x.indexOf("{", at), n = 0; const from = at; for (; ; i++) { if (x[i] === "{") n++; else if (x[i] === "}" && !--n) break; }
  const ext = vm.runInNewContext(`(() => { const DISTRICTS = ${JSON.stringify(DL.map((d) => [d.code, d.ne, d.en]))}; ${x.slice(from, i + 1)}; return wxAreas; })()`);
  for (const d of JSON.parse(read("data/weather.json")).bulletin5.days) { const own = ext(d); if (own) assert.equal(JSON.stringify(own), JSON.stringify(wxAreas(d, DN)), d.ad); }
});
test("reads each level's districts from the bulletin's line", () => {
  const a = get("orange", DEC29); assert.equal(a.orange.length, 10); assert.equal(a.yellow.length, 18); assert.ok(a.orange.includes(code("Bajhang"))); assert.ok(a.yellow.includes(code("Rukum East")));
  assert.ok(![...a.orange, ...a.yellow].includes(code("Kathmandu")));
  assert.equal(get("yellow", "16 Terai districts yellow (be updated; fog): Banke, Bara, Bardiya, Dang, Dhanusha, Kailali, Kanchanpur, Kapilbastu, Mahottari, Nawalparasi West, Parsa, Rautahat, Rupandehi, Saptari, Sarlahi and Siraha; green elsewhere").yellow.length, 16);
  const g = get("yellow", "3 Terai districts yellow (be updated; fog): Saptari, Siraha and Dhanusha (Madhesh Province); Jhapa, Morang and Sunsari in Koshi are green; green elsewhere"); assert.deepEqual(g, { yellow: ["Saptari", "Siraha", "Dhanusha"].map(code).sort((x, y) => DN.findIndex((d) => d[0] === x) - DN.findIndex((d) => d[0] === y)) });
  assert.deepEqual(get("orange", "Bad weather likely in 2 districts (be prepared): Humla and Mugu; bad weather possible in 1 district: Dolpa; no alert elsewhere"), { orange: DN.filter((x) => ["Humla", "Mugu"].includes(x[1])).map((x) => x[0]), yellow: [code("Dolpa")] });
  assert.equal(get("yellow", "2 Terai districts yellow (fog): Bara and Parsa; 2 mountain districts yellow (snow): Humla and Mugu; green elsewhere").yellow.length, 4);
  assert.deepEqual(get("green", "Every district green nationwide (no warning)"), {});
  assert.equal(get("yellow", "All districts yellow (be updated)").yellow.length, 77);
  assert.deepEqual(get("yellow", "", { areas: { yellow: ["NP0101"] } }), { yellow: ["NP0101"] });
});
test("says so when the districts can't be read, instead of no alert", () => {
  for (const en of ["19 Terai districts yellow (be updated; fog): the 17 districts of Poush 8 plus Kailali and Kanchanpur in Sudurpashchim; green elsewhere", "Parts of the northern mountain districts of western and central Nepal are yellow (be updated; snow)", "3 districts yellow: Humla and Mugu; green elsewhere", "2 districts yellow: Humla and Mugoo; green elsewhere", ""]) assert.equal(get("yellow", en), null, en);
  assert.equal(get("orange", "2 districts orange: Humla and Mugu; parts of Karnali yellow; green elsewhere"), null);
  assert.equal(get("orange", "2 districts yellow: Humla and Mugu; green elsewhere"), null);
});
test("Am I affected? gives a district its own level, none, or a pointer to the bulletin", () => {
  const G = { lang: "en", root: "/", SEVCOLOR: {}, num: String, npt: String, agencyOf: () => "x" }; vm.runInNewContext(read("assets/js/affectcore.js"), { window: { Gati: G }, localStorage: { getItem: () => null } });
  const day = (level, en, more) => { const d = { ad: "2026-12-29", level, en, ...more }, a = level !== "green" && wxAreas(d, DN); return level === "green" ? d : a ? { ...d, areas: a } : { ...d, areasNA: true }; };
  const v = (en, days) => G.affect.verdict([code(en)], { AL: { alerts: [] }, WX: { bulletin5: { id: "b", days } } }, 0);
  const D29 = [day("orange", DEC29)];
  assert.deepEqual([v("Bajhang", D29).lv, v("Bajhang", D29).wxTop.lv], [2, "orange"]); assert.deepEqual([v("Kaski", D29).lv, v("Kaski", D29).wxTop.lv], [1, "yellow"]); assert.deepEqual([v("Kathmandu", D29).lv, v("Kathmandu", D29).wxTop], [0, null]);
  const na = v("Kathmandu", [day("yellow", "19 Terai districts yellow (fog): the 17 districts of Poush 8 plus Kailali and Kanchanpur in Sudurpashchim; green elsewhere")]);
  assert.equal(na.wxTop.lv, "unknown"); const s = G.affect.sentences(na, "Kathmandu"); assert.match(s[0].text, /See the Weather page/); assert.ok(!s.some((x) => /No (?:active|weather)/.test(x.text)));
});
