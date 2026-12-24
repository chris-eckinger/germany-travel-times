// Puts the region files of an additional set into a site: data/regions-<set>-*.bin and regions-<set>.json (read by web/regions.js). The files of regions.json stay as they are.
// node set_site_files.mjs <folder written by build.cpp> <folder written by set_dump.mjs> <site folder> <key of the set> <kinds of day>
import "./shim.mjs"; import fs from "node:fs"; import zlib from "node:zlib"; import { createHash } from "node:crypto"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [cut, dump, site, key, kinds] = process.argv.slice(2), page = (name) => import(pathToFileURL(path.resolve(site, name)).href);
const C = await page("countries.js"), D = await page("data.js"), R = await import("../../web/regions.js"), manifest = await D.loadManifest(), index = await C.loadCountryIndex(manifest), described = index.sets.find((one) => one.key === key);
const countries = C.describeCountries(index, [described.country], manifest, false), set = countries.sets.find((one) => one.key === key);
const read = (folder, name, type) => { const bytes = fs.readFileSync(path.join(folder, name)); return new type(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)); };
const part = read(cut, "part.i4", Int32Array), offsets = read(cut, "offsets.i4", Int32Array), latitudes = read(dump, "lat.f8", Float64Array), longitudes = read(dump, "lon.f8", Float64Array), count = offsets.length - 1;
if (part.length !== set.stationCount) throw new Error("the files do not fit the stations of the set");
if (read(cut, "pairs.i4", Int32Array).length) throw new Error("a ride of the set crosses from one of its regions to another");
{ const numbers = read(cut, "numbers.i4", Int32Array), next = offsets.slice(); part.forEach((region, station) => { if (numbers[station] !== next[region]++) throw new Error("the stations are numbered in another order than the page expects: build with 0 as the last argument"); }); }
for (const name of fs.readdirSync(path.join(site, "data"))) if (name.startsWith(`regions-set-${key}-`)) fs.rmSync(path.join(site, "data", name));
let total = 0;
const save = (name, bytes) => { const file = `data/regions-set-${key}-${name}-${createHash("sha256").update(bytes).digest("hex").slice(0, 10)}.bin`; fs.writeFileSync(path.join(site, file), bytes); total += bytes.length; return file; };
const edges = (values) => { values.sort((a, b) => a - b); return [values[Math.floor(values.length * 0.01)], values[Math.floor(values.length * 0.99)]].map(Math.round); };
const inRegion = (values, region) => edges(Array.from(values).filter((value, station) => part[station] === region));
const result = { format: 1, version: "", mark: R.setMark(set, countries), kinds: kinds.split(","), tickets: ["all", "deutschlandticket"], partOfStation: save("stations", zlib.deflateSync(Uint8Array.from(part), { level: 9 })),
  regions: Array.from({ length: count }, (nothing, region) => ({ file: save(String(region).padStart(2, "0"), fs.readFileSync(path.join(cut, `region-${String(region).padStart(2, "0")}.bin`))), box: [...inRegion(latitudes, region), ...inRegion(longitudes, region)] })), rows: [...read(dump, "change_rows.i4", Int32Array)] };
result.version = createHash("sha256").update(JSON.stringify(result)).digest("hex").slice(0, 8);
fs.writeFileSync(path.join(site, `regions-set-${key}.json`), JSON.stringify(result));
console.log(key, count, "regions", (total / 1e6).toFixed(2), "MB, mark", result.mark);
