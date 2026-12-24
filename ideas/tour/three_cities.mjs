// How much too long are the map's times in a town whose own buses are missing in the data?
// The buses of towns that have them are taken out, and the times are compared: with them and without.
//   node --max-old-space-size=6000 hidden.mjs <inputs> <engine.wasm> <engine_host.mjs> <residents.f32> [<radius in km that all stops of a town bus lie in, 7> <town|all: also every other bus that calls in the town>]
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [folder, engineFile, hostFile, residentFile, radius = 7, which = "town"] = process.argv.slice(2), { startEngine, NEVER, TO_PLACE, FROM_PLACE } = await import(pathToFileURL(path.resolve(hostFile)).href);
const TYPES = { 1: Uint8Array, 2: Uint16Array, 4: Int32Array };
function read(name) { const b = fs.readFileSync(path.join(folder, name + ".bin")), out = {}; for (let n = 0; n < b.readUInt32LE(12); n++) { const at = 64 + 40 * n, from = b.readUInt32LE(at + 32), copy = new Uint8Array(b.readUInt32LE(at + 36)); copy.set(b.subarray(from, from + copy.length)); out[b.toString("latin1", at, at + 24).replace(/\0/g, "")] = new TYPES[b.readUInt32LE(at + 24) & 255](copy.buffer); } return out; }
const paths = read("footpaths"), changes = read("stations"), tiles = read("tiles"), week = read("weekday");
// Main stations of middle-sized towns, by hand to about 100 m: [latitude, longitude].
const kmTo = (latitude, longitude, [y, x]) => Math.hypot((latitude - y) * 111.2, (longitude - x) * 111.2 * Math.cos(y * Math.PI / 180));
const stationCount = paths.footpath_offsets.length - 1;      // a station lies about where the tile with the shortest walk to it lies
const count = tiles.latitude_e7.length;
const host = await startEngine({ count: stationCount, footpath_offsets: paths.footpath_offsets, footpath_targets: paths.footpath_targets, footpath_seconds: Int32Array.from(paths.footpath_seconds), change_row: changes.change_row, change_rows: changes.change_rows }, 65536, path.resolve(engineFile));
const table = host.loadTable(week);
const residents = residentFile === "-" ? tiles.population : new Float32Array(new Uint8Array(fs.readFileSync(residentFile)).buffer);
const walksOf = (t) => { const list = []; for (let e = tiles.access_offsets[t]; e < tiles.access_offsets[t + 1]; e++) list.push([tiles.access_stations[e], tiles.access_seconds[e]]); return list; };
const point = (t) => [tiles.latitude_e7[t] / 1e7, tiles.longitude_e7[t] / 1e7];


const CITIES = { Hamburg: [53.5528, 10.0067], Berlin: [52.5251, 13.3694], Munich: [48.1402, 11.5583], Cologne: [50.9430, 6.9589], Frankfurt: [50.1070, 8.6632], Stuttgart: [48.7841, 9.1816], Leipzig: [51.3455, 12.3821], Dresden: [51.0403, 13.7320], Hanover: [52.3766, 9.7414], Nuremberg: [49.4457, 11.0830], Bremen: [53.0834, 8.8137], Freiburg: [47.9977, 7.8414], Rostock: [54.0783, 12.1311], Erfurt: [50.9725, 11.0381], Munster: [51.9565, 7.6349], Saarbrucken: [49.2411, 6.9910], Kiel: [54.3148, 10.1318] };
const STOPS = { ...CITIES, Kassel: [51.3127, 9.4470], Gottingen: [51.5366, 9.9267], Fulda: [50.5547, 9.6841], Wurzburg: [49.8018, 9.9358], Halle: [51.4776, 11.9871], Mannheim: [49.4794, 8.4698], Magdeburg: [52.1304, 11.6270], Bielefeld: [52.0292, 8.5327], Dortmund: [51.5178, 7.4593], Regensburg: [49.0117, 12.0993] };
const nearestTile = ([la, lo]) => { let best = -1, d = 1e9; for (let t = 0; t < count; t++) { const e = Math.hypot(tiles.latitude_e7[t] / 1e7 - la, (tiles.longitude_e7[t] / 1e7 - lo) * .63); if (e < d) { d = e; best = t; } } return best; };
const goals = []; let all = 0; const limit = Number(tiles.first_foreign?.[0] || count); for (let t = 0; t < limit; t += 97) if (residents[t] > 0) goals.push(t);
const cityTiles = Object.values(STOPS).map(nearestTile), asked = [...cityTiles, ...goals], T = {}, HOURS = [6,7,8,9,10,11,12,13,14,15,16,17,18,19], W = (h) => (h < 10 || h > 15 ? .4 / 1.6 * 2 / 4 * 1 : 0) ;
const mean = (v, i) => { let m = 0, d = 0, e = 0; for (const h of [6,7,8,9]) m += v[24*i+h] / 4; for (const h of [10,11,12,13,14,15]) d += v[24*i+h] / 6; for (const h of [16,17,18,19]) e += v[24*i+h] / 4; return (2*m + d + 2*e) / 5; };
for (const [name, p] of Object.entries(CITIES)) { host.chooseDays(table, table, table); host.scan(FROM_PLACE, walksOf(nearestTile(p)), true); const v = host.evaluateTiles(asked.map((t) => ({ access: walksOf(t), directWalkSeconds: NEVER })), 0).slice(); T[name] = asked.map((t, i) => mean(v, i)); }
const names = Object.keys(CITIES), stops = Object.keys(STOPS), out = [], f = (x) => Math.floor(Math.round(x) / 60) + ":" + String(Math.round(x) % 60).padStart(2, "0");
for (let a = 0; a < names.length; a++) for (let b = a + 1; b < names.length; b++) for (let c = b + 1; c < names.length; c++) { const g = [names[a], names[b], names[c]], la = g.reduce((s, n) => s + CITIES[n][0], 0) / 3, lo = g.reduce((s, n) => s + CITIES[n][1], 0) / 3;
  const mid = []; goals.forEach((t, i) => { const [x, y] = point(t); if (Math.hypot(x - la, (y - lo) * .63) * 111 < 15) mid.push(g.reduce((s, n) => s + T[n][cityTiles.length + i], 0) / 3); }); mid.sort((x, y) => x - y); if (mid.length < 4) continue;
  const each = stops.map((s, i) => [s, g.reduce((q, n) => q + T[n][i], 0) / 3, Math.max(...g.map((n) => T[n][i])), g.map((n) => f(T[n][i])).join("/"), Math.round(Math.hypot(STOPS[s][0] - la, (STOPS[s][1] - lo) * .63) * 111)]).filter((e) => !g.includes(e[0])).sort((x, y) => x[1] - y[1]);
  out.push([mid[mid.length >> 1] - each[0][1], g.join(", "), "middle " + la.toFixed(2) + "," + lo.toFixed(2) + " = " + f(mid[mid.length >> 1]) + " (" + mid.length + " tiles)", each.slice(0, 3).map((e) => e[0] + " " + f(e[1]) + " [" + e[3] + "] " + e[4] + " km off").join("; ")]); }
out.sort((x, y) => y[0] - x[0]); console.log(out.length); for (const o of out.slice(0, 25)) console.log(Math.round(o[0]), o.slice(1).join(" | ")); for (const w of ["Hamburg, Munich, Cologne", "Hamburg, Berlin, Munich", "Berlin, Munich, Cologne", "Berlin, Munich, Frankfurt", "Hamburg, Munich, Leipzig"]) { const o = out.find((q) => q[1] === w); if (o) console.log("*", Math.round(o[0]), o.slice(1).join(" | ")); }
process.exit(0);
