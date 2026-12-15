/* What to do, shown as pictures. The page's official guidance stays as written (and is what loads without scripts);
   this turns each point into an animated pictogram with a Do / Do not mark, one hazard at a time, with the
   sentence under the picture. The drawings are Gati's own illustrations of the sentence, not official artwork;
   the people and houses are drawn in the dress and building style of Nepal's hills. */
(function () {
  "use strict";
  const G = window.Gati, grid = document.querySelector("body[data-page=safety] .sgrid"), toc = document.querySelector(".stoc"); if (!G) return;
  const T = (ne, en) => (G.lang === "ne" ? ne : en), INK = "#14202B", RED = "#DC2626", GRN = "#16a34a", BLU = "#2B7BD6", EAR = "#8A6A4A", YEL = "#F5B301";
  /* ---- small drawing kit (viewBox 0 0 160 100) ---- */
  /* people drawn as people of Nepal: a man in daura-suruwal, waistcoat and Dhaka topi, a woman in kurta and shawl with a tika */
  const SKIN = "#C48A5E", HAIR = "#1E1A17";
  const man = (x, y, o) => { o = o || {}; const w = !!o.w, top = w ? (o.c || "#C2334D") : "#E9E3D6", leg = w ? "#2F7D6B" : "#E9E3D6", ay = o.up ? -9 : 7, hy = y - 29;
    return `<g class="${o.cl || ""}" style="transform-origin:${x}px ${y}px">
      <path d="M${x - 3} ${y - 13}l-1 12M${x + 3} ${y - 13}l1 12" stroke="${leg}" stroke-width="4.4" stroke-linecap="round"/><path d="M${x - 6} ${y}h4M${x + 2} ${y}h4" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M${x - 6} ${y - 22}l-6 ${ay}M${x + 6} ${y - 22}l6 ${ay}" stroke="${top}" stroke-width="4" stroke-linecap="round"/><circle cx="${x - 12}" cy="${y - 22 + ay}" r="2" fill="${SKIN}"/><circle cx="${x + 12}" cy="${y - 22 + ay}" r="2" fill="${SKIN}"/>
      <path d="M${x - 6.5} ${y - 23}q6.5-3 13 0l${w ? 2.5 : 1} ${w ? 15 : 12}h-${w ? 18 : 15}z" fill="${top}" stroke="${INK}" stroke-width=".8" stroke-linejoin="round"/>
      ${w ? `<path d="M${x - 6.5} ${y - 23}q6.5 6 13 9l-1 3q-8-3-13-8z" fill="${YEL}"/>` : `<path d="M${x - 6.5} ${y - 23}l2.5 0 1.5 12h-5zM${x + 6.5} ${y - 23}l-2.5 0-1.5 12h5z" fill="#34404F"/>`}
      <circle cx="${x}" cy="${hy}" r="5.2" fill="${SKIN}"/>
      ${w ? `<path d="M${x - 5.4} ${hy + 1}q-1-8 5.4-8t5.4 8q-1-4-5.4-4.4t-5.4 4.4z" fill="${HAIR}"/><circle cx="${x + 5}" cy="${hy + 3}" r="2.6" fill="${HAIR}"/><circle cx="${x}" cy="${hy - 2.2}" r=".9" fill="${RED}"/>` : `<path d="M${x - 5.2} ${hy - 1}q0-3 1.4-5.6l6.6-1.6q2.2 3 2.4 7.2z" fill="#B4553A" stroke="${INK}" stroke-width=".6"/><path d="M${x - 4} ${hy - 4.2}l8.4-1.6M${x - 4.6} ${hy - 2.4}l9.6-1" stroke="${YEL}" stroke-width=".9"/>`}
      <circle cx="${x - 1.9}" cy="${hy + .8}" r=".7" fill="${INK}"/><circle cx="${x + 1.9}" cy="${hy + .8}" r=".7" fill="${INK}"/><path d="M${x - 1.6} ${hy + 2.9}q1.6 1.2 3.2 0" fill="none" stroke="${INK}" stroke-width=".7" stroke-linecap="round"/></g>`; };
  /* a hill house: whitewashed below, ochre above, slate roof, carved wooden window */
  const house = (x, y, s) => { s = s || 1; return `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-17" y="-12" width="34" height="12" fill="#F3EEE4" stroke="${INK}" stroke-width="1.4"/><rect x="-17" y="-24" width="34" height="12" fill="#C9722F" stroke="${INK}" stroke-width="1.4"/><path d="M-22-23L0-36l22 13z" fill="#5E6670" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/><path d="M-22-23h44" stroke="#3E454D" stroke-width="2"/><rect x="-4" y="-10" width="8" height="10" fill="#6B4A2E"/><rect x="-12" y="-21" width="7" height="6" fill="#3B2A1C" stroke="#8A5A34" stroke-width="1"/><rect x="5" y="-21" width="7" height="6" fill="#3B2A1C" stroke="#8A5A34" stroke-width="1"/></g>`; };
  const himal = `<path d="M0 62l18-20 10 9 16-24 14 18 12-10 16 16 14-22 18 20 12-8 30 21z" fill="#B9C9DA" opacity=".8"/><path d="M44 27l5 9-9 1zM118 29l5 8-9 1zM18 42l4 5-7 1z" fill="#fff"/>`;
  const flags = (x, y, w) => `<path d="M${x} ${y}q${w / 2} 9 ${w} 0" fill="none" stroke="${INK}" stroke-width=".8"/>${[BLU, "#fff", RED, GRN, YEL].map((c, k) => { const t = (k + 0.5) / 5, fx = x + w * t, fy = y + 18 * t * (1 - t); return `<path class="sv-bob" d="M${(fx - 3).toFixed(1)} ${fy.toFixed(1)}h6v7h-6z" fill="${c}" stroke="${INK}" stroke-width=".4"/>`; }).join("")}`;
  const waves = (y, c) => `<g class="sv-flow"><path d="M-40 ${y}q10-7 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0v${100 - y}h-240z" fill="${c || BLU}" opacity=".85"/><path d="M-40 ${y + 7}q10-6 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0" fill="none" stroke="#fff" stroke-width="1.6" opacity=".6"/></g>`;
  const hill = (pts, c) => `<path d="${pts}" fill="${c || "#6E9B5A"}"/>`;
  const tree = (x, y) => `<path d="M${x} ${y}v-10" stroke="#6B4A2E" stroke-width="3"/><path d="M${x - 9} ${y - 9}l9-20 9 20z" fill="#2F7D3B"/>`;
  const bolt = (x, y) => `<path class="sv-flash" d="M${x} ${y}l-9 17h7l-5 15 14-20h-7l5-12z" fill="${YEL}" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/>`;
  const cloud = (x, y, c) => `<path d="M${x - 18} ${y}a8 8 0 0 1 4-15 11 11 0 0 1 21-2 8 8 0 0 1 9 17z" fill="${c || "#7C8794"}"/>`;
  const rain = (x, y) => `<g class="sv-rain" stroke="${BLU}" stroke-width="2" stroke-linecap="round">${[0, 9, 18, 27, 36].map((d, i) => `<path d="M${x + d} ${y + (i % 2) * 5}l-3 8"/>`).join("")}</g>`;
  const car = (x, y, c) => `<g transform="translate(${x} ${y})"><path d="M-17 0v-7l5-1 4-7h13l6 7 6 1v7z" fill="${c || "#E2362B"}" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/><circle cx="-9" cy="1" r="4" fill="${INK}"/><circle cx="9" cy="1" r="4" fill="${INK}"/></g>`;
  const arrow = (x1, y1, x2, y2, c) => { const a = Math.atan2(y2 - y1, x2 - x1), h = (d) => `${(x2 - 8 * Math.cos(a + d)).toFixed(1)} ${(y2 - 8 * Math.sin(a + d)).toFixed(1)}`; return `<g class="sv-nudge" stroke="${c || GRN}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M${x1} ${y1}L${x2} ${y2}M${h(0.5)}L${x2} ${y2}L${h(-0.5)}"/></g>`; };
  const fire = (x, y, s) => `<g class="sv-flick" style="transform-origin:${x}px ${y}px" transform="translate(${x} ${y}) scale(${s || 1})"><path d="M0 0c-10 0-13-9-7-17 1 5 4 5 4 1 0-6 4-9 6-13 0 8 9 10 9 19 0 6-5 10-12 10z" fill="#F2691E"/><path d="M0 0c-5 0-6-5-3-9 1 3 3 2 3-1 3 2 5 4 5 7 0 2-2 3-5 3z" fill="${YEL}"/></g>`;
  const siren = (x, y) => `<g transform="translate(${x} ${y})"><path d="M-7 0v-7a7 7 0 0 1 14 0v7z" fill="${RED}"/><rect x="-10" y="0" width="20" height="4" rx="1" fill="${INK}"/><g class="sv-pulse" stroke="${RED}" stroke-width="2.4" stroke-linecap="round" fill="none"><path d="M-13-12l-5-4M13-12l5-4M0-18v-6"/></g></g>`;
  const pole = (x, y, t) => `<g transform="translate(${x} ${y}) rotate(${t || 0})"><path d="M0 0v-34M-9-30h18" stroke="#5B4A3A" stroke-width="3" stroke-linecap="round"/></g>`;
  const ground = (y, c) => `<rect x="0" y="${y}" width="160" height="${100 - y}" fill="${c || "#CDBB9A"}"/>`;
  const rocks = (x, y) => `<g class="sv-fall" fill="#7B6A58" stroke="${INK}" stroke-width="1"><path d="M${x} ${y}l6-4 6 3-1 7-8 1z"/><path d="M${x + 13} ${y - 12}l5-3 4 3-1 5-6 1z"/><path d="M${x - 8} ${y - 16}l4-2 3 2-1 4-5 1z"/></g>`;
  const cross = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s || 1})"><rect x="-9" y="-9" width="18" height="18" rx="4" fill="#fff" stroke="${RED}" stroke-width="2"/><path d="M0-5v10M-5 0h10" stroke="${RED}" stroke-width="3.4" stroke-linecap="round"/></g>`;
  const sky = (c) => `<rect width="160" height="100" fill="${c}"/>`;
  /* ---- the scenes: [kind, drawing]; kind d = do, x = do not, i = know this. In the page's own order. ---- */
  const S = {
    flood: [
      ["d", sky("#DCEBFA") + himal + hill("M70 100L112 46q8-8 16 0l32 34v20z") + waves(78) + man(120, 44, { up: 1, w: 1 }) + arrow(52, 70, 96, 44) + siren(22, 30)],
      ["x", sky("#DCEBFA") + himal + man(52, 76) + car(110, 74) + waves(66)],
      ["d", sky("#F4EFE6") + ground(84) + `<path d="M48 84V46q0-8 8-8h48q8 0 8 8v38z" fill="#2F7D6B" stroke="${INK}" stroke-width="2"/><path d="M66 38q0-14 14-14t14 14" fill="none" stroke="${INK}" stroke-width="3"/><rect x="58" y="54" width="44" height="18" rx="3" fill="#256556"/>` + cross(80, 63, 0.7) + `<g class="sv-bob"><rect x="20" y="54" width="10" height="26" rx="3" fill="${BLU}"/><rect x="22" y="48" width="6" height="7" fill="${INK}"/><rect x="126" y="62" width="22" height="9" rx="2" fill="${YEL}" stroke="${INK}" stroke-width="1.4"/><path d="M148 60l8-3v19l-8-3z" fill="#fff" stroke="${INK}" stroke-width="1.2"/></g>`],
      ["x", sky("#EFE8DC") + ground(84) + `<path d="M34 50h26l-4 32H38z" fill="#B9A26A" stroke="${INK}" stroke-width="2"/><path d="M36 60h22" stroke="#7A6436" stroke-width="2"/>` + pole(112, 84, 38) + `<path d="M124 56q8 14 22 24" fill="none" stroke="${INK}" stroke-width="2"/>` + bolt(138, 62)],
    ],
    landslide: [
      ["d", sky("#E6EEF2") + himal + hill("M0 100V60L60 18l40 30v52z", "#8FA36A") + `<path class="sv-pulse" d="M52 30l6 10-5 8 7 10" fill="none" stroke="${INK}" stroke-width="2.4"/>` + rocks(72, 56) + ground(88) + man(118, 88, { cl: "sv-run" }) + arrow(112, 46, 150, 46)],
      ["x", sky("#C9D3DC") + cloud(96, 24) + rain(80, 30) + hill("M0 100V40l50-18 34 78z", "#8FA36A") + ground(88) + house(116, 88, 0.8) + man(146, 88, { w: 1, c: "#7A3FA0" })],
      ["x", sky("#E6EEF2") + hill("M0 100V52L44 22l50 78z", "#8FA36A") + `<path d="M40 100l26-52 34 52z" fill="${EAR}"/>` + rocks(64, 84) + man(132, 88, { w: 1 }) + arrow(146, 48, 116, 48, RED) + `<g transform="translate(138 30)"><circle r="11" fill="#fff" stroke="${INK}" stroke-width="2"/><path class="sv-spin" d="M0 0v-7" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/><path d="M0 0h5" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/></g>`],
    ],
    earthquake: [
      ["d", sky("#F4EFE6") + ground(86, "#D9C7A6") + `<g class="sv-shake"><rect x="46" y="44" width="68" height="7" rx="2" fill="#8A5A34"/><path d="M52 51v35M108 51v35" stroke="#8A5A34" stroke-width="6"/></g><path d="M74 63l-8-11M86 63l8-11" stroke="#C2334D" stroke-width="3.6" stroke-linecap="round"/><path d="M68 86q0-16 12-16t12 16z" fill="#C2334D" stroke="${INK}" stroke-width=".8"/><circle cx="80" cy="65" r="5.4" fill="${SKIN}"/><path d="M74.6 66q-1-8 5.4-8t5.4 8q-1-4-5.4-4.4t-5.4 4.4z" fill="${HAIR}"/><circle cx="78" cy="66" r=".7" fill="${INK}"/><circle cx="82" cy="66" r=".7" fill="${INK}"/>`],
      ["x", sky("#F4EFE6") + ground(86, "#D9C7A6") + `<g class="sv-shake"><rect x="22" y="22" width="40" height="44" fill="#BFE1F5" stroke="${INK}" stroke-width="3"/><path d="M42 22v44M22 44h40M30 30l10 12M50 50l8 10" stroke="${INK}" stroke-width="1.6"/></g><g class="sv-fall"><rect x="104" y="18" width="26" height="18" rx="2" fill="#7A5A3C" stroke="${INK}" stroke-width="1.5"/></g>` + man(96, 86)],
      ["d", sky("#DCEBFA") + ground(84, "#B9D49A") + `<g class="sv-shake"><rect x="8" y="34" width="26" height="50" fill="#D8CFC2" stroke="${INK}" stroke-width="2"/><path d="M14 44h5M23 44h5M14 56h5M23 56h5" stroke="${INK}" stroke-width="2"/></g>` + pole(146, 84) + tree(132, 84) + flags(96, 22, 44) + man(78, 84, { up: 1 }) + man(100, 84, { up: 1, w: 1 }) + arrow(44, 66, 70, 66)],
      ["d", sky("#DCEBFA") + ground(80, "#9AA3AD") + `<path d="M0 90h160" stroke="#fff" stroke-width="2" stroke-dasharray="10 8"/><g class="sv-shake">` + car(80, 76, "#2B7BD6") + `</g><g stroke="${INK}" stroke-width="2.4" stroke-linecap="round"><path d="M44 62l-8-4M44 72h-9M116 62l8-4M116 72h9"/></g><rect x="66" y="30" width="28" height="16" rx="3" fill="${RED}"/><path d="M73 38h14" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`],
    ],
    glof: [
      ["i", sky("#DCEBFA") + `<path d="M0 100V70l34-44 22 26 20-34 30 40 54 42z" fill="#9FB4C4"/><path d="M34 26l8 10-10 2zM76 18l8 12-12 1z" fill="#fff"/><ellipse cx="62" cy="62" rx="20" ry="6" fill="${BLU}"/><path class="sv-flowd" d="M76 66q16 8 22 20t30 14" fill="none" stroke="${BLU}" stroke-width="7" stroke-linecap="round"/>`],
      ["d", sky("#DCEBFA") + himal + hill("M64 100L110 44q8-8 16 0l34 36v20z") + waves(80) + siren(26, 34) + man(120, 42, { up: 1 }) + arrow(54, 74, 96, 46)],
    ],
    lightning: [
      ["d", sky("#C9D3DC") + cloud(40, 26, "#5F6B78") + bolt(40, 30) + ground(86, "#9DBE82") + house(116, 86, 1.25) + man(66, 86, { cl: "sv-run", w: 1 }) + arrow(80, 60, 98, 60)],
      ["x", sky("#C9D3DC") + himal + cloud(80, 22, "#5F6B78") + bolt(84, 24) + ground(86, "#9DBE82") + `<path d="M84 86V60" stroke="#6B4A2E" stroke-width="5"/><circle cx="84" cy="52" r="20" fill="#2F7D3B"/>` + man(104, 86)],
      ["x", sky("#C9D3DC") + cloud(110, 22, "#5F6B78") + bolt(112, 24) + `<path d="M22 20h22q8 0 8 8v6" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>` + rain(40, 38) + waves(72) + `<circle cx="104" cy="67" r="5" fill="${SKIN}"/><path d="M99 66q0-6 5-6t5 6q-2-3-5-3t-5 3z" fill="${HAIR}"/><path d="M92 74l10-3 12 4" stroke="${SKIN}" stroke-width="3" stroke-linecap="round" fill="none"/>`],
      ["d", sky("#F4EFE6") + ground(84, "#D9C7A6") + `<path d="M40 79h22" stroke="#E9E3D6" stroke-width="7" stroke-linecap="round"/><path d="M62 79h16" stroke="#E9E3D6" stroke-width="4.4" stroke-linecap="round"/><circle cx="34" cy="77" r="5.2" fill="${SKIN}"/><path d="M29 76q0-6 5-6t5 5q-3-2-5-2t-5 3z" fill="${HAIR}"/>` + man(94, 84, { w: 1 }) + `<g class="sv-bob">` + cross(64, 46, 1.1) + `</g><rect x="118" y="44" width="34" height="40" fill="#fff" stroke="${INK}" stroke-width="2"/>` + cross(135, 58, 0.7) + arrow(98, 64, 114, 64)],
    ],
    coldwave: [
      ["d", sky("#DDE9F3") + himal + ground(88, "#EEF3F7") + flags(8, 40, 44) + `<circle cx="80" cy="34" r="9" fill="${SKIN}"/><path d="M70 31q10-17 20 0z" fill="${RED}"/><path d="M70 31h20" stroke="${YEL}" stroke-width="2.4"/><circle cx="80" cy="18" r="3" fill="#fff"/><circle cx="76.6" cy="35" r="1.1" fill="${INK}"/><circle cx="83.4" cy="35" r="1.1" fill="${INK}"/><path d="M77 39q3 2 6 0" fill="none" stroke="${INK}" stroke-width="1" stroke-linecap="round"/><path d="M62 88V56q0-10 18-10t18 10v32z" fill="#2B7BD6" stroke="${INK}" stroke-width="2"/><path d="M68 46h24v7H68z" fill="${YEL}"/><path d="M88 53v14" stroke="${YEL}" stroke-width="6" stroke-linecap="round"/><g class="sv-snow" fill="#fff"><circle cx="30" cy="20" r="2.4"/><circle cx="130" cy="34" r="2.4"/><circle cx="44" cy="56" r="2"/><circle cx="122" cy="62" r="2"/></g>`],
      ["d", sky("#F4EFE6") + ground(86, "#D9C7A6") + `<rect x="24" y="52" width="34" height="34" rx="4" fill="#8A8F96" stroke="${INK}" stroke-width="2"/><path d="M30 60h22M30 68h22M30 76h22" stroke="${RED}" stroke-width="3"/><rect x="100" y="18" width="42" height="42" fill="#BFE1F5" stroke="${INK}" stroke-width="3"/><path d="M121 18v42" stroke="${INK}" stroke-width="2"/><path d="M100 18l-12 8v42l12-8" fill="#E9DCCB" stroke="${INK}" stroke-width="2"/>` + arrow(64, 44, 94, 36)],
      ["i", sky("#DDE9F3") + `<path d="M56 96V56q0-6 6-6t6 6V26q0-6 6-6t6 6v-4q0-6 6-6t6 6v6q0-6 6-6t6 6v40q0 28-22 28z" fill="${SKIN}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><g class="sv-pulse" fill="#fff" stroke="${BLU}" stroke-width="1.6"><circle cx="74" cy="26" r="5"/><circle cx="86" cy="22" r="5"/><circle cx="98" cy="28" r="5"/><circle cx="62" cy="56" r="5"/></g>`],
      ["d", sky("#F4EFE6") + ground(86, "#D9C7A6") + `<path d="M58 50h44v20q0 16-22 16T58 70z" fill="#fff" stroke="${INK}" stroke-width="2.4"/><path d="M102 54h8q8 0 8 9t-8 9h-8" fill="none" stroke="${INK}" stroke-width="2.4"/><path d="M60 54h40" stroke="#B4553A" stroke-width="5"/><g class="sv-steam" fill="none" stroke="#9AA3AD" stroke-width="2.6" stroke-linecap="round"><path d="M68 42q-5-6 0-12t0-12M80 42q-5-6 0-12t0-12M92 42q-5-6 0-12t0-12"/></g>`],
    ],
    fire: [
      ["d", sky("#FBE9D9") + ground(86, "#D9C7A6") + fire(42, 86, 1.6) + `<rect x="92" y="18" width="40" height="68" rx="7" fill="${INK}"/><rect x="96" y="26" width="32" height="46" rx="2" fill="#fff"/><text x="112" y="56" text-anchor="middle" font-family="Inter,sans-serif" font-weight="800" font-size="17" fill="${RED}">101</text><g class="sv-pulse" stroke="${RED}" stroke-width="2.6" stroke-linecap="round" fill="none"><path d="M138 30q8 10 0 22M144 24q13 16 0 34"/></g>`],
      ["x", sky("#F6EDD8") + ground(86, "#C9B37C") + tree(30, 86) + tree(52, 86) + tree(128, 86) + `<rect x="74" y="56" width="34" height="7" rx="2" fill="#fff" stroke="${INK}" stroke-width="1.5"/><rect x="100" y="56" width="8" height="7" fill="#F2691E"/><g class="sv-steam" fill="none" stroke="#7C8794" stroke-width="2.4" stroke-linecap="round"><path d="M110 52q-5-6 0-12t0-10"/></g>`],
      ["x", sky("#F6EDD8") + ground(86, "#C9B37C") + tree(24, 86) + tree(44, 86) + tree(136, 86) + `<path d="M66 86l28-8M94 86l-28-8" stroke="#6B4A2E" stroke-width="5" stroke-linecap="round"/>` + fire(80, 80, 1.3) + man(124, 86, { w: 1, c: "#2B7BD6" }) + arrow(112, 60, 146, 60, RED)],
    ],
  };
  const KIND = { d: ["यो गर्नुहोस्", "Do this", GRN, "M5 12.5l4.5 4.5L19 7.5"], x: ["यो नगर्नुहोस्", "Do not", RED, "M6 6l12 12M18 6L6 18"], i: ["यो जान्नुहोस्", "Know this", BLU, "M12 11v6M12 7v.5"] };
  const svg = (inner, cl) => `<svg class="${cl || ""}" viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><clipPath id="svc"><rect width="160" height="100" rx="10"/></clipPath></defs><g clip-path="url(#svc)">${inner}</g></svg>`;
  const mark = (k, w) => `<span class="svk svk-${k}" style="--k:${KIND[k][2]}"><svg viewBox="0 0 24 24" width="${w || 18}" height="${w || 18}" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${KIND[k][3]}"/></svg></span>`;
  G.svPic = (id, i) => (S[id] && S[id][i] ? svg(S[id][i][1], "svbig") + mark(S[id][i][0], 18) : "");   /* one picture, for pages that show a sample (the Welcome page) */
  /* the homepage's picture guide: every picture of a hazard, with its kind (do, do not, know) and that kind's colour */
  G.svSteps = (id) => (S[id] || []).map(([k, inner]) => ({ k, col: KIND[k][2], ne: KIND[k][0], en: KIND[k][1], pic: svg(inner, "svbig"), thumb: svg(inner, "svth"), mark: mark(k, 14) }));
  document.dispatchEvent(new Event("gati:svpic"));
  if (!grid) return;
  const cards = [...grid.querySelectorAll(".scard")].filter((c) => S[c.id]); if (!cards.length) return;
  const H = cards.map((c) => ({ id: c.id, el: c, tips: [...c.querySelectorAll("li")].map((li) => li.innerHTML), head: c.querySelector("h2").innerHTML, src: (c.querySelector("p.meta") || {}).outerHTML || "" })).filter((h) => h.tips.length === S[h.id].length);
  if (!H.length) return;   /* if the page's points and the drawings ever fall out of step, the written page is left as it is */
  const stage = document.createElement("section"); stage.className = "svstage"; grid.before(stage); grid.style.display = "none"; if (toc) toc.style.display = "none";
  let cur = Math.max(0, H.findIndex((h) => "#" + h.id === location.hash)), tip = 0, play = !(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches), timer = 0;
  const tick = () => { clearTimeout(timer); if (play) timer = setTimeout(() => { tip = (tip + 1) % H[cur].tips.length; draw(true); }, 6500); };
  function draw(keep) {
    const h = H[cur], sc = S[h.id], k = sc[tip][0];
    stage.innerHTML = `<div class="svtabs" role="tablist" aria-label="${T("जोखिम", "Hazards")}">${H.map((x, i) => `<button type="button" role="tab" aria-selected="${i === cur}" data-h="${i}">${svg(S[x.id][0][1], "svth")}<span>${x.head}</span></button>`).join("")}</div>
      <div class="svmain" style="--k:${KIND[k][2]}"><div class="svpic">${svg(sc[tip][1], "svbig")}<span class="svbadge">${mark(k, 20)}<b>${T(KIND[k][0], KIND[k][1])}</b></span>
        <button type="button" class="svnav p" data-d="-1" aria-label="${T("अघिल्लो", "Previous")}">‹</button><button type="button" class="svnav n" data-d="1" aria-label="${T("अर्को", "Next")}">›</button></div>
        <div class="svcap"><p class="svn">${G.num(String(tip + 1))} / ${G.num(String(h.tips.length))}</p><p class="svtxt" aria-live="polite">${h.tips[tip]}</p>
          <div class="svctl"><button type="button" class="svplay" aria-pressed="${play}">${play ? "❚❚ " + T("रोक्नुहोस्", "Pause") : "▶ " + T("चलाउनुहोस्", "Play")}</button></div></div></div>
      <div class="svstrip">${sc.map((s, i) => `<button type="button" data-t="${i}" aria-current="${i === tip}" style="--k:${KIND[s[0]][2]}">${svg(s[1], "svth")}${mark(s[0], 12)}</button>`).join("")}</div>
      <div class="svsrc">${h.src}</div>`;
    if (!keep) { const b = stage.querySelector(".svtabs [aria-selected=true]"); if (b && b.scrollIntoView) b.scrollIntoView({ block: "nearest", inline: "center" }); }
    tick();
  }
  stage.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.h != null) { cur = +b.dataset.h; tip = 0; try { history.replaceState(null, "", "#" + H[cur].id); } catch (er) { /* the view still changes */ } draw(); }
    else if (b.dataset.t != null) { tip = +b.dataset.t; draw(true); }
    else if (b.dataset.d != null) { const n = H[cur].tips.length; tip = (tip + +b.dataset.d + n) % n; draw(true); }
    else if (b.classList.contains("svplay")) { play = !play; draw(true); } });
  let tx = null; stage.addEventListener("touchstart", (e) => { if (e.target.closest(".svpic")) tx = e.touches[0].clientX; }, { passive: true });
  stage.addEventListener("touchend", (e) => { if (tx == null) return; const d = e.changedTouches[0].clientX - tx; tx = null; if (Math.abs(d) > 40) { const n = H[cur].tips.length; tip = (tip + (d < 0 ? 1 : -1) + n) % n; draw(true); } }, { passive: true });
  window.addEventListener("hashchange", () => { const i = H.findIndex((h) => "#" + h.id === location.hash); if (i >= 0 && i !== cur) { cur = i; tip = 0; draw(); } });
  draw(); G.onLang(() => draw(true));
})();
