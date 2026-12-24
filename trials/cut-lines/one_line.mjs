// One cut line joined: what it changes for the people of an area on the way to one place.
//   node --max-old-space-size=8000 one_line.mjs <inputs> <engine.wasm> <engine_host.mjs> <pairs.json> <at least so many trips a day> <most seconds between> "<company line>" <residents.f32> <latitude> <longitude of the place> <south> <north> <west> <east of the area>
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [folder, engineFile, hostFile, pairFile, fewest, longest, lineName, residentFile, latitude, longitude, south, north, west, east] = process.argv.slice(2), { startEngine, TO_PLACE, FROM_PLACE, NEVER } = await import(pathToFileURL(path.resolve(hostFile)).href);
const TYPES = { 1: Uint8Array, 2: Uint16Array, 4: Int32Array };
function read(name) { const b = fs.readFileSync(path.join(folder, name + ".bin")), out = {}; for (let n = 0; n < b.readUInt32LE(12); n++) { const at = 64 + 40 * n, from = b.readUInt32LE(at + 32), copy = new Uint8Array(b.readUInt32LE(at + 36)); copy.set(b.subarray(from, from + copy.length)); out[b.toString("latin1", at, at + 24).replace(/\0/g, "")] = new TYPES[b.readUInt32LE(at + 24) & 255](copy.buffer); } return out; }
const paths = read("footpaths"), changes = read("stations"), week = read("weekday"), stationCount = paths.footpath_offsets.length - 1, tripCount = week.trip_hops.length;
const first = new Int32Array(tripCount + 1); for (let t = 0; t < tripCount; t++) first[t + 1] = first[t] + week.trip_hops[t];
// The groups: one line at one stop in one direction of travel (the goal of the second trip).
const endOf = (t) => week.hop_arrival_station[first[t + 1] - 1], groups = new Map(), all = JSON.parse(fs.readFileSync(pairFile)).filter((pair) => pair[2] <= Number(longest));
for (const pair of all) { const [f, g, , type, line, company] = pair, key = [company, line, endOf(f), endOf(g)].join("|"); if (!groups.has(key)) groups.set(key, { company, line, type, pairs: [] }); groups.get(key).pairs.push(pair); }
const chosen = [...groups.values()].filter((group) => group.pairs.length >= Number(fewest) && lineName === group.company + " " + group.line), next = new Int32Array(tripCount).fill(-1), isSecond = new Uint8Array(tripCount);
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
const tiles = read("tiles"), rb = fs.readFileSync(residentFile), residents = new Float32Array(rb.buffer.slice(rb.byteOffset, rb.byteOffset + rb.length)), count = tiles.latitude_e7.length;
const walksOf = (t) => { const list = []; for (let e = tiles.access_offsets[t]; e < tiles.access_offsets[t + 1]; e++) list.push([tiles.access_stations[e], tiles.access_seconds[e]]); return list; };
let place = -1, nearest = Infinity; const homes = [];
for (let t = 0; t < count; t++) { const y = tiles.latitude_e7[t] / 1e7, x = tiles.longitude_e7[t] / 1e7, far = Math.hypot(y - latitude, (x - longitude) * 0.6); if (far < nearest) { nearest = far; place = t; } if (residents[t] > 0 && y > south && y < north && x > west && x < east) homes.push(t); }
const asked = homes.map((t) => ({ access: walksOf(t), directWalkSeconds: NEVER }));
for (const [name, direction] of [["to", TO_PLACE], ["from", FROM_PLACE]]) {
  const mean = tables.map((table) => { host.chooseDays(table, table, table); host.scan(direction, walksOf(place), true); const v = host.evaluateTiles(asked, 0); return homes.map((t, i) => { let sum = 0; for (let h = 6; h < 22; h++) sum += v[24 * i + h]; return sum / 16; }); });
  const gain = mean[0].map((v, i) => [v - mean[1][i], residents[homes[i]], v]), people = (least) => Math.round(gain.reduce((sum, [g, r]) => sum + (g >= least ? r : 0), 0)), gained = gain.filter(([g]) => g >= 1).sort((a, b) => a[0] - b[0]);
  let half = 0, median = 0; for (const [g, r] of gained) { half += r; if (half >= people(1) / 2) { median = g; break; } }
  console.log(name, "| residents of the area", people(-1e9), "| quicker by 1 minute or more", people(1), "| 3", people(3), "| 5", people(5), "| 8", people(8), "| median of those", median.toFixed(1), "| most", Math.max(...gain.map(([g]) => g)).toFixed(1), "| slower anywhere", gain.filter(([g]) => g < 0).length);
}
process.exit(0);
