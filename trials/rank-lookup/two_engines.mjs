// Two builds of the engine, taking turns on the same searches: the step from stations to tiles, every value compared.
// Usage: node two_engines.mjs FOLDER PLACE,PLACE|random:COUNT ROUNDS FIRST.wasm SECOND.wasm [EVERY]   (EVERY: only every so many-th tile)
import fs from "node:fs";
import path from "node:path";
import { NEVER, DAY_SECONDS, CLOCK_LIMIT } from "../../checks/engine_host.mjs";
import { readContainer } from "../../checks/real_data.mjs";
const [folder, placesText, roundsText, ...rest] = process.argv.slice(2), rounds = Number(roundsText), every = Number(rest[2] || 1);
const read = (name) => readContainer(path.join(folder, name + ".raw.bin")).streams;
const footpaths = read("footpaths"), stations = read("stations"), tiles = read("mixed"), day = read("weekday");
const total = tiles.latitude_e7.length, STEP = 16384, chosen = Int32Array.from({ length: Math.ceil(total / every) }, (_, index) => index * every), count = chosen.length;
const check = (result) => { if (result < 0) throw new Error("the engine refused: " + result); return result; };
async function start(file) {
  const engine = (await WebAssembly.instantiate(fs.readFileSync(file), {})).instance.exports;
  const into = (array, Type = array.constructor) => { const pointer = engine.allocate(Math.max(1, array.length * Type.BYTES_PER_ELEMENT)); new Type(engine.memory.buffer, pointer, array.length).set(array); return pointer; };
  check(engine.set_stations(footpaths.footpath_offsets.length - 1, into(footpaths.footpath_offsets), into(footpaths.footpath_targets), into(footpaths.footpath_seconds, Int32Array)));
  check(engine.set_change_times(into(stations.change_row), stations.change_rows.length / 4, into(stations.change_rows)));
  let most = 0; for (let first = 0; first < total; first += STEP) most = Math.max(most, tiles.access_offsets[Math.min(first + STEP, total)] - tiles.access_offsets[first]);
  const room = { a: engine.allocate(16384), b: engine.allocate(16384), offsets: engine.allocate(4 * STEP + 4), direct: engine.allocate(4 * STEP), numbers: engine.allocate(4 * STEP), minutes: engine.allocate(48 * STEP), stations: engine.allocate(4 * most), seconds: engine.allocate(4 * most) };
  const table = check(engine.begin_table(day.trip_hops.length, day.hop_flags.length)), lists = (a, b) => [day[a].length, into(day[a]), into(day[b])];
  check(engine.finish_table(table, ...["trip_first_station", "trip_start_time", "trip_hops", "trip_mode", "hop_arrival_station", "hop_ride", "hop_dwell", "hop_flags"].map((name) => into(day[name])), ...lists("mismatch_hop", "mismatch_station"), ...lists("long_ride_hop", "long_ride_seconds"), ...lists("long_dwell_hop", "long_dwell_seconds"), 0, CLOCK_LIMIT));
  check(engine.choose_days(table, table, table));
  check(engine.begin_walks(total, tiles.access_stations.length));
  for (let first = 0; first < total; first += STEP) {
    const n = Math.min(STEP, total - first), from = tiles.access_offsets[first], entries = tiles.access_offsets[first + n] - from, offsets = new Int32Array(engine.memory.buffer, room.offsets, n + 1);
    for (let index = 0; index <= n; index++) offsets[index] = tiles.access_offsets[first + index] - from;
    new Int32Array(engine.memory.buffer, room.stations, entries).set(tiles.access_stations.subarray(from, from + entries)); new Int32Array(engine.memory.buffer, room.seconds, entries).set(tiles.access_seconds.subarray(from, from + entries));
    check(engine.add_walks(n, room.offsets, room.stations, room.seconds));
  }
  return { engine, room };
}
const both = [await start(rest[0]), await start(rest[1])];
const rad = Math.PI / 180e7, median = (list) => [...list].sort((a, b) => a - b)[list.length >> 1], show = (list) => `${median(list).toFixed(0)} (${Math.min(...list).toFixed(0)}-${Math.max(...list).toFixed(0)})`;
let seed = 7; const random = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const places = placesText.startsWith("random:") ? Array.from({ length: Number(placesText.slice(7)) }, () => { let p; do p = Math.floor(random() * total); while (tiles.access_offsets[p] === tiles.access_offsets[p + 1]); return p; }) : placesText.split(",").map(Number);
let values = 0, differentInAll = 0; const factors = { 0: [], 1: [] };
for (const place of places) {
  const direct = new Int32Array(count), A = tiles.latitude_e7[place] * rad, B = tiles.longitude_e7[place] * rad;
  for (let index = 0; index < count; index++) { const tile = chosen[index], a = tiles.latitude_e7[tile] * rad, s = Math.sin((a - A) / 2), t = Math.sin((tiles.longitude_e7[tile] * rad - B) / 2), seconds = Math.ceil(2 * 6371008.8 * Math.asin(Math.sqrt(s * s + Math.cos(A) * Math.cos(a) * t * t)) * 1.33 / (4.8 / 3.6)); direct[index] = seconds < DAY_SECONDS ? seconds : NEVER; }
  for (const direction of [1, 0]) {
    const from = tiles.access_offsets[place], entries = tiles.access_offsets[place + 1] - from, times = [[], []], results = [new Uint16Array(24 * count), new Uint16Array(24 * count)];
    for (const { engine, room } of both) { new Int32Array(engine.memory.buffer, room.a, entries).set(tiles.access_stations.subarray(from, from + entries)); new Int32Array(engine.memory.buffer, room.b, entries).set(tiles.access_seconds.subarray(from, from + entries)); check(engine.scan(direction, entries, room.a, room.b, 1)); }
    const before = both[1].engine.count_of ? [0, 1, 2].map((w) => both[1].engine.count_of(w)) : null;
    for (let round = 0; round < rounds; round++) for (const which of round & 1 ? [1, 0] : [0, 1]) {
      const { engine, room } = both[which]; let within = 0;
      for (let first = 0; first < count; first += STEP) {
        const n = Math.min(STEP, count - first); new Int32Array(engine.memory.buffer, room.direct, n).set(direct.subarray(first, first + n)); if (every > 1) new Int32Array(engine.memory.buffer, room.numbers, n).set(chosen.subarray(first, first + n));
        const started = performance.now(); check(engine.evaluate_walks(n, every > 1 ? room.numbers : 0, first, room.direct, room.minutes)); within += performance.now() - started;
        results[which].set(new Uint16Array(engine.memory.buffer, room.minutes, 24 * n), 24 * first);
      }
      times[which].push(within);
    }
    let different = 0; for (let index = 0; index < results[0].length; index++) if (results[0][index] !== results[1][index]) different++;
    values += results[0].length; differentInAll += different; factors[direction].push(median(times[0]) / median(times[1]));
    const counts = before ? [0, 1, 2].map((w) => ((both[1].engine.count_of(w) - before[w]) / rounds / count * 100).toFixed(1) + "%") : [];
    console.log(`${direction ? "from" : "to  "} ${place}: ${show(times[0])} -> ${show(times[1])} ms, ${factors[direction].at(-1).toFixed(2)} times as fast; different ${different}; 16 bits / 32 bits / with limit ${counts.join(" / ")}`);
  }
}
console.log(`${path.basename(folder)}: ${values} values, ${differentInAll} different; from ${median(factors[1]).toFixed(2)}, to ${median(factors[0]).toFixed(2)} (middle)`);
