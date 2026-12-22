// Countries next to Germany, loaded only when the visitor asks for them. The page and the worker both use this module.
//
// countries.json (written by package_countries.py) lists the countries of the site and the links between neighbours.
// Each country has station and tile numbers of its own, starting at 0, and never changes because another one is added.
// A link holds what joins two neighbours: which stations are the same, which trips a joined trip replaces, walks across
// the border. In the page the stations of all countries in use stand behind each other: Germany first, then the others in
// the order of countries.json, each from its own offset on. A station that is also one of an earlier country is
// known by the earlier number only ("canonical").
import { downloadJson, fetchDataFile, readContainerDirectory, unpackStream } from "./data.js?v=0bab366ea3";

const HOME = "germany";
const LARGEST_TRIP_COUNT = 8388608;              // the engine stores trip numbers in 23 bits (engine.c: TRIP_LIMIT)

// Reads the list of countries. Resolves to null when the site has none or it cannot be read: the page is then the German one.
// A link is only good for exactly the German files it was built from; a country without a fitting link is left out.
export async function loadCountryIndex(manifest) {
  try {
    const index = await downloadJson("countries.json"), fitting = {};
    const fits = (link) => link.countries[0] !== HOME || (link.built_for.stations === manifest.stations.identifier && Object.keys(manifest.days).every((kind) => link.built_for.days[kind] === manifest.days[kind].file.file));
    index.links = index.links.filter(fits);
    for (const [key, country] of Object.entries(index.countries)) if (index.links.some((link) => link.countries[0] === HOME && link.countries[1] === key)) fitting[key] = country;
    index.countries = fitting;
    return index;
  } catch (error) { return null; }
}

// Every data file of the countries, so that none is taken for outdated.
export function countryFilesOf(index) {
  const files = [];
  const collect = (value) => { if (value && typeof value === "object") { if (typeof value.file === "string") files.push(value.file); else Object.values(value).forEach(collect); } };
  if (index) { collect(index.countries); collect(index.links); }
  return files;
}

// The country (not Germany) in whose outline a point lies, or "". The outlines are drawn a little simplified.
export function countryAt(index, latitude, longitude) {
  for (const [key, country] of Object.entries(index ? index.countries : {})) {
    const [west, south, east, north] = country.bounds;
    if (longitude < west || longitude > east || latitude < south || latitude > north) continue;
    let inside = false;
    for (const ring of country.outline) for (let at = 0, before = ring.length - 1; at < ring.length; before = at++) {
      const [x, y] = ring[at], [otherX, otherY] = ring[before];
      if ((y > latitude) !== (otherY > latitude) && longitude < (otherX - x) * (latitude - y) / (otherY - y) + x) inside = !inside;
    }
    if (inside) return key;
  }
  return "";
}

// What the tiles and the worker need to know about the countries in use, or null for Germany alone.
// resultMark names them with the versions of their data and links; it is part of the name of every result.
export function describeCountries(index, keys, manifest, isFine) {
  const chosen = index ? Object.keys(index.countries).filter((key) => keys.includes(key)) : [];
  if (!chosen.length) return null;
  const offsets = { [HOME]: 0 };
  let stationCount = manifest.stations.count;
  const parts = chosen.map((key) => { const country = index.countries[key], offset = stationCount; offsets[key] = offset; stationCount += country.stations.count; return { key, offset, stationCount: country.stations.count, stations: country.stations.file, footpaths: country.footpaths.file, days: country.days, tiles: country.tiles }; });
  const links = index.links.filter((link) => link.countries.every((key) => key in offsets)).map((link) => Object.assign({}, link, { firstOffset: offsets[link.countries[0]], secondOffset: offsets[link.countries[1]] }));
  // The engine holds a limited number of trips in one kind of day. Beyond it the page must say so instead of trying.
  const mostTrips = Math.max(...Object.keys(manifest.days).map((kind) => manifest.days[kind].trips + parts.reduce((sum, part) => sum + part.days[kind].trips, 0) + links.reduce((sum, link) => sum + link.days[kind].trips, 0)));
  const resultMark = "|+" + parts.map((part) => part.key + "." + index.countries[part.key].version).concat(links.map((link) => link.version)).join("+") + (isFine ? "" : "+coarse");
  return { keys: chosen, stationCount, homeStationCount: manifest.stations.count, parts, links, isFine, resultMark, fitsEngine: mostTrips <= LARGEST_TRIP_COUNT };
}

const containerOf = async (file) => readContainerDirectory(await fetchDataFile(file.file));

// The number by which each station is known in the page (Int32Array over all station numbers).
export async function loadCanonicalStations(countries) {
  const canonical = Int32Array.from({ length: countries.stationCount }, (nothing, station) => station);
  for (const link of countries.links) {
    const container = await containerOf(link.stations), second = await unpackStream(container, "same_second"), first = await unpackStream(container, "same_first");
    // A station that already goes by an earlier country's number keeps it.
    for (let index = 0; index < second.length; index++) { const own = link.secondOffset + second[index]; if (canonical[own] === own) canonical[own] = canonical[link.firstOffset + first[index]]; }
  }
  return canonical;
}
// A station as a link names it (0 and up: of its first country, below 0: of its second) as a number of the page.
export const stationOfLink = (link, canonical, code) => canonical[code >= 0 ? link.firstOffset + code : link.secondOffset - code - 1];

// ---------------------------------------------------------------------------------------------------------------------
// For the worker

// The footpaths of all countries and links as one list: { offsets, targets, seconds }, Int32Arrays.
export async function loadJoinedFootpaths(countries, homeFile, canonical) {
  const sources = [];
  for (const { file, offset } of [{ file: { file: homeFile }, offset: 0 }, ...countries.parts.map((part) => ({ file: part.footpaths, offset: part.offset }))]) {
    const container = await containerOf(file), offsets = await unpackStream(container, "footpath_offsets"), targets = await unpackStream(container, "footpath_targets"), seconds = await unpackStream(container, "footpath_seconds");
    sources.push((use) => { for (let station = 0; station + 1 < offsets.length; station++) for (let at = offsets[station]; at < offsets[station + 1]; at++) use(canonical[offset + station], canonical[offset + targets[at]], seconds[at]); });
  }
  for (const link of countries.links) {
    const container = await containerOf(link.footpaths), from = await unpackStream(container, "source"), to = await unpackStream(container, "target"), seconds = await unpackStream(container, "seconds");
    sources.push((use) => { for (let at = 0; at < from.length; at++) use(stationOfLink(link, canonical, from[at]), stationOfLink(link, canonical, to[at]), seconds[at]); });
  }
  const offsets = new Int32Array(countries.stationCount + 1);
  for (const source of sources) source((from, to) => { if (from !== to) offsets[from + 1]++; });
  for (let station = 0; station < countries.stationCount; station++) offsets[station + 1] += offsets[station];
  const next = offsets.slice(), targets = new Int32Array(offsets[countries.stationCount]), seconds = new Int32Array(targets.length);
  for (const source of sources) source((from, to, walk) => { if (from !== to) { targets[next[from]] = to; seconds[next[from]++] = walk; } });
  return { offsets, targets, seconds };
}

// The change times of all countries: { stationRows, rows }, a row number per station and four numbers per row (engine.c:
// set_change_times). Countries often have the same rows; each different one is kept once.
export async function loadJoinedChangeTimes(countries, homeFile) {
  const stationRows = new Uint8Array(countries.stationCount), rows = [], numberOf = new Map();
  for (const { file, offset } of [{ file: { file: homeFile }, offset: 0 }, ...countries.parts.map((part) => ({ file: part.stations, offset: part.offset }))]) {
    const container = await containerOf(file), own = await unpackStream(container, "change_row"), numbers = await unpackStream(container, "change_rows"), translated = [];
    for (let at = 0; at < numbers.length; at += 4) {
      const row = numbers.slice(at, at + 4), name = row.join();
      if (!numberOf.has(name)) { numberOf.set(name, numberOf.size); rows.push(...row); }
      translated.push(numberOf.get(name));
    }
    for (let station = 0; station < own.length; station++) stationRows[offset + station] = translated[own[station]];
  }
  return { stationRows, rows: Int32Array.from(rows) };
}

// "D-Ticket only": abroad often no station of a tile's list is served with the ticket. A link holds, for the tiles of its
// second country, the walks to the nearest stations that are, however far. They are put behind the lists the tiles have
// (changes tiles.accessOffsets, accessStations and accessSeconds). Germany's tiles keep their lists.
export async function addTicketLists(tiles, countries, canonical) {
  const firstTileOf = {};
  let firstTile = tiles.homeCount;
  for (const { key, tiles: { coarse, split } } of countries.parts) { firstTileOf[key] = firstTile; firstTile += countries.isFine ? coarse.tiles - split.tiles / 7 + split.tiles : coarse.tiles; }
  if (firstTile !== tiles.count) throw new Error("The tiles of a country do not fit its walks to the stations of the ticket");
  const lists = [];
  for (const link of countries.links) {
    const container = await containerOf(countries.isFine ? link.ticket.fine : link.ticket.coarse);
    lists.push({ link, first: firstTileOf[link.countries[1]], counts: await unpackStream(container, "entry_counts"), stations: await unpackStream(container, "access_stations"), seconds: await unpackStream(container, "access_seconds"), used: 0 });
  }
  const before = tiles.accessOffsets, total = before[tiles.count] + lists.reduce((sum, list) => sum + list.stations.length, 0);
  const offsets = new Uint32Array(tiles.count + 1), stations = new Int32Array(total), seconds = new Int32Array(total), atHome = before[tiles.homeCount];
  offsets.set(before.subarray(0, tiles.homeCount + 1)); stations.set(tiles.accessStations.subarray(0, atHome)); seconds.set(tiles.accessSeconds.subarray(0, atHome));
  let at = atHome;
  for (let tile = tiles.homeCount; tile < tiles.count; tile++) {
    for (let entry = before[tile]; entry < before[tile + 1]; entry++, at++) { stations[at] = tiles.accessStations[entry]; seconds[at] = tiles.accessSeconds[entry]; }
    for (const list of lists) {
      const place = tile - list.first, more = place >= 0 && place < list.counts.length ? list.counts[place] : 0;
      for (let number = 0; number < more; number++, at++) { stations[at] = stationOfLink(list.link, canonical, list.stations[list.used]); seconds[at] = list.seconds[list.used++]; }
    }
    offsets[tile + 1] = at;
  }
  tiles.accessOffsets = offsets; tiles.accessStations = stations; tiles.accessSeconds = seconds;
}

const TRIP_STREAMS = ["trip_first_station", "trip_start_time", "trip_hops", "trip_mode"], HOP_STREAMS = ["hop_arrival_station", "hop_ride", "hop_dwell", "hop_flags"];
const HOP_LISTS = [["mismatch_hop", "mismatch_station"], ["long_ride_hop", "long_ride_seconds"], ["long_dwell_hop", "long_dwell_seconds"]];

// The timetable of one kind of day for all countries in use, behind each other as if it were one feed. Returns
// { tripCount, hopCount, fill }; fill(target) unpacks it, target(name, type, count) giving the array each stream goes into.
// Joined trips stand at the end; the trips they replace stay in the list but can neither be boarded nor left.
export async function openJoinedTimetable(countries, homeFile, kind, canonical, ticketMode) {
  const own = [{ container: await containerOf({ file: homeFile }), offset: 0 }];
  for (const part of countries.parts) own.push({ container: await containerOf(part.days[kind].file), offset: part.offset });
  const joined = [];
  for (const link of countries.links) joined.push({ container: await containerOf(link.days[kind]), link });
  const sources = [...own, ...joined];
  let tripCount = 0, hopCount = 0;
  for (const source of sources) { source.firstTrip = tripCount; source.firstHop = hopCount; tripCount += source.container.header.tripCount; hopCount += source.container.header.hopCount; }
  const numbered = (source, station) => (source.link ? stationOfLink(source.link, canonical, station) : canonical[source.offset + station]);
  async function fill(target) {
    const arrays = {}, lists = {};
    for (const [names, count, first] of [[TRIP_STREAMS, tripCount, "firstTrip"], [HOP_STREAMS, hopCount, "firstHop"]]) for (const name of names) {
      const array = target(name, own[0].container.streams[name].type, count);
      arrays[name] = array;
      for (const source of sources) {
        const stream = source.container.streams[name], values = stream.count ? await unpackStream(source.container, name) : new stream.type(0);
        if (name === "trip_first_station" || name === "hop_arrival_station") { if (source !== own[0]) for (let at = 0; at < values.length; at++) values[at] = numbered(source, values[at]); }
        array().set(values, source[first]);
      }
    }
    for (const [hopName, valueName] of HOP_LISTS) {
      const hops = [], entries = [];
      for (const source of sources) {
        if (!source.container.streams[hopName] || !source.container.streams[hopName].count) continue;
        const at = await unpackStream(source.container, hopName), values = await unpackStream(source.container, valueName);
        for (let index = 0; index < at.length; index++) { hops.push(source.firstHop + at[index]); entries.push(valueName === "mismatch_station" ? numbered(source, values[index]) : values[index]); }
      }
      lists[hopName] = hops; lists[valueName] = entries;
    }
    // Who may get on and off: nobody on a replaced trip, and in ticket mode nobody where the ticket does not count.
    const flags = arrays.hop_flags(), tripHops = arrays.trip_hops(), firstHopOfTrip = (source) => { const count = source.container.header.tripCount, first = new Int32Array(count + 1); for (let trip = 0; trip < count; trip++) first[trip + 1] = first[trip] + tripHops[source.firstTrip + trip]; return first; };
    const close = (source, first, trip) => flags.fill(0, source.firstHop + first[trip], source.firstHop + first[trip + 1]);
    const firstHops = new Map(own.map((source) => [source, firstHopOfTrip(source)]));
    const sourceAt = (offset) => own.find((source) => source.offset === offset);
    for (const { container, link } of joined) {
      for (const [name, offset] of [["replaced_first", link.firstOffset], ["replaced_second", link.secondOffset]]) for (const trip of await unpackStream(container, name)) close(sourceAt(offset), firstHops.get(sourceAt(offset)), trip);
      if (ticketMode !== "deutschlandticket") continue;
      const source = sourceAt(link.firstOffset), trips = await unpackStream(container, "uncovered_first_trip"), hops = await unpackStream(container, "uncovered_first_hop");
      for (let index = 0; index < trips.length; index++) flags[source.firstHop + firstHops.get(source)[trips[index]] + hops[index]] = 0;
    }
    if (ticketMode === "deutschlandticket") for (const source of sources) {
      if (source.container.streams.hop_deutschlandticket) { const covered = await unpackStream(source.container, "hop_deutschlandticket"); for (let hop = 0; hop < covered.length; hop++) if (!covered[hop]) flags[source.firstHop + hop] = 0; }
      else { const covered = await unpackStream(source.container, "trip_deutschlandticket"), first = firstHops.get(source); for (let trip = 0; trip < covered.length; trip++) if (!covered[trip]) close(source, first, trip); }
    }
    return lists;
  }
  return { tripCount, hopCount, fill };
}
