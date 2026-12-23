// The step from stations to tiles in WebAssembly, as web/worker.js does it: today's way (copy the walks in, evaluate_tiles) and
// the new one (walks kept in the engine, evaluate_walks). Compares every value and gives the times.
// With RECOUNT_EVERY=499 every 499th tile is also counted out second by second from the search's pairs, sharing no code with either step.
// Usage: node trials/tile-step/in_wasm.mjs FOLDER PLACE[,PLACE] [ROUNDS] [ENGINE.wasm]     FOLDER: stations, footpaths, weekday and mixed tiles as *.raw.bin
import fs from "node:fs";
import path from "node:path";
import { projectFolder, NEVER, DAY_SECONDS, CLOCK_LIMIT, arrivalOfPair, takenOff } from "../../checks/engine_host.mjs";
import { readContainer } from "../../checks/real_data.mjs";

const [folder, placesText, roundsText = "5", engineFile = path.join(projectFolder, "engine/engine.wasm")] = process.argv.slice(2), rounds = Number(roundsText);
const engine = (await WebAssembly.instantiate(fs.readFileSync(engineFile), {})).instance.exports;
const read = (name) => readContainer(path.join(folder, name + ".raw.bin")).streams;
const into = (array, Type = array.constructor) => { const pointer = engine.allocate(Math.max(1, array.length * Type.BYTES_PER_ELEMENT)); new Type(engine.memory.buffer, pointer, array.length).set(array); return pointer; };
const footpaths = read("footpaths"), stations = read("stations"), tiles = read("mixed"), day = read(fs.existsSync(path.join(folder, "weekday.raw.bin")) ? "weekday" : "service-day-weekday");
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
for (const place of placesText.split(",").map(Number)) for (const direction of [1, 0]) {
  const from = tiles.access_offsets[place], entries = tiles.access_offsets[place + 1] - from;
  new Int32Array(engine.memory.buffer, room.placeStations, entries).set(tiles.access_stations.subarray(from, from + entries)); new Int32Array(engine.memory.buffer, room.placeSeconds, entries).set(tiles.access_seconds.subarray(from, from + entries));
  started = performance.now(); check(engine.scan(direction, entries, room.placeStations, room.placeSeconds, 1)); const search = performance.now() - started;
  const results = {}, whole = { old: [], new: [] }, inside = { old: [], new: [] };
  for (let round = 0; round < rounds; round++) for (const way of engine.evaluate_walks ? ["old", "new"] : ["old"]) {
    const minutes = new Uint16Array(count * HOURS); let within = 0; started = performance.now();
    for (let first = 0; first < count; first += STEP) {
      const tileCount = Math.min(STEP, count - first); if (way === "old") copyIn(first, tileCount); fillDirect(place, first, tileCount, way === "new");
      const before = performance.now();
      if (way === "old") engine.evaluate_tiles(tileCount, room.offsets, room.stations, room.seconds, room.direct, 0, room.minutes); else check(engine.evaluate_walks(tileCount, 0, first, room.direct, room.minutes));
      within += performance.now() - before; minutes.set(new Uint16Array(engine.memory.buffer, room.minutes, tileCount * HOURS), first * HOURS);
    }
    whole[way].push(performance.now() - started); inside[way].push(within); results[way] = minutes;
  }
  let different = 0; if (results.new) for (let index = 0; index < results.old.length; index++) if (results.old[index] !== results.new[index]) different++;
  console.log(`${direction ? "from" : "to  "} ${place}: search ${search.toFixed(0)} ms; tile step before ${show(whole.old)}, engine alone ${show(inside.old)}` + (results.new ? `; now ${show(whole.new)}, engine alone ${show(inside.new)}; ${(median(whole.old) / median(whole.new)).toFixed(1)} times as fast; different values ${different}` : ""));
  const every = Number(process.env.RECOUNT_EVERY || 0);
  if (every && results.new) {
    let values = 0, wrong = 0, carried = 0; const arrival = new Int32Array(DAY_SECONDS);
    for (let tile = 0; tile < count; tile += every) {
      arrival.fill(NEVER); fillDirect(place, tile, 1, false); const limit = Math.min(new Int32Array(engine.memory.buffer, room.direct, 1)[0], DAY_SECONDS);
      for (let entry = tiles.access_offsets[tile]; entry < tiles.access_offsets[tile + 1]; entry++) {
        const station = tiles.access_stations[entry], walk = tiles.access_seconds[entry], pairCount = engine.profile_length(station); if (!pairCount) continue;
        const pairs = new Int32Array(engine.memory.buffer, engine.profile_data(station), 2 * pairCount);
        for (let index = 0; index < pairCount; index++) {
          const leave = pairs[2 * index], packed = pairs[2 * index + 1], through = direction ? -arrivalOfPair(packed) : leave - walk + takenOff(packed), there = direction ? -leave - takenOff(packed) + walk : arrivalOfPair(packed);
          for (let second = Math.min(through, DAY_SECONDS - 1); second >= 0 && there < arrival[second]; second--) arrival[second] = there;
        }
      }
      for (let hour = 0; hour < HOURS; hour++) {
        let sum = 0; for (let second = hour * 3600; second < (hour + 1) * 3600; second++) sum += Math.min(arrival[second] - second, limit);
        const expected = Math.floor((Math.floor(sum / 3600) + 30) / 60); values++; if (expected < Math.floor((limit + 30) / 60)) carried++; if (expected !== results.new[tile * HOURS + hour]) wrong++;
      }
    }
    console.log(`     recount second by second: ${values} values, ${carried} of them with a train or bus, ${wrong} different`);
  }
}
