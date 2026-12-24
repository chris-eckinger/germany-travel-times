// The search reads three days: yesterday's trips after midnight, today, and all of tomorrow. How much of tomorrow is needed?
//   node --max-old-space-size=8000 tomorrow.mjs <inputs> <engine.wasm> <engine_host.mjs> <residents.f32> <places> <hours, for example 12,15,18> [number of the first place]
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [folder, engineFile, hostFile, residentFile, places, hours, first = 0] = process.argv.slice(2), { startEngine, randomSource, NEVER, TO_PLACE, FROM_PLACE } = await import(pathToFileURL(path.resolve(hostFile)).href);
const TYPES = { 1: Uint8Array, 2: Uint16Array, 4: Int32Array };
function read(name) { const b = fs.readFileSync(path.join(folder, name + ".bin")), out = {}; for (let n = 0; n < b.readUInt32LE(12); n++) { const at = 64 + 40 * n, from = b.readUInt32LE(at + 32), copy = new Uint8Array(b.readUInt32LE(at + 36)); copy.set(b.subarray(from, from + copy.length)); out[b.toString("latin1", at, at + 24).replace(/\0/g, "")] = new TYPES[b.readUInt32LE(at + 24) & 255](copy.buffer); } return out; }
const paths = read("footpaths"), changes = read("stations"), tiles = read("tiles"), week = read("weekday"), stationCount = paths.footpath_offsets.length - 1;
const host = await startEngine({ count: stationCount, footpath_offsets: paths.footpath_offsets, footpath_targets: paths.footpath_targets, footpath_seconds: Int32Array.from(paths.footpath_seconds), change_row: changes.change_row, change_rows: changes.change_rows }, 65536, path.resolve(engineFile));
const whole = host.loadTable(week), cuts = hours.split(",").map(Number), cut = cuts.map((hour) => host.loadTable(week, 0, hour * 3600));
const rb = fs.readFileSync(residentFile), residents = new Float32Array(rb.buffer.slice(rb.byteOffset, rb.byteOffset + rb.length)), sum = new Float64Array(residents.length + 1); residents.forEach((r, t) => { sum[t + 1] = sum[t] + (r > 0 ? r : 0); });
const draw = (random) => { const at = random() * sum.at(-1); let lo = 0, hi = residents.length; while (lo < hi) { const m = (lo + hi) >> 1; if (sum[m + 1] <= at) lo = m + 1; else hi = m; } return lo; };
const walksOf = (t) => { const list = []; for (let e = tiles.access_offsets[t]; e < tiles.access_offsets[t + 1]; e++) list.push([tiles.access_stations[e], tiles.access_seconds[e]]); return list; };
const random = randomSource(77), people = Array.from({ length: 6000 }, () => draw(random)), anywhere = Array.from({ length: 6000 }, () => Math.floor(random() * residents.length));      // homes of people; tiles by area
const rows = [...people, ...anywhere].map((t) => ({ access: walksOf(t), directWalkSeconds: NEVER })), STEPS = [15, 30, 40, 50, 60, 90, 120, 180, 240, 300, 360, 480, 720, 1080, 1440], stepOf = (v) => STEPS.filter((end) => v > end).length;
const total = {}, tables = [whole, ...cut], median = (list) => list.sort((a, b) => a - b)[list.length >> 1];
for (let number = 0; number < Number(places); number++) for (const [name, direction] of [["to", TO_PLACE], ["from", FROM_PLACE]]) {
  const walks = walksOf(draw(randomSource(5000 + Number(first) + number))), times = tables.map(() => []); let truth;
  for (let run = 0; run < 3; run++) for (const [index, table] of tables.entries()) {      // in turn, so that a busy moment hits all alike
    host.chooseDays(whole, whole, table); const from = performance.now(); host.scan(direction, walks, true); times[index].push(performance.now() - from);
    if (run) continue;
    const v = host.evaluateTiles(rows, 0), day = rows.map((_, i) => { let mean = 0; for (let h = 6; h < 22; h++) mean += v[24 * i + h]; return mean / 16; }); if (!index) truth = day;
    const one = (total[name + " " + (index ? cuts[index - 1] : "whole")] ??= { time: [], people: [0, 0, 0], area: [0, 0, 0] });
    day.forEach((value, i) => { const off = Math.abs(value - truth[i]), at = i < people.length ? one.people : one.area; if (off >= 1) at[0]++; if (stepOf(value) !== stepOf(truth[i])) at[1]++; at[2] = Math.max(at[2], off); });
  }
  tables.forEach((_, index) => total[name + " " + (index ? cuts[index - 1] : "whole")].time.push(median(times[index]) / median(times[0])));
}
const share = ([minute, step, most]) => (100 * minute / 6000 / places).toFixed(3) + "% off by a minute or more, " + (100 * step / 6000 / places).toFixed(3) + "% another colour, most " + most.toFixed(0) + " min";
for (const [key, one] of Object.entries(total)) console.log(key + ": time " + (100 * one.time.reduce((a, b) => a + b, 0) / places).toFixed(0) + "% (" + one.time.map((t) => (100 * t).toFixed(0)).join(" ") + ") | people: " + share(one.people) + " | area: " + share(one.area));
process.exit(0);
