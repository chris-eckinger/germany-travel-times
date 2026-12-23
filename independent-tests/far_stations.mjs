// Stops of the same name in different places, put together as one station, let a passenger jump. The published files hold one position per station, so
// this looks for what such a mistake leaves behind:
// 1. stations of two countries joined although they lie more than 5 km apart;
// 2. stations that vehicles reach or leave impossibly fast (as the crow flies, 3 km allowed for the size of a station and a minute for rounding).
//     node --max-old-space-size=9000 independent-tests/far_stations.mjs joins
//     node --max-old-space-size=9000 independent-tests/far_stations.mjs <country, or germany,luxembourg: Germany never alone> [weekday|friday|saturday|sunday]
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";
import { load } from "./connections.mjs";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), site = pathToFileURL(path.join(root, "docs") + "/").href, [what, kind = "weekday"] = process.argv.slice(2);
const metresOf = (latitude, longitude) => (a, b) => 111320 * Math.hypot(latitude[a] - latitude[b], (longitude[a] - longitude[b]) * Math.cos(latitude[a] * Math.PI / 180));
if (what === "joins") {
  const { readContainerDirectory, fetchDataFile, unpackStream } = await import(site + "data.js"), { loadCountryIndex, describeCountries, loadCanonicalStations } = await import(site + "countries.js"), manifest = JSON.parse(fs.readFileSync(path.join(root, "docs/manifest.json"))), index = await loadCountryIndex(manifest);
  const countries = describeCountries(index, Object.keys(index.countries), manifest, () => true), canonical = await loadCanonicalStations(countries), latitude = new Float64Array(countries.stationCount), longitude = new Float64Array(countries.stationCount), names = [], decoder = new TextDecoder();
  for (const { file, offset } of [{ file: manifest.stations.file.file, offset: 0 }, ...countries.parts.map((part) => ({ file: part.stations.file, offset: part.offset }))]) { const container = await readContainerDirectory(await fetchDataFile(file)), offsets = await unpackStream(container, "name_offsets"), bytes = await unpackStream(container, "names_utf8"), north = await unpackStream(container, "latitude_e7"), east = await unpackStream(container, "longitude_e7"); for (let at = 0; at < north.length; at++) { names[offset + at] = decoder.decode(bytes.subarray(offsets[at], offsets[at + 1])); latitude[offset + at] = north[at] / 1e7; longitude[offset + at] = east[at] / 1e7; } }
  const metres = metresOf(latitude, longitude), far = []; let joined = 0; for (let at = 0; at < canonical.length; at++) if (canonical[at] !== at) { joined++; const apart = metres(at, canonical[at]); if (apart > 1000) far.push([apart, names[at], names[canonical[at]]]); }
  far.sort((a, b) => b[0] - a[0]); console.log(`${joined} stations joined across borders; more than 5 km apart: ${far.filter((one) => one[0] > 5000).length}, 1 to 5 km: ${far.filter((one) => one[0] <= 5000).length}`); for (const [apart, one, other] of far.slice(0, 15)) console.log(`  ${(apart / 1000).toFixed(1)} km  ${one} | ${other}`);
} else {
  const data = await load(what.split(","), kind), metres = metresOf(data.latitude, data.longitude), fastest = [35, 40, 95], found = new Map();      // metres a second: 126, 144 and 342 km/h
  for (let at = 0; at < data.total; at++) { const a = data.from[at], b = data.to[at], apart = metres(a, b); if (apart < 5000) continue; const speed = (apart - 3000) / (data.arrives[at] - data.leaves[at] + 60); if (speed <= fastest[data.tripMode[data.trip[at]]]) continue; for (const [one, other] of [[a, b], [b, a]]) { const own = found.get(one) || { hops: 0, most: 0, others: new Set() }; own.hops++; own.others.add(other); if (speed > own.most) Object.assign(own, { most: speed, apart, other }); found.set(one, own); } }
  // The station in the wrong place is the one with several impossible neighbours; pairs with one neighbour each are listed too.
  const list = [...found].filter(([station, own]) => own.others.size > 1 || station < own.other).sort((a, b) => b[1].apart - a[1].apart); console.log(`${what} ${kind}: ${list.length} stations or pairs, ${list.filter((one) => one[1].apart > 50000).length} of them over more than 50 km`);
  for (const [station, own] of list.slice(0, 8)) console.log(`  ${(own.apart / 1000).toFixed(0)} km at ${(own.most * 3.6).toFixed(0)} km/h, ${own.hops} rides, ${own.others.size} neighbours: ${data.nameOf[station]} | ${data.nameOf[own.other]}`);
}
