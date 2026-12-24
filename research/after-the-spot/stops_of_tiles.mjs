// residents who share the name a tapped spot gets, alone and within the 2 km field of the marker
import fs from "node:fs"; import zlib from "node:zlib";
const repo = process.argv[2], manifest = JSON.parse(fs.readFileSync(repo + "/docs/manifest.json")), T = { "1,0": Uint8Array, "2,0": Uint16Array, "4,0": Uint32Array, "4,1": Int32Array };
function read(file) { const b = fs.readFileSync(repo + "/docs/" + file), v = new DataView(b.buffer, b.byteOffset, b.length), text = (s, l) => b.subarray(s, s + l).toString("latin1").replace(/\0.*$/s, ""), streams = {};
  for (let e = 0; e < v.getUint32(12, true); e++) { const at = 64 + 40 * e, type = T[b[at + 24] + "," + b[at + 25]], o = v.getUint32(at + 32, true), n = v.getUint32(at + 36, true); let s = b.subarray(o, o + n); if (v.getUint32(16, true) === 1) s = zlib.inflateSync(s); streams[text(at, 24)] = new type(new Uint8Array(s).buffer); } return streams; }
const st = read(manifest.stations.file.file); console.log(Object.entries(st).map(([k, v]) => k + ":" + v.constructor.name + v.length).join(" "));
const lat = [], lon = [], pop = [], first = [], firstIsNearest = [0, 0];
const add = (p, i, n) => { lat.push(p.latitude_e7[i]); lon.push(p.longitude_e7[i]); pop.push(n); const a = p.access_offsets[i], z = p.access_offsets[i + 1]; let best = a; for (let e = a; e < z; e++) if (p.access_seconds[e] < p.access_seconds[best]) best = e; if (z > a) firstIsNearest[+(p.access_seconds[best] === p.access_seconds[a])]++; first.push(z > a ? p.access_stations[a] : -1); };
for (const part of manifest.finer_tiles.groups.split.parts) { const p = read(part.file.file); for (let i = 0; i < p.population.length; i++) add(p, i, p.population[i]); }
const cp = read(manifest.tiles.population.file.file).population; let at = 0;
for (const part of manifest.tiles.parts) { const p = read(part.file.file); for (let i = 0; i < p.latitude_e7.length; i++) { const n = cp[at + i]; if (n > 0 && n < 20) add(p, i, n); } at += p.latitude_e7.length; }
console.log("tiles", pop.length, "residents", pop.reduce((a, b) => a + b), "first entry is the nearest: no/yes", firstIsNearest);
const out = process.argv[3]; fs.writeFileSync(out + "/first.bin", Int32Array.from(first)); fs.writeFileSync(out + "/first_lat.bin", Int32Array.from(lat)); fs.writeFileSync(out + "/first_lon.bin", Int32Array.from(lon)); fs.writeFileSync(out + "/first_pop.bin", Uint32Array.from(pop));
for (const [k, v] of Object.entries(st)) if (/name|text/.test(k)) fs.writeFileSync(out + "/st_" + k + ".bin", v);
