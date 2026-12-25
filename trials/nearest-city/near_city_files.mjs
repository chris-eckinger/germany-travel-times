// Cuts the minutes to the nearest city (trials/nearest-city/cities-<band>.bin: one byte per tile, all regions one after the other) into files the page can load by region.
//     node --max-old-space-size=6000 prototype/near_city_files.mjs <region folder> <folder with cities-*.bin>          after split_shapes.mjs, or in a packed page (its folder regions-...)
// A byte: 0 for up to 5 minutes, 1 for up to 10 ... 23 for up to 120, 24 for more or no connection. The minutes fit only the tiles they were made for: another number of tiles is refused. Written are
//   nearcity.json                   { bands: [least people], far: [a file per band], files: [per band: [names]], ofRegion: [number in files, or -1] }; index.json gets "nearCity": true
//                                   after the lists of the bands far and files hold ready ones for "this size or any larger one" (READY below), the smallest number of all these bands.
//                                   open[n]: the numbers of the lists to load for "band n or any larger one"; the smallest number of them counts. Every other choice loads its own bands.
//   nearcity-<band>-far.<hash>.bin      for a map seen from far away: the class a of every region, a stream "<region>a"
//   nearcity-<band>-<cell>.<hash>.bin   per H3 cell of resolution 1: the streams "<region>a", "<region>b", "<region>c"
import { createHash } from "node:crypto"; import fs from "node:fs"; import path from "node:path"; import zlib from "node:zlib";
import { pathToFileURL } from "node:url"; const { townSizes } = await import(pathToFileURL(path.resolve("web/settings.js")));          // run it in the root folder of the page to be packed
const [folder, source] = process.argv.slice(2), bands = townSizes.bands, index = JSON.parse(fs.readFileSync(path.join(folder, "index.json"))), { regions } = index, inFolder = path.dirname(index.shapes);
let held = { file: "" };
function streamOf(file, name) {
  if (held.file !== file) held = { file, bytes: fs.readFileSync(path.join(folder, file)) };
  const { bytes } = held; if (bytes.toString("latin1", 0, 8) !== "GTTDATA1") throw new Error(file + " is not in the expected format");
  for (let entry = 0; entry < bytes.readUInt32LE(12); entry++) { const at = 64 + 40 * entry; if (bytes.toString("latin1", at, at + 24).replace(/\0.*/s, "") === name) { const from = bytes.readUInt32LE(at + 32); return zlib.inflateSync(bytes.subarray(from, from + bytes.readUInt32LE(at + 36))); } }
  throw new Error(file + " lacks the stream " + name);
}
// region -> { a, b, c }: the numbers of its tiles among all, in the order of the tile files.
let count = 0; const ofClass = regions.map((region, number) => {
  const classes = { a: [], b: [], c: [] }; if (!region.tiles) return classes;
  const bytes = streamOf(region.shape, String(number)), length = bytes.length / 4; let position = 0, last7 = -1, last8 = -1;
  for (let tile = 0; tile < length; tile++) { position += bytes[length + tile] | bytes[2 * length + tile] << 8 | bytes[3 * length + tile] << 16; classes[position >>> 6 !== last7 ? "a" : position >>> 3 !== last8 ? "b" : "c"].push(count + tile); last7 = position >>> 6; last8 = position >>> 3; }
  count += length; return classes;
});
// The container layout of web/data.js, as in build_regions.mjs.
function container(streams) {
  const names = Object.keys(streams), parts = [], directory = []; let offset = 64 + 40 * names.length;
  for (const name of names) {
    const stored = zlib.deflateSync(streams[name], { level: 9 }), entry = Buffer.alloc(40), padding = (8 - offset % 8) % 8; offset += padding;
    entry.write(name, 0, "latin1"); entry.writeUInt8(1, 24); entry.writeUInt32LE(streams[name].length, 28); entry.writeUInt32LE(offset, 32); entry.writeUInt32LE(stored.length, 36); directory.push(entry); parts.push(Buffer.alloc(padding), stored); offset += stored.length;
  }
  const header = Buffer.alloc(64); header.write("GTTDATA1", 0, "latin1"); header.writeUInt32LE(64 + 40 * names.length, 8); header.writeUInt32LE(names.length, 12); header.writeUInt32LE(1, 16); header.write("nearest city", 20, "latin1");
  return Buffer.concat([header, ...directory, ...parts]);
}
let written = 0;
const write = (name, streams) => { const file = container(streams), full = path.join(inFolder, `nearcity-${name}.${createHash("sha256").update(file).digest("hex").slice(0, 10)}.bin`).replace(/\\/g, "/"); fs.writeFileSync(path.join(folder, full), file); written += file.length; return full; };
const cellOf = regions.map((region) => (region.tiles ? /a-([0-9a-f]{6})\./.exec(region.a)[1] : "")), cells = [...new Set(cellOf.filter(Boolean))], farFiles = [], files = [];
function cut(name, minutes, farList, list) {
  const far = {}, near = new Map(cells.map((cell) => [cell, {}])), before = written;
  regions.forEach((region, number) => { for (const one of ["a", "b", "c"]) if (ofClass[number][one].length) near.get(cellOf[number])[number + one] = Uint8Array.from(ofClass[number][one], (tile) => minutes[tile]); if (region.tiles) far[number + "a"] = near.get(cellOf[number])[number + "a"]; });
  farList.push(write(name + "-far", far)); const farBytes = written - before; list.push(cells.map((cell) => write(name + "-" + cell, near.get(cell))));
  console.log(`cities ${name}: ${cells.length + 1} files, ${((written - before) / 1e6).toFixed(1)} MB, of these ${(farBytes / 1e6).toFixed(2)} MB for the far view`);
}
const all = bands.map((band) => {
  const minutes = zlib.inflateSync(fs.readFileSync(path.join(source, `cities-${band}.bin`))); if (minutes.length !== count) throw new Error(`cities-${band}.bin holds ${minutes.length} tiles, the page ${count}: the minutes have to be made again`);
  if (minutes.some((one) => one > 24)) throw new Error("A step beyond 24");
  cut(String(band), minutes, farFiles, files); return minutes;
});
// Ready lists from these sizes up; a smaller lower end takes the single lists below the first of them and that one.
const READY = [500, 20000, 50000, 100000, 200000, 500000], numberOf = new Map();
for (const from of READY) { const first = bands.indexOf(from); if (first < 0) throw new Error("No band starts at " + from); const least = all[first].slice(); for (const other of all.slice(first + 1)) for (let tile = 0; tile < count; tile++) if (other[tile] < least[tile]) least[tile] = other[tile]; numberOf.set(first, files.length); cut(from + "up", least, farFiles, files); }
const open = bands.map((_, band) => { const lists = []; for (let at = band; at < bands.length; at++) { if (numberOf.has(at)) return [...lists, numberOf.get(at)]; lists.push(at); } return lists; });
console.log(`all: ${(written / 1e6).toFixed(1)} MB; open: ${JSON.stringify(open)}`);
fs.writeFileSync(path.join(folder, "nearcity.json"), JSON.stringify({ bands, far: farFiles, files, open, ofRegion: cellOf.map((cell) => cells.indexOf(cell)) })); index.nearCity = true; fs.writeFileSync(path.join(folder, "index.json"), JSON.stringify(index));
