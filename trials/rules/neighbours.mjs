// A rule for the lists of walks: no tile may take longer than a tile beside it plus the walk there. The walk is known without a map where both tiles
// have a stop in common: to that stop and on to the neighbour. (Where they have none, a river or a fence may lie between them: not judged.)
//   node --max-old-space-size=9000 trials/rules/neighbours.mjs <inputs> <engine.wasm> <engine_host.mjs> [seed] [places] [residents per tile, float32 file]
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [folder, engineFile, hostFile, seed = "1", placeCount = "8", residentsFile] = process.argv.slice(2), { startEngine, randomSource, NEVER } = await import(pathToFileURL(path.resolve(hostFile)).href);
const TYPES = { 1: Uint8Array, 2: Uint16Array, 4: Int32Array };
function read(name) { const bytes = fs.readFileSync(path.join(folder, name + ".bin")), streams = {}; for (let number = 0; number < bytes.readUInt32LE(12); number++) { const at = 64 + 40 * number, from = bytes.readUInt32LE(at + 32), copy = new Uint8Array(bytes.readUInt32LE(at + 36)); copy.set(bytes.subarray(from, from + copy.length)); streams[bytes.toString("latin1", at, at + 24).replace(/\0.*/s, "")] = new TYPES[bytes[at + 24]](copy.buffer); } return streams; }
const faulty = new Set(); // FAULT=1000: so many tiles keep only their nearest stop, on purpose; the rule must find them
const paths = read("footpaths"), changes = read("stations"), tiles = read("tiles"), offsets = tiles.access_offsets, stops = tiles.access_stations, walks = tiles.access_seconds, count = offsets.length - 1, random = randomSource(Number(seed));
if (process.env.FAULT) {
  while (faulty.size < Number(process.env.FAULT)) { const tile = Math.floor(random() * count); if (offsets[tile + 1] - offsets[tile] > 5) faulty.add(tile); }
  let at = 0; for (let tile = 0; tile < count; tile++) { const from = offsets[tile], end = faulty.has(tile) ? from + 1 : offsets[tile + 1]; offsets[tile] = at; for (let entry = from; entry < end; entry++) { stops[at] = stops[entry]; walks[at++] = walks[entry]; } } offsets[count] = at;
}
const residents = residentsFile ? new Float32Array(new Uint8Array(fs.readFileSync(residentsFile)).buffer) : null;
const host = await startEngine({ count: paths.footpath_offsets.length - 1, footpath_offsets: paths.footpath_offsets, footpath_targets: paths.footpath_targets, footpath_seconds: Int32Array.from(paths.footpath_seconds), change_row: changes.change_row, change_rows: changes.change_rows }, 65536, path.resolve(engineFile));
const table = host.loadTable(read("weekday")); host.chooseDays(table, table, table);
const listOf = (tile) => { const list = []; for (let entry = offsets[tile]; entry < offsets[tile + 1]; entry++) list.push([stops[entry], walks[entry]]); return list; };
// means[run][tile]: mean of the 24 hours in minutes
const means = [], engine = host.engine;
engine.begin_walks(count, offsets[count]); const STEP = 4096, room = [engine.allocate(4 * (STEP + 1)), engine.allocate(4 * 1024 * STEP / 8), engine.allocate(4 * 1024 * STEP / 8)];
for (let first = 0; first < count; first += STEP) { const last = Math.min(first + STEP, count), base = offsets[first], memory = engine.memory.buffer; new Int32Array(memory, room[0], last - first + 1).set(offsets.subarray(first, last + 1).map((offset) => offset - base)); new Int32Array(memory, room[1], offsets[last] - base).set(stops.subarray(base, offsets[last])); new Int32Array(memory, room[2], offsets[last] - base).set(walks.subarray(base, offsets[last])); if (engine.add_walks(last - first, ...room)) throw new Error("add_walks failed"); }
const direct = engine.allocate(4 * count), out = engine.allocate(48 * count); new Int32Array(engine.memory.buffer, direct, count).fill(NEVER);
const places = Array.from({ length: Number(placeCount) }, () => Math.floor(random() * count));
for (const place of places) for (const direction of [0, 1]) { host.scan(direction, listOf(place), true); engine.evaluate_walks(count, 0, 0, direct, out); const minutes = new Uint16Array(engine.memory.buffer, out, 24 * count), mean = new Float32Array(count); for (let tile = 0; tile < count; tile++) { let sum = 0; for (let hour = 0; hour < 24; hour++) sum += Math.min(minutes[24 * tile + hour], 1440); mean[tile] = sum / 24; } means.push(mean); }
// Tiles at most 0.75 km apart, found over a grid.
const KM = 0.75, x = new Float64Array(count), y = new Float64Array(count), cells = new Map(); for (let tile = 0; tile < count; tile++) { y[tile] = tiles.latitude_e7[tile] / 1e7 * 111.2; x[tile] = tiles.longitude_e7[tile] / 1e7 * 111.2 * Math.cos(tiles.latitude_e7[tile] / 1e7 * Math.PI / 180); const key = Math.floor(y[tile] / KM) * 100000 + Math.floor(x[tile] / KM); const cell = cells.get(key); if (cell) cell.push(tile); else cells.set(key, [tile]); }
const walkTo = new Int32Array(paths.footpath_offsets.length).fill(1e9), tooSlow = new Float32Array(count), always = new Float32Array(count), better = new Int32Array(count).fill(-1); let pairs = 0;
for (let tile = 0; tile < count; tile++) {
  for (let entry = offsets[tile]; entry < offsets[tile + 1]; entry++) walkTo[stops[entry]] = walks[entry];
  const row = Math.floor(y[tile] / KM), column = Math.floor(x[tile] / KM);
  for (let up = -1; up <= 1; up++) for (let right = -1; right <= 1; right++) for (const other of cells.get((row + up) * 100000 + column + right) || []) {
    if (other === tile || Math.hypot(x[tile] - x[other], y[tile] - y[other]) > KM) continue;
    let walk = 1e9; for (let entry = offsets[other]; entry < offsets[other + 1]; entry++) walk = Math.min(walk, walkTo[stops[entry]] + walks[entry]); if (walk >= 1e9) continue; pairs++;
    let most = 0, least = 1e9; for (const mean of means) { const over = mean[tile] - mean[other] - walk / 60; if (over > most) most = over; if (over < least) least = over; }
    if (most > tooSlow[tile]) tooSlow[tile] = most; if (least > always[tile]) { always[tile] = least; better[tile] = other; }
  }
  for (let entry = offsets[tile]; entry < offsets[tile + 1]; entry++) walkTo[stops[entry]] = 1e9;
}
console.log(`${count} tiles, ${pairs / 2} pairs with a common stop, ${places.length} places in both directions, weekday, mean of the day`);
for (const limit of [1, 5, 10, 20, 30, 60]) { const tell = (values) => { let number = 0, people = 0; for (let tile = 0; tile < count; tile++) if (values[tile] >= limit) { number++; if (residents) people += residents[tile]; } return `${number} tiles${residents ? ` with ${Math.round(people)} residents` : ""}`; }; console.log(`  ${limit} min or more too slow: for at least one place ${tell(tooSlow)}; for every place ${tell(always)}`); }
if (faulty.size) for (const limit of [1, 5, 10]) console.log(`  of the ${faulty.size} tiles with a fault put in: ${[...faulty].filter((tile) => tooSlow[tile] >= limit).length} found with ${limit} min or more`);
const order = [...always.keys()].filter((tile) => always[tile] >= 5 && (!residents || residents[tile] > 0)).sort((one, other) => always[other] * (residents ? residents[other] : 1) - always[one] * (residents ? residents[one] : 1)).slice(0, 8), spot = (tile) => `${(tiles.latitude_e7[tile] / 1e7).toFixed(4)},${(tiles.longitude_e7[tile] / 1e7).toFixed(4)}`;
for (const tile of order) console.log(`  ${spot(tile)}${residents ? ` (${Math.round(residents[tile])} residents)` : ""}: at least ${always[tile].toFixed(0)} min too slow, compare ${spot(better[tile])}`);
if (process.env.KEEP) fs.writeFileSync(process.env.KEEP, tooSlow);                          // for borrow.mjs
