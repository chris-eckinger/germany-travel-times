// Does the best home stay the best at every hour and on every day? ("genotype by environment")
//   node --max-old-space-size=9000 home_by_hour.mjs <inputs> <engine.wasm> <engine_host.mjs> <residents.f32> <first list> <lists> [places per list = 2]
// inputs as for trials/rules/rules.mjs. Per list: places drawn by residents, 10 to 60 km from the first; 1,200 homes drawn by residents within 40 km of one of them.
// Prints one line of numbers per list: for every way of counting the hours, how much longer its best home takes than the best one, for every other way.
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [folder, engineFile, hostFile, residentFile, first, lists, size = "2"] = process.argv.slice(2);
const { startEngine, randomSource, NEVER, TO_PLACE, FROM_PLACE } = await import(pathToFileURL(path.resolve(hostFile)).href);
const TYPES = { 1: Uint8Array, 2: Uint16Array, 4: Int32Array };
function read(name) { const b = fs.readFileSync(path.join(folder, name + ".bin")), out = {}; for (let n = 0; n < b.readUInt32LE(12); n++) { const at = 64 + 40 * n, from = b.readUInt32LE(at + 32), copy = new Uint8Array(b.readUInt32LE(at + 36)); copy.set(b.subarray(from, from + copy.length)); out[b.toString("latin1", at, at + 24).replace(/\0.*/s, "")] = new TYPES[b[at + 24]](copy.buffer); } return out; }
const paths = read("footpaths"), changes = read("stations"), tiles = read("tiles"), KINDS = { weekday: ["weekday", "weekday", "weekday"], friday: ["weekday", "friday", "saturday"], saturday: ["friday", "saturday", "sunday"], sunday: ["saturday", "sunday", "weekday"] };
const host = await startEngine({ count: paths.footpath_offsets.length - 1, footpath_offsets: paths.footpath_offsets, footpath_targets: paths.footpath_targets, footpath_seconds: Int32Array.from(paths.footpath_seconds), change_row: changes.change_row, change_rows: changes.change_rows }, 65536, path.resolve(engineFile));
const tables = {}; for (const name of Object.keys(KINDS)) tables[name] = host.loadTable(read(name));
const rb = fs.readFileSync(residentFile), residents = new Float32Array(rb.buffer.slice(rb.byteOffset, rb.byteOffset + rb.length)), sum = new Float64Array(residents.length + 1); residents.forEach((r, t) => { sum[t + 1] = sum[t] + (r > 0 ? r : 0); });
const draw = (random) => { const at = random() * sum.at(-1); let lo = 0, hi = residents.length; while (lo < hi) { const m = (lo + hi) >> 1; if (sum[m + 1] <= at) lo = m + 1; else hi = m; } return lo; };
const km = (a, b) => Math.hypot((tiles.latitude_e7[a] - tiles.latitude_e7[b]) * 1.112e-5, (tiles.longitude_e7[a] - tiles.longitude_e7[b]) * 1.112e-5 * Math.cos(tiles.latitude_e7[a] / 1e7 * Math.PI / 180));
const walksOf = (tile) => { const list = []; for (let e = tiles.access_offsets[tile]; e < tiles.access_offsets[tile + 1]; e++) list.push([tiles.access_stations[e], tiles.access_seconds[e]]); return list; };
// the ways of counting: kind of day, first hour, hour after the last
export const WAYS = [["weekday", 6, 22], ["weekday", 6, 9], ["weekday", 9, 15], ["weekday", 15, 19], ["weekday", 19, 24], ["friday", 19, 24], ["saturday", 8, 19], ["saturday", 19, 24], ["sunday", 8, 19], ["sunday", 19, 24]];
for (let list = Number(first); list < Number(first) + Number(lists); list++) {
  const random = randomSource(1000 + list), places = [draw(random)]; while (places.length < Number(size)) { const t = draw(random), d = km(places[0], t); if (d > 10 && d < 60) places.push(t); }
  const homes = new Set(); while (homes.size < 1200) { const t = draw(random); if (places.some((p) => km(p, t) < 40)) homes.add(t); }
  const all = [...homes], targets = all.map((t) => ({ access: walksOf(t), directWalkSeconds: NEVER })), value = WAYS.map(() => new Float64Array(all.length));
  for (const kind of Object.keys(KINDS)) { host.chooseDays(...KINDS[kind].map((n) => tables[n]));
    for (const place of places) for (const direction of [TO_PLACE, FROM_PLACE]) { host.scan(direction, walksOf(place), true); const v = host.evaluateTiles(targets, 0);
      all.forEach((home, i) => { const foot = km(home, place) * 975 / 60; WAYS.forEach(([k, a, b], w) => { if (k !== kind) return; for (let h = a; h < b; h++) value[w][i] += Math.min(v[i * 24 + h], foot, 1440) / (b - a) / 2 / places.length; }); }); } }
  console.log(JSON.stringify({ list, places, km: +km(places[0], places[1]).toFixed(1), homes: all, value: value.map((v) => Array.from(v, (x) => +x.toFixed(2))) }));
}
