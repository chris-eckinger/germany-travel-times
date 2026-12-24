// Why grey? For which residents is there no connection, and which one condition is to blame? (after "failing queries" in databases)
//   node --max-old-space-size=6000 why_grey.mjs <inputs> <engine.wasm> <engine_host.mjs> <residents.f32> <places>
// inputs as for trials/rules/rules.mjs. 4,000 homes and the places are drawn by residents of Germany.
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [folder, engineFile, hostFile, residentFile, places] = process.argv.slice(2);
const { startEngine, randomSource, NEVER, TO_PLACE, FROM_PLACE } = await import(pathToFileURL(path.resolve(hostFile)).href);
const TYPES = { 1: Uint8Array, 2: Uint16Array, 4: Int32Array };
function read(name) { const b = fs.readFileSync(path.join(folder, name + ".bin")), out = {}; for (let n = 0; n < b.readUInt32LE(12); n++) { const at = 64 + 40 * n, from = b.readUInt32LE(at + 32), copy = new Uint8Array(b.readUInt32LE(at + 36)); copy.set(b.subarray(from, from + copy.length)); out[b.toString("latin1", at, at + 24).replace(/\0.*/s, "")] = new TYPES[b[at + 24]](copy.buffer); } return out; }
const paths = read("footpaths"), changes = read("stations"), tiles = read("tiles"), KINDS = { weekday: ["weekday", "weekday", "weekday"], sunday: ["saturday", "sunday", "weekday"] };
const host = await startEngine({ count: paths.footpath_offsets.length - 1, footpath_offsets: paths.footpath_offsets, footpath_targets: paths.footpath_targets, footpath_seconds: Int32Array.from(paths.footpath_seconds), change_row: changes.change_row, change_rows: changes.change_rows }, 65536, path.resolve(engineFile));
const tables = {}; for (const name of ["weekday", "saturday", "sunday"]) tables[name] = host.loadTable(read(name));
const rb = fs.readFileSync(residentFile), residents = new Float32Array(rb.buffer.slice(rb.byteOffset, rb.byteOffset + rb.length)), sum = new Float64Array(residents.length + 1); residents.forEach((r, t) => { sum[t + 1] = sum[t] + (r > 0 ? r : 0); });
const draw = (random) => { const at = random() * sum.at(-1); let lo = 0, hi = residents.length; while (lo < hi) { const m = (lo + hi) >> 1; if (sum[m + 1] <= at) lo = m + 1; else hi = m; } return lo; };
const km = (a, b) => Math.hypot((tiles.latitude_e7[a] - tiles.latitude_e7[b]) * 1.112e-5, (tiles.longitude_e7[a] - tiles.longitude_e7[b]) * 1.112e-5 * Math.cos(tiles.latitude_e7[a] / 1e7 * Math.PI / 180));
const walksOf = (tile) => { const list = []; for (let e = tiles.access_offsets[tile]; e < tiles.access_offsets[tile + 1]; e++) list.push([tiles.access_stations[e], tiles.access_seconds[e]]); return list; };
const random = randomSource(77), homes = Array.from({ length: 4000 }, () => draw(random)), goals = Array.from({ length: Number(places) }, () => draw(random));
let people = 0, none = 0, longest = 0; const far = [0, 0, 0, 0]; residents.forEach((r, t) => { if (!(r > 0)) return; people += r; const from = tiles.access_offsets[t], to = tiles.access_offsets[t + 1]; if (from === to) { none += r; return; } let best = 1e9; for (let e = from; e < to; e++) { best = Math.min(best, tiles.access_seconds[e]); longest = Math.max(longest, tiles.access_seconds[e]); } far[best <= 600 ? 0 : best <= 1200 ? 1 : best <= 1800 ? 2 : 3] += r; });
console.log("residents", (people / 1e6).toFixed(1), "million; without any stop in reach", (100 * none / people).toFixed(2) + "%", "; nearest stop within 10, 20, 30, more min:", far.map((x) => (100 * x / people).toFixed(1) + "%").join(" "), "; longest walk in the tables", Math.round(longest / 60), "min");
for (const [kind, days] of Object.entries(KINDS)) {
  const day = read(days[1]), served = new Uint8Array(paths.footpath_offsets.length - 1); { let hop = 0; for (let trip = 0; trip < day.trip_hops.length; trip++) { served[day.trip_first_station[trip]] = 1; for (let n = 0; n < day.trip_hops[trip]; n++) served[day.hop_arrival_station[hop++]] = 1; } }
  const kindOf = homes.map((t) => { const list = walksOf(t); return !list.length ? "no stop in reach" : list.some(([station]) => served[station]) ? "stop with trips that day" : "stops, but no trip that day"; }), causes = {}; let grey = 0, all = 0, long = 0, greyWhole = new Set(); const byHour = new Float64Array(24);
  host.chooseDays(...days.map((n) => tables[n]));
  for (const goal of goals) { host.scan(TO_PLACE, walksOf(goal), true); const v = host.evaluateTiles(homes.map((t) => ({ access: walksOf(t), directWalkSeconds: NEVER })), 0);
    homes.forEach((t, i) => { let count = 0; for (let h = 0; h < 24; h++) { all++; const is = v[24 * i + h] >= 65535; if (is) { grey++; count++; byHour[h]++; causes[kindOf[i]] = (causes[kindOf[i]] || 0) + 1; } else if (v[24 * i + h] > 720) long++; } if (count === 24) greyWhole.add(i); }); }
  const share = (x) => (100 * x / all).toFixed(2) + "%"; console.log(kind, "| no value:", share(grey), JSON.stringify(Object.fromEntries(Object.entries(causes).map(([k, x]) => [k, share(x)]))), "| over 12 h:", share(long), "| homes:", JSON.stringify(kindOf.reduce((o, k) => ({ ...o, [k]: (o[k] || 0) + 1 }), {})), "| by hour 0, 6, 12, 18:", [0, 6, 12, 18].map((h) => (100 * byHour[h] / (all / 24)).toFixed(2) + "%").join(" "));
}
