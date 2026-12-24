// What does the map gain when buses may be changed at once at the stops where the timetable makes them meet?
//   node --max-old-space-size=5000 meetings.mjs <inputs> <engine.wasm> <engine_host.mjs> <residents.f32> <picked.json> <first place> <places> [<latitude,longitude;...> instead of drawn places]
// inputs and places as for trials/town-or-street. picked.json: {"all": [station numbers], "away": [those without trains near]}
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [folder, engineFile, hostFile, residentFile, pickFile, first, places, near] = process.argv.slice(2);
const { startEngine, randomSource, NEVER, TO_PLACE } = await import(pathToFileURL(path.resolve(hostFile)).href);
const TYPES = { 1: Uint8Array, 2: Uint16Array, 4: Int32Array };
function read(name) { const b = fs.readFileSync(path.join(folder, name + ".bin")), out = {}; for (let n = 0; n < b.readUInt32LE(12); n++) { const at = 64 + 40 * n, from = b.readUInt32LE(at + 32), copy = new Uint8Array(b.readUInt32LE(at + 36)); copy.set(b.subarray(from, from + copy.length)); out[b.toString("latin1", at, at + 24).replace(/\0.*/s, "")] = new TYPES[b[at + 24]](copy.buffer); } return out; }
const paths = read("footpaths"), changes = read("stations"), tiles = read("tiles"), week = read("weekday"), pick = JSON.parse(fs.readFileSync(pickFile));
// The engine takes no change of 0 seconds: buses arrive 30 s earlier at the picked stops (in all variants, the map as it is included) and changing takes 15 + 15 s.
const early = new Uint8Array(changes.change_row.length); for (const s of pick.all) early[s] = 1;
for (let trip = 0, hop = 0; trip < week.trip_hops.length; trip++) for (let n = week.trip_hops[trip]; n > 0; n--, hop++) if (week.trip_mode[trip] === 0 && early[week.hop_arrival_station[hop]] && week.hop_ride[hop] >= 60 && week.hop_ride[hop] < 65535) { week.hop_ride[hop] -= 30; if (n > 1) week.hop_dwell[hop + 1] += 30; }
const hosts = [];
for (const which of [null, "all", "away"]) {
  const row = Uint8Array.from(changes.change_row), rows = [...changes.change_rows], kinds = rows.length / 4; for (let r = 0; r < kinds; r++) rows.push(15, ...rows.slice(4 * r + 1, 4 * r + 4));
  for (const s of which ? pick[which] : []) row[s] += kinds;
  const host = await startEngine({ count: paths.footpath_offsets.length - 1, footpath_offsets: paths.footpath_offsets, footpath_targets: paths.footpath_targets, footpath_seconds: Int32Array.from(paths.footpath_seconds), change_row: row, change_rows: Int32Array.from(rows) }, 65536, path.resolve(engineFile));
  hosts.push([host, host.loadTable(week)]);
}
const rb = fs.readFileSync(residentFile), residents = new Float32Array(rb.buffer.slice(rb.byteOffset, rb.byteOffset + rb.length)), sum = new Float64Array(residents.length + 1); residents.forEach((r, t) => { sum[t + 1] = sum[t] + (r > 0 ? r : 0); });
const draw = (random) => { const at = random() * sum.at(-1); let lo = 0, hi = residents.length; while (lo < hi) { const m = (lo + hi) >> 1; if (sum[m + 1] <= at) lo = m + 1; else hi = m; } return lo; };
const km = (a, b) => Math.hypot((tiles.latitude_e7[a] - tiles.latitude_e7[b]) * 1.112e-5, (tiles.longitude_e7[a] - tiles.longitude_e7[b]) * 1.112e-5 * Math.cos(tiles.latitude_e7[a] / 1e7 * Math.PI / 180));
const walksOf = (tile) => { const list = []; for (let e = tiles.access_offsets[tile]; e < tiles.access_offsets[tile + 1]; e++) list.push([tiles.access_stations[e], tiles.access_seconds[e]]); return list; };
for (let number = Number(first); number < Number(first) + Number(places); number++) {
  const random = randomSource(9000 + number); let place = draw(random);
  if (near) { const [y, x] = near.split(";")[number].split(",").map((v) => v * 1e7); let best = Infinity; for (let t = 0; t < residents.length; t++) if (residents[t] > 0) { const d = Math.hypot(tiles.latitude_e7[t] - y, (tiles.longitude_e7[t] - x) * 0.63); if (d < best) { best = d; place = t; } } }
  const homes = []; for (let t = 0; t < residents.length; t += 1) if (residents[t] > 0 && Math.abs(tiles.latitude_e7[t] - tiles.latitude_e7[place]) < 4e6 && km(place, t) < 40) homes.push(t);
  const results = hosts.map(([host, table]) => { host.chooseDays(table, table, table); host.scan(TO_PLACE, walksOf(place), true); return host.evaluateTiles(homes.map((t) => ({ access: walksOf(t), directWalkSeconds: NEVER })), 0).slice(); });
  const line = [number, place, homes.length];
  for (const v of results.slice(1)) { let people = 0, saved = 0, five = 0, most = 0, hours = 0, slower = 0;
    homes.forEach((t, i) => { const foot = km(t, place) * 975 / 60; let gain = 0; for (let h = 6; h < 22; h++) { const g = Math.min(results[0][24 * i + h], foot, 1440) - Math.min(v[24 * i + h], foot, 1440); gain += g; if (g >= 15) hours += residents[t]; if (g < 0) slower++; } gain /= 16; people += residents[t]; saved += gain * residents[t]; if (gain >= 5) five += residents[t]; most = Math.max(most, gain); });
    line.push((saved / people).toFixed(3), (100 * five / people).toFixed(2), (100 * hours / 16 / people).toFixed(2), most.toFixed(1), slower); }
  console.log(line.join("\t"));
}
