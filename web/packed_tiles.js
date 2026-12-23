// Reads the packed tile files of a country (engine/TILE-FILE.md): the large tiles alone, or mixed with the seven small ones
// of each large tile that is split.
import { fetchDataFile } from "./data.js";
import { facesOf, planeOf, middles } from "./tile_middles.js";
import { unpackTilesCode } from "./unpack_tiles.js";

const h3 = globalThis.h3, NUMBERS = 5, LARGE = 8, SMALL = 9;
let faces = null, compiled = null;
// The H3 id of a tile: its region (base cell and three digits, 16 bits), its position there (six digits, 18 bits), 7 for every digit it lacks.
const highOf = (region, position, resolution) => (0x08000000 | resolution << 20 | region << 4 | position >>> 14) >>> 0;
const lowOf = (position, resolution) => ((position & 0x3FFF) << 18 | 0x3FFFF | (resolution < SMALL ? 7 << 18 : 0)) >>> 0;

// The middles of the tiles of one region, in units of the seventh decimal of a degree, not rounded.
// small: 1 for each small tile.
export function placesOf(region, positions, small, latitudes, longitudes) {
  faces ||= facesOf(h3);
  const plane = planeOf(h3, faces, (position) => [lowOf(position, SMALL), highOf(region, position, SMALL)]);
  if (plane) return middles(plane, positions, latitudes, longitudes);
  for (let tile = 0; tile < positions.length; tile++) { const resolution = LARGE + small[tile], [latitude, longitude] = h3.cellToLatLng([lowOf(positions[tile], resolution), highOf(region, positions[tile], resolution)]); latitudes[tile] = latitude * 1e7; longitudes[tile] = longitude * 1e7; }
}

async function inflateInto(stored, target) {
  const reader = new Blob([stored]).stream().pipeThrough(new DecompressionStream("deflate")).getReader();
  let position = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (position + value.length > target.length) throw new Error("A tile file is longer than announced");
    target.set(value, position); position += value.length;
  }
  if (position !== target.length) throw new Error("A tile file is shorter than announced");
}
// A reader with memory of its own: room(kind of array, length) gives an array in it, inflate(part) the unpacked block of a part's file.
async function openReader(bytes) {
  compiled ||= WebAssembly.compile(Uint8Array.from(atob(unpackTilesCode), (letter) => letter.charCodeAt(0)));
  const memory = new WebAssembly.Memory({ initial: Math.ceil((65536 + bytes) / 65536) }), { exports } = await WebAssembly.instantiate(await compiled, { env: { memory } });
  let top = 65536;
  const room = (Kind, length) => { const array = new Kind(memory.buffer, top, length); top += length * Kind.BYTES_PER_ELEMENT + 15 & ~15; return array; };
  return { exports, room, inflate: async (part) => { const block = room(Uint8Array, part.unpacked_bytes); await inflateInto(await fetchDataFile(part.file.file), block); return block; } };
}
const numbersIn = (block) => new Uint32Array(block.buffer, block.byteOffset, NUMBERS);
const roomForTiles = (room, tiles, entries) => ({ positions: room(Uint32Array, tiles), marks: room(Uint8Array, tiles), residents: room(Uint32Array, tiles), ends: room(Uint32Array, tiles), stations: room(Int32Array, entries), seconds: room(Uint16Array, entries) });
const bytesForTiles = (tiles, entries) => 13 * tiles + 6 * entries + 96, addresses = (arrays) => Object.values(arrays).map((array) => array.byteOffset);
// Puts the tiles of one part into the arrays of all. regions: [region, how many tiles, ...]; corrections: [tile, latitude, longitude, ...]
// for middles that browsers could round differently.
function putIn(all, first, entriesBefore, { positions, small, residents, ends, stations, seconds }, regions, corrections) {
  all.population.set(residents, first); all.accessStations.set(stations, entriesBefore); all.accessSeconds.set(seconds, entriesBefore);
  const latitudes = new Float64Array(positions.length), longitudes = new Float64Array(positions.length);
  let tile = 0;
  for (let index = 0; index < regions.length; index += 2) {
    const region = regions[index], end = tile + regions[index + 1];
    placesOf(region, positions.subarray(tile, end), small.subarray(tile, end), latitudes.subarray(tile, end), longitudes.subarray(tile, end));
    for (; tile < end; tile++) {
      const to = first + tile, position = positions[tile], resolution = LARGE + small[tile];
      all.high[to] = highOf(region, position, resolution); all.low[to] = lowOf(position, resolution); all.accessOffsets[to + 1] = entriesBefore + ends[tile];
      all.latitudeE7[to] = Math.round(latitudes[tile]); all.longitudeE7[to] = Math.round(longitudes[tile]);
    }
  }
  if (tile !== positions.length) throw new Error("A tile file is damaged");
  for (let index = 0; index < corrections.length; index += 3) { all.latitudeE7[first + corrections[index]] = corrections[index + 1]; all.longitudeE7[first + corrections[index]] = corrections[index + 2]; }
}
// For the mixed tiles: how many each region has, and the numbers that the corrected tiles have among them.
function mixedNumbers(regions, split, forLarge, forSmall) {
  const mixed = regions.slice(), corrections = [];
  let large = 0, small = 0, to = 0, nextLarge = 0, nextSmall = 0;
  for (let index = 0; index < regions.length; index += 2) {
    const before = to;
    for (const end = large + regions[index + 1]; large < end; large++) {
      if (forLarge[nextLarge] === large) { if (!split[large]) corrections.push(to, forLarge[nextLarge + 1], forLarge[nextLarge + 2]); nextLarge += 3; }
      if (!split[large]) { to++; continue; }
      for (; forSmall[nextSmall] < small + 7; nextSmall += 3) corrections.push(to + forSmall[nextSmall] - small, forSmall[nextSmall + 1], forSmall[nextSmall + 2]);
      small += 7; to += 7;
    }
    mixed[index + 1] = to - before;
  }
  return { regions: mixed, corrections };
}

// large, small: the groups "coarse" and "split" of a country as the site describes them; small: null for the large tiles alone.
// The small tiles of a part belong to the large ones of the part with the same number.
export async function loadPackedTiles(large, small, step) {
  if (small && small.parts.length !== large.parts.length) throw new Error("The small tiles of a country do not fit its large ones");
  let count = 0, entryCount = 0;
  const parts = large.parts.map((part, number) => {
    const children = small ? small.parts[number] : null, start = { part, children, first: count, entriesBefore: entryCount };
    // Mixed: seven tiles in place of one, and the middle one repeats its list, so only the lists of the six others are added.
    start.tiles = part.tiles + (children ? children.tiles / 7 * 6 : 0); start.entries = part.access_entries + (children ? children.added_entries : 0);
    count += start.tiles; entryCount += start.entries;
    return start;
  });
  if (large.parts.reduce((sum, part) => sum + part.tiles, 0) !== large.tiles || (small && small.parts.reduce((sum, part) => sum + part.tiles, 0) !== small.tiles)) throw new Error("The tile files do not fit their description");
  const all = { count, high: new Uint32Array(count), low: new Uint32Array(count), latitudeE7: new Int32Array(count), longitudeE7: new Int32Array(count), population: new Uint32Array(count),
    accessOffsets: new Uint32Array(count + 1), accessStations: new Int32Array(entryCount), accessSeconds: new Uint16Array(entryCount) };
  if (small) all.isFine = new Uint8Array(count);
  await Promise.all(parts.map(async ({ part, children, first, entriesBefore, tiles, entries }) => {
    const { exports, room, inflate } = await openReader(part.unpacked_bytes + bytesForTiles(part.tiles, part.access_entries) + 32 + (children ? children.unpacked_bytes + bytesForTiles(tiles, entries) : 0));
    const [block, childBlock] = await Promise.all([part, children].map((one) => (one ? inflate(one).then((unpacked) => { step(); return unpacked; }) : null)));
    const head = numbersIn(block), own = roomForTiles(room, part.tiles, part.access_entries);
    if (head[0] !== part.tiles || head[1] !== part.access_entries || exports.unpack_large(block.byteOffset, block.length, ...addresses(own)) !== part.tiles) throw new Error("A tile file is damaged");
    const regions = new Uint32Array(block.buffer, block.byteOffset + 4 * NUMBERS, 2 * head[3]), corrections = new Int32Array(block.buffer, regions.byteOffset + regions.byteLength, 3 * head[4]);
    if (!children) { putIn(all, first, entriesBefore, { ...own, small: new Uint8Array(tiles) }, regions, corrections); return; }
    const mixed = roomForTiles(room, tiles, entries);
    if (exports.unpack_mixed(childBlock.byteOffset, childBlock.length, part.tiles, ...addresses(own), ...addresses(mixed), tiles, entries) !== tiles) throw new Error("A tile file is damaged");
    const numbers = mixedNumbers(regions, own.marks, corrections, new Int32Array(childBlock.buffer, childBlock.byteOffset + 4 * NUMBERS, 3 * numbersIn(childBlock)[4]));
    putIn(all, first, entriesBefore, { ...mixed, small: mixed.marks }, numbers.regions, numbers.corrections);
    all.isFine.set(mixed.marks, first);
  }));
  return all;
}
