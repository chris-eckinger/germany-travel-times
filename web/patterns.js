// The timetables of all countries in use, from pattern files (engine/PATTERN-FILE.md): loaded once, good for every kind of day and
// both ticket settings. Not used by the page yet; checks/patterns_same.mjs uses it.
import { fetchDataFile, readContainerDirectory, unpackStream, unpackStreamInto } from "./data.js";

const HOME = "germany";
const ERRORS = { "-1": "no memory left", "-2": "wrong call", "-3": "damaged pattern file", "-4": "a number out of range" };
function checked(result) { if (result < 0) throw new Error("Pattern file: " + (ERRORS[result] || result)); return result; }

// The streams in the order in which the engine takes them (engine/pattern_file.h).
const STREAMS = ["pattern_first_station", "pattern_mode", "same_rides", "ride_change", "new_station", "ride_minutes", "ride_minutes_more", "ride_seconds", "dwell_minutes", "dwell_seconds",
  "ride_marks", "pattern_trips", "trip_kinds", "first_hour", "first_minute", "trip_step", "trip_seconds"];

// The rank of every station along a Hilbert curve over Europe: stations close on the map get numbers close together. The search is
// about a seventh faster with such numbers, because neighbours then lie together in memory.
export function mapOrder(latitudesE7, longitudesE7) {
  const count = latitudesE7.length, keys = new Float64Array(count), clamp = (value) => Math.min(65535, Math.max(0, Math.floor(value)));
  for (let station = 0; station < count; station++) {
    let x = clamp((longitudesE7[station] / 1e7 + 25) * 0.6 * 1100), y = clamp((latitudesE7[station] / 1e7 - 34) * 1100), key = 0;
    for (let bit = 15; bit >= 0; bit--) {
      const right = x >> bit & 1, upper = y >> bit & 1;
      key = key * 4 + ((3 * right) ^ upper);
      if (!upper) { if (right) { x = 65535 - x; y = 65535 - y; } [x, y] = [y, x]; }
    }
    keys[station] = key;
  }
  const order = Array.from(keys.keys()).sort((one, other) => keys[one] - keys[other] || one - other), rank = new Int32Array(count);
  order.forEach((station, place) => { rank[station] = place; });
  return rank;
}

// engine: the exports of engine.wasm after set_stations and set_change_times. countries: as in countries.js.
// numberOf: the engine's number of every station of the page (countries.js: canonical, or that put into the order of the map).
// index: patterns.json. fetchFile(name): the bytes of a file named there.
export async function openAllPatterns(engine, index, countries, numberOf, fetchFile = fetchDataFile) {
  const room = (bytes) => { const pointer = engine.allocate(Math.max(bytes, 1)); if (!pointer) throw new Error("Pattern file: no memory left"); return pointer; };
  const put = (array) => { const pointer = room(array.byteLength); new array.constructor(engine.memory.buffer, pointer, array.length).set(array); return pointer; };
  // Hands typed arrays to a function of the engine, in memory that is given back afterwards where the engine allows it.
  function withArrays(arrays, use) {
    const pointers = arrays.map(put), result = checked(use(...pointers));
    engine.release_from(pointers[0]);
    return result;
  }
  async function open(container, stations) {
    const lengths = Uint32Array.from(STREAMS, (name) => container.streams[name].count), first = put(lengths), pointers = [];
    for (const [number, name] of STREAMS.entries()) {
      const pointer = room(lengths[number]); pointers.push(pointer);
      if (lengths[number]) await unpackStreamInto(container, name, (bytes, position) => new Uint8Array(engine.memory.buffer, pointer + position, bytes.length).set(bytes));
    }
    const list = put(Uint32Array.from(pointers)), numbers = put(stations), { stationCount, hopCount, tripCount } = container.header;
    const block = checked(engine.open_patterns(stationCount, hopCount, tripCount, list, first, numbers, 0));
    engine.release_from(first);
    return block;
  }
  const blocks = new Map(), names = [HOME, ...countries.keys];
  const files = names.map((key) => fetchFile(index.countries[key].file.file));
  files.forEach((file) => file.catch(() => {}));                   // a failure is reported where the file is awaited
  for (const [position, key] of names.entries()) {
    const offset = countries.offsets[key], end = position + 1 === names.length ? countries.stationCount : countries.offsets[names[position + 1]];
    blocks.set(key, await open(readContainerDirectory(await files[position]), numberOf.slice(offset, end)));
  }
  // Joined trips: first all of them and everything they close, then what the ticket does not cover, so that a closed trip stays closed.
  const uncovered = new Map(), isOn = ({ countries: joined }) => joined.every((key) => key in countries.offsets);
  for (const joined of [...index.links, ...index.groups].filter(isOn)) {
    const container = readContainerDirectory(await fetchFile(joined.file.file)), stream = (name) => unpackStream(container, name);
    const country = await stream("station_country"), number = await stream("station_number");
    const stations = Int32Array.from(number, (station, at) => numberOf[countries.offsets[joined.countries[country[at]]] + station]);
    blocks.set(joined.countries.join(), await open(container, stations));
    const source = await stream("closed_source"), trips = await stream("closed_trip"), kinds = await stream("closed_kinds");
    joined.sources.forEach((name, position) => {
      const here = [...source.keys()].filter((at) => source[at] === position);
      if (here.length) withArrays([Int32Array.from(here, (at) => trips[at]), Uint8Array.from(here, (at) => kinds[at])], (list, days) => engine.close_trips(blocks.get(name.join()), here.length, list, days));
    });
    const rides = await stream("uncovered_ride"), ofTrip = await stream("uncovered_trip"), ofKinds = await stream("uncovered_kinds"), first = joined.countries[0];
    if (!uncovered.has(first)) uncovered.set(first, new Map());
    for (let at = 0; at < rides.length; at++) for (let kind = 0; kind < 4; kind++) if (ofKinds[at] >> kind & 1) {
      const trip = 4 * ofTrip[at] + kind;
      if (!uncovered.get(first).has(trip)) uncovered.get(first).set(trip, new Set());
      uncovered.get(first).get(trip).add(rides[at]);
    }
  }
  for (const [key, trips] of uncovered) {
    const entries = [...trips].flatMap(([trip, rides]) => [...rides].map((ride) => [trip >> 2, trip & 3, ride]));
    // One trip on two kinds of day stands here twice, once for each: never next to each other, as the engine asks.
    entries.sort((one, other) => one[1] - other[1] || one[0] - other[0] || one[2] - other[2]);
    if (entries.length) withArrays([Int32Array.from(entries, (entry) => entry[0]), Uint8Array.from(entries, (entry) => 1 << entry[1]), Int32Array.from(entries, (entry) => entry[2])],
      (list, days, rides) => engine.uncover_rides(blocks.get(key), entries.length, list, days, rides));
  }
  return blocks;
}
