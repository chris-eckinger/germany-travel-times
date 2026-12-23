// Puts the cut timetables into a site folder: data/regions-*.bin and regions.json (read by web/regions.js).
// node site_files.mjs <folder written by build.cpp> <folder written by dump.mjs> <site folder> <engine .wasm> <kinds of day> <tickets>
import "./shim.mjs"; import * as R from "../../web/regions.js"; import fs from "node:fs"; import zlib from "node:zlib"; import { createHash } from "node:crypto"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [cut, dump, site, engine, kinds = "weekday", tickets = "all"] = process.argv.slice(2), page = (name) => import(pathToFileURL(path.resolve(site, name)).href);
const C = await page("countries.js"), D = await page("data.js"), manifest = await D.loadManifest(), index = Object.assign(await C.loadCountryIndex(manifest), { sets: [] }), countries = C.describeCountries(index, Object.keys(index.countries), manifest, false);
const read = (folder, name, type) => { const bytes = fs.readFileSync(path.join(folder, name)); return new type(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)); };
const part = read(cut, "part.i4", Int32Array), offsets = read(cut, "offsets.i4", Int32Array), pairs = read(cut, "pairs.i4", Int32Array), latitudes = read(dump, "lat.f8", Float64Array), longitudes = read(dump, "lon.f8", Float64Array), rows = read(dump, "change_rows.i4", Int32Array), count = offsets.length - 1;
if (part.length !== countries.stationCount) throw new Error(`the cut has ${part.length} stations, the site ${countries.stationCount}`);
// The page counts the stations of a region in the order of the site's own numbers (build.cpp with 0 as the last argument).
{ const numbers = read(cut, "numbers.i4", Int32Array), next = offsets.slice(); part.forEach((region, station) => { if (numbers[station] !== next[region]++) throw new Error("the stations are numbered in another order than the page expects: build with 0 as the last argument"); }); }
for (const name of fs.readdirSync(path.join(site, "data"))) if (name.startsWith("regions-") && !name.startsWith("regions-set-")) fs.rmSync(path.join(site, "data", name));
let total = 0;
const save = (name, bytes) => { const file = `data/regions-${name}-${createHash("sha256").update(bytes).digest("hex").slice(0, 10)}.${name === "engine" ? "wasm" : "bin"}`; fs.writeFileSync(path.join(site, file), bytes); total += bytes.length; return file; };
const regionOf = (number) => { let region = count - 1; while (offsets[region] > number) region--; return region; };
const boxes = Array.from({ length: count }, () => [[], []]);
part.forEach((region, station) => { boxes[region][0].push(latitudes[station]); boxes[region][1].push(longitudes[station]); });
const edges = (values) => { values.sort((a, b) => a - b); return [values[Math.floor(values.length * 0.01)], values[Math.floor(values.length * 0.99)]].map(Math.round); };
const result = { format: 1, version: "", mark: R.timetableMark(countries, manifest), kinds: kinds.split(","), tickets: tickets.split(","), engine: save("engine", fs.readFileSync(engine)), partOfStation: save("stations", zlib.deflateSync(Uint8Array.from(part), { level: 9 })),
  shared: Object.fromEntries(tickets.split(",").map((ticket) => [ticket, save("shared-" + ticket, fs.readFileSync(path.join(cut, `overlay-0${ticket === "all" ? 0 : 1}.bin`)))])),
  regions: boxes.map(([latitude, longitude], region) => ({ file: save(String(region).padStart(2, "0"), fs.readFileSync(path.join(cut, `region-${String(region).padStart(2, "0")}.bin`))), box: latitude.length ? [...edges(latitude), ...edges(longitude)] : null })),
  pairs: Array.from({ length: pairs.length / 3 }, (_, at) => [regionOf(pairs[3 * at]), regionOf(pairs[3 * at + 1])]).flat(), rows: [...rows] };
result.version = createHash("sha256").update(JSON.stringify(result)).digest("hex").slice(0, 8);
fs.writeFileSync(path.join(site, "regions.json"), JSON.stringify(result));
console.log(count, "regions", (total / 1e6).toFixed(2), "MB, regions.json", fs.statSync(path.join(site, "regions.json")).size, "bytes, mark", result.mark);
