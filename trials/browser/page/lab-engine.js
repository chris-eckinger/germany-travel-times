// Trial: a worker that searches one place in the unchanged engine and works out the tiles in the ways to be compared. It reads the
// site's own files through the site's own modules, from the folder above this one. Messages: { type, ... } in, { type, ... } out.
import { settings } from "../settings.js";
import { fetchDataFile, loadManifest, readContainerDirectory, unpackStream, unpackStreamInto } from "../data.js";

const HOURS = 24, DAY_SECONDS = 86400, NEVER = 0x3fffffff, EARTH_RADIUS_METRES = 6371008.8;
let engine = null, tiles = null, longestWalk = 0, stationCount = 0, direct = null;
const allocate = (bytes) => { const at = engine.allocate(Math.max(1, bytes)); if (!at) throw new Error("no memory left"); return at; };
async function stream(container, name, widen) {
  const described = container.streams[name];
  if (!described) return [allocate(4), 0];
  if (widen && described.type.BYTES_PER_ELEMENT !== 4) { const values = await unpackStream(container, name), at = allocate(4 * values.length); new Int32Array(engine.memory.buffer, at, values.length).set(values); return [at, values.length]; }
  const at = allocate(described.count * described.type.BYTES_PER_ELEMENT);
  await unpackStreamInto(container, name, (piece, position) => new Uint8Array(engine.memory.buffer, at + position, piece.length).set(piece));
  return [at, described.count];
}
const open = async (file) => readContainerDirectory(await fetchDataFile(file));

async function start(message) {
  const manifest = await loadManifest(); tiles = message.tiles;
  engine = (await WebAssembly.instantiate(await (await fetch(new URL(message.blocks ? "engine-blocks.wasm" : "engine-timelines.wasm", import.meta.url))).arrayBuffer(), {})).instance.exports;
  const footpaths = await open(manifest.footpaths.file.file); stationCount = footpaths.streams.footpath_offsets.count - 1;
  const lists = []; for (const name of ["footpath_offsets", "footpath_targets", "footpath_seconds"]) lists.push((await stream(footpaths, name, true))[0]);
  if (engine.set_stations(stationCount, ...lists)) throw new Error("stations");
  const stations = await open(manifest.stations.file.file), [rowsAt] = await stream(stations, "change_row"), [valuesAt, values] = await stream(stations, "change_rows");
  if (engine.set_change_times(rowsAt, values / 4, valuesAt)) throw new Error("change times");
  // room that has to be taken before the first search
  longestWalk = allocate(4 * stationCount);
  const longest = new Int32Array(engine.memory.buffer, longestWalk, stationCount).fill(-1);
  for (let entry = 0; entry < tiles.accessStations.length; entry++) if (tiles.accessSeconds[entry] > longest[tiles.accessStations[entry]]) longest[tiles.accessStations[entry]] = tiles.accessSeconds[entry];
  const step = settings.tilesPerEvaluationStep; let most = 4096;
  for (let first = 0; first < tiles.count; first += step) most = Math.max(most, tiles.accessOffsets[Math.min(tiles.count, first + step)] - tiles.accessOffsets[first]);
  room = { stations: allocate(4 * most), seconds: allocate(4 * most), offsets: allocate(4 * step + 4), direct: allocate(4 * step), minutes: allocate(2 * HOURS * step) };
  const file = await open(manifest.days.weekday.file.file), table = engine.begin_table(file.header.tripCount, file.header.hopCount), streams = [];
  for (const name of ["trip_first_station", "trip_start_time", "trip_hops", "trip_mode", "hop_arrival_station", "hop_ride", "hop_dwell", "hop_flags"]) streams.push((await stream(file, name))[0]);
  for (const [one, other] of [["mismatch_hop", "mismatch_station"], ["long_ride_hop", "long_ride_seconds"], ["long_dwell_hop", "long_dwell_seconds"]]) { const [at, count] = await stream(file, one); streams.push(count, at, (await stream(file, other))[0]); }
  if (engine.finish_table(table, ...streams, 0, 262144) < 0 || engine.choose_days(table, table, table)) throw new Error("timetable");
  if (message.blocks) packWalks();
  return { type: "started", stationCount, memoryMegabytes: engine.memory_bytes() >>> 20 };
}
let room = null;
// Walking seconds straight from the place, as in the site's worker.js; far tiles are ruled out by their latitude first.
function directWalks(place) {
  const seconds = new Int32Array(tiles.count).fill(NEVER), toRadians = Math.PI / 180e7, speed = settings.walkingKilometresPerHour / 3.6;
  const latitudeOfPlace = tiles.latitudeE7[place] * toRadians, longitudeOfPlace = tiles.longitudeE7[place] * toRadians, cosine = Math.cos(latitudeOfPlace);
  const reach = Math.ceil(1.001 * DAY_SECONDS * speed / settings.directWalkDetourFactor / EARTH_RADIUS_METRES / toRadians);
  for (let tile = 0; tile < tiles.count; tile++) {
    if (Math.abs(tiles.latitudeE7[tile] - tiles.latitudeE7[place]) > reach) continue;
    const latitude = tiles.latitudeE7[tile] * toRadians, longitude = tiles.longitudeE7[tile] * toRadians, up = Math.sin((latitude - latitudeOfPlace) / 2), across = Math.sin((longitude - longitudeOfPlace) / 2);
    const metres = 2 * EARTH_RADIUS_METRES * Math.asin(Math.sqrt(up * up + cosine * Math.cos(latitude) * across * across)), walk = Math.ceil(metres * settings.directWalkDetourFactor / speed);
    if (walk < DAY_SECONDS) seconds[tile] = walk;
  }
  return seconds;
}
function search({ place, direction }) {
  const from = tiles.accessOffsets[place], count = tiles.accessOffsets[place + 1] - from, started = performance.now();
  new Int32Array(engine.memory.buffer, room.stations, count).set(tiles.accessStations.subarray(from, from + count)); new Int32Array(engine.memory.buffer, room.seconds, count).set(tiles.accessSeconds.subarray(from, from + count));
  if (engine.scan(direction === "from" ? 1 : 0, count, room.stations, room.seconds, 1) < 0) throw new Error("search");
  const searched = performance.now(); direct = directWalks(place);
  const walked = performance.now(), length = engine.pack_timelines(longestWalk);
  if (length < 0) throw new Error("no memory for the timelines");
  const packed = performance.now(), starts = new Uint32Array(engine.memory.buffer, engine.timeline_starts_at(), stationCount + 1).slice(), pairs = new Int32Array(engine.memory.buffer, engine.timeline_pairs_at(), 2 * length).slice();
  const answer = { type: "searched", starts, pairs, direct: direct.slice(), pairsOfSearch: engine.profile_pairs(), searchMilliseconds: searched - started, walkMilliseconds: walked - searched, packMilliseconds: packed - walked, copyMilliseconds: performance.now() - packed, memoryMegabytes: engine.memory_bytes() >>> 20 };
  return [answer, [starts.buffer, pairs.buffer, answer.direct.buffer]];
}
// The block step (engine/walks.c): hands the walks over once; then a share of the tiles, from first to end, on this thread.
function packWalks() {
  const step = settings.tilesPerEvaluationStep;
  if (engine.begin_walks(tiles.count, tiles.accessStations.length)) throw new Error("no memory for the walks");
  for (let first = 0; first < tiles.count; first += step) {
    const count = Math.min(step, tiles.count - first), from = tiles.accessOffsets[first], entries = tiles.accessOffsets[first + count] - from, offsets = new Int32Array(engine.memory.buffer, room.offsets, count + 1);
    for (let index = 0; index <= count; index++) offsets[index] = tiles.accessOffsets[first + index] - from;
    new Int32Array(engine.memory.buffer, room.stations, entries).set(tiles.accessStations.subarray(from, from + entries)); new Int32Array(engine.memory.buffer, room.seconds, entries).set(tiles.accessSeconds.subarray(from, from + entries));
    if (engine.add_walks(count, room.offsets, room.stations, room.seconds)) throw new Error("walks");
  }
}
function share({ first, end }) {
  const started = performance.now(), minutes = new Uint16Array((end - first) * HOURS), step = settings.tilesPerEvaluationStep;
  for (let at = first; at < end; at += step) {
    const count = Math.min(step, end - at);
    new Int32Array(engine.memory.buffer, room.direct, count).set(direct.subarray(at, at + count));
    if (engine.evaluate_walks(count, 0, at, room.direct, room.minutes)) throw new Error("tiles");
    minutes.set(new Uint16Array(engine.memory.buffer, room.minutes, count * HOURS), (at - first) * HOURS);
  }
  return [{ type: "tiles", minutes, milliseconds: performance.now() - started, memoryMegabytes: engine.memory_bytes() >>> 20 }, [minutes.buffer]];
}
// The way of today: evaluate_tiles in steps, on one thread.
function today() {
  const minutes = new Uint16Array(tiles.count * HOURS), step = settings.tilesPerEvaluationStep, started = performance.now();
  for (let first = 0; first < tiles.count; first += step) {
    const count = Math.min(step, tiles.count - first), from = tiles.accessOffsets[first], entries = tiles.accessOffsets[first + count] - from, offsets = new Int32Array(engine.memory.buffer, room.offsets, count + 1);
    for (let index = 0; index <= count; index++) offsets[index] = tiles.accessOffsets[first + index] - from;
    new Int32Array(engine.memory.buffer, room.stations, entries).set(tiles.accessStations.subarray(from, from + entries)); new Int32Array(engine.memory.buffer, room.seconds, entries).set(tiles.accessSeconds.subarray(from, from + entries));
    new Int32Array(engine.memory.buffer, room.direct, count).set(direct.subarray(first, first + count));
    engine.evaluate_tiles(count, room.offsets, room.stations, room.seconds, room.direct, 0, room.minutes);
    minutes.set(new Uint16Array(engine.memory.buffer, room.minutes, count * HOURS), first * HOURS);
  }
  return [{ type: "tiles", minutes, milliseconds: performance.now() - started }, [minutes.buffer]];
}
self.onmessage = async ({ data }) => {
  try {
    const answer = data.type === "start" ? [await start(data), []] : data.type === "search" ? search(data) : data.type === "share" ? share(data) : today();
    self.postMessage(answer[0], answer[1]);
  } catch (error) { self.postMessage({ type: "failed", text: String((error && error.message) || error) }); }
};
