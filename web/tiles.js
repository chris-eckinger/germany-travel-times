// The tiles of Germany (H3 resolution 8) with their access lists and residents, and the coarser hexagons that summarise
// them when the map is zoomed out. Tiles are sorted by their H3 id, so the tiles inside one coarser hexagon lie next to
// each other, and a tile is found by its id with a binary search.
import { fetchDataFile, readContainerDirectory, unpackStream, unpackStreamInto } from "./data.js";
import { loadPackedTiles } from "./packed_tiles.js";
import { settings } from "./settings.js";
import { ofFeed, stationOfLink, tileCountOf } from "./countries.js";

const h3 = globalThis.h3;
export const TILE_RESOLUTION = 8;

// The id of the hexagon of a coarser resolution that contains the cell, as [high, low] 32-bit halves.
// In an H3 id the resolution sits in bits 52-55 and the digit of resolution r in bits 45-3r to 47-3r; unused digits are 7.
export function parentIdentifier(high, low, resolution) {
  let parentHigh = ((high & ~(0xF << 20)) | (resolution << 20)) >>> 0, parentLow = low;
  for (let bit = 0; bit < 3 * (15 - resolution); bit++) {
    if (bit < 32) parentLow = (parentLow | (1 << bit)) >>> 0; else parentHigh = (parentHigh | (1 << (bit - 32))) >>> 0;
  }
  return [parentHigh, parentLow];
}

// level.sortedNumbers (the mixed tile set only): the tile numbers in the order of their ids, where the tiles
// themselves are not in that order.
function findIdentifier(level, high, low) {
  let first = 0, last = level.count - 1;
  const sortedNumbers = level.sortedNumbers;
  while (first <= last) {
    const middle = (first + last) >> 1, number = sortedNumbers ? sortedNumbers[middle] : middle, middleHigh = level.high[number], middleLow = level.low[number];
    if (middleHigh === high && middleLow === low) return number;
    if (middleHigh < high || (middleHigh === high && middleLow < low)) first = middle + 1; else last = middle - 1;
  }
  return -1;
}

// Downloads and unpacks the tile parts and the residents. Returns the tiles object used all over the page.
// tileSet: "mixed", the page's own set: the coarse tiles (H3 resolution 8) of which those where people live are replaced
// by their seven fine children (resolution 9), see loadMixedTiles; "coarse": the coarse tiles alone, for devices short
// of memory.
// The coarse set is an exact part of the mixed one: the middle child of a tile has the tile's own point and its walks
// to the stations. tiles.mixedCount: how many tiles the mixed set of Germany has, in both sets.
export async function loadTiles(manifest, reportProgress, tileSet) {
  if (tileSet !== "coarse") { const mixed = await loadMixedTiles(manifest, reportProgress); mixed.mixedCount = mixed.count; return mixed; }
  const tiles = await loadCoarseTiles(manifest, reportProgress), finer = manifest.finer_tiles;
  tiles.tileSet = "coarse";
  if (finer) {
    let splitTiles = 0;
    for (let tile = 0; tile < tiles.count; tile++) if (tiles.population[tile] >= finer.least_residents) splitTiles++;
    tiles.mixedCount = tiles.count + 6 * splitTiles; tiles.splitFromResidents = finer.least_residents;
    if (tiles.mixedCount !== tiles.count + finer.groups.split.tiles / 7 * 6) throw new Error("The residents file does not fit the finer tiles");
  }
  return tiles;
}
// Downloads one part and unpacks its streams side by side, straight into the arrays where the place is known (from tile first on).
// Resolves to a function that puts in the access lists once it is known how many entries stand before them, and returns how many it added.
async function unpackPart(file, into, first, more) {
  const container = readContainerDirectory(await fetchDataFile(file)), streamInto = (name, array) => { const bytes = new Uint8Array(array.buffer, array.byteOffset + first * array.BYTES_PER_ELEMENT); return unpackStreamInto(container, name, (piece, position) => bytes.set(piece, position)); };
  const [offsets, stations, seconds] = await Promise.all(["access_offsets", "access_stations", "access_seconds"].map((name) => unpackStream(container, name))
    .concat([["h3_high", into.high], ["h3_low", into.low], ["latitude_e7", into.latitudeE7], ["longitude_e7", into.longitudeE7], ...more].map(([name, array]) => streamInto(name, array))));
  return (entriesBefore, count) => {
    for (let index = 0; index < count; index++) into.accessOffsets[first + index] = entriesBefore + offsets[index];
    into.accessStations.set(stations, entriesBefore); into.accessSeconds.set(seconds, entriesBefore);
    return offsets[count];
  };
}
// A country's tiles come packed (packed_tiles.js; the residents with them) or, until its files are written anew, as containers.
const isPacked = (group) => group.form === "packed", packedHome = ({ tiles }) => ({ tiles: tiles.count, parts: tiles.parts });
// Work that runs side by side and is taken up in order: a failure counts when its turn comes, and is no stray error before that.
const inOrder = (promises) => { for (const promise of promises) promise.catch(() => {}); return promises; };
async function loadCoarseTiles(manifest, reportProgress) {
  const count = manifest.tiles.count, entryCount = manifest.tiles.access_entries;
  if (isPacked(manifest.tiles)) {
    let done = 0;
    const tiles = await loadPackedTiles(packedHome(manifest), null, () => reportProgress(++done / (manifest.tiles.parts.length + 1)));
    Object.assign(tiles, { resolution: TILE_RESOLUTION, resolutions: [TILE_RESOLUTION] });
    reportProgress(1);
    tiles.levels = buildLevels(tiles);
    return tiles;
  }
  const tiles = { count, resolution: TILE_RESOLUTION, resolutions: [TILE_RESOLUTION], high: new Uint32Array(count), low: new Uint32Array(count),
    latitudeE7: new Int32Array(count), longitudeE7: new Int32Array(count), population: null,
    accessOffsets: new Uint32Array(count + 1), accessStations: new Int32Array(entryCount), accessSeconds: new Uint16Array(entryCount) };
  let entriesBefore = 0, done = 0;
  const partCount = manifest.tiles.parts.length + 1;
  const parts = manifest.tiles.parts, unpacked = inOrder(parts.map((part) => unpackPart(part.file.file, tiles, part.first_tile, [])));
  for (const [number, part] of parts.entries()) { entriesBefore += (await unpacked[number])(entriesBefore, part.tiles); reportProgress(++done / partCount); }
  tiles.accessOffsets[count] = entriesBefore;
  if (entriesBefore !== entryCount) throw new Error("The tile files do not fit the manifest");
  tiles.population = await unpackStream(readContainerDirectory(await fetchDataFile(manifest.tiles.population.file.file)), "population");
  if (tiles.population.length !== count) throw new Error("The population file does not fit the tiles");
  reportProgress(1);
  tiles.levels = buildLevels(tiles);
  return tiles;
}

// ---------------------------------------------------------------------------------------------------------------------
// Fine tiles (resolution 9). The site holds the seven children of the coarse tiles with at least
// manifest.finer_tiles.least_residents residents (the group "split"). The mixed set is the coarse tiles without the split
// ones plus these children.
// In both sets the tiles stand in the order of the hexagon tree (a tile's children where the tile would stand), so the
// tiles inside one coarser hexagon still lie next to each other.

// The parts of one group, read into one set of arrays. Each part carries its tiles' residents.
async function loadFinerGroup(group, reportProgress) {
  if (isPacked(group)) return loadPackedTiles(group, null, reportProgress);
  const count = group.tiles, entryCount = group.access_entries;
  const source = { count, high: new Uint32Array(count), low: new Uint32Array(count), latitudeE7: new Int32Array(count), longitudeE7: new Int32Array(count), population: new Uint32Array(count),
    accessOffsets: new Uint32Array(count + 1), accessStations: new Int32Array(entryCount), accessSeconds: new Uint16Array(entryCount), keep: null };
  let first = 0, entriesBefore = 0;
  const unpacked = inOrder(group.parts.map((part) => { const from = first; first += part.tiles; return unpackPart(part.file.file, source, from, [["population", source.population]]); }));
  for (const [number, part] of group.parts.entries()) { entriesBefore += (await unpacked[number])(entriesBefore, part.tiles); reportProgress(); }
  source.accessOffsets[count] = entriesBefore;
  if (first !== count || entriesBefore !== entryCount) throw new Error("The files of the finer tiles do not fit the manifest");
  return source;
}
// Where a tile stands in the hexagon tree: its id without the resolution, cut after the digit of resolution 9 (the
// digits after it are unused in every tile here). A tile of today has 7 as that digit and so stands after its children,
// which never matters: a set holds a tile or its children, never both.
const treePosition = (high, low) => (high & 0xFFFFF) * 16384 + (low >>> 18);
// Two sources, each in tree order, put together in tree order. Tiles marked 0 in a source's keep are left out.
function mergeInTreeOrder(sources) {
  let count = 0, entryCount = 0;
  for (const source of sources) for (let tile = 0; tile < source.count; tile++) if (!source.keep || source.keep[tile]) { count++; entryCount += source.accessOffsets[tile + 1] - source.accessOffsets[tile]; }
  const merged = { count, high: new Uint32Array(count), low: new Uint32Array(count), latitudeE7: new Int32Array(count), longitudeE7: new Int32Array(count), population: new Uint32Array(count),
    accessOffsets: new Uint32Array(count + 1), accessStations: new Int32Array(entryCount), accessSeconds: new Uint16Array(entryCount) };
  const at = sources.map(() => 0), skip = (number) => { const source = sources[number]; while (at[number] < source.count && source.keep && !source.keep[at[number]]) at[number]++; };
  sources.forEach((source, number) => skip(number));
  let entries = 0;
  for (let tile = 0; tile < count; tile++) {
    let best = -1, bestPosition = Infinity;
    for (let number = 0; number < sources.length; number++) {
      if (at[number] >= sources[number].count) continue;
      const position = treePosition(sources[number].high[at[number]], sources[number].low[at[number]]);
      if (position < bestPosition) { bestPosition = position; best = number; }
    }
    const source = sources[best], from = at[best], firstEntry = source.accessOffsets[from], length = source.accessOffsets[from + 1] - firstEntry;
    merged.high[tile] = source.high[from]; merged.low[tile] = source.low[from]; merged.latitudeE7[tile] = source.latitudeE7[from]; merged.longitudeE7[tile] = source.longitudeE7[from];
    merged.population[tile] = source.population[from]; merged.accessOffsets[tile] = entries;
    for (let entry = 0; entry < length; entry++) { merged.accessStations[entries + entry] = source.accessStations[firstEntry + entry]; merged.accessSeconds[entries + entry] = source.accessSeconds[firstEntry + entry]; }
    entries += length; at[best]++; skip(best);
  }
  merged.accessOffsets[count] = entries;
  return merged;
}
// Marks the large tiles that their small ones replace, so that the merge leaves them out. Seven children stand in a row, so every seventh names a parent.
function leaveOutSplit(large, small) {
  large.keep = new Uint8Array(large.count).fill(1);
  for (let child = 0; child < small.count; child += 7) {
    const parent = findIdentifier(large, ...parentIdentifier(small.high[child], small.low[child], TILE_RESOLUTION));
    if (parent < 0) throw new Error("The fine tiles do not fit the coarse tiles");
    large.keep[parent] = 0;
  }
}
// The ids of all large and of all small tiles of a country, in the order of its files, from its mixed tiles.
function groupsOfMixed(tiles) {
  const large = { high: [], low: [] }, small = { high: [], low: [] }, add = (group, high, low) => { group.high.push(high); group.low.push(low); };
  for (let tile = 0, child = 0; tile < tiles.count; tile++) {
    const high = tiles.high[tile], low = tiles.low[tile];
    if (!tiles.isFine[tile]) { add(large, high, low); continue; }
    if (child++ % 7 === 0) add(large, ...parentIdentifier(high, low, TILE_RESOLUTION));
    add(small, high, low);
  }
  large.count = large.high.length; small.count = small.high.length;
  return { split: small, coarse: large };
}
async function loadMixedTiles(manifest, reportProgress) {
  const described = manifest.finer_tiles, tileSet = "mixed";
  if (!described) throw new Error("This site has no fine tiles");
  const partCount = described.groups.split.parts.length + manifest.tiles.parts.length + 2;
  let done = 0;
  const step = () => reportProgress(Math.min(0.99, ++done / partCount));
  let tiles;
  if (isPacked(manifest.tiles)) tiles = await loadPackedTiles(packedHome(manifest), described.groups.split, step);
  else {
    const [split, today] = await Promise.all([loadFinerGroup(described.groups.split, step), loadCoarseTiles(manifest, (fraction) => { if (fraction < 1) step(); })]);
    leaveOutSplit(today, split);
    tiles = mergeInTreeOrder([split, today]);
  }
  tiles.resolution = described.resolution; tiles.resolutions = tileSet === "mixed" ? [described.resolution, TILE_RESOLUTION] : [described.resolution]; tiles.tileSet = tileSet;
  if (tileSet === "mixed") {
    // Which tiles are fine, and the tile numbers in the order of their ids for finding a tile by its id: the resolution
    // stands above everything else in an id, so all tiles of today come first, then all fine ones, each in tree order.
    tiles.isFine = new Uint8Array(tiles.count); tiles.sortedNumbers = new Uint32Array(tiles.count);
    let position = 0;
    for (const wanted of [0, 1]) for (let tile = 0; tile < tiles.count; tile++) { const isFine = ((tiles.high[tile] >>> 20) & 0xF) === described.resolution ? 1 : 0; tiles.isFine[tile] = isFine; if (isFine === wanted) tiles.sortedNumbers[position++] = tile; }
  }
  reportProgress(1);
  tiles.levels = buildLevels(tiles);
  return tiles;
}

// ---------------------------------------------------------------------------------------------------------------------
// Other countries (countries.js): their tiles stand behind Germany's, which keep their numbers, and tiles near a border
// gain the neighbour's stations. Returns a new tiles object; tiles.homeCount says how many of its tiles are Germany's, and
// tiles.homeAccess holds the access lists that those of them that gained stations had before: tile -> { stations, seconds }.
export async function addCountryTiles(home, countries, canonical, reportProgress) {
  return joinTiles(home, countries, canonical, reportProgress, [{ tiles: home, stationOffset: -1 }, ...countries.parts.map((part) => ({ part }))]);
}
// The same tiles with the small ones of more countries: after describes the same countries as before, some of them now fine.
// Everything else is taken over from the tiles in use. Resolves to { tiles, newStart }: the tile t in use has become the
// tiles newStart[t] .. newStart[t + 1] - 1, which are seven small ones or the same tile under another number.
export async function refineCountryTiles(current, before, after, canonical, reportProgress) {
  const pieces = [], isNew = (part, index) => part.isFine && !before.parts[index].isFine, starts = [0, current.homeCount];
  for (const part of before.parts) starts.push(starts[starts.length - 1] + tileCountOf(part));
  const pieceInUse = (first, end) => ({ isJoined: true, tiles: Object.assign({ count: end - first, accessOffsets: current.accessOffsets.subarray(first, end + 1), accessStations: current.accessStations, accessSeconds: current.accessSeconds },
    Object.fromEntries(["high", "low", "latitudeE7", "longitudeE7", "population"].map((name) => [name, current[name].subarray(first, end)]))) });
  pieces.push(pieceInUse(0, current.homeCount));
  after.parts.forEach((part, index) => pieces.push(isNew(part, index) ? { part } : pieceInUse(starts[index + 1], starts[index + 2])));
  const tiles = await joinTiles(current, after, canonical, reportProgress, pieces), newStart = new Int32Array(current.count + 1);
  let tile = 0;
  for (let old = 0; old < current.count; old++) {
    newStart[old] = tile;
    if (tiles.high[tile] === current.high[old] && tiles.low[tile] === current.low[old]) { tile++; continue; }
    const [high, low] = parentIdentifier(tiles.high[tile], tiles.low[tile], TILE_RESOLUTION);
    if (high !== current.high[old] || low !== current.low[old]) throw new Error("The small tiles of a country do not fit its large ones");
    tile += 7;
  }
  newStart[current.count] = tile;
  if (tile !== tiles.count) throw new Error("The small tiles of a country do not fit its large ones");
  return { tiles, newStart };
}
// pieces: Germany and each country, in this order: tiles that are at hand, or { part } for those still to be loaded.
// isJoined: the piece comes from tiles already joined, with the page's station numbers and what the links add.
async function joinTiles(home, countries, canonical, reportProgress, pieces) {
  const groupsOf = (part) => (part.isFine ? [part.tiles.split, part.tiles.coarse] : [part.tiles.coarse]);
  const setsOf = (part) => (part ? countries.sets.filter((set) => set.country === part.key) : []);
  const partCount = pieces.reduce((sum, { part }) => sum + setsOf(part).length * (part && part.isFine ? 2 : 1), 0) + pieces.reduce((sum, { part }) => sum + (part ? groupsOf(part) : []).reduce((parts, group) => parts + group.parts.length, 0), 0) + countries.links.length;
  let done = 0;
  const step = () => reportProgress(++done / partCount);
  await Promise.all(pieces.map(async (piece) => {
    const { part } = piece;
    if (!part) return;
    let tiles;
    if (part.isFine && isPacked(part.tiles.coarse)) {
      tiles = await loadPackedTiles(part.tiles.coarse, part.tiles.split, step);
      if (setsOf(part).length) piece.groups = groupsOfMixed(tiles);
    } else if (part.isFine) {
      const [split, coarse] = await Promise.all([loadFinerGroup(part.tiles.split, step), loadFinerGroup(part.tiles.coarse, step)]);
      leaveOutSplit(coarse, split);
      tiles = mergeInTreeOrder([split, coarse]);
      if (setsOf(part).length) piece.groups = { split, coarse };
    } else tiles = await loadFinerGroup(part.tiles.coarse, step);
    piece.tiles = tiles; piece.stationOffset = part.offset;
    reportProgress(done / partCount, part.key);                    // this country is there
  }));
  const count = pieces.reduce((sum, piece) => sum + piece.tiles.count, 0);
  const joined = { count, homeCount: pieces[0].tiles.count, resolution: home.resolution, resolutions: home.resolutions, tileSet: home.tileSet, homeAccess: home.homeAccess || new Map(), mixedNumbers: home.mixedNumbers, mixedCount: home.mixedCount,
    high: new Uint32Array(count), low: new Uint32Array(count), latitudeE7: new Int32Array(count), longitudeE7: new Int32Array(count), population: new Uint32Array(count), accessOffsets: new Uint32Array(count + 1) };
  let first = 0;
  for (const piece of pieces) { piece.first = first; for (const name of ["high", "low", "latitudeE7", "longitudeE7", "population"]) joined[name].set(piece.tiles[name], first); first += piece.tiles.count; }
  // The tile numbers in the order of their ids. In every piece the coarse tiles come first, then the fine ones, each in tree order.
  // Countries lie side by side, so long runs of one piece follow each other; each is found by halving and copied at once.
  const resolutionOf = (tile) => (joined.high[tile] >>> 20) & 0xF, before = (one, other) => joined.high[one] < joined.high[other] || (joined.high[one] === joined.high[other] && joined.low[one] < joined.low[other]);
  const waiting = pieces.map((piece) => {
    const numbers = new Uint32Array(piece.tiles.count);
    let position = 0;
    for (const wanted of home.resolutions.slice().reverse()) for (let tile = piece.first; tile < piece.first + piece.tiles.count; tile++) if (resolutionOf(tile) === wanted) numbers[position++] = tile;
    if (position !== numbers.length) throw new Error("The tiles of a country do not fit those of Germany");
    return { numbers, at: 0 };
  }).filter((list) => list.numbers.length);
  const sorted = new Uint32Array(count);
  for (let position = 0; waiting.length;) {
    waiting.sort((one, other) => (before(one.numbers[one.at], other.numbers[other.at]) ? -1 : 1));
    const [list, next] = waiting;
    let end = list.numbers.length;
    if (next) {                                                     // up to the first tile that comes after the next piece's: steps that double, then halving
      const limit = next.numbers[next.at];
      let known = list.at, reach = 1;
      while (known + reach < end && before(list.numbers[known + reach], limit)) { known += reach; reach *= 2; }
      end = Math.min(end, known + reach);
      while (end - known > 1) { const middle = (known + end) >> 1; if (before(list.numbers[middle], limit)) known = middle; else end = middle; }
    }
    sorted.set(list.numbers.subarray(list.at, end), position); position += end - list.at; list.at = end;
    if (end === list.numbers.length) waiting.shift();
  }
  joined.sortedNumbers = sorted;
  if (home.isFine) { joined.isFine = new Uint8Array(count); for (let tile = 0; tile < count; tile++) joined.isFine[tile] = resolutionOf(tile) === home.resolution ? 1 : 0; }
  // What the links add: tile -> [station, seconds, ...].
  const added = new Map();
  let entryCount = pieces.reduce((sum, piece) => sum + piece.tiles.accessOffsets[piece.tiles.count] - piece.tiles.accessOffsets[0], 0);
  const hasAlready = (tile) => pieces.some((piece) => piece.isJoined && tile >= piece.first && tile < piece.first + piece.tiles.count);
  for (const link of countries.links) {
    const container = readContainerDirectory(await fetchDataFile(link.tiles.file)), [low, high, offsets, codes, seconds] = await Promise.all(["h3_low", "h3_high", "access_offsets", "access_stations", "access_seconds"].map((name) => unpackStream(container, name)));
    for (let index = 0; index < high.length; index++) {
      const tile = findIdentifier(joined, high[index], low[index]);
      if (tile < 0 || hasAlready(tile)) continue;                                              // a tile of the other size than the one in use
      if (!added.has(tile)) added.set(tile, []);
      for (let entry = offsets[index]; entry < offsets[index + 1]; entry++) { added.get(tile).push([stationOfLink(link, canonical, codes[entry]), seconds[entry]]); entryCount++; }
    }
    step();
  }
  // The walks from a country's tiles to the stops of its additional sets, by the number of the tile in the country's own files.
  for (const { part, groups, first: firstTile, tiles: ownTiles } of pieces) for (const set of setsOf(part)) for (const size of part.isFine ? ["split", "coarse"] : ["coarse"]) {
    const [numbers, offsets, stations, seconds] = await ofFeed(set, fetchDataFile(set.walks[size].file).then(readContainerDirectory).then((container) => Promise.all(["tiles", "access_offsets", "access_stations", "access_seconds"].map((name) => unpackStream(container, name)))));
    if (numbers.length && numbers[numbers.length - 1] >= (groups ? groups[size] : ownTiles).count) await ofFeed(set, Promise.reject(new Error("its walks do not fit the tiles")));
    for (let index = 0; index < numbers.length; index++) {
      const tile = groups ? findIdentifier(joined, groups[size].high[numbers[index]], groups[size].low[numbers[index]]) : firstTile + numbers[index];
      if (tile < 0) continue;                                                                  // a large tile that is there as small ones
      if (!added.has(tile)) added.set(tile, []);
      for (let entry = offsets[index]; entry < offsets[index + 1]; entry++) { added.get(tile).push([canonical[set.offset + stations[entry]], seconds[entry]]); entryCount++; }
    }
    step();
  }
  joined.accessStations = new Int32Array(entryCount); joined.accessSeconds = new Uint16Array(entryCount);
  let at = 0;
  for (const { tiles, first: firstTile, stationOffset, isJoined } of pieces) for (let tile = 0; tile < tiles.count; tile++) {
    joined.accessOffsets[firstTile + tile] = at;
    const from = tiles.accessOffsets[tile], to = tiles.accessOffsets[tile + 1], more = added.get(firstTile + tile);
    if (!more) { for (let entry = from; entry < to; entry++, at++) { joined.accessStations[at] = isJoined || stationOffset < 0 ? tiles.accessStations[entry] : canonical[stationOffset + tiles.accessStations[entry]]; joined.accessSeconds[at] = tiles.accessSeconds[entry]; } continue; }
    if (stationOffset < 0) joined.homeAccess.set(tile, { stations: tiles.accessStations.slice(from, to), seconds: tiles.accessSeconds.slice(from, to) });
    // The nearest station stays first: it gives the tile its name.
    for (let entry = from; entry < to; entry++) more.push([stationOffset < 0 ? tiles.accessStations[entry] : canonical[stationOffset + tiles.accessStations[entry]], tiles.accessSeconds[entry]]);
    more.sort((one, other) => one[1] - other[1]);
    for (const [station, walk] of more) { joined.accessStations[at] = station; joined.accessSeconds[at++] = walk; }
  }
  joined.accessOffsets[count] = at;
  joined.levels = buildLevels(joined);
  return joined;
}

// One level per resolution from the tiles' own down to the coarsest. Level 0 is the tiles themselves. For a coarser level,
// firstTile[i] .. firstTile[i + 1] - 1 are the tiles inside hexagon i.
function buildLevels(tiles) {
  const levels = [{ resolution: tiles.resolution, count: tiles.count, high: tiles.high, low: tiles.low, latitudeE7: tiles.latitudeE7, longitudeE7: tiles.longitudeE7,
    population: tiles.population, firstTile: null, boundaries: new Map(), sortedNumbers: tiles.sortedNumbers || null }];
  for (let resolution = TILE_RESOLUTION - 1; resolution >= TILE_RESOLUTION; resolution--) {
    const highs = [], lows = [], firstTiles = [];
    let lastHigh = -1, lastLow = -1;
    for (let tile = 0; tile < tiles.count; tile++) {
      const [high, low] = parentIdentifier(tiles.high[tile], tiles.low[tile], resolution);
      if (high !== lastHigh || low !== lastLow) { highs.push(high); lows.push(low); firstTiles.push(tile); lastHigh = high; lastLow = low; }
    }
    firstTiles.push(tiles.count);
    const count = highs.length, level = { resolution, count, high: Uint32Array.from(highs), low: Uint32Array.from(lows), firstTile: Uint32Array.from(firstTiles),
      latitudeE7: new Int32Array(count), longitudeE7: new Int32Array(count), population: new Float64Array(count), boundaries: new Map() };
    for (let index = 0; index < count; index++) {
      const [latitude, longitude] = h3.cellToLatLng([level.low[index], level.high[index]]);
      level.latitudeE7[index] = Math.round(latitude * 1e7); level.longitudeE7[index] = Math.round(longitude * 1e7);
      let residents = 0;
      for (let tile = level.firstTile[index]; tile < level.firstTile[index + 1]; tile++) residents += tiles.population[tile];
      level.population[index] = residents;
    }
    levels.push(level);
  }
  return levels;
}

// The tile that contains a point, or -1 if the point is not in Germany.
export function tileAt(tiles, latitude, longitude) {
  for (const resolution of tiles.resolutions) {                                   // more than one in the mixed tile set: the fine first
    const identifier = h3.latLngToCell(latitude, longitude, resolution), tile = findIdentifier(tiles.levels[0], parseInt(identifier.slice(0, -8), 16), parseInt(identifier.slice(-8), 16));
    if (tile >= 0) return tile;
  }
  return -1;
}
// The hexagon of a level that contains a point, or -1.
export function hexagonAt(level, latitude, longitude) {
  const identifier = h3.latLngToCell(latitude, longitude, level.resolution);
  return findIdentifier(level, parseInt(identifier.slice(0, -8), 16), parseInt(identifier.slice(-8), 16));
}
export const tileIdentifierText = (tiles, tile) => tiles.high[tile].toString(16) + tiles.low[tile].toString(16).padStart(8, "0");
export function tileOfIdentifierText(tiles, text) {
  if (typeof text !== "string" || !/^[0-9a-f]{15,16}$/.test(text)) return -1;
  return findIdentifier(tiles.levels[0], parseInt(text.slice(0, -8), 16), parseInt(text.slice(-8), 16));
}

// The outline of a hexagon as a closed ring of [longitude, latitude].
export const outlineOf = (level, index) => h3.cellToBoundary([level.low[index], level.high[index]], true);
// The corners of a hexagon for drawing: longitude and Mercator height (see mercatorHeight) in turn, kept for the next time.
export const mercatorHeight = (latitude) => Math.log(Math.tan(Math.PI / 4 + latitude * Math.PI / 360));
export function cornersOf(level, index) {
  let corners = level.boundaries.get(index);
  if (!corners) {
    const ring = h3.cellToBoundary([level.low[index], level.high[index]]);     // [latitude, longitude], not closed
    corners = new Float64Array(2 * ring.length);
    for (let corner = 0; corner < ring.length; corner++) { corners[2 * corner] = ring[corner][1]; corners[2 * corner + 1] = mercatorHeight(ring[corner][0]); }
    if (level.boundaries.size > 300000) level.boundaries.clear();
    level.boundaries.set(index, corners);
  }
  return corners;
}
// The tile of a point as the mixed tile set would have it, for the coarse set: the fine tile around a point is not always
// a child of the coarse tile around it (hexagons of two sizes do not nest exactly). Where the fine tile exists in the
// mixed set, its parent is the place's coarse tile, so that a list of places means the same tiles in both sets.
export function tileAtAsInMixedSet(tiles, latitude, longitude) {
  if (tiles.tileSet === "coarse" && tiles.splitFromResidents !== undefined) {
    const parent = h3.cellToParent(h3.latLngToCell(latitude, longitude, TILE_RESOLUTION + 1), TILE_RESOLUTION), tile = findIdentifier(tiles.levels[0], parseInt(parent.slice(0, -8), 16), parseInt(parent.slice(-8), 16));
    if (tile >= 0 && tiles.population[tile] >= tiles.splitFromResidents) return tile;
  }
  return tileAt(tiles, latitude, longitude);
}
// In the mixed tile set: the corners of the tile of today around a fine tile, as cornersOf gives them.
const parentBoundariesOf = new WeakMap();        // per tiles object, as the numbers of the tiles change with it
export function parentCornersOf(tiles, tile) {
  let parentBoundaries = parentBoundariesOf.get(tiles);
  if (!parentBoundaries) parentBoundariesOf.set(tiles, parentBoundaries = new Map());
  let corners = parentBoundaries.get(tile);
  if (!corners) {
    const [high, low] = parentIdentifier(tiles.high[tile], tiles.low[tile], TILE_RESOLUTION), ring = h3.cellToBoundary([low, high]);
    corners = new Float64Array(2 * ring.length);
    for (let corner = 0; corner < ring.length; corner++) { corners[2 * corner] = ring[corner][1]; corners[2 * corner + 1] = mercatorHeight(ring[corner][0]); }
    if (parentBoundaries.size > 100000) parentBoundaries.clear();
    parentBoundaries.set(tile, corners);
  }
  return corners;
}

// The tiles whose centres lie in the box.
export function tilesInBox(tiles, west, south, east, north) {
  const westE7 = west * 1e7, eastE7 = east * 1e7, southE7 = south * 1e7, northE7 = north * 1e7, latitudes = tiles.latitudeE7, longitudes = tiles.longitudeE7, found = [];
  for (let tile = 0; tile < tiles.count; tile++) if (latitudes[tile] >= southE7 && latitudes[tile] <= northE7 && longitudes[tile] >= westE7 && longitudes[tile] <= eastE7) found.push(tile);
  return found;
}
// The Mercator height of every tile's centre, for painting the tiles as squares.
export function tileHeights(tiles) {
  if (!tiles.heights) { tiles.heights = new Float32Array(tiles.count); for (let tile = 0; tile < tiles.count; tile++) tiles.heights[tile] = mercatorHeight(tiles.latitudeE7[tile] / 1e7); }
  return tiles.heights;
}
