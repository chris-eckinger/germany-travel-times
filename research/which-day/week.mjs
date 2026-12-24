// spots.json: list of [name, lat, lon]; writes for a share of the spots the day average (Uint16, tenths of a minute; 65535 = none) at every inhabited tile.
import fs from "node:fs"; import zlib from "node:zlib";
const repo = process.argv[2], out = process.argv[3], worker = +process.argv[4], workers = +process.argv[5];
const { startEngine } = await import(repo + "/checks/engine_host.mjs");
const { tileNearest, reserveRoom, calculate } = await import(repo + "/checks/tiles_host.mjs");
const manifest = JSON.parse(fs.readFileSync(repo + "/docs/manifest.json"));
const T = { "1,0": Uint8Array, "2,0": Uint16Array, "4,0": Uint32Array, "4,1": Int32Array };
function read(file) { const b = fs.readFileSync(repo + "/docs/" + file), v = new DataView(b.buffer, b.byteOffset, b.length), text = (s, l) => b.subarray(s, s + l).toString("latin1").replace(/\0.*$/s, ""), streams = {};
  for (let e = 0; e < v.getUint32(12, true); e++) { const at = 64 + 40 * e, type = T[b[at + 24] + "," + b[at + 25]], o = v.getUint32(at + 32, true), n = v.getUint32(at + 36, true); let s = b.subarray(o, o + n); if (v.getUint32(16, true) === 1) s = zlib.inflateSync(s); streams[text(at, 24)] = new type(new Uint8Array(s).buffer); } return streams; }
const st = read(manifest.stations.file.file), fp = read(manifest.footpaths.file.file), i32 = (a) => Int32Array.from(a);
const host = await startEngine({ count: manifest.stations.count, change_row: st.change_row, change_rows: st.change_rows, footpath_offsets: i32(fp.footpath_offsets), footpath_targets: i32(fp.footpath_targets), footpath_seconds: i32(fp.footpath_seconds) }, 65536, repo + "/" + "docs/" + manifest.engine.file);
const AROUND = { weekday: ["weekday", "weekday", "weekday"], saturday: ["friday", "saturday", "sunday"], sunday: ["saturday", "sunday", "weekday"] }[process.argv[6]], loaded = {};
for (const day of AROUND) loaded[day] ??= host.loadTable(read(manifest.days[day].file.file));
if (AROUND[0] === AROUND[2]) host.chooseDays(loaded.weekday, loaded.weekday, loaded.weekday); else host.chooseDays(loaded[AROUND[0]], loaded[AROUND[1]], loaded[AROUND[2]]);
// inhabited tiles: the fine ones, and the coarse ones that are not split (1 to 19 residents)
const lat = [], lon = [], pop = [], off = [0], as = [], ac = [];
const add = (p, i, n) => { lat.push(p.latitude_e7[i]); lon.push(p.longitude_e7[i]); pop.push(n); for (let e = p.access_offsets[i]; e < p.access_offsets[i + 1]; e++) { as.push(p.access_stations[e]); ac.push(p.access_seconds[e]); } off.push(as.length); };
for (const part of manifest.finer_tiles.groups.split.parts) { const p = read(part.file.file); for (let i = 0; i < p.population.length; i++) if (p.population[i] > 0) add(p, i, p.population[i]); }
const cp = read(manifest.tiles.population.file.file).population; let first = 0;
for (const part of manifest.tiles.parts) { const p = read(part.file.file); for (let i = 0; i < p.latitude_e7.length; i++) { const n = cp[first + i]; if (n > 0 && n < 20) add(p, i, n); } first += p.latitude_e7.length; }
const tiles = { count: pop.length, latitudeE7: Int32Array.from(lat), longitudeE7: Int32Array.from(lon), accessOffsets: Int32Array.from(off), accessStations: Int32Array.from(as), accessSeconds: Int32Array.from(ac) };
if (worker === 0) { fs.writeFileSync(out + "/lat.bin", tiles.latitudeE7); fs.writeFileSync(out + "/lon.bin", tiles.longitudeE7); fs.writeFileSync(out + "/pop.bin", Uint32Array.from(pop)); console.log(tiles.count, "inhabited tiles,", pop.reduce((a, b) => a + b), "residents"); }
const room = reserveRoom(host.engine, tiles), spots = JSON.parse(fs.readFileSync(out + "/spots.json"));
const HOURS = JSON.parse(fs.readFileSync(out + "/hours.json"));
for (let s = worker; s < spots.length; s += workers) { const t0 = performance.now(), tile = tileNearest(tiles, spots[s][1], spots[s][2]), { minutes } = calculate(host.engine, room, tiles, tile, "from"), r = new Uint16Array(tiles.count);
  for (let t = 0; t < tiles.count; t++) { let sum = 0, none = 1; for (let h = 0; h < 24; h++) if (HOURS[h]) { const m = minutes[t * 24 + h]; sum += HOURS[h] * m; if (m < 1440) none = 0; } r[t] = none ? 65535 : Math.min(65534, Math.round(sum * 10)); }
  fs.writeFileSync(out + "/s" + s + ".bin", r); if (worker === 0 && s < 12) console.log(spots[s][0], tile, ((performance.now() - t0) / 1000).toFixed(1) + " s"); }
