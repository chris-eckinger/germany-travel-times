// Is it quicker to a place than back from it? ("direction of gene flow")
//   node --max-old-space-size=5000 there_and_back.mjs <inputs> <engine.wasm> <engine_host.mjs> <residents.f32> <first place> <places> <output>
// inputs as for trials/rules/rules.mjs. Per place, drawn by residents: 1,200 homes drawn by residents within 60 km. The hour is always that of the departure.
// output: per place 1 + 1,200 tile numbers (int32), then minutes (uint16) [weekday, saturday, sunday][to the place, from it][home][hour], at most the way on foot.
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [folder, engineFile, hostFile, residentFile, first, places, output] = process.argv.slice(2);
const { startEngine, randomSource, NEVER, TO_PLACE, FROM_PLACE } = await import(pathToFileURL(path.resolve(hostFile)).href);
const TYPES = { 1: Uint8Array, 2: Uint16Array, 4: Int32Array };
function read(name) { const b = fs.readFileSync(path.join(folder, name + ".bin")), out = {}; for (let n = 0; n < b.readUInt32LE(12); n++) { const at = 64 + 40 * n, from = b.readUInt32LE(at + 32), copy = new Uint8Array(b.readUInt32LE(at + 36)); copy.set(b.subarray(from, from + copy.length)); out[b.toString("latin1", at, at + 24).replace(/\0.*/s, "")] = new TYPES[b[at + 24]](copy.buffer); } return out; }
const paths = read("footpaths"), changes = read("stations"), tiles = read("tiles"), KINDS = { weekday: ["weekday", "weekday", "weekday"], saturday: ["friday", "saturday", "sunday"], sunday: ["saturday", "sunday", "weekday"] };
const host = await startEngine({ count: paths.footpath_offsets.length - 1, footpath_offsets: paths.footpath_offsets, footpath_targets: paths.footpath_targets, footpath_seconds: Int32Array.from(paths.footpath_seconds), change_row: changes.change_row, change_rows: changes.change_rows }, 65536, path.resolve(engineFile));
const tables = {}; for (const name of ["weekday", "friday", "saturday", "sunday"]) tables[name] = host.loadTable(read(name));
const rb = fs.readFileSync(residentFile), residents = new Float32Array(rb.buffer.slice(rb.byteOffset, rb.byteOffset + rb.length)), sum = new Float64Array(residents.length + 1); residents.forEach((r, t) => { sum[t + 1] = sum[t] + (r > 0 ? r : 0); });
const draw = (random) => { const at = random() * sum.at(-1); let lo = 0, hi = residents.length; while (lo < hi) { const m = (lo + hi) >> 1; if (sum[m + 1] <= at) lo = m + 1; else hi = m; } return lo; };
const km = (a, b) => Math.hypot((tiles.latitude_e7[a] - tiles.latitude_e7[b]) * 1.112e-5, (tiles.longitude_e7[a] - tiles.longitude_e7[b]) * 1.112e-5 * Math.cos(tiles.latitude_e7[a] / 1e7 * Math.PI / 180));
const walksOf = (tile) => { const list = []; for (let e = tiles.access_offsets[tile]; e < tiles.access_offsets[tile + 1]; e++) list.push([tiles.access_stations[e], tiles.access_seconds[e]]); return list; };
const out = fs.openSync(output, "w");
for (let number = Number(first); number < Number(first) + Number(places); number++) {
  const random = randomSource(5000 + number), place = draw(random), homes = new Set();
  while (homes.size < 1200) { const t = draw(random); if (t !== place && km(place, t) < 60) homes.add(t); }
  const all = [...homes], targets = all.map((t) => ({ access: walksOf(t), directWalkSeconds: NEVER })); fs.writeSync(out, Int32Array.from([place, ...all]));
  for (const kind of Object.keys(KINDS)) { host.chooseDays(...KINDS[kind].map((n) => tables[n]));
    for (const direction of [TO_PLACE, FROM_PLACE]) { host.scan(direction, walksOf(place), true); const v = host.evaluateTiles(targets, 0);
      all.forEach((home, i) => { const foot = km(home, place) * 975 / 60; for (let h = 0; h < 24; h++) v[24 * i + h] = Math.min(v[24 * i + h], foot, 1440); }); fs.writeSync(out, v); } }
}
