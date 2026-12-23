// Shared by the checks: reads the data files, starts the WebAssembly engine and hands the data to it.
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

export const projectFolder = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const NEVER = 0x3fffffff, DAY_SECONDS = 86400, CLOCK_LIMIT = 262144;
// A pair of a profile as the engine keeps it (engine.c: Pair): its second number holds the arrival and what was taken off the first for the change.
export const arrivalOfPair = (packed) => packed >> 7, takenOff = (packed) => (123 - (packed & 127)) * 15;
export const TO_PLACE = 0, FROM_PLACE = 1;
const ARRAY_TYPES = { "<i4": Int32Array, "<u2": Uint16Array, "<u1": Uint8Array, "|u1": Uint8Array, "<f4": Float32Array };

// The starter's data files: streams as base64 text of deflate-compressed numbers inside JSON.
function unpackStarterStreams(packageObject) {
  const arrays = {};
  for (const [name, stream] of Object.entries(packageObject.streams)) {
    const bytes = zlib.inflateSync(Buffer.from(stream.deflate_base64, "base64"));
    const array = new ARRAY_TYPES[stream.type](bytes.buffer, bytes.byteOffset, bytes.byteLength / ARRAY_TYPES[stream.type].BYTES_PER_ELEMENT);
    if (array.length !== stream.count) throw new Error(`Stream ${name} has ${array.length} values, expected ${stream.count}`);
    arrays[name] = array;
  }
  return arrays;
}
// Returns { day: streams of the weekday, stations: { count, xy, footpath_offsets, footpath_targets, footpath_seconds }, named }.
export function readStarterData() {
  const siteFolder = path.join(projectFolder, "starter", "site");
  const day = unpackStarterStreams(JSON.parse(fs.readFileSync(path.join(siteFolder, "timetable-weekday.json"), "utf8")));
  const stationsFile = JSON.parse(fs.readFileSync(path.join(siteFolder, "stations.json"), "utf8"));
  const stationStreams = unpackStarterStreams(stationsFile);
  return { day, named: stationsFile.named, stations: { count: stationsFile.stations, xy: stationStreams.station_xy,
    footpath_offsets: stationStreams.footpath_offsets, footpath_targets: stationStreams.footpath_targets, footpath_seconds: stationStreams.footpath_seconds } };
}

function copyIn(engine, array) {
  const pointer = engine.allocate(Math.max(array.byteLength, 1));
  if (!pointer) throw new Error("The engine has no memory left");
  new array.constructor(engine.memory.buffer, pointer, array.length).set(array);
  return pointer;
}

// Starts an engine and gives it the footpaths. Returns an object with the engine's functions and helpers around them.
// engineFile: another build of the engine than engine/engine.wasm (checks/same_as_before.mjs compares two builds).
export async function startEngine(stations, accessCapacity = 65536, engineFile = path.join(projectFolder, "engine", "engine.wasm")) {
  const wasmBytes = fs.readFileSync(engineFile);
  const engine = (await WebAssembly.instantiate(wasmBytes, {})).instance.exports;
  const pointers = [stations.footpath_offsets, stations.footpath_targets, stations.footpath_seconds].map((array) => copyIn(engine, array));
  const accessStationsPointer = engine.allocate(4 * accessCapacity), accessSecondsPointer = engine.allocate(4 * accessCapacity);
  if (engine.set_stations(stations.count, ...pointers) !== 0) throw new Error("set_stations failed");
  if (stations.change_row && engine.set_change_times && engine.set_change_times(copyIn(engine, stations.change_row), stations.change_rows.length / 4, copyIn(engine, stations.change_rows)) !== 0) throw new Error("set_change_times failed");

  // Loads the hops of one service day that leave from earliestDeparture on and before departureLimit. Returns the table number.
  function loadTable(day, earliestDeparture = 0, departureLimit = CLOCK_LIMIT) {
    const table = engine.begin_table(day.trip_hops.length, day.hop_arrival_station.length);
    if (table < 0) throw new Error("begin_table failed: " + table);
    const mismatchCount = day.mismatch_hop ? day.mismatch_hop.length : 0;
    const names = ["trip_first_station", "trip_start_time", "trip_hops", ...(engine.set_change_times ? ["trip_mode"] : []), "hop_arrival_station", "hop_ride", "hop_dwell", "hop_flags"];   // an engine from before the change times has no kinds of vehicle
    const streamPointers = names.map((name) => copyIn(engine, day[name] || new Uint8Array(day.trip_hops.length)));
    const mismatchPointers = [day.mismatch_hop || new Int32Array(0), day.mismatch_station || new Int32Array(0)].map((array) => copyIn(engine, array));
    const longNames = ["long_ride_hop", "long_ride_seconds", "long_dwell_hop", "long_dwell_seconds"];
    const longPointers = longNames.map((name) => copyIn(engine, day[name] || new Int32Array(0)));
    const longRides = day.long_ride_hop ? day.long_ride_hop.length : 0, longDwells = day.long_dwell_hop ? day.long_dwell_hop.length : 0;
    const kept = engine.finish_table(table, ...streamPointers, mismatchCount, ...mismatchPointers, longRides, longPointers[0], longPointers[1], longDwells, longPointers[2], longPointers[3], earliestDeparture, departureLimit);
    if (kept < 0) throw new Error("finish_table failed: " + kept);
    return table;
  }
  function chooseDays(yesterdayTable, todayTable, tomorrowTable) {
    if (engine.choose_days(yesterdayTable, todayTable, tomorrowTable) !== 0) throw new Error("choose_days failed");
  }
  // One calculation. access is a list of [station, walking seconds]. Returns the number of stations in the place's list.
  function scan(direction, access, extendByFootpaths) {
    if (access.length > accessCapacity) throw new Error("access list too long");
    const stationsView = new Int32Array(engine.memory.buffer, accessStationsPointer, access.length), secondsView = new Int32Array(engine.memory.buffer, accessSecondsPointer, access.length);
    access.forEach(([station, seconds], index) => { stationsView[index] = station; secondsView[index] = seconds; });
    const result = engine.scan(direction, access.length, accessStationsPointer, accessSecondsPointer, extendByFootpaths ? 1 : 0);
    if (result < 0) throw new Error("scan failed: " + result);
    return result;
  }
  const hourly = () => new Uint16Array(engine.memory.buffer, engine.hourly(), stations.count * 24);

  // Door-to-door hourly values for tiles after a scan. tiles: list of { access: [[station, seconds], ...], directWalkSeconds }.
  // method: 0 = exact rule, 1 = shortcut. Returns 24 values per tile. The room for the tiles is taken once and reused.
  let tileRoom = null;
  // Takes the room for tiles. Call it before the first scan, so that the room does not sit in the middle of the profile memory.
  function reserveTileRoom(tileCount, entryCount) {
    const room = { tiles: tileCount, entries: entryCount };
    room.offsets = engine.allocate(4 * (room.tiles + 1)); room.direct = engine.allocate(4 * room.tiles); room.minutes = engine.allocate(48 * room.tiles);
    room.stations = engine.allocate(4 * room.entries); room.seconds = engine.allocate(4 * room.entries);
    if (!room.seconds) throw new Error("The engine has no memory left");
    tileRoom = room;
  }
  function evaluateTiles(tiles, method) {
    const entries = tiles.reduce((sum, tile) => sum + tile.access.length, 0);
    if (!tileRoom || tileRoom.tiles < tiles.length || tileRoom.entries < entries) reserveTileRoom(Math.max(tiles.length, 1024), Math.max(entries, 16384));
    const memory = engine.memory.buffer;
    const offsets = new Int32Array(memory, tileRoom.offsets, tiles.length + 1), direct = new Int32Array(memory, tileRoom.direct, tiles.length);
    const accessStations = new Int32Array(memory, tileRoom.stations, entries), accessSeconds = new Int32Array(memory, tileRoom.seconds, entries);
    let entry = 0;
    tiles.forEach((tile, index) => {
      offsets[index] = entry; direct[index] = tile.directWalkSeconds;
      for (const [station, seconds] of tile.access) { accessStations[entry] = station; accessSeconds[entry] = seconds; entry++; }
    });
    offsets[tiles.length] = entry;
    engine.evaluate_tiles(tiles.length, tileRoom.offsets, tileRoom.stations, tileRoom.seconds, tileRoom.direct, method, tileRoom.minutes);
    return new Uint16Array(engine.memory.buffer, tileRoom.minutes, tiles.length * 24).slice();
  }
  return { engine, loadTable, chooseDays, scan, hourly, reserveTileRoom, evaluateTiles, memoryMegabytes: () => engine.memory_bytes() / 1048576 };
}

// A small random-number generator with a seed, so that every run of a check draws the same samples.
export function randomSource(seed) {
  let state = seed >>> 0;
  return () => { state = (state + 0x6D2B79F5) >>> 0; let value = state; value = Math.imul(value ^ (value >>> 15), value | 1); value ^= value + Math.imul(value ^ (value >>> 7), value | 61); return ((value ^ (value >>> 14)) >>> 0) / 4294967296; };
}
