// Prints single connections of the published timetable files, stop by stop, so that they can be laid beside an official
// timetable. Reads docs/ with the page's own file readers; the search here is written anew and shares nothing with the engine.
//
//   node independent-tests/connections.mjs <countries, e.g. norway or germany,belgium> <weekday|friday|saturday|sunday> <queries.json | "From" "To" HH:MM[-HH:MM]>
//
// queries.json: [["From","To","08:00-10:00"], ...]. A stop is named by its exact name, by "~part of the name", by "#lat,lon,metres" (all stops around), or by "@lat,lon"
// (door to door from that point's tile). "germany" has to be named when it is meant. With a range every connection leaving in it is listed;
// "mean" instead of a time gives the 24 hourly means, in hours of the German clock as on the page.
import fs from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";
import { createRequire } from "node:module";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), site = pathToFileURL(path.join(root, "docs") + "/").href;
globalThis.self = globalThis;
globalThis.fetch = async (address) => new Response(fs.readFileSync(fileURLToPath(String(address))));
const { readContainerDirectory, fetchDataFile, unpackStream } = await import(site + "data.js");
const { loadCountryIndex, describeCountries, loadCanonicalStations, loadJoinedFootpaths, loadJoinedChangeTimes, openJoinedTimetable } = await import(site + "countries.js");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "docs/manifest.json"))), index = await loadCountryIndex(manifest);
const open = async (file) => readContainerDirectory(await fetchDataFile(file));
const NEVER = 0x3fffffff, DAY = 86400;
// The published files are on the German clock; everything here is entered and printed in the country's own time.
let localShift = 0;
export const shiftOf = (names) => { const only = names.length === 1 && names[0] !== "germany" ? index.countries[names[0]].time_zone : "Europe/Berlin", hour = (zone) => Number(new Intl.DateTimeFormat("en-GB", { timeZone: zone, hour: "2-digit", hour12: false }).format(new Date("2027-01-07T12:00:00Z"))); return 3600 * (hour(only) - hour("Europe/Berlin")); };
const clock = (seconds) => { const s = Math.round(seconds) + localShift, h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return String(h).padStart(2, "0") + ":" + String(m).padStart(2, "0") + (s % 60 ? ":" + String(s % 60).padStart(2, "0") : ""); };

export async function load(names, kind) {
  const withGermany = names.includes("germany"), keys = names.filter((name) => name !== "germany");
  let stationCount, canonical, footpaths, changes, days = [], sources;
  const dayFiles = (entry) => entry.file.file;
  // yesterday, today, tomorrow as the page takes them
  const before = { weekday: "weekday", friday: "weekday", saturday: "friday", sunday: "saturday" }[kind], after = { weekday: "weekday", friday: "saturday", saturday: "sunday", sunday: "weekday" }[kind];
  const kinds = [before, kind, after];
  if (withGermany) {
    const countries = keys.length ? describeCountries(index, keys, manifest, () => true) : { feeds: [], parts: [], links: [], groups: [], sets: [], pairs: [], stationCount: manifest.stations.count, offsets: { germany: 0 }, homeStationCount: manifest.stations.count };
    stationCount = countries.stationCount;
    canonical = await loadCanonicalStations(countries);
    footpaths = await loadJoinedFootpaths(countries, manifest.footpaths.file.file, canonical);
    changes = await loadJoinedChangeTimes(countries, manifest.stations.file.file, canonical);
    sources = [{ file: manifest.stations.file.file, offset: 0 }, ...countries.parts.map((part) => ({ file: part.stations.file, offset: part.offset }))];
    for (const each of kinds) {
      const joined = await openJoinedTimetable(countries, dayFiles(manifest.days[each]), each, canonical, "all"), arrays = {};
      const lists = await joined.fill((name, type, count) => { const array = arrays[name] = new type(count); return () => array; });
      days.push({ ...arrays, ...lists });
    }
  } else {
    if (keys.length !== 1) throw new Error("several countries only together with germany");
    const country = index.countries[keys[0]];
    stationCount = country.stations.count; canonical = Int32Array.from({ length: stationCount }, (nothing, station) => station);
    const walks = await open(country.footpaths.file.file), stations = await open(country.stations.file.file);
    footpaths = { offsets: await unpackStream(walks, "footpath_offsets"), targets: await unpackStream(walks, "footpath_targets"), seconds: await unpackStream(walks, "footpath_seconds") };
    changes = { stationRows: await unpackStream(stations, "change_row"), rows: await unpackStream(stations, "change_rows") };
    sources = [{ file: country.stations.file.file, offset: 0 }];
    for (const each of kinds) { const container = await open(dayFiles(country.days[each])), day = {}; for (const name of Object.keys(container.streams)) day[name] = await unpackStream(container, name); days.push(day); }
  }
  const nameOf = new Array(stationCount), latitude = new Float64Array(stationCount), longitude = new Float64Array(stationCount), decoder = new TextDecoder();
  for (const { file, offset } of sources) {
    const container = await open(file), offsets = await unpackStream(container, "name_offsets"), bytes = await unpackStream(container, "names_utf8"), north = await unpackStream(container, "latitude_e7"), east = await unpackStream(container, "longitude_e7");
    for (let at = 0; at < north.length; at++) { nameOf[offset + at] = decoder.decode(bytes.subarray(offsets[at], offsets[at + 1])); latitude[offset + at] = north[at] / 1e7; longitude[offset + at] = east[at] / 1e7; }
  }
  return { ...hopsOf(days), stationCount, canonical, footpaths, changes, nameOf, latitude, longitude, names, kind };
}

function hopsOf(days) {
  const window = [[DAY, Infinity, -DAY], [0, 2 * DAY, 0], [0, DAY, DAY]], starts = new Int32Array(2 * DAY + 1);
  let firstTrip = 0;
  const bases = days.map((day) => { const base = firstTrip; firstTrip += day.trip_hops.length; return base; });
  const tripMode = new Uint8Array(firstTrip);
  days.forEach((day, number) => tripMode.set(day.trip_mode, bases[number]));
  const walkThrough = (use) => days.forEach((day, number) => {
    const [from, to, shift] = window[number], longRide = new Map(), longStay = new Map(), other = new Map();
    const pairs = (map, hops, values) => { if (hops) for (let at = 0; at < hops.length; at++) map.set(hops[at], values[at]); };
    pairs(longRide, day.long_ride_hop, day.long_ride_seconds); pairs(longStay, day.long_dwell_hop, day.long_dwell_seconds); pairs(other, day.mismatch_hop, day.mismatch_station);
    for (let trip = 0, hop = 0; trip < day.trip_hops.length; trip++) {
      let station = day.trip_first_station[trip], time = day.trip_start_time[trip];
      for (let step = 0; step < day.trip_hops[trip]; step++, hop++) {
        if (step) time += longStay.has(hop) ? longStay.get(hop) : day.hop_dwell[hop];
        if (other.has(hop)) station = other.get(hop);
        const next = day.hop_arrival_station[hop], arrives = time + (longRide.has(hop) ? longRide.get(hop) : day.hop_ride[hop]);
        if (time >= from && time < to) use(bases[number] + trip, station, next, time + shift, arrives + shift, day.hop_flags[hop]);
        station = next; time = arrives;
      }
    }
  });
  walkThrough((trip, a, b, leaves) => { starts[leaves + 1]++; });
  for (let second = 0; second < 2 * DAY; second++) starts[second + 1] += starts[second];
  const total = starts[2 * DAY], free = starts.slice(), table = { total, starts, tripMode, trip: new Int32Array(total), from: new Int32Array(total), to: new Int32Array(total), leaves: new Int32Array(total), arrives: new Int32Array(total), flags: new Uint8Array(total) };
  walkThrough((trip, a, b, leaves, arrives, flags) => { const at = free[leaves]++; table.trip[at] = trip; table.from[at] = a; table.to[at] = b; table.leaves[at] = leaves; table.arrives[at] = arrives; table.flags[at] = flags; });
  return table;
}

// Earliest arrival from access [[station, seconds]] to egress Map(station -> seconds), leaving at a second of today or tomorrow.
export function search(data, access, egress, start) {
  const { stationCount, footpaths, changes: { stationRows, rows }, tripMode } = data, ready = data.ready ||= new Int32Array(3 * stationCount), via = data.via ||= new Int32Array(3 * stationCount), boarded = data.boarded ||= new Int32Array(tripMode.length);
  ready.fill(NEVER); boarded.fill(-1);
  const part = (station, mode) => rows[4 * stationRows[station] + mode], extra = (station, mode) => (mode === 2 ? rows[4 * stationRows[station] + 3] : 0);
  for (const [station, walk] of access) for (let mode = 0; mode < 3; mode++) if (start + walk < ready[3 * station + mode]) { ready[3 * station + mode] = start + walk; via[3 * station + mode] = -1; }
  let best = NEVER, last = -1;
  for (let hop = data.starts[Math.min(start, 2 * DAY)]; hop < data.total && data.leaves[hop] < best; hop++) {
    const trip = data.trip[hop], mode = tripMode[trip], from = data.from[hop];
    if (boarded[trip] < 0) { if (!(data.flags[hop] & 1) || ready[3 * from + mode] > data.leaves[hop]) continue; boarded[trip] = hop; }
    if (!(data.flags[hop] & 2)) continue;
    const to = data.to[hop], at = data.arrives[hop], walk = egress.get(to);
    if (walk !== undefined && at + walk < best) { best = at + walk; last = hop; }
    const offer = (station, next, time) => { if (time < ready[3 * station + next]) { ready[3 * station + next] = time; via[3 * station + next] = hop; } };
    for (let next = 0; next < 3; next++) offer(to, next, at + part(to, mode) + extra(to, mode) + part(to, next) + extra(to, next));
    for (let path = footpaths.offsets[to]; path < footpaths.offsets[to + 1]; path++) { const there = footpaths.targets[path]; for (let next = 0; next < 3; next++) offer(there, next, at + part(to, mode) + part(there, next) + Math.max(footpaths.seconds[path], extra(to, mode) + extra(there, next))); }
  }
  if (best === NEVER) return null;
  const legs = [];
  for (let hop = last; hop >= 0;) { const board = boarded[data.trip[hop]]; legs.unshift({ from: data.from[board], leaves: data.leaves[board], to: data.to[hop], arrives: data.arrives[hop], mode: tripMode[data.trip[hop]] }); hop = via[3 * data.from[board] + tripMode[data.trip[hop]]]; }
  return { arrival: best, legs };
}

let tilesOf = null;
async function accessOf(data, point) {
  if (!globalThis.h3) globalThis.h3 = createRequire(import.meta.url)(path.join(root, "docs/vendor", fs.readdirSync(path.join(root, "docs/vendor")).find((file) => /^h3.*js$/.test(file))));
  const { tileAt } = await import(site + "tiles.js"), { countries } = index;
  if (!tilesOf) {
    tilesOf = [];
    for (const name of data.names) for (const size of ["split", "coarse"]) {
      const parts = name === "germany" ? (size === "split" ? manifest.finer_tiles.groups.split.parts : manifest.tiles.parts) : countries[name].tiles[size].parts;
      const offset = name === "germany" ? 0 : data.offsets ? data.offsets[name] : 0;
      for (const each of parts) tilesOf.push({ size: size === "split" ? 9 : 8, offset, name, file: each.file.file });
    }
  }
  for (const size of [9, 8]) {
    const wanted = globalThis.h3.latLngToCell(point[0], point[1], size), high = parseInt(wanted.slice(0, -8), 16), low = parseInt(wanted.slice(-8), 16);
    for (const each of tilesOf.filter((other) => other.size === size)) {
      each.container ||= await open(each.file); each.high ||= await unpackStream(each.container, "h3_high"); each.low ||= await unpackStream(each.container, "h3_low");
      for (let tile = 0; tile < each.high.length; tile++) if (each.high[tile] === high && each.low[tile] === low) {
        const offsets = await unpackStream(each.container, "access_offsets"), stations = await unpackStream(each.container, "access_stations"), seconds = await unpackStream(each.container, "access_seconds"), list = [];
        for (let at = offsets[tile]; at < offsets[tile + 1]; at++) list.push([data.canonical[each.offset + stations[at]], seconds[at]]);
        const [lat, lon] = globalThis.h3.cellToLatLng(wanted);
        return { list, centre: [lat, lon] };
      }
    }
  }
  return null;
}
export async function stops(data, text) {
  if (text[0] === "@") { const found = await accessOf(data, text.slice(1).split(",").map(Number)); if (!found) throw new Error("no tile at " + text); return found; }
  if (text[0] === "#") {                                                                    // all stops within some metres of a point
    const [lat, lon, metres = 250] = text.slice(1).split(",").map(Number), near = [];
    for (let station = 0; station < data.stationCount; station++) if (Math.hypot(data.latitude[station] - lat, (data.longitude[station] - lon) * Math.cos(lat * Math.PI / 180)) * 111195 < metres) near.push([data.canonical[station], 0]);
    if (!near.length) throw new Error("no stop near " + text);
    return { list: near };
  }
  const isPart = text[0] === "~", wanted = isPart ? text.slice(1).toLowerCase() : text, list = [];
  data.used ||= (() => { const used = new Uint8Array(data.stationCount); for (let hop = 0; hop < data.total; hop++) { used[data.from[hop]] = 1; used[data.to[hop]] = 1; } return used; })();
  for (let station = 0; station < data.stationCount; station++) if (data.used[station] && (isPart ? data.nameOf[station].toLowerCase().includes(wanted) : data.nameOf[station] === wanted)) list.push([station, 0]);
  if (!list.length) throw new Error("no stop " + text);
  return { list };
}
const describe = (data, leg) => ["bus/tram", "metro/S", "train"][leg.mode] + " " + data.nameOf[leg.from] + " " + clock(leg.leaves) + " > " + data.nameOf[leg.to] + " " + clock(leg.arrives);
function direct(a, b) { if (!a.centre || !b.centre) return NEVER; const r = Math.PI / 180, h = Math.sin((b.centre[0] - a.centre[0]) * r / 2) ** 2 + Math.cos(a.centre[0] * r) * Math.cos(b.centre[0] * r) * Math.sin((b.centre[1] - a.centre[1]) * r / 2) ** 2; return Math.ceil(2 * 6371008.8 * Math.asin(Math.sqrt(h)) * 1.33 / (4.8 / 3.6)); }

export async function hourlyMeans(data, from, to) {
  const walk = direct(from, to), egress = new Map(to.list), sums = new Float64Array(24), capped = DAY;
  for (let at = 0; at < DAY;) {
    const found = search(data, from.list, egress, at), first = found ? found.legs[0] : null;
    const until = found ? Math.max(at, first.leaves - Math.min(...from.list.filter(([station]) => station === first.from).map((entry) => entry[1]))) : DAY - 1;
    for (; at <= until && at < DAY; at++) sums[Math.floor(at / 3600)] += Math.min(walk, capped, found ? found.arrival - at : capped);
  }
  return Array.from(sums, (sum) => sum / 3600 / 60);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [countryList, kind, ...rest] = process.argv.slice(2), [first, second, times] = rest, data = await load(countryList.split(","), kind);
  localShift = shiftOf(data.names);
  if (countryList.includes("germany")) { data.offsets = { germany: 0 }; let offset = manifest.stations.count; for (const key of Object.keys(index.countries)) if (data.names.includes(key)) { data.offsets[key] = offset; offset += index.countries[key].stations.count; } }
  if (first === "find") { for (const text of [second, times].concat(process.argv.slice(7)).filter(Boolean)) { try { for (const [station] of (await stops(data, "~" + text)).list.slice(0, 25)) console.log(data.nameOf[station], data.latitude[station].toFixed(4), data.longitude[station].toFixed(4)); } catch (error) { console.log(error.message); } } process.exit(0); }
  for (const [from, to, time] of first.endsWith(".json") ? JSON.parse(fs.readFileSync(first)) : rest.join("\n").split("\n|\n").map((query) => query.split("\n"))) {
    console.log("\n## " + from + " -> " + to + "  " + kind + " " + time);
    try {
      const a = await stops(data, from), b = await stops(data, to);
      if (time === "mean") { const means = await hourlyMeans(data, a, b); console.log("   " + means.map((value) => value.toFixed(1)).join(" ") + "  | day " + (means.reduce((x, y) => x + y) / 24).toFixed(1)); continue; }
      const [start, end] = time.split("-").map((text) => { const [h, m] = text.split(":").map(Number); return h * 3600 + m * 60 - localShift; }), egress = new Map(b.list), rows = [];
      for (let at = start; at <= (end ?? start);) {
        const found = search(data, a.list, egress, at);
        if (!found || (end !== undefined && found.legs[0].leaves > end)) { if (!found) console.log("   none after " + clock(at)); break; }
        const row = { found, leaves: found.legs[0].leaves, arrival: found.arrival };
        if (rows.length && rows[rows.length - 1].arrival === row.arrival) rows.pop();                 // leaving later, arriving as early
        rows.push(row); if (end === undefined) break;
        at = row.leaves + 1;
      }
      for (const { found, leaves, arrival } of rows) console.log("   " + clock(leaves) + "-" + clock(arrival) + " (" + Math.round((arrival - leaves) / 60) + " min): " + found.legs.map((leg) => describe(data, leg)).join("; "));
    } catch (error) { console.log("   " + error.message); }
  }
}
