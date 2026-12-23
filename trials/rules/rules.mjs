// Rules that every result must keep, whatever the right travel time is ("metamorphic testing"). Door to door, with the page's engine and walks.
//   node --max-old-space-size=9000 trials/rules/rules.mjs <inputs> <engine.wasm> <engine_host.mjs> [kind of day] [seed] [places]
// inputs: folder written by trials/useless-walks/export_network.mjs or trials/search/export_inputs.mjs. Ends with PASSED or FAILED.
//   FAULT=1: puts a small fault in for every rule on purpose; then all must come out BROKEN. FAULT=1000: how rare it is, one trip or value in ... . `ORDER=only`: only the rules about the order of trips and trips listed twice, for all stations; `ORDER=0`: without them.
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [folder, engineFile, hostFile, kind = "weekday", seed = "1", placeCount = "12"] = process.argv.slice(2);
const { startEngine, randomSource, NEVER, TO_PLACE, FROM_PLACE } = await import(pathToFileURL(path.resolve(hostFile)).href);
const TYPES = { 1: Uint8Array, 2: Uint16Array, 4: Int32Array }, DAYS = { weekday: ["weekday", "weekday", "weekday"], friday: ["weekday", "friday", "saturday"], saturday: ["friday", "saturday", "sunday"], sunday: ["saturday", "sunday", "weekday"] }[kind];
function read(name) {
  const bytes = fs.readFileSync(path.join(folder, name + ".bin")), streams = {};
  for (let number = 0; number < bytes.readUInt32LE(12); number++) { const at = 64 + 40 * number, from = bytes.readUInt32LE(at + 32), copy = new Uint8Array(bytes.readUInt32LE(at + 36)); copy.set(bytes.subarray(from, from + copy.length)); streams[bytes.toString("latin1", at, at + 24).replace(/\0.*/s, "")] = new TYPES[bytes[at + 24]](copy.buffer); }
  return streams;
}
const paths = read("footpaths"), changes = read("stations"), tiles = read("tiles"), days = Object.fromEntries([...new Set(DAYS)].map((name) => [name, read(name)]));
const tileCount = tiles.access_offsets.length - 1, random = randomSource(Number(seed));
// A timetable with only the trips that isKept lets through.
function withTrips(day, isKept) {
  const tripCount = day.trip_hops.length, kept = Array.from({ length: tripCount }, (_, trip) => isKept(trip)), result = {}, hopKept = new Uint8Array(day.hop_ride.length), newHop = new Int32Array(day.hop_ride.length);
  let hop = 0, next = 0; for (let trip = 0; trip < tripCount; trip++) for (let end = hop + day.trip_hops[trip]; hop < end; hop++) { hopKept[hop] = kept[trip] ? 1 : 0; newHop[hop] = next; next += hopKept[hop]; }
  for (const [name, values] of Object.entries(day)) {
    const pair = { mismatch_hop: "mismatch_hop", mismatch_station: "mismatch_hop", long_ride_hop: "long_ride_hop", long_ride_seconds: "long_ride_hop", long_dwell_hop: "long_dwell_hop", long_dwell_seconds: "long_dwell_hop" }[name];
    if (pair) result[name] = values.filter((_, index) => hopKept[day[pair][index]]).map((value) => (name.endsWith("_hop") ? newHop[value] : value));
    else result[name] = values.length === tripCount ? values.filter((_, trip) => kept[trip]) : values.filter((_, index) => hopKept[index]);
  }
  return result;
}
// The same timetable with its trips in another order; a trip may stand in the list twice.
function inOrder(day, order) {
  const tripCount = day.trip_hops.length, first = new Int32Array(tripCount + 1); for (let trip = 0; trip < tripCount; trip++) first[trip + 1] = first[trip] + day.trip_hops[trip];
  let count = 0; for (const trip of order) count += day.trip_hops[trip]; const hops = new Int32Array(count); let next = 0; for (const trip of order) for (let hop = first[trip]; hop < first[trip + 1]; hop++) hops[next++] = hop;
  const result = {}, lists = { mismatch_hop: ["mismatch_station"], long_ride_hop: ["long_ride_seconds"], long_dwell_hop: ["long_dwell_seconds"] }, special = new Set(Object.entries(lists).flat(2));
  for (const [name, values] of Object.entries(day)) if (!special.has(name)) { const by = values.length === tripCount ? order : hops; if (by === hops && values.length !== day.hop_ride.length) throw new Error("unknown stream " + name); result[name] = new values.constructor(by.length); for (let index = 0; index < by.length; index++) result[name][index] = values[by[index]]; }
  for (const [list, others] of Object.entries(lists)) if (day[list]) { const at = new Int32Array(day.hop_ride.length).fill(-1); day[list].forEach((hop, index) => { at[hop] = index; }); const found = []; hops.forEach((hop, index) => { if (at[hop] >= 0) found.push([index, at[hop]]); });
    result[list] = new day[list].constructor(found.map(([index]) => index)); for (const other of others) result[other] = new day[other].constructor(found.map(([, old]) => day[other][old])); }
  return result;
}
const shuffled = (day, twice) => { const chance = randomSource(Number(seed) + 11), order = []; for (let trip = 0; trip < day.trip_hops.length; trip++) { order.push(trip); if (twice && chance() < 0.1) order.push(trip); } for (let last = order.length - 1; last > 0; last--) { const other = Math.floor(chance() * (last + 1)); [order[last], order[other]] = [order[other], order[last]]; } return order; };
// The fault: every so many trips a trip takes half its time.
const RARE = process.env.FAULT ? Math.max(Number(process.env.FAULT), 2) : 0;
function withFault(day) { if (!RARE) return day; const ride = day.hop_ride.slice(); let hop = 0; day.trip_hops.forEach((hops, trip) => { for (const end = hop + hops; hop < end; hop++) if (trip % RARE === 0) ride[hop] >>= 1; }); return { ...day, hop_ride: ride }; }
async function open(change = (day) => day) {
  const host = await startEngine({ count: paths.footpath_offsets.length - 1, footpath_offsets: paths.footpath_offsets, footpath_targets: paths.footpath_targets, footpath_seconds: Int32Array.from(paths.footpath_seconds), change_row: changes.change_row, change_rows: changes.change_rows }, 65536, path.resolve(engineFile));
  const tables = {}; for (const name of new Set(DAYS)) tables[name] = host.loadTable(change(days[name]));
  host.chooseDays(...DAYS.map((name) => tables[name])); return host;
}
const walksOf = (tile) => { const list = []; for (let entry = tiles.access_offsets[tile]; entry < tiles.access_offsets[tile + 1]; entry++) list.push([tiles.access_stations[entry], tiles.access_seconds[entry]]); return list; };
// Half of the places anywhere, half within about 30 km of the first: long and short journeys.
const places = [Math.floor(random() * tileCount)], isNear = (tile) => Math.abs(tiles.latitude_e7[tile] - tiles.latitude_e7[places[0]]) < 3e6 && Math.abs(tiles.longitude_e7[tile] - tiles.longitude_e7[places[0]]) < 4e6;
while (places.length < Number(placeCount)) { const tile = Math.floor(random() * tileCount); if (!places.includes(tile) && (places.length % 2 === 0 || isNear(tile))) places.push(tile); }
const targets = places.map((tile) => ({ access: walksOf(tile), directWalkSeconds: NEVER }));
// values[direction][place][target][hour], the walk on foot all the way left out
const valuesOf = (host) => [TO_PLACE, FROM_PLACE].map((direction) => places.map((place) => { host.scan(direction, walksOf(place), true); return host.evaluateTiles(targets, 0); }));
const spot = (tile) => `${(tiles.latitude_e7[tile] / 1e7).toFixed(4)},${(tiles.longitude_e7[tile] / 1e7).toFixed(4)} (tile ${tile})`;
let broken = 0;
function rule(name, check) {
  let compared = 0, count = 0, largest = 0; const lines = [];
  check((difference, tell) => { compared++; if (difference > 0) { count++; if (difference > largest) { largest = difference; lines.unshift(tell()); } } });
  console.log(`${count ? "BROKEN" : "kept  "} ${name}: ${count} of ${compared} values${count ? `, by up to ${largest} min` : ""}`); for (const line of lines.slice(0, 3)) console.log("         " + line); broken += count ? 1 : 0;
}
const each = (use) => { for (let one = 0; one < places.length; one++) for (let other = 0; other < places.length; other++) if (one !== other) for (let hour = 0; hour < 24; hour++) use(one, other, hour); };
const nameOf = (direction, one, other, hour) => `${direction === TO_PLACE ? `to the place ${spot(places[one])} from ${spot(places[other])}` : `from the place ${spot(places[one])} to ${spot(places[other])}`}, hour ${hour}`;
// PAIRS=200: 200 x 200 pairs of stations instead, all hours, only the first rule. TICKET=1: with the trips of the D-Ticket.
if (process.env.PAIRS) {
  const host = await open(process.env.TICKET ? (day) => withTrips(day, (trip) => day.trip_deutschlandticket[trip]) : undefined), count = Number(process.env.PAIRS), served = days[DAYS[1]].hop_arrival_station, draw = () => Array.from({ length: count }, () => served[Math.floor(random() * served.length)]);
  const starts = draw(), ends = draw(), take = (direction, one, others) => { host.scan(direction, [[one, 0]], true); const hourly = host.hourly(); return others.map((other) => hourly.slice(other * 24, other * 24 + 24)); };
  const from = starts.map((start) => take(FROM_PLACE, start, ends)), to = ends.map((end) => take(TO_PLACE, end, starts));
  const doubtful = [];
  rule("the same journey, asked from its start and from its end", (test) => { for (let start = 0; start < count; start++) for (let end = 0; end < count; end++) for (let hour = 0; hour < 24; hour++) { const one = from[start][end][hour], other = to[end][start][hour]; if (one !== other) doubtful.push([starts[start], ends[end], hour]); test(Math.abs(one - other), () => `station ${starts[start]} -> station ${ends[end]}, hour ${hour}: asked "from" ${one} min, asked "to" ${other} min`); } });
  // PLAIN=checks/plain_search.mjs: who is right? A search that shares no code with the engine decides, second by second at the start of every minute.
  if (process.env.PLAIN && doubtful.length) {
    const { buildPlainTimetable, plainEarliestArrival, withFootpathNeighbours } = await import(pathToFileURL(path.resolve(process.env.PLAIN)).href), stations = { count: paths.footpath_offsets.length - 1, ...paths, ...changes }, kept = (day) => (process.env.TICKET ? withTrips(day, (trip) => day.trip_deutschlandticket[trip]) : day);
    const table = buildPlainTimetable(DAYS.map((name) => kept(days[name])), stations), late = { from: 0, to: 0, early: 0 };
    for (const [start, end, hour] of doubtful.slice(0, 40)) {
      const begin = [...withFootpathNeighbours(stations, [[start, 0]])], ends = withFootpathNeighbours(stations, [[end, 0]]), moments = Array.from({ length: 60 }, (_, minute) => hour * 3600 + minute * 60), answers = {};
      host.scan(FROM_PLACE, [[start, 0]], true); answers.from = moments.map((moment) => host.engine.earliest_arrival(end, moment)); host.scan(TO_PLACE, [[end, 0]], true); answers.to = moments.map((moment) => host.engine.earliest_arrival(start, moment));
      const right = moments.map((moment) => plainEarliestArrival(table, begin.map(([station, seconds]) => [station, moment + seconds]), ends, moment + 86400)), wrong = (name) => moments.filter((_, index) => Math.min(answers[name][index], moments[index] + 86401) !== Math.min(right[index], moments[index] + 86401));
      const text = []; for (const name of ["from", "to"]) { const list = wrong(name); if (!list.length) continue; const index = moments.indexOf(list[0]), more = Math.min(answers[name][index], moments[index] + 86401) - Math.min(right[index], moments[index] + 86401); if (more > 0) late[name]++; else late.early++; text.push(`"${name}" wrong in ${list.length} of 60 minutes, first at second ${list[0]}: arrival ${answers[name][index]}, right ${right[index]} (${more} s)`); }
      console.log(`         ${start} -> ${end}, hour ${hour}: ${text.join("; ") || "both right at every full minute"}`);
    }
    console.log(`         too late: "from" ${late.from}, "to" ${late.to}; too early ${late.early}`);
  }
  console.log(broken ? "FAILED" : "PASSED"); process.exit(broken ? 1 : 0);
}
if (process.env.ORDER !== "only") {
const all = valuesOf(await open()); if (RARE) all[FROM_PLACE] = valuesOf(await open(withFault))[FROM_PLACE];
rule("the same journey, asked from its start and from its end", (test) => each((one, other, hour) => { const to = all[TO_PLACE][one][other * 24 + hour], from = all[FROM_PLACE][other][one * 24 + hour]; test(Math.abs(to - from), () => `${spot(places[other])} -> ${spot(places[one])}, hour ${hour}: asked "to" ${to} min, asked "from" ${from} min`); }));
if (RARE) for (const direction of [0, 1]) { all[direction] = valuesOf(await open())[direction].map((values) => values.map((value) => (random() < 1 / RARE ? value + 90 : value))); }
rule("leaving an hour later never means arriving earlier", (test) => { for (const direction of [0, 1]) each((one, other, hour) => { const now = all[direction][one][other * 24 + hour], later = all[direction][one][other * 24 + hour + 1]; if (hour < 23 && later < 1380) test(now - later - 61, () => `${nameOf(direction, one, other, hour)}: ${now} min, an hour later ${later} min`); }); });
if (RARE) for (const [direction, values] of valuesOf(await open()).entries()) all[direction] = values;
const fewer = (name, few) => rule(name, (test) => { for (const direction of [0, 1]) each((one, other, hour) => { const with_ = all[direction][one][other * 24 + hour], without = few[direction][one][other * 24 + hour]; test(with_ - without, () => `${nameOf(direction, one, other, hour)}: ${with_} min with all trips, ${without} min with fewer`); }); });
fewer("D-Ticket only is never quicker than all connections", valuesOf(await open((day) => withTrips(withFault(day), (trip) => day.trip_deutschlandticket[trip]))));
fewer("a fifth of the trips taken away never makes a journey shorter", valuesOf(await open((day) => { const chance = randomSource(Number(seed) + 7); return withTrips(withFault(day), () => chance() > 0.2); })));
}
// Changes that must alter nothing at all, looked at in the values of all stations. ORDER=0 leaves them out, ORDER=only runs nothing else.
if (process.env.ORDER !== "0") {
  const hourlyOf = (host) => [TO_PLACE, FROM_PLACE].map((direction) => places.map((place) => { host.scan(direction, walksOf(place), true); return host.hourly().slice(); })), before = hourlyOf(await open());
  for (const [name, twice] of [["the trips in another order change nothing", false], ["every tenth trip listed twice changes nothing", true]]) {
    const after = hourlyOf(await open((day) => { const changed = withFault(day); return inOrder(changed, shuffled(changed, twice)); })); let later = 0;
    rule(name, (test) => { for (const direction of [0, 1]) places.forEach((place, one) => { const old = before[direction][one], now = after[direction][one]; for (let index = 0; index < old.length; index++) { if (now[index] > old[index]) later++; test(Math.abs(old[index] - now[index]), () => `${direction === TO_PLACE ? "to" : "from"} the place ${spot(place)}, station ${Math.floor(index / 24)}, hour ${index % 24}: ${old[index]} min, then ${now[index]} min`); } }); });
    if (later) console.log(`         longer than before: ${later}`);
  }
}
console.log(broken ? `FAILED: ${broken} rules broken` : "PASSED"); process.exitCode = broken ? 1 : 0;
