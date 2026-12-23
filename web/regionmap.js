// Tiles, places and values by region: only what is in view is loaded and worked out, as finely as the screen can show it.
// All countries are cut the same way, so none of them is ever switched on or off.
//
// A region is a cell of resolution 3. Its tiles come in three classes: a (the first tile of every cell of resolution 7), b (the
// first of every further cell of resolution 8) and c (the rest). A small zoom needs a alone, each tile standing for its cell.
// A chunk is one class of one region: its tiles, the minutes of the places there, their sums (combine.js) and the values shown.
//
// A tile number is made of the region, the place of the tile in it and its size: no list of all tiles is needed to name one.
import { settings } from "./settings.js";
import { createAccumulator } from "./combine.js";
import { createListMap } from "./listmap.js";
import { createPlaceTimes } from "./several.js";
import { fetchDataFile, downloadJson, numbersOfSteps, readContainerDirectory, release, unpackStream, usualSpeed } from "./data.js";
import { mercatorHeight } from "./tiles.js";
import { openKeptSearches } from "./keptsearches.js";
import { STRIPED } from "./mapview.js";

const h3 = globalThis.h3, CLASSES = ["a", "b", "c"], HOURS = 24, SPAN = 2 ** 19;       // 18 bits for the place in the region, one for the size
const numberOf = (region, position, isSmall) => region * SPAN + position * 2 + (isSmall ? 1 : 0), regionOf = (tile) => Math.floor(tile / SPAN), positionOf = (tile) => (tile % SPAN) >> 1, isSmallTile = (tile) => tile % 2 === 1;
const idNumbers = (cell) => [parseInt(cell.slice(0, cell.length - 8), 16), parseInt(cell.slice(-8), 16)];
const positionOfId = (high, low) => ((high & 0xF) << 14) | (low >>> 18);
const cornersOfCell = (cell) => { const ring = h3.cellToBoundary(cell), corners = new Float64Array(2 * ring.length); ring.forEach(([latitude, longitude], corner) => { corners[2 * corner] = longitude; corners[2 * corner + 1] = mercatorHeight(latitude); }); return corners; };
// How fine the tiles have to be: the finest cells that are still about two screen points wide.
export function levelOfZoom(zoom) { const pointsPerDegree = 512 * 2 ** zoom / 360, narrowest = settings.narrowestCellPoints || 1.9; return 0.0132 * pointsPerDegree / Math.sqrt(7) >= narrowest ? 9 : 0.0132 * pointsPerDegree >= narrowest ? 8 : 7; }
const classesOfLevel = (level) => CLASSES.slice(0, level - 6);

// A phone: a touch screen of phone width, or a device that reports 4 GB of memory or less.
export const isPhoneDevice = () => Boolean((globalThis.matchMedia && matchMedia("(pointer: coarse) and (max-width: 700px)").matches) || (navigator.deviceMemory && navigator.deviceMemory <= 4));

// getRegions(): resolves to what regions.js read (the timetables cut into regions).
// onChange(what): "tiles", "values" (new values somewhere), "done" (everything in view is there), "search" (progress), "failed".
export async function createRegionMap({ mapView, isPhone, getRegions, onChange, ticketNow = () => "all", isTogether = () => false, estimate = null, folder = "regions/" }) {
  const limits = isPhone ? { isPhone, workers: 2, helpers: 2, tiles: 300000, megabytes: 90, searches: 6, idleMilliseconds: 20000, unpacked: 40, keptMegabytes: 200 }
    : { isPhone, workers: Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1)), helpers: 3, tiles: 700000, megabytes: 180, searches: 40, idleMilliseconds: 180000, unpacked: 40, keptMegabytes: 600 };
  const orderLoading = fetchDataFile(folder + "stations-map.bin").then(numbersOfSteps), shapesLoading = fetchDataFile(folder + "shapes.bin").then(readContainerDirectory), index = await downloadJson(folder + "index.json");
  if (estimate) estimate.knowRegions(index.regions);
  for (const region of index.regions) {
    const ring = h3.cellToBoundary(region.cell); region.middle = h3.cellToLatLng(region.cell); region.high = idNumbers(region.cell)[0];
    region.box = [Math.min(...ring.map((one) => one[0])) - 0.1, Math.min(...ring.map((one) => one[1])) - 0.15, Math.max(...ring.map((one) => one[0])) + 0.1, Math.max(...ring.map((one) => one[1])) + 0.15];
  }
  const regionOfCell = new Map(index.regions.map((region, number) => [region.cell, number]));
  let running = null;                                  // the search under way: { identifier, members }, one place or, in the trial "together", several; state.searching names the first only when the visitor asked for it
  const state = { failure: "", searchSeconds: [], get searching() { return running && running.members.find((one) => target.has(one.key)) || null; }, waitingSearches: 0, finished: [], isDone: false, marks: { movedAt: 0, settled: [], paints: [] } };
  const fail = (text) => { if (!state.failure) { state.failure = String(text); onChange("failed"); } };

  // ---- tiles by number -----------------------------------------------------------------------------------------------
  const shapes = new Map();                          // region -> { positions, kinds } (kinds: bit 0 small, bit 1 in Germany), or the promise of it
  function loadShape(region) {
    if (!shapes.has(region)) shapes.set(region, (async () => {
      const bytes = await unpackStream(await shapesLoading, String(region)), count = bytes.length / 4, positions = new Uint32Array(count);
      for (let tile = 0, position = 0; tile < count; tile++) positions[tile] = position += bytes[count + tile] | (bytes[2 * count + tile] << 8) | (bytes[3 * count + tile] << 16);
      const shape = { positions, kinds: bytes.slice(0, count) }; shapes.set(region, shape); return shape;
    })());
    return shapes.get(region);
  }
  const shapeAt = (region) => { const shape = shapes.get(region); return shape && shape.positions ? shape : null; };
  const findIn = (positions, position) => { let low = 0, high = positions.length - 1; while (low <= high) { const middle = (low + high) >> 1; if (positions[middle] < position) low = middle + 1; else if (positions[middle] > position) high = middle - 1; else return middle; } return -1; };
  const cellNumbers = (tile, resolution = isSmallTile(tile) ? 9 : 8) => { const position = positionOf(tile), high = index.regions[regionOf(tile)].high; return [(((position & 0x3FFF) << 18) | 0x3FFFF | (resolution < 9 ? 7 << 18 : 0) | (resolution < 8 ? 7 << 21 : 0)) >>> 0, ((high & 0x000FFFF0) | 0x08000000 | (resolution << 20) | (position >>> 14)) >>> 0]; };
  const cellOf = (tile, resolution) => { const [low, high] = cellNumbers(tile, resolution); return high.toString(16) + low.toString(16).padStart(8, "0"); };
  function tileOfCells(cells) {                        // cells: the cells of resolution 9 and 8 around a point
    for (const cell of cells) {
      const region = regionOfCell.get(h3.cellToParent(cell, 3)); if (region === undefined || !index.regions[region].tiles) continue;
      const shape = shapeAt(region); if (!shape) continue;
      const isSmall = h3.getResolution(cell) === 9, at = findIn(shape.positions, positionOfId(...idNumbers(cell)));
      if (at >= 0 && Boolean(shape.kinds[at] & 1) === isSmall) return numberOf(region, shape.positions[at], isSmall);
    }
    return -1;
  }
  const classOf = (tile) => {                          // the chunk a tile lies in
    const { positions } = shapeAt(regionOf(tile)), at = findIn(positions, positionOf(tile)), before = at ? positions[at - 1] : -64;
    return positions[at] >>> 6 !== before >>> 6 || !at ? "a" : positions[at] >>> 3 !== before >>> 3 ? "b" : "c";
  };
  const points = new Map();
  const tiles = {
    count: index.tiles,
    // Loads what is needed to name the tiles at these points: [[latitude, longitude], ...].
    bring: (wanted) => Promise.all([...new Set(wanted.map(([latitude, longitude]) => regionOfCell.get(h3.latLngToCell(latitude, longitude, 3))))].filter((region) => region !== undefined && index.regions[region].tiles).flatMap((region) => [region, ...neighbours(region)]).map(loadShape)),
    isKnownAt: (latitude, longitude) => { const region = regionOfCell.get(h3.cellToParent(h3.latLngToCell(latitude, longitude, 9), 3)); return region === undefined || !index.regions[region].tiles || Boolean(shapeAt(region)); },
    at: (latitude, longitude) => tileOfCells([h3.latLngToCell(latitude, longitude, 9), h3.latLngToCell(latitude, longitude, 8)]),
    idText: (tile) => cellOf(tile),
    ofIdText: (text) => tileOfCells([text]),
    // The middle of a tile, in 1e-7 degrees.
    point(tile) { if (!points.has(tile)) { if (points.size > 5000) points.clear(); points.set(tile, h3.cellToLatLng(cellOf(tile)).map((degrees) => Math.round(degrees * 1e7))); } return points.get(tile); },
    outline: (tile) => h3.cellToBoundary(cellOf(tile), true),
    parentText: (tile) => cellOf(tile, 8),
    isHome: (tile) => { const { positions, kinds } = shapeAt(regionOf(tile)); return Boolean(kinds[findIn(positions, positionOf(tile))] & 2); },
    residents: (tile) => { const place = placeOf(tile); return place && hasWalks(place.chunk) ? place.chunk.geometry.population[place.at] : null; },
    firstStation: (tile) => { const place = placeOf(tile), station = place ? place.chunk.geometry.firstStation[place.at] : -1; return station < 0 || !stationNames ? -1 : stationNames[station]; },
  };
  // A cell of resolution 9 can lie just outside the resolution 3 cell of its point's own parent: the regions around are loaded with it.
  const neighbours = (region) => h3.gridDisk(index.regions[region].cell, 1).map((cell) => regionOfCell.get(cell)).filter((number) => number !== undefined && number !== region && index.regions[number].tiles);

  // ---- chunks --------------------------------------------------------------------------------------------------------
  const chunks = new Map();                            // region -> { worker, a, b, c }
  const workers = [], loadOfWorker = [];
  // The tiles of a chunk come twice: first where they lie (isOutline), then with their residents and what is known from their walks.
  const hasWalks = ({ geometry }) => Boolean(geometry && !geometry.isOutline);
  const newChunk = (region, name) => ({ region, name, geometry: null, isOutlineAsked: false, isAsked: false, minutes: new Map(), asked: new Set(), sums: null, values: null, valuesFor: "", colours: null, coloursFor: "", times: null, seenAt: 0, smallest: Infinity, largest: -Infinity });
  function chunkOf(region, name) { let held = chunks.get(region); if (!held) chunks.set(region, held = { worker: -1 }); return held[name] || (held[name] = newChunk(region, name)); }
  function workerFor(region) { let held = chunks.get(region); if (!held) chunks.set(region, held = { worker: -1 }); if (held.worker < 0) { held.worker = loadOfWorker.indexOf(Math.min(...loadOfWorker)); loadOfWorker[held.worker] += index.regions[region].tiles; } return workers[held.worker]; }
  function* everyChunk() { for (const held of chunks.values()) for (const name of CLASSES) if (held[name]) yield held[name]; }
  // Where a tile stands: { chunk, at }, or null while its chunk is not there.
  function placeOf(tile) {
    const region = regionOf(tile), held = chunks.get(region); if (!held || !shapeAt(region)) return null;
    const chunk = held[classOf(tile)]; if (!chunk || !chunk.geometry) return null;
    const { positions } = chunk.geometry, at = findIn(positions, positionOf(tile)); return at < 0 ? null : { chunk, at };
  }
  // The same, or the tile that stands for it on the map while the exact one is not there.
  function shownPlaceOf(tile) {
    const exact = placeOf(tile); if (exact && exact.chunk.values) return exact;
    const held = chunks.get(regionOf(tile)); if (!held) return null;
    for (const [name, rest] of [["b", 7], ["a", 63]]) {
      const chunk = held[name]; if (!chunk || !chunk.geometry || !chunk.values) continue;
      const { positions } = chunk.geometry, group = positionOf(tile) & ~rest; let low = 0, high = positions.length; while (low < high) { const middle = (low + high) >> 1; if (positions[middle] < group) low = middle + 1; else high = middle; }
      if (low < positions.length && (positions[low] & ~rest) === group) return { chunk, at: low };
    }
    return null;
  }

  // ---- places and their searches ---------------------------------------------------------------------------------------
  // The timetables are cut into search regions of their own. partOfStation: the page's number of a station -> its search region.
  // waitsFor: the search regions with the stations of a region and its neighbours.
  let order = null, partOfStation = null, numberInPart = null, waitsFor = null, search = null, searchFor = "", idleTimer = 0, nextIdentifier = 1;
  const searches = new Map();                          // key of a job -> { identifier, job, raw, packed, open, isSearched, position, isHome, access, usedAt }
  let ahead = new Map(), target = new Map(), watchedTiles = [], shown = { mark: "", valuesOf: null }, viewName = "";
  // Long lists go another way (listmap.js): the page holds no times of single places for them.
  const isLong = () => target.size > (isPhone ? settings.severalMostPlacesOnPhones : settings.severalMostPlaces);
  const viewOf = (job) => job.kindOfDay + "|" + job.ticketMode;
  let regionsLoading = null;
  const loadingRegions = () => regionsLoading || (regionsLoading = getRegions().catch((error) => { regionsLoading = keptOpening = null; throw error; }));   // a later try asks again
  const stationsReady = async () => {
    const regions = await loadingRegions(); if (!regions) throw new Error("The timetables of the regions do not belong to this site");
    if (partOfStation) return regions;
    const bytes = await fetchDataFile(regions.partOfStation), parts = new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate"))).arrayBuffer());
    if (partOfStation) return regions;
    order = await orderLoading; numberInPart = new Uint32Array(parts.length); const inPart = new Uint32Array(regions.regions.length);
    for (let station = 0; station < parts.length; station++) numberInPart[station] = inPart[parts[station]]++;
    const partsOf = index.regions.map(({ firstStation, stations }) => { const found = new Set(); for (let station = firstStation; station < firstStation + stations; station++) found.add(parts[order[station]]); return [...found]; });
    waitsFor = index.regions.map((region) => [...new Set((region.needs || []).flatMap((need) => partsOf[need]))]); partOfStation = parts;
    return regions;
  };
  // Small files and tables every first place needs, fetched once the map stands: after the click each step of it would wait for the map's painting.
  let isReadied = false;
  const readyForPlaces = () => { if (isReadied) return; isReadied = true; stationsReady().then(async (regions) => { openKept(); if (!(navigator.connection && navigator.connection.saveData)) for (const file of [regions.engine, regions.shared[ticketNow()]]) await fetchDataFile(file); }).catch(() => {}); };
  // On a slow line every file that is not needed yet stands in the way of those a new place needs. So there the walks of the view come one file
  // at a time while nothing is searched, and with a place the finer ones wait until its times for their region are there.
  // The first large file tells the speed. Nothing can be drawn before it is there, so waiting for it costs nothing.
  let isSpeedKnown = false; shapesLoading.then(() => { isSpeedKnown = true; look(); }).catch(() => {});
  const isSlowLine = () => { const speed = usualSpeed(); return speed > 0 && speed < settings.slowLineBytesPerSecond; };
  function mayLoad(region, name) {
    if (!isSpeedKnown) return false;
    if (!isSlowLine()) return true;
    if (target.size && name !== classesOfLevel(level)[0]) return false;
    const file = index.regions[region][name];
    for (const chunk of everyChunk()) if (chunk.isAsked && !hasWalks(chunk) && index.regions[chunk.region][chunk.name] !== file) return false;
    return true;
  }   // a failure is reported when a place needs them
  // One search worker at a time, for one kind of day and ticket. It goes when it has had nothing to do for a while.
  // Asked for again while it still waits for its files, it is the same start: a second one would clear away the search that waits for the first.
  let searchStarting = null;
  function searchWorkerFor(job) {
    clearTimeout(idleTimer);
    if (searchFor === viewOf(job) && (search || searchStarting)) return Promise.resolve(search || searchStarting);
    endSearch(); searchFor = viewOf(job);
    const starting = searchStarting = startSearch(job); starting.catch(() => {}).then(() => { if (searchStarting === starting) searchStarting = null; });
    return starting;
  }
  async function startSearch(job) {
    const wanted = searchFor, regions = await stationsReady(); if (searchFor !== wanted || search) return search;
    const worker = search = new Worker(new URL("regionsearch.js", import.meta.url), { type: "module" }), { yesterday = job.kindOfDay, tomorrow = job.kindOfDay } = settings.daysAround[job.kindOfDay] || {};
    worker.onmessage = ({ data }) => { if (worker === search) fromSearch(data); }; worker.onerror = (event) => fail(event.message || "the search stopped");
    worker.postMessage({ type: "start", regions, countries: null, tiles: null, ticketMode: job.ticketMode, tableKinds: [yesterday, job.kindOfDay, tomorrow], helperCount: limits.helpers, usualSpeed: usualSpeed() });
    return worker;
  }
  function endSearch() { clearTimeout(idleTimer); lists.forget(); if (search) search.terminate(); search = searchStarting = null; searchFor = ""; if (running) for (const one of running.members) if (!one.isKept) { one.raw = []; one.packed = []; one.isBegun = false; } running = null; }
  function searchNext() {
    if (isLong()) {
      if (running) { if (search) search.postMessage({ type: "stop", identifier: running.identifier }); for (const one of running.members) if (!one.isKept) { one.raw = []; one.isBegun = false; } running = null; }
      clearTimeout(idleTimer); state.waitingSearches = 0; lists.look(); return;
    }
    lists.stop();
    if (state.searching) return;
    const waiting = (wanted) => [...wanted.keys()].map((key) => searches.get(key)).filter((one) => one && !one.isBegun), open = waiting(target); state.waitingSearches = open.length;
    // What was asked for goes first; only when all of that is there comes what is prepared, in its order.
    const prepared = !open.length && isComplete() ? waiting(ahead) : [], next = groupOf(open) || groupOf(prepared);
    if (running) {
      const order = [...ahead.keys()], rank = (one) => order.indexOf(one.key); if (running.members.some((one) => ahead.has(one.key)) && (!next || !target.has(next[0].key) && Math.min(...running.members.map(rank).filter((place) => place >= 0)) < rank(next[0]))) return;
      const stopped = running; running = null; if (search) search.postMessage({ type: "stop", identifier: stopped.identifier });
      for (const one of stopped.members) if (!one.isKept) { searches.delete(one.key); forgetPlace(one); for (const chunk of everyChunk()) { chunk.minutes.delete(one.key); chunk.asked.delete(one.key); } if (ahead.has(one.key)) enter(one.job); }
    }
    if (!next) { if (!open.length && search) { clearTimeout(idleTimer); idleTimer = setTimeout(endSearch, limits.idleMilliseconds); } return; }
    const group = running = { identifier: next[0].identifier, members: next }, isAsked = target.has(next[0].key), stationsOf = (one) => ({ stations: one.access.stations.map((station) => order[station]), seconds: one.access.seconds });
    for (const one of next) one.isBegun = true; if (isAsked) state.waitingSearches -= next.length;
    searchWorkerFor(next[0].job).then((worker) => {
      if (!worker || running !== group) return;
      const firstRegions = [...new Set([...[...neededChunks()].flatMap(([region, name]) => partsFor(chunkOf(region, name))), ...wantedRegions.flatMap((region) => waitsFor[region])])], { identifier } = group, { direction } = next[0].job;
      worker.postMessage(next.length === 1 ? { type: "search", identifier, direction, ...stationsOf(next[0]), firstRegions } : { type: "search", identifier, direction, places: next.map(stationsOf), firstRegions });
    }).catch((error) => { if (next.some((one) => target.has(one.key))) fail(error.message || error); else { ahead = new Map(); for (const one of next) searches.delete(one.key); if (running === group) running = null; } });
    onChange("search");
  }
  // What is searched next of these: one place, or in the trial "together" as many as go into one search, once all of them know their stations.
  function groupOf(waiting) {
    if (!isTogether() || waiting.length < 2) { const one = waiting.find((one) => one.access); return one ? [one] : null; }
    const [first] = waiting, view = (one) => one.job.direction + "|" + viewOf(one.job), alike = waiting.filter((one) => view(one) === view(first)).slice(0, settings.mostSearchedTogether);
    return alike.every((one) => one.access) ? alike : null;
  }
  function fromSearch(data) {
    if (data.type === "failed") { fail(data.text); return; }
    if (data.type === "trickling") { state.isTrickling = data.isTrickling; onChange("search"); return; }
    if (typeof data.identifier === "string") { lists.fromSearch(data); return; }
    if (!running || data.identifier !== running.identifier) return;
    const { members } = running;
    // The surroundings searched alone come first and can still improve: left out, so that no value changes on the screen.
    if (data.type === "profiles" && data.isFinal) {
      const one = members[data.place || 0], starts = new Uint32Array(data.counts.length + 1); for (let station = 0; station < data.counts.length; station++) starts[station + 1] = starts[station] + data.counts[station] + (data.counts[station] & 1);
      if (!one.isKept) one.raw[data.region] = { counts: data.counts, pairs: data.pairs, starts };
      if (members.length > 1) search.postMessage({ type: "taken", identifier: data.identifier });
      look();
    }
    if (data.type === "searched" && !data.isStopped) {
      const seconds = data.seconds / members.length;                         // for each place of a search of several: its share
      for (const one of members) { one.isSearched = true; if (target.has(one.key)) state.finished.unshift({ job: one.job, seconds }); }
      state.searchSeconds.unshift(seconds); state.searchSeconds.length = Math.min(5, state.searchSeconds.length); state.finished.length = Math.min(10, state.finished.length); state.searchMegabytes = data.memoryBytes / 1048576;
      running = null; look(); searchNext(); packWhenQuiet(); onChange("search");
    }
  }
  const forgetPlace = (one) => { for (const worker of workers) worker.postMessage({ type: "forget", place: one.identifier }); };
  // The search regions a chunk needs: those with a station its tiles walk to. Until its tiles are there: all of its region and the neighbours.
  const partsFor = (chunk) => { if (!chunk.parts && hasWalks(chunk) && partOfStation) { const found = new Uint8Array(256); for (const station of chunk.geometry.reached) found[partOfStation[order[station]]] = 1; chunk.parts = []; for (let part = 0; part < 256; part++) if (found[part]) chunk.parts.push(part); } return chunk.parts || waitsFor && waitsFor[chunk.region]; };
  const isAtHand = (one, chunk) => { if (!one || !one.position) return false; if (one.packed.length === index.regions.length && !one.open) return true; const parts = partsFor(chunk); return Boolean(parts) && parts.every((part) => one.raw[part]); };
  // The arrival times of a place at the stations of one region: put together from what the search regions handed over, or packed.
  // list: the stations that are meant, in their order; the others are left empty. Without it all are.
  function profileOf(one, region, list) {
    if (one.packed[region]) return { region, packed: one.packed[region] };
    const { firstStation, stations } = index.regions[region], counts = new Uint32Array(stations), length = list ? list.length : stations; let total = 0;
    for (let number = 0; number < length; number++) { const station = list ? list[number] : number, today = order[firstStation + station], count = one.raw[partOfStation[today]].counts[numberInPart[today]]; counts[station] = count; total += count + (count & 1); }
    const pairs = new Int32Array(2 * total);
    for (let number = 0, at = 0; number < length; number++) {
      const station = list ? list[number] : number, count = counts[station]; if (!count) continue;
      const today = order[firstStation + station], part = one.raw[partOfStation[today]], from = 2 * part.starts[numberInPart[today]];
      pairs.set(part.pairs.subarray(from, from + 2 * count), at); at += 2 * (count + (count & 1));
    }
    return { region, counts, pairs };
  }
  // A worker gets the times of a place once, and only at the stations its tiles walk to; it adds what comes later to what it has and keeps
  // the latest regions. heldBy[worker]: place and region -> 1 for every station it has. Both sides follow the same rule in the same order
  // (joinProfiles in tileworker.js), so nothing has to be asked.
  const heldBy = [];
  function sendWork(one, region, classes) {
    const worker = workerFor(region), number = chunks.get(region).worker, held = heldBy[number] || (heldBy[number] = new Map()), buffers = [], geometries = classes.map((name) => chunkOf(region, name)).map((chunk) => (hasWalks(chunk) ? chunk.geometry : null));
    const profiles = index.regions[region].needs.map((need) => {
      const key = one.identifier + "/" + need, { firstStation, stations } = index.regions[need], had = held.get(key), has = had || new Uint8Array(stations), missing = [], add = (station) => { if (!has[station]) { has[station] = 1; missing.push(station); } };
      held.delete(key); held.set(key, has);
      if (geometries.every(Boolean)) for (const { reached } of geometries) for (let at = firstAtLeast(reached, firstStation); at < reached.length && reached[at] < firstStation + stations; at++) add(reached[at] - firstStation);
      else for (let station = 0; station < stations; station++) add(station);         // its tiles are not here yet
      if (had && !missing.length) return { region: need };
      const profile = profileOf(one, need, missing.sort((first, second) => first - second)); if (profile.counts) buffers.push(profile.counts.buffer, profile.pairs.buffer); else has.fill(1); return profile;
    });
    while (held.size > limits.unpacked) held.delete(held.keys().next().value);
    worker.postMessage({ type: "work", place: one.identifier, region, classes, profiles }, buffers);
  }
  const firstAtLeast = (list, value) => { let low = 0, high = list.length; while (low < high) { const middle = (low + high) >> 1; if (list[middle] < value) low = middle + 1; else high = middle; } return low; };
  function restWorkers() { workers.forEach((worker, number) => { heldBy[number] = new Map(); worker.postMessage({ type: "rest" }); }); }
  // Packed they take about a fifth. That waits until the view is complete, or until the next place's times come in.
  function packWhenQuiet() {
    const unpackedOnes = [...searches.values()].filter((one) => one.isSearched && !one.isPacking);
    if (!unpackedOnes.length || (!isComplete() && unpackedOnes.length < 2)) return;
    for (const one of unpackedOnes) { one.isPacking = true; one.open = index.regions.length; index.regions.forEach((region, at) => { const { counts, pairs } = profileOf(one, at); workers[at % workers.length].postMessage({ type: "pack", place: one.identifier, region: at, counts, pairs }, [counts.buffer, pairs.buffer]); }); }
  }
  const byIdentifier = (identifier) => { for (const one of searches.values()) if (one.identifier === identifier) return one; return null; };
  // Finished searches of places that no longer count stay for a while: going back to them costs nothing then.
  function forgetOldSearches() {
    const spare = [...searches.values()].filter((one) => !target.has(one.key) && !ahead.has(one.key)).sort((first, second) => first.usedAt - second.usedAt);
    // What was prepared and never asked for goes first: of that only the latest few stay.
    const unasked = spare.filter((one) => !one.wasAsked), tooMany = unasked.slice(0, Math.max(0, unasked.length - settings.ahead.mostPlaces));
    while (tooMany.length || spare.length && searches.size > Math.max(limits.searches, target.size)) { const one = tooMany.shift() || spare.shift(); if (!searches.has(one.key)) continue; searches.delete(one.key); forgetPlace(one); for (const chunk of everyChunk()) { chunk.minutes.delete(one.key); chunk.asked.delete(one.key); } }
  }
  // jobs: [{ key, tile, direction, kindOfDay, ticketMode, weight }]. Places on one tile must come as one job.
  function want(jobs) {
    if (state.failure) {                               // a change of places or view tries again what had failed
      state.failure = ""; endSearch(); restWorkers();         // what a worker kept when it failed is not known
      for (const one of searches.values()) if (!one.isSearched) { one.isBegun = false; if (!one.access && one.isLookedUp) askAccess(one); }
      for (const chunk of everyChunk()) { chunk.asked.clear(); if (!hasWalks(chunk)) chunk.isAsked = chunk.isOutlineAsked = false; }
    }
    const nextView = jobs.length ? jobs[0].direction + "|" + viewOf(jobs[0]) : "", now = performance.now(); state.marks.movedAt = now; state.isDone = false;
    target = new Map(jobs.map((job) => [job.key, job])); ahead = new Map();
    // Another direction, day or ticket: what stands on the map would be wrong, so it goes; a changed list keeps its picture until the new one is there.
    if (nextView !== viewName) { viewName = nextView; for (const chunk of everyChunk()) { chunk.values = chunk.colours = null; chunk.valuesFor = ""; if (chunk.sums) chunk.sums = null; } }
    if (!jobs.length) for (const chunk of everyChunk()) { chunk.values = chunk.colours = null; chunk.valuesFor = ""; chunk.sums = null; }
    for (const job of jobs) {
      const one = enter(job); one.usedAt = now; one.wasAsked = true; if (one.isSearched && !one.open && !one.isKept && !one.isHandedOver && one.packed.length === index.regions.length) keepSearch(one);
    }
    if (kept) kept.setInUse(target.keys());
    prepareSearch(); forgetOldSearches(); look(); searchNext();
  }
  function enter(job) {
    let one = searches.get(job.key);
    if (!one) { searches.set(job.key, one = { key: job.key, identifier: nextIdentifier++, job, raw: [], packed: [], open: 0, isSearched: false, isBegun: false, access: null, position: null, usedAt: performance.now(), isLookedUp: false, clears }); }
    if (isLong()) { if (!one.access) askAccess(one); } else if (!one.isLookedUp && !one.isAskedFor) { one.isAskedFor = true; lookUp(one); }
    return one;
  }
  // The search with its timetables is only started for a place that is not kept.
  function prepareSearch() { const isOpen = (job) => { const one = searches.get(job.key); return one && (isLong() || one.isLookedUp && !one.isBegun); }, next = [...target.values()].find(isOpen) || (isComplete() ? [...ahead.values()].find(isOpen) : undefined); if (next && searchFor !== viewOf(next)) searchWorkerFor(next).catch((error) => { if (target.size) fail(error.message || error); else ahead = new Map(); }); }

  // ---- searches kept from earlier visits (keptsearches.js) ---------------------------------------------------------------
  // Whatever a search depends on is in the two marks: tiles, stations and walks in the one, timetables and change times in the other.
  let kept = null, keptOpening = null, clears = 0;
  let keptVersion = ""; const waitingForKept = new Map();
  const openKept = () => keptOpening || (keptOpening = loadingRegions().then((regions) => { keptVersion = [index.mark || "", regions ? regions.mark : "", index.regions.length].join("_"); kept = openKeptSearches({ version: keptVersion, megabytes: limits.keptMegabytes }); kept.setInUse(target.keys()); return kept; }));
  // A new place: what was kept of it, or else a search. The store gets 0.8 s; if it answers later, whichever is there first is taken.
  // Places asked for together are worked out together, tile by tile: so their first tiles are complete soon.
  let lookingUp = 0;
  const lookedUp = () => { if (!lookingUp) { look(); searchNext(); onChange("search"); } };
  async function lookUp(one) {
    // The view waits for what was asked for, never for what is prepared.
    if (!target.has(one.key)) { await findKept(one); lookedUp(); return; }
    lookingUp++; await findKept(one); lookingUp--; lookedUp();
  }
  async function findKept(one) {
    const goOn = () => { if (one.isLookedUp || searches.get(one.key) !== one) return; one.isLookedUp = true; askAccess(one); if (target.has(one.key) || ahead.has(one.key)) prepareSearch(); };
    let timer = 0;
    try {
      await openKept(); timer = setTimeout(goOn, 800);
      // A worker reads the storage: on the page's thread every step of it would wait for the map.
      const found = await new Promise((resolve) => { waitingForKept.set(one.key, resolve); workers[0].postMessage({ type: "findKept", name: one.key, version: keptVersion }); });
      if (found && found.pieces.length === index.regions.length && found.pieces.every(Boolean) && found.about && found.about.access && searches.get(one.key) === one && !one.isSearched) takeKept(one, found); else goOn();
    } catch (error) { goOn(); }                       // regions that cannot be read are reported by the search
    clearTimeout(timer);
  }
  function takeKept(one, { pieces, about }) {
    if (running && running.members.length === 1 && running.members[0] === one) { if (search) search.postMessage({ type: "stop", identifier: running.identifier }); running = null; }
    Object.assign(one, { packed: pieces, raw: [], open: 0, position: about.position, isHome: about.isHome, access: about.access, isLookedUp: true, isBegun: true, isSearched: true, isPacking: true, isKept: true });
    announcePlace(one); stationsReady().catch((error) => fail(error.message || error));
  }
  function keepSearch(one) { if (!target.has(one.key)) return; one.isHandedOver = true; if (kept && one.clears === clears) kept.keep(one.key, one.packed, { position: one.position, isHome: one.isHome, access: one.access }); }
  const announcePlace = (one) => workers.forEach((worker, number) => worker.postMessage({ type: "place", place: one.identifier, position: one.position, direction: one.job.direction, isHome: one.isHome, worksOutWalks: number === one.identifier % workers.length }));

  function askAccess(one) { const region = regionOf(one.job.tile); workerFor(region).postMessage({ type: "accessOf", place: one.identifier, region, candidates: [[positionOf(one.job.tile), isSmallTile(one.job.tile) ? 9 : 8]] }); }
  async function accessArrived({ place, found }) {
    const one = byIdentifier(place); if (!one || one.isKept) return;
    if (!found && !target.has(one.key)) { ahead.delete(one.key); searches.delete(one.key); return; }
    if (!found) { fail("There is no tile at " + one.job.name); return; }
    try { await stationsReady(); } catch (error) { if (target.has(one.key)) throw error; searches.delete(one.key); ahead.delete(one.key); return; }
    if (one.isKept) return;
    Object.assign(one, { access: found, position: found.position, isHome: found.isHome }); announcePlace(one);
    searchNext();
  }

  const lists = createListMap({
    workers, searches, searchWorkerFor, stationsReady, placeOf, neededChunks: () => neededChunks(), rowsOf: (region) => rowsOf(region), onChange, fail, checkDone: () => checkDone(), target: () => target, watchedTiles: () => watchedTiles, restMilliseconds: isPhone ? 500 : 8000,
    chunkAt: (region, name) => { const held = chunks.get(region); return held && held[name] || null; }, isNeeded: (region, name) => { for (const [one, other] of neededChunks()) if (one === region && other === name) return true; return false; },
    workerNumberFor: (region) => { workerFor(region); return chunks.get(region).worker; }, accessFor: ({ access }) => ({ stations: access.stations.map((station) => order[station]), seconds: access.seconds }),
  });
  // ---- what is in view ----------------------------------------------------------------------------------------------
  let box = null, level = 7, wantedRegions = [], heading = null;               // heading: the view a flight under way will end in
  function regionsIn(bounds) {
    const middle = [(bounds.south + bounds.north) / 2, (bounds.west + bounds.east) / 2], found = [];
    index.regions.forEach((region, number) => { const [south, west, north, east] = region.box; if (region.tiles && south <= bounds.north && north >= bounds.south && west <= bounds.east && east >= bounds.west) found.push(number); });
    const distance = (number) => (index.regions[number].middle[0] - middle[0]) ** 2 + ((index.regions[number].middle[1] - middle[1]) * 0.6) ** 2;
    return found.sort((one, other) => distance(one) - distance(other));
  }
  // Every chunk that is needed now: those in view, coarse before fine and the middle before the edge, then those of the watched tiles.
  // After the coarsest class a region comes whole: working out its other classes together costs little more than one of them.
  function* neededChunks() {
    const [coarsest, ...finer] = classesOfLevel(level);
    for (const region of wantedRegions) if (index.regions[region][coarsest]) yield [region, coarsest];
    for (const region of wantedRegions) for (const name of finer) if (index.regions[region][name]) yield [region, name];
    for (const tile of watchedTiles) if (tile >= 0 && shapeAt(regionOf(tile))) yield [regionOf(tile), classOf(tile)];
  }
  function askOutline(chunk) { if (chunk.geometry || chunk.isOutlineAsked) return; chunk.isOutlineAsked = true; workerFor(chunk.region).postMessage({ type: "outline", region: chunk.region, classes: [chunk.name] }); }
  function look() {
    if (!workers.length || lookingUp) return;
    box = mapView.box(settings.paintedMarginShare, heading); level = levelOfZoom(heading ? heading.zoom : mapView.map.getZoom()); wantedRegions = regionsIn(box);
    const now = performance.now(); let group = null;                        // group: the work of one region that is sent together: key -> classes
    if (isLong()) {
      for (const [region, name] of neededChunks()) { const chunk = chunkOf(region, name); chunk.seenAt = now; loadShape(region); askOutline(chunk); if (!hasWalks(chunk) && !chunk.isAsked) { chunk.isAsked = true; workerFor(region).postMessage({ type: "load", region, classes: [name] }); } }
      lists.look(); lookForGuesses(); forgetFarChunks(now); checkDone(); return;
    }
    const sendGroup = () => { if (group) for (const [key, classes] of group.classesOf) sendWork(searches.get(key), group.region, classes); group = null; };
    for (const [region, name] of neededChunks()) {
      if (group && (group.region !== region || group.isCoarsest !== (name === "a"))) sendGroup();
      const chunk = chunkOf(region, name); chunk.seenAt = now; loadShape(region);
      askOutline(chunk);
      if (!hasWalks(chunk) && !chunk.isAsked && !([...target.keys()].some((key) => isAtHand(searches.get(key), chunk))) && mayLoad(region, name)) { chunk.isAsked = true; workerFor(region).postMessage({ type: "load", region, classes: [name] }); }
      for (const key of target.keys()) {
        const one = searches.get(key); if (chunk.asked.has(key) || !needsMinutes(chunk, key) || !isAtHand(one, chunk)) continue;
        chunk.asked.add(key);
        if (!group) group = { region, isCoarsest: name === "a", classesOf: new Map() };
        if (group.classesOf.has(key)) group.classesOf.get(key).push(name); else group.classesOf.set(key, [name]);
      }
      bringUpToDate(chunk);
    }
    sendGroup(); if (isSlowLine() && wantedRegions.length) readyForPlaces();
    forgetFarChunks(now); checkDone(); workAhead();
  }
  // jobs: what is likely to be asked for next, the likeliest first, in the kind of day and ticket of the view. It is worked out while
  // nothing else is open and shows nowhere before want() asks for it. An empty list stops it.
  function prepare(jobs) {
    if (state.failure || isLong()) return;
    const view = target.size ? viewOf([...target.values()][0]) : ""; ahead = new Map(jobs.filter((job) => !target.has(job.key) && (!view || viewOf(job) === view)).map((job) => [job.key, job]));
    for (const job of ahead.values()) enter(job).usedAt = performance.now();
    if (isComplete()) prepareSearch();
    forgetOldSearches(); searchNext(); workAhead();
  }
  // The view with the minutes of what is prepared has to fit well; what is out of view makes room by itself.
  function hasRoomAhead() { let bytes = 0; for (const [region, name] of neededChunks()) { const chunk = chunkOf(region, name); if (chunk.geometry) bytes += bytesOf(chunk) + 2 * HOURS * chunk.geometry.count * [...ahead.keys()].filter((key) => !chunk.minutes.has(key)).length; } return bytes < 0.8 * limits.megabytes * 1e6; }
  function workAhead() {
    if (!ahead.size || !waitsFor || !isComplete() || !hasRoomAhead()) return;
    const work = new Map();
    for (const [region, name] of neededChunks()) for (const key of ahead.keys()) {
      const chunk = chunkOf(region, name); if (!chunk.geometry || chunk.minutes.has(key) || chunk.asked.has(key) || !isAtHand(searches.get(key), chunk)) continue;
      chunk.asked.add(key); const mark = region + " " + key; if (!work.has(mark)) work.set(mark, { region, key, classes: [] }); work.get(mark).classes.push(name);
    }
    for (const { region, key, classes } of work.values()) sendWork(searches.get(key), region, classes);
  }
  const isAheadReady = () => { if (!ahead.size) return false; for (const [region, name] of neededChunks()) { const held = chunks.get(region), chunk = held && held[name]; if (!chunk || ![...ahead.keys()].every((key) => chunk.minutes.has(key))) return false; } return true; };
  // moved: the visitor has moved the map; the time until everything is there counts from here.
  function moved() { heading = null; state.marks.movedAt = performance.now(); state.isDone = false; look(); }
  // headsFor: a flight begins; what its end needs is asked for at once, not after landing.
  function headsFor(view) { heading = view; state.isDone = false; look(); }
  const needsMinutes = (chunk, key) => !chunk.minutes.has(key) && !(chunk.sums && chunk.sums.weightOf(key) === target.get(key).weight);
  // Brings the sums of a chunk in line with the places that count, as soon as all those are there whose search has reached this region.
  // Returns whether anything changed.
  function bringUpToDate(chunk) {
    if (!chunk.geometry || !target.size) return false;
    const ready = [...target].filter(([key]) => isAtHand(searches.get(key), chunk) || !needsMinutes(chunk, key));
    if (!ready.length || ready.some(([key]) => needsMinutes(chunk, key))) return false;
    // Places searched together show together, region by region: no half-finished average in between.
    if (running && running.members.length > 1 && ready.length < target.size && running.members.some((one) => target.has(one.key) && !isAtHand(one, chunk))) return false;
    let { sums } = chunk; const mark = ready.map(([key, job]) => key + "*" + job.weight).join("\n");
    if (chunk.placesMark === mark && sums) return false;
    const leaving = sums ? sums.keys().filter((key) => !target.has(key) || sums.weightOf(key) !== target.get(key).weight) : [];
    if (!sums || leaving.some((key) => !chunk.minutes.has(key)) || leaving.length === sums.placeCount) {
      const lacking = ready.filter(([key]) => !chunk.minutes.has(key));
      if (lacking.length) { chunk.sums = null; for (const [key] of lacking) chunk.asked.delete(key); setTimeout(look, 0); return false; }
      sums = chunk.sums = createAccumulator(chunk.geometry.count);
    }
    for (const key of sums.keys()) if (!target.has(key)) sums.setWeight(key, chunk.minutes.get(key), 0, null);
    for (const [key, job] of ready) if (sums.weightOf(key) !== job.weight) sums.setWeight(key, chunk.minutes.get(key), job.weight, job);
    chunk.placesMark = mark; chunk.valuesFor = "";
    return true;
  }
  const isUpToDate = (chunk) => Boolean(chunk && chunk.geometry && (!target.size || chunk.sums && chunk.sums.placeCount === target.size && [...target].every(([key, job]) => chunk.sums.weightOf(key) === job.weight)));
  function isComplete() { for (const [region, name] of neededChunks()) { const held = chunks.get(region); if (!isUpToDate(held && held[name])) return false; } return true; }
  let restTimer = 0;
  function checkDone() { if (state.isDone || !isComplete()) return; state.isDone = true; state.marks.settled.push(performance.now() - state.marks.movedAt); if (state.marks.settled.length > 100) state.marks.settled.shift(); packWhenQuiet(); onChange("done"); readyForPlaces(); clearTimeout(restTimer); restTimer = setTimeout(() => { if (state.isDone) restWorkers(); }, 3000); }
  // What is out of view goes when much is held, the oldest first: the times at the stations stay, so coming back needs no search.
  const bytesOf = (chunk) => (chunk.geometry ? 40 * chunk.geometry.count : 0) + [...chunk.minutes.values()].reduce((sum, own) => sum + own.byteLength, 0) + (chunk.sums && chunk.sums.placeCount > 1 ? 96 * chunk.sums.tileCount : 0);
  function releaseChunk({ geometry, minutes, sums, values, colours, guess }) {
    if (sums && sums.release) sums.release();
    release(...minutes.values(), values, colours, ...(guess ? [guess.values, guess.colours] : []), ...[geometry, ...Object.values(geometry.drawn)].flatMap((one) => Object.values(one).filter(ArrayBuffer.isView)));
  }
  function forgetFarChunks(now) {
    let held = 0, bytes = 0; const old = [];
    for (const chunk of everyChunk()) { if (!chunk.geometry) continue; const own = bytesOf(chunk); held += chunk.geometry.count; bytes += own; if (chunk.seenAt < now) old.push([chunk, own]); }
    old.sort(([first], [second]) => first.seenAt - second.seenAt);
    for (const [chunk, own] of old) { if (held <= limits.tiles && bytes <= limits.megabytes * 1e6) return; held -= chunk.geometry.count; bytes -= own; const of = chunks.get(chunk.region); workers[of.worker].postMessage({ type: "drop", region: chunk.region, name: chunk.name }); delete of[chunk.name]; releaseChunk(chunk); }
    // Still too much: the minutes of places that no longer count.
    if (bytes > limits.megabytes * 1e6) for (const chunk of everyChunk()) for (const key of chunk.minutes.keys()) if (!target.has(key)) { chunk.minutes.delete(key); chunk.asked.delete(key); }
  }

  // ---- values and colours ---------------------------------------------------------------------------------------------
  // How values become colours is the page's business: { mark, shares, longest: { parts } or null, coloursMark, coloursOf(values) }.
  function setShown(next) { shown = next; lookForGuesses(); }
  const timesOf = (chunk, parts) => { if (!chunk.times) chunk.times = createPlaceTimes(settings.noConnectionMinutes); for (const key of chunk.sums ? chunk.sums.keys() : []) if (chunk.minutes.has(key) && !chunk.times.has(key, parts)) chunk.times.put(key, chunk.minutes.get(key), parts); return chunk.times; };
  function valuesOf(chunk) {
    if (isPartOnly(chunk)) return null;
    if (!chunk.sums || !shown.shares || !chunk.sums.placeCount) return chunk.values;
    const mark = shown.mark + "\n" + chunk.placesMark;
    if (chunk.valuesFor === mark) return chunk.values;
    const keys = chunk.sums.keys();
    chunk.values = shown.longest && keys.every((key) => chunk.minutes.has(key)) ? timesOf(chunk, shown.longest.parts).longest(keys, shown.longest.parts) : chunk.sums.values(shown.shares);
    chunk.valuesFor = mark; chunk.coloursFor = ""; chunk.smallest = Infinity; chunk.largest = -Infinity; chunk.hasGaps = false;
    const { values } = chunk; for (let tile = 0; tile < values.length; tile++) { const value = values[tile]; if (value === value) { if (value < chunk.smallest) chunk.smallest = value; if (value > chunk.largest) chunk.largest = value; } else chunk.hasGaps = true; }
    return chunk.values;
  }
  // Tiles that nothing in the timetables joins to all places get a colour of their own (shown.apartNumber) instead of that of a long
  // journey. shown.isApart(station) says it; a tile counts with its nearest station, one without any with the tile before it.
  let stationNames = null;
  orderLoading.then((numbers) => { stationNames = numbers; for (const chunk of everyChunk()) chunk.coloursFor = ""; onChange("tiles"); }).catch(() => { /* told where the search needs them */ });
  function markApart(chunk, values) {
    const { firstStation } = chunk.geometry, first = firstStation.find((station) => station >= 0), groups = new Map(); if (first === undefined) return;
    const isApart = (station) => { const today = stationNames[station], group = shown.groupOf(today); if (!groups.has(group)) groups.set(group, shown.isApart(group)); return groups.get(group); };
    let isNow = isApart(first);
    for (let tile = 0; tile < values.length; tile++) { if (firstStation[tile] >= 0) isNow = isApart(firstStation[tile]); if (isNow && values[tile] !== values[tile]) { chunk.colours[tile] = shown.apartNumber; chunk.hasApart = true; } }
  }
  function isApartAt(tile) { const place = placeOf(tile), station = place ? place.chunk.geometry.firstStation[place.at] : -1; return Boolean(station >= 0 && stationNames && shown.isApart && shown.isApart(shown.groupOf(stationNames[station]))); }
  function coloursOf(chunk) { const values = valuesOf(chunk); if (!values) return null; const mark = shown.coloursMark; if (chunk.coloursFor !== mark || !chunk.colours) { chunk.colours = shown.coloursOf(values); chunk.coloursFor = mark; chunk.hasApart = false; if (chunk.hasGaps && shown.isApart && stationNames) markApart(chunk, values); } return chunk.colours; }
  // The shortest and the longest time among the tiles seen since the places or the view changed, so that moving the map only
  // ever widens it. hasGaps: some tile has no connection.
  let seen = { mark: "" };
  function range() {
    const mark = viewName + "\n" + shown.mark + "\n" + [...target].map(([key, job]) => key + "*" + job.weight).join("\n");
    if (seen.mark !== mark) seen = { mark, smallest: Infinity, largest: -Infinity, hasGaps: false };
    for (const chunk of everyChunk()) if (isUpToDate(chunk) && valuesOf(chunk)) { seen.smallest = Math.min(seen.smallest, chunk.smallest); seen.largest = Math.max(seen.largest, chunk.largest); seen.hasGaps = seen.hasGaps || chunk.hasGaps; }
    return seen;
  }
  // The value of a tile: a number (NaN: no connection), or null while it is not there. orShown: that of the tile standing for it will do.
  function valueAt(tile, orShown) { const place = orShown ? shownPlaceOf(tile) : placeOf(tile), values = place && valuesOf(place.chunk); return values ? values[place.at] : null; }

  // ---- estimates first (long lists) ------------------------------------------------------------------------------------
  // estimate: see estimatefirst.js. An estimate is held apart from
  // the values: only the painting and guessAt() know it, so nothing that ranks, compares or filters can take it for a value. It goes as soon as the
  // tiles of its chunk are worked out. A list that has changed by a few places only keeps its old picture, which is nearer to the new one.
  let guessesFor = "", guessesReady = false, guessesFailed = false;
  const guessMark = () => viewName + "\n" + (shown.shares ? shown.shares.join() : "") + "\n" + [...target].map(([key, job]) => key + "*" + job.weight).join("\n");
  // With the trial on, solid colours mean finished: an average over the places that are in so far shows nowhere, neither on the map nor in the card.
  // An earlier picture that was whole (wholeFor) may stay.
  const isPartOnly = (chunk) => { if (!estimate || !estimate.isOn() || !target.size || !chunk.sums) return false; if (isUpToDate(chunk)) { chunk.wholeFor = chunk.placesMark; return false; } return !guessesFailed && guessesFor === guessMark() && !isNearlyRight(chunk); };
  const isNearlyRight = ({ sums, wholeFor, placesMark }) => { if (!sums || !sums.placeCount || wholeFor !== placesMark) return false; let same = 0, all = 0; for (const [key, { weight }] of target) { same += Math.min(weight, sums.weightOf(key)); all += Math.max(weight, sums.weightOf(key)); } for (const key of sums.keys()) if (!target.has(key)) all += sums.weightOf(key); return same >= settings.pictureKeptFromShare * all; };
  async function whereabouts(job) {
    const region = regionOf(job.tile); if (!shapeAt(region)) await loadShape(region);
    const [latitudeE7, longitudeE7] = tiles.point(job.tile), own = positionOf(job.tile), group = own >>> 15; let counts, last4 = -1, last7 = -1, last8 = -1, name = "a";
    for (const position of shapeAt(region).positions) { if (position >>> 15 !== last4) { last4 = position >>> 15; counts = { a: 0, b: 0, c: 0 }; } name = position >>> 6 !== last7 ? "a" : position >>> 3 !== last8 ? "b" : "c"; last7 = position >>> 6; last8 = position >>> 3; if (position === own) break; counts[name]++; }
    return { ...job, region, group, cell: counts.a - (name === "a" ? 0 : 1), name, at: counts[name], latitudeE7, longitudeE7 };
  }
  // The files of the regions come one by one: what has arrived is shown together, as every picture costs the page a tenth of a second.
  let guessTimer = 0;
  function lookForGuessesSoon() { if (!guessTimer) guessTimer = setTimeout(() => { guessTimer = 0; lookForGuesses(); }, settings.estimateTogetherMilliseconds); }
  function lookForGuesses() {
    if (!estimate || !estimate.isOn() || !isLong() || !shown.shares || shown.longest) return;
    const jobs = [...target.values()]; if (!estimate.canSay(jobs)) return;
    const mark = guessMark();
    if (guessesFor !== mark) { guessesFor = mark; guessesReady = guessesFailed = false; const { shares } = shown; Promise.all(jobs.map(whereabouts)).then((known) => (guessesFor === mark ? estimate.ready(known, shares, wantedRegions) : null)).then(() => { if (guessesFor === mark) { guessesReady = true; lookForGuesses(); } }, () => { if (guessesFor === mark) { guessesFailed = true; onChange("values"); } }); return; }    // without an estimate the page is as before
    if (!guessesReady) return;
    let isNew = false;
    for (const [region, name] of neededChunks()) {
      const chunk = chunkOf(region, name); if (!chunk.geometry || isUpToDate(chunk) || isNearlyRight(chunk) || chunk.guess && chunk.guess.mark === mark) continue;
      const coarsest = chunks.get(region).a; if (!coarsest || !coarsest.geometry) continue;
      const values = estimate.valuesOf(jobs, region, name, chunk.geometry, coarsest.geometry, lookForGuessesSoon); if (values) { chunk.guess = { mark, values, colours: null, coloursFor: "" }; isNew = true; }
    }
    if (isNew) { if (!state.marks.firstGuess) state.marks.firstGuess = performance.now(); onChange("guesses"); }
  }
  const guessOf = (chunk) => { const { guess } = chunk; if (!guess) return null; if (isUpToDate(chunk) || guess.mark !== guessMark() || !estimate.isOn()) { chunk.guess = null; return null; } return guess; };
  function guessedColours(guess) { if (guess.coloursFor !== shown.coloursMark || !guess.colours) { guess.colours = shown.coloursOf(guess.values); guess.coloursFor = shown.coloursMark; } return guess.colours; }

  // ---- painting -----------------------------------------------------------------------------------------------------
  let drawn = null, held = null;
  // The lists handed to the painter, made once and used again: a picture a second would otherwise leave tens of megabytes behind.
  function roomFor(count) {
    if (!held || held.size < count) { const size = Math.ceil(count * 1.25); held = { size, longitudes: new Int32Array(size), heights: new Float64Array(size), numbers: new Uint8Array(size), kinds: new Uint8Array(size) }; }
    return { longitudes: held.longitudes.subarray(0, count), heights: held.heights.subarray(0, count), numbers: held.numbers.subarray(0, count), kinds: held.kinds.fill(0, 0, count).subarray(0, count) };
  }
  // colours: the list of colours; its number waitingNumber is for tiles without a value yet. Returns whether it painted.
  function paint({ colours, waitingNumber }, evenIfUnmoved, whileMoving) {
    const visible = mapView.box(0), zoom = mapView.map.getZoom();
    if (!evenIfUnmoved && drawn && (whileMoving ? Math.abs(drawn.zoom - zoom) < settings.zoomChangeThatRepaintsWhileMoving : drawn.zoom === zoom) && visible.west >= drawn.box.west && visible.east <= drawn.box.east && visible.south >= drawn.box.south && visible.north <= drawn.box.north) return false;
    const plainCount = colours.length; colours = [...colours, ...colours.map((colour) => colour && STRIPED + colour)];
    const began = performance.now(), into = mapView.box(settings.paintedMarginShare), finest = levelOfZoom(zoom), pieces = [];
    // Every region as fine as it is ready, at most as fine as the zoom asks; coarser cells are painted first.
    for (const region of regionsIn(into)) {
      const held = chunks.get(region); if (!held) continue;
      let ready = 6;
      for (const name of classesOfLevel(finest)) { if (!index.regions[region][name]) { ready++; continue; } const one = held[name]; if (!one || !one.geometry || (target.size && !guessOf(one) && !valuesOf(one) && ready > 6)) break; ready++; }
      if (ready > 6) for (const name of classesOfLevel(ready)) if (held[name] && held[name].geometry) pieces.push({ chunk: held[name], ready });
    }
    pieces.sort((one, other) => one.ready - other.ready);
    const count = pieces.reduce((sum, { chunk }) => sum + chunk.geometry.count, 0), { longitudes, heights, numbers, kinds } = roomFor(count), owners = [];
    let at = 0, coloured = 0, guessed = 0;
    for (const { chunk, ready } of pieces) {
      const { geometry } = chunk, own = geometry.drawn[ready], length = geometry.count;
      if (!own.heights) { own.heights = new Float64Array(length); for (let tile = 0; tile < length; tile++) own.heights[tile] = mercatorHeight(own.latitudeE7[tile] / 1e7); }
      longitudes.set(own.longitudeE7, at); heights.set(own.heights, at);
      const guess = target.size ? guessOf(chunk) : null, ofChunk = target.size && !guess ? coloursOf(chunk) : null;
      if (guess) { const own = guessedColours(guess); for (let tile = 0; tile < length; tile++) numbers[at + tile] = guess.values[tile] === guess.values[tile] ? own[tile] + plainCount : waitingNumber; guessed += length; } else if (ofChunk) { numbers.set(ofChunk, at); coloured += length; } else numbers.fill(waitingNumber, at, at + length);
      if (ready < 9) kinds.fill(ready - 7, at, at + length); else for (let tile = 0; tile < length; tile++) kinds[at + tile] = 1 + geometry.small[tile];
      owners.push([at, chunk, ready]); at += length;
    }
    const cellAt = (tile, resolution) => { let owner = owners.length - 1; while (owners[owner][0] > tile) owner--; const [first, chunk] = owners[owner], cell = [chunk.geometry.low[tile - first], chunk.geometry.high[tile - first]]; return resolution ? h3.cellToParent(cell, resolution) : cell; };
    const cornersOfTile = (tile) => cornersOfCell(cellAt(tile, [7, 8, 0][kinds[tile]]));
    if (mapView.hexagonPixels(into, 9) < settings.narrowestHexagonPixels) mapView.paintStamps(into, longitudes, heights, numbers, colours, cornersOfTile, kinds);
    else {
      const under = new Map(), coarse = new Map(), fine = new Map(), top = mercatorHeight(into.north), bottom = mercatorHeight(into.south), put = (layer, colour, corners) => { if (!layer.has(colour)) layer.set(colour, []); layer.get(colour).push(corners); };
      under.withoutLines = true;
      for (const [first, chunk, ready] of owners) for (let tile = 0; tile < chunk.geometry.count; tile++) {
        const height = heights[first + tile], longitude = longitudes[first + tile] / 1e7;
        if (longitude < into.west || longitude > into.east || height < bottom || height > top) continue;
        const colour = colours[numbers[first + tile]]; if (!colour) continue;
        const kept = chunk.geometry.corners || (chunk.geometry.corners = new Map()), key = ready + "/" + tile; let corners = kept.get(key); if (!corners) kept.set(key, corners = cornersOfTile(first + tile));
        const isFine = ready === 9 && chunk.geometry.small[tile];
        put(isFine ? fine : coarse, colour, corners);
        if (isFine && ((chunk.geometry.low[tile] >>> 18) & 7) === 0) { let around = kept.get("u" + tile); if (!around) kept.set("u" + tile, around = cornersOfCell(cellAt(first + tile, 8))); put(under, colour, around); }
      }
      mapView.paintHexagons(into, [under, coarse, fine], zoom >= settings.tileLines.fromZoom ? settings.tileLines : false);
    }
    drawn = { box: into, zoom, count, coloured, guessed };
    const { marks } = state; marks.paints.push(performance.now() - began); if (marks.paints.length > 200) marks.paints.shift();
    if (count && !marks.firstTiles) marks.firstTiles = performance.now(); if (coloured && !marks.firstColours) marks.firstColours = performance.now();
    if (state.isDone && target.size && !marks.finished) marks.finished = performance.now();
    return true;
  }

  // ---- the workers -----------------------------------------------------------------------------------------------------
  function receive(message, number) {
    if (message.type === "failed") fail(message.text);
    else if (message.type.startsWith("list")) lists.fromWorker(message, number);
    else if (message.type === "walks") workers.forEach((worker, number) => { if (number !== message.place % workers.length && byIdentifier(message.place)) worker.postMessage(message); });
    else if (message.type === "kept") { const resolve = waitingForKept.get(message.name); waitingForKept.delete(message.name); if (resolve) resolve(message.found); }
    else if (message.type === "access") accessArrived(message).catch((error) => fail(error.message || error));
    else if (message.type === "packed") { const one = byIdentifier(message.place); if (!one) return; one.packed[message.region] = message.bytes; if (!--one.open) { one.raw = []; keepSearch(one); } }
    else if (message.type === "tiles" || message.type === "outline") {
      const chunk = chunkOf(message.region, message.name), isOutline = message.type === "outline"; if (isOutline && chunk.geometry) return;     // a worker can send tiles before they are asked for: it reads those of a place by itself
      if (chunk.geometry) { const { population, firstStation, reached } = message; Object.assign(chunk.geometry, { population, firstStation, reached, isOutline: false }); chunk.parts = null; chunk.coloursFor = ""; }
      else {
        message.positions = new Uint32Array(message.count); for (let tile = 0; tile < message.count; tile++) message.positions[tile] = positionOfId(message.high[tile], message.low[tile]);
        if (isOutline) Object.assign(message, { isOutline, population: new Uint32Array(0), firstStation: new Int32Array(message.count).fill(-1), reached: new Uint32Array(0) });
        chunk.geometry = message; lookForGuesses();
      }
      onChange("tiles"); if (isSlowLine() || !isOutline && target.size) look(); else if (!target.size) checkDone();
    } else if (message.type === "minutes") {
      const one = byIdentifier(message.place), held = chunks.get(message.region); if (!one || !held) return;
      for (const [name, minutes] of Object.entries(message.parts)) { const chunk = held[name]; if (!chunk || !chunk.asked.has(one.key)) continue; chunk.asked.delete(one.key); chunk.minutes.set(one.key, minutes); if (bringUpToDate(chunk)) onChange("values"); }
      checkDone();
    }
  }
  // The stations a region can reach, in the order of its tiles' lists: the part of the timetables each lies in, and its number there.
  const rowsOfRegions = new Map();
  function rowsOf(region) {
    if (!rowsOfRegions.has(region)) {
      const { needs } = index.regions[region], count = needs.reduce((sum, need) => sum + index.regions[need].stations, 0), partOfRow = new Uint8Array(count), numberOfRow = new Uint32Array(count); let at = 0;
      for (const need of needs) { const { firstStation, stations } = index.regions[need]; for (let station = 0; station < stations; station++, at++) { const today = order[firstStation + station]; partOfRow[at] = partOfStation[today]; numberOfRow[at] = numberInPart[today]; } }
      if (rowsOfRegions.size > 200) rowsOfRegions.clear(); rowsOfRegions.set(region, { partOfRow, numberOfRow });
    }
    return rowsOfRegions.get(region);
  }
  openKept().catch(() => { /* told by the first search */ });
  for (let number = 0; number < limits.workers; number++) {
    const worker = new Worker(new URL("tileworker.js", import.meta.url), { type: "module" }); worker.onmessage = (event) => receive(event.data, number); worker.onerror = (event) => fail(event.message || "a worker stopped");
    worker.postMessage({ type: "start", index, folder, engineFile: "tiles.wasm", unpackedMost: limits.unpacked, widestGap: settings.widestGapOnFootMetres, walkingKilometresPerHour: settings.walkingKilometresPerHour, detourFactor: settings.directWalkDetourFactor, noConnection: settings.noConnectionMinutes });
    workers.push(worker); loadOfWorker.push(0);
  }
  return {
    index, tiles, state, chunks, isApartAt, prepare, isAheadReady, aheadKeys: () => [...ahead.keys()],
    stationOfPlace: (key) => { const one = searches.get(key), first = one && one.access ? one.access.stations[0] : undefined; return first === undefined || !stationNames ? -1 : stationNames[first]; },
    hasApart: () => [...everyChunk()].some((chunk) => chunk.colours && chunk.hasApart), want, moved, headsFor, look, setShown, paint, range, valueAt, valuesOf, isComplete,
    // The tiles whose own values are needed wherever the map is: the chosen one, the one of a comparison.
    watch(wanted) { const next = wanted.filter((tile) => tile >= 0); if (next.join() === watchedTiles.join()) return; watchedTiles = next; state.isDone = false; look(); },
    // The places counted in the value of a tile now, and what each has there. orShown as in valueAt.
    // The estimate of a tile whose value is not there yet, or null.
    guessAt(tile) { const place = placeOf(tile), guess = place && guessOf(place.chunk); return guess && guess.values[place.at] === guess.values[place.at] ? guess.values[place.at] : null; },
    // The menu of lists is open: the estimate for the view is loaded while the visitor chooses.
    expectList(direction) { if (estimate && estimate.isOn() && workers.length) estimate.prepare(direction, wantedRegions); },
    countedAt(tile, orShown) { const place = orShown ? shownPlaceOf(tile) : placeOf(tile); return place && place.chunk.sums ? place.chunk.sums.keys() : []; },
    hoursAt(key, tile, orShown) { const place = orShown ? shownPlaceOf(tile) : placeOf(tile), own = place && place.chunk.minutes.get(key); return own ? own.subarray(HOURS * place.at, HOURS * place.at + HOURS) : isLong() ? lists.hoursAt(key, tile) : null; },
    timeAt(key, tile, parts, orShown) { const place = orShown ? shownPlaceOf(tile) : placeOf(tile); if (!place) return NaN; const times = timesOf(place.chunk, parts); return times.has(key, parts) ? times.at(key, place.at, parts) : NaN; },
    valueForShares(tile, shares) { const place = placeOf(tile); return place && place.chunk.sums ? place.chunk.sums.valueAt(place.at, shares) : NaN; },
    // The keys of the places that are in the values of the view, wherever they have arrived first.
    countedInView() { const found = new Set(); for (const [region, name] of neededChunks()) { const held = chunks.get(region), sums = held && held[name] && held[name].sums; if (sums) for (const key of sums.keys()) if (target.has(key)) found.add(key); } return found; },
    isSearchReady: () => Boolean(search),
    listProgress: () => lists.progress(), describeList: () => lists.describe(),
    searchesLeft: () => state.waitingSearches + (state.searching ? running.members.filter((one) => target.has(one.key)).length : 0),
    drawn: () => drawn, limits,
    // What is kept in this browser. After clear() nothing of it is left, and searches begun before are not kept any more.
    usageOfKept: async () => (await openKept()).usage(),
    clearKept: async () => { clears++; return (await openKept()).clear(); },
  };
}
