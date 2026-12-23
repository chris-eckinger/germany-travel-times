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
//   out: { type: "profiles", identifier, region, isFinal, counts, pairs, seconds }    all stations of the region, in the order of their numbers in the page (regions.partOfStation says which); isFinal: false for
//        the surroundings alone, which come again. counts, pairs: see regionhelper.js
//        { type: "searched", identifier, seconds, memoryBytes, isStopped }
//   A list: { type: "search", identifier, direction, places: [{ stations, seconds }], firstRegions, onlyRegions }. "profiles" then also has place, the
//        position in places; every region comes with all places before it is done with, and only final values are sent.
//   in:  { type: "taken", identifier }    the page has used one "profiles" of a list and let go of it. Needed: without it the search waits, so that
//        the profiles of many places do not pile up
//   in:  { type: "stop", identifier }    no further region is begun for this search; those under way still come, then "searched"
// This worker holds the tiles, sorted by region; helpers (regionhelper.js) hold an engine each and one region at a time.
import { settings } from "./settings.js";
import { fetchDataFile } from "./data.js";
import { addTicketLists, loadCanonicalStations } from "./countries.js";
import { gapsAround } from "./directwalk.js";

const HOURS = 24, FROM_PLACE = 1, TO_PLACE = 0, KINDS = ["weekday", "friday", "saturday", "sunday"];
let regions = null, countries = null, tiles = null, ticketMode = "all", days = null, regionOfStation = null, numberInRegion = null, groups = null, regionOfTile = null, helpers = [], endPause = null, canonicalStations = null;
const report = (message, transfer) => self.postMessage(message, transfer || []);
const ticketNumber = () => (ticketMode === "deutschlandticket" ? 1 : 0);
const partOf = (region) => ({ file: regions.regions[region].file, days, ticket: ticketNumber(), isShared: false, mostEntries: groups ? groups[region].mostEntries : 0 });
const sharedPart = () => ({ file: regions.shared[ticketMode], days, ticket: ticketNumber(), isShared: true, mostEntries: 0 });
const memoryBytes = () => helpers.reduce((sum, helper) => sum + helper.memoryBytes, 0);

function startHelper() {
  const worker = new Worker(new URL("regionhelper.js", import.meta.url), { type: "module" }), waiting = new Map(), helper = { memoryBytes: 0, isTrickling: false };
  let next = 1;
  worker.onmessage = ({ data }) => {
    if (data.trickling !== undefined) { helper.isTrickling = data.trickling; report({ type: "trickling", isTrickling: helpers.some((other) => other.isTrickling) }); return; }
    const { resolve, reject } = waiting.get(data.id); waiting.delete(data.id);
    if (data.error) reject(new Error(data.error)); else { helper.memoryBytes = data.memoryBytes; resolve(data); }
  };
  worker.onerror = (event) => { for (const { reject } of waiting.values()) reject(new Error(event.message || "a helper stopped")); waiting.clear(); };
  helper.ask = (message) => new Promise((resolve, reject) => { const id = next++; waiting.set(id, { resolve, reject }); worker.postMessage(Object.assign({ id }, message)); });
  return helper;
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
    offsets: new Uint32Array(tileCount + 1), stations: region === between ? new Int32Array(entryCounts[region]) : new numberInRegion.constructor(entryCounts[region]), seconds: new Seconds(entryCounts[region]) }));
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

async function start(message) {
  const started = performance.now();
  ({ regions, countries, ticketMode, tiles } = message);
  days = message.tableKinds.map((kind) => KINDS.indexOf(kind));
  report({ type: "loading", text: "Loading the timetable" });
  helpers = Array.from({ length: message.helperCount }, startHelper);
  const ready = Promise.all(helpers.map((helper) => helper.ask({ job: "start", engineFile: regions.engine, changeRows: regions.rows, usualSpeed: message.usualSpeed })));
  const packed = new Blob([await fetchDataFile(regions.partOfStation)]).stream().pipeThrough(new DecompressionStream("deflate"));
  regionOfStation = new Uint8Array(await new Response(packed).arrayBuffer());
  if (countries && regionOfStation.length !== countries.stationCount) throw new Error("The regions do not fit the stations");
  const counts = new Uint32Array(regions.regions.length);
  for (const region of regionOfStation) counts[region]++;
  numberInRegion = new (Math.max(...counts) > 65536 ? Uint32Array : Uint16Array)(regionOfStation.length);
  counts.fill(0);
  for (let station = 0; station < regionOfStation.length; station++) numberInRegion[station] = counts[regionOfStation[station]]++;
  if (tiles) {
    if (ticketMode === "deutschlandticket") { canonicalStations = await loadCanonicalStations(countries); await addTicketLists(tiles, countries, canonicalStations); }
    sortTiles();
  }
  await ready;
  helpers[helpers.length - 1].ask({ job: "prepare", part: sharedPart() }).catch(() => {});      // it is needed soon; a failure shows when it is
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

  // 2. The shared table.
  const { ofRegion } = homes.length ? await helpers[helpers.length - 1].ask({ job: "shared", part: sharedPart(), direction, given, regionsOfPairs: regions.pairs }) : { ofRegion: new Map() };

  // 3. Region by region.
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
  let done = 0, searchSeconds = 0, tilesSeconds = 0;
  await Promise.all(helpers.map(async (helper) => {
    for (let region = order.shift(); region !== undefined; region = order.shift()) {
      const answer = await helper.ask({ job: "region", part: partOf(region), direction, access: access.get(region) || null, given: ofRegion.get(region) || null, tiles: tilesToSend(groups[region]), place, handOver: groups[between].stationsOf[region] });
      profiles[region] = answer.profiles; searchSeconds += answer.searchSeconds; tilesSeconds += answer.tilesSeconds;
      keep(region, answer.minutes);
      report({ type: "progress", identifier, step: "tiles", fraction: ++done / total });
    }
  }));

  // 4. The tiles between regions.
  if (groups[between].count) keep(between, (await helpers[0].ask({ job: "between", direction, profiles: profiles.filter(Boolean), tiles: tilesToSend(groups[between]), place, mostEntries: groups[between].mostEntries })).minutes);
  const all = seconds(), share = searchSeconds / Math.max(searchSeconds + tilesSeconds, 1e-9);     // the helpers work side by side: their times stand for shares
  helpers[helpers.length - 1].ask({ job: "prepare", part: sharedPart() }).catch(() => {});
  report({ type: "result", identifier, minutes, searchSeconds: all * share, tilesSeconds: all * (1 - share), memoryBytes: memoryBytes() }, [minutes.buffer]);
}

const MOST_UNTAKEN_PER_HELPER = 16, PLACES_PER_JOB = 8;
let untaken = 0, currentList = null, goOn = [];                                             // profiles of a list the page has not used yet, and who waits for that
const wakeAll = () => { const waiting = goOn; goOn = []; for (const wake of waiting) wake(); };
const groupsOf = (list, size) => Array.from({ length: Math.ceil(list.length / size) }, (nothing, index) => list.slice(index * size, (index + 1) * size));
// Lets the helpers work through jobs, each taking the next one when it is free.
const spread = (queue, work) => Promise.all(helpers.map(async (helper) => { for (let job = queue.shift(); job !== undefined; job = queue.shift()) await work(helper, job); }));
function accessByRegion({ stations, seconds }) {
  const access = new Map();
  stations.forEach((station, index) => { const region = regionOfStation[station]; if (!access.has(region)) access.set(region, { stations: [], seconds: [] }); access.get(region).stations.push(numberInRegion[station]); access.get(region).seconds.push(seconds[index]); });
  return access;
}
async function searchList(message) {
  const { identifier } = message, started = performance.now(), seconds = () => (performance.now() - started) / 1000, direction = message.direction === "from" ? FROM_PLACE : TO_PLACE;
  const accesses = message.places.map(accessByRegion), given = accesses.map(() => []), ofRegions = accesses.map(() => new Map()), homes = new Map(), isStopped = () => stopped.has(identifier);
  untaken = 0; currentList = identifier;
  accesses.forEach((access, place) => { for (const region of access.keys()) { if (!homes.has(region)) homes.set(region, []); homes.get(region).push(place); } });
  await spread([...homes], async (helper, [region, places]) => {
    if (isStopped()) return;
    const { values } = await helper.ask({ job: "surroundingsOfPlaces", part: partOf(region), direction, places: places.map((place) => ({ access: accesses[place].get(region), given: [] })) });
    places.forEach((place, index) => given[place].push(values[index]));
  });
  await spread(groupsOf([...accesses.keys()].filter((place) => given[place].length), PLACES_PER_JOB), async (helper, places) => {
    if (isStopped()) return;
    const answer = await helper.ask({ job: "sharedOfPlaces", part: sharedPart(), direction, places: places.map((place) => ({ access: null, given: given[place] })), regionsOfPairs: regions.pairs });
    places.forEach((place, index) => { ofRegions[place] = answer.ofRegions[index]; });
  });
  const order = [...new Set([...(message.firstRegions || []), ...(message.onlyRegions ? [] : [...homes.keys(), ...regions.regions.keys()])])];
  await spread(order, async (helper, region) => {
    for (const places of groupsOf([...accesses.keys()], PLACES_PER_JOB)) {
      while (untaken >= MOST_UNTAKEN_PER_HELPER * helpers.length && !isStopped()) await new Promise((resolve) => goOn.push(resolve));
      if (isStopped()) return;
      untaken += places.length;                                         // counted before the work, so that the helpers together keep to the limit
      const { profiles } = await helper.ask({ job: "profilesOfPlaces", part: partOf(region), direction, places: places.map((place) => ({ access: accesses[place].get(region) || null, given: ofRegions[place].has(region) ? [ofRegions[place].get(region)] : [] })) });
      profiles.forEach(({ counts, pairs }, index) => report({ type: "profiles", identifier, region, place: places[index], isFinal: true, counts, pairs, seconds: seconds() }, [counts.buffer, pairs.buffer]));
    }
  });
  report({ type: "searched", identifier, seconds: seconds(), memoryBytes: memoryBytes(), isStopped: stopped.delete(identifier) });
}

const stopped = new Set();                                              // the searches the page wants no more of
async function searchProfiles(message) {
  const { identifier } = message, started = performance.now(), seconds = () => (performance.now() - started) / 1000, direction = message.direction === "from" ? FROM_PLACE : TO_PLACE, access = accessByRegion(message);
  const send = (region, isFinal, { counts, pairs }) => report({ type: "profiles", identifier, region, isFinal, counts, pairs, seconds: seconds() }, [counts.buffer, pairs.buffer]);
  const homes = [...access.keys()], given = await Promise.all(homes.map(async (region, number) => {
    const answer = await helpers[number % helpers.length].ask({ job: "profiles", part: partOf(region), direction, access: access.get(region), given: null, isSurroundings: true });
    send(region, false, answer);
    return answer.values;
  }));
  const { ofRegion } = homes.length ? await helpers[helpers.length - 1].ask({ job: "shared", part: sharedPart(), direction, given, regionsOfPairs: regions.pairs }) : { ofRegion: new Map() };
  const order = [...new Set([...(message.firstRegions || []), ...(message.onlyRegions ? [] : [...homes, ...regions.regions.keys()])])];
  await Promise.all(helpers.map(async (helper) => { for (let region = order.shift(); region !== undefined && !stopped.has(identifier); region = order.shift()) send(region, true, await helper.ask({ job: "profiles", part: partOf(region), direction, access: access.get(region) || null, given: ofRegion.get(region) || null })); }));
  helpers[helpers.length - 1].ask({ job: "prepare", part: sharedPart() }).catch(() => {});
  report({ type: "searched", identifier, seconds: seconds(), memoryBytes: memoryBytes(), isStopped: stopped.delete(identifier) });
}

let earlier = Promise.resolve();
self.onmessage = (event) => { if (event.data.type === "continue") { if (endPause) endPause(); } else if (event.data.type === "stop") { stopped.add(event.data.identifier); wakeAll(); } else if (event.data.type === "taken") { if (event.data.identifier === currentList) { untaken--; wakeAll(); } } else earlier = earlier.then(() => handle(event.data)); };
async function handle(message) {
  try { if (message.type === "start") await start(message); else if (message.type === "tiles") await changeTiles(message); else if (message.type === "calculate") await calculate(message); else if (message.type === "search") await (message.places ? searchList(message) : searchProfiles(message)); }
  catch (error) { report({ type: "failed", identifier: message.identifier, text: String((error && error.message) || error) }); }
}
