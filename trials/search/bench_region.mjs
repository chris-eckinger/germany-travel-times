// Several places in one search inside one region of the network, as the regions design needs it: a cut-out of the timetable, with
// the values at the stations just outside taken from full searches. Compares the time and every tile value of the region.
//   node trials/search/bench_region.mjs INPUT_FOLDER ROUNDS south,west,north,east PLACES engine_batch.wasm ...      (weekday; PLACES: tiles, or listNUMBER:spread / listNUMBER:near)
import fs from "node:fs";
const [folder, rounds, box, wanted, ...files] = process.argv.slice(2), [south, west, north, east] = box.split(",").map((value) => value * 1e7), NEVER = 0x3fffffff, PLACES = 16;
const read = (name) => {
  const bytes = fs.readFileSync(`${folder}/${name}.bin`), streams = {};
  for (let at = 64; at < 64 + 40 * bytes.readUInt32LE(12); at += 40) { const size = bytes[at + 24], count = bytes.readUInt32LE(at + 28), offset = bytes.byteOffset + bytes.readUInt32LE(at + 32); streams[bytes.toString("latin1", at, at + 24).replace(/\0.*/, "")] = !count ? new Int32Array(0) : size === 4 ? new Int32Array(bytes.buffer, offset, count) : size === 2 ? new Uint16Array(bytes.buffer, offset, count) : new Uint8Array(bytes.buffer, offset, count); }
  return streams;
};
const paths = read("footpaths"), changes = read("stations"), day = read("weekday"), tiles = read("tiles"), stationCount = paths.footpath_offsets.length - 1;
async function open(file, { offsets, targets, seconds, rows, trips }) {
  const engine = (await WebAssembly.instantiate(fs.readFileSync(file), {})).instance.exports, take = (bytes) => { const at = engine.allocate(Math.max(4, bytes)) >>> 0; if (!at) throw new Error("no memory"); return at; };
  const put = (values) => { const at = take(values.byteLength); new values.constructor(engine.memory.buffer, at, values.length).set(values); return at; };
  engine.set_stations(offsets.length - 1, put(offsets), put(targets), put(Int32Array.from(seconds))); engine.set_change_times(put(rows), changes.change_rows.length / 4, put(changes.change_rows));
  const table = engine.begin_table(trips.trip_hops.length, trips.hop_ride.length), mark = take(4);
  const kept = engine.finish_table(table, ...["trip_first_station", "trip_start_time", "trip_hops", "trip_mode", "hop_arrival_station", "hop_ride", "hop_dwell", "hop_flags"].map((name) => put(trips[name])), 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 262144); if (kept < 0) throw new Error("finish_table " + kept);
  engine.release_from(mark); if (engine.choose_days(table, table, table) < 0) throw new Error("choose_days");
  return { engine, take, put, file: file.split("/").pop(), columns: engine.places_at_once() };
}
// Where a station is: at the tile that is nearest on foot.
const near = new Uint16Array(stationCount).fill(65535), at = new Int32Array(stationCount).fill(-1);
for (let tile = 0; tile < tiles.latitude_e7.length; tile++) for (let entry = tiles.access_offsets[tile]; entry < tiles.access_offsets[tile + 1]; entry++) { const station = tiles.access_stations[entry]; if (tiles.access_seconds[entry] < near[station]) { near[station] = tiles.access_seconds[entry]; at[station] = tile; } }
const isInBox = (tile) => tile >= 0 && tiles.latitude_e7[tile] >= south && tiles.latitude_e7[tile] < north && tiles.longitude_e7[tile] >= west && tiles.longitude_e7[tile] < east, inside = Uint8Array.from(at, (tile) => (isInBox(tile) ? 1 : 0));
// The region's trips: every unbroken stretch of rides with at least one end inside. Its stations: those inside and the ends outside.
const cut = { trip_first_station: [], trip_start_time: [], trip_hops: [], trip_mode: [], hop_arrival_station: [], hop_ride: [], hop_dwell: [], hop_flags: [] }, number = new Int32Array(stationCount).fill(-1), originals = [], outside = [];
const numberOf = (station) => { if (number[station] < 0) { number[station] = originals.length; originals.push(station); if (!inside[station]) outside.push(station); } return number[station]; };
for (let station = 0; station < stationCount; station++) if (inside[station]) numberOf(station);
for (let trip = 0, hop = 0; trip < day.trip_hops.length; trip++) {
  let clock = day.trip_start_time[trip], station = day.trip_first_station[trip], isOpen = false;
  for (let step = 0; step < day.trip_hops[trip]; step++, hop++) {
    if (step) clock += day.hop_dwell[hop];
    const next = day.hop_arrival_station[hop];
    if (inside[station] || inside[next]) {
      if (!isOpen) { cut.trip_first_station.push(numberOf(station)); cut.trip_start_time.push(clock); cut.trip_hops.push(0); cut.trip_mode.push(day.trip_mode[trip]); }
      cut.hop_dwell.push(isOpen ? day.hop_dwell[hop] : 0); isOpen = true; cut.trip_hops[cut.trip_hops.length - 1]++;
      cut.hop_arrival_station.push(numberOf(next)); cut.hop_ride.push(day.hop_ride[hop]); cut.hop_flags.push(day.hop_flags[hop]);
    } else isOpen = false;
    clock += day.hop_ride[hop]; station = next;
  }
}
const offsets = [0], targets = [], seconds = [];
for (const station of originals) { if (inside[station]) for (let path = paths.footpath_offsets[station]; path < paths.footpath_offsets[station + 1]; path++) if (inside[paths.footpath_targets[path]]) { targets.push(number[paths.footpath_targets[path]]); seconds.push(paths.footpath_seconds[path]); } offsets.push(targets.length); }
const region = { offsets: Int32Array.from(offsets), targets: Int32Array.from(targets), seconds, rows: Uint8Array.from(originals, (station) => changes.change_row[station]), trips: Object.fromEntries(Object.entries(cut).map(([name, values]) => [name, day[name].constructor.from(values)])) };
const regionTiles = []; for (let tile = 0; tile < tiles.latitude_e7.length; tile++) if (isInBox(tile)) regionTiles.push(tile);
const tileOffsets = [0], tileStations = [], tileSeconds = [];
for (const tile of regionTiles) { for (let entry = tiles.access_offsets[tile]; entry < tiles.access_offsets[tile + 1]; entry++) if (inside[tiles.access_stations[entry]]) { tileStations.push(number[tiles.access_stations[entry]]); tileSeconds.push(tiles.access_seconds[entry]); } tileOffsets.push(tileStations.length); }
console.log(`region: ${originals.length} stations, ${outside.length} of them just outside; ${cut.hop_ride.length} rides a day; ${regionTiles.length} tiles`);

let places = wanted.split(",").map(Number); const list = /^list(\d+):(spread|near)$/.exec(wanted);
if (list) {
  const all = JSON.parse(fs.readFileSync(folder + "/places.json", "utf8")).lists[list[1]].tiles.filter((tile) => tile >= 0), far = (a, b) => Math.hypot(tiles.latitude_e7[a] - tiles.latitude_e7[b], 0.63 * (tiles.longitude_e7[a] - tiles.longitude_e7[b]));
  if (list[2] === "spread") places = Array.from({ length: PLACES }, (_, index) => all[Math.floor(index * all.length / PLACES)]);
  else { let best = Infinity; for (const middle of all) { const group = [...all].sort((a, b) => far(a, middle) - far(b, middle)).slice(0, PLACES), size = far(group.at(-1), middle); if (size < best) { best = size; places = group; } } }
  console.log("places", places.map((tile) => `${(tiles.latitude_e7[tile] / 1e7).toFixed(1)}/${(tiles.longitude_e7[tile] / 1e7).toFixed(1)}`).join(" "));
}
// What reaches the region from outside, per place and direction, by a search in the whole timetable.
const given = [[], []];
{
  const { engine, take } = await open(files[0], { offsets: paths.footpath_offsets, targets: paths.footpath_targets, seconds: paths.footpath_seconds, rows: changes.change_row, trips: day }), room = [take(16384), take(16384), take(16)];
  for (const direction of [0, 1]) for (const place of places) {
    const from = tiles.access_offsets[place], count = tiles.access_offsets[place + 1] - from;
    new Int32Array(engine.memory.buffer, room[0], count).set(tiles.access_stations.subarray(from, from + count)); new Int32Array(engine.memory.buffer, room[1], count).set(tiles.access_seconds.subarray(from, from + count));
    if (engine.scan(direction, count, room[0], room[1], 1) < 0) throw new Error("scan");
    const values = [[], [], []];
    for (const station of outside) { const length = engine.profile_length(station), pairs = length ? new Int32Array(engine.memory.buffer, engine.profile_data(station), 2 * length) : []; for (let pair = 0; pair < length; pair++) { values[0].push(number[station]); values[1].push(pairs[2 * pair] + (123 - (pairs[2 * pair + 1] & 127)) * 15); values[2].push(pairs[2 * pair + 1] >> 7); } }
    given[direction].push(values);
  }
}
const access = places.map((place) => { const lists = [[], []]; for (let entry = tiles.access_offsets[place]; entry < tiles.access_offsets[place + 1]; entry++) if (inside[tiles.access_stations[entry]]) { lists[0].push(number[tiles.access_stations[entry]]); lists[1].push(tiles.access_seconds[entry]); } return lists; });
const join = (lists) => { const starts = [0], whole = lists[0].map((_, part) => lists.flatMap((one) => one[part])); for (const one of lists) starts.push(starts.at(-1) + one[0].length); return [starts, ...whole]; };
console.log(`values from outside per place: to ${Math.round(given[0].reduce((sum, one) => sum + one[0].length, 0) / places.length)}, from ${Math.round(given[1].reduce((sum, one) => sum + one[0].length, 0) / places.length)}`);
const rivals = [], most = 4 * places.length * Math.max(...given.flat().map((one) => one[0].length), 1);
for (const [index, file] of [files[0], ...files].entries()) {
  const one = await open(file, region); one.isSingle = index === 0; one.name = one.isSingle ? "one by one" : one.columns + " at once"; one.times = [[], []]; one.tiles = [[], []]; one.rows = [0, 0];
  one.room = [16384, 65536, 65536, 16384, most, most, most].map(one.take); one.tileRoom = [Int32Array.from(tileOffsets), Int32Array.from(tileStations), Int32Array.from(tileSeconds), new Int32Array(regionTiles.length).fill(NEVER), new Uint16Array(24 * regionTiles.length)].map(one.put); rivals.push(one);
}
const wrong = [0, 0]; let compared = 0;
for (const direction of [0, 1]) {
  const truth = [];
  for (let round = 0; round < Number(rounds); round++) for (const one of round % 2 ? [...rivals].reverse() : rivals) {
    const { engine, room, tileRoom } = one, fill = (at, values) => new Int32Array(engine.memory.buffer, at, values.length).set(values); let search = 0, evaluate = 0;
    const finish = (place) => { const begun = performance.now(); engine.evaluate_tiles(regionTiles.length, ...tileRoom.slice(0, 4), 0, tileRoom[4]); evaluate += performance.now() - begun; if (round) return; const minutes = new Uint16Array(engine.memory.buffer, tileRoom[4], 24 * regionTiles.length); one.tiles[direction][place] = minutes.slice(); };
    if (one.isSingle) for (let place = 0; place < places.length; place++) {
      const values = given[direction][place]; fill(room[1], access[place][0]); fill(room[2], access[place][1]); values.forEach((part, index) => fill(room[4 + index], part));
      const begun = performance.now(); if (engine.scan_seeded(direction, access[place][0].length, room[1], room[2], values[0].length, room[4], room[5], room[6]) < 0) throw new Error("scan_seeded"); search += performance.now() - begun; finish(place);
    } else for (let first = 0; first < places.length; first += one.columns) {
      const group = Array.from({ length: one.columns }, (_, index) => Math.min(first + index, places.length - 1));
      join(group.map((place) => access[place])).forEach((part, index) => fill(room[index], part)); join(group.map((place) => given[direction][place])).forEach((part, index) => fill(room[3 + index], part));
      let begun = performance.now(); engine.seed_places(...room.slice(3)); if (engine.scan_places(direction, ...room.slice(0, 3)) < 0) throw new Error("scan_places"); search += performance.now() - begun;
      for (let index = 0; index < one.columns && first + index < places.length; index++) { begun = performance.now(); if (engine.take_place(index, direction) < 0) throw new Error("take_place"); search += performance.now() - begun; finish(first + index); }
    }
    one.times[direction].push([search, evaluate]);
  }
  for (const one of rivals.slice(1)) for (let place = 0; place < places.length; place++) { const mine = one.tiles[direction][place], other = rivals[0].tiles[direction][place]; compared += mine.length; for (let value = 0; value < mine.length; value++) if (mine[value] !== other[value]) wrong[direction]++; }
}
const show = (values) => { const sorted = [...values].sort((a, b) => a - b); return `${sorted[sorted.length >> 1].toFixed(0)} (${sorted[0].toFixed(0)}-${sorted.at(-1).toFixed(0)})`; };
console.log(`${places.length} places, milliseconds for all of them together, middle (smallest-largest) of ${rounds}`);
for (const direction of [0, 1]) for (const { name, times, engine } of rivals) console.log(direction ? "from" : "to  ", name.padEnd(12), "search", show(times[direction].map((time) => time[0])).padEnd(20), "tiles", show(times[direction].map((time) => time[1])).padEnd(20), `memory ${Math.round(engine.memory.buffer.byteLength / 1048576)} MB`);
let reached = 0; for (const minutes of rivals[0].tiles.flat()) for (const value of minutes) if (value < 1440) reached++;
console.log(`${compared} tile values compared, different: to ${wrong[0]}, from ${wrong[1]}; ${(100 * reached / (rivals[0].tiles.flat().length * 24 * regionTiles.length)).toFixed(0)}% of the values are below 24 hours`);
