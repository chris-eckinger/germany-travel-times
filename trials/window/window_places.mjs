// Several places at once with a start and a stop time: the same values as one place at a time?   node window_places.mjs <folder of build.cpp> <dump folder> <engine.wasm> <region>
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [folder, dump, wasm, region] = process.argv.slice(2), { Part, inflate } = await import(pathToFileURL(path.resolve(process.env.PART || "part.mjs"))), read = (f) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const p = new Part(new WebAssembly.Module(fs.readFileSync(wasm)), await inflate(read(`${folder}/region-${region}.bin`)), [0, 1, 2], 0, new Int32Array(read(dump + "/change_rows.i4"))), e = p.e, n = p.stations, C = e.places_at_once();
const all = p.put(Int32Array.from({ length: n }, (_, i) => i)), offsets = p.put(Int32Array.from({ length: C + 1 }, (_, i) => i)), stations = p.put(Int32Array.from({ length: C }, (_, i) => Math.floor(n * (i + 0.5) / C))), seconds = p.put(new Int32Array(C).fill(120));
const each = p.put(Int32Array.from({ length: n + 1 }, (_, i) => i)), none = p.put(new Int32Array(n)), direct = p.put(new Int32Array(n).fill(0x3fffffff)), minutes = e.allocate(48 * n + 16);
const values = () => { e.evaluate_tiles(n, each, all, none, direct, 0, minutes); return new Uint16Array(e.memory.buffer, minutes, 24 * n).slice(); };      // every station as a tile
let checked = 0, bad = 0;
for (const [from, until] of [[-24, 200], [6, 36], [6, 30], [8, 20]]) for (const direction of [0, 1]) {
  p.check(e.set_window(from * 3600, until * 3600)); const one = []; for (let c = 0; c < C; c++) { p.check(e.scan(direction, 1, stations + 4 * c, seconds + 4 * c, 1)); one.push(values()); }
  p.check(e.scan_places(direction, offsets, stations, seconds)); let reached = 0;
  for (let c = 0; c < C; c++) { p.check(e.take_place(c, direction)); const now = values(); let other = 0; for (let i = 0; i < now.length; i++) { if (now[i] !== one[c][i]) other++; if (now[i] < 1440) reached++; } checked += now.length; bad += other; }
  console.log(`${from} to ${until} h, ${direction ? "from" : "to"}: ${reached} values with a connection`);
}
console.log(`${checked} hourly values compared, ${bad} differ`);
