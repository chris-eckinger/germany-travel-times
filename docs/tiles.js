// The tiles of Germany (H3 resolution 8) with their access lists and residents, and the coarser hexagons that summarise
// them when the map is zoomed out. Tiles are sorted by their H3 id, so the tiles inside one coarser hexagon lie next to
// each other, and a tile is found by its id with a binary search.
import { fetchDataFile, readContainerDirectory, unpackStream } from "./data.js?v=7915cb8ec0";
import { settings } from "./settings.js?v=7915cb8ec0";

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

function findIdentifier(level, high, low) {
  let first = 0, last = level.count - 1;
  while (first <= last) {
    const middle = (first + last) >> 1, middleHigh = level.high[middle], middleLow = level.low[middle];
    if (middleHigh === high && middleLow === low) return middle;
    if (middleHigh < high || (middleHigh === high && middleLow < low)) first = middle + 1; else last = middle - 1;
  }
  return -1;
}

// Downloads and unpacks the tile parts and the residents. Returns the tiles object used all over the page.
export async function loadTiles(manifest, reportProgress) {
  const count = manifest.tiles.count, entryCount = manifest.tiles.access_entries;
  const tiles = { count, resolution: TILE_RESOLUTION, high: new Uint32Array(count), low: new Uint32Array(count),
    latitudeE7: new Int32Array(count), longitudeE7: new Int32Array(count), population: null,
    accessOffsets: new Uint32Array(count + 1), accessStations: new Int32Array(entryCount), accessSeconds: new Uint16Array(entryCount) };
  let entriesBefore = 0, done = 0;
  const partCount = manifest.tiles.parts.length + 1;
  await Promise.all(manifest.tiles.parts.map((part) => fetchDataFile(part.file.file)));      // download side by side, unpack in order
  for (const part of manifest.tiles.parts) {
    const container = readContainerDirectory(await fetchDataFile(part.file.file)), first = part.first_tile;
    tiles.high.set(await unpackStream(container, "h3_high"), first);
    tiles.low.set(await unpackStream(container, "h3_low"), first);
    tiles.latitudeE7.set(await unpackStream(container, "latitude_e7"), first);
    tiles.longitudeE7.set(await unpackStream(container, "longitude_e7"), first);
    const offsets = await unpackStream(container, "access_offsets");
    for (let index = 0; index < part.tiles; index++) tiles.accessOffsets[first + index] = entriesBefore + offsets[index];
    tiles.accessStations.set(await unpackStream(container, "access_stations"), entriesBefore);
    tiles.accessSeconds.set(await unpackStream(container, "access_seconds"), entriesBefore);
    entriesBefore += offsets[part.tiles];
    reportProgress(++done / partCount);
  }
  tiles.accessOffsets[count] = entriesBefore;
  if (entriesBefore !== entryCount) throw new Error("The tile files do not fit the manifest");
  tiles.population = await unpackStream(readContainerDirectory(await fetchDataFile(manifest.tiles.population.file.file)), "population");
  if (tiles.population.length !== count) throw new Error("The population file does not fit the tiles");
  reportProgress(1);
  tiles.levels = buildLevels(tiles);
  return tiles;
}

// One level per resolution from the tiles' own down to the coarsest. Level 0 is the tiles themselves. For a coarser level,
// firstTile[i] .. firstTile[i + 1] - 1 are the tiles inside hexagon i.
function buildLevels(tiles) {
  const levels = [{ resolution: TILE_RESOLUTION, count: tiles.count, high: tiles.high, low: tiles.low, latitudeE7: tiles.latitudeE7, longitudeE7: tiles.longitudeE7,
    population: tiles.population, firstTile: null, boundaries: new Map() }];
  for (let resolution = TILE_RESOLUTION - 1; resolution >= settings.coarsestResolution; resolution--) {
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
  const identifier = h3.latLngToCell(latitude, longitude, TILE_RESOLUTION);
  return findIdentifier(tiles.levels[0], parseInt(identifier.slice(0, -8), 16), parseInt(identifier.slice(-8), 16));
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
    if (level.boundaries.size > 60000) level.boundaries.clear();
    level.boundaries.set(index, corners);
  }
  return corners;
}

// Chooses the finest level that puts at most the allowed number of hexagons into the box, and lists them.
export function hexagonsInBox(tiles, west, south, east, north) {
  const westE7 = west * 1e7, eastE7 = east * 1e7, southE7 = south * 1e7, northE7 = north * 1e7;
  for (const [number, level] of tiles.levels.entries()) {
    const found = [], latitudes = level.latitudeE7, longitudes = level.longitudeE7, isLast = number === tiles.levels.length - 1;
    for (let index = 0; index < level.count; index++) {
      if (latitudes[index] >= southE7 && latitudes[index] <= northE7 && longitudes[index] >= westE7 && longitudes[index] <= eastE7) {
        found.push(index);
        if (found.length > settings.largestHexagonCount && !isLast) break;
      }
    }
    if (found.length <= settings.largestHexagonCount || isLast) return { levelNumber: number, level, indices: found };
  }
  return null;
}
