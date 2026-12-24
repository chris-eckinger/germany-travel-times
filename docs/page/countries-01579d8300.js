// Countries next to Germany, loaded only when the visitor asks for them. The page and the worker both use this module.
//
// countries.json (written by package_countries.py) lists the countries of the site and the links between neighbours.
// Each country has station and tile numbers of its own, starting at 0, and never changes because another one is added.
// A link holds what joins two neighbours: which stations are the same, which trips a joined trip replaces, walks across
// the border. A group holds, for three countries or more, the trips that run through all of them (see openJoinedTimetable).
// In the page the stations of all countries in use stand behind each other: Germany first, then the others in
// the order of countries.json, each from its own offset on. A station that several countries have is
// known by its lowest number only ("canonical").
// A country needs no border with Germany: links can lead to it from Germany through other countries. One that no links lead to
// (Ireland) stands by itself: its trips and walks work, but nothing crosses to it.
// An additional set holds timetables of a country whose licence does not allow them in one file with the others (TECHNICAL-NOTES
// 14.8). It has stations and days like a country but no tiles; it is on whenever its country is, and only here do the two meet.
import { settings } from "./settings-01579d8300.js?v=01579d8300";
import { downloadJson, fetchDataFile, readContainerDirectory, release, unpackStream } from "./data-01579d8300.js?v=01579d8300";

const HOME = "germany";
const LARGEST_STATION_COUNT = 1048576;               // station numbers have 20 bits in the engine
const LARGEST_TRIP_COUNT = 8388608;              // the engine stores trip numbers in 23 bits (engine.c: TRIP_LIMIT)

// The day it is in Germany, as "2027-01-31": such texts can be compared.
const today = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Berlin" }).format(new Date());
// A country may carry shown_until, the last day its timetable may be shown (countries.json). Afterwards the page treats it as if the site
// had never offered it: no files are loaded, its links and groups go, and a country that was joined through it alone stands by itself.
// The page by regions covers such a country instead (main.js: closeExpired). takeOutExpired returns the keys that were taken out; index.expired keeps their names and dates for the note.
export const expiredCountries = (index, day = today()) => Object.keys(index.countries).filter((key) => index.countries[key].shown_until && index.countries[key].shown_until < day);
export function takeOutExpired(index, day = today()) {
  const gone = expiredCountries(index, day);
  index.expired = Object.assign({}, index.expired);
  for (const key of gone) { index.expired[key] = { name: index.countries[key].name, shownUntil: index.countries[key].shown_until }; delete index.countries[key]; }
  const isLeft = (joined) => !joined.countries.some((key) => gone.includes(key));
  index.links = index.links.filter(isLeft); index.groups = (index.groups || []).filter(isLeft);
  index.sets = (index.sets || []).filter((set) => !gone.includes(set.country));
  return gone;
}

// Reads the list of countries. Resolves to null when the site has none or it cannot be read: the page is then the German one.
// Links and groups are only good for exactly the files they were built from. Those that do not fit are left out, and so is a
// country that is thereby cut off from Germany. A country that never had a chain of links to Germany is offered as it is.
// keepExpired: the page with region files, which are only good for all countries together, takes none out here.
export async function loadCountryIndex(manifest, keepExpired = false) {
  try {
    const index = await downloadJson("countries.json"), fitting = {};
    if (!keepExpired) takeOutExpired(index);
    // Everything but Germany's own files is packaged together with the index; only those can have changed since.
    const fits = (joined) => !joined.countries.includes(HOME) || (joined.built_for.stations === manifest.stations.identifier && Object.keys(manifest.days).every((kind) => joined.built_for.days[kind] === manifest.days[kind].file.file));
    const meant = chainsFrom(index);
    index.links = index.links.filter(fits);
    const joined = chainsFrom(index);
    for (const [key, country] of Object.entries(index.countries)) if (joined.has(key) || !meant.has(key)) fitting[key] = country;
    const isOffered = (key) => key === HOME || Boolean(fitting[key]), hasLink = (pair) => index.links.some((link) => link.countries.join() === pair.join());
    index.links = index.links.filter((link) => link.countries.every(isOffered));
    // The smaller groups first: a larger one may close their trips, and is left out when one it names is.
    const groups = [], isThere = (source) => !Array.isArray(source) || (source.length === 2 ? hasLink(source) : groups.some((group) => group.countries.join() === source.join()));
    for (const group of (index.groups || []).slice().sort((one, other) => one.countries.length - other.countries.length)) if (fits(group) && group.countries.every(isOffered) && group.sources.every(isThere)) groups.push(group);
    index.groups = groups;
    index.countries = fitting;
    index.sets = (index.sets || []).filter((set) => fitting[set.country]);
    index.setsLeftOut = new Set();                    // those that could not be loaded: this visit does without them
    return index;
  } catch (error) { return null; }
}

// For every country that links join to Germany, directly or through others, the country before it on a shortest chain.
// among (optional): only these countries may be used.
function chainsFrom(index, among = null) {
  const before = new Map([[HOME, ""]]), waiting = [HOME];
  while (waiting.length) {
    const here = waiting.shift();
    for (const link of index.links) {
      const other = link.countries[0] === here ? link.countries[1] : link.countries[1] === here ? link.countries[0] : "";
      if (other && !before.has(other) && (!among || among.has(other))) { before.set(other, here); waiting.push(other); }
    }
  }
  return before;
}
// The countries that no chain of links leads to from Germany: they can be on, but nothing goes there and back.
export function countriesApart(index) { const joined = chainsFrom(index); return Object.keys(index.countries).filter((key) => !joined.has(key)); }
// These countries and those that have to be on with them, so that each is joined to Germany: Sweden brings Denmark.
// One that no chain leads to needs no other.
// In the order of the index.
export function withCountriesBetween(index, keys) {
  const wanted = new Set(keys.filter((key) => index.countries[key])), before = chainsFrom(index);
  for (const key of [...wanted]) if (!chainsFrom(index, wanted).has(key)) for (let on = before.get(key); on && on !== HOME; on = before.get(on)) wanted.add(on);
  return Object.keys(index.countries).filter((key) => wanted.has(key));
}
// What stays on when one country is switched off: those that are still joined to Germany without it, and
// those that no chain leads to anyway.
export function withoutCountry(index, keys, removed) {
  const left = keys.filter((key) => key !== removed), joined = chainsFrom(index, new Set(left)), reachable = chainsFrom(index);
  return left.filter((key) => joined.has(key) || !reachable.has(key));
}

// Every data file of the countries, so that none is taken for outdated.
export function countryFilesOf(index) {
  const files = [];
  const collect = (value) => { if (value && typeof value === "object") { if (typeof value.file === "string") files.push(value.file); else Object.values(value).forEach(collect); } };
  if (index) { collect(index.countries); collect(index.links); collect(index.groups); collect(index.sets); }
  return files;
}

const isWithinBounds = ({ bounds: [west, south, east, north] }, latitude, longitude) => longitude >= west && longitude <= east && latitude >= south && latitude <= north;
// The outlines are files of their own, so that a visitor of Germany alone does not load them. This loads those that are needed to
// say in which country these points lie ([latitude, longitude] each). One that cannot be loaded is
// asked for again the next time; until then no point lies in that country.
export async function loadOutlinesAt(index, points) {
  const lacking = Object.values(index ? index.countries : {}).filter((country) => !country.rings && points.some(([latitude, longitude]) => isWithinBounds(country, latitude, longitude)));
  await Promise.all(lacking.map(async (country) => {
    try { country.rings = JSON.parse(new TextDecoder().decode(await fetchDataFile(country.outline.file))); } catch (error) { /* see above */ }
  }));
}

// The country (not Germany) in whose outline a point lies, or "". The outlines are drawn a little simplified.
// Only the outlines loaded by now count: call loadOutlinesAt with the point first.
export function countryAt(index, latitude, longitude) {
  for (const [key, country] of Object.entries(index ? index.countries : {})) {
    if (!country.rings || !isWithinBounds(country, latitude, longitude)) continue;
    let inside = false;
    for (const ring of country.rings) for (let at = 0, before = ring.length - 1; at < ring.length; before = at++) {
      const [x, y] = ring[at], [otherX, otherY] = ring[before];
      if ((y > latitude) !== (otherY > latitude) && longitude < (otherX - x) * (latitude - y) / (otherY - y) + x) inside = !inside;
    }
    if (inside) return key;
  }
  return "";
}

// The page's memory at its peak with these countries, roughly: it grows with the tiles, hardly with the trips.
export const expectedMegabytes = (index, keys) => settings.germanyMegabytes + keys.reduce((sum, key) => { const { tiles, days } = index.countries[key];
  return sum + settings.megabytesPerMillionTilesAbroad * tiles.coarse.tiles / 1e6 + settings.engineBytesPerHop * Math.max(...Object.values(days).map((day) => day.hops)) / 1048576; }, 0);

// What the tiles and the worker need to know about the countries in use, or null for Germany alone.
// WALK_RULE: raised when results with countries change without their data changing (2: no direct walks across open water; 3: a station has the change times of the country it lies in).
const WALK_RULE = "3:";
// resultMark names them with the versions of their data and links; it is part of the name of every result.
// isFine: true, false or a function that says it for each country: with the small tiles where people live, or the large ones only.
export function describeCountries(index, keys, manifest, isFine) {
  const chosen = index ? withCountriesBetween(index, keys) : [];
  if (!chosen.length) return null;
  const offsets = { [HOME]: 0 };
  let stationCount = manifest.stations.count;
  const parts = chosen.map((key) => { const country = index.countries[key], offset = stationCount; offsets[key] = offset; stationCount += country.stations.count; return { key, offset, stationCount: country.stations.count, stations: country.stations.file, footpaths: country.footpaths.file, days: country.days, tiles: country.tiles, isFine: typeof isFine === "function" ? Boolean(isFine(key)) : isFine }; });
  const sets = index.sets.filter((set) => set.country in offsets && !index.setsLeftOut.has(set.key)).map((set) => { const offset = stationCount; stationCount += set.stations.count; return { key: set.key, country: set.country, offset, stationCount: set.stations.count, stations: set.stations.file, footpaths: set.footpaths ? set.footpaths.file : null, between: set.between ? set.between.file : null, days: set.days, walks: set.walks, version: set.version }; });
  const feeds = [...parts, ...sets];                 // everything with stations and trips of its own; only parts have tiles
  const areFine = parts.every((part) => part.isFine), areCoarse = !parts.some((part) => part.isFine);
  const links = index.links.filter((link) => link.countries.every((key) => key in offsets)).map((link) => Object.assign({}, link, { firstOffset: offsets[link.countries[0]], secondOffset: offsets[link.countries[1]] }));
  // A group belongs to exactly the packages and links its trip numbers come from; it counts when all its countries are on.
  const groups = index.groups.filter((group) => group.countries.every((key) => key in offsets));
  // The engine holds a limited number of trips in one kind of day. Beyond it the page must say so instead of trying.
  const largest = (field) => Math.max(...Object.keys(manifest.days).map((kind) => manifest.days[kind][field] + feeds.reduce((sum, part) => sum + part.days[kind][field], 0) + (field === "trips" ? [...links, ...groups].reduce((sum, joined) => sum + joined.days[kind].trips, 0) : 0)));
  const resultMark = "|+" + WALK_RULE + parts.map((part) => part.key + "." + index.countries[part.key].version + (part.isFine || areCoarse ? "" : ".coarse")).concat(links.map((link) => link.version), groups.map((group) => group.version), sets.map((set) => set.key + "." + set.version)).join("+") + (areCoarse ? "+coarse" : "");
  return { keys: chosen, stationCount, homeStationCount: manifest.stations.count, parts, sets, feeds, links, groups, offsets, isFine: areFine, resultMark, fitsEngine: largest("trips") <= LARGEST_TRIP_COUNT && stationCount < LARGEST_STATION_COUNT, mostHops: largest("hops") };
}

// How many tiles a country has, and which country (its part) a tile of the page lies in, or null for Germany. Germany's tiles come first.
export const tileCountOf = ({ isFine, tiles: { coarse, split } }) => (isFine ? coarse.tiles - split.tiles / 7 + split.tiles : coarse.tiles);
// The tiles of the countries in use (Germany included) that no chain of links joins to every one of these: [{ key, from, to, others }],
// others: those of keys they are not joined to.
export function tileRangesApart(countries, homeCount, keys) {
  const joints = [...countries.links, ...(countries.groups || [])], found = [];
  const reachedFrom = new Map(keys.map((key) => {
    const reached = new Set([key]);
    for (let size = -1; size !== reached.size;) { size = reached.size; for (const joint of joints) if (joint.countries.some((other) => reached.has(other))) joint.countries.forEach((other) => reached.add(other)); }
    return [key, reached];
  }));
  let from = 0;
  for (const [key, count] of [[HOME, homeCount], ...countries.parts.map((part) => [part.key, tileCountOf(part)])]) { const others = keys.filter((other) => !reachedFrom.get(other).has(key)); if (others.length) found.push({ key, from, to: from + count, others }); from += count; }
  return found;
}
// Which countries hang together, by station: a function that gives a station's group. Nothing in the timetables goes from one group to another.
export function groupOfStations(countries) {
  const groupOf = new Map([[HOME, 0], ...countries.parts.map((part, number) => [part.key, number + 1])]);
  for (const { countries: joined } of [...countries.links, ...countries.groups]) { const [first, ...others] = joined.map((key) => groupOf.get(key)); for (const other of others) for (const [key, group] of groupOf) if (group === other) groupOf.set(key, first); }
  const feeds = [{ offset: 0, group: groupOf.get(HOME) }, ...countries.feeds.map((feed) => ({ offset: feed.offset, group: groupOf.get(feed.country || feed.key) }))];
  return (station) => { let at = feeds.length - 1; while (feeds[at].offset > station) at--; return feeds[at].group; };
}
export function partOfTile(countries, homeCount, tile) {
  let end = homeCount;
  if (countries && tile >= end) for (const part of countries.parts) if (tile < (end += tileCountOf(part))) return part;
  return null;
}

const containerOf = async (file) => readContainerDirectory(await fetchDataFile(file.file));
// Whatever goes wrong with a file of an additional set names the set, so that the page can go on without it (setThatFailed); the
// worker reports failures as text. feed: one of countries.feeds; work: a promise.
const SET_FAILED = "An additional set could not be loaded: ";
export async function ofFeed(feed, work) { try { return await work; } catch (error) { throw feed && feed.country ? new Error(SET_FAILED + feed.key + " (" + String((error && error.message) || error) + ")") : error; } }
export const setThatFailed = (text) => { const at = String(text).indexOf(SET_FAILED); return at < 0 ? "" : String(text).slice(at + SET_FAILED.length).split(" ")[0]; };

// The number by which each station is known in the page (Int32Array over all station numbers): the lowest of all numbers that
// links call the same station, also through a third country, whatever the order of the links.
// Two stations of one country become one only where a single link gives them the same partner (two platforms abroad that are
// one station at home). Where different links together would do it, they contradict each other; the later pair then stays
// apart, because a false connection is worse than a missing one (countries.stationsKeptApart counts them).
export async function loadCanonicalStations(countries) {
  const canonical = Int32Array.from({ length: countries.stationCount }, (nothing, station) => station);
  const starts = [0, ...countries.feeds.map((feed) => feed.offset)], countryOf = (station) => { let number = starts.length - 1; while (starts[number] > station) number--; return number; };
  const members = new Map(), partners = new Map();                 // per lowest number: all stations of the same place; per station: the partners links gave it
  const membersOf = (lowest) => members.get(lowest) || [lowest];
  const samePartner = (one, other) => one === other || (partners.get(one) || []).some((name) => (partners.get(other) || []).includes(name));
  countries.stationsKeptApart = 0;
  const inOrder = [...countries.links].sort((one, other) => Math.min(one.firstOffset, one.secondOffset) - Math.min(other.firstOffset, other.secondOffset) || Math.max(one.firstOffset, one.secondOffset) - Math.max(other.firstOffset, other.secondOffset));
  // All small files at once: one after the other, each would wait for the line's answer, and a first place with them (regionsearch.js: joinSets).
  const pairs = await Promise.all(inOrder.map(async (link) => { const container = await containerOf(link.stations); return Promise.all([unpackStream(container, "same_second"), unpackStream(container, "same_first")]); }));
  for (const [number, link] of inOrder.entries()) {
    const [second, first] = pairs[number];
    for (let index = 0; index < second.length; index++) { const own = link.secondOffset + second[index]; if (!partners.has(own)) partners.set(own, []); partners.get(own).push(number + ":" + first[index]); }
    for (let index = 0; index < second.length; index++) {
      const one = canonical[link.firstOffset + first[index]], other = canonical[link.secondOffset + second[index]];
      if (one === other) continue;
      const ofOne = membersOf(one), ofOther = membersOf(other);
      if (ofOne.some((station) => ofOther.some((another) => countryOf(station) === countryOf(another) && !samePartner(station, another)))) { countries.stationsKeptApart++; continue; }
      const lowest = Math.min(one, other), all = [...ofOne, ...ofOther];
      members.delete(one); members.delete(other); members.set(lowest, all);
      for (const station of all) canonical[station] = lowest;
    }
  }
  return canonical;
}
// A station as a link names it (0 and up: of its first country, below 0: of its second) as a number of the page.
export const stationOfLink = (link, canonical, code) => canonical[code >= 0 ? link.firstOffset + code : link.secondOffset - code - 1];

// ---------------------------------------------------------------------------------------------------------------------
// For the worker

// The walks from every stop of one list to the stops of another near it, [from, to, seconds] each: the straight line times a factor plus some
// seconds, as long as that is within the limit; fitted to the real walks (TECHNICAL-NOTES 14.8). At the very same point: 0 seconds. Positions: [latitudes, longitudes] in degrees x 10^7.
export function walksBetween([latitudes, longitudes], [otherLatitudes, otherLongitudes]) {
  const radians = Math.PI / 180e7, diameter = 2 * 6371008.8, metresPerSecond = settings.walkingKilometresPerHour / 3.6, reach = (settings.footpathMetres - settings.footpathExtraSeconds * metresPerSecond) / settings.footpathDetourFactor, walks = [];
  // A grid whose cells are nowhere narrower than the reach: whatever is near lies in the same cell or one beside it.
  const height = reach / (diameter / 2 * radians) * 1.001, width = height / Math.cos(latitudes.reduce((most, latitude) => Math.max(most, Math.abs(latitude)), 0) * radians + 0.001), cells = new Map();
  const cellOf = (latitude, longitude) => Math.floor(latitude / height) * 1e6 + Math.floor(longitude / width);
  for (let stop = 0; stop < latitudes.length; stop++) { const cell = cellOf(latitudes[stop], longitudes[stop]); if (cells.has(cell)) cells.get(cell).push(stop); else cells.set(cell, [stop]); }
  for (let other = 0; other < otherLatitudes.length; other++) {
    const latitude = otherLatitudes[other], longitude = otherLongitudes[other], middle = cellOf(latitude, longitude);
    for (const row of [-1e6, 0, 1e6]) for (const column of [-1, 0, 1]) for (const stop of cells.get(middle + row + column) || []) {
      const sineLatitude = Math.sin((latitudes[stop] - latitude) * radians / 2), sineLongitude = Math.sin((longitudes[stop] - longitude) * radians / 2);
      const metres = diameter * Math.asin(Math.sqrt(sineLatitude * sineLatitude + Math.cos(latitude * radians) * Math.cos(latitudes[stop] * radians) * sineLongitude * sineLongitude));
      if (metres <= reach) walks.push([stop, other, metres < 1 ? 0 : Math.ceil(settings.footpathExtraSeconds + metres * settings.footpathDetourFactor / metresPerSecond - 1e-9)]);
    }
  }
  return walks;
}

// The footpaths of all countries, sets and links as one list: { offsets, targets, seconds }, Int32Arrays.
export async function loadJoinedFootpaths(countries, homeFile, canonical) {
  const sources = [];
  for (const { file, offset, feed } of [{ file: { file: homeFile }, offset: 0 }, ...countries.feeds.filter((feed) => feed.footpaths).map((feed) => ({ file: feed.footpaths, offset: feed.offset, feed }))]) {
    const container = await ofFeed(feed, containerOf(file)), [offsets, targets, seconds] = await ofFeed(feed, Promise.all(["footpath_offsets", "footpath_targets", "footpath_seconds"].map((name) => unpackStream(container, name))));
    sources.push((use) => { for (let station = 0; station + 1 < offsets.length; station++) for (let at = offsets[station]; at < offsets[station + 1]; at++) use(canonical[offset + station], canonical[offset + targets[at]], seconds[at]); });
  }
  for (const link of countries.links) {
    const container = await containerOf(link.footpaths), from = await unpackStream(container, "source"), to = await unpackStream(container, "target"), seconds = await unpackStream(container, "seconds");
    sources.push((use) => { for (let at = 0; at < from.length; at++) use(stationOfLink(link, canonical, from[at]), stationOfLink(link, canonical, to[at]), seconds[at]); });
  }
  // Between a set and its country the set brings the real walks in a file of its own (each once, for both ways). Without that file,
  // between two sets of one country, and inside a set without footpaths, they are worked out here from the positions.
  const positionsOf = async (feed) => { const container = await ofFeed(feed, containerOf(feed.stations)); return ofFeed(feed, Promise.all(["latitude_e7", "longitude_e7"].map((name) => unpackStream(container, name)))); };
  for (const [number, set] of countries.sets.entries()) {
    const part = countries.parts.find((part) => part.key === set.country), others = [...(set.between ? [] : [part]), ...countries.sets.slice(0, number).filter((other) => other.country === set.country)];
    if (!set.footpaths) others.push(set);
    if (set.between) {
      const container = await ofFeed(set, containerOf(set.between)), [offsets, targets, seconds] = await ofFeed(set, Promise.all(["footpath_offsets", "footpath_targets", "footpath_seconds"].map((name) => unpackStream(container, name))));
      sources.push((use) => { for (let stop = 0; stop + 1 < offsets.length; stop++) for (let at = offsets[stop]; at < offsets[stop + 1]; at++) { const one = canonical[set.offset + stop], two = canonical[part.offset + targets[at]]; use(one, two, seconds[at]); use(two, one, seconds[at]); } });
    }
    const own = others.length ? await positionsOf(set) : null;
    for (const other of others) {
      const walks = walksBetween(own, other === set ? own : await positionsOf(other));
      sources.push((use) => { for (const [from, to, walk] of walks) { const one = canonical[set.offset + from], two = canonical[other.offset + to]; use(one, two, walk); if (other !== set) use(two, one, walk); } });
    }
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
// A station that several countries know has the row of the country it lies in: its file marks it as at_home. Where two stations
// of that country became one, the longer change counts. An additional set has no marks: its row counts where no other file knows the station.
export async function loadJoinedChangeTimes(countries, homeFile, canonical) {
  const stationRows = new Uint8Array(countries.stationCount), rows = [], numberOf = new Map(), atHome = new Uint8Array(countries.stationCount);
  for (const { file, offset, feed } of [{ file: { file: homeFile }, offset: 0 }, ...countries.feeds.map((feed) => ({ file: feed.stations, offset: feed.offset, feed }))]) {
    const container = await ofFeed(feed, containerOf(file)), own = await ofFeed(feed, unpackStream(container, "change_row")), numbers = await ofFeed(feed, unpackStream(container, "change_rows")), translated = [];
    for (let at = 0; at < numbers.length; at += 4) {
      const row = numbers.slice(at, at + 4), name = row.join();
      if (!numberOf.has(name)) { numberOf.set(name, numberOf.size); rows.push(...row); }
      translated.push(numberOf.get(name));
    }
    for (let station = 0; station < own.length; station++) stationRows[offset + station] = translated[own[station]];
    if (container.streams.at_home) atHome.set(await ofFeed(feed, unpackStream(container, "at_home")), offset);
  }
  const decided = new Uint8Array(countries.stationCount), trainPart = (row) => rows[4 * row + 2] + rows[4 * row + 3];
  for (let station = 0; station < countries.stationCount; station++) {
    const name = canonical[station], row = stationRows[station];
    if (!atHome[station] || decided[name] && trainPart(row) <= trainPart(stationRows[name])) continue;
    stationRows[name] = row; decided[name] = 1;
  }
  return { stationRows, rows: Int32Array.from(rows) };
}

// "D-Ticket only": abroad often no station of a tile's list is served with the ticket. A link holds, for the tiles of its
// second country, the walks to the nearest stations that are, however far. They are put behind the lists the tiles have
// (changes tiles.accessOffsets, accessStations and accessSeconds). Germany's tiles keep their lists.
export async function addTicketLists(tiles, countries, canonical) {
  const firstTileOf = {};
  let firstTile = tiles.homeCount;
  for (const part of countries.parts) { firstTileOf[part.key] = firstTile; firstTile += tileCountOf(part); }
  if (firstTile !== tiles.count) throw new Error("The tiles of a country do not fit its walks to the stations of the ticket");
  const lists = [];
  for (const link of countries.links) {
    if (!link.ticket) continue;                                       // no ticket of Germany counts beyond this border
    const { isFine } = countries.parts.find((part) => part.key === link.countries[1]), container = await containerOf(isFine ? link.ticket.fine : link.ticket.coarse);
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
// A link replaces trips of its two countries. A group replaces trips of its sources (closed_source: a position in
// group.sources, which names countries, links as pairs and smaller groups as longer lists; closed_trip: the trip's number
// there), so also those that links and smaller groups have joined halfway, and adds the whole trip. Its stations are (country, number): trip_first_country, hop_arrival_country and
// mismatch_country hold positions in group.countries; everything else is as in a link's file.
export async function openJoinedTimetable(countries, homeFile, kind, canonical, ticketMode) {
  const own = [{ container: await containerOf({ file: homeFile }), offset: 0 }];
  for (const feed of countries.feeds) own.push({ container: await ofFeed(feed, containerOf(feed.days[kind].file)), offset: feed.offset, feed });
  const joined = [];
  for (const link of countries.links) joined.push({ container: await containerOf(link.days[kind]), link });
  const grouped = [];
  for (const group of countries.groups) grouped.push({ container: await containerOf(group.days[kind]), group, offsets: group.countries.map((key) => countries.offsets[key]) });
  const sources = [...own, ...joined, ...grouped];
  let tripCount = 0, hopCount = 0;
  for (const source of sources) { source.firstTrip = tripCount; source.firstHop = hopCount; tripCount += source.container.header.tripCount; hopCount += source.container.header.hopCount; }
  const COUNTRY_OF = { trip_first_station: "trip_first_country", hop_arrival_station: "hop_arrival_country", mismatch_station: "mismatch_country" };
  // The stations of a stream as numbers of the page. Changes the values.
  async function numbered(source, name, values) {
    const country = source.group && values.length ? await unpackStream(source.container, COUNTRY_OF[name]) : null;
    for (let at = 0; at < values.length; at++) values[at] = source.link ? stationOfLink(source.link, canonical, values[at]) : canonical[(country ? source.offsets[country[at]] : source.offset) + values[at]];
    release(country);
    return values;
  }
  async function fill(target) {
    const arrays = {}, lists = {};
    for (const [names, count, first] of [[TRIP_STREAMS, tripCount, "firstTrip"], [HOP_STREAMS, hopCount, "firstHop"]]) for (const name of names) {
      const array = target(name, own[0].container.streams[name].type, count);
      arrays[name] = array;
      for (const source of sources) {
        const stream = source.container.streams[name], values = stream.count ? await ofFeed(source.feed, unpackStream(source.container, name)) : new stream.type(0);
        if (name === "trip_first_station" || name === "hop_arrival_station") { if (source !== own[0]) await numbered(source, name, values); }
        array().set(values, source[first]); release(values);
      }
    }
    for (const [hopName, valueName] of HOP_LISTS) {
      const hops = [], entries = [];
      for (const source of sources) {
        if (!source.container.streams[hopName] || !source.container.streams[hopName].count) continue;
        const at = await ofFeed(source.feed, unpackStream(source.container, hopName)), values = await ofFeed(source.feed, unpackStream(source.container, valueName));
        if (valueName === "mismatch_station") await numbered(source, valueName, values);
        for (let index = 0; index < at.length; index++) { hops.push(source.firstHop + at[index]); entries.push(values[index]); }
      }
      lists[hopName] = hops; lists[valueName] = entries;
    }
    // Who may get on and off: nobody on a replaced trip, and in ticket mode nobody where the ticket does not count.
    const flags = arrays.hop_flags(), tripHops = arrays.trip_hops(), firstHopOfTrip = (source) => { const count = source.container.header.tripCount, first = new Int32Array(count + 1); for (let trip = 0; trip < count; trip++) first[trip + 1] = first[trip] + tripHops[source.firstTrip + trip]; return first; };
    const close = (source, first, trip) => flags.fill(0, source.firstHop + first[trip], source.firstHop + first[trip + 1]);
    const firstHops = new Map([...own, ...joined, ...grouped].map((source) => [source, firstHopOfTrip(source)]));
    const sourceAt = (offset) => own.find((source) => source.offset === offset);
    for (const { container, link } of joined) {
      for (const [name, offset] of [["replaced_first", link.firstOffset], ["replaced_second", link.secondOffset]]) for (const trip of await unpackStream(container, name)) close(sourceAt(offset), firstHops.get(sourceAt(offset)), trip);
      if (ticketMode !== "deutschlandticket") continue;
      const source = sourceAt(link.firstOffset), trips = await unpackStream(container, "uncovered_first_trip"), hops = await unpackStream(container, "uncovered_first_hop");
      for (let index = 0; index < trips.length; index++) flags[source.firstHop + firstHops.get(source)[trips[index]] + hops[index]] = 0;
    }
    for (const { container, group } of grouped) {
      const closedSources = await unpackStream(container, "closed_source"), closedTrips = await unpackStream(container, "closed_trip");
      const meant = group.sources.map((source) => (Array.isArray(source) ? [...joined, ...grouped].find((other) => (other.link || other.group).countries.join() === source.join()) : sourceAt(countries.offsets[source])));
      for (let index = 0; index < closedTrips.length; index++) close(meant[closedSources[index]], firstHops.get(meant[closedSources[index]]), closedTrips[index]);
    }
    if (ticketMode === "deutschlandticket") for (const source of sources) {
      if (source.container.streams.hop_deutschlandticket) { const covered = await ofFeed(source.feed, unpackStream(source.container, "hop_deutschlandticket")); for (let hop = 0; hop < covered.length; hop++) if (!covered[hop]) flags[source.firstHop + hop] = 0; }
      else { const covered = await ofFeed(source.feed, unpackStream(source.container, "trip_deutschlandticket")), first = firstHops.get(source); for (let trip = 0; trip < covered.length; trip++) if (!covered[trip]) close(source, first, trip); }
    }
    return lists;
  }
  return { tripCount, hopCount, fill };
}
