// First step of checks/arrivals_recount.c: writes every ride of the kinds of day asked for, of all countries and additional sets, one by one, with the walks between
// stations, the change times and the walks of the chosen tiles. No result of the page's search is in it.
//     node --max-old-space-size=9000 checks/arrivals_timetable.mjs <site folder with the whole timetables> <spots.json> <folder for the files> all|deutschlandticket [weekday] [friday] [saturday] [sunday]
// spots.json: { name: [latitude, longitude] }
import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module"; import { fileURLToPath, pathToFileURL } from "node:url";
const [site, spotsFile, out] = process.argv.slice(2, 5).map((one) => path.resolve(one)), ticketMode = process.argv[5], days = process.argv.length > 6 ? process.argv.slice(6) : ["weekday"], web = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "web");
globalThis.h3 = createRequire(import.meta.url)(path.join(site, "vendor/h3-js.umd.js")); globalThis.location = { href: "http://localhost/" };
globalThis.fetch = async (address) => { const text = String(address), name = text.startsWith("file:") ? path.relative(web, fileURLToPath(text)) : text; return new Response(fs.readFileSync(path.resolve(site, name))); };
const own = (name) => import(pathToFileURL(path.join(web, name)).href);
const { loadTiles, addCountryTiles, tileAt } = await own("tiles.js"), join = await own("countries.js");
fs.mkdirSync(out, { recursive: true });
const manifest = JSON.parse(fs.readFileSync(path.join(site, "manifest.json"))), index = await join.loadCountryIndex(manifest), countries = join.describeCountries(index, Object.keys(index.countries), manifest, true), canonical = await join.loadCanonicalStations(countries);
const write = (name, array) => fs.writeFileSync(path.join(out, name), Buffer.from(array.buffer, array.byteOffset, array.byteLength));
{
  const tiles = await addCountryTiles(await loadTiles(manifest, () => {}, "mixed"), countries, canonical, () => {}); if (ticketMode === "deutschlandticket") await join.addTicketLists(tiles, countries, canonical);
  const spots = JSON.parse(fs.readFileSync(spotsFile)), found = {};
  for (const [name, point] of Object.entries(spots)) { const tile = tileAt(tiles, ...point); if (tile < 0) { console.log("no tile at " + name); continue; } const from = tiles.accessOffsets[tile], to = tiles.accessOffsets[tile + 1]; found[name] = Array.from({ length: to - from }, (_, at) => [canonical[tiles.accessStations[from + at]], tiles.accessSeconds[from + at]]); }
  fs.writeFileSync(path.join(out, "access.txt"), Object.entries(found).map(([name, list]) => name.replaceAll(" ", "_") + " " + list.length + " " + list.flat().join(" ")).join("\n") + "\n");
}
const paths = await join.loadJoinedFootpaths(countries, manifest.footpaths.file.file, canonical), changes = await join.loadJoinedChangeTimes(countries, manifest.stations.file.file, canonical);
write("path_offsets", paths.offsets); write("path_targets", paths.targets); write("path_seconds", paths.seconds); write("station_rows", changes.stationRows); write("change_rows", changes.rows);
for (const day of days) {
  const joined = await join.openJoinedTimetable(countries, manifest.days[day].file.file, day, canonical, ticketMode), arrays = {}, lists = await joined.fill((name, type, count) => { arrays[name] = new type(count); return () => arrays[name]; });
  const rides = new Int32Array(5 * joined.hopCount), kinds = new Uint8Array(joined.hopCount); let hop = 0, mismatch = 0, longRide = 0, longDwell = 0, kept = 0;     // trip, from, to, leaves, arrives; kind of vehicle * 4 + flags
  for (let trip = 0; trip < joined.tripCount; trip++) {
    let station = arrays.trip_first_station[trip], clock = arrays.trip_start_time[trip];
    for (let step = 0; step < arrays.trip_hops[trip]; step++, hop++) {
      let ride = arrays.hop_ride[hop], dwell = arrays.hop_dwell[hop];
      if (lists.long_ride_hop[longRide] === hop) ride = lists.long_ride_seconds[longRide++];
      if (lists.long_dwell_hop[longDwell] === hop) dwell = lists.long_dwell_seconds[longDwell++];
      if (lists.mismatch_hop[mismatch] === hop) station = lists.mismatch_station[mismatch++];
      if (step) clock += dwell;
      if (arrays.hop_flags[hop]) { rides.set([trip, station, arrays.hop_arrival_station[hop], clock, clock + ride], 5 * kept); kinds[kept++] = arrays.trip_mode[trip] * 4 + (arrays.hop_flags[hop] & 3); }
      clock += ride; station = arrays.hop_arrival_station[hop];
    }
  }
  if (hop !== joined.hopCount) throw new Error("the streams do not fit together");
  write("rides_" + day, rides.subarray(0, 5 * kept)); write("kinds_" + day, kinds.subarray(0, kept));
  console.log(JSON.stringify({ day, countries: countries.parts.length + 1, sets: countries.sets.map((set) => set.key), trips: joined.tripCount, rides: kept }));
}
