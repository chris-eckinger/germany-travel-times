// How many letters until the wanted train station is in the list? ("minimal keystrokes", query auto-completion)
//   node fewer_letters.mjs <folder with the page's search.js, typing.js, settings.js, data.js> <built stations.bin> <weekday.bin> <tiles.bin> <residents.f32> [wishes = 400]
// Wishes: "home" = the train station nearest to a resident drawn at random, at most 5 km away; "trip" = a train station drawn by its departures on a weekday.
// Typed is the station's name from its first letter. Found = an entry of the list within 1.2 km of it.
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [folder, stationFile, dayFile, tileFile, residentFile, wishes = "400"] = process.argv.slice(2);
const { searchStations } = await import(pathToFileURL(path.resolve(folder, "search.js")).href);
const TYPES = { 1: Uint8Array, 2: Uint16Array, 4: Int32Array };
function read(file) { const b = fs.readFileSync(file), out = {}; for (let n = 0; n < b.readUInt32LE(12); n++) { const at = 64 + 40 * n, from = b.readUInt32LE(at + 32), copy = new Uint8Array(b.readUInt32LE(at + 36)); copy.set(b.subarray(from, from + copy.length)); out[b.toString("latin1", at, at + 24).replace(/\0.*/s, "")] = new TYPES[b[at + 24]](copy.buffer); } return out; }
const { readContainerDirectory, unpackStream } = await import(pathToFileURL(path.resolve(folder, "data.js")).href), packed = readContainerDirectory(new Uint8Array(fs.readFileSync(stationFile)).buffer), s = {};
for (const name of ["latitude_e7", "longitude_e7", "train_station", "name_offsets", "names_utf8"]) s[name] = await unpackStream(packed, name);
const day = read(dayFile), tiles = read(tileFile), decoder = new TextDecoder(), count = s.latitude_e7.length;
const nameOf = (i) => decoder.decode(s.names_utf8.subarray(s.name_offsets[i], s.name_offsets[i + 1]));
const stations = { count, latitudeE7: s.latitude_e7, longitudeE7: s.longitude_e7, trainStation: s.train_station, nameOf, simplifiedNames: null };
const km = (a, b, c, d) => Math.hypot((a - c) * 111.2, (b - d) * 111.2 * Math.cos(a * Math.PI / 180));
// departures of all vehicles at each station on the weekday, then those within 300 m added up: a station has several entries
const departures = new Float64Array(count); let hop = 0;
day.trip_hops.forEach((hops, trip) => { let at = day.trip_first_station[trip]; for (let h = 0; h < hops; h++, hop++) { departures[at] += 1; at = day.hop_arrival_station[hop]; } });
const isAnyLetter = searchStations(stations, "a", () => true, true) && stations.simplifiedNames;       // fills the simplified names of train stations
const trains = []; for (let i = 0; i < count; i++) if (s.train_station[i] && isAnyLetter[i] && !/\bgr$/.test(isAnyLetter[i])) trains.push({ id: i, name: isAnyLetter[i], label: nameOf(i), latitude: s.latitude_e7[i] / 1e7, longitude: s.longitude_e7[i] / 1e7, own: departures[i] });
const cells = new Map(), cellOf = (x) => Math.floor(x.latitude * 100) + "," + Math.floor(x.longitude * 60); for (const x of trains) { const c = cellOf(x); (cells.get(c) || cells.set(c, []).get(c)).push(x); }
for (const x of trains) { x.weight = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const y of cells.get((Math.floor(x.latitude * 100) + a) + "," + (Math.floor(x.longitude * 60) + b)) || []) if (km(x.latitude, x.longitude, y.latitude, y.longitude) < 0.3) x.weight += y.own; }
const served = trains.filter((x) => x.weight > 0); console.error(trains.length, "train stations,", served.length, "with departures");
const rb = fs.readFileSync(residentFile), residents = new Float32Array(rb.buffer.slice(rb.byteOffset, rb.byteOffset + rb.length));
const isNear = (a, b) => km(a.latitude, a.longitude, b.latitude, b.longitude) < 1.2;
const top = (list) => { const out = []; for (const x of list) { if (!out.some((y) => y.name === x.name || km(x.latitude, x.longitude, y.latitude, y.longitude) < 0.4)) out.push(x); if (out.length === 7) break; } return out; };
const MAIN = /\b(hbf|hauptbahnhof|centraal|central|centrale|centralstation|hl n|hlavni nadrazi|hovedbanegard)\b/;
for (const x of served) { x.typed = x.name.replace(/^(s u|s|u) /, ""); x.isMain = MAIN.test(x.name); x.town = x.typed.split(" ")[0]; x.around = 0; }
// residents within 5 km of each station
{ const grid = new Map(); for (let t = 0; t < tiles.latitude_e7.length; t++) { const r = residents[t]; if (!(r > 0)) continue; const c = Math.floor(tiles.latitude_e7[t] / 5e5) + "," + Math.floor(tiles.longitude_e7[t] / 7.5e5); (grid.get(c) || grid.set(c, []).get(c)).push(t); }
  for (const x of served) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const t of grid.get((Math.floor(x.latitude * 20) + a) + "," + (Math.floor(x.longitude * 1e7 / 7.5e5) + b)) || []) if (km(x.latitude, x.longitude, tiles.latitude_e7[t] / 1e7, tiles.longitude_e7[t] / 1e7) < 5) x.around += residents[t]; }
const starts = (q, value) => { const whole = [], inner = []; for (const x of served) { if (x.typed.startsWith(q)) whole.push(x); else if (x.name.includes(" " + q)) inner.push(x); } const by = (a, b) => value(b) - value(a); return [whole.sort(by), inner.sort(by)]; };
const once = ([whole, inner], q) => { const seen = new Set(), rest = [], first = whole.filter((x) => { const town = x.typed.slice(0, (x.typed + " ").indexOf(" ", q.length)); if (seen.has(town)) { rest.push(x); return false; } seen.add(town); return true; }); return [first, rest, inner]; };
const mains = (x) => x.weight * (x.isMain ? 10 : 1), people = (x) => x.around * (x.isMain ? 10 : 1) + x.weight / 1e6;
const ways = {
  today: (q) => searchStations(stations, q, () => true, true),
  todayBusiest: (q) => top([...starts(q, (x) => (x.isMain ? 1e9 : 0) + x.weight)].flat()),   // main stations first, as today, but the busiest before the others
  busiest: (q) => top(starts(q, (x) => x.weight).flat()),
  mainTen: (q) => top(starts(q, mains).flat()),                                              // departures, those of a main station count ten times
  mainTenOnce: (q) => top(once(starts(q, mains), q).flat()),                                 // the same, each town once first
  peopleOnce: (q) => top(once(starts(q, people), q).flat()),                                 // residents within 5 km instead of departures
};
let state = 12345; const random = () => (state = (state * 1103515245 + 12345) % 2147483648) / 2147483648;
 const drawer = (weights) => { const sum = new Float64Array(weights.length + 1); weights.forEach((w, i) => { sum[i + 1] = sum[i] + (w > 0 ? w : 0); }); return () => { const at = random() * sum.at(-1); let lo = 0, hi = weights.length; while (lo < hi) { const m = (lo + hi) >> 1; if (sum[m + 1] <= at) lo = m + 1; else hi = m; } return lo; }; };
const drawTile = drawer(residents), drawStation = drawer(served.map((x) => x.own));
const wish = { home: () => { for (;;) { const t = drawTile(), la = tiles.latitude_e7[t] / 1e7, lo = tiles.longitude_e7[t] / 1e7; let best = null, d = 5; for (const x of served) { const e = km(la, lo, x.latitude, x.longitude); if (e < d) { d = e; best = x; } } if (best) return best; } }, trip: () => served[drawStation()] };
const cache = {}, out = { ways: Object.keys(ways), rows: [] };
for (const kind of Object.keys(wish)) for (let n = 0; n < Number(wishes); n++) {
  const want = wish[kind](), row = { kind, name: want.label, length: want.typed.length, rank: {} };
  for (const way of Object.keys(ways)) { row.rank[way] = []; for (let l = 1; l <= Math.min(want.typed.length, 14); l++) { const q = want.typed.slice(0, l); if (q.endsWith(" ")) { row.rank[way].push(row.rank[way].at(-1)); continue; } const list = (cache[way + q] ||= ways[way](q)); row.rank[way].push(list.findIndex((x) => isNear(x, want)) + 1); } }
  out.rows.push(row);
}
console.log(JSON.stringify(out));
// what a list for the first letters would cost: names, places (about 100 m) and order of the train stations, one row per place and name
const { gzipSync } = await import("node:zlib"), rows = served.slice().sort((a, b) => b.weight - a.weight), kept = []; { const seen = new Set(); for (const x of rows) { const k = x.typed + "|" + x.latitude.toFixed(2) + x.longitude.toFixed(2); if (!seen.has(k)) { seen.add(k); kept.push(x); } } }
const text = kept.map((x) => x.label).join("\n"), places = Int16Array.from(kept.flatMap((x) => [Math.round(x.latitude * 1000) - 50000, Math.round(x.longitude * 1000)])); console.error(kept.length, "rows,", gzipSync(text, { level: 9 }).length + gzipSync(new Uint8Array(places.buffer), { level: 9 }).length, "bytes packed");
for (const way of ["today", "todayBusiest"]) { const times = ["m", "ma", "man", "mann", "b", "be", "ber", "s", "st", "stu"].map((q) => { const t = performance.now(); ways[way](q); return performance.now() - t; }).sort((a, b) => a - b); console.error(way, "ms per letter: middle", times[5].toFixed(1), "slowest", times.at(-1).toFixed(1)); }
