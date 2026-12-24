// Trips cut in two: how much shorter do travel times get when a line that ends at a stop and starts there again counts as one trip?
//   node --max-old-space-size=8000 cut_lines.mjs <inputs> <engine.wasm> <engine_host.mjs> <pairs.json from find_cuts.py> <at least so many trips a day> <most seconds between> [<which share> <of how many>, to run side by side]
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [folder, engineFile, hostFile, pairFile, fewest, longest, share = 0, shares = 1] = process.argv.slice(2), { startEngine, TO_PLACE } = await import(pathToFileURL(path.resolve(hostFile)).href);
const TYPES = { 1: Uint8Array, 2: Uint16Array, 4: Int32Array };
function read(name) { const b = fs.readFileSync(path.join(folder, name + ".bin")), out = {}; for (let n = 0; n < b.readUInt32LE(12); n++) { const at = 64 + 40 * n, from = b.readUInt32LE(at + 32), copy = new Uint8Array(b.readUInt32LE(at + 36)); copy.set(b.subarray(from, from + copy.length)); out[b.toString("latin1", at, at + 24).replace(/\0/g, "")] = new TYPES[b.readUInt32LE(at + 24) & 255](copy.buffer); } return out; }
const paths = read("footpaths"), changes = read("stations"), week = read("weekday"), stationCount = paths.footpath_offsets.length - 1, tripCount = week.trip_hops.length;
const first = new Int32Array(tripCount + 1); for (let t = 0; t < tripCount; t++) first[t + 1] = first[t] + week.trip_hops[t];
// The groups: one line at one stop in one direction of travel (the goal of the second trip).
const endOf = (t) => week.hop_arrival_station[first[t + 1] - 1], groups = new Map(), all = JSON.parse(fs.readFileSync(pairFile)).filter((pair) => pair[2] <= Number(longest));
for (const pair of all) { const [f, g, , type, line, company] = pair, key = [company, line, endOf(f), endOf(g)].join("|"); if (!groups.has(key)) groups.set(key, { company, line, type, pairs: [] }); groups.get(key).pairs.push(pair); }
const chosen = [...groups.values()].filter((group) => group.pairs.length >= Number(fewest)), next = new Int32Array(tripCount).fill(-1), isSecond = new Uint8Array(tripCount);
for (const group of chosen) for (const [f, g] of group.pairs) { if (next[f] >= 0 || isSecond[g]) continue; next[f] = g; isSecond[g] = 1; }
function joined() {
  const out = {}; for (const name of ["trip_first_station", "trip_start_time", "trip_hops", "trip_mode"]) out[name] = []; for (const name of ["hop_arrival_station", "hop_ride", "hop_dwell", "hop_flags"]) out[name] = new week[name].constructor(week[name].length);
  let to = 0;
  for (let t = 0; t < tripCount; t++) { if (isSecond[t]) continue; let hops = 0, clock = week.trip_start_time[t];
    for (let part = t; part >= 0; part = next[part]) { const wait = week.trip_start_time[part] - clock;
      for (let h = first[part]; h < first[part + 1]; h++, to++) { for (const name of ["hop_arrival_station", "hop_ride", "hop_flags"]) out[name][to] = week[name][h]; out.hop_dwell[to] = week.hop_dwell[h] + (h === first[part] ? wait : 0); clock += out.hop_dwell[to] + week.hop_ride[h]; } hops += first[part + 1] - first[part]; }
    out.trip_first_station.push(week.trip_first_station[t]); out.trip_start_time.push(week.trip_start_time[t]); out.trip_hops.push(hops); out.trip_mode.push(week.trip_mode[t]); }
  if (to !== first[tripCount]) throw new Error("hops lost: " + to);
  for (const name of ["trip_first_station", "trip_start_time", "trip_hops", "trip_mode"]) out[name] = week[name].constructor.from(out[name]); return out;
}
const host = await startEngine({ count: stationCount, footpath_offsets: paths.footpath_offsets, footpath_targets: paths.footpath_targets, footpath_seconds: Int32Array.from(paths.footpath_seconds), change_row: changes.change_row, change_rows: changes.change_rows }, 65536, path.resolve(engineFile));
const tables = [host.loadTable(week), host.loadTable(joined())];
console.log(chosen.length, "lines at a stop,", chosen.reduce((sum, group) => sum + group.pairs.length, 0), "trips joined");
for (const group of chosen.sort((a, b) => (b.type !== 3) - (a.type !== 3) || b.pairs.length - a.pairs.length).filter((group, at) => at % Number(shares) === Number(share))) {      // to the end of the line, from all stops before the cut
  const goal = endOf(group.pairs[0][1]), before = new Set(); for (const [f] of group.pairs) { before.add(week.trip_first_station[f]); for (let h = first[f]; h < first[f + 1] - 1; h++) before.add(week.hop_arrival_station[h]); }
  const mean = tables.map((table) => { host.chooseDays(table, table, table); host.scan(TO_PLACE, [[goal, 0]], true); const v = host.hourly(); return [...before].map((s) => { let sum = 0; for (let h = 6; h < 22; h++) sum += v[24 * s + h]; return sum / 16; }); });
  const gain = mean[0].map((v, i) => v - mean[1][i]).sort((a, b) => a - b); console.log([group.company, group.line, group.type, group.pairs.length, "gap " + group.pairs.map((pair) => pair[2] / 60).sort((a, b) => a - b)[group.pairs.length >> 1], "stops " + gain.length, "quicker: median " + gain[gain.length >> 1].toFixed(1), "most " + gain.at(-1).toFixed(1), "least " + gain[0].toFixed(1), "of " + (mean[0].reduce((a, b) => a + b, 0) / gain.length).toFixed(0) + " min"].join(" | "));
}
process.exit(0);
