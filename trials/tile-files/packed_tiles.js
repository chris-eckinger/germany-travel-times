// Reads the packed tiles of a country (README.md) into the same arrays as loadMixedTiles in web/tiles.js.
import { facesOf, planeOf, middles } from "./middles.js";
export const NUMBERS = 5;
// The H3 id of a tile: base cell and first three digits (the region, 16 bits), six more digits (the position, 18 bits), 7 for every digit it lacks.
const highOf = (region, position, resolution) => (0x08000000 | resolution << 20 | region << 4 | position >>> 14) >>> 0;
const lowOf = (position, resolution) => ((position & 0x3FFF) << 18 | 0x3FFFF | (resolution < 9 ? 7 << 18 : 0)) >>> 0;
export function placesOf(h3, faces, region, positions, small, latitudes, longitudes) {
  const plane = planeOf(h3, faces, (position) => [lowOf(position, 9), highOf(region, position, 9)]);
  if (plane) return middles(plane, positions, latitudes, longitudes);
  for (let tile = 0; tile < positions.length; tile++) { const resolution = 8 + small[tile], [latitude, longitude] = h3.cellToLatLng([lowOf(positions[tile], resolution), highOf(region, positions[tile], resolution)]); latitudes[tile] = latitude * 1e7; longitudes[tile] = longitude * 1e7; }
}
async function inflateInto(stored, target) {
  const reader = new Blob([stored]).stream().pipeThrough(new DecompressionStream("deflate")).getReader(); let position = 0;
  for (;;) { const { done, value } = await reader.read(); if (done) return position; if (position + value.length > target.length) throw new Error("A tile file is longer than announced"); target.set(value, position); position += value.length; }
}
// description: { tiles, entries, parts: [{ file, tiles, entries, bytes }] }. fetchFile(name): the bytes of a file.
export async function loadPackedTiles(description, fetchFile, module, h3, reportProgress = () => {}) {
  const { tiles: count, entries: entryCount, parts } = description, faces = facesOf(h3);
  const tiles = { count, resolution: 9, resolutions: [9, 8], tileSet: "mixed", high: new Uint32Array(count), low: new Uint32Array(count), latitudeE7: new Int32Array(count), longitudeE7: new Int32Array(count), population: new Uint32Array(count),
    accessOffsets: new Uint32Array(count + 1), accessStations: new Int32Array(entryCount), accessSeconds: new Uint16Array(entryCount), isFine: new Uint8Array(count), sortedNumbers: new Uint32Array(count) };
  let firstTile = 0, firstEntry = 0, done = 0;
  await Promise.all(parts.map(async (part) => {
    const first = firstTile, before = firstEntry, n = part.tiles, e = part.entries; firstTile += n; firstEntry += e;
    const stored = await fetchFile(part.file), memory = new WebAssembly.Memory({ initial: 2 }), { unpack_tiles: unpack } = new WebAssembly.Instance(module, { env: { memory } }).exports;
    const room = (() => { let top = 65536; return (bytes) => { const at = top; top += bytes + 15 & ~15; return at; }; })(), block = room(part.bytes), positionsAt = room(4 * n), smallAt = room(n), residentsAt = room(4 * n), endsAt = room(4 * n), stationsAt = room(4 * e), secondsAt = room(2 * e);
    memory.grow(Math.ceil((room(0) - memory.buffer.byteLength) / 65536) + 1);
    const { buffer } = memory, latitudes = new Float64Array(n), longitudes = new Float64Array(n);
    if (await inflateInto(stored, new Uint8Array(buffer, block, part.bytes)) !== part.bytes || unpack(block, part.bytes, positionsAt, smallAt, residentsAt, endsAt, stationsAt, secondsAt) !== n) throw new Error("A tile file is damaged");
    tiles.population.set(new Uint32Array(buffer, residentsAt, n), first); tiles.accessStations.set(new Int32Array(buffer, stationsAt, e), before); tiles.accessSeconds.set(new Uint16Array(buffer, secondsAt, e), before);
    const small = new Uint8Array(buffer, smallAt, n), positions = new Uint32Array(buffer, positionsAt, n), ends = new Uint32Array(buffer, endsAt, n), head = new Uint32Array(buffer, block, NUMBERS), regions = new Uint32Array(buffer, block + 4 * NUMBERS, 2 * head[3]), corrections = new Int32Array(buffer, block + 4 * NUMBERS + 8 * head[3], 3 * head[4]);
    tiles.isFine.set(small, first);
    let tile = 0;
    for (let index = 0; index < regions.length; index += 2) {
      const region = regions[index], end = tile + regions[index + 1];
      placesOf(h3, faces, region, positions.subarray(tile, end), small.subarray(tile, end), latitudes.subarray(tile, end), longitudes.subarray(tile, end));
      for (; tile < end; tile++) { const resolution = 8 + small[tile]; tiles.high[first + tile] = highOf(region, positions[tile], resolution); tiles.low[first + tile] = lowOf(positions[tile], resolution); tiles.accessOffsets[first + tile + 1] = before + ends[tile]; tiles.latitudeE7[first + tile] = Math.round(latitudes[tile]); tiles.longitudeE7[first + tile] = Math.round(longitudes[tile]); }
    }
    for (let index = 0; index < corrections.length; index += 3) { tiles.latitudeE7[first + corrections[index]] = corrections[index + 1]; tiles.longitudeE7[first + corrections[index]] = corrections[index + 2]; }
    reportProgress(++done / parts.length);
  }));
  if (firstTile !== count || firstEntry !== entryCount) throw new Error("The tile files do not fit their description");
  let position = 0;                                                 // the tile numbers in the order of their ids: large tiles first
  for (const wanted of [0, 1]) for (let tile = 0; tile < count; tile++) if (tiles.isFine[tile] === wanted) tiles.sortedNumbers[position++] = tile;
  return tiles;
}
