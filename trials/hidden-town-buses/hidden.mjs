// How much too long are the map's times in a town whose own buses are missing in the data?
// The buses of towns that have them are taken out, and the times are compared: with them and without.
//   node --max-old-space-size=6000 hidden.mjs <inputs> <engine.wasm> <engine_host.mjs> <residents.f32> [<radius in km that all stops of a town bus lie in, 7> <town|all: also every other bus that calls in the town>]
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [folder, engineFile, hostFile, residentFile, radius = 7, which = "town"] = process.argv.slice(2), { startEngine, NEVER, TO_PLACE } = await import(pathToFileURL(path.resolve(hostFile)).href);
const TYPES = { 1: Uint8Array, 2: Uint16Array, 4: Int32Array };
function read(name) { const b = fs.readFileSync(path.join(folder, name + ".bin")), out = {}; for (let n = 0; n < b.readUInt32LE(12); n++) { const at = 64 + 40 * n, from = b.readUInt32LE(at + 32), copy = new Uint8Array(b.readUInt32LE(at + 36)); copy.set(b.subarray(from, from + copy.length)); out[b.toString("latin1", at, at + 24).replace(/\0/g, "")] = new TYPES[b.readUInt32LE(at + 24) & 255](copy.buffer); } return out; }
const paths = read("footpaths"), changes = read("stations"), tiles = read("tiles"), week = read("weekday");
// Main stations of middle-sized towns, by hand to about 100 m: [latitude, longitude].
const TOWNS = { Marburg: [50.8193, 8.7743], Bamberg: [49.9005, 10.8993], Bayreuth: [49.9525, 11.5790], Hildesheim: [52.1605, 9.9531], Celle: [52.6208, 10.0632], Lüneburg: [53.2495, 10.4198], Fulda: [50.5546, 9.6841], Passau: [48.5737, 13.4510], Landshut: [48.5475, 12.1358], Trier: [49.7569, 6.6523], Flensburg: [54.7741, 9.4366], Kempten: [47.7130, 10.3168], Konstanz: [47.6586, 9.1772], Greifswald: [54.0925, 13.3700], Schweinfurt: [50.0353, 10.2122], Tübingen: [48.5157, 9.0553], Weimar: [50.9916, 11.3264], Göttingen: [51.5366, 9.9266], Gießen: [50.5798, 8.6631], Neumünster: [54.0761, 9.9804] };
const FAR = { Frankfurt: [50.1070, 8.6638], Berlin: [52.5250, 13.3694] };
const kmTo = (latitude, longitude, [y, x]) => Math.hypot((latitude - y) * 111.2, (longitude - x) * 111.2 * Math.cos(y * Math.PI / 180));
const stationCount = paths.footpath_offsets.length - 1, tileOf = new Int32Array(stationCount).fill(-1), walk = new Uint16Array(stationCount).fill(65535);      // a station lies about where the tile with the shortest walk to it lies
const count = tiles.latitude_e7.length;
for (let t = 0; t < count; t++) for (let e = tiles.access_offsets[t]; e < tiles.access_offsets[t + 1]; e++) { const s = tiles.access_stations[e]; if (tiles.access_seconds[e] < walk[s]) { walk[s] = tiles.access_seconds[e]; tileOf[s] = t; } }
const names = Object.keys(TOWNS), townOf = new Int8Array(stationCount).fill(-1);
for (let s = 0; s < stationCount; s++) if (tileOf[s] >= 0) names.forEach((name, n) => { if (kmTo(tiles.latitude_e7[tileOf[s]] / 1e7, tiles.longitude_e7[tileOf[s]] / 1e7, TOWNS[name]) < Number(radius)) townOf[s] = n; });
const hidden = Uint8Array.from(week.hop_flags), taken = names.map(() => 0), kept = names.map(() => 0);
for (let trip = 0, hop = 0; trip < week.trip_hops.length; trip++) { const hops = week.trip_hops[trip], town = townOf[week.trip_first_station[trip]]; let isTown = town >= 0 && week.trip_mode[trip] === 0, touches = town; for (let n = hop; n < hop + hops; n++) { const at = townOf[week.hop_arrival_station[n]]; if (at !== town) isTown = false; if (at >= 0) touches = at; }
  if (which === "all" && touches >= 0 && week.trip_mode[trip] === 0) { taken[touches]++; hidden.fill(0, hop, hop + hops); }
  else if (isTown) { taken[town]++; hidden.fill(0, hop, hop + hops); } else if (touches >= 0 && week.trip_mode[trip] === 0) kept[touches]++; hop += hops; }
const host = await startEngine({ count: stationCount, footpath_offsets: paths.footpath_offsets, footpath_targets: paths.footpath_targets, footpath_seconds: Int32Array.from(paths.footpath_seconds), change_row: changes.change_row, change_rows: changes.change_rows }, 65536, path.resolve(engineFile));
const tables = [host.loadTable(week), host.loadTable(Object.assign({}, week, { hop_flags: hidden }))];
const rb = fs.readFileSync(residentFile), residents = new Float32Array(rb.buffer.slice(rb.byteOffset, rb.byteOffset + rb.length));
const walksOf = (t) => { const list = []; for (let e = tiles.access_offsets[t]; e < tiles.access_offsets[t + 1]; e++) list.push([tiles.access_stations[e], tiles.access_seconds[e]]); return list; };
const point = (t) => [tiles.latitude_e7[t] / 1e7, tiles.longitude_e7[t] / 1e7];
const homesOf = names.map((name) => { const list = []; for (let t = 0; t < count; t++) if (residents[t] > 0 && Math.abs(point(t)[0] - TOWNS[name][0]) < 0.06 && kmTo(...point(t), TOWNS[name]) < 5) list.push(t); return list; });
const nearest = (where) => { let best = Infinity, at = -1; for (let t = 0; t < count; t++) if (residents[t] > 0) { const d = kmTo(...point(t), where); if (d < best) { best = d; at = t; } } return at; };
function times(place, homes) {      // per home, the mean from 6 to 22 o'clock, with and without the town buses
  return tables.map((table) => { host.chooseDays(table, table, table); host.scan(TO_PLACE, walksOf(place), true); const v = host.evaluateTiles(homes.map((t) => ({ access: walksOf(t), directWalkSeconds: NEVER })), 0).slice(); return homes.map((t, i) => { const foot = kmTo(...point(t), point(place)) * 975 / 60; let sum = 0; for (let h = 6; h < 22; h++) sum += Math.min(v[24 * i + h], foot, 1440); return sum / 16; }); }); }
const spread = (list) => { const sorted = list.filter((one) => one[1] > 0).sort((a, b) => a[0] - b[0]), all = sorted.reduce((sum, one) => sum + one[1], 0), at = (share) => { let sum = 0; for (const [v, w] of sorted) { sum += w; if (sum >= share * all) return v; } }; return { mean: sorted.reduce((sum, [v, w]) => sum + v * w, 0) / all, half: at(0.5), nine: at(0.9), ten: 100 * sorted.reduce((sum, [v, w]) => sum + (v >= 10 ? w : 0), 0) / all }; };
const farTimes = {}; for (const [far, where] of Object.entries(FAR)) farTimes[far] = times(nearest(where), homesOf.flat());
const everybody = { station: [], Frankfurt: [], Berlin: [] }; let from = 0; const row = (s) => [s.mean, s.half, s.nine, s.ten].map((v) => v.toFixed(1)).join(" ");
console.log("town | town buses taken out | buses kept | residents | average to its station with, without | later: mean, half of the people below, 9 of 10 below, % at 10 min or more: to the station | to Frankfurt | to Berlin");
names.forEach((name, n) => { const homes = homesOf[n], own = times(nearest(TOWNS[name]), homes), later = { station: homes.map((t, i) => [own[1][i] - own[0][i], residents[t]]) }; for (const far in FAR) later[far] = homes.map((t, i) => [farTimes[far][1][from + i] - farTimes[far][0][from + i], residents[t]]); from += homes.length;
  const people = homes.reduce((sum, t) => sum + residents[t], 0), mean = (v) => (homes.reduce((sum, t, i) => sum + v[i] * residents[t], 0) / people).toFixed(1); if (taken[n] >= 100) for (const key in later) everybody[key].push(...later[key]);
  console.log([name, taken[n], kept[n], Math.round(people), mean(own[0]) + " " + mean(own[1]), ...Object.values(later).map((one) => row(spread(one)))].join(" | ")); });
for (const key in everybody) console.log("all towns,", key, row(spread(everybody[key])));
for (const [low, high] of [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]]) { const at = homesOf.flatMap((homes, n) => homes.map((t) => kmTo(...point(t), TOWNS[names[n]]))); console.log("home " + low + " to " + high + " km from the station:", ...Object.keys(everybody).map((key) => key + " " + row(spread(everybody[key].filter((_, i) => at[i] >= low && at[i] < high))) + " |")); }
process.exit(0);
