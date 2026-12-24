// What is usual for a distance, country by country, for the trial "Quicker than usual" (web/usual.js):
//   node prototype/fit_usual.mjs <measured.json> [<measured.json> ...]          writes web/usualtimes.js
// Each measured file comes from checks/site/usual_times.js: { <any>: { key: country, rows: [[town, km, minutes, waiting, walking at the end, share by stop, ...]] } }.
// The same rule for every country: in a file every town counts alike, and several files of one country count alike. Usual is the middle time of the towns at about the same distance, and how far the towns lie from it.
// A distance with too few towns stays empty, and the page then says nothing.
import { readFileSync, writeFileSync } from "node:fs";

const KILOMETRES = [10, 15, 25, 40, 60, 90, 130, 180, 250, 350, 500, 700, 900], WIDTH = 0.4, LEAST = 20, MOST_BACK = 0.1;      // WIDTH: how far to either side counts, as a share of the distance; LEAST: towns
const SHARES = [0.01, 0.02, 0.05, 0.075, 0.1, 0.9, 0.925, 0.95, 0.98, 0.99];
const RARE = [0.2, 0.15, 0.1, 0.05, 0.02], parts = new Map();                // parts: country → [value, weight] of how much is waiting, walking, and until when one gets there the same day
const groups = new Map();                                                 // country → one list of [km, minutes] per measured file
for (const path of process.argv.slice(2)) for (const { key: named, rows } of Object.values(JSON.parse(readFileSync(path, "utf8")))) {
  const key = named || "germany"; if (!groups.has(key)) groups.set(key, []);
  if (!parts.has(key)) parts.set(key, { wait: [], walk: [], leave: [] }); const own = parts.get(key), near = rows.filter((row) => row[1] >= 8 && row[2] > 0 && row[2] < 1440 && row[5] > 0.95);
  for (const row of near) { own.wait.push([row[3] / row[2], 1 / near.length]); own.walk.push([row[4] / row[2], 1 / near.length]); if (row.length > 7) own.leave.push([row[7] ?? 1440, 1 / near.length]); }
  groups.get(key).push(rows.filter(([, km, minutes, , , byStop]) => km >= 8 && minutes > 0 && minutes < 1440 && byStop > 0.95).map(([, km, minutes]) => [km, minutes]));
}
const middle = (list, share) => {                                         // list: [value, weight], the value below which that share of the weight lies
  const sorted = [...list].sort((one, other) => one[0] - other[0]), all = sorted.reduce((sum, one) => sum + one[1], 0); let sum = 0;
  for (const [value, weight] of sorted) { sum += weight; if (sum >= share * all) return value; }
  return NaN;
};
const result = {};
for (const [key, lists] of [...groups].sort((one, other) => one[0].localeCompare(other[0]))) {
  const all = lists.flatMap((rows) => rows.map(([km, minutes]) => [km, minutes, 1 / rows.length])), pace = KILOMETRES.map((at) => {
    const near = all.map(([km, minutes, weight]) => [minutes / km, weight * Math.max(0, 1 - (Math.log(km / at) / WIDTH) ** 2)]).filter((one) => one[1] > 0);
    return near.length >= LEAST && all.some(([km]) => km >= at) ? middle(near, 0.5) : null;
  });
  // A longer way never takes less time than a shorter one.
  // Where the measured times say otherwise by more than MOST_BACK, the starts differ too much to speak of anything usual in this country.
  let last = 0, isUneven = false; for (const [at, one] of pace.entries()) if (one !== null) { const own = one * KILOMETRES[at]; if (own < (1 - MOST_BACK) * last) isUneven = true; last = Math.max(last, own); }
  if (isUneven) { console.log(key, "left out, no steady rise with the distance:", pace.map((one, at) => (one === null ? "-" : Math.round(one * KILOMETRES[at]))).join(" ")); continue; }
  last = 0; const minutes = pace.map((one, at) => (one === null ? null : (last = Math.max(last, Math.round(one * KILOMETRES[at])))));
  const usual = (km) => { let at = KILOMETRES.findIndex((one) => one >= km); if (at < 0) return NaN; if (KILOMETRES[at] === km) return minutes[at] ?? NaN; if (!at || minutes[at] === null || minutes[at - 1] === null) return NaN; const share = Math.log(km / KILOMETRES[at - 1]) / Math.log(KILOMETRES[at] / KILOMETRES[at - 1]); return Math.exp((1 - share) * Math.log(minutes[at - 1]) + share * Math.log(minutes[at])); };
  const ratios = all.map(([km, time, weight]) => [time / usual(km), weight]).filter(([ratio]) => ratio > 0);
  if (ratios.length < 2 * LEAST) { console.log(key, "too few towns:", ratios.length); continue; }
  result[key] = { minutes, spread: SHARES.map((share) => +middle(ratios, share).toFixed(2)) };
  const { wait, walk, leave } = parts.get(key); Object.assign(result[key], { wait: RARE.map((share) => +middle(wait, 1 - share).toFixed(2)), walk: RARE.map((share) => +middle(walk, 1 - share).toFixed(2)), leave: leave.length >= 2 * LEAST ? RARE.map((share) => middle(leave, share)) : null });
  console.log(key.padEnd(22), String(ratios.length).padStart(4), "towns ", minutes.map((one) => String(one ?? "-").padStart(4)).join(" "), "  spread", result[key].spread.join(" "));
}
writeFileSync(new URL("../web/usualtimes.js", import.meta.url), `// Made by prototype/fit_usual.mjs. How long trips between towns of one country usually take, Mon–Thu between 6 and 22 h: the middle time by distance (straight line),
// and how far the towns lie from it (time divided by the usual one, at the shares below). null: too few towns at that distance.
export const KILOMETRES = ${JSON.stringify(KILOMETRES)};
export const SHARES = ${JSON.stringify(SHARES)};
// At RARE of the towns more of the time is waiting for the departure (wait) or walking at the town's end (walk) than these shares; and the last trip that gets there the same day leaves before these
// minutes of the day (leave).
export const RARE = ${JSON.stringify(RARE)};
export const USUAL = {
${Object.entries(result).map(([key, one]) => `  ${JSON.stringify(key)}: ${JSON.stringify(one)}`).join(",\n")}
};
`);
