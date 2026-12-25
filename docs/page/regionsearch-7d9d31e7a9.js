// The search over the timetables cut into regions. Takes the place of worker.js for the kinds of day and tickets that regions.json
// serves, with the same messages in and out (see there). Two things are added to "partial": positions, the places of its tiles in
// the stage's own list, and isFirst, for the first one of a calculation.
//
// 1. The region the place lies in is searched alone: the first colours, and the values where rides leave it.
// 2. The shared table: every ride that crosses from one region to another, and what good journeys use on their way through one.
// 3. Every region alone, with the values of 2 where rides enter it; those in view first, then the nearest.
// 4. The few tiles with stations of several regions, from the profiles those regions hand over.
// Without tiles (start with tiles: null) it hands over the profiles of the stations instead, region by region, for a page that works
// out its tiles itself:
//   in:  { type: "search", identifier, direction, stations, seconds, firstRegions, onlyRegions }    the place's stations by their numbers in the page; firstRegions: the regions to do first, in
//        this order; onlyRegions: true to leave out the others
//   out: { type: "profiles", identifier, region, isFinal, counts, bytes, starts, seconds }    all stations of the region, in the order of their numbers in the page (regions.partOfStation says which); isFinal: false for
//        the surroundings alone, which come again. counts, bytes, starts: see shorttimes.js; for a list counts and pairs, see regionhelper.js
//        { type: "searched", identifier, seconds, memoryBytes, isStopped }
//   A list: { type: "search", identifier, direction, places: [{ stations, seconds }], firstRegions, onlyRegions }. "profiles" then also has place, the
//        position in places; every region comes with all places before it is done with, and only final values are sent.
//   in:  { type: "taken", identifier }    the page has used one "profiles" of a list and let go of it. Needed: without it the search waits, so that
//        the profiles of many places do not pile up
//   Without list and onlyRegions it is a search of several places at once for a page that keeps the values of each. known: per place the regions the page has already; isShort: the times come as bytes and starts, as for one place; placesPerJob: fewer places in one job need less memory at once; mostUntaken: so many
//        "profiles" may be on their way; identifiers: those the places were searched under alone (pauseAfterFirst).
//   in:  { type: "prefer", identifier, regions }    these regions first, of those not begun yet: the view has moved
//   With list (a number) the preparation of the list is kept: a later search with the same list needs no places and goes straight to the
//        regions asked for. selected: only these places, by their positions.
//   in:  { type: "forgetList", list }
//   With restWaits all regions but firstRegions wait; after restAfter milliseconds without work the helpers go until something is asked:
//   in:  { type: "theRest", identifier, regions }    these are wanted now; without regions all
//   in:  { type: "rest" }    ends the helpers and gives their memory back; the next search starts them again, and kept lists stay
//   in:  { type: "stop", identifier }    no further region is begun for this search; those under way still come, then "searched"
// This worker holds the tiles, sorted by region; helpers (regionhelper.js) hold an engine each and one region at a time.
import { startSurely } from "./sureworker-7d9d31e7a9.js?v=7d9d31e7a9";
import { settings } from "./settings-7d9d31e7a9.js?v=7d9d31e7a9";
import { fetchDataFile, isLoading, onLoading, readContainerDirectory, unpackStream } from "./data-7d9d31e7a9.js?v=7d9d31e7a9";
import { addTicketLists, loadCanonicalStations, ofFeed } from "./countries-7d9d31e7a9.js?v=7d9d31e7a9";
import { gapsAround } from "./directwalk-7d9d31e7a9.js?v=7d9d31e7a9";

const DAY_SECONDS = 86400, HOURS = 24, FROM_PLACE = 1, TO_PLACE = 0, KINDS = ["weekday", "friday", "saturday", "sunday"];
let extraChangeSeconds = 0, regions = null, countries = null, tiles = null, ticketMode = "all", days = null, regionOfStation = null, numberInRegion = null, groups = null, regionOfTile = null, helpers = [], endPause = null, canonicalStations = null;
const report = (message, transfer) => self.postMessage(message, transfer || []);
const ticketNumber = () => (ticketMode === "deutschlandticket" ? 1 : 0);
const partOf = (region) => ({ file: regions.regions[region].file, days, ticket: ticketNumber(), isShared: false, mostEntries: groups ? groups[region].mostEntries : 0, ...(joins.has(region) ? { joined: joins.get(region) } : {}) });
const sharedPart = () => ({ file: regions.shared[ticketMode], days, ticket: ticketNumber(), isShared: true, mostEntries: 0 });
const memoryBytes = () => helpers.reduce((sum, helper) => sum + helper.memoryBytes, 0);

async function unpacked(file) { return new Response(new Blob([await fetchDataFile(file)]).stream().pipeThrough(new DecompressionStream("deflate"))).arrayBuffer(); }

onLoading((bytes) => report({ type: "arrived", bytes }));
// The memory of an engine never shrinks. One region (London and around) needs three to four times that of the others and would leave every helper it
// passes that large, so a helper that has grown beyond FRESH_ABOVE gets a new worker once the times of such a region are handed over. Ended workers give
// their memory back at once; an engine merely let go of stays in WebKit for many seconds.
const FRESH_ABOVE = 100e6;                                               // bytes
let startHelper = startHelperWorker;
function startHelperWorker() {
  const waiting = new Map(), helper = { end: () => worker.terminate(), isAsked: () => waiting.size > 0, memoryBytes: 0, isTrickling: false };
  let next = 1, worker = null;
  let broken = null;                                                      // a helper that never came, or stopped: later questions fail at once, too, and do not wait for good
  const failAll = (event) => { broken = new Error(event.message || "a helper stopped"); for (const { reject } of waiting.values()) reject(broken); waiting.clear(); };
  const begin = () => {
    worker = startSurely(new URL("regionhelper-7d9d31e7a9.js?v=7d9d31e7a9", import.meta.url)); worker.onerror = failAll;
    worker.onmessage = ({ data }) => {
      if (data.loaded !== undefined) { report({ type: "arrived", bytes: data.loaded }); return; }
      if (data.trickling !== undefined) { helper.isTrickling = data.trickling; report({ type: "trickling", isTrickling: helpers.some((other) => other.isTrickling) }); return; }
      const { resolve, reject, isDoneWith } = waiting.get(data.id); waiting.delete(data.id);
      if (data.error) reject(new Error(data.error)); else { helper.memoryBytes = data.memoryBytes; resolve(data); }
      if (isDoneWith && !waiting.size && helper.memoryBytes > FRESH_ABOVE) { helper.end(); helper.memoryBytes = 0; helper.isTrickling = false; begin(); helper.ask(startOfHelper()).catch(() => {}); }        // a failure shows with the next question
    };
  };
  // After "profiles" the helper holds nothing that is used again.
  helper.ask = (message) => new Promise((resolve, reject) => { if (broken) { reject(broken); return; } const id = next++; waiting.set(id, { resolve, reject, isDoneWith: message.job === "profiles" }); worker.postMessage(Object.assign({ id }, message)); });
  begin(); return helper;
}

// Additional sets (countries.js): timetables under a licence of their own, in region files of their own. regions.json is made as if they did not exist.
// A set and the regions its walks lead to are searched as one ("joined"): the first of these regions stands for all of them, and only a helper's engine
// holds their files side by side. The shared table knows nothing of the set, so what comes out of a joined region is given to it again (joinedRounds).
// joins: region that stands for others -> { members: all of them, files, setKeys (the set a file belongs to, or ""), changeMaps, walks }; members come in the order in which the engine numbers their stations.
let joins = new Map(), unitOf = null, regionsOfPairs = null, stationCounts = null;
const MOST_ROUNDS = 12;
async function joinSets(known) {
  // A stop of the country can be one that a neighbour's timetable knows too (Paris Est, Lyon Part-Dieu); everything that departs there then stands under one number.
  if (!countries) throw new Error("With an additional set the search needs to know the countries");
  const canonical = known || await loadCanonicalStations(countries); if (!known) report({ type: "canonical", canonical });          // the page gives it to the next search worker: a quarter of a second
  const generalCount = regions.regions.length, all = regions.regions.map((region) => ({ ...region, rowsOf: null })), rows = regions.rows.slice(), rowNumbers = new Map(), rowAt = (list, row) => list.slice(4 * row, 4 * row + 4).join();
  for (let row = 0; row < rows.length / 4; row++) if (!rowNumbers.has(rowAt(rows, row))) rowNumbers.set(rowAt(rows, row), row);
  const stationTotal = regions.sets.reduce((most, set) => Math.max(most, set.offset + set.stationCount), regionOfStation.length), wide = new Uint8Array(stationTotal), walks = [];
  wide.set(regionOfStation);
  for (const set of regions.sets) {
    const ownRegions = new Uint8Array(await ofFeed({ country: true, key: set.key }, unpacked(set.partOfStation))), first = all.length;
    if (ownRegions.length !== set.stationCount) throw new Error("The regions do not fit the stations");
    const changeMap = Uint8Array.from({ length: set.rows.length / 4 }, (nothing, row) => { const values = rowAt(set.rows, row); if (!rowNumbers.has(values)) { rowNumbers.set(values, rows.length / 4); rows.push(...set.rows.slice(4 * row, 4 * row + 4)); } return rowNumbers.get(values); });
    ownRegions.forEach((region, station) => { wide[set.offset + station] = first + region; });
    for (const region of set.regions) all.push({ ...region, rowsOf: changeMap, setKey: set.key });
    const [offsets, targets, seconds] = await ofFeed({ country: true, key: set.key }, fetchDataFile(typeof set.between === "string" ? set.between : set.between.file).then((bytes) => { const container = readContainerDirectory(bytes); return Promise.all(["footpath_offsets", "footpath_targets", "footpath_seconds"].map((name) => unpackStream(container, name))); }));
    for (let station = 0; station + 1 < offsets.length; station++) for (let at = offsets[station]; at < offsets[station + 1]; at++) walks.push([set.offset + station, canonical[set.countryOffset + targets[at]], seconds[at]]);
  }
  if (all.length > 255) throw new Error("The timetables have more regions than this page can number");
  const first = Array.from(all, (nothing, region) => region), firstOf = (region) => { while (first[region] !== region) region = first[region]; return region; };
  for (const [one, other] of walks) { const low = Math.min(firstOf(wide[one]), firstOf(wide[other])), high = Math.max(firstOf(wide[one]), firstOf(wide[other])); first[high] = low; }
  unitOf = Array.from(first, (nothing, region) => firstOf(region));
  regions = { ...regions, regions: all, rows }; regionOfStation = wide;
  // Numbers of the stations in a joined region: those of its first member, then those of the next.
  const counts = stationCounts = new Uint32Array(all.length), bases = new Uint32Array(all.length); for (const region of regionOfStation) counts[region]++;
  for (const [region, unit] of unitOf.entries()) if (region !== unit) { if (!joins.has(unit)) joins.set(unit, { members: [unit], files: [], setKeys: [], changeMaps: [all[unit].rowsOf], walks: null }); const join = joins.get(unit), last = join.members.at(-1); bases[region] = bases[last] + counts[last]; join.members.push(region); join.files.push(all[region].file); join.setKeys.push(all[region].setKey || ""); join.changeMaps.push(all[region].rowsOf); }
  regionsOfPairs = regions.pairs.map((region) => unitOf[region]);
  numberInRegion = new Uint32Array(stationTotal);
  const next = bases.slice(); for (let station = 0; station < stationTotal; station++) { const region = regionOfStation[station]; numberInRegion[station] = next[region]++; regionOfStation[station] = unitOf[region]; }
  for (const [unit, join] of joins) join.walks = Int32Array.from(walks.filter(([one]) => regionOfStation[one] === unit).flatMap(([one, other, seconds]) => [numberInRegion[one], numberInRegion[other], seconds]));
}
// The regions to search: each joined one once.
const searchedRegions = () => regions.regions.map((nothing, region) => region).filter((region) => !unitOf || unitOf[region] === region);
// Values at crossings, by ride and day. Of two for the same the earlier arrival (in the time of the search) counts. keys: pair, table and time of day (regionhelper.js).
function eachValue(values, direction, use) {
  for (let index = 0; index < values.keys.length; index++) {
    const key = values.keys[index], time = key % 2 ** 20, day = Math.round(((direction === FROM_PLACE ? -1 : 1) * values.moments[index] - time) / DAY_SECONDS) + 1;
    use(key * 4 + day, index, values.arrivals[index]);
  }
}
function keepBetter(best, values, direction, limits = [], news = null) {  // limits: further maps that have to be beaten; news: a map that gets the better ones too; returns how many were better
  let count = 0;
  eachValue(values, direction, (name, index, arrival) => {
    const known = best.get(name);
    if ((known !== undefined && known.arrival <= arrival) || limits.some((limit) => limit.has(name) && limit.get(name).arrival <= arrival)) return;
    const own = { key: values.keys[index], moment: values.moments[index], arrival }; best.set(name, own); if (news) news.set(name, own); count++;
  });
  return count;
}
// Two answers of the same place by region, of two values for the same the better.
function joinAnswers(known, more, direction) {
  const joined = new Map(known);
  for (const [region, values] of more) { if (!joined.has(region)) { joined.set(region, values); continue; } const map = new Map(); keepBetter(map, joined.get(region), direction); if (keepBetter(map, values, direction)) joined.set(region, asValues(map)); }
  return joined;
}
const asValues = (best) => { const list = [...best.values()]; return { keys: Float64Array.from(list, ({ key }) => key), moments: Int32Array.from(list, ({ moment }) => moment), arrivals: Int32Array.from(list, ({ arrival }) => arrival) }; };
// The shared table and the joined regions in turn, until nothing that comes out of a joined region is better than what the table knows. For several places at
// once, by their positions. given: per place what comes out of its surroundings. askTable(places, values), askRegion(unit, places, values): one answer per place.
// Returns per place what goes into each region.
async function roundsWithSets(direction, given, askTable, askRegion, afterEachTable = () => {}, isStopped = () => false, onlyNews = false) {
  const best = given.map((lists) => { const map = new Map(); for (const values of lists) keepBetter(map, values, direction); return map; }), entered = given.map(() => new Map()), answers = given.map(() => ({ ofRegion: new Map() }));
  let news = best;
  let open = [...given.keys()].filter((place) => given[place].length);
  for (let round = 0; open.length && !isStopped(); round++) {
    if (round === MOST_ROUNDS) throw new Error("The ways through the regions with additional timetables did not come to an end");
    // Every journey goes back to one value put in. So a later round needs only the values that got better, and joins what comes out with what is known.
    (await askTable(open, open.map((place) => asValues(news[place])))).forEach((answer, index) => {
      const known = answers[open[index]];
      answers[open[index]] = round ? { ofRegion: joinAnswers(known.ofRegion, answer.ofRegion, direction), leaving: joinAnswers(known.leaving, answer.leaving, direction) } : answer;
    });
    afterEachTable(answers);
    const better = new Set(); news = given.map(() => new Map()); const entering = given.map(() => new Map());
    await Promise.all([...joins.keys()].map(async (unit) => {
      // only where more or better values go in than the last time
      const places = open.filter((place) => { const values = answers[place].ofRegion.get(unit); if (!values) return false; if (!entered[place].has(unit)) entered[place].set(unit, new Map()); entering[place].set(unit, new Map()); return keepBetter(entered[place].get(unit), values, direction, [], entering[place].get(unit)) > 0; });
      if (!places.length) return;
      (await askRegion(unit, places, places.map((place) => (onlyNews && round ? asValues(entering[place].get(unit)) : answers[place].ofRegion.get(unit))), round)).forEach((values, index) => {
        const place = places[index], known = new Map(), leaving = answers[place].leaving.get(unit);
        if (leaving) keepBetter(known, leaving, direction);
        if (keepBetter(best[place], values, direction, [known], news[place])) better.add(place);
      });
    }));
    rounds = round + 1; open = open.filter((place) => better.has(place));
  }
  return answers.map(({ ofRegion }) => ofRegion);
}
let rounds = 0;                                                         // of the last search, for measuring
const tableHelper = () => helpers[helpers.length - 1];
const helperOfUnit = (unit) => helpers[[...joins.keys()].indexOf(unit) % Math.max(1, helpers.length - 1)];      // the table's helper is left alone where there are others
// What goes into each region for one place, after the shared table.
let lastToken = 0; const tokens = new Map();                            // per joined region the number of its latest search; its helper may still hold it
async function afterTable(direction, access, given, { place = null, tilesOf = () => null, onFirst = () => {}, onTable = () => {} } = {}) {
  tokens.clear(); rounds = 0;
  if (!given.length) return new Map();
  const ask = (values, more) => tableHelper().ask({ job: "shared", part: sharedPart(), direction, given: values, regionsOfPairs: regions.pairs, ...more });
  if (!joins.size) return (await ask(given)).ofRegion;
  return (await roundsWithSets(direction, [given], async (places, [values]) => [await ask([values], { regionsOfPairs, withLeaving: true })],
    async (unit, places, [values]) => {
      const token = ++lastToken, answer = await helperOfUnit(unit).ask({ job: "passing", part: partOf(unit), direction, access: access.get(unit) || null, given: values, token, tiles: tilesOf(unit), place });
      tokens.set(unit, token); if (answer.minutes) onFirst(unit, answer.minutes);
      return [answer.values];
    }, ([{ ofRegion }]) => onTable(ofRegion)))[0];
}
// The profiles of a region as the page knows it: a joined region comes as its members, one after another.
function byMember(region, answer) {
  if (!joins.has(region)) return [{ ...answer, region }];
  const { counts, pairs, bytes, starts } = answer;
  let station = 0, pair = 0;
  return joins.get(region).members.map((member) => {
    if (bytes) {                                                          // the short form (shorttimes.js)
      const first = station, own = counts.slice(first, station += stationCounts[member]), from = starts[first];
      return { region: member, counts: own, bytes: bytes.slice(from, starts[station]), starts: starts.slice(first, station + 1).map((start) => start - from) };
    }
    const own = counts.slice(station, station += stationCounts[member]), length = own.reduce((sum, count) => sum + count + (count & 1), 0);
    return { region: member, counts: own, pairs: pairs.slice(pair, pair += 2 * length) };
  });
}

// Sorts the tiles by the region of their stations. The last group holds those with stations of several regions, and those without any.
// Each group keeps its own access lists, with the numbers the stations have in their region.
function sortTiles() {
  const between = regions.regions.length, { count, accessOffsets, accessStations, accessSeconds } = tiles;
  regionOfTile = new Uint8Array(count).fill(between);
  const tileCounts = new Int32Array(between + 1), entryCounts = new Int32Array(between + 1);
  for (let tile = 0; tile < count; tile++) {
    const from = accessOffsets[tile], to = accessOffsets[tile + 1];
    let region = from < to ? regionOfStation[accessStations[from]] : between;
    for (let entry = from + 1; entry < to && region !== between; entry++) if (regionOfStation[accessStations[entry]] !== region) region = between;
    regionOfTile[tile] = region; tileCounts[region]++; entryCounts[region] += to - from;
  }
  // With the D-Ticket the walk to the nearest station that is served can take up to a day: more seconds than 16 bits hold.
  const Seconds = ticketMode === "deutschlandticket" ? Int32Array : Uint16Array;
  groups = Array.from(tileCounts, (tileCount, region) => ({ count: 0, entries: 0, numbers: new Int32Array(tileCount), latitudeE7: new Int32Array(tileCount), longitudeE7: new Int32Array(tileCount), isAbroad: new Uint8Array(tileCount),
    offsets: new Uint32Array(tileCount + 1), stations: region === between || joins.has(region) ? new Int32Array(entryCounts[region]) : new numberInRegion.constructor(entryCounts[region]), seconds: new Seconds(entryCounts[region]) }));
  for (let tile = 0; tile < count; tile++) {
    const region = regionOfTile[tile], group = groups[region], at = group.count++;
    group.numbers[at] = tile; group.latitudeE7[at] = tiles.latitudeE7[tile]; group.longitudeE7[at] = tiles.longitudeE7[tile]; group.isAbroad[at] = tile >= tiles.homeCount ? 1 : 0;
    for (let entry = accessOffsets[tile]; entry < accessOffsets[tile + 1]; entry++) { group.stations[group.entries] = region === between ? accessStations[entry] : numberInRegion[accessStations[entry]]; group.seconds[group.entries++] = accessSeconds[entry]; }
    group.offsets[at + 1] = group.entries;
  }
  // The stations of the last group get numbers of their own: region after region, and within one as they stand there.
  const last = groups[between], stations = [...new Set(last.stations)].sort((one, other) => regionOfStation[one] - regionOfStation[other] || numberInRegion[one] - numberInRegion[other]), numberOf = new Map(stations.map((station, number) => [station, number]));
  last.stationsOf = regions.regions.map(() => []);
  for (const station of stations) last.stationsOf[regionOfStation[station]].push(numberInRegion[station]);
  last.global = stations;
  for (let entry = 0; entry < last.entries; entry++) last.stations[entry] = numberOf.get(last.stations[entry]);
  const step = settings.tilesPerEvaluationStep;
  for (const group of groups) { group.mostEntries = 4096; for (let first = 0; first < group.count; first += step) group.mostEntries = Math.max(group.mostEntries, group.offsets[Math.min(first + step, group.count)] - group.offsets[first]); }
  tiles.accessOffsets = tiles.accessStations = tiles.accessSeconds = null;                     // the groups hold them now
}
const tilesToSend = ({ count, latitudeE7, longitudeE7, isAbroad, offsets, stations, seconds }) => ({ count, latitudeE7, longitudeE7, isAbroad, offsets, stations, seconds });
// Some tiles of a group, by their positions in it.
function someTiles(group, positions) {
  const count = positions.length, chosen = { count, latitudeE7: new Int32Array(count), longitudeE7: new Int32Array(count), isAbroad: new Uint8Array(count), offsets: new Uint32Array(count + 1) };
  for (let index = 0; index < count; index++) { const at = positions[index]; chosen.latitudeE7[index] = group.latitudeE7[at]; chosen.longitudeE7[index] = group.longitudeE7[at]; chosen.isAbroad[index] = group.isAbroad[at]; chosen.offsets[index + 1] = chosen.offsets[index] + group.offsets[at + 1] - group.offsets[at]; }
  chosen.stations = new group.stations.constructor(chosen.offsets[count]); chosen.seconds = new group.seconds.constructor(chosen.offsets[count]);
  for (let index = 0; index < count; index++) { const from = group.offsets[positions[index]], to = group.offsets[positions[index] + 1]; chosen.stations.set(group.stations.subarray(from, to), chosen.offsets[index]); chosen.seconds.set(group.seconds.subarray(from, to), chosen.offsets[index]); }
  return chosen;
}
function positionInGroup(tile) {
  const { numbers } = groups[regionOfTile[tile]];
  let low = 0, high = numbers.length - 1;
  while (low < high) { const middle = (low + high) >> 1; if (numbers[middle] < tile) low = middle + 1; else high = middle; }
  return low;
}

let helperCount = 0, usualSpeed = 0;
// A row of change times: getting off or boarding a bus, city rail, a train, and what a train adds at a large station. extraChangeSeconds is shared out to both halves of a
// change; the first boarding needs none, so it stays as it is. The engine holds at most 30:45 for a half (engine.c, CHANGE_UNIT_LIMIT); a few stations are near that already.
const MOST_OF_HALF = 1845, longerRows = (rows) => (extraChangeSeconds ? Array.from(rows, (seconds, at) => (at % 4 === 3 ? seconds : Math.min(seconds + extraChangeSeconds / 2, MOST_OF_HALF - (at % 4 === 2 ? rows[at + 1] : 0)))) : rows);
const startOfHelper = () => ({ job: "start", engineFile: regions.engine, changeRows: longerRows(regions.rows), usualSpeed });
const startHelpers = () => Promise.all(helpers.map((helper) => helper.ask(startOfHelper())));
async function wakeHelpers() { if (helpers.length) return; helpers = Array.from({ length: helperCount }, startHelper); await startHelpers(); }
async function start(message) {
  const started = performance.now();
  ({ regions, countries, ticketMode, tiles } = message);
  days = message.tableKinds.map((kind) => KINDS.indexOf(kind));
  report({ type: "loading", text: "Loading the timetable" });
  ({ helperCount, usualSpeed, extraChangeSeconds = 0 } = message);
  helpers = Array.from({ length: helperCount }, startHelper);
  const withSets = Boolean(regions.sets && regions.sets.length), early = withSets ? null : startHelpers();
  regionOfStation = new Uint8Array(await unpacked(regions.partOfStation));
  joins = new Map(); unitOf = null;
  if (withSets) await joinSets(message.canonical);
  const ready = early || startHelpers();                                 // with sets the change times are known only now
  if (countries && regionOfStation.length !== countries.stationCount) throw new Error("The regions do not fit the stations");
  const counts = new Uint32Array(regions.regions.length);
  if (!withSets) {
    for (const region of regionOfStation) counts[region]++;
    numberInRegion = new (Math.max(...counts) > 65536 ? Uint32Array : Uint16Array)(regionOfStation.length);
    counts.fill(0);
    for (let station = 0; station < regionOfStation.length; station++) numberInRegion[station] = counts[regionOfStation[station]]++;
  }
  if (tiles) {
    if (ticketMode === "deutschlandticket") { canonicalStations = await loadCanonicalStations(countries); await addTicketLists(tiles, countries, canonicalStations); }
    sortTiles();
  }
  await ready;
  helpers[helpers.length - 1].ask({ job: "prepare", part: sharedPart() }).catch(() => {});      // it is needed soon; a failure shows when it is
  // Started before there is a place: the regions with additional timetables can be made ready too.
  if (message.isAhead) for (const unit of joins.keys()) if (helperOfUnit(unit) !== tableHelper()) helperOfUnit(unit).ask({ job: "prepare", part: partOf(unit) }).catch(() => {});
  report({ type: "ready", loadSeconds: (performance.now() - started) / 1000, memoryBytes: memoryBytes() });
}
async function changeTiles(message) {
  tiles = message.tiles; countries = message.countries;
  if (ticketMode === "deutschlandticket") await addTicketLists(tiles, countries, canonicalStations);
  sortTiles();
}

// The place's stations, by region: region -> { stations, seconds }.
function accessOfPlace(tile) {
  const between = regions.regions.length, region = regionOfTile[tile], group = groups[region], at = positionInGroup(tile), access = new Map();
  for (let entry = group.offsets[at]; entry < group.offsets[at + 1]; entry++) {
    const station = region === between ? group.global[group.stations[entry]] : -1, own = region === between ? regionOfStation[station] : region;
    if (!access.has(own)) access.set(own, { stations: [], seconds: [] });
    access.get(own).stations.push(region === between ? numberInRegion[station] : group.stations[entry]); access.get(own).seconds.push(group.seconds[entry]);
  }
  return access;
}

// The place's walks in the numbers of the group of tiles between regions; null when it has none to a station of that group.
function accessBetween(access) {
  const stations = [], seconds = [];
  groups[regions.regions.length].global.forEach((station, number) => { const own = access.get(regionOfStation[station]), at = own ? own.stations.indexOf(numberInRegion[station]) : -1; if (at >= 0) { stations.push(number); seconds.push(own.seconds[at]); } });
  return stations.length ? { stations, seconds } : null;
}

async function calculate(message) {
  const { identifier, tile } = message, started = performance.now(), seconds = () => (performance.now() - started) / 1000, between = regions.regions.length;
  const direction = message.direction === "from" ? FROM_PLACE : TO_PLACE, access = accessOfPlace(tile);
  const place = { latitudeE7: tiles.latitudeE7[tile], longitudeE7: tiles.longitudeE7[tile], isAbroad: tile >= tiles.homeCount, gaps: gapsAround(tiles, tile) };
  report({ type: "progress", identifier, step: "search", fraction: 0 });

  // What the page wants to see first, by region: positions in the region's group and in the stage's list.
  const stages = (message.stages || []).map((stage) => {
    const inGroup = groups.map(() => []), inStage = groups.map(() => []);
    for (let index = 0; index < stage.tiles.length; index++) { const region = regionOfTile[stage.tiles[index]]; inGroup[region].push(positionInGroup(stage.tiles[index])); inStage[region].push(index); }
    return { tiles: stage.tiles, inGroup, inStage };
  });
  let sentCount = 0;
  // minutesAt(index): where the 24 values of the index-th tile of the stage in this region begin.
  const sendAhead = (number, region, minutes, beginOf) => {
    const { tiles: wanted, inStage } = stages[number], positions = Int32Array.from(inStage[region]), ahead = new Uint16Array(positions.length * HOURS);
    if (!positions.length) return;
    for (let index = 0; index < positions.length; index++) { const begin = beginOf(index); ahead.set(minutes.subarray(begin, begin + HOURS), index * HOURS); }
    report({ type: "partial", identifier, stage: number, isFirst: sentCount++ === 0, tiles: Int32Array.from(positions, (position) => wanted[position]), positions, minutes: ahead, seconds: seconds() }, [ahead.buffer]);
  };

  // 1. The surroundings.
  const homes = [...access.keys()], given = await Promise.all(homes.map(async (region, number) => {
    const chosen = stages.flatMap((stage) => stage.inGroup[region]), answer = await helpers[number % helpers.length].ask({ job: "surroundings", part: partOf(region), direction, access: access.get(region), tiles: chosen.length ? someTiles(groups[region], chosen) : null, place });
    let first = 0;
    for (const [index, stage] of stages.entries()) { const before = first; sendAhead(index, region, answer.minutes, (at) => (before + at) * HOURS); first += stage.inGroup[region].length; }
    return answer.values;
  }));
  if (sentCount && message.pauseBeforeTheRest > 0) await new Promise((resolve) => { endPause = resolve; setTimeout(resolve, message.pauseBeforeTheRest); });

  // 2. and 3. The shared table, then region by region.
  const onlyPosition = message.onlyTiles ? new Map(Array.from(message.onlyTiles, (other, index) => [other, index])) : null;
  const minutes = new Uint16Array((onlyPosition ? message.onlyTiles.length : tiles.count) * HOURS);
  const keep = (region, values) => {
    const { numbers } = groups[region];
    for (let first = 0; first < numbers.length;) {                      // runs of neighbouring tiles in one piece
      let length = 1;
      if (onlyPosition) { const at = onlyPosition.get(numbers[first]); if (at !== undefined) minutes.set(values.subarray(first * HOURS, (first + 1) * HOURS), at * HOURS); }
      else { while (first + length < numbers.length && numbers[first + length] === numbers[first] + length) length++; minutes.set(values.subarray(first * HOURS, (first + length) * HOURS), numbers[first] * HOURS); }
      first += length;
    }
    for (const [number, stage] of stages.entries()) sendAhead(number, region, values, (at) => stage.inGroup[region][at] * HOURS);
  };
  const distance = ({ box }) => (box ? Math.hypot((box[0] + box[1]) / 2 - place.latitudeE7, ((box[2] + box[3]) / 2 - place.longitudeE7) * Math.cos(place.latitudeE7 * Math.PI / 180e7)) : Infinity);
  const rank = (region) => (stages.length && stages[0].inGroup[region].length ? 0 : 1);
  const order = regions.regions.map((nothing, region) => region).filter((region) => groups[region].count || groups[between].stationsOf[region].length)
    .sort((one, other) => rank(one) - rank(other) || access.has(other) - access.has(one) || distance(regions.regions[one]) - distance(regions.regions[other]));
  const total = order.length + 1, profiles = regions.regions.map(() => null);
  let ofRegion = null, searchSeconds = 0, tilesSeconds = 0;
  const done = new Set();
  const doRegion = async (helper, region) => {
    const answer = await helper.ask({ job: "region", part: partOf(region), direction, access: access.get(region) || null, given: ofRegion.get(region) || null, tiles: tilesToSend(groups[region]), place, handOver: groups[between].stationsOf[region], ...(tokens.has(region) ? { token: tokens.get(region) } : {}) });
    profiles[region] = answer.profiles; searchSeconds += answer.searchSeconds; tilesSeconds += answer.tilesSeconds;
    keep(region, answer.minutes); done.add(region);
    report({ type: "progress", identifier, step: "tiles", fraction: done.size / total });
  };
  if (!joins.size) {
    ofRegion = await afterTable(direction, access, given);
    await spread(order, doRegion);
  } else await aroundSets();

  // With sets the table is asked more than once. The other regions do not wait for that: they begin with its first answer, and those that get
  // better values from a later one are done again. A joined region comes when the rounds are over, from the search its helper still holds.
  async function aroundSets() {
    const waiting = order.filter((region) => !joins.has(region)), used = new Map(), running = new Set(), working = new Map();
    let failure = null;
    const next = (helper) => {
      const at = failure ? -1 : waiting.findIndex((region) => !running.has(region));
      if (at < 0) return false;
      const [region] = waiting.splice(at, 1); running.add(region);
      const values = ofRegion.get(region); if (values) { if (!used.has(region)) used.set(region, new Map()); keepBetter(used.get(region), values, direction); }
      working.set(helper, doRegion(helper, region).catch((error) => { failure = failure || error; }).then(() => { running.delete(region); working.delete(helper); fill(); }));
      return true;
    };
    let free = helpers.filter((helper) => helpers.length === 1 || ![...joins.keys()].some((unit) => helperOfUnit(unit) === helper));
    const fill = () => { for (const helper of free) if (!working.has(helper)) next(helper); };
    const onTable = (values) => {
      ofRegion = values;
      for (const [region, list] of values) if (!joins.has(region) && !waiting.includes(region) && order.includes(region) && keepBetter(new Map(used.get(region) || []), list, direction)) waiting.push(region);
      waiting.sort((one, other) => order.indexOf(one) - order.indexOf(other));
      fill();
    };
    const tilesOf = (unit) => { const chosen = stages.flatMap((stage) => stage.inGroup[unit]); return chosen.length ? someTiles(groups[unit], chosen) : null; };
    const onFirst = (unit, minutesOfTiles) => { let first = 0; for (const [index, stage] of stages.entries()) { const before = first; sendAhead(index, unit, minutesOfTiles, (at) => (before + at) * HOURS); first += stage.inGroup[unit].length; } };
    try {
      const last = await afterTable(direction, access, given, { place, tilesOf, onFirst, onTable });
      if (!ofRegion) onTable(last);                                      // no station near the place: nothing was asked
      await Promise.all(order.filter((region) => joins.has(region)).map((unit) => doRegion(helperOfUnit(unit), unit)));
    } catch (error) { failure = failure || error; }
    free = helpers; fill();
    while (working.size) await Promise.all(working.values());
    if (failure) throw failure;
  }

  // 4. The tiles between regions.
  if (groups[between].count) keep(between, (await helpers[0].ask({ job: "between", direction, profiles: profiles.filter(Boolean), tiles: tilesToSend(groups[between]), place, access: accessBetween(access), mostEntries: groups[between].mostEntries })).minutes);
  const all = seconds(), share = searchSeconds / Math.max(searchSeconds + tilesSeconds, 1e-9);     // the helpers work side by side: their times stand for shares
  helpers[helpers.length - 1].ask({ job: "prepare", part: sharedPart() }).catch(() => {});
  report({ type: "result", identifier, minutes, searchSeconds: all * share, tilesSeconds: all * (1 - share), memoryBytes: memoryBytes(), ...(joins.size ? { rounds } : {}) }, [minutes.buffer]);
}

const MOST_UNTAKEN_PER_HELPER = 16, PLACES_PER_JOB = 8;
let untaken = 0, currentList = null, currentOrder = [], goOn = [];                                             // profiles of a list the page has not used yet, and who waits for that
const wakeAll = () => { const waiting = goOn; goOn = []; for (const wake of waiting) wake(); };
const groupsOf = (list, size) => Array.from({ length: Math.ceil(list.length / size) }, (nothing, index) => list.slice(index * size, (index + 1) * size));
// Lets the helpers work through jobs, each taking the next one when it is free.
const spread = (queue, work) => Promise.all(helpers.map(async (helper) => { for (let job = queue.shift(); job !== undefined; job = queue.shift()) await work(helper, job); }));
function accessByRegion({ stations, seconds }) {
  const access = new Map();
  stations.forEach((station, index) => { const region = regionOfStation[station]; if (!access.has(region)) access.set(region, { stations: [], seconds: [] }); access.get(region).stations.push(numberInRegion[station]); access.get(region).seconds.push(seconds[index]); });
  return access;
}
// The regions in the order they are to be done: those the page asks for, those of the places, then the others. A joined region comes once.
const regionsInOrder = (message, homes) => [...new Set([...(message.firstRegions || []), ...(message.onlyRegions ? [] : [...homes, ...searchedRegions()])].map((region) => (unitOf ? unitOf[region] : region)))];
// Work for many places in jobs of a few, one after the other.
async function inJobs(places, values, size, work) { const answers = []; for (let first = 0; first < places.length; first += size) answers.push(...await work(places.slice(first, first + size), values.slice(first, first + size))); return answers; }
const GIVEN_UP = new Error("given up");
const lists = new Map();                                                 // list -> { accesses, ofRegions, homes, isWhole }: what is kept of a list
let paused = null;                                                       // the last search of one place that paused
async function prepareList({ places, direction: directionName, identifiers = [], placesPerJob }, isStopped) {
  const perJob = placesPerJob || PLACES_PER_JOB;
  const isPrepared = (place) => Boolean(paused) && identifiers[place] === paused.identifier;
  const direction = directionName === "from" ? FROM_PLACE : TO_PLACE, accesses = places.map(accessByRegion), given = accesses.map(() => []), ofRegions = accesses.map(() => new Map()), homes = new Map();
  // The jobs of a list wait here and not at the helper, so that a list given up leaves none behind: only the job under way still finishes.
  const lastOf = new Map(); let isGivenUp = false;
  const ask = (helper, message) => { const turn = (lastOf.get(helper) || Promise.resolve()).then(() => { if (isGivenUp || isStopped()) { isGivenUp = true; throw GIVEN_UP; } return helper.ask(message); }); lastOf.set(helper, turn.catch(() => {})); return turn; };
  accesses.forEach((access, place) => { for (const region of access.keys()) { if (!homes.has(region)) homes.set(region, []); homes.get(region).push(place); } });
  await spread([...homes].map(([region, places]) => [region, places.filter((place) => !isPrepared(place))]).filter(([, places]) => places.length), async (helper, [region, places]) => {
    if (isStopped()) return;
    const { values } = await ask(helper, { job: "surroundingsOfPlaces", part: partOf(region), direction, places: places.map((place) => ({ access: accesses[place].get(region), given: [] })) });
    places.forEach((place, index) => given[place].push(values[index]));
  });
  if (joins.size) (await roundsWithSets(direction, given, (places, values) => inJobs(places, values, perJob, async (some, own) => (await ask(tableHelper(), { job: "sharedOfPlaces", part: sharedPart(), direction, places: own.map((one) => ({ access: null, given: [one] })), regionsOfPairs, withLeaving: true })).answers),
    (unit, places, values, round) => inJobs(places, values, perJob, async (some, own) => (await ask(helperOfUnit(unit), { job: "passingOfPlaces", part: partOf(unit), direction, places: own.map((one, index) => ({ access: (!round && accesses[some[index]].get(unit)) || null, given: [one] })) })).values), undefined, isStopped, true))
    .forEach((ofRegion, place) => { ofRegions[place] = ofRegion; });
  else await spread(groupsOf([...accesses.keys()].filter((place) => given[place].length), perJob), async (helper, places) => {
    if (isStopped()) return;
    const answer = await ask(helper, { job: "sharedOfPlaces", part: sharedPart(), direction, places: places.map((place) => ({ access: null, given: given[place] })), regionsOfPairs: regions.pairs });
    places.forEach((place, index) => { ofRegions[place] = answer.ofRegions[index]; });
  });
  for (const place of accesses.keys()) if (isPrepared(place)) ofRegions[place] = paused.ofRegion;
  return { accesses, ofRegions, homes, isWhole: !isStopped() };
}
async function searchList(message) {
  const { identifier } = message, started = performance.now(), seconds = () => (performance.now() - started) / 1000, direction = message.direction === "from" ? FROM_PLACE : TO_PLACE, isStopped = () => stopped.has(identifier);
  if (isStopped()) { stopped.delete(identifier); report({ type: "searched", identifier, seconds: 0, memoryBytes: memoryBytes(), isStopped: true }); return; }       // given up before its turn; its list may never have been prepared
  untaken = 0; currentList = identifier;
  const known = lists.get(message.list) || await prepareList(message, isStopped).catch((error) => { if (error !== GIVEN_UP) throw error; return null; });
  if (!known) { stopped.delete(identifier); report({ type: "searched", identifier, seconds: seconds(), memoryBytes: memoryBytes(), isStopped: true }); return; }
  const { accesses, ofRegions, homes } = known, selected = message.selected || [...accesses.keys()];
  if (message.list && known.isWhole) lists.set(message.list, known);
  const order = currentOrder = regionsInOrder(message, homes.keys()), alreadyThere = (message.known || []).map((regionsOfPlace) => new Set(regionsOfPlace));
  const isKnown = (place, region) => Boolean(alreadyThere[place]) && (joins.has(region) ? joins.get(region).members : [region]).every((member) => alreadyThere[place].has(member));
  await spread(order, async (helper, region) => {
    for (const places of groupsOf(selected.filter((place) => !isKnown(place, region)), message.placesPerJob || PLACES_PER_JOB)) {
      while (untaken >= (message.mostUntaken || MOST_UNTAKEN_PER_HELPER * helpers.length) && !isStopped()) await new Promise((resolve) => goOn.push(resolve));
      if (isStopped()) return;
      untaken += places.length * (joins.has(region) ? joins.get(region).members.length : 1);                                         // counted before the work, so that the helpers together keep to the limit
      const { profiles } = await helper.ask({ job: "profilesOfPlaces", part: partOf(region), direction, isShort: message.isShort, places: places.map((place) => ({ access: accesses[place].get(region) || null, given: ofRegions[place].has(region) ? [ofRegions[place].get(region)] : [] })) });
      profiles.forEach((answer, index) => byMember(region, answer).forEach(({ region: member, counts, pairs, bytes, starts }) => report({ type: "profiles", identifier, region: member, place: places[index], isFinal: true, counts, seconds: seconds(), ...(bytes ? { bytes, starts } : { pairs }) }, [counts.buffer, ...(bytes ? [bytes.buffer, starts.buffer] : [pairs.buffer])])));
    }
  });
  report({ type: "searched", identifier, seconds: seconds(), memoryBytes: memoryBytes(), isStopped: stopped.delete(identifier), ...(joins.size ? { rounds } : {}) });
}

const askedLater = new Map();                                             // search -> { isAll, regions }: what the page wants of the regions that wait
function askLater({ identifier, regions: some }) { const asked = askedLater.get(identifier) || { isAll: false, regions: new Set() }; if (some) for (const region of some) asked.regions.add(region); else asked.isAll = true; askedLater.set(identifier, asked); wakeAll(); }
// Those not begun yet, in the new order. The queue stays the same array: the helpers take from it.
function prefer({ identifier, regions: wanted }) {
  if (identifier !== currentList) return;
  const first = new Set(wanted.map((region) => (unitOf ? unitOf[region] : region))), rest = currentOrder.splice(0);
  currentOrder.push(...rest.filter((region) => first.has(region)), ...rest.filter((region) => !first.has(region)));
}
const stopped = new Set();                                              // the searches the page wants no more of
async function searchProfiles(message) {
  const { identifier } = message, started = performance.now(), seconds = () => (performance.now() - started) / 1000, direction = message.direction === "from" ? FROM_PLACE : TO_PLACE, access = accessByRegion(message);
  const send = (searched, isFinal, answer) => byMember(searched, answer).forEach(({ region, counts, bytes, starts }) => report({ type: "profiles", identifier, region, isFinal, counts, bytes, starts, seconds: seconds() }, [counts.buffer, bytes.buffer, starts.buffer]));
  const homes = [...access.keys()], given = await Promise.all(homes.map(async (region, number) => {
    const answer = await helpers[number % helpers.length].ask({ job: "profiles", part: partOf(region), direction, access: access.get(region), given: null, isSurroundings: true });
    send(region, false, answer);
    return answer.values;
  }));
  // pauseAfterFirst: only what is in view; the rest comes with the other places (searchList), which takes over what was prepared here.
  const order = regionsInOrder({ ...message, onlyRegions: message.onlyRegions || message.pauseAfterFirst }, homes);
  // message.restWaits: the regions beyond message.firstRegions wait until the page asks for them (theRest), for some or for all.
  const later = new Set(order); for (const region of message.restWaits ? regionsInOrder({ ...message, onlyRegions: true }, []) : order) later.delete(region);
  const takeAsked = () => { const asked = askedLater.get(identifier), taken = !asked ? [] : asked.isAll ? [...later] : regionsInOrder({ firstRegions: [...asked.regions], onlyRegions: true }, []).filter((region) => later.has(region)); for (const region of taken) later.delete(region); return taken; };
  const untilAsked = async (begin) => { while (later.size && !stopped.has(identifier)) { const taken = takeAsked(); if (taken.length) await begin(taken); else await idle(); } };
  // Nothing asked for a while (message.restAfter): the helpers go and give their memory back. What is known of the crossings stays, so later regions need no new start.
  let isAtRest = () => true;
  const idle = async () => {
    const begun = performance.now(); let isTold = false;
    const timer = message.restAfter ? setInterval(() => {
      if (!isAtRest() || helpers.some((helper) => helper.isAsked())) return;                                // one that is ended now would never answer
      if (!isTold) { isTold = true; postMessage({ type: "atRest", identifier }); }                        // all that was handed over is final: the page may keep it
      if (performance.now() - begun >= message.restAfter) { for (const helper of helpers) helper.end(); helpers = []; }
    }, Math.min(1000, message.restAfter)) : 0;
    await new Promise((resolve) => goOn.push(resolve)); clearInterval(timer); await wakeHelpers();
  };
  // An object and not variables: WebKit (Safari, every browser on an iPhone) at times went on with the former value of a variable in aroundSets once it
  // had compiled isNow, so that half of the regions were never asked for and the page never finished. See also the end of aroundSets.
  const table = { values: joins.size ? null : await afterTable(direction, access, given), isAnswered: false };          // values: the newest answer of the shared table
  const doRegion = async (helper, region, isWanted = () => true) => { if (stopped.has(identifier)) return; const answer = await helper.ask({ job: "profiles", part: partOf(region), direction, access: access.get(region) || null, given: table.values.get(region) || null, ...(tokens.has(region) ? { token: tokens.get(region) } : {}) }); if (isWanted()) send(region, true, answer); };
  if (joins.size) await aroundSets(); else { await spread(order.filter((region) => !later.has(region)), doRegion); await untilAsked((regions) => spread(regions, doRegion)); }
  askedLater.delete(identifier);
  if (message.pauseAfterFirst) paused = { identifier, ofRegion: table.values };

  // With sets the table is asked several times, a second or two in all, but hardly any region outside their country gets anything better from
  // the later answers. So the others begin with the first one, and a region that does get better is searched and sent again (the page takes the
  // later one). Those that got clearly better in an earlier search (message.lateRegions) wait for the last answer, so that no value jumps.
  // If the view itself waits for the last answer, nothing outside it is begun before: it would only take the time of those the view needs.
  // The helpers of the sets stay free for the table's questions, except for what the middle of the view needs (the first message.foremost regions).
  async function aroundSets() {
    const late = new Set(message.lateRegions || []), inOrder = (regions) => new Set(regionsInOrder({ firstRegions: regions, onlyRegions: true }, [])), inView = inOrder(message.firstRegions || []), foremost = inOrder((message.firstRegions || []).slice(0, message.foremost || 0)), viewWaits = [...inView].some((region) => joins.has(region) || late.has(region)), waiting = order.filter((region) => !joins.has(region)), used = new Map(), running = new Set(), working = new Map(), improved = new Map();
    const owners = new Set(helpers.length > 1 ? [...joins.keys()].map(helperOfUnit) : []); let failure = null;
    const failed = (error) => { failure = failure || error; later.clear(); wakeAll(); };                        // nothing waits any longer, so the page is told
    const isNow = (helper, region) => !later.has(region) && (table.isAnswered ? !owners.has(helper) : !late.has(region) && (foremost.has(region) || !owners.has(helper) && (!viewWaits || inView.has(region))));
    const next = (helper) => {
      const at = failure ? -1 : waiting.findIndex((region) => !running.has(region) && isNow(helper, region)); if (at < 0) return;
      const [region] = waiting.splice(at, 1), values = table.values.get(region); running.add(region);
      if (!used.has(region)) used.set(region, new Map());
      if (values) keepBetter(used.get(region), values, direction);
      working.set(helper, doRegion(helper, region, () => !waiting.includes(region)).catch(failed).then(() => { running.delete(region); working.delete(helper); fill(); }));
    };
    // The page may ask for more regions (theRest) before the table has answered: they begin with the first answer.
    const fill = () => { if (!table.values) return; for (const helper of helpers) if (!working.has(helper)) next(helper); };
    const onTable = (values) => {
      table.values = values;
      for (const [region, list] of values) if (used.has(region)) { const count = keepBetter(new Map(used.get(region)), list, direction); if (count) { improved.set(region, count); if (!waiting.includes(region)) waiting.push(region); } }
      waiting.sort((one, other) => order.indexOf(one) - order.indexOf(other)); fill();
    };
    isAtRest = () => table.isAnswered && !owners.size && !working.size;
    // A region asked for while the table is still being asked begins like the others; a joined one after the last answer.
    const doOwn = (regions) => Promise.all(regions.map((region) => doRegion(helperOfUnit(region), region))), own = order.filter((region) => joins.has(region)), firstOwn = own.filter((region) => !later.has(region)), laterOwn = [];
    const rest = untilAsked((regions) => { laterOwn.push(...regions.filter((region) => joins.has(region))); fill(); if (table.isAnswered) return doOwn(laterOwn.splice(0)); }).catch(failed);
    try {
      const last = await afterTable(direction, access, given, { onTable }); if (!table.values) table.values = last;             // no station near the place: nothing was asked
      table.isAnswered = true;
      for (const helper of [...owners]) if (!firstOwn.some((region) => helperOfUnit(region) === helper)) owners.delete(helper);
      const ofHelper = (helper) => doOwn(firstOwn.filter((region) => helperOfUnit(region) === helper)); fill();
      await Promise.all([...new Set(firstOwn.map(helperOfUnit))].map(async (helper) => { await ofHelper(helper); owners.delete(helper); fill(); }));
      await doOwn(laterOwn.splice(0));
    } catch (error) { failed(error); }
    table.isAnswered = true; owners.clear(); fill(); await rest; fill();
    while (working.size) await Promise.all(working.values());
    if (failure) throw failure;
    // Nothing should be left; if it is, the page must still get every region it asked for.
    const left = stopped.has(identifier) ? [] : waiting.filter((region) => !later.has(region)); if (left.length) await spread(left, doRegion);
    if (improved.size) report({ type: "improved", identifier, regions: [...improved].filter(([, count]) => count >= 5).map(([region]) => region) });
  }
  helpers[helpers.length - 1].ask({ job: "prepare", part: sharedPart() }).catch(() => {});
  report({ type: "searched", identifier, seconds: seconds(), memoryBytes: memoryBytes(), isStopped: stopped.delete(identifier), isPaused: Boolean(message.pauseAfterFirst), ...(joins.size ? { rounds } : {}) });
}

let earlier = Promise.resolve();
self.onmessage = (event) => { if (event.data.type === "isBusy") Promise.all(helpers.map((helper) => helper.ask({ job: "isBusy" }))).then((answers) => report({ type: "busy", question: event.data.question, isBusy: isLoading() || answers.some((one) => one.isBusy) }), () => report({ type: "busy", question: event.data.question, isBusy: false })); else if (event.data.type === "continue") { if (endPause) endPause(); } else if (event.data.type === "theRest") askLater(event.data); else if (event.data.type === "prefer") prefer(event.data); else if (event.data.type === "stop") { stopped.add(event.data.identifier); wakeAll(); } else if (event.data.type === "taken") { if (event.data.identifier === currentList) { untaken--; wakeAll(); } } else earlier = earlier.then(() => handle(event.data)); };
async function handle(message) {
  try { if (message.type === "start") await start(message); else if (message.type === "tiles") await changeTiles(message); else if (message.type === "rest") { for (const helper of helpers) helper.end(); helpers = []; } else if (message.type === "forgetList") lists.delete(message.list); else if (message.type === "calculate") { await wakeHelpers(); await calculate(message); } else if (message.type === "search") { await wakeHelpers(); await (message.places || message.list ? searchList(message) : searchProfiles(message)); } }
  catch (error) { report({ type: "failed", identifier: message.identifier, text: String((error && error.message) || error) }); }
}
// For tracesearch.js, which goes through the same steps for single trips, with one helper in its own worker.
export { start, accessByRegion, partOf, sharedPart, afterTable, unpacked };
export const useHelper = (make) => { startHelper = make; }, known = () => ({ regions, joins, unitOf, regionOfStation, numberInRegion, helpers, regionsOfPairs: regionsOfPairs || regions.pairs });
postMessage({ isHere: true });                                          // sureworker.js: the program runs
