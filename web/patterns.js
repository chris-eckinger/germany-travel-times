// The timetables of all countries in use, from pattern files (engine/PATTERN-FILE.md): loaded once, good for every kind of day and
// both ticket settings. Not used by the page yet; checks/patterns_same.mjs uses it.
import { fetchDataFile, readContainerDirectory, unpackStream } from "./data.js";

const HOME = "germany";
const ERRORS = { "-1": "no memory left", "-2": "wrong call", "-3": "damaged pattern file", "-4": "a number out of range" };
function checked(result) { if (result < 0) throw new Error("Pattern file: " + (ERRORS[result] || result)); return result; }

// engine: the exports of engine.wasm after set_stations and set_change_times. countries, canonical: as in countries.js.
// index: patterns.json. fetchFile(name): the bytes of a file named there.
export async function openAllPatterns(engine, index, countries, canonical, fetchFile = fetchDataFile) {
  // Hands typed arrays to a function of the engine, in memory that is given back afterwards where the engine allows it.
  function withArrays(arrays, use) {
    const pointers = arrays.map((array) => {
      const pointer = engine.allocate(Math.max(array.byteLength, 1));
      if (!pointer) throw new Error("Pattern file: no memory left");
      new array.constructor(engine.memory.buffer, pointer, array.length).set(array);
      return pointer;
    });
    const result = checked(use(...pointers));
    engine.release_from(pointers[0]);
    return result;
  }
  const blocks = new Map(), names = [HOME, ...countries.keys];
  const files = names.map((key) => fetchFile(index.countries[key].file.file));
  files.forEach((file) => file.catch(() => {}));                   // a failure is reported where the file is awaited
  for (const [position, key] of names.entries()) {
    const bytes = new Uint8Array(await files[position]), offset = countries.offsets[key];
    const end = key === names[names.length - 1] ? countries.stationCount : countries.offsets[names[position + 1]];
    blocks.set(key, withArrays([bytes, canonical.slice(offset, end)], (file, stations) => engine.open_patterns(file, bytes.length, stations, 0)));
  }
  // Joined trips: first all of them and everything they close, then what the ticket does not cover, so that a closed trip stays closed.
  const uncovered = new Map(), isOn = ({ countries: joined }) => joined.every((key) => key in countries.offsets);
  for (const joined of [...index.links, ...index.groups].filter(isOn)) {
    const container = readContainerDirectory(await fetchFile(joined.file.file)), stream = (name) => unpackStream(container, name);
    const bytes = await stream("patterns"), country = await stream("station_country"), number = await stream("station_number");
    const stations = Int32Array.from(number, (station, at) => canonical[countries.offsets[joined.countries[country[at]]] + station]);
    blocks.set(joined.countries.join(), withArrays([bytes, stations], (file, list) => engine.open_patterns(file, bytes.length, list, 0)));
    const source = await stream("closed_source"), trips = await stream("closed_trip"), kinds = await stream("closed_kinds");
    joined.sources.forEach((name, position) => {
      const here = [...source.keys()].filter((at) => source[at] === position);
      if (here.length) withArrays([Int32Array.from(here, (at) => trips[at]), Uint8Array.from(here, (at) => kinds[at])], (list, days) => engine.close_trips(blocks.get(name.join()), here.length, list, days, 0));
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
