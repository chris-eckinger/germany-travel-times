// "walks:" in front of a file: its tile step is evaluate_walks (engine/walks.c), with the walks kept in the engine.
// Times several WebAssembly builds of the engine on the same data, taking turns, and compares their results.
//   node trials/search/bench_wasm.mjs INPUT_FOLDER KIND(weekday) ROUNDS TILE,TILE engine.wasm [engine.wasm ...]
import fs from "node:fs";
import { createHash } from "node:crypto";
const [folder, kind, rounds, placesText, ...files] = process.argv.slice(2), places = placesText.split(",").map(Number), DAY = 86400, NEVER = 0x3fffffff, STEP = 16384;
const DAYS = { weekday: ["weekday", "weekday", "weekday"], friday: ["weekday", "friday", "saturday"], saturday: ["friday", "saturday", "sunday"], sunday: ["saturday", "sunday", "weekday"] }[kind];
const read = (name) => {
  const bytes = fs.readFileSync(`${folder}/${name}.bin`), streams = {};
  for (let at = 64; at < 64 + 40 * bytes.readUInt32LE(12); at += 40) { const size = bytes[at + 24], count = bytes.readUInt32LE(at + 28), offset = bytes.byteOffset + bytes.readUInt32LE(at + 32); streams[bytes.toString("latin1", at, at + 24).replace(/\0.*/, "")] = { size, count, bytes: count ? new Uint8Array(bytes.buffer, offset, size * count) : new Uint8Array(0) }; }
  return streams;
};
const numbers = ({ size, count, bytes }) => (size === 4 ? new Int32Array(bytes.buffer, bytes.byteOffset, count) : size === 2 ? new Uint16Array(bytes.buffer, bytes.byteOffset, count) : bytes);
const paths = read("footpaths"), stations = read("stations"), tiles = read("tiles"), [latitude, longitude, offsets, access, seconds] = ["latitude_e7", "longitude_e7", "access_offsets", "access_stations", "access_seconds"].map((name) => numbers(tiles[name]));
const engines = [];
for (const named of files) {
  const usesWalks = named.startsWith("walks:"), file = named.replace(/^walks:/, "");
  const engine = (await WebAssembly.instantiate(fs.readFileSync(file), {})).instance.exports, put = (stream) => { const at = engine.allocate(Math.max(4, stream ? stream.bytes.length : 0)) >>> 0; if (!at) throw new Error("no memory"); if (stream) new Uint8Array(engine.memory.buffer, at, stream.bytes.length).set(stream.bytes); return at; };
  const wide = (stream) => { const values = Int32Array.from(numbers(stream)); return put({ bytes: new Uint8Array(values.buffer) }); };
  engine.set_stations(paths.footpath_offsets.count - 1, put(paths.footpath_offsets), put(paths.footpath_targets), wide(paths.footpath_seconds));
  engine.set_change_times(put(stations.change_row), stations.change_rows.count / 4, put(stations.change_rows));
  const tables = {}, part = [[DAY, 262144], [0, 2 * DAY], [0, DAY]];
  DAYS.forEach((name, day) => { if (tables[name] !== undefined) return; const once = DAYS.filter((other) => other === name).length === 1, streams = read(name), table = engine.begin_table(streams.trip_hops.count, streams.hop_flags.count);
    const pointers = ["trip_first_station", "trip_start_time", "trip_hops", "trip_mode", "hop_arrival_station", "hop_ride", "hop_dwell", "hop_flags"].map((stream) => put(streams[stream])), pair = (hop, value) => [streams[hop].count, put(streams[hop]), put(streams[value])];
    const kept = engine.finish_table(table, ...pointers, ...pair("mismatch_hop", "mismatch_station"), ...pair("long_ride_hop", "long_ride_seconds"), ...pair("long_dwell_hop", "long_dwell_seconds"), once ? part[day][0] : 0, once ? part[day][1] : 262144); if (kept < 0) throw new Error("finish_table " + kept); tables[name] = table; });
  engine.choose_days(...DAYS.map((name) => tables[name]));
  let most = 4096; for (let first = 0; first < latitude.length; first += STEP) most = Math.max(most, offsets[Math.min(first + STEP, latitude.length)] - offsets[first]);
  engines.push({ usesWalks, file: (usesWalks ? "walks:" : "") + file.split("/").pop(), engine, room: { offsets: engine.allocate(4 * STEP + 4) >>> 0, stations: engine.allocate(4 * most) >>> 0, seconds: engine.allocate(4 * most) >>> 0, direct: engine.allocate(4 * STEP) >>> 0, minutes: engine.allocate(48 * STEP) >>> 0 }, times: {} });
}
for (const { engine, room, usesWalks } of engines) if (usesWalks) {
  if (engine.begin_walks(latitude.length, access.length) < 0) throw new Error("begin_walks");
  for (let from = 0; from < latitude.length; from += STEP) {
    const count = Math.min(STEP, latitude.length - from), entry = offsets[from], entries = offsets[from + count] - entry, buffer = engine.memory.buffer;
    new Int32Array(buffer, room.offsets, count + 1).set(offsets.subarray(from, from + count + 1).map((value) => value - entry)); new Int32Array(buffer, room.stations, entries).set(access.subarray(entry, entry + entries)); new Int32Array(buffer, room.seconds, entries).set(seconds.subarray(entry, entry + entries));
    if (engine.add_walks(count, room.offsets, room.stations, room.seconds) < 0) throw new Error("add_walks");
  }
}
const metres = (a, b, c, d) => { const x = Math.sin((c - a) / 2), y = Math.sin((d - b) / 2); return 12742017.6 * Math.asin(Math.sqrt(x * x + Math.cos(a) * Math.cos(c) * y * y)); }, radians = Math.PI / 180e7;
for (const place of places) {
  const walk = Int32Array.from(latitude, (value, tile) => { const s = Math.ceil(metres(latitude[place] * radians, longitude[place] * radians, value * radians, longitude[tile] * radians) * 1.33 / (4.8 / 3.6)); return s < DAY ? s : NEVER; });
  for (let round = 0; round < rounds; round++) for (const direction of [0, 1]) for (const one of round % 2 ? [...engines].reverse() : engines) {
    const { engine, room, times, usesWalks } = one, first = offsets[place], length = offsets[place + 1] - first;
    new Int32Array(engine.memory.buffer, room.stations, length).set(access.subarray(first, first + length)); new Int32Array(engine.memory.buffer, room.seconds, length).set(seconds.subarray(first, first + length));
    const started = performance.now(); if (engine.scan(direction, length, room.stations, room.seconds, 1) < 0) throw new Error("scan"); const search = performance.now() - started;
    let evaluate = 0; const hash = createHash("sha256");
    for (let from = 0; from < latitude.length; from += STEP) {
      const count = Math.min(STEP, latitude.length - from), entry = offsets[from], entries = offsets[from + count] - entry, buffer = engine.memory.buffer;
      new Int32Array(buffer, room.offsets, count + 1).set(offsets.subarray(from, from + count + 1).map((value) => value - entry)); new Int32Array(buffer, room.stations, entries).set(access.subarray(entry, entry + entries)); new Int32Array(buffer, room.seconds, entries).set(seconds.subarray(entry, entry + entries)); new Int32Array(buffer, room.direct, count).set(walk.subarray(from, from + count));
      const begun = performance.now(); if (usesWalks) { if (engine.evaluate_walks(count, 0, from, room.direct, room.minutes) < 0) throw new Error("evaluate_walks"); } else engine.evaluate_tiles(count, room.offsets, room.stations, room.seconds, room.direct, 0, room.minutes); evaluate += performance.now() - begun;
      hash.update(new Uint8Array(engine.memory.buffer, room.minutes, 48 * count));
    }
    const key = `${direction ? "from" : "to  "} ${place}`; (times[key] ||= []).push([search, evaluate, hash.digest("hex").slice(0, 12)]);
  }
}
const show = (values) => { const sorted = values.map((value) => value / 1000).sort((a, b) => a - b); return `${sorted[sorted.length >> 1].toFixed(2)} (${sorted[0].toFixed(2)}-${sorted.at(-1).toFixed(2)})`; };
for (const key of Object.keys(engines[0].times)) for (const { file, times } of engines) console.log(key.padEnd(14), file.padEnd(26), "search", show(times[key].map((t) => t[0])), " tiles", show(times[key].map((t) => t[1])), "", [...new Set(times[key].map((t) => t[2]))].join("/"));
