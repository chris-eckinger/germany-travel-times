// A background worker: holds the WebAssembly engine with the timetable of one kind of day and runs one calculation at a time.
// The page may run several of these side by side (calculations.js). The engine's memory can only grow, so the page starts a
// fresh worker when another kind of day or another ticket mode is needed; that is how the tables of the earlier one are released.
// Ticket mode "deutschlandticket": while a table is loaded, the hops of every trip the Deutschlandticket does not cover
// lose their "may board" and "may alight" marks, so that no one can get on or off such a trip and the search never uses it.
//
// Messages in:   { type: "start", kindOfDay, ticketMode, engineFile, stationsFile, footpathsFile, tableFiles: [yesterday, today, tomorrow],
//                  countries, tableKinds }                                    the first message; countries: null, or the countries in use besides Germany (countries.js); tableKinds: the kinds of day of tableFiles
//                { type: "tiles", tiles, countries }                          the tiles; the worker is ready with the first ones. Later: other tiles from now on (a country got its small ones); timetable and stations stay
//                { type: "calculate", identifier, tile, direction, stages, pauseBeforeTheRest, onlyTiles }
//                    onlyTiles (optional): the numbers of the tiles that are wanted; the result then holds these alone, in their order.
//                    direction: "to" or "from". stages (optional): [{ tiles: numbers of tiles }, ...], worked out first, in
//                    this order (the tiles the visitor is looking at; a sample of the whole map); each is sent ahead as a
//                    "partial", then the rest follows. pauseBeforeTheRest (optional, for the checks): milliseconds to
//                    wait after the first stage.
//                { type: "continue" }                                         for the checks: ends that wait
// Messages out:  { type: "loading", text }
//                { type: "ready", loadSeconds, memoryBytes }
//                { type: "progress", identifier, step, fraction }             step: "search" or "tiles"
//                { type: "partial", identifier, stage, tiles, minutes, seconds }     minutes: 24 per tile of tiles, in their order; seconds: since the calculation began
//                { type: "result", identifier, minutes, searchSeconds, tilesSeconds, memoryBytes }
//                { type: "failed", identifier, text }
import { settings } from "./settings.js";
import { fetchDataFile, noteUsualSpeed, onTrickling, readContainerDirectory, release, unpackStream, unpackStreamInto } from "./data.js";
import { addTicketLists, loadCanonicalStations, loadJoinedFootpaths, loadJoinedChangeTimes, openJoinedTimetable } from "./countries.js";

const NEVER = 0x3fffffff, DAY_SECONDS = 86400, CLOCK_LIMIT = 262144, HOURS = 24;
const TO_PLACE = 0, FROM_PLACE = 1, MOST_WALKS_OF_TILE = 255, TILES_OF_BLOCK = 128;      // the last two as in engine/walks.c
// The smallest program with an instruction for several numbers at once (WebAssembly SIMD), which the engine is full of. A browser that does not take it cannot run the engine.
const FOUR_AT_ONCE = new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]);
const EARTH_RADIUS_METRES = 6371008.8;

let engine = null, ticketMode = "all", tiles = null, room = null, endPause = null, countries = null, canonicalStations = null, loadSeconds = null;

const report = (message, transfer) => self.postMessage(message, transfer || []);

function allocate(bytes) {
  const pointer = engine.allocate(Math.max(bytes, 1));
  if (!pointer) throw new Error("The device has too little memory for this calculation");
  return pointer;
}

// Unpacks a stream of a data file straight into the engine's memory and returns where it lies.
async function streamIntoEngine(container, name, widenToFourBytes) {
  const stream = container.streams[name];
  if (!stream) return allocate(4);                                   // an optional list that this file does not have
  if (widenToFourBytes && stream.type.BYTES_PER_ELEMENT !== 4) {
    const values = await unpackStream(container, name), pointer = allocate(4 * values.length);
    new Int32Array(engine.memory.buffer, pointer, values.length).set(values);
    return pointer;
  }
  const pointer = allocate(stream.count * stream.type.BYTES_PER_ELEMENT);
  await unpackStreamInto(container, name, (piece, position) => new Uint8Array(engine.memory.buffer, pointer + position, piece.length).set(piece));
  return pointer;
}
const countOf = (container, name) => (container.streams[name] ? container.streams[name].count : 0);

function listIntoEngine(values) {
  const pointer = allocate(4 * values.length);
  new Int32Array(engine.memory.buffer, pointer, values.length).set(values);
  return pointer;
}
// The streams of a kind of day, in the order in which the engine takes them (engine.c: finish_table).
const TABLE_STREAMS = ["trip_first_station", "trip_start_time", "trip_hops", "trip_mode", "hop_arrival_station", "hop_ride", "hop_dwell", "hop_flags"];
const checkTable = (kept) => { if (kept < 0) throw new Error(kept === -1 ? "The device has too little memory for this timetable" : "The timetable could not be loaded (" + kept + ")"); };

// Loads one kind of day for Germany and the other countries in use, as one table (see countries.js).
async function loadJoinedTable(file, kind, earliestDeparture, departureLimit, ticketMode) {
  const joined = await openJoinedTimetable(countries, file, kind, canonicalStations, ticketMode);
  const table = engine.begin_table(joined.tripCount, joined.hopCount);
  checkTable(table);
  const pointers = {};
  const lists = await joined.fill((name, type, count) => { const pointer = pointers[name] = allocate(count * type.BYTES_PER_ELEMENT); return () => new type(engine.memory.buffer, pointer, count); });
  const pair = (hopName, valueName) => [lists[hopName].length, listIntoEngine(lists[hopName]), listIntoEngine(lists[valueName])];
  checkTable(engine.finish_table(table, ...TABLE_STREAMS.map((name) => pointers[name]),
    ...pair("mismatch_hop", "mismatch_station"), ...pair("long_ride_hop", "long_ride_seconds"), ...pair("long_dwell_hop", "long_dwell_seconds"), earliestDeparture, departureLimit));
  return table;
}

// Loads one service day. Only hops leaving from earliestDeparture on and before departureLimit are kept.
async function loadTable(file, earliestDeparture, departureLimit, ticketMode) {
  const container = readContainerDirectory(await fetchDataFile(file));
  const table = engine.begin_table(container.header.tripCount, container.header.hopCount);
  if (table < 0) throw new Error(table === -1 ? "The device has too little memory for this timetable" : "The timetable could not be loaded (" + table + ")");
  const pointers = [];
  for (const name of TABLE_STREAMS) pointers.push(await streamIntoEngine(container, name));
  const lists = {};
  for (const name of ["mismatch_hop", "mismatch_station", "long_ride_hop", "long_ride_seconds", "long_dwell_hop", "long_dwell_seconds"]) lists[name] = await streamIntoEngine(container, name);
  if (ticketMode === "deutschlandticket") {
    const covered = await unpackStream(container, "trip_deutschlandticket");          // per trip: 1 = covered
    const tripHops = new Uint16Array(engine.memory.buffer, pointers[TABLE_STREAMS.indexOf("trip_hops")], container.header.tripCount);
    const hopFlags = new Uint8Array(engine.memory.buffer, pointers[TABLE_STREAMS.indexOf("hop_flags")], container.header.hopCount);
    for (let trip = 0, hop = 0; trip < tripHops.length; hop += tripHops[trip++]) if (!covered[trip]) hopFlags.fill(0, hop, hop + tripHops[trip]);
  }
  const kept = engine.finish_table(table, ...pointers, countOf(container, "mismatch_hop"), lists.mismatch_hop, lists.mismatch_station,
    countOf(container, "long_ride_hop"), lists.long_ride_hop, lists.long_ride_seconds,
    countOf(container, "long_dwell_hop"), lists.long_dwell_hop, lists.long_dwell_seconds, earliestDeparture, departureLimit);
  if (kept < 0) throw new Error(kept === -1 ? "The device has too little memory for this timetable" : "The timetable could not be loaded (" + kept + ")");
  return table;
}

async function start(message) {
  const started = performance.now();
  noteUsualSpeed(message.usualSpeed); onTrickling((isTrickling) => report({ type: "trickling", isTrickling }));
  countries = message.countries || null; ticketMode = message.ticketMode;
  report({ type: "loading", text: "Loading the engine" });
  if (!WebAssembly.validate(FOUR_AT_ONCE)) throw new Error("This browser is too old to calculate travel times. Please use a newer one: Safari from version 16.4 on, or a current Chrome, Edge or Firefox.");
  engine = (await WebAssembly.instantiate(await fetchDataFile(message.engineFile), {})).instance.exports;

  report({ type: "loading", text: "Loading the footpaths between stations" });
  let stationCount = 0;
  const footpathPointers = [];
  if (countries) {
    canonicalStations = await loadCanonicalStations(countries);
    const joined = await loadJoinedFootpaths(countries, message.footpathsFile, canonicalStations);
    stationCount = countries.stationCount;
    for (const name of ["offsets", "targets", "seconds"]) { footpathPointers.push(listIntoEngine(joined[name])); release(joined[name]); }
  } else {
    const footpaths = readContainerDirectory(await fetchDataFile(message.footpathsFile));
    stationCount = footpaths.streams.footpath_offsets.count - 1;
    for (const name of ["footpath_offsets", "footpath_targets", "footpath_seconds"]) footpathPointers.push(await streamIntoEngine(footpaths, name, true));
  }
  if (engine.set_stations(stationCount, ...footpathPointers) !== 0) throw new Error("The stations could not be set up");
  {                                                                  // how long a change takes, by station
    let changes;
    if (countries) changes = await loadJoinedChangeTimes(countries, message.stationsFile, canonicalStations);
    else { const stations = readContainerDirectory(await fetchDataFile(message.stationsFile)); changes = { stationRows: await unpackStream(stations, "change_row"), rows: await unpackStream(stations, "change_rows") }; }
    const stationRows = allocate(stationCount), rows = allocate(4 * changes.rows.length);
    new Uint8Array(engine.memory.buffer, stationRows, stationCount).set(changes.stationRows); new Int32Array(engine.memory.buffer, rows, changes.rows.length).set(changes.rows);
    if (engine.set_change_times(stationRows, changes.rows.length / 4, rows) !== 0) throw new Error("The change times could not be set up");
  }

  // The three tables (TECHNICAL-NOTES 3.4). A table used for one day only is cut to the part that day reads.
  const [yesterdayFile, todayFile, tomorrowFile] = message.tableFiles, tableOfFile = new Map(), chosen = [];
  const partRead = [[DAY_SECONDS, CLOCK_LIMIT], [0, 2 * DAY_SECONDS], [0, DAY_SECONDS]];
  for (const [day, file] of [yesterdayFile, todayFile, tomorrowFile].entries()) {
    if (!tableOfFile.has(file)) {
      report({ type: "loading", text: "Loading the timetable (" + (tableOfFile.size + 1) + " of " + new Set(message.tableFiles).size + ")" });
      const usedOnce = message.tableFiles.filter((other) => other === file).length === 1;
      const earliest = usedOnce ? partRead[day][0] : 0, limit = usedOnce ? partRead[day][1] : CLOCK_LIMIT;
      tableOfFile.set(file, countries ? await loadJoinedTable(file, message.tableKinds[day], earliest, limit, message.ticketMode) : await loadTable(file, earliest, limit, message.ticketMode));
    }
    chosen.push(tableOfFile.get(file));
  }
  const result = engine.choose_days(...chosen);
  if (result !== 0) throw new Error(result === -1 ? "The device has too little memory for this timetable" : "The days could not be set up");
  loadSeconds = (performance.now() - started) / 1000;
}

// The most entries of access lists in one step of tiles.
function mostEntriesOfStep() {
  const step = settings.tilesPerEvaluationStep;
  let most = 0;
  for (let first = 0; first < tiles.count; first += step) most = Math.max(most, tiles.accessOffsets[Math.min(first + step, tiles.count)] - tiles.accessOffsets[first]);
  return most;
}
// Hands the walks of all tiles to the engine, which keeps them packed (engine/walks.c), and lets go of the lists here. In steps that fit into the room.
function packWalks() {
  const { accessOffsets, accessStations, accessSeconds } = tiles;
  let result = engine.begin_walks(tiles.count, accessOffsets[tiles.count]);
  for (let first = 0; first < tiles.count && result === 0;) {
    let count = Math.min(settings.tilesPerEvaluationStep, tiles.count - first);
    while (accessOffsets[first + count] - accessOffsets[first] > room.mostEntries) count = Math.floor((count - 1) / TILES_OF_BLOCK) * TILES_OF_BLOCK;
    if (count === 0) throw new Error("A tile has more stations nearby than the page expects");
    const from = accessOffsets[first], length = accessOffsets[first + count] - from, offsets = new Int32Array(engine.memory.buffer, room.offsets, count + 1);
    for (let index = 0; index <= count; index++) offsets[index] = accessOffsets[first + index] - from;
    new Int32Array(engine.memory.buffer, room.stations, length).set(accessStations.subarray(from, from + length)); new Int32Array(engine.memory.buffer, room.seconds, length).set(accessSeconds.subarray(from, from + length));
    result = engine.add_walks(count, room.offsets, room.stations, room.seconds);
    first += count;
  }
  if (result !== 0) throw new Error(result === -1 ? "The device has too little memory for the tiles" : "The walks could not be set up (" + result + ")");
  release(accessOffsets, accessStations, accessSeconds);              // copies of this worker's own
  tiles.accessOffsets = tiles.accessStations = tiles.accessSeconds = null;
}
// The tiles for the calculations to come. The first ones make the worker ready; the walks of later ones take the place of those before.
async function takeTiles(message) {
  if (loadSeconds === null) return;                                   // the start failed, and the page knows
  tiles = message.tiles; countries = message.countries;
  if (countries && ticketMode === "deutschlandticket") await addTicketLists(tiles, countries, canonicalStations);
  if (room) { packWalks(); return; }
  // Room for the place's walks and for one step of tiles. Taken before the walks and the first calculation, as the engine asks. It stays
  // as it is: walks of later tiles that do not fit in one piece are handed over in several (packWalks).
  const step = settings.tilesPerEvaluationStep, mostEntries = Math.max(mostEntriesOfStep(), MOST_WALKS_OF_TILE * TILES_OF_BLOCK);
  room = { placeStations: allocate(4 * MOST_WALKS_OF_TILE), placeSeconds: allocate(4 * MOST_WALKS_OF_TILE),
    mostEntries, offsets: allocate(4 * (step + 1)), chosen: allocate(4 * step), directWalk: allocate(4 * step), minutes: allocate(2 * HOURS * step),
    stations: allocate(4 * mostEntries), seconds: allocate(4 * mostEntries) };
  packWalks();
  report({ type: "ready", loadSeconds, memoryBytes: engine.memory_bytes() });
}

// Walking seconds straight from the place to every tile of one step: straight line times the detour factor at walking
// speed. A walk of 24 hours or more can never win against the cap, so it is passed as "none".
// chosen: a list of tile numbers, of which those from position first on are meant; without it the tiles first, first + 1, ...
// Where no tile is there is open water (or a country that is switched off). A walk straight to a tile does not count when it crosses
// more than settings.widestGapOnFootMetres without tiles. For now only where the place or the tile lies outside Germany: Germany's
// ready-made results are calculated without this rule (TECHNICAL-NOTES 14.3).
// Worked out once per place: the tiles within a day's walk are drawn into a grid, and rays go out from the place in all directions,
// each until it has met no tile for longer than allowed. A tile counts when the ray in its direction gets that far.
let gaps = null;
function lookForGaps(placeTile) {
  if (gaps && gaps.placeTile === placeTile && gaps.tiles === tiles) return gaps;
  const cell = 125, reach = DAY_SECONDS * settings.walkingKilometresPerHour / 3.6 / settings.directWalkDetourFactor, half = Math.ceil(reach / cell) + 3, width = 2 * half + 1;
  const metresPerUnit = Math.PI / 180e7 * EARTH_RADIUS_METRES, { latitudeE7, longitudeE7, isSmall } = tiles;
  const latitudeOfPlace = latitudeE7[placeTile], longitudeOfPlace = longitudeE7[placeTile], eastPerUnit = metresPerUnit * Math.cos(latitudeOfPlace * Math.PI / 180e7);
  const covered = new Uint8Array(width * width), furthest = (half - 3) * cell;
  let hasForeign = placeTile >= tiles.homeCount;
  for (let tile = 0; tile < tiles.count; tile++) {
    const north = (latitudeE7[tile] - latitudeOfPlace) * metresPerUnit;
    if (north > furthest || north < -furthest) continue;
    const east = (longitudeE7[tile] - longitudeOfPlace) * eastPerUnit;
    if (east > furthest || east < -furthest) continue;
    if (tile >= tiles.homeCount) hasForeign = true;
    const radius = isSmall[tile] ? 200 : 530, column = east / cell + half, row = north / cell + half, cells = radius / cell;       // circles that nearly reach the corners, so that land shows no holes
    covered[Math.round(row) * width + Math.round(column)] = 1;
    for (let y = Math.ceil(row - cells); y <= row + cells; y++) for (let x = Math.ceil(column - cells); x <= column + cells; x++) if ((x - column) ** 2 + (y - row) ** 2 <= cells * cells) covered[y * width + x] = 1;
  }
  gaps = { placeTile, tiles, reached: null, rays: 0, metresPerUnit, eastPerUnit };
  if (!hasForeign) return gaps;
  const step = cell / 2, rays = Math.ceil(2 * Math.PI * furthest / cell), reached = new Float32Array(rays);
  for (let ray = 0; ray < rays; ray++) {
    const angle = 2 * Math.PI * ray / rays, x = Math.cos(angle) / cell, y = Math.sin(angle) / cell;
    let last = 0;
    for (let distance = step; distance <= furthest; distance += step) {
      if (covered[Math.round(half + distance * y) * width + Math.round(half + distance * x)]) last = distance;
      else if (distance - last > settings.widestGapOnFootMetres) break;
    }
    reached[ray] = last;
  }
  gaps.reached = reached; gaps.rays = rays;
  return gaps;
}

// known: the place's walking seconds by station (a Map), see keepWithinKnownWalks in directwalk.js. The walks of the tiles lie packed in the engine.
function keepWithinWalksOf(tile, seconds, known) {
  const count = engine.walks_of(tile, room.placeStations, room.placeSeconds), { buffer } = engine.memory, stations = new Int32Array(buffer, room.placeStations, Math.max(count, 0)), walks = new Int32Array(buffer, room.placeSeconds, Math.max(count, 0));
  let least = 0, most = NEVER;
  for (let entry = 0; entry < count; entry++) { const own = known.get(stations[entry]); if (own === undefined) continue; const other = walks[entry]; most = Math.min(most, own + other); least = Math.max(least, Math.abs(own - other)); }
  if (most === NEVER) return seconds;
  const within = Math.min(Math.max(seconds, least), most); return within < DAY_SECONDS ? within : NEVER;
}
function walksOfPlace(tile) {
  const count = engine.walks_of(tile, room.placeStations, room.placeSeconds), stations = new Int32Array(engine.memory.buffer, room.placeStations, Math.max(count, 0)), seconds = new Int32Array(engine.memory.buffer, room.placeSeconds, Math.max(count, 0));
  return new Map(Array.from(stations, (station, entry) => [station, seconds[entry]]));
}
function fillDirectWalk(placeTile, first, count, chosen, known) {
  const toRadians = Math.PI / 180e7, metresPerSecond = settings.walkingKilometresPerHour / 3.6;
  const placeLatitude = tiles.latitudeE7[placeTile] * toRadians, placeLongitude = tiles.longitudeE7[placeTile] * toRadians, placeCosine = Math.cos(placeLatitude);
  const directWalk = new Int32Array(engine.memory.buffer, room.directWalk, count);
  const { reached, rays, metresPerUnit, eastPerUnit } = countries ? lookForGaps(placeTile) : { reached: null };
  // A tile that lies further away than a day's walk in north-south direction alone needs no further calculation (the 1,000 are a margin of 11 m).
  const furthestNorthE7 = DAY_SECONDS * metresPerSecond / settings.directWalkDetourFactor / EARTH_RADIUS_METRES / toRadians + 1000;
  for (let index = 0; index < count; index++) {
    const tile = chosen ? chosen[first + index] : first + index;
    if (Math.abs(tiles.latitudeE7[tile] - tiles.latitudeE7[placeTile]) > furthestNorthE7) { directWalk[index] = NEVER; continue; }
    const latitude = tiles.latitudeE7[tile] * toRadians, longitude = tiles.longitudeE7[tile] * toRadians;
    const sineLatitude = Math.sin((latitude - placeLatitude) / 2), sineLongitude = Math.sin((longitude - placeLongitude) / 2);
    const metres = 2 * EARTH_RADIUS_METRES * Math.asin(Math.sqrt(sineLatitude * sineLatitude + placeCosine * Math.cos(latitude) * sineLongitude * sineLongitude));
    const seconds = Math.ceil(metres * settings.directWalkDetourFactor / metresPerSecond);
    directWalk[index] = seconds < DAY_SECONDS ? seconds : NEVER;
    if (reached && seconds < DAY_SECONDS && (tile >= tiles.homeCount || placeTile >= tiles.homeCount)) {
      const north = (tiles.latitudeE7[tile] - tiles.latitudeE7[placeTile]) * metresPerUnit, east = (tiles.longitudeE7[tile] - tiles.longitudeE7[placeTile]) * eastPerUnit;
      const ray = Math.round((Math.atan2(north, east) / (2 * Math.PI) + 1) * rays) % rays;
      if (Math.hypot(north, east) > reached[ray] + 530) directWalk[index] = NEVER;                  // the middle of a tile may lie a little behind its edge
    }
    if (known.size && seconds < DAY_SECONDS) directWalk[index] = keepWithinWalksOf(tile, directWalk[index], known);
  }
}

// Door to door by the exact rule, in steps. chosen: a list of tiles in any order, or null for all tiles. minutes gets 24 values per tile, in the list's order.
function evaluate(placeTile, chosen, minutes, reportProgress) {
  const total = chosen ? chosen.length : tiles.count, step = settings.tilesPerEvaluationStep, known = walksOfPlace(placeTile);
  for (let first = 0; first < total; first += step) {
    const count = Math.min(step, total - first);
    if (chosen) new Int32Array(engine.memory.buffer, room.chosen, count).set(chosen.subarray(first, first + count));
    fillDirectWalk(placeTile, first, count, chosen, known);
    if (engine.evaluate_walks(count, chosen ? room.chosen : 0, first, room.directWalk, room.minutes) !== 0) throw new Error("The tiles do not fit the engine");
    minutes.set(new Uint16Array(engine.memory.buffer, room.minutes, count * HOURS), first * HOURS);
    if (reportProgress) reportProgress(first + count);
  }
}

async function calculate(message) {
  const { identifier, tile, direction } = message, calculationStarted = performance.now();
  report({ type: "progress", identifier, step: "search", fraction: 0 });
  // 1. The search over the whole timetable, from or to the place's stations.
  const searchStarted = performance.now();
  const entryCount = engine.walks_of(tile, room.placeStations, room.placeSeconds);
  if (entryCount < 0) throw new Error("The place is not among the engine's tiles");
  const scanned = engine.scan(direction === "from" ? FROM_PLACE : TO_PLACE, entryCount, room.placeStations, room.placeSeconds, 1);
  if (scanned < 0) throw new Error(scanned === -1 ? "The device has too little memory for this calculation" : "The calculation could not be started (" + scanned + ")");
  const searchSeconds = (performance.now() - searchStarted) / 1000;

  const tilesStarted = performance.now();
  if (message.onlyTiles) {
    const minutes = new Uint16Array(message.onlyTiles.length * HOURS);
    evaluate(tile, message.onlyTiles, minutes, (done) => report({ type: "progress", identifier, step: "tiles", fraction: done / message.onlyTiles.length }));
    report({ type: "result", identifier, minutes, searchSeconds, tilesSeconds: (performance.now() - tilesStarted) / 1000, memoryBytes: engine.memory_bytes() }, [minutes.buffer]);
    return;
  }
  // 2. Door to door for every tile, by the exact rule, in steps so that the engine needs little extra room.
  const minutes = new Uint16Array(tiles.count * HOURS);
  // What the page asks for first, in stages (the tiles in view; one tile of every coarser hexagon as a preview of the
  // whole map), is worked out and sent ahead stage by stage. The tiles of a small stage are simply done once more in
  // the pass over all tiles below: that costs their share of a second. After a large stage only the other tiles are
  // done, each tile once.
  const stages = (message.stages || []).filter((stage) => stage.tiles && stage.tiles.length);
  let isDone = null;
  for (const [number, stage] of stages.entries()) {
    const ahead = new Uint16Array(stage.tiles.length * HOURS);
    evaluate(tile, stage.tiles, ahead);
    if (stage.tiles.length * 50 > tiles.count) {
      isDone = isDone || new Uint8Array(tiles.count);
      for (let index = 0; index < stage.tiles.length; index++) { isDone[stage.tiles[index]] = 1; minutes.set(ahead.subarray(index * HOURS, index * HOURS + HOURS), stage.tiles[index] * HOURS); }
    }
    report({ type: "partial", identifier, stage: number, tiles: stage.tiles, minutes: ahead, seconds: (performance.now() - calculationStarted) / 1000 }, [ahead.buffer]);
    if (number === 0 && message.pauseBeforeTheRest > 0) await new Promise((resolve) => { endPause = resolve; setTimeout(resolve, message.pauseBeforeTheRest); });
  }
  if (isDone) {
    let restCount = 0, doneCount = 0;
    for (let other = 0; other < tiles.count; other++) if (!isDone[other]) restCount++;
    doneCount = tiles.count - restCount;
    const rest = new Int32Array(restCount), restMinutes = new Uint16Array(restCount * HOURS);
    for (let other = 0, position = 0; other < tiles.count; other++) if (!isDone[other]) rest[position++] = other;
    evaluate(tile, rest, restMinutes, (done) => report({ type: "progress", identifier, step: "tiles", fraction: (doneCount + done) / tiles.count }));
    // back into the order of the tile list: runs of neighbouring tiles in one piece
    for (let index = 0; index < restCount;) { let runLength = 1; while (index + runLength < restCount && rest[index + runLength] === rest[index] + runLength) runLength++; minutes.set(restMinutes.subarray(index * HOURS, (index + runLength) * HOURS), rest[index] * HOURS); index += runLength; }
  } else evaluate(tile, null, minutes, (done) => report({ type: "progress", identifier, step: "tiles", fraction: done / tiles.count }));
  const tilesSeconds = (performance.now() - tilesStarted) / 1000;
  report({ type: "result", identifier, minutes, searchSeconds, tilesSeconds, memoryBytes: engine.memory_bytes() }, [minutes.buffer]);
}

// One message after the other, in their order; only "continue" is for the calculation under way.
let earlier = Promise.resolve();
self.onmessage = (event) => { if (event.data.type === "continue") { if (endPause) endPause(); } else earlier = earlier.then(() => handle(event.data)); };
async function handle(message) {
  try {
    if (message.type === "start") await start(message);
    else if (message.type === "tiles") await takeTiles(message);
    else if (message.type === "calculate") await calculate(message);
  } catch (error) {
    report({ type: "failed", identifier: message.identifier, text: String((error && error.message) || error) });
  }
}
