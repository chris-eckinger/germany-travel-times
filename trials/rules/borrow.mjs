// Trial: every tile borrows the stops of the tiles beside it, by the walk over a stop that both have; walks up to LIMIT minutes (120).
//   node borrow.mjs <inputs> <new folder>          writes tiles.bin with the longer lists, the other files as links
//   node borrow.mjs <inputs> <new folder> <keep>   keeps only the walks that useless_walks marked in the file <keep>
//   ONLY=<file of neighbours.mjs with KEEP> MINUTES=5: only tiles that were so much too slow there
// Afterwards useless_walks (trials/useless-walks/) throws out what is of no use.
import fs from "node:fs"; import path from "node:path";
const [folder, output, keepFile] = process.argv.slice(2), TYPES = { 1: Uint8Array, 2: Uint16Array, 4: Int32Array }, LIMIT = 60 * Number(process.env.LIMIT || 120);
function read(name) { const bytes = fs.readFileSync(path.join(folder, name)), streams = {}; for (let number = 0; number < bytes.readUInt32LE(12); number++) { const at = 64 + 40 * number, from = bytes.readUInt32LE(at + 32), copy = new Uint8Array(bytes.readUInt32LE(at + 36)); copy.set(bytes.subarray(from, from + copy.length)); streams[bytes.toString("latin1", at, at + 24).replace(/\0.*/s, "")] = new TYPES[bytes[at + 24]](copy.buffer); } return streams; }
function write(name, streams) { const names = Object.keys(streams), start = 64 + 40 * names.length, head = Buffer.alloc(start), parts = [head]; let offset = start; head.write("GTTDATA1", 0); head.writeUInt32LE(start, 8); head.writeUInt32LE(names.length, 12); names.forEach((stream, number) => { const values = streams[stream], at = 64 + 40 * number, gap = (8 - offset % 8) % 8; parts.push(Buffer.alloc(gap)); offset += gap; head.write(stream, at); head[at + 24] = values.BYTES_PER_ELEMENT; head[at + 25] = values instanceof Int32Array ? 1 : 0; head.writeUInt32LE(values.length, at + 28); head.writeUInt32LE(offset, at + 32); head.writeUInt32LE(values.byteLength, at + 36); parts.push(Buffer.from(values.buffer, values.byteOffset, values.byteLength)); offset += values.byteLength; }); const file = fs.openSync(path.join(output, name), "w"); for (const part of parts) if (part.length) fs.writeSync(file, part); fs.closeSync(file); }
fs.mkdirSync(output, { recursive: true }); for (const name of fs.readdirSync(folder)) if (name.endsWith(".bin") && name !== "tiles.bin" && !fs.existsSync(path.join(output, name))) fs.symlinkSync(fs.realpathSync(path.join(folder, name)), path.join(output, name));
const tiles = read("tiles.bin"), offsets = tiles.access_offsets, stops = tiles.access_stations, walks = tiles.access_seconds, count = offsets.length - 1, newOffsets = new Int32Array(count + 1);
if (keepFile) {
  const keep = fs.readFileSync(keepFile); for (let tile = 0; tile < count; tile++) { let number = 0; for (let entry = offsets[tile]; entry < offsets[tile + 1]; entry++) number += keep[entry]; newOffsets[tile + 1] = newOffsets[tile] + number; }
  write("tiles.bin", { ...tiles, access_offsets: newOffsets, access_stations: stops.filter((_, entry) => keep[entry]), access_seconds: walks.filter((_, entry) => keep[entry]) }); console.log(`${stops.length} walks -> ${newOffsets[count]}`); process.exit();
}
const KM = 0.75, x = new Float64Array(count), y = new Float64Array(count), cells = new Map(); for (let tile = 0; tile < count; tile++) { y[tile] = tiles.latitude_e7[tile] / 1e7 * 111.2; x[tile] = tiles.longitude_e7[tile] / 1e7 * 111.2 * Math.cos(tiles.latitude_e7[tile] / 1e7 * Math.PI / 180); const key = Math.floor(y[tile] / KM) * 100000 + Math.floor(x[tile] / KM); const cell = cells.get(key); if (cell) cell.push(tile); else cells.set(key, [tile]); }
const slow = process.env.ONLY ? new Float32Array(new Uint8Array(fs.readFileSync(process.env.ONLY)).buffer) : null, least = Number(process.env.MINUTES || 5); let borrowing = 0;
let room = stops.length * 3, newStops = new Int32Array(room), newWalks = new Uint16Array(room), at = 0; const own = new Map();
for (let tile = 0; tile < count; tile++) {
  own.clear(); for (let entry = offsets[tile]; entry < offsets[tile + 1]; entry++) own.set(stops[entry], walks[entry]);
  const list = new Map(own), row = Math.floor(y[tile] / KM), column = Math.floor(x[tile] / KM);
  if (!slow || slow[tile] >= least) borrowing++;
  if (!slow || slow[tile] >= least) for (let up = -1; up <= 1; up++) for (let right = -1; right <= 1; right++) for (const other of cells.get((row + up) * 100000 + column + right) || []) {
    if (other === tile || Math.hypot(x[tile] - x[other], y[tile] - y[other]) > KM) continue;
    let walk = Infinity; for (let entry = offsets[other]; entry < offsets[other + 1]; entry++) { const mine = own.get(stops[entry]); if (mine !== undefined && mine + walks[entry] < walk) walk = mine + walks[entry]; }
    if (walk < LIMIT) for (let entry = offsets[other]; entry < offsets[other + 1]; entry++) { const seconds = walk + walks[entry]; if (seconds <= LIMIT && !own.has(stops[entry]) && !(list.get(stops[entry]) <= seconds)) list.set(stops[entry], seconds); }
  }
  if (at + list.size > room) { room = Math.floor(room * 1.4); const more = new Int32Array(room), also = new Uint16Array(room); more.set(newStops); also.set(newWalks); newStops = more; newWalks = also; }
  for (const [stop, seconds] of [...list].sort((one, other) => one[1] - other[1])) { newStops[at] = stop; newWalks[at++] = seconds; } newOffsets[tile + 1] = at;
}
write("tiles.bin", { ...tiles, access_offsets: newOffsets, access_stations: newStops.subarray(0, at), access_seconds: newWalks.subarray(0, at) }); console.log(`${borrowing} tiles borrow, ${stops.length} walks -> ${at}`);
