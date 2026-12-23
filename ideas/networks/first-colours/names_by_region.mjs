// The names of the stations, one small file per region of the map, so that a tapped point gets its name without the station files of all countries.
//     node names_by_region.mjs <folder with manifest.json and data/> <tile folder with index.json> <web folder>
// Writes names-<first digits of the region>.bin: the names in the order of the region's stations, one per line, UTF-8, packed with deflate; and "names": true into index.json.
import fs from "node:fs"; import path from "node:path"; import zlib from "node:zlib";
const [site, tileFolder, web] = process.argv.slice(2).map((folder) => path.resolve(folder)); globalThis.location = { href: "http://localhost/" };
globalThis.fetch = async (address) => { const text = decodeURIComponent(String(address).replace(/\?.*$/, "")), file = path.join(site, text.startsWith("file:") ? path.relative(web, text.slice(7)) : text); return fs.existsSync(file) ? new Response(fs.readFileSync(file)) : new Response("", { status: 404 }); };
const load = (name) => import(path.join(web, name)), countriesCode = await load("countries.js"), { loadStations } = await load("search.js"), { numbersOfSteps } = await load("data.js");
const manifest = JSON.parse(fs.readFileSync(path.join(site, "manifest.json"))), index = await countriesCode.loadCountryIndex(manifest), countries = countriesCode.describeCountries(index, Object.keys(index.countries), manifest, false);
const stations = await loadStations(manifest, countries, await countriesCode.loadCanonicalStations(countries)), bytes = fs.readFileSync(path.join(tileFolder, "stations-map.bin")), order = await numbersOfSteps(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length));
const indexFile = path.join(tileFolder, "index.json"), regions = JSON.parse(fs.readFileSync(indexFile)), sizes = [];
if (order.length !== regions.stations) throw new Error("the tiles and the stations do not belong together");
for (const { cell, firstStation, stations: count } of regions.regions) {
  if (!count) continue;
  const names = Array.from({ length: count }, (_, at) => stations.nameOf(order[firstStation + at]).replace(/\n/g, " ")), packed = zlib.deflateSync(Buffer.from(names.join("\n")), { level: 9 });
  fs.writeFileSync(path.join(tileFolder, `names-${cell.slice(0, 7)}.bin`), packed); sizes.push(packed.length);
}
regions.names = true; fs.writeFileSync(indexFile, JSON.stringify(regions)); sizes.sort((one, other) => one - other);
console.log(`${sizes.length} files, ${(sizes.reduce((sum, size) => sum + size, 0) / 1e6).toFixed(2)} MB; middle ${sizes[sizes.length >> 1]} bytes, largest ${sizes[sizes.length - 1]}`);
