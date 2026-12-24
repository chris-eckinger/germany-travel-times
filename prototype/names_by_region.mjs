// The names of the stations, one small file per region of the map, so that a tapped point gets its name without the station files of all countries.
//     node names_by_region.mjs <folder with manifest.json and data/> <tile folder with index.json> <web folder>
// Writes names-<first digits of the region>.bin: the names in the order of the region's stations, one per line, UTF-8, packed with deflate; and "names": true into index.json.
// Also cities-<first digits>.bin, named the same way ("cities" of the region in index.json), only where there are any: one line per station, the city to put before its
// name, a tab and how many letters of the name to leave out; empty where the name stays. They come from OpenStreetMap (web/cities.json, ODbL) and so lie in files of their own.
import fs from "node:fs"; import path from "node:path"; import zlib from "node:zlib"; import { createHash } from "node:crypto";
const [site, tileFolder, web] = process.argv.slice(2).map((folder) => path.resolve(folder)); globalThis.location = { href: "http://localhost/" };
globalThis.fetch = async (address) => { const text = decodeURIComponent(String(address).replace(/\?.*$/, "")), file = path.join(site, text.startsWith("file:") ? path.relative(web, text.slice(7)) : text); return fs.existsSync(file) ? new Response(fs.readFileSync(file)) : new Response("", { status: 404 }); };
const load = (name) => import(path.join(web, name)), countriesCode = await load("countries.js"), { loadStations, readCities, cityBefore } = await load("search.js"), { numbersOfSteps } = await load("data.js");
const manifest = JSON.parse(fs.readFileSync(path.join(site, "manifest.json"))), index = await countriesCode.loadCountryIndex(manifest), countries = countriesCode.describeCountries(index, Object.keys(index.countries), manifest, false);
const stations = await loadStations(manifest, countries, await countriesCode.loadCanonicalStations(countries)), bytes = fs.readFileSync(path.join(tileFolder, JSON.parse(fs.readFileSync(path.join(tileFolder, "index.json"))).stationsMap || "stations-map.bin")), order = await numbersOfSteps(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length));
const indexFile = path.join(tileFolder, "index.json"), regions = JSON.parse(fs.readFileSync(indexFile)), sizes = []; let citySizes = 0, given = 0;
stations.cities = readCities(JSON.parse(fs.readFileSync(path.join(web, "cities.json"))));
if (order.length !== regions.stations) throw new Error("the tiles and the stations do not belong together");
for (const region of regions.regions) {
  const { cell, firstStation, stations: count } = region;
  if (!count) continue;
  const names = Array.from({ length: count }, (_, at) => stations.nameOf(order[firstStation + at]).replace(/\n/g, " ")), packed = zlib.deflateSync(Buffer.from(names.join("\n")), { level: 9 });
  // Where the tile files are named after their content (stationsMap in index.json), these are too, and index.json names them.
  const name = `names-${cell.slice(0, 7)}` + (regions.stationsMap ? "." + createHash("sha256").update(packed).digest("hex").slice(0, 10) : "") + ".bin"; if (regions.stationsMap) region.names = name;
  fs.writeFileSync(path.join(tileFolder, name), packed); sizes.push(packed.length);
  const lines = Array.from({ length: count }, (_, at) => { const found = cityBefore(stations, order[firstStation + at], names[at]); return found ? found.city + "\t" + found.skip : ""; });
  delete region.cities; if (!lines.some(Boolean)) continue;
  const cities = zlib.deflateSync(Buffer.from(lines.join("\n")), { level: 9 }); region.cities = `cities-${cell.slice(0, 7)}.${createHash("sha256").update(cities).digest("hex").slice(0, 10)}.bin`;
  fs.writeFileSync(path.join(tileFolder, region.cities), cities); citySizes += cities.length; given += lines.filter(Boolean).length;
}
regions.names = true; fs.writeFileSync(indexFile, JSON.stringify(regions)); sizes.sort((one, other) => one - other);
console.log(`${sizes.length} files, ${(sizes.reduce((sum, size) => sum + size, 0) / 1e6).toFixed(2)} MB; middle ${sizes[sizes.length >> 1]} bytes, largest ${sizes[sizes.length - 1]}`);
console.log(`${given} stations with their city in front, ${regions.regions.filter((region) => region.cities).length} files, ${(citySizes / 1e3).toFixed(0)} KB`);
