// Times by hour of arriving against times by hour of setting out. node arrive.mjs <checkout> <folder with spots.json [name, lat, lon] and hours.json> <worker> <workers>
// Writes r<i>.bin, Float32, six values per tile: residents; Morning 6-10 by setting out; arriving 7-9; arriving 6-10; Evening 16-20 by setting out; arriving 16-20 (minutes).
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
const table = host.loadTable(read(manifest.days.weekday.file.file)); host.chooseDays(table, table, table);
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
for (let s = worker; s < spots.length; s += workers) { const t0 = performance.now(), tile = tileNearest(tiles, spots[s][1], spots[s][2]), { minutes } = calculate(host.engine, room, tiles, tile, "to"), r = null;
  const rows=[]; for (let t = 0; t < tiles.count; t++) { const D=(h)=>minutes[t*24+h], out=(D(6)+D(7)+D(8)+D(9))/4; if (!(out>=20&&out<=180)) continue;
    const mean=(from,to)=>{ let sum=0,n=0; for(let a=from+.25;a<to;a+=.5){ let v=out; for(let k=0;k<6;k++){ const h=Math.max(0,Math.min(23,Math.floor(a-v/60))); v=D(h);} sum+=v;n++;} return sum/n; };
    const evening=(D(16)+D(17)+D(18)+D(19))/4; rows.push(pop[t],out,mean(7,9),mean(6,10),evening,mean(16,20)); }
  fs.writeFileSync(out + "/r" + s + ".bin", Float32Array.from(rows)); continue;
  fs.writeFileSync(out + "/s" + s + ".bin", r); if (worker === 0 && s < 12) console.log(spots[s][0], tile, ((performance.now() - t0) / 1000).toFixed(1) + " s"); }
