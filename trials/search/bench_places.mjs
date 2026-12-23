// A list of places as the page calculates it: several engines side by side (one thread each), each taking the next piece of work when it is free.
// Compares one place at a time (engine.wasm) with several places in one search (engine_batch.wasm). Times are for search and tiles together.
//   node trials/search/bench_places.mjs INPUT_FOLDER KIND ROUNDS PLACES engines:file.wasm [engines:file.wasm ...]
import fs from "node:fs";
import { createHash } from "node:crypto";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
const DAY = 86400, NEVER = 0x3fffffff, STEP = 16384;
const numbers = ({ size, count, bytes }) => (size === 4 ? new Int32Array(bytes.buffer, bytes.byteOffset, count) : size === 2 ? new Uint16Array(bytes.buffer, bytes.byteOffset, count) : bytes);
const reader = (folder) => (name) => {
  const bytes = fs.readFileSync(`${folder}/${name}.bin`), streams = {};
  for (let at = 64; at < 64 + 40 * bytes.readUInt32LE(12); at += 40) { const size = bytes[at + 24], count = bytes.readUInt32LE(at + 28), offset = bytes.byteOffset + bytes.readUInt32LE(at + 32); streams[bytes.toString("latin1", at, at + 24).replace(/\0.*/, "")] = { size, count, bytes: count ? new Uint8Array(bytes.buffer, offset, size * count) : new Uint8Array(0) }; }
  return streams;
};
if (isMainThread) {
  const [folder, kind, rounds, placeCount, ...setups] = process.argv.slice(2), tileCount = reader(folder)("tiles").latitude_e7.count;
  // Places spread over the whole table of tiles, always the same ones.
  let seed = 12345; const places = Array.from({ length: Number(placeCount) }, () => (seed = (seed * 1103515245 + 12345) % 2147483648) % tileCount);
  const results = {};
  for (let round = 0; round < rounds; round++) for (const setup of round % 2 ? [...setups].reverse() : setups) {
    const [count, file] = setup.split(":"), workers = Array.from({ length: Number(count) }, () => new Worker(new URL(import.meta.url), { workerData: { folder, kind, file } }));
    const once = (worker) => new Promise((resolve, reject) => { worker.once("message", resolve); worker.once("error", reject); });
    const ready = await Promise.all(workers.map(once)), atOnce = ready[0].columns;
    for (const direction of [0, 1]) {
      const queue = []; for (let at = 0; at < places.length; at += atOnce) queue.push(places.slice(at, at + atOnce));
      const hashes = new Map(), firsts = [], started = performance.now(); let memory = 0, search = 0;
      await Promise.all(workers.map(async (worker) => { while (queue.length) { worker.postMessage({ direction, places: queue.shift() }); const answer = await once(worker); memory = Math.max(memory, answer.memory); search += answer.search; firsts.push(performance.now() - started); for (const [place, hash] of answer.hashes) hashes.set(place, hash); } }));
      const key = `${direction ? "from" : "to  "} ${setup.replace(/:.*\//, ":")}`, hash = createHash("sha256").update(places.map((place) => hashes.get(place)).join()).digest("hex").slice(0, 10);
      (results[key] ||= []).push({ seconds: (performance.now() - started) / 1000, first: firsts[0] / 1000, search: search / 1000 / places.length, memory: memory / 1048576, hash });
    }
    for (const worker of workers) await worker.terminate();
  }
  const show = (values) => { const sorted = [...values].sort((a, b) => a - b); return `${sorted[sorted.length >> 1].toFixed(1)} (${sorted[0].toFixed(1)}-${sorted.at(-1).toFixed(1)})`; };
  console.log(`${places.length} places, ${kind}, seconds: middle (smallest-largest) of ${rounds}`);
  for (const [key, runs] of Object.entries(results).sort()) console.log(key.padEnd(28), "all places", show(runs.map((run) => run.seconds)).padEnd(20), "first piece of work", show(runs.map((run) => run.first)).padEnd(18), "search per place", show(runs.map((run) => run.search)).padEnd(16), `MB per engine ${Math.max(...runs.map((run) => run.memory)).toFixed(0)}`, [...new Set(runs.map((run) => run.hash))].join("/"));
} else {
  const { folder, kind, file } = workerData, read = reader(folder), paths = read("footpaths"), stations = read("stations"), tiles = read("tiles");
  const DAYS = { weekday: ["weekday", "weekday", "weekday"], friday: ["weekday", "friday", "saturday"], saturday: ["friday", "saturday", "sunday"], sunday: ["saturday", "sunday", "weekday"] }[kind];
  const [latitude, longitude, offsets, access, seconds] = ["latitude_e7", "longitude_e7", "access_offsets", "access_stations", "access_seconds"].map((name) => numbers(tiles[name]));
  const engine = (await WebAssembly.instantiate(fs.readFileSync(file), {})).instance.exports, take = (bytes) => { const at = engine.allocate(Math.max(4, bytes)) >>> 0; if (!at) throw new Error("no memory"); return at; };
  const put = (stream) => { const at = take(stream.bytes.length); new Uint8Array(engine.memory.buffer, at, stream.bytes.length).set(stream.bytes); return at; };
  engine.set_stations(paths.footpath_offsets.count - 1, put(paths.footpath_offsets), put(paths.footpath_targets), put({ bytes: new Uint8Array(Int32Array.from(numbers(paths.footpath_seconds)).buffer) }));
  engine.set_change_times(put(stations.change_row), stations.change_rows.count / 4, put(stations.change_rows));
  const tables = {}, part = [[DAY, 262144], [0, 2 * DAY], [0, DAY]];
  DAYS.forEach((name, day) => {
    if (tables[name] !== undefined) return;
    const once = DAYS.filter((other) => other === name).length === 1, streams = read(name), table = engine.begin_table(streams.trip_hops.count, streams.hop_flags.count), mark = take(4);      // the file's streams are given back after the table is made, as the page does it
    const pointers = ["trip_first_station", "trip_start_time", "trip_hops", "trip_mode", "hop_arrival_station", "hop_ride", "hop_dwell", "hop_flags"].map((stream) => put(streams[stream])), pair = (hop, value) => [streams[hop].count, put(streams[hop]), put(streams[value])];
    const kept = engine.finish_table(table, ...pointers, ...pair("mismatch_hop", "mismatch_station"), ...pair("long_ride_hop", "long_ride_seconds"), ...pair("long_dwell_hop", "long_dwell_seconds"), once ? part[day][0] : 0, once ? part[day][1] : 262144); if (kept < 0) throw new Error("finish_table " + kept);
    engine.release_from(mark); tables[name] = table;
  });
  engine.choose_days(...DAYS.map((name) => tables[name]));
  let most = 65536; for (let first = 0; first < latitude.length; first += STEP) most = Math.max(most, offsets[Math.min(first + STEP, latitude.length)] - offsets[first]);
  const room = { offsets: take(4 * STEP + 4), stations: take(4 * most), seconds: take(4 * most), direct: take(4 * STEP), minutes: take(48 * STEP) }, radians = Math.PI / 180e7;
  const fill = (at, values) => new Int32Array(engine.memory.buffer, at, values.length).set(values);
  const metres = (a, b, c, d) => { const x = Math.sin((c - a) / 2), y = Math.sin((d - b) / 2); return 12742017.6 * Math.asin(Math.sqrt(x * x + Math.cos(a) * Math.cos(c) * y * y)); };
  const columns = engine.places_at_once ? engine.places_at_once() : 1;
  parentPort.on("message", ({ direction, places }) => {
    const hashes = []; let begun = performance.now(), search = 0;
    if (columns > 1) {                                         // a short last group is filled up with its last place
      const filled = Array.from({ length: columns }, (_, at) => places[Math.min(at, places.length - 1)]), starts = [0], lists = [[], []];
      for (const place of filled) { lists[0].push(...access.subarray(offsets[place], offsets[place + 1])); lists[1].push(...seconds.subarray(offsets[place], offsets[place + 1])); starts.push(lists[0].length); }
      fill(room.offsets, starts); fill(room.stations, lists[0]); fill(room.seconds, lists[1]);
      const answer = engine.scan_places(direction, room.offsets, room.stations, room.seconds); if (answer < 0) throw new Error("scan_places " + answer);
    }
    search += performance.now() - begun;
    places.forEach((place, number) => {
      const from = offsets[place], to = offsets[place + 1]; begun = performance.now();
      if (columns > 1) { if (engine.take_place(number, direction) < 0) throw new Error("take_place"); }
      else { fill(room.stations, access.subarray(from, to)); fill(room.seconds, seconds.subarray(from, to)); if (engine.scan(direction, to - from, room.stations, room.seconds, 1) < 0) throw new Error("scan"); }
      search += performance.now() - begun; const hash = createHash("sha256");
      for (let first = 0; first < latitude.length; first += STEP) {
        const count = Math.min(STEP, latitude.length - first), entry = offsets[first], end = offsets[first + count];
        fill(room.offsets, offsets.subarray(first, first + count + 1).map((value) => value - entry)); fill(room.stations, access.subarray(entry, end)); fill(room.seconds, seconds.subarray(entry, end));
        const direct = new Int32Array(engine.memory.buffer, room.direct, count); for (let tile = 0; tile < count; tile++) { const s = Math.ceil(metres(latitude[place] * radians, longitude[place] * radians, latitude[first + tile] * radians, longitude[first + tile] * radians) * 1.33 / (4.8 / 3.6)); direct[tile] = s < DAY ? s : NEVER; }
        engine.evaluate_tiles(count, room.offsets, room.stations, room.seconds, room.direct, 0, room.minutes); hash.update(new Uint8Array(engine.memory.buffer, room.minutes, 48 * count));
      }
      hashes.push([place, hash.digest("hex")]);
    });
    parentPort.postMessage({ hashes, search, memory: engine.memory.buffer.byteLength });
  });
  parentPort.postMessage({ columns });
}
