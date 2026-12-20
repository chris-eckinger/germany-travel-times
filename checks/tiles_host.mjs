// Shared by checks/same_as_before.mjs and checks/search_timing.mjs: the tiles of Germany as plain number lists, and one
// calculation done the way web/worker.js does it (the search, then the exact rule for every tile in steps).
import fs from "node:fs";
import path from "node:path";
import { NEVER, DAY_SECONDS, projectFolder } from "./engine_host.mjs";
import { readContainer } from "./real_data.mjs";

const EARTH_RADIUS_METRES = 6371008.8, WALKING_KILOMETRES_PER_HOUR = 4.8, DIRECT_WALK_DETOUR_FACTOR = 1.33;   // as web/settings.js
export const TILES_PER_STEP = 16384, HOURS = 24;

// { count, latitudeE7, longitudeE7, accessOffsets, accessStations, accessSeconds } for all tile parts of the walking folder.
export function readTiles(folder = path.join(projectFolder, "data/walking/germany")) {
  const manifest = JSON.parse(fs.readFileSync(path.join(folder, "manifest.json"), "utf8"));
  const parts = manifest.tile_parts.map((part) => readContainer(path.join(folder, part.native.file)).streams);
  const count = parts.reduce((sum, part) => sum + part.latitude_e7.length, 0), entries = parts.reduce((sum, part) => sum + part.access_stations.length, 0);
  const tiles = { count, latitudeE7: new Int32Array(count), longitudeE7: new Int32Array(count), accessOffsets: new Int32Array(count + 1), accessStations: new Int32Array(entries), accessSeconds: new Int32Array(entries) };
  let tile = 0, entry = 0;
  for (const part of parts) {
    tiles.latitudeE7.set(part.latitude_e7, tile); tiles.longitudeE7.set(part.longitude_e7, tile);
    for (let index = 0; index < part.latitude_e7.length; index++) tiles.accessOffsets[tile + index] = entry + part.access_offsets[index];
    tiles.accessStations.set(part.access_stations, entry); tiles.accessSeconds.set(part.access_seconds, entry);
    tile += part.latitude_e7.length; entry += part.access_stations.length;
  }
  tiles.accessOffsets[count] = entry;
  return tiles;
}
const haversineMetres = (latitudeA, longitudeA, latitudeB, longitudeB) => {
  const sineLatitude = Math.sin((latitudeB - latitudeA) / 2), sineLongitude = Math.sin((longitudeB - longitudeA) / 2);
  return 2 * EARTH_RADIUS_METRES * Math.asin(Math.sqrt(sineLatitude * sineLatitude + Math.cos(latitudeA) * Math.cos(latitudeB) * sineLongitude * sineLongitude));
};
export function tileNearest(tiles, latitude, longitude) {
  const toRadians = Math.PI / 180; let nearest = 0, best = Infinity;
  for (let tile = 0; tile < tiles.count; tile++) {
    const metres = haversineMetres(latitude * toRadians, longitude * toRadians, tiles.latitudeE7[tile] / 1e7 * toRadians, tiles.longitudeE7[tile] / 1e7 * toRadians);
    if (metres < best) { best = metres; nearest = tile; }
  }
  return nearest;
}

// Takes the room one calculation needs inside the engine (before the first search, as the engine asks).
export function reserveRoom(engine, tiles) {
  let mostEntries = 0;
  for (let first = 0; first < tiles.count; first += TILES_PER_STEP) mostEntries = Math.max(mostEntries, tiles.accessOffsets[Math.min(first + TILES_PER_STEP, tiles.count)] - tiles.accessOffsets[first]);
  const room = { placeStations: engine.allocate(4 * 4096), placeSeconds: engine.allocate(4 * 4096), offsets: engine.allocate(4 * (TILES_PER_STEP + 1)), directWalk: engine.allocate(4 * TILES_PER_STEP),
    minutes: engine.allocate(2 * HOURS * TILES_PER_STEP), stations: engine.allocate(4 * mostEntries), seconds: engine.allocate(4 * mostEntries) };
  if (!room.seconds) throw new Error("The engine has no memory left");
  return room;
}

// One calculation. direction: "to" or "from". Returns { minutes (24 per tile), searchSeconds, tilesSeconds, evaluateSeconds }.
// evaluateSeconds is the time inside evaluate_tiles alone; tilesSeconds also holds the copying and the direct walks, as on the site.
export function calculate(engine, room, tiles, placeTile, direction) {
  const searchStarted = performance.now();
  const firstEntry = tiles.accessOffsets[placeTile], entryCount = tiles.accessOffsets[placeTile + 1] - firstEntry;
  new Int32Array(engine.memory.buffer, room.placeStations, entryCount).set(tiles.accessStations.subarray(firstEntry, firstEntry + entryCount));
  new Int32Array(engine.memory.buffer, room.placeSeconds, entryCount).set(tiles.accessSeconds.subarray(firstEntry, firstEntry + entryCount));
  const scanned = engine.scan(direction === "from" ? 1 : 0, entryCount, room.placeStations, room.placeSeconds, 1);
  if (scanned < 0) throw new Error("scan failed: " + scanned);
  const searchSeconds = (performance.now() - searchStarted) / 1000;

  const tilesStarted = performance.now(), minutes = new Uint16Array(tiles.count * HOURS);
  const toRadians = Math.PI / 180e7, metresPerSecond = WALKING_KILOMETRES_PER_HOUR / 3.6;
  const placeLatitude = tiles.latitudeE7[placeTile] * toRadians, placeLongitude = tiles.longitudeE7[placeTile] * toRadians;
  let evaluateSeconds = 0;
  for (let first = 0; first < tiles.count; first += TILES_PER_STEP) {
    const count = Math.min(TILES_PER_STEP, tiles.count - first), firstAccess = tiles.accessOffsets[first], accessCount = tiles.accessOffsets[first + count] - firstAccess;
    const offsets = new Int32Array(engine.memory.buffer, room.offsets, count + 1);
    for (let index = 0; index <= count; index++) offsets[index] = tiles.accessOffsets[first + index] - firstAccess;
    new Int32Array(engine.memory.buffer, room.stations, accessCount).set(tiles.accessStations.subarray(firstAccess, firstAccess + accessCount));
    new Int32Array(engine.memory.buffer, room.seconds, accessCount).set(tiles.accessSeconds.subarray(firstAccess, firstAccess + accessCount));
    const directWalk = new Int32Array(engine.memory.buffer, room.directWalk, count);
    for (let index = 0; index < count; index++) {
      const metres = haversineMetres(placeLatitude, placeLongitude, tiles.latitudeE7[first + index] * toRadians, tiles.longitudeE7[first + index] * toRadians);
      const seconds = Math.ceil(metres * DIRECT_WALK_DETOUR_FACTOR / metresPerSecond);
      directWalk[index] = seconds < DAY_SECONDS ? seconds : NEVER;
    }
    const evaluateStarted = performance.now();
    engine.evaluate_tiles(count, room.offsets, room.stations, room.seconds, room.directWalk, 0, room.minutes);
    evaluateSeconds += (performance.now() - evaluateStarted) / 1000;
    minutes.set(new Uint16Array(engine.memory.buffer, room.minutes, count * HOURS), first * HOURS);
  }
  return { minutes, searchSeconds, tilesSeconds: (performance.now() - tilesStarted) / 1000, evaluateSeconds };
}
