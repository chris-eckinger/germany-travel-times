// Packs the mixed tiles of Germany from a site's present files (README.md).
//     node --max-old-space-size=6000 pack.mjs <site folder> <folder of tiles.js> <target folder> [parts]
import fs from "node:fs"; import path from "node:path"; import zlib from "node:zlib"; import vm from "node:vm"; import { createHash } from "node:crypto"; import { fileURLToPath } from "node:url";
import { facesOf } from "./middles.js"; import { NUMBERS, placesOf } from "./packed_tiles.js";
const [site, web] = process.argv.slice(2, 4).map((folder) => path.resolve(folder)), target = path.resolve(process.argv[4]), wanted = Number(process.argv[5] || 8);
vm.runInThisContext(fs.readFileSync(path.join(site, "vendor/h3-js.umd.js"), "utf8")); const { h3 } = globalThis;
globalThis.location = { href: "http://localhost/" };
globalThis.fetch = async (address) => { const text = String(address); return new Response(fs.readFileSync(path.join(site, text.startsWith("file:") ? path.relative(web, fileURLToPath(text)) : text))); };
const { loadTiles } = await import(path.join(web, "tiles.js")), manifest = JSON.parse(fs.readFileSync(path.join(site, "manifest.json"))), tiles = await loadTiles(manifest, () => {}, "mixed");
fs.mkdirSync(target, { recursive: true });
const regionOf = (tile) => tiles.high[tile] >>> 4 & 0xFFFF, positionOf = (tile) => { const position = (tiles.high[tile] & 0xF) << 14 | tiles.low[tile] >>> 18; return tiles.isFine[tile] ? position : position & ~7; };
const planes = (values, count) => { const out = Buffer.alloc(values.length * count); for (let plane = 0; plane < count; plane++) for (let at = 0; at < values.length; at++) { if (values[at] < 0 || values[at] >= 2 ** (8 * count)) throw new Error("a number is too large"); out[plane * values.length + at] = values[at] >>> 8 * plane & 255; } return out; };
const zigzag = (value) => (value << 1 ^ value >> 31) >>> 0, faces = facesOf(h3), parts = [];
for (let first = 0; first < tiles.count;) {
  // a part ends where a region ends
  let end = Math.min(tiles.count, Math.ceil(tiles.count / wanted) * (parts.length + 1)); if (end <= first) end = first + 1; while (end < tiles.count && regionOf(end) === regionOf(end - 1)) end++;
  const regions = [], steps = [], codes = [], added = [], walks = [], corrections = [], recent = [], residents = [], counts = [], kinds = [], positions = []; let before = 0, last = 0;
  for (let tile = first; tile < end; tile++) {
    if (tile === first || regionOf(tile) !== regionOf(tile - 1)) { regions.push(regionOf(tile), 0); before = 0; }
    regions[regions.length - 1]++;
    const position = positionOf(tile); steps.push(position - before); positions.push(position); before = position;
    residents.push(tiles.population[tile]); kinds.push(tiles.isFine[tile]); counts.push(tiles.accessOffsets[tile + 1] - tiles.accessOffsets[tile]);
    let second = 0;
    for (let entry = tiles.accessOffsets[tile]; entry < tiles.accessOffsets[tile + 1]; entry++) {
      const station = tiles.accessStations[entry], at = recent.indexOf(station);
      if (at >= 0) { codes.push(at); recent.splice(at, 1); } else { codes.push(255); added.push(zigzag(station - last)); last = station; }
      recent.unshift(station); if (recent.length > 250) recent.pop();
      walks.push(tiles.accessSeconds[entry] - second); second = tiles.accessSeconds[entry];
    }
  }
  const latitudes = new Float64Array(end - first), longitudes = new Float64Array(end - first), isClose = (value, wantedValue) => Math.abs(value - wantedValue) < 0.4999;
  for (let index = 0, tile = 0; index < regions.length; index += 2) { const to = tile + regions[index + 1]; placesOf(h3, faces, regions[index], Uint32Array.from(positions.slice(tile, to)), Uint8Array.from(kinds.slice(tile, to)), latitudes.subarray(tile, to), longitudes.subarray(tile, to)); tile = to; }
  for (let tile = 0; tile < end - first; tile++) { const north = tiles.latitudeE7[first + tile], east = tiles.longitudeE7[first + tile]; if (!isClose(latitudes[tile], north) || !isClose(longitudes[tile], east)) corrections.push(tile, north, east); }   // near the edge of rounding browsers may differ
  const numbers = (list) => Buffer.from(Int32Array.from(list).buffer);
  const block = Buffer.concat([numbers([end - first, codes.length, added.length, regions.length / 2, corrections.length / 3]), numbers(regions), numbers(corrections), planes(steps, 3), planes(residents, 3), planes(kinds, 1), planes(counts, 1), planes(codes, 1), planes(added, 3), planes(walks, 2)]);
  const stored = zlib.deflateSync(block, { level: 9 }), file = `tiles-${String(parts.length).padStart(2, "0")}.${createHash("sha256").update(stored).digest("hex").slice(0, 10)}.bin`;
  fs.writeFileSync(path.join(target, file), stored); parts.push({ file, tiles: end - first, entries: codes.length, bytes: block.length }); console.log(file, end - first, "tiles", stored.length, "bytes", corrections.length / 3, "middles written out"); first = end;
}
fs.writeFileSync(path.join(target, "tiles.json"), JSON.stringify({ tiles: tiles.count, entries: tiles.accessStations.length, parts }));
console.log("all", parts.reduce((sum, part) => sum + fs.statSync(path.join(target, part.file)).size, 0), "bytes");
