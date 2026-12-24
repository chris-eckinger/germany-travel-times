// Search and tile step in the browser engine (in Node) for one choice of lists and one of footpaths; run once per choice and compare.
//   TILES=<name> FOOT=<name> node trials/walks/time_variants.mjs FOLDER PLACE[,PLACE] [ROUNDS] ENGINE.wasm
// FOLDER holds stations, weekday, <TILES> and <FOOT> as *.raw.bin. The engine must have evaluate_walks. One more round goes ahead and is not counted.
// Set up like trials/tile-step/in_wasm.mjs (branch claude/research-walks-tiles).
import fs from "node:fs";
import path from "node:path";
import { projectFolder, NEVER, DAY_SECONDS, CLOCK_LIMIT, arrivalOfPair, takenOff } from "../../checks/engine_host.mjs";
import { readContainer } from "../../checks/real_data.mjs";

const [folder, placesText, roundsText = "5", engineFile = path.join(projectFolder, "engine/engine.wasm")] = process.argv.slice(2), rounds = Number(roundsText);
const engine = (await WebAssembly.instantiate(fs.readFileSync(engineFile), {})).instance.exports;
const read = (name) => readContainer(path.join(folder, name + ".raw.bin")).streams;
const into = (array, Type = array.constructor) => { const pointer = engine.allocate(Math.max(1, array.length * Type.BYTES_PER_ELEMENT)); new Type(engine.memory.buffer, pointer, array.length).set(array); return pointer; };
const footpaths = read(process.env.FOOT), stations = read("stations"), tiles = read(process.env.TILES), day = read(fs.existsSync(path.join(folder, "weekday.raw.bin")) ? "weekday" : "service-day-weekday");
const stationCount = footpaths.footpath_offsets.length - 1, count = tiles.latitude_e7.length, STEP = 16384, HOURS = 24;
const check = (result) => { if (result < 0) throw new Error("the engine refused: " + result); return result; };
check(engine.set_stations(stationCount, into(footpaths.footpath_offsets), into(footpaths.footpath_targets), into(footpaths.footpath_seconds, Int32Array)));
check(engine.set_change_times(into(stations.change_row), stations.change_rows.length / 4, into(stations.change_rows)));
let mostEntries = 0; for (let first = 0; first < count; first += STEP) mostEntries = Math.max(mostEntries, tiles.access_offsets[Math.min(first + STEP, count)] - tiles.access_offsets[first]);
const room = { placeStations: engine.allocate(16384), placeSeconds: engine.allocate(16384), offsets: engine.allocate(4 * STEP + 4), direct: engine.allocate(4 * STEP), minutes: engine.allocate(48 * STEP), stations: engine.allocate(4 * mostEntries), seconds: engine.allocate(4 * mostEntries) };
const table = check(engine.begin_table(day.trip_hops.length, day.hop_flags.length));
const lists = (a, b) => [day[a].length, into(day[a]), into(day[b])];
check(engine.finish_table(table, ...["trip_first_station", "trip_start_time", "trip_hops", "trip_mode", "hop_arrival_station", "hop_ride", "hop_dwell", "hop_flags"].map((name) => into(day[name])),
  ...lists("mismatch_hop", "mismatch_station"), ...lists("long_ride_hop", "long_ride_seconds"), ...lists("long_dwell_hop", "long_dwell_seconds"), 0, CLOCK_LIMIT));
check(engine.choose_days(table, table, table));
const copyIn = (first, tileCount) => {
  const from = tiles.access_offsets[first], entries = tiles.access_offsets[first + tileCount] - from, offsets = new Int32Array(engine.memory.buffer, room.offsets, tileCount + 1);
  for (let index = 0; index <= tileCount; index++) offsets[index] = tiles.access_offsets[first + index] - from;
  new Int32Array(engine.memory.buffer, room.stations, entries).set(tiles.access_stations.subarray(from, from + entries)); new Int32Array(engine.memory.buffer, room.seconds, entries).set(tiles.access_seconds.subarray(from, from + entries));
};
let started = performance.now();
if (engine.begin_walks) { check(engine.begin_walks(count, tiles.access_stations.length)); for (let first = 0; first < count; first += STEP) { const tileCount = Math.min(STEP, count - first); copyIn(first, tileCount); check(engine.add_walks(tileCount, room.offsets, room.stations, room.seconds)); } }
console.log(`${count} tiles, walks packed in ${((performance.now() - started) / 1000).toFixed(2)} s`);

const toRadians = Math.PI / 180e7, RADIUS = 6371008.8, FACTOR = 1.33 / (4.8 / 3.6), median = (list) => [...list].sort((a, b) => a - b)[list.length >> 1], show = (list) => `${median(list).toFixed(0)} (${Math.min(...list).toFixed(0)}-${Math.max(...list).toFixed(0)})`;
// Walking seconds straight to the tiles. quick: a tile further away in north-south direction alone than a day's walk needs no trigonometry.
function fillDirect(place, first, tileCount, quick) {
  const direct = new Int32Array(engine.memory.buffer, room.direct, tileCount), latitudeE7 = tiles.latitude_e7, longitudeE7 = tiles.longitude_e7;
  const latitudeA = latitudeE7[place] * toRadians, longitudeA = longitudeE7[place] * toRadians, cosineA = Math.cos(latitudeA), farE7 = quick ? DAY_SECONDS / FACTOR / RADIUS / toRadians + 1000 : Infinity;
  for (let index = 0; index < tileCount; index++) {
    const north = latitudeE7[first + index] - latitudeE7[place];
    if (north > farE7 || north < -farE7) { direct[index] = NEVER; continue; }
    const latitude = latitudeE7[first + index] * toRadians, sineLatitude = Math.sin((latitude - latitudeA) / 2), sineLongitude = Math.sin((longitudeE7[first + index] * toRadians - longitudeA) / 2);
    const seconds = Math.ceil(2 * RADIUS * Math.asin(Math.sqrt(sineLatitude * sineLatitude + cosineA * Math.cos(latitude) * sineLongitude * sineLongitude)) * 1.33 / (4.8 / 3.6));
    direct[index] = seconds < DAY_SECONDS ? seconds : NEVER;
  }
}
const med = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];
const S = {}, T = {}; let warm = false;
for (let round = 0; round <= rounds; round++) for (const place of placesText.split(",").map(Number)) for (const direction of [1, 0]) {
  const from = tiles.access_offsets[place], entries = tiles.access_offsets[place + 1] - from, key = place + (direction ? " from" : " to");
  new Int32Array(engine.memory.buffer, room.placeStations, entries).set(tiles.access_stations.subarray(from, from + entries)); new Int32Array(engine.memory.buffer, room.placeSeconds, entries).set(tiles.access_seconds.subarray(from, from + entries));
  let t = performance.now(); check(engine.scan(direction, entries, room.placeStations, room.placeSeconds, 1)); const a = performance.now() - t; t = performance.now();
  for (let first = 0; first < count; first += STEP) { const tileCount = Math.min(STEP, count - first); fillDirect(place, first, tileCount, true); check(engine.evaluate_walks(tileCount, 0, first, room.direct, room.minutes)); }
  const b = performance.now() - t; if (round) { (S[key] ??= []).push(a); (T[key] ??= []).push(b); }
}
console.log(JSON.stringify({ tiles: process.env.TILES, foot: process.env.FOOT, search: Object.fromEntries(Object.entries(S).map(([k, l]) => [k, l.map(Math.round)])), step: Object.fromEntries(Object.entries(T).map(([k, l]) => [k, l.map(Math.round)])) }));
