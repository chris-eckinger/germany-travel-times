// The grey of the tiles that the filters leave out (restGreys in web/settings.js): how far it stands from the colours of the scale, as the eye sees them on the map.
//     node checks/rest_greys.mjs            checks the table of web/settings.js and prints the worst cases
//     node checks/rest_greys.mjs --make     prints a new table, after a change of the colours, of the strength of the tiles or of the greys
// A colour counts as it appears: at the strength of the tiles over land, forest and water of the street map. The difference is CIEDE2000 (Sharma, Wu, Dalal 2005): about 1 can
// just be seen side by side, from 10 on two areas differ at a glance. Colour blindness: the matrices for full severity of Machado, Oliveira, Fernandes 2009.
import { settings } from "../web/settings.js"; import { COLOUR_LIST } from "../web/combine.js";
export const GROUNDS = { land: [248, 244, 240], forest: [231, 239, 218], water: [158, 189, 255] };          // of the style "liberty"; forest: its green at 28% over land
const SIGHTS = { usual: null, protan: [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998], deutan: [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881], tritan: [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.3039] };
export const parts = (colour) => (colour.startsWith("#") ? [1, 3, 5].map((at) => parseInt(colour.slice(at, at + 2), 16)) : colour.match(/[\d.]+/g).map(Number));
export const over = (colour, ground, strength = settings.hexagonOpacity) => colour.map((part, at) => strength * part + (1 - strength) * ground[at]);
const linear = (part) => { const share = part / 255; return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4; };
function labOf(colour, sight) {
  let [r, g, b] = colour.map(linear); if (sight) [r, g, b] = [0, 3, 6].map((at) => Math.min(1, Math.max(0, sight[at] * r + sight[at + 1] * g + sight[at + 2] * b)));
  const [x, y, z] = [(0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047, 0.2126729 * r + 0.7151522 * g + 0.072175 * b, (0.0193339 * r + 0.119192 * g + 0.9503041 * b) / 1.08883].map((part) => (part > 216 / 24389 ? Math.cbrt(part) : (24389 / 27 * part + 16) / 116));
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
export function difference([l1, a1, b1], [l2, a2, b2]) {
  const degrees = Math.PI / 180, middle = (Math.hypot(a1, b1) + Math.hypot(a2, b2)) / 2, g = 0.5 * (1 - Math.sqrt(middle ** 7 / (middle ** 7 + 25 ** 7))), one = a1 * (1 + g), two = a2 * (1 + g), c1 = Math.hypot(one, b1), c2 = Math.hypot(two, b2);
  const hue = (a, b) => (a || b ? (Math.atan2(b, a) / degrees + 360) % 360 : 0), h1 = hue(one, b1), h2 = hue(two, b2), isNone = !(c1 * c2); let turn = isNone ? 0 : h2 - h1; if (turn > 180) turn -= 360; if (turn < -180) turn += 360;
  const dL = l2 - l1, dC = c2 - c1, dH = 2 * Math.sqrt(c1 * c2) * Math.sin(turn / 2 * degrees), L = (l1 + l2) / 2, C = (c1 + c2) / 2, H = isNone ? h1 + h2 : Math.abs(h1 - h2) <= 180 ? (h1 + h2) / 2 : (h1 + h2 + (h1 + h2 < 360 ? 360 : -360)) / 2;
  const t = 1 - 0.17 * Math.cos((H - 30) * degrees) + 0.24 * Math.cos(2 * H * degrees) + 0.32 * Math.cos((3 * H + 6) * degrees) - 0.2 * Math.cos((4 * H - 63) * degrees);
  const sL = 1 + 0.015 * (L - 50) ** 2 / Math.sqrt(20 + (L - 50) ** 2), sC = 1 + 0.045 * C, sH = 1 + 0.015 * C * t, twist = -2 * Math.sqrt(C ** 7 / (C ** 7 + 25 ** 7)) * Math.sin(60 * Math.exp(-(((H - 275) / 25) ** 2)) * degrees);
  return Math.sqrt((dL / sL) ** 2 + (dC / sC) ** 2 + (dH / sH) ** 2 + twist * (dC / sC) * (dH / sH));
}
// The smallest difference of two colours over the three grounds; sights: which kinds of sight count.
export const worst = (one, other, sights = Object.keys(SIGHTS)) => Math.min(...Object.values(GROUNDS).flatMap((ground) => sights.map((sight) => difference(labOf(over(parts(one), ground), SIGHTS[sight]), labOf(over(parts(other), ground), SIGHTS[sight])))));
export { SIGHTS, COLOUR_LIST };
// A grey stands apart from a colour by the smaller of two numbers: the difference for usual sight, and twice that of the worst kind of colour blindness.
const standsApart = (colour, grey) => Math.min(worst(colour, grey, ["usual"]), 2 * worst(colour, grey)), madeTable = () => COLOUR_LIST.map((colour) => settings.restGreys.colours.map((grey) => Math.round(10 * standsApart(colour, grey))));
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, "/").split("/").pop())) {
  if (process.argv.includes("--make")) { console.log(JSON.stringify(madeTable()).replace(/\],/g, "], ")); process.exit(0); }
  const { restGreyFor } = await import("../web/combine.js"); let failed = 0; const check = (name, passed, detail = "") => { if (!passed) failed++; console.log((passed ? "ok      " : "FAILED  ") + name + (detail ? "  (" + detail + ")" : "")); };
  check("the formula gives the published differences", Math.abs(difference([50, 2.6772, -79.7751], [50, 0, -82.7485]) - 2.0425) < 1e-4 && Math.abs(difference([50, 2.5, 0], [50, 0, -2.5]) - 4.3065) < 1e-4 && Math.abs(difference([50, 2.5, 0], [73, 25, -18]) - 27.1492) < 1e-4);
  check("the table belongs to the colours of now", JSON.stringify(madeTable()) === JSON.stringify(settings.restGreys.apart));
  const BEFORE = "#d9d8d3", steps = COLOUR_LIST.length - 1, cases = [], of = (colours, grey, sights) => Math.min(...colours.map((at) => worst(COLOUR_LIST[at], grey, sights))), name = (at) => COLOUR_LIST[at];
  for (let from = 0; from < steps; from++) for (let to = from; to < steps; to++) { const colours = [...new Set([from, to])], grey = restGreyFor(colours); cases.push({ colours, grey, ...Object.fromEntries([["before", BEFORE], ["now", grey]].flatMap(([when, one]) => [[when, of(colours, one, ["usual"])], [when + "Blind", of(colours, one)]])) }); }
  const spread = (key) => { const list = cases.map((one) => one[key]).sort((one, other) => one - other); return [0, 0.1, 0.5].map((share) => list[Math.floor(share * list.length)].toFixed(1)).join(" / "); };
  console.log(`${steps} edge colours and ${cases.length - steps} pairs; difference at its smallest / a tenth is below / half is below`); for (const [words, key] of [["usual sight", ""], ["worst colour blindness", "Blind"]]) console.log(`  ${words}: before ${spread("before" + key)}, now ${spread("now" + key)}`);
  console.log("  greys: " + settings.restGreys.colours.map((grey) => grey + " " + cases.filter((one) => one.grey === grey).length + " times").join(", "));
  for (const one of cases.sort((a, b) => a.now - b.now).slice(0, 5)) console.log(`  hardest: ${one.colours.map(name).join(" + ")} ${one.grey}: ${one.before.toFixed(1)} -> ${one.now.toFixed(1)}, colour-blind ${one.beforeBlind.toFixed(1)} -> ${one.nowBlind.toFixed(1)}`);
  check("no edge is harder to see than before", cases.every((one) => one.now > one.before - 0.5 && one.nowBlind > one.beforeBlind - 1)); check("every edge differs at a glance", cases.every((one) => one.now >= 10));
  const light = (colour) => { const [r, g, b] = colour.map(linear); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }, contrast = (one, other) => { const [high, low] = [light(one), light(other)].sort((a, b) => b - a); return (high + 0.05) / (low + 0.05); };
  for (const grey of settings.restGreys.colours) {
    const names = Math.min(...["land", "forest"].map((ground) => contrast(over(parts(grey), GROUNDS[ground]), [51, 51, 51]))), bare = difference(labOf(over(parts(grey), GROUNDS.land)), labOf(GROUNDS.land)), waiting = worst(grey, grey === settings.restGreys.colours[0] ? settings.notYetWithFilterColour : settings.notCalculatedYetColour, ["usual"]), none = worst(grey, settings.noConnectionColour, ["usual"]);
    check(grey + ": place names readable, apart from land without tiles, from tiles still calculating and from “> 24 h”", names >= 4.5 && bare >= 3 && waiting >= 8 && none >= 9, `names ${names.toFixed(1)} : 1, land ${bare.toFixed(1)}, calculating ${waiting.toFixed(1)}, > 24 h ${none.toFixed(1)}`);
  }
  process.exit(failed ? 1 : 0);
}
