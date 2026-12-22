// Unpacks the timetable of one kind of day the way the page's worker does it with other countries on (web/countries.js),
// and writes every hop that can be used to a file, for checks/countries_join.py to compare with a join of its own.
//   node checks/countries_join.mjs <site folder> <kind of day> all|deutschlandticket <output file> <country> [<country> ...]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const [siteFolder, kind, ticketMode, output, ...keys] = process.argv.slice(2);
globalThis.fetch = async (address) => { const file = fileURLToPath(String(address)); return fs.existsSync(file) ? new Response(fs.readFileSync(file)) : new Response("", { status: 404 }); };
const countriesModule = await import(pathToFileURL(path.resolve(siteFolder, "countries.js")).href);
const manifest = JSON.parse(fs.readFileSync(path.join(siteFolder, "manifest.json"), "utf8"));
const index = await countriesModule.loadCountryIndex(manifest), countries = countriesModule.describeCountries(index, keys, manifest, true);
if (!countries || countries.keys.length !== keys.length) throw new Error("not all countries are on this site");
const canonical = await countriesModule.loadCanonicalStations(countries);
const joined = await countriesModule.openJoinedTimetable(countries, manifest.days[kind].file.file, kind, canonical, ticketMode);
const arrays = {}, lists = await joined.fill((name, type, count) => { arrays[name] = new type(count); return () => arrays[name]; });
const record = Buffer.alloc(24 * 65536), handle = fs.openSync(output, "w");
let filled = 0, hop = 0, mismatch = 0, longRide = 0, longDwell = 0;
for (let trip = 0; trip < joined.tripCount; trip++) {
  let station = arrays.trip_first_station[trip], clock = arrays.trip_start_time[trip];
  for (let step = 0; step < arrays.trip_hops[trip]; step++, hop++) {
    let ride = arrays.hop_ride[hop], dwell = arrays.hop_dwell[hop];
    if (lists.long_ride_hop[longRide] === hop) ride = lists.long_ride_seconds[longRide++];
    if (lists.long_dwell_hop[longDwell] === hop) dwell = lists.long_dwell_seconds[longDwell++];
    if (lists.mismatch_hop[mismatch] === hop) station = lists.mismatch_station[mismatch++];
    if (step) clock += dwell;
    if (arrays.hop_flags[hop]) {
      [trip, station, arrays.hop_arrival_station[hop], clock, clock + ride, arrays.hop_flags[hop]].forEach((value, field) => record.writeInt32LE(value, filled * 24 + 4 * field));
      if (++filled === 65536) { fs.writeSync(handle, record); filled = 0; }
    }
    clock += ride; station = arrays.hop_arrival_station[hop];
  }
}
fs.writeSync(handle, record, 0, filled * 24); fs.closeSync(handle);
if (hop !== joined.hopCount || mismatch !== lists.mismatch_hop.length) throw new Error("the streams do not fit together");
fs.writeFileSync(output + ".json", JSON.stringify({ trips: joined.tripCount, hops: hop, parts: countries.parts.map((part) => ({ key: part.key, offset: part.offset, stationCount: part.stationCount })), links: countries.links.map((link) => link.countries) }));
const paths = await countriesModule.loadJoinedFootpaths(countries, manifest.footpaths.file.file, canonical);
fs.writeFileSync(output + ".paths", Buffer.concat([paths.offsets, paths.targets, paths.seconds].map((array) => Buffer.from(array.buffer))));
