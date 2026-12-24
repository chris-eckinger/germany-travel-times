// Slow on foot, slow at changing, or both: does the harm add up? (2 x 2, as geneticists test two genes)
//   node --max-old-space-size=6000 slow.mjs <inputs> <engine.wasm> <engine_host.mjs> <residents.f32> <first place> <places> [factor of the walking time, 4/3 = 3.6 instead of 4.8 km/h]
// Homes within 40 km of places drawn by residents; one way to the place, Mon-Thu, 6 to 22 h.
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [folder, engineFile, hostFile, residentFile, first, places, factorText] = process.argv.slice(2), factor = Number(factorText || 4 / 3);
const { startEngine, randomSource, NEVER, TO_PLACE } = await import(pathToFileURL(path.resolve(hostFile)).href);
const TYPES = { 1: Uint8Array, 2: Uint16Array, 4: Int32Array };
function read(name) { const b = fs.readFileSync(path.join(folder, name + ".bin")), out = {}; for (let n = 0; n < b.readUInt32LE(12); n++) { const at = 64 + 40 * n, from = b.readUInt32LE(at + 32), copy = new Uint8Array(b.readUInt32LE(at + 36)); copy.set(b.subarray(from, from + copy.length)); out[b.toString("latin1", at, at + 24).replace(/\0.*/s, "")] = new TYPES[b[at + 24]](copy.buffer); } return out; }
const paths = read("footpaths"), changes = read("stations"), tiles = read("tiles"), week = read("weekday");
const slower = (seconds, by) => Math.round(seconds * by), hosts = [];
for (const [walk, change] of [[1, 1], [factor, 1], [1, factor], [factor, factor]]) {
  const host = await startEngine({ count: paths.footpath_offsets.length - 1, footpath_offsets: paths.footpath_offsets, footpath_targets: paths.footpath_targets, footpath_seconds: Int32Array.from(paths.footpath_seconds, (s) => slower(s, walk)),
    change_row: Uint8Array.from(changes.change_row), change_rows: Int32Array.from(changes.change_rows, (s) => 15 * Math.round(s * change / 15)) }, 65536, path.resolve(engineFile));
  hosts.push([host, host.loadTable(week), walk]);
}
const rb = fs.readFileSync(residentFile), residents = new Float32Array(rb.buffer.slice(rb.byteOffset, rb.byteOffset + rb.length)), sum = new Float64Array(residents.length + 1); residents.forEach((r, t) => { sum[t + 1] = sum[t] + (r > 0 ? r : 0); });
const draw = (random) => { const at = random() * sum.at(-1); let lo = 0, hi = residents.length; while (lo < hi) { const m = (lo + hi) >> 1; if (sum[m + 1] <= at) lo = m + 1; else hi = m; } return lo; };
const km = (a, b) => Math.hypot((tiles.latitude_e7[a] - tiles.latitude_e7[b]) * 1.112e-5, (tiles.longitude_e7[a] - tiles.longitude_e7[b]) * 1.112e-5 * Math.cos(tiles.latitude_e7[a] / 1e7 * Math.PI / 180));
const walksOf = (tile) => { const list = []; for (let e = tiles.access_offsets[tile]; e < tiles.access_offsets[tile + 1]; e++) list.push([tiles.access_stations[e], tiles.access_seconds[e]]); return list; };
for (let number = Number(first); number < Number(first) + Number(places); number++) {
  const place = draw(randomSource(9000 + number)), homes = []; for (let t = 0; t < residents.length; t++) if (residents[t] > 0 && Math.abs(tiles.latitude_e7[t] - tiles.latitude_e7[place]) < 4e6 && km(place, t) < 40) homes.push(t);
  const means = hosts.map(([host, table, walk]) => {
    const slow = (tile) => walksOf(tile).map(([s, seconds]) => [s, slower(seconds, walk)]);
    host.chooseDays(table, table, table); host.scan(TO_PLACE, slow(place), true);
    const values = host.evaluateTiles(homes.map((t) => ({ access: slow(t), directWalkSeconds: NEVER })), 0).slice();
    return homes.map((t, i) => { const foot = km(t, place) * 975 / 60 * walk; let total = 0, reached = 0; for (let h = 6; h < 22; h++) { const v = Math.min(values[24 * i + h], foot); if (v < 1440) { total += v; reached++; } } return reached === 16 ? total / 16 : NaN; });
  });
  const kept = homes.map((_, i) => i).filter((i) => means.every((m) => !Number.isNaN(m[i])) && km(homes[i], place) > 1);
  const weigh = (value) => { let s = 0, p = 0; for (const i of kept) { const r = residents[homes[i]]; s += r * value(i); p += r; } return s / p; };
  const extra = (n) => (i) => means[n][i] - means[0][i], more = (i) => extra(3)(i) - extra(1)(i) - extra(2)(i);
  const spread = (value) => { const list = kept.map((i) => [value(i), residents[homes[i]]]).sort((a, b) => a[0] - b[0]), all = list.reduce((s, x) => s + x[1], 0); let at = 0; const cuts = [0.1, 0.5, 0.9], out = []; for (const [v, r] of list) { at += r; while (out.length < 3 && at >= cuts[out.length] * all) out.push(v); } return out; };
  // The quickest tenth of the homes (by residents) for the normal and for the slow walker: how many are the same?
  const best = (n) => { const order = [...kept].sort((a, b) => means[n][a] - means[n][b]), all = kept.reduce((s, i) => s + residents[homes[i]], 0); let at = 0; const set = new Set(); for (const i of order) { if (at > all / 10) break; at += residents[homes[i]]; set.add(i); } return set; };
  const a = best(0), b = best(3); let same = 0, total = 0; for (const i of a) { total += residents[homes[i]]; if (b.has(i)) same += residents[homes[i]]; }
  console.log([number, place, kept.length, weigh((i) => means[0][i]).toFixed(1), ...[1, 2, 3].map((n) => weigh(extra(n)).toFixed(2)), weigh(more).toFixed(2), ...spread(more).map((v) => v.toFixed(1)), ...spread(extra(3)).map((v) => v.toFixed(1)), weigh((i) => Number(Math.abs(more(i)) >= 5) * 100).toFixed(1), (100 * same / total).toFixed(0)].join("\t"));
}
