// "Winner's curse": the engine takes the quickest of many ways. If each walk is a little wrong, is the shown time too good, and most of all in the best tiles?
//   node --max-old-space-size=5000 winners_curse.mjs <inputs> <engine.wasm> <engine_host.mjs> <residents.f32> <first place> <places> <output>
// inputs as for trials/rules/rules.mjs. The walks as they are count as the truth; the map sees each walk from a home to a stop with an error of its own (standard deviation 10, 20 or 30%).
// output: per place the mean minutes (float32) of 3,000 homes within 40 km, Mon-Thu, 6 to 22 h: [truth, 10%, 20%, 30%, and 20% as one common error per home][home].
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [folder, engineFile, hostFile, residentFile, first, places, output] = process.argv.slice(2);
const { startEngine, randomSource, NEVER, TO_PLACE, FROM_PLACE } = await import(pathToFileURL(path.resolve(hostFile)).href);
const TYPES = { 1: Uint8Array, 2: Uint16Array, 4: Int32Array };
function read(name) { const b = fs.readFileSync(path.join(folder, name + ".bin")), out = {}; for (let n = 0; n < b.readUInt32LE(12); n++) { const at = 64 + 40 * n, from = b.readUInt32LE(at + 32), copy = new Uint8Array(b.readUInt32LE(at + 36)); copy.set(b.subarray(from, from + copy.length)); out[b.toString("latin1", at, at + 24).replace(/\0.*/s, "")] = new TYPES[b[at + 24]](copy.buffer); } return out; }
const paths = read("footpaths"), changes = read("stations"), tiles = read("tiles"), KINDS = { weekday: ["weekday", "weekday", "weekday"] };
const host = await startEngine({ count: paths.footpath_offsets.length - 1, footpath_offsets: paths.footpath_offsets, footpath_targets: paths.footpath_targets, footpath_seconds: Int32Array.from(paths.footpath_seconds), change_row: changes.change_row, change_rows: changes.change_rows }, 65536, path.resolve(engineFile));
const tables = {}; for (const name of ["weekday"]) tables[name] = host.loadTable(read(name));
const rb = fs.readFileSync(residentFile), residents = new Float32Array(rb.buffer.slice(rb.byteOffset, rb.byteOffset + rb.length)), sum = new Float64Array(residents.length + 1); residents.forEach((r, t) => { sum[t + 1] = sum[t] + (r > 0 ? r : 0); });
const draw = (random) => { const at = random() * sum.at(-1); let lo = 0, hi = residents.length; while (lo < hi) { const m = (lo + hi) >> 1; if (sum[m + 1] <= at) lo = m + 1; else hi = m; } return lo; };
const km = (a, b) => Math.hypot((tiles.latitude_e7[a] - tiles.latitude_e7[b]) * 1.112e-5, (tiles.longitude_e7[a] - tiles.longitude_e7[b]) * 1.112e-5 * Math.cos(tiles.latitude_e7[a] / 1e7 * Math.PI / 180));
const walksOf = (tile) => { const list = []; for (let e = tiles.access_offsets[tile]; e < tiles.access_offsets[tile + 1]; e++) list.push([tiles.access_stations[e], tiles.access_seconds[e]]); return list; };
const out = fs.openSync(output, "w");
for (let number = Number(first); number < Number(first) + Number(places); number++) {
  const random = randomSource(7000 + number), place = draw(random), homes = new Set(); while (homes.size < 3000) { const t = draw(random); if (t !== place && km(place, t) < 40) homes.add(t); }
  const normal = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random()), all = [...homes], walks = all.map(walksOf);
  host.chooseDays(...KINDS.weekday.map((n) => tables[n])); host.scan(TO_PLACE, walksOf(place), true);
  for (const [own, common] of [[0, 0], [0.1, 0], [0.2, 0], [0.3, 0], [0, 0.2]]) {
    const targets = walks.map((list) => { const all = 1 + common * normal(); return { access: list.map(([stop, seconds]) => [stop, Math.max(1, Math.round(seconds * Math.max(0.3, all + own * normal())))]), directWalkSeconds: NEVER }; });
    const v = host.evaluateTiles(targets, 0); fs.writeSync(out, Float32Array.from(all, (home, i) => { const foot = km(home, place) * 975 / 60; let sum = 0; for (let h = 6; h < 22; h++) sum += Math.min(v[24 * i + h], foot, 1440); return sum / 16; }));
  }
}
