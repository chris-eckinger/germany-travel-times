// The timetable of an additional set (web/countries.js) taken out of the timetable as the page joins it, as build.cpp reads it. Nothing of the country goes with it.
// node set_dump.mjs <site folder> <key of the set> <output folder> <kinds of day>
import "./shim.mjs"; import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [site, key, out, kindList] = process.argv.slice(2), page = (name) => import(pathToFileURL(path.resolve(site, name)).href);
const C = await page("countries.js"), D = await page("data.js"), manifest = await D.loadManifest(), index = await C.loadCountryIndex(manifest), described = index.sets.find((one) => one.key === key);
if (!described) throw new Error("the site has no additional set " + key);
const countries = C.describeCountries(index, [described.country], manifest, false), set = countries.sets.find((one) => one.key === key), begin = set.offset, count = set.stationCount, inSet = (station) => station >= begin && station < begin + count;
const save = (name, values) => { fs.mkdirSync(path.dirname(path.join(out, name)), { recursive: true }); fs.writeFileSync(path.join(out, name), new Uint8Array(values.buffer, values.byteOffset, values.byteLength)); };
const canonical = await C.loadCanonicalStations(countries);
for (let station = 0; station < count; station++) if (canonical[begin + station] !== begin + station) throw new Error("a station of the set stands for another one");
// Walks inside the set.
const walks = await C.loadJoinedFootpaths(countries, manifest.footpaths.file.file, canonical), offsets = new Int32Array(count + 1), targets = [], seconds = [];
for (let station = 0; station < count; station++) { for (let at = walks.offsets[begin + station]; at < walks.offsets[begin + station + 1]; at++) if (inSet(walks.targets[at])) { targets.push(walks.targets[at] - begin); seconds.push(walks.seconds[at]); } offsets[station + 1] = targets.length; }
save("fp_offsets.i4", offsets); save("fp_targets.i4", Int32Array.from(targets)); save("fp_seconds.i4", Int32Array.from(seconds));
const change = await C.loadJoinedChangeTimes(countries, manifest.stations.file.file, canonical); save("change_row.u1", Uint8Array.from(change.stationRows.subarray(begin, begin + count))); save("change_rows.i4", Int32Array.from(change.rows));
const container = D.readContainerDirectory(await D.fetchDataFile(set.stations.file || set.stations)), latitudes = await D.unpackStream(container, "latitude_e7"), longitudes = await D.unpackStream(container, "longitude_e7");
save("lat.f8", Float64Array.from(latitudes)); save("lon.f8", Float64Array.from(longitudes));
// The timetable of each kind of day. Trips and rides are counted on their own again.
const group = Int32Array.from({ length: count }, (nothing, station) => station), find = (station) => { while (group[station] !== station) station = group[station] = group[group[station]]; return station; }, join = (one, other) => { group[find(one)] = find(other); };
for (let station = 0; station < count; station++) for (let at = offsets[station]; at < offsets[station + 1]; at++) join(station, targets[at]);
for (const kind of kindList.split(",")) {
  const joined = await C.openJoinedTimetable(countries, manifest.days[kind].file.file, kind, canonical, "all"), all = {}, lists = await joined.fill((name, type, length) => { all[name] = new type(length); return () => all[name]; });
  const trips = [], hops = [], newHop = new Map(), first = all.trip_first_station, lengths = all.trip_hops, mismatches = new Map(Array.from(lists.mismatch_hop || [], (hop, at) => [hop, lists.mismatch_station[at]]));
  for (let trip = 0, hop = 0; trip < first.length; hop += lengths[trip++]) {
    const own = inSet(first[trip]); if (own) trips.push(trip);
    for (let at = hop; at < hop + lengths[trip]; at++) {
      if (inSet(all.hop_arrival_station[at]) !== own || (mismatches.has(at) && inSet(mismatches.get(at)) !== own)) throw new Error("a trip runs both in the set and outside it");
      if (own) { join(first[trip] - begin, all.hop_arrival_station[at] - begin); if (mismatches.has(at)) join(first[trip] - begin, mismatches.get(at) - begin); hops.push(at); }
    }
  }
  const wanted = Uint32Array.from(hops); hops.length = 0;
  const write = (name, type, values) => save(`${kind}/${name}.${type.name}`, type.from(values));
  write("trip_first_station", Int32Array, trips.map((trip) => first[trip] - begin)); write("trip_start_time", Int32Array, trips.map((trip) => all.trip_start_time[trip])); write("trip_hops", Uint16Array, trips.map((trip) => lengths[trip])); write("trip_mode", Uint8Array, trips.map((trip) => all.trip_mode[trip]));
  const some = (values, change = (value) => value) => { const picked = new values.constructor(wanted.length); for (let at = 0; at < wanted.length; at++) picked[at] = change(values[wanted[at]]); return picked; };
  write("hop_arrival_station", Int32Array, some(all.hop_arrival_station, (station) => station - begin)); write("hop_ride", Uint16Array, some(all.hop_ride)); write("hop_dwell", Uint16Array, some(all.hop_dwell)); write("hop_flags", Uint8Array, some(all.hop_flags));
  // The same rides with the D-Ticket: only who may get on and off differs. Written where at least one ride of the set counts with it.
  const withTicket = {}; await (await C.openJoinedTimetable(countries, manifest.days[kind].file.file, kind, canonical, "deutschlandticket")).fill((name, type, length) => { withTicket[name] = new type(length); return () => withTicket[name]; });
  if (withTicket.hop_flags.length !== all.hop_flags.length) throw new Error("the timetable has other rides with the ticket");
  const flags = some(withTicket.hop_flags), counted = flags.reduce((sum, one) => sum + (one ? 1 : 0), 0); if (counted) save(`${kind}-ticket/hop_flags.Uint8Array`, flags);
  for (let at = 0; at < wanted.length; at++) newHop.set(wanted[at], at);
  for (const [places, values, move] of [["mismatch_hop", "mismatch_station", begin], ["long_ride_hop", "long_ride_seconds", 0], ["long_dwell_hop", "long_dwell_seconds", 0]]) {
    const chosen = Array.from(lists[places] || [], (hop, at) => [newHop.get(hop), (lists[values][at]) - move]).filter(([hop]) => hop !== undefined);
    write(places, Int32Array, chosen.map(([hop]) => hop)); write(values, Int32Array, chosen.map(([, value]) => value));
  }
  console.log(key, kind, trips.length, "trips", wanted.length, "rides", counted, "with the ticket");
}
// Regions: what rides and walks connect stays together; a small piece goes with the nearest large one.
const sizes = new Map(); for (let station = 0; station < count; station++) sizes.set(find(station), (sizes.get(find(station)) || 0) + 1);
const large = [...sizes].filter(([, size]) => size >= 500).sort((one, other) => other[1] - one[1]).map(([root]) => root); if (!large.length) large.push([...sizes].sort((one, other) => other[1] - one[1])[0][0]);
const centres = large.map((root) => { let latitude = 0, longitude = 0, members = 0; for (let station = 0; station < count; station++) if (find(station) === root) { latitude += latitudes[station]; longitude += longitudes[station]; members++; } return [latitude / members, longitude / members]; });
const pieces = new Map(large.map((root, number) => [root, number])), region = Int32Array.from({ length: count }, (nothing, station) => { const root = find(station); if (!pieces.has(root)) { const away = centres.map(([latitude, longitude]) => Math.hypot(latitudes[root] - latitude, (longitudes[root] - longitude) * 0.7)); pieces.set(root, away.indexOf(Math.min(...away))); } return pieces.get(root); });
save("part.i4", region); console.log("regions", large.length, "stations", large.map((nothing, number) => region.filter((one) => one === number).length).join(", "));
