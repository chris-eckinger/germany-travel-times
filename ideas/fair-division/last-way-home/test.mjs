// Checks last_way_home.mjs on the real timetables against searches in the opposite direction (to each home), which know the night after midnight.
//   node --max-old-space-size=9000 test.mjs INPUTS ../../../docs [night]     INPUTS: written by trials/search/export_inputs.mjs (branch claude/research-search)
// "night": reads only the departures of the evening and the night, as a page could that wants nothing else.
import fs from "node:fs";
import { lastWayHome, lastGood, NEVER } from "./last_way_home.mjs";
const [folder, site, night] = process.argv.slice(2), HOUR = 3600, DAY = 86400, END = 262144;
let failed = 0; const check = (name, good, detail = "") => { console.log((good ? "ok      " : "FAILED  ") + name, detail); if (!good) failed++; };

// The rule by itself, on made-up evenings: usual 30 minutes, so up to 60 is good.
const evening = (...good) => { const travel = new Float64Array(1680).fill(300); for (const [from, to] of good) travel.fill(40, from, to + 1); return travel; };
check("rule: last departure at 0:17", lastGood(evening([1200, 1457]), 30).leave === 1457);
check("rule: a gap of 90 minutes is bridged, a longer one ends the evening", lastGood(evening([1200, 1300], [1390, 1400], [1492, 1500]), 30).leave === 1400);
check("rule: good until 4:00 is all night", lastGood(evening([1200, 1679]), 30).allNight);
check("rule: nothing good", lastGood(evening(), 30).leave === null);

const read = (name) => { const bytes = fs.readFileSync(`${folder}/${name}.bin`), streams = {};
  for (let at = 64; at < 64 + 40 * bytes.readUInt32LE(12); at += 40) { const size = bytes[at + 24], count = bytes.readUInt32LE(at + 28), offset = bytes.byteOffset + bytes.readUInt32LE(at + 32); streams[bytes.toString("latin1", at, at + 24).replace(/\0.*/, "")] = { size, count, bytes: count ? new Uint8Array(bytes.buffer, offset, size * count) : new Uint8Array(0) }; } return streams; };
const numbers = ({ size, count, bytes }) => (size === 4 ? new Int32Array(bytes.buffer, bytes.byteOffset, count) : new Uint16Array(bytes.buffer, bytes.byteOffset, count));
const paths = read("footpaths"), stations = read("stations"), tiles = read("tiles"), [latitude, longitude, offsets, access, seconds] = ["latitude_e7", "longitude_e7", "access_offsets", "access_stations", "access_seconds"].map((name) => numbers(tiles[name]));
const file = JSON.stringify(JSON.parse(fs.readFileSync(site + "/manifest.json", "utf8"))).match(/engine\.[0-9a-f]+\.wasm/)[0], wasm = fs.readFileSync(`${site}/data/${file}`);
const list = JSON.parse(fs.readFileSync(folder + "/places.json", "utf8")).lists[0].tiles, names = JSON.parse(fs.readFileSync(site + "/lists.json", "utf8")).lists[0].places.map((place) => place.name);
const radians = Math.PI / 180e7, onFoot = (a, b) => { const x = Math.sin((latitude[b] - latitude[a]) * radians / 2), y = Math.sin((longitude[b] - longitude[a]) * radians / 2), s = Math.ceil(12742017.6 * Math.asin(Math.sqrt(x * x + Math.cos(latitude[a] * radians) * Math.cos(latitude[b] * radians) * y * y)) * 1.33 / (4.8 / 3.6)); return s < DAY ? s : NEVER; };
const spot = (tile) => ({ stations: access.slice(offsets[tile], offsets[tile + 1]), seconds: Int32Array.from(seconds.subarray(offsets[tile], offsets[tile + 1])) });
const KINDS = { weekday: ["weekday", "weekday", "weekday"], friday: ["weekday", "friday", "saturday"], saturday: ["friday", "saturday", "sunday"] };

let usual = null;
for (const [kind, days] of Object.entries(KINDS)) {
  const engine = (await WebAssembly.instantiate(wasm, {})).instance.exports, put = (stream) => { const at = engine.allocate(Math.max(4, stream.bytes.length)) >>> 0; if (!at) throw new Error("no memory"); new Uint8Array(engine.memory.buffer, at, stream.bytes.length).set(stream.bytes); return at; };
  engine.set_stations(paths.footpath_offsets.count - 1, put(paths.footpath_offsets), put(paths.footpath_targets), put({ bytes: new Uint8Array(Int32Array.from(numbers(paths.footpath_seconds)).buffer) }));
  engine.set_change_times(put(stations.change_row), stations.change_rows.count / 4, put(stations.change_rows));
  const parts = night ? [[42 * HOUR, 56 * HOUR], [18 * HOUR, 32 * HOUR], [0, 8 * HOUR]] : [[DAY, END], [0, 2 * DAY], [0, DAY]], loaded = {};
  const tables = days.map((name, day) => { const alone = days.filter((other) => other === name).length === 1, [from, before] = alone ? parts[day] : [0, END]; if (loaded[name] !== undefined) return loaded[name];
    const s = read(name), table = engine.begin_table(s.trip_hops.count, s.hop_flags.count), pointers = ["trip_first_station", "trip_start_time", "trip_hops", "trip_mode", "hop_arrival_station", "hop_ride", "hop_dwell", "hop_flags"].map((stream) => put(s[stream])), pair = (hop, value) => [s[hop].count, put(s[hop]), put(s[value])];
    if (engine.finish_table(table, ...pointers, ...pair("mismatch_hop", "mismatch_station"), ...pair("long_ride_hop", "long_ride_seconds"), ...pair("long_dwell_hop", "long_dwell_seconds"), from, before) < 0) throw new Error("finish_table"); return (loaded[name] = table); });
  const [yesterday, today, tomorrow] = tables; engine.choose_days(...tables);
  const room = { stations: engine.allocate(4096) >>> 0, seconds: engine.allocate(4096) >>> 0 }, homes = list.map(spot);
  // the other direction: one search to each home; from it also the usual minutes (weekday, 6 to 20 h, a value every 10 minutes)
  const first = usual === null; if (first) usual = [];
  const other = homes.map((home, number) => {
    new Int32Array(engine.memory.buffer, room.stations, home.stations.length).set(home.stations); new Int32Array(engine.memory.buffer, room.seconds, home.seconds.length).set(home.seconds);
    if (engine.scan(0, home.stations.length, room.stations, room.seconds, 1) < 0) throw new Error("scan");
    return list.map((tile, at) => { const travel = new Float64Array(1680).fill(Infinity), step = first ? 10 : 1;
      const one = (minute) => { let best = onFoot(tile, list[number]); homes[at].stations.forEach((station, entry) => { const leave = minute * 60, arrival = engine.earliest_arrival(station, leave + homes[at].seconds[entry]); if (arrival < NEVER) best = Math.min(best, arrival - leave); }); return best / 60; };
      if (first) { let sum = 0, weight = 0; for (let minute = 360; minute < 1200; minute += step) { const w = minute < 600 || minute >= 960 ? 1.5 : 1; sum += w * one(minute); weight += w; } (usual[number] ||= [])[at] = sum / weight; }
      for (let minute = 1200; minute < 1680; minute++) travel[minute] = one(minute); return travel; }); });
  let pairs = 0, same = 0, minutes = 0, equal = 0, worst = 0, time = 0, searches = 0; const examples = [];
  list.forEach((tile, at) => {
    const near = list.map((home, number) => number).filter((number) => list[number] !== tile && usual[number][at] <= 90); if (!near.length) return;
    const group = near.map((number) => ({ name: names[number], ...homes[number], walk: onFoot(tile, list[number]), usual: usual[number][at] }));
    const begun = performance.now(), answers = lastWayHome(engine, room, { yesterday, today, tomorrow }, homes[at], group); time += performance.now() - begun; searches++;
    answers.forEach((answer, number) => { const expected = lastGood(other[near[number]][at], group[number].usual); pairs++;
      if (answer.leave === expected.leave && answer.nextHome === expected.nextHome) same++; else { worst = Math.max(worst, Math.abs((answer.leave ?? 0) - (expected.leave ?? 0))); if (examples.length < 3) examples.push(`${names[at]} to ${answer.name}: ${JSON.stringify([answer.leave, answer.nextHome, expected.leave, expected.nextHome])}`); }
      for (let minute = 1200; minute < 1680; minute++) if (other[near[number]][at][minute] <= 180) { minutes++; if (Math.abs(answer.travel[minute] - other[near[number]][at][minute]) < 1e-9) equal++; } });
  });
  check(`${kind}: ${pairs} pairs as in the other direction`, same === pairs, `${same} the same, ${(100 * equal / minutes).toFixed(3)}% of all minutes; largest difference ${worst} min; ${(time / searches / 1000).toFixed(2)} s per tapped place ${examples.join(" | ")}`);
}
process.exit(failed ? 1 : 0);
