// The search for the hours that count (leaving 6:00 to 20:00) from only the rides that can matter: from 6:00 to a cut late in the evening or the next day.
//   node --max-old-space-size=12000 bench.mjs INPUTS ENGINE.wasm KIND ROUNDS CUT,CUT TILE,TILE       INPUTS: trials/search/export_inputs.mjs (branch claude/research-search)
// CUT: hours, 28 = 4:00 of the next day. Compares with the whole search: seconds, and the hourly values from 6 to 19 h of every tile.
// "open": tiles for which the cut search itself knows that something is missing: leaving at 19:59:59 there is no arrival before the cut and no shorter walk.
// All other values must be equal: a trip that arrives before the cut cannot be beaten by a ride that leaves after it.
import fs from "node:fs";
const [folder, file, kind, rounds, cutText, placeText] = process.argv.slice(2), cuts = [0, ...cutText.split(",").map(Number)], places = placeText.split(",").map(Number), HOUR = 3600, DAY = 86400, END = 262144, NEVER = 0x3fffffff, STEP = 16384;
const DAYS = { weekday: ["weekday", "weekday", "weekday"], friday: ["weekday", "friday", "saturday"], saturday: ["friday", "saturday", "sunday"], sunday: ["saturday", "sunday", "weekday"] }[kind];
const read = (name) => { const bytes = fs.readFileSync(`${folder}/${name}.bin`), streams = {};
  for (let at = 64; at < 64 + 40 * bytes.readUInt32LE(12); at += 40) { const size = bytes[at + 24], count = bytes.readUInt32LE(at + 28), offset = bytes.byteOffset + bytes.readUInt32LE(at + 32); streams[bytes.toString("latin1", at, at + 24).replace(/\0.*/, "")] = { size, count, bytes: count ? new Uint8Array(bytes.buffer, offset, size * count) : new Uint8Array(0) }; } return streams; };
const numbers = ({ size, count, bytes }) => (size === 4 ? new Int32Array(bytes.buffer, bytes.byteOffset, count) : size === 2 ? new Uint16Array(bytes.buffer, bytes.byteOffset, count) : bytes);
const paths = read("footpaths"), stations = read("stations"), tiles = read("tiles"), [latitude, longitude, offsets, access, seconds] = ["latitude_e7", "longitude_e7", "access_offsets", "access_stations", "access_seconds"].map((name) => numbers(tiles[name])), N = latitude.length;
const streams = Object.fromEntries([...new Set(DAYS)].map((name) => [name, read(name)])), wasm = fs.readFileSync(file), engines = [];
let most = 4096; for (let first = 0; first < N; first += STEP) most = Math.max(most, offsets[Math.min(first + STEP, N)] - offsets[first]);
for (const cut of cuts) {
  const engine = (await WebAssembly.instantiate(wasm, {})).instance.exports, put = (stream) => { const at = engine.allocate(Math.max(4, stream.bytes.length)) >>> 0; if (!at) throw new Error("no memory"); new Uint8Array(engine.memory.buffer, at, stream.bytes.length).set(stream.bytes); return at; };
  engine.set_stations(paths.footpath_offsets.count - 1, put(paths.footpath_offsets), put(paths.footpath_targets), put({ bytes: new Uint8Array(Int32Array.from(numbers(paths.footpath_seconds)).buffer) }));
  engine.set_change_times(put(stations.change_row), stations.change_rows.count / 4, put(stations.change_rows));
  const parts = cut ? [[30 * HOUR, Math.min(END, (cut + 24) * HOUR)], [6 * HOUR, cut * HOUR], [0, Math.max(0, cut - 24) * HOUR]] : [[DAY, END], [0, 2 * DAY], [0, DAY]], tables = []; let rides = 0;
  DAYS.forEach((name, day) => { const alone = cut || DAYS.filter((other) => other === name).length === 1, before = DAYS.indexOf(name); if (!alone && before < day) { tables.push(tables[before]); return; }
    const s = streams[name], table = engine.begin_table(s.trip_hops.count, s.hop_flags.count), pointers = ["trip_first_station", "trip_start_time", "trip_hops", "trip_mode", "hop_arrival_station", "hop_ride", "hop_dwell", "hop_flags"].map((stream) => put(s[stream])), pair = (hop, value) => [s[hop].count, put(s[hop]), put(s[value])];
    const kept = engine.finish_table(table, ...pointers, ...pair("mismatch_hop", "mismatch_station"), ...pair("long_ride_hop", "long_ride_seconds"), ...pair("long_dwell_hop", "long_dwell_seconds"), ...(alone ? parts[day] : [0, END])); if (kept < 0) throw new Error("finish_table " + kept); rides += kept; tables.push(table); });
  if (engine.choose_days(...tables)) throw new Error("choose_days");
  engines.push({ cut, engine, rides, room: { offsets: engine.allocate(4 * STEP + 4) >>> 0, stations: engine.allocate(4 * most) >>> 0, seconds: engine.allocate(4 * most) >>> 0, direct: engine.allocate(4 * STEP) >>> 0, minutes: engine.allocate(48 * STEP) >>> 0 }, search: [[], []], step: [[], []], pairs: [0, 0], seen: [0, 1].map(() => ({ tiles: 0, values: 0, overall: 0, open: 0, hidden: 0, near: 0, nearEqual: 0 })) });
}
const radians = Math.PI / 180e7, truth = new Uint16Array(24 * N), found = new Uint16Array(24 * N);
for (const place of places) {
  const walk = Int32Array.from(latitude, (value, tile) => { const x = Math.sin((value - latitude[place]) * radians / 2), y = Math.sin((longitude[tile] - longitude[place]) * radians / 2), s = Math.ceil(12742017.6 * Math.asin(Math.sqrt(x * x + Math.cos(latitude[place] * radians) * Math.cos(value * radians) * y * y)) * 1.33 / (4.8 / 3.6)); return s < DAY ? s : NEVER; });
  const near = Uint8Array.from(latitude, (value, tile) => Math.hypot((value - latitude[place]) * 111.2e-7, (longitude[tile] - longitude[place]) * 111.2e-7 * Math.cos(value * radians)) < 100);      // within 100 km
  for (const direction of [0, 1]) for (let round = 0; round < rounds; round++) for (const one of engines) {
    const { engine, room, cut } = one, first = offsets[place], length = offsets[place + 1] - first, into = cut ? found : truth;
    new Int32Array(engine.memory.buffer, room.stations, length).set(access.subarray(first, first + length)); new Int32Array(engine.memory.buffer, room.seconds, length).set(seconds.subarray(first, first + length));
    let begun = performance.now(); if (engine.scan(direction, length, room.stations, room.seconds, 1) < 0) throw new Error("scan"); one.search[direction].push(performance.now() - begun); one.pairs[direction] = engine.profile_pairs();
    let spent = 0;
    for (let from = 0; from < N; from += STEP) {
      const count = Math.min(STEP, N - from), entry = offsets[from], entries = offsets[from + count] - entry, buffer = engine.memory.buffer;
      new Int32Array(buffer, room.offsets, count + 1).set(offsets.subarray(from, from + count + 1).map((value) => value - entry)); new Int32Array(buffer, room.stations, entries).set(access.subarray(entry, entry + entries)); new Int32Array(buffer, room.seconds, entries).set(seconds.subarray(entry, entry + entries)); new Int32Array(buffer, room.direct, count).set(walk.subarray(from, from + count));
      begun = performance.now(); engine.evaluate_tiles(count, room.offsets, room.stations, room.seconds, room.direct, 0, room.minutes); spent += performance.now() - begun;
      if (!round) into.set(new Uint16Array(engine.memory.buffer, room.minutes, 24 * count), 24 * from);
    }
    one.step[direction].push(spent);
    if (round || !cut) continue;
    const last = 20 * HOUR - 1, seen = one.seen[direction], known = new Map(), arrival = (station, moment) => engine.earliest_arrival(station, moment);
    for (let tile = 0; tile < N; tile++) {
      let differs = 0, a = 0, b = 0; for (let hour = 6; hour < 20; hour++) { const t = truth[24 * tile + hour], f = found[24 * tile + hour], weight = hour < 10 || hour > 15 ? 1.5 : 1; if (t !== f) differs++; a += weight * t; b += weight * f; }
      let open = false; if (differs || tile % 41 === 0) { let best = walk[tile] < NEVER ? last + walk[tile] : NEVER; for (let e = offsets[tile]; e < offsets[tile + 1]; e++) { const at = direction ? arrival(access[e], last) + seconds[e] : arrival(access[e], last + seconds[e]); if (at < best) best = at; } open = best > cut * HOUR; }
      seen.tiles++; if (near[tile]) { seen.near++; if (!differs) seen.nearEqual++; } if (!differs) seen.values++; else if (!open) seen.hidden++; if (Math.abs(a - b) / 18 < 1) seen.overall++; if (tile % 41 === 0 && open) seen.open++;
    }
  }
}
const middle = (list) => [...list].sort((a, b) => a - b)[list.length >> 1] / 1000;
console.log(kind, places.length, "places,", rounds, "rounds");
for (const direction of [0, 1]) for (const one of engines) { const s = one.seen[direction], part = (value) => (100 * value / s.tiles).toFixed(2) + "%";
  console.log(direction ? "from" : "to  ", (one.cut ? `6 to ${one.cut} h` : "whole").padEnd(10), `${(one.rides / 1e6).toFixed(1)} M rides, search ${middle(one.search[direction]).toFixed(2)} s, tiles ${middle(one.step[direction]).toFixed(2)} s, ${(one.pairs[direction] / 1e6).toFixed(1)} M pairs, memory ${(one.engine.memory.buffer.byteLength / 1048576).toFixed(0)} MB`, one.cut ? `| all 14 hours equal ${part(s.values)}, within 100 km ${(100 * s.nearEqual / s.near).toFixed(2)}%, average within a minute ${part(s.overall)}, known to be open ${part(41 * s.open)}, wrong without knowing ${s.hidden}` : ""); }
