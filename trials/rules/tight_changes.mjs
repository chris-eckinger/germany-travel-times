// What if every change took longer? Places and targets drawn by residents, Monday to Thursday, 6 to 21 h, Germany.
//   node --max-old-space-size=9000 trials/rules/tight_changes.mjs <inputs> <engine.wasm> <engine_host.mjs> <seed> <places> <residents per tile, float32 file> <file to write>
// The extra time counts twice per change, once for getting off and once for getting on: 120 s here are 4 minutes per change, 300 s are 10.
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [folder, engineFile, hostFile, seed = "3", placeCount = "8", residentsFile, output] = process.argv.slice(2), { startEngine, randomSource, NEVER } = await import(pathToFileURL(path.resolve(hostFile)).href);
const TYPES = { 1: Uint8Array, 2: Uint16Array, 4: Int32Array };
function read(name) { const bytes = fs.readFileSync(path.join(folder, name + ".bin")), streams = {}; for (let number = 0; number < bytes.readUInt32LE(12); number++) { const at = 64 + 40 * number, from = bytes.readUInt32LE(at + 32), copy = new Uint8Array(bytes.readUInt32LE(at + 36)); copy.set(bytes.subarray(from, from + copy.length)); streams[bytes.toString("latin1", at, at + 24).replace(/\0.*/s, "")] = new TYPES[bytes[at + 24]](copy.buffer); } return streams; }
const paths = read("footpaths"), changes = read("stations"), tiles = read("tiles"), day = read("weekday"), offsets = tiles.access_offsets, count = offsets.length - 1, random = randomSource(Number(seed)), res = new Float32Array(new Uint8Array(fs.readFileSync(residentsFile)).buffer);
console.log("rows", Array.from(changes.change_rows).join(" "));
const walks = (tile) => { const list = []; for (let entry = offsets[tile]; entry < offsets[tile + 1]; entry++) list.push([tiles.access_stations[entry], tiles.access_seconds[entry]]); return list; };
// places and targets drawn by residents
const cumulative = new Float64Array(count + 1); for (let tile = 0; tile < count; tile++) cumulative[tile + 1] = cumulative[tile] + res[tile];
const draw = () => { const goal = random() * cumulative[count]; let low = 0, high = count; while (low + 1 < high) { const middle = (low + high) >> 1; if (cumulative[middle] <= goal) low = middle; else high = middle; } return low; };
const places = Array.from({ length: Number(placeCount) }, draw), targets = Array.from({ length: 6000 }, draw).map((tile) => ({ tile, access: walks(tile), directWalkSeconds: NEVER })), result = [];
for (const extra of [0, 120, 300]) {
  const host = await startEngine({ count: paths.footpath_offsets.length - 1, footpath_offsets: paths.footpath_offsets, footpath_targets: paths.footpath_targets, footpath_seconds: Int32Array.from(paths.footpath_seconds), change_row: changes.change_row, change_rows: changes.change_rows.map((value, index) => (index % 4 < 3 ? value + extra : value)) }, 65536, path.resolve(engineFile));
  const table = host.loadTable(day); host.chooseDays(table, table, table); result.push(places.map((place) => { host.scan(0, walks(place), true); return host.evaluateTiles(targets, 0).slice(); }));
}
fs.writeFileSync(output, JSON.stringify({ places, targets: targets.map((target) => target.tile), result: result.map((run) => run.map((values) => Array.from(values))) }));
for (const other of [1, 2]) { const add = [], rel = []; places.forEach((place, index) => targets.forEach((target, number) => { let one = 0, two = 0; for (let hour = 6; hour < 21; hour++) { one += Math.min(1440, result[0][index][24 * number + hour]); two += Math.min(1440, result[other][index][24 * number + hour]); } if (one / 15 < 900) { add.push((two - one) / 15); rel.push(two / one); } })); add.sort((a, b) => a - b); rel.sort((a, b) => a - b); const at = (list, share) => list[Math.floor(share * (list.length - 1))].toFixed(2); console.log([240, 600][other - 1] / 60, "min more per change: added minutes, 10/50/90/99%", at(add, .1), at(add, .5), at(add, .9), at(add, .99), "| times", at(rel, .5), at(rel, .9)); }
