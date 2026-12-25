// Tiles, places and values by region: only what is in view is loaded and worked out, as finely as the screen can show it.
// All countries are cut the same way, so none of them is ever switched on or off.
//
// A region is a cell of resolution 3. Its tiles come in three classes: a (the first tile of every cell of resolution 7), b (the
// first of every further cell of resolution 8) and c (the rest). A small zoom needs a alone, each tile standing for its cell.
// A chunk is one class of one region: its tiles, the minutes of the places there, their sums (combine.js) and the values shown.
//
// A tile number is made of the region, the place of the tile in it and its size: no list of all tiles is needed to name one.
import { readTimes } from "./shorttimes-76e1e2b537.js?v=76e1e2b537";
import { startSurely } from "./sureworker-76e1e2b537.js?v=76e1e2b537";
import { settings, residentsAround, townSizes } from "./settings-76e1e2b537.js?v=76e1e2b537";
import { createAccumulator } from "./combine-76e1e2b537.js?v=76e1e2b537";
import { createListMap } from "./listmap-76e1e2b537.js?v=76e1e2b537";
import { createPlaceTimes } from "./several-76e1e2b537.js?v=76e1e2b537";
import { joinSets, joinTowns } from "./regionsets-76e1e2b537.js?v=76e1e2b537";
import { fetchDataFile, downloadJson, numbersOfSteps, readContainerDirectory, release, sendThrough, unpackStream, usualSpeed, isLoading } from "./data-76e1e2b537.js?v=76e1e2b537";
import { watchForStandstill } from "./standstill-76e1e2b537.js?v=76e1e2b537";
import { withCity } from "./search-76e1e2b537.js?v=76e1e2b537";
import { mercatorHeight } from "./tiles-76e1e2b537.js?v=76e1e2b537";
import { openKeptSearches, splitPieces } from "./keptsearches-76e1e2b537.js?v=76e1e2b537";
import { createKeptLists } from "./keptlists-76e1e2b537.js?v=76e1e2b537";
import { createAside } from "./aside-76e1e2b537.js?v=76e1e2b537";
import { openKeptPicture, pictureFrom } from "./keptpicture-76e1e2b537.js?v=76e1e2b537";

const h3 = globalThis.h3, CLASSES = ["a", "b", "c", "s"], HOURS = 24, SPAN = 2 ** 19;       // 18 bits for the place in the region, one for the size
const numberOf = (region, position, isSmall) => region * SPAN + position * 2 + (isSmall ? 1 : 0), regionOf = (tile) => Math.floor(tile / SPAN), positionOf = (tile) => (tile % SPAN) >> 1, isSmallTile = (tile) => tile % 2 === 1;
const idNumbers = (cell) => [parseInt(cell.slice(0, cell.length - 8), 16), parseInt(cell.slice(-8), 16)];
const cornersOfCell = (cell) => { const ring = h3.cellToBoundary(cell), corners = new Float64Array(2 * ring.length); ring.forEach(([latitude, longitude], corner) => { corners[2 * corner] = longitude; corners[2 * corner + 1] = mercatorHeight(latitude); }); return corners; };
const positionOfId = (high, low) => ((high & 0xF) << 14) | (low >>> 18);
// How fine the tiles have to be: the finest cells that are still about two screen points wide.
export function levelOfZoom(zoom) { const pointsPerDegree = 512 * 2 ** zoom / 360, narrowest = settings.narrowestCellPoints || 1.9; return 0.0132 * pointsPerDegree / Math.sqrt(7) >= narrowest ? 9 : 0.0132 * pointsPerDegree >= narrowest ? 8 : 7; }
const classesOfLevel = (level) => CLASSES.slice(0, Math.min(3, level - 6));

export { isPhoneDevice } from "./device-76e1e2b537.js?v=76e1e2b537";

// The two files the map needs first, asked for together with index.json, which names all others. pack_trial.py puts their names in.
const FIRST_FILES = { shapes: "../tiles/shapes.863d3113ae.bin", stationsMap: "../tiles/stations-map.c004a91be1.bin" };
// getRegions(mark, folder): resolves to what regionsets.js opened (the timetables cut into regions, the countries, the additional sets), or regions.js without sets. mark: of the index.
// mayBegin: a promise; until then, or until there is a place, nothing of all the countries is loaded, as something else needs the line more.
// onChange(what): "tiles", "values" (new values somewhere), "done" (everything in view is there), "search" (progress), "failed".
export async function createRegionMap({ mapView, isPhone, getRegions, onChange, isCareful = false, mayBegin = null, ticketNow = () => "all", kindNow = () => "weekday", changesNow = () => "usual", jobBefore = () => null, folder = "regions-b50a0327df3b984a-70fc6843/" }) {
  // isCareful: after the browser has ended the page (startguard.js). 0.1 to 0.2 GB less at the peak with three places, and more time.
  const limits = isCareful ? { isPhone, workers: 1, helpers: 1, megabytes: 20, fullMegabytes: 4, searches: 3, idleMilliseconds: 500, unpacked: 6, packsAtOnce: true, packing: 2, keepsAfter: 1500, keptMegabytes: 200, coarseMegabytes: 20, quietMegabytes: 0, aheadMegabytes: 0 }
    : isPhone ? { isPhone, workers: 2, helpers: 2, megabytes: 50, fullMegabytes: 8, searches: 6, idleMilliseconds: 1500, unpacked: 16, packsAtOnce: true, packing: 12, keepsAfter: 1500, keptMegabytes: 200, coarseMegabytes: 50, quietMegabytes: 45, aheadMegabytes: 20 }
    : { isPhone, workers: Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1)), helpers: 3, megabytes: 80, fullMegabytes: 200, searches: 40, idleMilliseconds: 180000, unpacked: 40, together: true, rawMegabytes: 250, untaken: 48, packing: 12, keepsAfter: 0, keptMegabytes: 600, coarseMegabytes: 80, quietMegabytes: 75, aheadMegabytes: 120 };
  const orderLoading = fetchDataFile(folder + FIRST_FILES.stationsMap).then(numbersOfSteps), isWide = levelOfZoom(mapView.map.getZoom()) === 7 && !mayBegin, wholeShapes = isWide ? fetchDataFile(folder + FIRST_FILES.shapes).then(readContainerDirectory) : null, index = await downloadJson(folder + "index.json");
  const placeRegion = (region) => {
    const ring = h3.cellToBoundary(region.cell); region.middle = h3.cellToLatLng(region.cell); region.high = idNumbers(region.cell)[0];
    region.box = [Math.min(...ring.map((one) => one[0])) - 0.1, Math.min(...ring.map((one) => one[1])) - 0.15, Math.max(...ring.map((one) => one[0])) + 0.1, Math.max(...ring.map((one) => one[1])) + 0.15];
  };
  index.regions.forEach(placeRegion);
  const regionOfCell = new Map(index.regions.map((region, number) => [region.cell, number]));
  const state = { failure: "", searchSeconds: [], searching: null, waitingSearches: 0, finished: [], isDone: false, marks: { movedAt: 0, settled: [], paints: [] } };
  // What the workers are loading, so that the page can say it instead of "Calculating": the bytes since the last choice, while bytes come in.
  let loadedBytes = 0, loadingSince = 0, loadedAt = 0, loadingTimer = null;
  function noteLoading(bytes) {
    const now = performance.now(); if (now - loadedAt > 700) loadingSince = now;
    loadedAt = now; loadedBytes += bytes; clearTimeout(loadingTimer); loadingTimer = setTimeout(() => onChange("loading"), 750); onChange("loading");
  }
  const bytesLoading = () => { const now = performance.now(); return now - loadedAt < 700 && now - loadingSince > 1500 ? loadedBytes : 0; };
  const fail = (text) => { if (!state.failure) { state.failure = String(text); console.error(state.failure); onChange("failed"); } };

  // ---- tiles by number -----------------------------------------------------------------------------------------------
  // Which tiles there are: with the whole map in view one file for all, as it is painted once then; with a city in view, or while the line belongs to the street map, the few files of its large areas
  // (split_shapes.mjs). The first of some size tells the speed of the line.
  const ownShapeFiles = index.regions.map((region) => region.shape).filter(Boolean); if (isWide) for (const region of index.regions) delete region.shape;     // the workers get the index too
  let tellSpeed = null; const shapeFiles = new Map(wholeShapes ? [[index.shapes || FIRST_FILES.shapes, wholeShapes]] : []), speedTold = new Promise((resolve) => { tellSpeed = resolve; });
  const toldBy = (loading) => loading.then(() => (usualSpeed() ? null : Promise.all(shapeFiles.values()))).then(tellSpeed).catch(() => {});
  if (wholeShapes) toldBy(wholeShapes);
  function shapeFileOf(region) {
    const file = index.regions[region].shape || index.shapes || FIRST_FILES.shapes;
    if (!shapeFiles.has(file)) { const loading = fetchDataFile(folder + file).then(readContainerDirectory); shapeFiles.set(file, loading); toldBy(loading); }
    return shapeFiles.get(file);
  }
  const shapes = new Map();                          // region -> { positions, kinds } (kinds: bit 0 small, bit 1 in Germany), or the promise of it
  function loadShape(region) {
    if (!shapes.has(region)) shapes.set(region, (async () => {
      const bytes = await unpackStream(await shapeFileOf(region), String(region)), count = bytes.length / 4, positions = new Uint32Array(count);
      for (let tile = 0, position = 0; tile < count; tile++) positions[tile] = position += bytes[count + tile] | (bytes[2 * count + tile] << 8) | (bytes[3 * count + tile] << 16);
      const shape = { positions, kinds: bytes.slice(0, count) }; release(bytes); shapes.set(region, shape); return shape;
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
    // No stop is within reach on foot: the tile's own list of walks is empty, the stops of additional sets and links included. false while the walks are not here.
    hasNoStop: (tile) => { const place = placeOf(tile); return Boolean(place && knowsStops(place.chunk) && place.chunk.geometry.firstStation[place.at] < 0); },
    residents: (tile) => { const place = placeOf(tile); return place && hasWalks(place.chunk) ? place.chunk.geometry.population[place.at] : null; },
    // The name of the stop a tile walks to first: a text, "" where there is none, null while it is on its way (onChange("names") tells when it is here), undefined where no
    // file of names tells it (older regions, the stops of an additional set, a file that did not come): then the page takes the names of all stations.
    stationName(tile) {
      if (!index.names) return undefined;
      const place = placeOf(tile); if (!place || !knowsStops(place.chunk)) return null;
      const station = place.chunk.geometry.firstStation[place.at]; if (station < 0) return "";
      let low = 0, high = index.regions.length - 1; while (low < high) { const middle = (low + high + 1) >> 1; if (index.regions[middle].firstStation <= station) low = middle; else high = middle - 1; }
      if (index.regions[low].isOfSet) return undefined;
      const list = namesOf(low); return list && list[station - index.regions[low].firstStation];
    },
    // The name of a stop by its number in the timetables (trial "without"): a promise of a text, "" where no file tells it.
    async stopName(station) {
      const at = station < 0 ? -1 : order.indexOf(station), region = at < 0 ? -1 : index.regions.findLastIndex((one) => one.firstStation <= at); if (region < 0 || !index.names || index.regions[region].isOfSet) return "";
      for (let wait = 0; wait < 50; wait++) { const list = namesOf(region); if (list !== null) return (list && list[at - index.regions[region].firstStation]) || ""; await new Promise((resolve) => setTimeout(resolve, 100)); }
      return "";
    },
    firstStation: (tile) => { const place = placeOf(tile), station = place ? place.chunk.geometry.firstStation[place.at] : -1; return station < 0 || !stationNames ? -1 : stationNames[station] ?? -1; },
  };
  // The names of the stations of a region, in their order. The latest few regions are held; the files stay in the browser.
  const names = new Map();                           // region -> the names, null while they are on their way, undefined when they did not come
  function namesOf(region) {
    if (names.has(region)) { const list = names.get(region); names.delete(region); names.set(region, list); return list; }
    names.set(region, null); if (names.size > 30) names.delete(names.keys().next().value);
    const isHere = (list) => { names.set(region, list); onChange("names"); };
    const linesOf = (file) => fetchDataFile(folder + file).then((bytes) => new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate"))).text()).then((text) => text.split("\n"));
    // The cities before the names come in a file of their own (names_by_region.mjs); without it the names stay as the timetables write them.
    const { names: file, cities, cell } = index.regions[region], before = cities ? linesOf(cities).catch(() => []) : [];
    Promise.all([linesOf(file || "names-" + cell.slice(0, 7) + ".bin"), before]).then(([list, cities]) => isHere(list.map((name, at) => { const [city, skip] = (cities[at] || "").split("\t"); return city ? withCity(name, { city, skip: Number(skip) }) : name; })), () => isHere(undefined));
    return null;
  }
  // A cell of resolution 9 can lie just outside the resolution 3 cell of its point's own parent: the regions around are loaded with it.
  const neighbours = (region) => h3.gridDisk(index.regions[region].cell, 1).map((cell) => regionOfCell.get(cell)).filter((number) => number !== undefined && number !== region && index.regions[number].tiles);

  // ---- chunks --------------------------------------------------------------------------------------------------------
  const chunks = new Map();                            // region -> { worker, a, b, c }
  const workers = [], loadOfWorker = []; let standstill = { heard() {} };
  // The tiles of a chunk come twice: first where they lie (isOutline), then with their residents and what is known from their walks.
  const hasWalks = ({ geometry }) => Boolean(geometry && !geometry.isOutline);
  // Whether every stop its tiles walk to is known, those of additional sets included. They can come later than the tiles.
  const knowsStops = (chunk) => hasWalks(chunk) && Boolean(!index.regions[chunk.region].setWalks || chunk.geometry.knowsSets);
  const newChunk = (region, name) => ({ region, name, geometry: null, isOutlineAsked: false, isAsked: false, minutes: new Map(), asked: new Set(), outdated: new Set(), sums: null, values: null, valuesFor: "", around: null, isAroundAsked: false, colours: null, coloursFor: "", times: null, seenAt: 0, wasInView: false, smallest: Infinity, largest: -Infinity });
  function chunkOf(region, name) { let held = chunks.get(region); if (!held) chunks.set(region, held = { worker: -1 }); return held[name] || (held[name] = newChunk(region, name)); }
  // A view holds neighbouring cells: each goes to the worker with the fewest tiles nearby, so that all workers have a part of every view.
  function leastNearby(region) {
    const near = loadOfWorker.map((load) => load / 1e6), [latitude, longitude] = index.regions[region].middle;       // the whole load only decides where nothing is near
    for (const [other, { worker }] of chunks) if (worker >= 0 && other !== region) { const { middle, tiles } = index.regions[other], away = (middle[0] - latitude) ** 2 + ((middle[1] - longitude) * 0.6) ** 2; near[worker] += tiles / (1 + 4 * away * away); }
    return near.indexOf(Math.min(...near));
  }
  function workerFor(region) { let held = chunks.get(region); if (!held) chunks.set(region, held = { worker: -1 }); if (held.worker < 0) { held.worker = leastNearby(region); loadOfWorker[held.worker] += index.regions[region].tiles; } return workers[held.worker]; }
  function* everyChunk() { for (const held of chunks.values()) for (const name of CLASSES) if (held[name]) yield held[name]; }
  // Where a tile stands: { chunk, at }, or null while its chunk is not there.
  function placeOf(tile) {
    const region = regionOf(tile), held = chunks.get(region); if (!held || !shapeAt(region)) return null;
    const chunk = held[classOf(tile)]; if (!chunk || !chunk.geometry) return null;
    const { positions } = chunk.geometry, at = findIn(positions, positionOf(tile)); return at < 0 ? null : { chunk, at };
  }
  // The same, or the tile that stands for it on the map while the exact one is not there.
  // want "whole": only one that holds all places that count.
  function shownPlaceOf(tile, want = true) {
    const isWhole = (chunk) => want === "settled" ? isUpToDate(chunk) : want !== "whole" || hasOnlyValues(chunk) || hasSums(chunk), isFit = (chunk) => chunk.values && isWhole(chunk) && (want === "whole" || want === "settled" || !wantsTimes || [...target.keys()].every((key) => chunk.minutes.has(key))), exact = placeOf(tile); if (exact && isFit(exact.chunk)) return exact;
    const held = chunks.get(regionOf(tile)); if (!held) return null;
    for (const [name, rest] of [["b", 7], ["a", 63]]) {
      const chunk = held[name]; if (!chunk || !chunk.geometry || !isFit(chunk)) continue;
      const { positions } = chunk.geometry, group = positionOf(tile) & ~rest; let low = 0, high = positions.length; while (low < high) { const middle = (low + high) >> 1; if (positions[middle] < group) low = middle + 1; else high = middle; }
      if (low < positions.length && (positions[low] & ~rest) === group) return { chunk, at: low };
    }
    return null;
  }

  // ---- places and their searches ---------------------------------------------------------------------------------------
  // The timetables are cut into search regions of their own. partOfStation: the page's number of a station -> its search region.
  // waitsFor: the search regions with the stations of a region and its neighbours.
  let order = null, partOfStation = null, numberInPart = null, waitsFor = null, partsOf = null, regionsWithPart = null, search = null, searchFor = "", idleTimer = 0, nextIdentifier = 1;
  const searches = new Map();                          // key of a job -> { identifier, job, raw, packed, open, isSearched, position, isHome, access, usedAt }
  // Long lists go another way (listmap.js): the page holds no times of single places for them.
  const isLong = () => target.size > (isPhone ? settings.severalMostPlacesOnPhones : settings.severalMostPlaces);
  let ahead = new Map(), target = new Map(), watchedTiles = [], timedTiles = [], shown = { mark: "", valuesOf: null }, viewName = "";
  const viewOf = (job) => job.kindOfDay + "|" + job.ticketMode + (job.changes === "longer" ? "|longer" : "");
  // "Arrive by" from Friday to Sunday: whoever wants to be there in the morning may have left the evening before, so every place needs a second search, for the day
  // before. jobBefore(job) of the page names it, with its key; from Monday to Thursday the day before is the same, and the answer is null.
  const beforeOf = (one) => (timeIs === "arriving" && one && !isLong() ? jobBefore(one.job) : null);
  const beforeSearch = (one) => { const job = beforeOf(one); return job ? searches.get(job.key) : null; };
  // The searches the view needs: those of the places first, then those for the day before, so that the timetables change only once.
  const neededKeys = () => { const keys = [...target.keys()]; return [...keys, ...keys.map((key) => beforeOf(searches.get(key))).filter(Boolean).map((job) => job.key)]; };
  const isNeeded = (key) => target.has(key) || neededKeys().includes(key);
  const isReadyFor = (one, chunk) => isAtHand(one, chunk) && (!beforeOf(one) || isAtHand(beforeSearch(one), chunk));
  let regionsLoading = null, tileSets = null;
  // Additional sets come behind all others (regionsets.js): in the index here and, before any work for a place, in that of every worker.
  function useSets(found) { if (tileSets) return; tileSets = found; for (const worker of workers) worker.postMessage({ type: "sets", tileSets }); const before = index.regions.length; joinSets(index, tileSets); index.regions.slice(before).forEach(placeRegion); if (tileSets.length) allStations().then((numbers) => { stationNames = numbers; onChange("tiles"); }).catch(() => { stationsLoading = null; }); }
  const loadingRegions = () => regionsLoading || (regionsLoading = getRegions(index.mark || "", folder).then((regions) => { useSets((regions && regions.tileSets) || []); return regions; }).catch((error) => { regionsLoading = keptOpening = null; throw error; }));   // a later try asks again
  // The page's number of every station in the index, the stops of the sets included.
  let stationsLoading = null;
  const allStations = () => stationsLoading || (stationsLoading = (async () => {
    if (!tileSets.length) return orderLoading;
    const all = new Int32Array(index.stations); all.set(await orderLoading);
    await Promise.all(tileSets.map(async (set) => { const bytes = await unpackStream(await fetchDataFile(folder + set.order).then(readContainerDirectory), "order"), count = bytes.length / 3; for (let at = 0; at < count; at++) all[set.firstStation + at] = set.offset + (bytes[at] | bytes[count + at] << 8 | bytes[2 * count + at] << 16); }));
    return all;
  })());
  // For the stations of the countries and of the sets, by their numbers in the page: the search region. A set's own regions count on from the others.
  const partsIn = async (file) => new Uint8Array(await new Response(sendThrough(new DecompressionStream("deflate"), await fetchDataFile(file))).arrayBuffer());
  async function readStations(regions) {
    const sets = regions.sets || [], all = await allStations(), [general, ...ofSets] = await Promise.all([regions, ...sets].map((one) => partsIn(one.partOfStation)));
    const parts = new Uint8Array(sets.reduce((most, set) => Math.max(most, set.offset + set.stationCount), general.length)); parts.set(general);
    let count = regions.regions.length; sets.forEach((set, at) => { const first = count; parts.set(ofSets[at].map((part) => first + part), set.offset); count += set.regions.length; });
    return { parts, count, all };
  }
  const stationsReady = async () => {
    const regions = await loadingRegions(); if (!regions) throw new Error("The timetables of the regions do not belong to this site");
    if (partOfStation) return regions;
    const { parts, count, all } = await readStations(regions);
    if (partOfStation) return regions;
    order = all; numberInPart = new Uint32Array(parts.length); const inPart = new Uint32Array(count);
    for (let station = 0; station < parts.length; station++) numberInPart[station] = inPart[parts[station]]++;
    partsOf = index.regions.map(({ firstStation, stations }) => { const found = new Set(); for (let station = firstStation; station < firstStation + stations; station++) found.add(parts[order[station]]); return [...found]; });
    waitsFor = index.regions.map((region) => [...new Set((region.needs || []).flatMap((need) => partsOf[need]))]); partOfStation = parts;
    regionsWithPart = Array.from({ length: count }, () => []); partsOf.forEach((own, region) => { for (const part of own) regionsWithPart[part].push(region); });
    return regions;
  };
  // Small files and tables every first place needs, fetched once the map stands: after the click each step of it would wait for the map's painting.
  let isReadied = false;
  const readyForPlaces = () => { if (isReadied) return; isReadied = true; startAhead(); stationsReady().then(async (regions) => { openKept(); if (!(navigator.connection && navigator.connection.saveData)) for (const file of [regions.engine, ...regions.shared[ticketNow()].split(" ")]) await fetchDataFile(file); }).catch(() => {}); };   // a failure is reported when a place needs them
  // On a computer the search worker starts then too, for the kind of day and the ticket chosen. Not on a slow line: its files would stand in the way.
  function startAhead() {
    if (isPhone || searchFor || target.size || isSlowLine() || navigator.connection && navigator.connection.saveData) return;
    searchWorkerFor({ kindOfDay: kindNow(), ticketMode: ticketNow(), changes: changesNow() }).then(() => { if (!target.size && !state.searching) { clearTimeout(idleTimer); idleTimer = setTimeout(endSearch, limits.idleMilliseconds); } }).catch(() => {});
  }
  // On a slow line every file that is not needed yet stands in the way of those a new place needs. So there the walks of the view come one file
  // at a time while nothing is searched, and with a place the finer ones wait until its times for their region are there.
  // The first large file tells the speed. Until it is there, the rule holds.
  let isSpeedKnown = false; speedTold.then(() => { isSpeedKnown = true; look(); });
  const isSlowLine = () => { const speed = usualSpeed(); return speed > 0 && speed < settings.slowLineBytesPerSecond; };
  // underWay: the files being loaded now (filesUnderWay).
  function mayLoad(region, name, isQuiet, underWay) {
    if (isSpeedKnown && !isSlowLine()) return true;
    if (target.size && !isQuiet && name !== classesOfLevel(level)[0]) return false;
    return !underWay.size || underWay.size === 1 && underWay.has(index.regions[region][name]);
  }
  function filesUnderWay() { const found = new Set(); for (const chunk of everyChunk()) if (chunk.isAsked && !hasWalks(chunk)) found.add(index.regions[chunk.region][chunk.name]); return found; }
  // Until a new place has its first colours, the regions of the places have a slow line and the workers to themselves. Of several new places the first one ends it:
  // else the map would stand empty until the last search, and then everything held back would go to the workers at once.
  let isNarrowed = false;                       // the last look asked for the regions of the places alone: the others are asked for as soon as one of those has its times
  let waitedFor = new Set(), waitedEnough = new Set();
  function placesFirst() {
    if (!target.size || isLong() || lead || isSpeedKnown && !isSlowLine()) return null;
    const own = new Set(), lacking = new Set(), inFront = isFront(); let hasFirst = false;                // before a pass the first place alone gives the first colours
    for (const [key, { tile }] of target) {
      const region = regionOf(tile), held = chunks.get(region), chunk = held && held.a; own.add(region);
      if (chunk && chunk.minutes && (inFront ? chunk.minutes.size : chunk.minutes.has(key))) hasFirst = hasFirst || waitedFor.has(key);
      else if (index.regions[region].a && wantedRegions.includes(region) && !(chunk && isUpToDate(chunk))) lacking.add(key);
    }
    waitedEnough = new Set([...waitedEnough].filter((key) => target.has(key)));
    if (hasFirst) { for (const key of lacking) waitedEnough.add(key); waitedFor = new Set(); }
    if (![...lacking].some((key) => !waitedEnough.has(key))) return null;
    waitedFor = lacking; return own;
  }
  // One search worker at a time, for one kind of day and ticket. It goes when it has had nothing to do for a while.
  // Whoever asks while it is being started gets the same one: ending it would also end the pass over a long list that has just asked.
  let starting = null, canonical = null;                 // canonical: which stations of two timetables are one, as a search worker found it (joinSets)
  function searchWorkerFor(job) {
    clearTimeout(idleTimer);
    if (starting && searchFor === viewOf(job)) return starting;
    const asker = state.searching; if (searchFor) endSearch();
    if (asker && asker.job === job) { asker.isBegun = true; state.searching = asker; }             // what asks for it goes on
    searchFor = viewOf(job);
    const own = starting = startSearch(job); own.catch(() => { if (starting === own) { starting = null; searchFor = ""; } });
    return own;
  }
  async function startSearch(job) {
    const wanted = searchFor, regions = await stationsReady(); if (searchFor !== wanted || search) return search;
    const worker = search = startSurely(new URL("regionsearch-76e1e2b537.js?v=76e1e2b537", import.meta.url));
    worker.onmessage = ({ data }) => { if (worker === search) fromSearch(data); }; worker.onerror = (event) => fail(event.message || "the search stopped");
    worker.postMessage(startMessageOf(job, regions));
    return worker;
  }
  function startMessageOf(job, regions) {
    const { yesterday = job.kindOfDay, timetable = job.kindOfDay, tomorrow = job.kindOfDay } = settings.daysAround[job.kindOfDay] || {};
    return { type: "start", regions, countries: regions.countries || null, canonical, tiles: null, ticketMode: job.ticketMode, extraChangeSeconds: job.changes === "longer" ? settings.longerChangeSeconds : 0, tableKinds: [yesterday, timetable, tomorrow], helperCount: limits.helpers, usualSpeed: usualSpeed(), isAhead: !target.size };
  }
  function endSearch() { clearTimeout(idleTimer); const taken = lent; lent = null; if (taken) setTimeout(taken.onLost); lists.forget(); if (search) search.terminate(); search = starting = null; searchFor = ""; dropSearching(); }
  // What the search under way has brought is let go of; its places are open again.
  function dropSearching() {
    const ones = together ? together.ones : state.searching ? [state.searching] : [];
    for (const one of ones) { one.raw = []; one.packed = []; one.early = null; one.isBegun = false; }
    state.searching = together = null;
  }
  function searchNext() {
    if (isLong()) {
      breakOff();
      clearTimeout(idleTimer); state.waitingSearches = 0; lookAtList(); return;
    }
    if (!isFront()) lists.giveUp(); else lists.stopOutdated();
    if (isQuietPart() && aside.hasWork()) { lookInFront(); if (isQuietPart()) { isHeldForAside = true; pauseTogether(); aside.step(); } return; }
    if (together) {
      if (together.ones.every((one) => target.has(one.key))) return;
      // Only some of them count now (one place alone, or one taken out): it goes on with those. What the others have brought stays.
      if (together.ones.some((one) => target.has(one.key))) pauseTogether();
    }
    if (together) {
      search.postMessage({ type: "stop", identifier: together.identifier }); for (const one of together.ones) dropSearch(one); state.searching = together = null;
    }
    if (state.searching && isNeeded(state.searching.key)) { if (neededKeys().some((key) => searches.get(key) && !searches.get(key).isBegun)) askForTheRest(true); return; }
    const open = neededKeys().map((key) => searches.get(key)).filter((one) => one && !one.isBegun && !isEnough(one)); state.waitingSearches = open.length;
    if (state.searching && (open.length || !ahead.has(state.searching.key))) { if (search) search.postMessage({ type: "stop", identifier: state.searching.identifier }); dropSearch(state.searching); state.searching = null; }
    if (isFront()) {
      const isFirst = !open.some((one) => one.raw.length) && ![...target.keys()].some((key) => searches.get(key).isSearched);
      if (!isFirst && !isComplete()) { lookInFront(); return; }
      if (!isFirst && isByPassAlone()) {
        state.waitingSearches = 0; clearTimeout(idleTimer); const lacking = spotTrips.isBusy() ? null : spotLacks(); if (lacking) { const ones = open.filter((one) => one.access); state.waitingSearches = ones.length; searchTogether(ones, lacking); return; }
        if (open.length && !state.searching && !isMetered()) { clearTimeout(quietRoundTimer); quietRoundTimer = setTimeout(beginQuietRound, settings.quietRound.waitsMilliseconds); }
        if (search && !state.searching) idleTimer = setTimeout(endSearch, limits.idleMilliseconds); return;
      }
      if (!isFirst && isPhone && document.hidden) return;
    }
    // On a phone the next search begins once the last place is packed (13 MB instead of 70). That lowers the peak in WebKit by about 100 MB; a change of direction or day takes 2 to 3 s longer, first colours do not.
    if (limits.packsAtOnce && [...searches.values()].filter((one) => one.isSearched && one.raw.length).length) return;       // goes on when it is packed
    const next = open.find((one) => one.access && viewOf(one.job) === viewOf(open[0].job));
    if (isFront() && next && partsOf && (next.raw.length || isViewAtHand())) { searchTogether(limits.together ? open.filter((one) => one.access) : [next]); return; }
    if (next && partsOf && (next.raw.length && !next.isPart || isInOneSearch() && !isMetered() && isViewAtHand())) { const ones = open.filter((one) => one.access); if (ones.length > 1 || next.raw.length) { searchTogether(isInOneSearch() ? ones : [next]); return; } }
    if (!next) { if (!open.length) goOnQuietly(); if (!open.length && search && !state.searching) { clearTimeout(idleTimer); idleTimer = setTimeout(endSearch, limits.idleMilliseconds); } return; }
    state.waitingSearches--; beginSearch(next, !state.waitingSearches);
    onChange("search");
  }
  // restWaits: the regions beyond the view wait (askForTheRest).
  function beginSearch(next, restWaits) {
    next.isBegun = true; state.searching = next;
    searchWorkerFor(next.job).then((worker) => {
      if (!worker || state.searching !== next) return;
      const isPausing = Boolean(isInOneSearch() && !isMetered() || isFront()) && wantedRegions.length > 0 && [...target.keys()].some((key) => { const one = searches.get(key); return one && one !== next && !one.isBegun; });
      const [nearest] = neededChunks(), middle = nearest && chunkOf(...nearest);
      worker.postMessage({ type: "search", identifier: next.identifier, direction: next.job.direction, stations: next.access.stations.map((station) => order[station]), seconds: next.access.seconds, firstRegions: (next.askedParts = partsNow()).filter((part) => !next.raw[part]), restWaits: next.hasRestWaiting = restWaits && !isPausing, pauseAfterFirst: isPausing, restAfter: limits.idleMilliseconds, foremost: middle ? partsFor(middle).length : 0, lateRegions: [...lateParts] });
      if (state.isDone && isNeeded(next.key) && !isMetered()) askForTheRest(true);
    }).catch((error) => { if (isNeeded(next.key)) fail(error.message || error); else giveUpAhead(); });
  }
  // The regions nobody looks at wait until the view is complete or another place is wanted; a move of the map asks for those it needs.
  // On mobile data and with data saving (where the browser tells) they are left out until a move needs them.
  const isMetered = () => { const { connection } = navigator; return Boolean(connection && (connection.saveData || connection.type === "cellular")); };
  const isResting = () => Boolean(state.searching && state.searching.hasRestWaiting && state.isDone && isMetered());        // nothing is calculated then, although the search is not over
  // Kept in part from an earlier visit, or searched for the view after a pass (searchTogether), and that holds all the view needs: no search, until a move asks for more.
  const isEnough = (one) => Boolean(one.position && (isMetered() || one.isPart && isExample(one)) && (isExample(one) ? [...allChunks()].every(([region, name]) => { const chunk = chunkOf(region, name); return !knowsStops(chunk) || partsFor(chunk).every((part) => one.raw[part]); }) : partsNow().every((part) => one.raw[part])));      // the example waits until the tiles say what they need: the guess before that would start a search
  const partsNow = () => [...new Set([...allChunks()].flatMap(([region, name]) => partsFor(chunkOf(region, name))))];
  function askForTheRest(isAll) {
    const one = state.searching; if (!one || !one.hasRestWaiting || !search) return;
    if (isAll) { one.hasRestWaiting = false; search.postMessage({ type: "theRest", identifier: one.identifier }); return; }
    const lacking = partsNow().filter((part) => !one.askedParts.includes(part)); if (!lacking.length) return;
    one.askedParts.push(...lacking); search.postMessage({ type: "theRest", identifier: one.identifier, regions: lacking });
  }
  // ---- several places in one search --------------------------------------------------------------------------------------
  // The first place is searched alone, so its colours come as early as with one place. As soon as it has everything in view, its search
  // pauses (pauseAfterFirst), and what it lacks is searched together with all other places: every region of the timetables is loaded once, not once per place.
  // From so many places on (settings.placesInOnePass, isFront) the view comes from one pass over all places, as with a long list: the first place alone, so that there are colours soon,
  // then all in one pass, and once the view is finished the single places quietly. When they are there, a weight, "longest trip" or a card needs no pass any more.
  // Both take more memory on laptops; those that tell of 4 GB or less count as phones (isPhoneDevice), where it takes no more than before.
  // On mobile data they are searched for the view only: that needs no file the pass has not loaded.
  // On phones the single places follow one after the other, because of the memory.
  // The pass hands over each place's hours too. With so many places on a laptop (settings.placesByPassAlone) nothing in view waits for the single places. They still follow, so that a move of the map
  // finds everything at hand, but as a quiet round: it begins when nothing else is wanted, holds little at once, and stands back for the card, "More" and every move.
  let isFrontOn = false;
  const isByPassAlone = () => !isPhone && limits.together && target.size >= settings.placesByPassAlone && !isLong() && timeIs !== "arriving";
  const isInOneSearch = () => limits.together && timeIs !== "arriving" && target.size >= settings.placesInOneSearch;
  function isFront() {
    if (!isPhone && !limits.together || target.size < (isPhone ? settings.placesInOnePassOnPhones : settings.placesInOnePass) || isLong() || timeIs === "arriving" || !isByPassAlone() && (shown.needsEachPlace || limitedKeys().length)) return (isFrontOn = false);
    let open = 0; for (const key of target.keys()) { const one = searches.get(key); if (!one || !one.isSearched) open++; }
    if (open > 1) isFrontOn = true; else if (!open) isFrontOn = false;                  // one new place among finished ones is searched by itself
    return isFrontOn;
  }
  const hasAllAtHand = (chunk) => [...target.keys()].every((key) => isAtHand(searches.get(key), chunk));
  // Something in view, or the chosen tile, still needs a pass: the quiet search stands back at once.
  function lookInFront() {
    const keys = [...target.keys()]; if (state.searching && !together) return;
    if (keys.some((key) => !(searches.get(key) || {}).access) || !keys.some((key) => { const one = searches.get(key); return one.isSearched || one.raw.length; })) return;
    let isLacking = Boolean(rowsLacking()); if (!isLacking) for (const [region, name] of allChunks()) { const chunk = chunkOf(region, name); if (!isGood(chunk) && !hasAllAtHand(chunk)) { isLacking = true; break; } }
    if (!isLacking) isLacking = watchedTiles.some((tile) => { const place = tile >= 0 && placeOf(tile); return place && !hasAllAtHand(place.chunk) && keys.some((key) => !place.chunk.minutes.has(key) && !lists.hoursAt(key, tile)); });
    if (!isLacking) return;
    pauseTogether(); lists.look();
  }
  // The view is finished and only the single places still follow, quietly: what the visitor asks about the tapped spot goes first (aside.js), and they go on after it.
  let isHeldForAside = false;
  const isQuietPart = () => state.isDone && isFront() && !lists.describe() && (!state.searching || Boolean(together));
  // What it has handed over stays; the preparation of the places stays with the search. So it goes on later where it was.
  function pauseTogether() {
    if (!together) return;
    if (search) search.postMessage({ type: "stop", identifier: together.identifier }); for (const one of together.ones) one.isBegun = false;
    state.waitingSearches += together.ones.length; state.searching = together = null;
  }
  if (isPhone) document.addEventListener("visibilitychange", () => { if (!isFront()) return; if (document.hidden) pauseTogether(); else searchNext(); });
  let together = null, nextTogether = 1, wantedParts = "";      // { identifier, ones, waiting: how many "taken" are held back }
  const isViewAtHand = () => wantedRegions.length > 0 && [...target.keys()].some((key) => [...neededChunks()].every(([region, name]) => isAtHand(searches.get(key), chunkOf(region, name))));
  // What a card asks of a place's own search at one tile (its trips, the waiting): where the pass is all there is, the stations of that tile alone are searched, for all places at once.
  let spotAsked = -1;
  function askSpot(tile) { if (tile === spotAsked && spotLacks() === null || !isByPassAlone()) return; spotAsked = tile; if (spotLacks()) holdQuietRound(); if (state.isDone && !state.searching && !spotTrips.isBusy()) setTimeout(searchNext, 0); }
  function spotLacks() {
    const place = spotAsked >= 0 && placeOf(spotAsked); if (!place || !state.isDone || !knowsStops(place.chunk)) return null;
    const parts = partsFor(place.chunk) || [], open = [...target.keys()].map((key) => searches.get(key)); return open.every((one) => one && one.access) && open.some((one) => !isAtHand(one, place.chunk)) ? parts : null;
  }
  let quietRoundTimer = 0;
  const askedBeside = () => spotTrips.isBusy() || Boolean(spotTrips.hasWork && spotTrips.hasWork()) || aside.isRunning() || aside.hasWork() || Boolean(listWeek.now());
  function beginQuietRound() {
    if (!isByPassAlone() || !isFront() || !state.isDone || !isComplete() || heading || lead || state.searching || lists.describe() || state.failure || isMetered()) return;       // the next time everything is there it is asked for again
    if (askedBeside()) { quietRoundTimer = setTimeout(beginQuietRound, settings.quietRound.waitsMilliseconds); return; }
    const ones = [...target.keys()].map((key) => searches.get(key)).filter((one) => one && one.access && !one.isSearched); if (!ones.length) return;
    clearTimeout(idleTimer); state.waitingSearches = ones.length; searchTogether(ones, null, true);
  }
  // Whether it stood back. It goes on by itself later (beginQuietRound).
  function holdQuietRound() {
    if (!together || !together.isQuiet) return false;
    pauseTogether(); state.waitingSearches = 0; clearTimeout(quietRoundTimer); quietRoundTimer = setTimeout(beginQuietRound, settings.quietRound.waitsMilliseconds); return true;
  }
  function searchTogether(ones, onlyParts, isQuiet) {
    const starting = searchWorkerFor(ones[0].job);                      // first: it ends a search of another kind of day
    for (const one of ones) { one.isBegun = true; one.early = one.early || new Set(); }
    // Prepared for a pass already: then only the places' numbers in that list are needed.
    const prepared = lists.preparedFor(ones.map(({ key }) => key)), numbers = prepared ? prepared.positions : ones.map((one, number) => number), known = []; ones.forEach((one, index) => { known[numbers[index]] = partsKnown(one); });
    const own = together = { identifier: "together " + nextTogether++, ones, byNumber: new Map(numbers.map((number, index) => [number, ones[index]])), waiting: 0, isForView: isMetered() || Boolean(onlyParts), isQuiet, isSpot: Boolean(onlyParts) }; state.searching = ones[0]; state.waitingSearches -= ones.length;
    starting.then((worker) => {
      if (!worker || together !== own) return;
      const firstRegions = onlyParts || partsNow(); wantedParts = firstRegions.join();
      worker.postMessage({ type: "search", identifier: own.identifier, direction: ones[0].job.direction, places: ones.map(({ access }) => ({ stations: access.stations.map((station) => order[station]), seconds: access.seconds })), identifiers: ones.map(({ identifier }) => identifier), known, ...(prepared ? { list: prepared.list, selected: numbers } : {}), mostUntaken: isQuiet ? settings.quietRound.untaken : limits.untaken, firstRegions, onlyRegions: own.isForView, isShort: true });
    }).catch((error) => fail(error.message || error));
    onChange("search");
  }
  // The parts a place has: unpacked, or gone because every region with a station of theirs is packed.
  const partsKnown = (one) => regionsWithPart.flatMap((regions, part) => (one.raw[part] || one.early && regions.length && regions.every((region) => one.packed[region]) ? [part] : []));
  // The map has moved while several places are being searched: what is in view now comes next.
  // The status line says the same whichever way several places are worked out together.
  function togetherProgress() { if (target.size < 2 || !together && !(state.waitingSearches && isFront() && isComplete())) return null; const wanted = [...neededChunks()]; return { places: target.size, fraction: wanted.filter(([region, name]) => { const held = chunks.get(region); return isUpToDate(held && held[name]); }).length / (wanted.length || 1) }; }
  // ---- the tile under the mouse: its box names the time of every place ---------------------------------------------------------
  // While the single places are still on their way, the region under the mouse comes first, in the search and in its tiles.
  let pointedTile = -1, pointTimer = 0;
  const partsPointedAt = () => { if (pointedTile < 0) return []; const region = regionOf(pointedTile); return [...new Set([...neededChunks()].filter(([own]) => own === region).flatMap(([own, name]) => partsFor(chunkOf(own, name))))]; };
  function fillPointed() { if (pointedTile < 0 || isPhone || target.size < 2 || !state.isDone || isLong()) return; preferView(); askHours(3, regionOf(pointedTile)); }
  // What is in view gets each place's times as soon as its regions are searched, not only when everything is.
  let fillTimer = 0;
  function fillSoon() { if (!fillTimer) fillTimer = setTimeout(() => { fillTimer = 0; if (state.isDone && target.size > 1 && !isLong() && together) askHours(3); }, 100); }
  function point(tile) { if (tile === pointedTile) return; pointedTile = tile; clearTimeout(pointTimer); if (tile >= 0) pointTimer = setTimeout(fillPointed, 60); }
  function preferView() { if (!together || together.isSpot || !search || !waitsFor) return; const parts = [...new Set([...partsPointedAt(), ...partsNow()])], mark = parts.join(); if (mark !== wantedParts) { wantedParts = mark; search.postMessage({ type: "prefer", identifier: together.identifier, regions: parts }); } }
  const rawBytes = () => { let sum = 0; for (const one of searches.values()) for (const part of one.raw) if (part) sum += part.counts.byteLength + part.bytes.byteLength + part.starts.byteLength; return sum; };
  // Too much at once: regions whose stations are all there are packed now, and what no other region needs any more goes.
  // Until then the search is not told that its values are taken, and pauses. It never waits for something only itself can bring.
  function packEarly() {
    if (!together) return;
    let underWay = together.ones.reduce((sum, one) => sum + (searches.get(one.key) === one ? one.early.size : 0), 0);
    const isTooMuch = rawBytes() > (together.isQuiet ? settings.quietRound.megabytes : limits.rawMegabytes) * 1e6;
    if (isTooMuch) for (const one of together.ones) {
      if (searches.get(one.key) !== one) continue;
      for (let region = 0; region < index.regions.length && underWay < 12 * workers.length; region++) {
        if (one.packed[region] || one.early.has(region) || !partsOf[region].every((part) => one.raw[part])) continue;
        one.early.add(region); underWay++; packRegion(one, region);
      }
    }
    if (!isTooMuch || !underWay) for (; together.waiting; together.waiting--) search.postMessage({ type: "taken", identifier: together.identifier });
  }
  function packedEarly(one, region) {
    one.early.delete(region);
    for (const part of partsOf[region]) if (one.raw[part] && regionsWithPart[part].every((other) => one.packed[other])) { const { counts, bytes, starts } = one.raw[part]; one.raw[part] = null; release(counts, bytes, starts); }
    packEarly();
  }
  const takeRaw = (one, { region, counts, bytes, starts }) => { one.raw[region] = { counts, bytes, starts }; };
  function fromTogether(data) {
    if (!together || data.identifier !== together.identifier) return;
    if (data.type === "profiles") {
      const one = together.byNumber.get(data.place); together.waiting++;
      if (searches.get(one.key) === one) takeRaw(one, data); else release(data.counts, data.bytes, data.starts);
      look(); packEarly(); fillPointed(); fillSoon();
    } else if (data.type === "searched" && !data.isStopped) {
      const { ones, isForView } = together; together = null; for (const one of ones) { one.isSearched = !isForView; one.isBegun = !isForView; }
      noteSearch(ones[0], data); state.searching = null; look(); searchNext(); packWhenQuiet(); onChange("search"); aside.step(); listWeek.step(); spotTrips.step();
    }
  }
  function noteSearch(one, data) { state.searchSeconds.unshift(data.seconds); state.searchSeconds.length = Math.min(5, state.searchSeconds.length); state.finished.unshift({ job: one.job, seconds: data.seconds }); state.finished.length = Math.min(10, state.finished.length); state.searchMegabytes = data.memoryBytes / 1048576; }
  function fromSearch(data) {
    if (data.type === "busy") { answerBusy(data); return; } standstill.heard();
    if (lent && data.identifier === lent.identifier) { lent.take({ data }); return; }
    if (data.type === "failed") { if (isPreparing()) giveUpAhead(); else fail(data.text); return; }
    if (data.type === "canonical") { canonical = data.canonical; return; }
    if (data.type === "arrived") { noteLoading(data.bytes); return; }
    if (data.type === "trickling") { state.isTrickling = data.isTrickling; onChange("search"); return; }
    if (typeof data.identifier === "string") { if (data.identifier.startsWith("together")) fromTogether(data); else lists.fromSearch(data); return; }
    const one = state.searching; if (!one || data.identifier !== one.identifier) return;
    // The surroundings searched alone come first and can still improve: left out, so that no value changes on the screen.
    if (data.type === "profiles" && one.raw[data.region] && one.raw[data.region].isKept) { release(data.counts, data.bytes, data.starts); return; }      // known from an earlier visit, and final
    if (data.type === "atRest") { if (!one.isUnasked) keepPart(one); return; }
    if (data.type === "profiles" && data.isFinal) {
      const before = one.raw[data.region]; takeRaw(one, data); if (before) replaced(one, data.region, before); look();
    }
    if (data.type === "searched" && data.isPaused && !data.isStopped) { one.isBegun = false; state.searching = null; look(); searchNext(); return; }
    if (data.type === "profiles" && !data.isFinal) release(data.counts, data.bytes, data.starts);
    if (data.type === "improved") for (const part of data.regions) lateParts.add(part);
    if (data.type === "searched" && !data.isStopped) { one.isSearched = true; if (!one.isUnasked) noteSearch(one, data); else state.searchMegabytes = data.memoryBytes / 1048576; state.searching = null; look(); searchNext(); packWhenQuiet(); onChange("search"); aside.step(); listWeek.step(); spotTrips.step(); }
    if (ahead.has(one.key)) goOnQuietly();
  }
  // A part of the timetables came again (regionsearch.js, aroundSets): what was worked out with times that are better now is worked out again, and
  // stays on the map until then. Only few stations change, so they are compared one by one.
  const lateParts = new Set();
  function replaced(one, part, before) {
    const now = one.raw[part], changed = new Set();
    for (const [need, { firstStation, stations }] of index.regions.entries()) for (let station = firstStation; station < firstStation + stations; station++) {
      const today = order[station]; if (partOfStation[today] === part && !isSameAt(before, now, numberInPart[today])) { changed.add(need); break; }
    }
    release(before.counts, before.bytes, before.starts); if (changed.size) outdate(one, changed);
  }
  function isSameAt(before, now, station) {
    const first = before.starts[station], second = now.starts[station], length = now.starts[station + 1] - second;
    if (before.starts[station + 1] - first !== length) return false;
    for (let at = 0; at < length; at++) if (before.bytes[first + at] !== now.bytes[second + at]) return false;
    return true;
  }
  // changed: the regions whose stations have other times of arrival than those the workers got.
  function outdate(one, changed) {
    const keys = [one.key, ...[...target.keys()].filter((key) => key !== one.key && beforeSearch(searches.get(key)) === one)];      // a day before counts in the values of its place
    one.changedNeeds = new Set([...(one.changedNeeds || []), ...changed]); one.sentAgain = new Set(); if (isNeeded(one.key)) { waitsOfTiles.clear(); tileAnswers.clear(); state.isDone = false; keptAs = ""; seen = { mark: "" }; }
    for (const chunk of everyChunk()) if (index.regions[chunk.region].needs.some((need) => changed.has(need))) for (const key of keys) { if (chunk.asked.has(key)) chunk.outdated.add(key); forgetWork(chunk, key); }
  }
  function forgetWork(chunk, key) {
    if (chunk.sums && chunk.sums.weightOf(key) > 0) { chunk.sums.release(); chunk.sums = null; chunk.placesMark = chunk.valuesFor = ""; }
    if (chunk.valuesFor.includes(key)) chunk.valuesFor = "";
    chunk.minutes.delete(key); chunk.times = null; if (chunk.one) chunk.one.of.delete(key);
  }
  // What the 24 hours of a value are: "leaving", or "arriving". Both come from the same searches, so only the last step to the tiles is done again.
  // Nothing worked out for the one may stand under the name of the other: all of it goes, also what the workers are still doing and the faded colours of before.
  // All the searches are there already, so the whole view could be sent to the workers at once: with twelve places 3 GB of copies. isTurning: only some parts at a time.
  let timeIs = "leaving", isTurning = false, turnTimer = 0;
  // isInPortions: the same for what was held back while the places came first (placesFirst).
  let isInPortions = false;
  const goesBySteps = () => isInPortions || isTurning || timeIs === "arriving";
  const nextStep = () => { if ((goesBySteps() && !state.isDone || (goesBySteps() || isByPassAlone()) && lacksTowns()) && !turnTimer) turnTimer = setTimeout(() => { turnTimer = 0; look(); }, 30); };
  function setTime(next) {
    if (next === timeIs) return; timeIs = next; ahead = new Map(); isTurning = true; state.isDone = false; picture = null; keptAs = ""; clearTimeout(pictureTimer); clearTimeout(earlyTimer); turned = null;
    for (const chunk of everyChunk()) {
      chunk.early = null;                                 // the averages worked out ahead are those of the other time
      for (const key of chunk.asked) chunk.outdated.add(key);
      if (chunk.sums && chunk.sums.release) chunk.sums.release(); for (const own of chunk.minutes.values()) release(own);
      chunk.minutes.clear(); chunk.sums = chunk.values = chunk.colours = chunk.oldColours = chunk.times = null; chunk.placesMark = chunk.valuesFor = chunk.coloursFor = ""; if (chunk.one) chunk.one = null;
    }
    for (const key of target.keys()) { const job = beforeOf(searches.get(key)); if (job) bringSearch(job, performance.now()); }
    onChange("values"); look(); if (target.size) searchNext();
  }
  const forgetPlace = (one) => { for (const worker of workers) worker.postMessage({ type: "forget", place: one.identifier }); };
  // The search regions a chunk needs: those with a station its tiles walk to. Until its tiles are there: all of its region and the neighbours.
  const partsFor = (chunk) => { if (!chunk.parts && knowsStops(chunk) && partOfStation) { const found = new Uint8Array(256); for (const station of chunk.geometry.reached) found[partOfStation[order[station]]] = 1; chunk.parts = []; for (let part = 0; part < 256; part++) if (found[part]) chunk.parts.push(part); } return chunk.parts || waitsFor && waitsFor[chunk.region]; };
  const isAtHand = (one, chunk) => { if (!one || !one.position) return false; if (one.isPacking) return true; const parts = partsFor(chunk); return Boolean(parts) && (parts.every((part) => one.raw[part]) || Boolean(one.early) && index.regions[chunk.region].needs.every((need) => one.packed[need] || partsOf[need].every((part) => one.raw[part]))); };
  // The arrival times of a place at the stations of one region: put together from what the search regions handed over, or packed.
  // For tracing the trips between a place and a tile (trace.js): what starts the search, the place's stations and the quickest trips through the day, or null.
  async function tracingOf(key, tile) {
    const found = endWalksAt(key, tile), one = searches.get(key), regions = await stationsReady(); if (!found || !one) return null;
    const { yesterday = one.job.kindOfDay, tomorrow = one.job.kindOfDay } = settings.daysAround[one.job.kindOfDay] || {}, needs = index.regions[regionOf(tile)].needs.map((need) => index.regions[need]);
    const pageNumber = (station) => { let at = 0; while (station >= needs[at].stations) station -= needs[at++].stations; return order[needs[at].firstStation + station]; };
    return { start: { regions, countries: regions.countries || null, canonical, tiles: null, ticketMode: one.job.ticketMode, extraChangeSeconds: one.job.changes === "longer" ? settings.longerChangeSeconds : 0, tableKinds: [yesterday, one.job.kindOfDay, tomorrow], helperCount: 1, usualSpeed: usualSpeed() },
      direction: one.job.direction, stations: one.access.stations.map((station) => order[station]), seconds: Array.from(one.access.seconds), found, entries: found.stations.map(pageNumber) };
  }
  // list: the stations that are meant, in their order; the others are left empty. Without it all are.
  function profileOf(one, region, list) {
    if (one.packed[region]) return { region, packed: one.packed[region] };
    const { firstStation, stations } = index.regions[region], length = list ? list.length : stations; let numbers = 0, size = stations - length;
    for (let number = 0; number < length; number++) { const today = order[firstStation + (list ? list[number] : number)], { counts, starts } = one.raw[partOfStation[today]], station = numberInPart[today], count = counts[station]; numbers += 2 * (count + (count & 1)); size += starts[station + 1] - starts[station]; }
    const bytes = new Uint8Array(size);
    for (let number = 0, at = 0, next = 0; number < length; number++, next++) {
      if (list) { at += list[number] - next; next = list[number]; }                     // a station that is not asked for: one byte, 0
      const today = order[firstStation + (list ? list[number] : number)], part = one.raw[partOfStation[today]], station = numberInPart[today], from = part.starts[station], to = part.starts[station + 1];
      if (to - from < 32) for (let byte = from; byte < to; byte++) bytes[at++] = part.bytes[byte]; else { bytes.set(part.bytes.subarray(from, to), at); at += to - from; }
    }
    return { region, stations, numbers, bytes };
  }
  // A worker gets the times of a place once, and only at the stations its tiles walk to; it adds what comes later to what it has and keeps
  // the latest regions. heldBy[worker]: place and region -> 1 for every station it has. Both sides follow the same rule in the same order
  // (joinProfiles in tileworker.js), so nothing has to be asked. isAnew: better times came for this region (outdate), so the worker
  // puts these in the place of what it had instead of adding them.
  const heldBy = [];
  function sendWork(one, region, classes, more = { type: "work" }) {
    const worker = workerFor(region), buffers = [], profiles = profilesFor(one, region, classes, buffers), other = more.timeIs === "arriving" && (more.type === "work" || more.type === "hours") ? beforeSearch(one) : null;
    const before = other ? { place: other.identifier, profiles: profilesFor(other, region, classes, buffers) } : null;       // after those of the day itself, as the worker takes them
    worker.postMessage({ place: one.identifier, region, classes, profiles, before, ...more }, buffers);
  }
  function profilesFor(one, region, classes, buffers) {
    const number = chunks.get(region).worker, held = heldBy[number] || (heldBy[number] = new Map()), geometries = classes.map((name) => chunkOf(region, name)).map((chunk) => knowsStops(chunk) && chunk.geometry);
    const profiles = index.regions[region].needs.map((need) => {
      const key = one.identifier + "/" + need, again = number + "/" + need, isAnew = Boolean(one.sentAgain) && one.changedNeeds.has(need) && !one.sentAgain.has(again), { firstStation, stations } = index.regions[need], had = isAnew ? null : held.get(key), has = had || new Uint8Array(stations), missing = [], add = (station) => { if (!has[station]) { has[station] = 1; missing.push(station); } };
      held.delete(key); held.set(key, has); if (isAnew) one.sentAgain.add(again);
      if (geometries.every(Boolean)) for (const { reached } of geometries) for (let at = firstAtLeast(reached, firstStation); at < reached.length && reached[at] < firstStation + stations; at++) add(reached[at] - firstStation);
      else for (let station = 0; station < stations; station++) add(station);         // its tiles are not here yet
      if (had && !missing.length) return { region: need };
      const profile = profileOf(one, need, missing.sort((first, second) => first - second)); if (profile.bytes) buffers.push(profile.bytes.buffer); else has.fill(1); if (isAnew) profile.isAnew = true; return profile;
    });
    while (held.size > limits.unpacked) held.delete(held.keys().next().value);
    return profiles;
  }
  // The waiting before setting out at one tile (trial "wait"): 24 numbers of seconds per place, or null while they are not known. Not for long lists.
  const waitsOfTiles = new Map();                                       // place and tile -> the numbers, or null once asked for
  function waitsAt(key, tile) {
    const one = searches.get(key), place = placeOf(tile); if (!one || !place || isLong()) return null;
    const name = one.identifier + "/" + tile; if (waitsOfTiles.has(name)) return waitsOfTiles.get(name);
    if (!isAtHand(one, place.chunk)) { askSpot(tile); return null; }
    if (waitsOfTiles.size > 500) waitsOfTiles.clear();
    waitsOfTiles.set(name, null); sendWork(one, place.chunk.region, [place.chunk.name], { type: "waits", at: place.at, tile }); return null;
  }
  // The walks at the tile's end of the quickest trips (trial "longwalk"): { walks, counts } of one place, or null while they are not known. Not for long lists.
  const endWalksOfTiles = new Map();
  function endWalksAt(key, tile) {
    const one = searches.get(key), place = placeOf(tile); if (!one || !place || isLong()) return null;
    const name = one.identifier + "/" + tile; if (endWalksOfTiles.has(name)) return endWalksOfTiles.get(name);
    if (!isAtHand(one, place.chunk)) { askSpot(tile); return null; }
    if (endWalksOfTiles.size > 100) endWalksOfTiles.clear();
    endWalksOfTiles.set(name, null); sendWork(one, place.chunk.region, [place.chunk.name], { type: "endWalks", at: place.at, tile }); return null;
  }
  // What a worker tells of one place and one tile, also of a search the map does not show (aside.js); null while it is not known. "hours": the 24 hourly minutes.
  // "trips": the trips worth taking between the two, { trips: [leaving, arriving, ...] in seconds, directWalk }.
  const tileAnswers = new Map();
  function askOfTile(type, key, tile, isQuiet) {       // isQuiet: no search is begun for it
    const one = searches.get(key), place = placeOf(tile); if (!one || !place || isLong()) return null;
    const name = type + "/" + one.identifier + "/" + tile + (type === "hours" ? "/" + timeIs : ""); if (tileAnswers.has(name)) return tileAnswers.get(name);
    if (!knowsStops(place.chunk) || !(type === "hours" ? isReadyFor : isAtHand)(one, place.chunk)) { if (!isQuiet) askSpot(tile); return null; }
    if (tileAnswers.size > 500) tileAnswers.clear();
    tileAnswers.set(name, null); sendWork(one, place.chunk.region, [place.chunk.name], { type, at: place.at, tile, timeIs }); return null;
  }
  const newSearch = (job) => { const one = { key: job.key, identifier: nextIdentifier++, job, raw: [], packed: [], open: 0, isSearched: false, isBegun: false, access: null, position: null, usedAt: performance.now(), isLookedUp: false, isAskedFor: true, isPart: false, clears }; searches.set(job.key, one); return one; };
  const aside = createAside({
    searches, newSearch, findKept: (one, letGo) => findKept(one, letGo), viewOf, partsFor: (chunk) => partsFor(chunk), isAtHand: (one, chunk) => isAtHand(one, chunk), orderOf: (station) => order[station], lateParts: () => [...lateParts],
    chunkOfTile: (tile) => { const place = tile >= 0 ? placeOf(tile) : null; return place && partOfStation && knowsStops(place.chunk) ? place.chunk : null; },
    mayStart: () => state.isDone && !state.failure && !isLong() && (isQuietPart() || !state.waitingSearches && (!state.searching || isResting() || isPreparing())) && !spotTrips.isBusy(),
    startMessage: async (job) => startMessageOf(job, await stationsReady()), onChange: () => onChange("waits"),
    onRest: () => { if (!isHeldForAside) return; isHeldForAside = false; if (isPhone) aside.end(); setTimeout(searchNext, 0); },      // on a phone never two engines for long
  });
  // The other days of one spot for a long list. Its search stands beside the others under a name of its own and is not kept.
  const evaluations = new Map();
  // Its code comes with the first question.
  let listWeek = { want(next) { weekWanted = next; if (next && !weekLoading) weekLoading = import("./listweek-76e1e2b537.js?v=76e1e2b537").then(({ createListWeek }) => { listWeek = createListWeek(forListWeek); listWeek.want(weekWanted); onChange("waits"); }).catch(() => { weekLoading = null; }); }, step() {}, times: [], now: () => null, isWanted: () => false, hoursOf: () => null, stateOf: () => "coming" }, weekWanted = null, weekLoading = null;
  const mayStartBeside = () => state.isDone && !state.failure && !state.waitingSearches && (!state.searching || isResting() || isPreparing()) && (!lists.describe() || !isPhone && lists.describe().tile !== undefined);      // on a computer beside the hours of the tapped spot, on a phone after them
  const forListWeek = {
    searches, newSpot: (job) => newSearch({ ...job, key: "spot|" + job.tile + "|" + job.direction }), dropSpot: (one) => { if (searches.get(one.key) === one) dropSearch(one); }, askAccess: (one) => askAccess(one), viewOf, accessFor: (one) => accessFor(one), partOf: (station) => partOfStation[station], numberInPart: (station) => numberInPart[station], lateParts: () => [...lateParts],
    mayStart: () => mayStartBeside() && spotTrips.leavesRoom(),
    startMessage: async (job) => startMessageOf(job, await stationsReady()), onChange: () => { onChange("waits"); if (!listWeek.now()) setTimeout(() => spotTrips.step()); },
    evaluate: (one, rows, own, profile) => new Promise((resolve) => { evaluations.set(one.identifier, resolve); workers[0].postMessage({ type: "atPlaces", place: one.identifier, rows, own, profile, request: one.identifier }, [profile.bytes.buffer]); }).then(({ minutes }) => minutes),
  };
  // The single trips of the tapped spot for any number of places (spottrips.js), loaded when a card asks for them.
  let spotTrips = { want(next) { spotWanted = next; if (next && !spotLoading) spotLoading = import("./spottrips-76e1e2b537.js?v=76e1e2b537").then(({ createSpotTrips }) => { spotTrips = createSpotTrips(forSpotTrips); spotTrips.want(spotWanted); onChange("waits"); }).catch(() => { spotLoading = null; }); }, step() {}, allow() {}, times: [], tripsOf: () => null, hoursOf: () => null, spentOf: () => null, ridesOf: () => null, sharedRides: () => [], isBusy: () => false, leavesRoom: () => !spotWanted, isWanted: () => false, stateOf: () => "coming" }, spotWanted = null, spotLoading = null;
  let lent = null; const restSearch = () => { clearTimeout(idleTimer); if (search && !state.searching) idleTimer = setTimeout(endSearch, limits.idleMilliseconds); };
  const forSpotTrips = {
    ...forListWeek, target: () => target, newSpot: (job) => newSearch({ ...job, key: "trips|" + job.tile + "|" + job.direction }), isMetered, tripsAtHand: (key, tile) => askOfTile("trips", key, tile, true),
    // The places' own times are still held then: one helper instead of three.
    // The map's search worker, while the map does not need it: { postMessage, listen, stop, done }, or null. onLost: it was ended.
    borrow(job, identifier, onLost) {
      if (!search || state.searching || searchFor !== viewOf(job) || lists.describe()) return null; clearTimeout(idleTimer);
      const own = lent = { identifier, onLost, postMessage: (message) => search.postMessage(message), listen(take) { own.take = take; }, stop() { if (lent === own) { lent = null; if (search) search.postMessage({ type: "stop", identifier }); restSearch(); } }, done() { if (lent === own) { lent = null; restSearch(); } } }; return own;
    },
    mayStart: () => { if (together && together.isQuiet && spotTrips.hasWork && spotTrips.hasWork()) holdQuietRound(); return mayStartBeside() && !aside.isRunning() && !listWeek.now(); }, mayGoOn: mayStartBeside, isLong, onChange: () => { onChange("waits"); if (spotAsked >= 0 && isByPassAlone() && !state.searching && !spotTrips.isBusy() && spotLacks()) setTimeout(searchNext, 0); if (spotTrips.leavesRoom()) setTimeout(() => { aside.step(); listWeek.step(); }); },
    evaluate: (one, rows, own, profile) => new Promise((resolve) => { evaluations.set(one.identifier, resolve); workers[0].postMessage({ type: "atPlaces", place: one.identifier, rows, own, profile, request: one.identifier }); }),
  };
  const accessFor = ({ access }) => ({ stations: access.stations.map((station) => order[station]), seconds: access.seconds });
  // The times of a place at single stations (numbers of the page), for the trial "share": station -> its pairs. From the search itself, or, once it is packed,
  // from the workers, region by region.
  let regionOfStation = null; const picksOpen = new Map(); let nextPick = 1;
  async function timesAtStations(key, stations) {
    const one = searches.get(key), found = new Map(), packed = new Map(); if (!one || !one.position || !order) return found;
    for (const station of stations) {
      const part = one.raw[partOfStation[station]], number = numberInPart[station];
      if (part) { found.set(station, pairsIn(part, number)); continue; }
      if (!regionOfStation) { regionOfStation = new Map(); index.regions.forEach(({ firstStation, stations: many }, region) => { for (let at = 0; at < many; at++) regionOfStation.set(order[firstStation + at], [region, at]); }); }
      const place = regionOfStation.get(station); if (!place || !one.packed[place[0]]) continue;
      if (!packed.has(place[0])) packed.set(place[0], []); packed.get(place[0]).push([station, place[1]]);
    }
    await Promise.all([...packed].map(async ([region, list]) => {
      const request = nextPick++, answer = new Promise((resolve) => picksOpen.set(request, resolve));
      workers[region % workers.length].postMessage({ type: "pick", request, packed: one.packed[region], numbers: list.map(([, number]) => number) });
      (await answer).forEach((pairs, at) => found.set(list[at][0], pairs));
    }));
    return found;
  }
  const pairsIn = (part, number) => { const count = part.counts[number]; return readTimes({ stations: 1, numbers: 2 * (count + (count & 1)), bytes: part.bytes.subarray(part.starts[number], part.starts[number + 1]) }).pairs.subarray(0, 2 * count); };
  const partsOfStations = (stations) => (partOfStation ? [...new Set(stations.map((station) => partOfStation[station]))].sort((one, other) => one - other) : null);
  const firstAtLeast = (list, value) => { let low = 0, high = list.length; while (low < high) { const middle = (low + high) >> 1; if (list[middle] < value) low = middle + 1; else high = middle; } return low; };
  function restWorkers() { workers.forEach((worker, number) => { heldBy[number] = new Map(); worker.postMessage({ type: "rest" }); }); }
  // Packed they take about a fifth. That waits until the view is complete, or until the next place's times come in.
  function packWhenQuiet() {
    // One place after the other: what the visitor does next waits behind the jobs the workers already have. While something in view is still open, only for want of room.
    if ([...searches.values()].some((one) => one.isPacking && one.open)) return;
    if (!limits.packsAtOnce && (!isComplete() || timesComing()) && rawBytes() < limits.rawMegabytes * 1e6) return;
    for (const one of searches.values()) if (one.isSearched && !one.isPacking) {
      const { touched, openIn } = packingOrder(); one.isPacking = true; one.open = one.toPack = index.regions.length; one.partsOpen = openIn.slice();
      for (let region = 0; region < touched.length; region++) if (one.packed[region]) { one.open--; for (const part of touched[region]) one.partsOpen[part]--; }                      // packed early
      if (!one.open) { allPacked(one); continue; }
      for (let count = 0; count < limits.packing * workers.length; count++) packNext(one);
      return;
    }
  }
  // The regions in the order in which they are packed: those with stations in the same part of the timetable one after another, so that the part can go
  // once the last of them is packed (partPacked). touched: region -> the parts its stations lie in; openIn: part -> how many regions have stations in it.
  let packing = null;
  function packingOrder() {
    if (packing && packing.of === partOfStation) return packing;
    const touched = index.regions.map(({ firstStation, stations }) => { const parts = new Set(); for (let station = 0; station < stations; station++) parts.add(partOfStation[order[firstStation + station]]); return [...parts].sort((first, second) => first - second); }), openIn = [];
    for (const parts of touched) for (const part of parts) openIn[part] = (openIn[part] || 0) + 1;
    const last = (region) => (touched[region].length ? touched[region][touched[region].length - 1] : -1);
    return packing = { of: partOfStation, touched, openIn, sorted: touched.map((parts, region) => region).sort((first, second) => last(first) - last(second) || first - second) };
  }
  function partPacked(one, region) { for (const part of packingOrder().touched[region]) if (!--one.partsOpen[part]) { const raw = one.raw[part]; one.raw[part] = undefined; if (raw) release(raw.counts, raw.bytes, raw.starts); } }
  // A few regions at a time: each one handed over is a copy.
  function packNext(one) {
    const { sorted } = packingOrder(); while (one.toPack && (one.packed[sorted[one.toPack - 1]] || one.early && one.early.has(sorted[one.toPack - 1]))) one.toPack--;       // packed early or on the way
    if (!one.toPack || searches.get(one.key) !== one) return;
    packRegion(one, sorted[--one.toPack]);
  }
  function packRegion(one, region) { const profile = profileOf(one, region); workers[region % workers.length].postMessage({ type: "pack", place: one.identifier, ...profile }, [profile.bytes.buffer]); }
  const releaseRaw = (one) => { for (const part of one.raw) if (part) release(part.counts, part.bytes, part.starts); one.raw = []; };
  function allPacked(one) { releaseRaw(one); one.early = one.keptParts = null; if (!one.isUnasked) setTimeout(keepSearch, limits.keepsAfter, one); setTimeout(packWhenQuiet, 0); if (limits.packsAtOnce) searchNext(); }
  const byIdentifier = (identifier) => { for (const one of searches.values()) if (one.identifier === identifier) return one; return null; };
  // A long list goes on with the sums that are there, so nothing may be left in them of a search that is broken off: better times could still have
  // come. The place itself is needed further on; under a new number no worker takes its former times for the present ones.
  function breakOff() {
    if (state.searching && search) search.postMessage({ type: "stop", identifier: together ? together.identifier : state.searching.identifier });
    // Also places that had paused or were being searched together.
    const ones = [...searches.values()].filter((one) => !one.isSearched && (one === state.searching || one.isBegun || one.raw.length)); state.searching = together = null;
    for (const one of ones) {
      forgetPlace(one); Object.assign(one, { identifier: nextIdentifier++, raw: [], packed: [], early: null, isBegun: false, changedNeeds: null, sentAgain: null }); if (one.position) announcePlace(one);
      for (const chunk of everyChunk()) { forgetWork(chunk, one.key); chunk.asked.delete(one.key); chunk.outdated.delete(one.key); }
    }
  }
  // Of a search that is stopped nothing stays that was worked out with it: better times could still have come.
  function dropSearch(one) { searches.delete(one.key); forgetPlace(one); for (const chunk of everyChunk()) { if (one.isBegun && !one.isSearched) forgetWork(chunk, one.key); chunk.minutes.delete(one.key); if (chunk.one) chunk.one.of.delete(one.key); chunk.asked.delete(one.key); chunk.outdated.delete(one.key); } }
  function countedInView() { const found = new Set(); for (const [region, name] of neededChunks()) { const held = chunks.get(region), sums = held && held[name] && held[name].sums; if (sums) for (const key of sums.keys()) found.add(key); } return found; }
  // Finished searches of places that no longer count stay for a while: going back to them costs nothing then.
  function forgetOldSearches() {
    // A place just taken out of a long list is still in the sums: with its stations known it is subtracted, without them all would be worked out anew.
    const inSums = isLong() || isFront() ? countedInView() : new Set(), needed = new Set(neededKeys()), spare = [...searches.values()].filter((one) => !needed.has(one.key) && !ahead.has(one.key) && !inSums.has(one.key) && !aside.isWanted(one.key) && !listWeek.isWanted(one.key) && !spotTrips.isWanted(one.key)).sort((first, second) => Boolean(second.isUnasked) - Boolean(first.isUnasked) || first.usedAt - second.usedAt);
    // Of a quiet round broken off by another direction or day the times at the stations would stay unpacked: up to 300 MB for each view left behind.
    if (isByPassAlone()) for (const one of spare.filter((one) => !one.isSearched && !one.isBegun && one.raw.length)) { spare.splice(spare.indexOf(one), 1); dropSearch(one); }
    while (spare.length && searches.size > Math.max(limits.searches, needed.size)) dropSearch(spare.shift());
  }
  // jobs: [{ key, tile, direction, kindOfDay, ticketMode, weight }]. Places on one tile must come as one job.
  // oldColours: with shown.keepsOld the colours of the direction or day before stay, faded, until those of the new one are there.
  let placesBefore = "";
  function bringSearch(job, now) {
    let one = searches.get(job.key);
    if (!one) { searches.set(job.key, one = { key: job.key, identifier: nextIdentifier++, job, raw: [], packed: [], open: 0, isSearched: false, isBegun: false, access: null, position: null, usedAt: now, isLookedUp: false, isPart: false, clears }); }
    if (!isLong() && !one.isLookedUp && !one.isAskedFor) { one.isAskedFor = true; lookUp(one); }
    if (one.isUnasked) { one.isUnasked = false; if (one.isSearched && one.isPacking && !one.open && !one.isKept) setTimeout(keepSearch, limits.keepsAfter, one); }
    one.usedAt = now; return one;
  }
  function want(jobs) {
    if (state.failure) {                               // a change of places or view tries again what had failed
      state.failure = ""; endSearch(); restWorkers();         // what a worker kept when it failed is not known
      for (const one of searches.values()) if (!one.isSearched) { one.isBegun = one.isAccessAsked = false; if (!one.access && one.isLookedUp) askAccess(one); }
      for (const chunk of everyChunk()) { chunk.asked.clear(); if (!hasWalks(chunk)) chunk.isAsked = chunk.isOutlineAsked = false; } outlinesOpen = 0;
    }
    const nextView = jobs.length ? jobs[0].direction + "|" + viewOf(jobs[0]) : "", now = performance.now(); state.marks.movedAt = now; state.isDone = false; loadedBytes = 0;
    const placesNow = jobs.map((job) => job.tile + "*" + job.weight).sort().join(), isSamePlaces = placesNow === placesBefore; placesBefore = placesNow;
    if (!isSamePlaces) for (const chunk of everyChunk()) chunk.oldColours = null;
    if (!isSamePlaces || nextView !== viewName) ahead = new Map(); clearTimeout(idleTimer);                                    // what was prepared and is asked for now is in target from here on
    keptLists.leave(jobs); target = new Map(jobs.map((job) => [job.key, job]));
    // Another direction, day or ticket: what stands on the map would be wrong, so it goes; a changed list keeps its picture until the new one is there.
    if (nextView !== viewName) { viewName = nextView; for (const chunk of everyChunk()) { if (isSamePlaces && shown.keepsOld) chunk.oldColours = chunk.colours || chunk.oldColours; chunk.values = chunk.colours = null; chunk.valuesFor = ""; if (chunk.sums) chunk.sums = null; } }
    if (!jobs.length) for (const chunk of everyChunk()) { chunk.values = chunk.colours = null; chunk.valuesFor = ""; chunk.sums = null; }
    for (const one of jobs.map((job) => bringSearch(job, now))) { const job = beforeOf(one); if (job) bringSearch(job, now); }
    if (isLong()) breakOff();
    if (keptLists.want(isLong() ? jobs : null)) lists.stop(); if (kept) kept.setInUse(namesInUse());
    prepareSearch(); forgetOldSearches(); look(); searchNext(); aside.step(); listWeek.step(); spotTrips.step();
  }
  // The search with its timetables is only started for a place that is not kept.
  function prepareSearch() { const next = [...target.values()].find((job) => { const one = searches.get(job.key); return one && one.isLookedUp && !one.isBegun && !isLong(); }); if (next && searchFor !== viewOf(next)) searchWorkerFor(next).catch((error) => fail(error.message || error)); }

  // ---- prepared before it is asked for (ahead.js) --------------------------------------------------------------------------
  // ahead: the jobs, as in target. Their searches stand in the same list and use the same workers, but only while nothing else is open (goOnQuietly);
  // they are never waited for, shown, counted or kept in the browser. The last one searches only the regions in view. Asked for, they go on as they are.
  // While the card has questions of its own (aside.js, listweek.js), nothing is prepared.
  let isAheadPaused = true, isListWeekWanted = false;
  const isPreparing = () => Boolean(state.searching && !isNeeded(state.searching.key));
  const lackingAhead = (key) => [...neededChunks()].map(([region, name]) => chunkOf(region, name)).filter((chunk) => !chunk.minutes.has(key));
  const isPrepared = (jobs) => state.isDone && jobs.every(({ key }) => !lackingAhead(key).length);
  function prepare(jobs) {
    if (isLong() || state.failure || !state.isDone) return;
    isAheadPaused = false; ahead = new Map(jobs.filter((job) => !target.has(job.key)).map((job) => [job.key, job])); goOnQuietly();
  }
  // What is ready stays; what is under way is given up.
  function stopPreparing() { isAheadPaused = true; if (!ahead.size || isPrepared([...ahead.values()])) return; ahead = new Map(); if (isPreparing()) searchNext(); }
  function giveUpAhead() { const one = state.searching; ahead = new Map(); if (!one || isNeeded(one.key)) return; endSearch(); dropSearch(one); }
  function goOnAhead() {
    if (!ahead.size || isAheadPaused || aside.keys().length || isListWeekWanted || lookingUp || state.waitingSearches || state.searching && !isPreparing()) return;
    let underWay = 0; for (const chunk of everyChunk()) if (isUnderWay(chunk)) underWay++;
    if ([...everyChunk()].some((chunk) => chunk.isAsked && !hasWalks(chunk) || [...chunk.asked].some((key) => target.has(key)))) return;
    const lacking = new Map([...ahead.keys()].map((key) => [key, lackingAhead(key)])), tileCount = [...lacking.values()].flat().reduce((sum, chunk) => sum + (chunk.geometry ? chunk.geometry.count : 0), 0);
    if (2 * HOURS * tileCount > limits.aheadMegabytes * 1e6) { stopPreparing(); return; }
    const isReady = ![...lacking.values()].some((chunks) => chunks.length);
    // Ready: the search at rest goes like one that has nothing to do; the minutes of the view stay.
    if (isReady) { if (state.searching) { clearTimeout(idleTimer); idleTimer = setTimeout(endSearch, limits.idleMilliseconds); } clearTimeout(restTimer); restTimer = setTimeout(() => { if (state.isDone) restWorkers(); }, 3000); return; }
    clearTimeout(idleTimer);
    for (const [key, job] of ahead) {
      let one = searches.get(key); if (one && !one.access && !one.isAskedFor) return;
      if (!one) {
        // The walks to the stops are those of the same place in the direction shown.
        const twin = [...target.keys()].map((other) => searches.get(other)).find((other) => other && other.access && other.job.tile === job.tile); if (!twin) { ahead = new Map(); return; }
        searches.set(key, one = { key, identifier: nextIdentifier++, job, raw: [], packed: [], open: 0, isSearched: false, isBegun: false, access: twin.access, position: twin.position, isHome: twin.isHome, usedAt: performance.now(), isLookedUp: false, isPart: false, isAskedFor: true, isUnasked: true, clears });
        announcePlace(one); const answered = () => { if (target.has(key)) lookedUp(); else goOnQuietly(); }; findKept(one, answered).then(answered); return;
      }
      if (!one.isLookedUp) return;
      if (!one.isBegun && lacking.get(key).length && !state.searching) beginSearch(one, key === [...ahead.keys()].pop());
      else if (one === state.searching) askForTheRest(false);
      const ofRegion = new Map(); for (const chunk of lacking.get(key)) if (hasWalks(chunk) && !chunk.asked.has(key) && isAtHand(one, chunk)) ofRegion.set(chunk.region, [...(ofRegion.get(chunk.region) || []), chunk]);
      for (const [region, chunks] of ofRegion) { if (underWay >= 2 * workers.length) return; underWay += chunks.length; for (const chunk of chunks) chunk.asked.add(key); sendWork(one, region, [...new Set(chunks.map((chunk) => chunk.name))]); }
      if (one === state.searching && !one.hasRestWaiting) return;                                             // one search after the other
    }
  }

  // ---- searches kept from earlier visits (keptsearches.js) ---------------------------------------------------------------
  // Whatever a search depends on is in the two marks: tiles, stations and walks in the one, timetables and change times in the other.
  let kept = null, keptOpening = null, clears = 0;
  // The same place may be asked for again before the first answer (taken out and put back while the storage is slow): every question gets its answer.
  // isPassing: an additional set (Paris and Lyon) could not be loaded. This visit does without what is kept, and leaves it for the next one.
  let keptVersion = "", isPassing = false; const waitingForKept = new Map(), findInStore = (name) => new Promise((resolve) => { if (isPassing) { resolve(null); return; } if (!waitingForKept.has(name)) waitingForKept.set(name, []); waitingForKept.get(name).push(resolve); workers[0].postMessage({ type: "findKept", name, version: keptVersion }); });
  const openKept = () => keptOpening || (keptOpening = loadingRegions().then((regions) => { keptVersion = [index.mark || "", regions ? regions.mark : "", ...(regions && regions.sets || []).map((set) => set.mark), ...tileSets.map((set) => set.mark), index.regions.length, "r" + settings.resultsNumber].join("_"); isPassing = !regions || Boolean(regions.setsLeftOut && regions.setsLeftOut.length); kept = openKeptSearches({ version: keptVersion, megabytes: limits.keptMegabytes, isPassing }); kept.setInUse(namesInUse()); keeper = openKeptPicture(kept); return kept; }));
  // The colours of the last visit (keptpicture.js). picture: what was read, painted where the values are not complete yet, for exactly the
  // view and places it was made of; given up once everything is there.
  let keeper = null, picture = null, pictureTimer = 0, keptAs = "";
  const pictureName = () => (shown.pictureMark && target.size ? [shown.pictureMark, ...(timeIs === "arriving" ? [timeIs] : []), shown.mark, ...[...target].map(([key, job]) => key + "*" + job.weight).sort()].join("\n") : "");
  const readPicture = async () => { await openKept(); if (!isPassing) workers[0].postMessage({ type: "findPicture", version: keptVersion }); };
  function pictureArrived(found) { if (found && !(state.isDone && target.size)) { picture = pictureFrom(found); onChange("tiles"); } }
  const pictureOf = (chunk) => (picture && chunk.geometry && !isUpToDate(chunk) && picture.name === pictureName() ? picture.coloursOf(chunk.region, chunk.name, chunk.geometry.count) : null);
  function keepPictureSoon() {
    if (!target.size || [...target.keys()].some((key) => isExample(searches.get(key)))) return;
    picture = null; clearTimeout(pictureTimer);
    pictureTimer = setTimeout(() => {
      const name = pictureName(); if (!keeper || !name || !state.isDone || !stationNames) return;
      const parts = []; for (const [region, className] of neededChunks()) { const chunk = chunks.get(region)[className]; if (isUpToDate(chunk) && !isWaitingForSteps(chunk) && !parts.some((part) => part.region === region && part.className === className)) parts.push({ region, className, colours: coloursOf(chunk) }); }
      const mark = name + "\n" + parts.map((part) => part.region + part.className).sort().join();
      if (mark !== keptAs) { keptAs = mark; keeper.keep(name, parts); }
    }, 1500);
  }
  const namesInUse = () => [...neededKeys(), ...keptLists.names()];
  // A new place: what was kept of it, or else a search. The store gets 0.8 s; if it answers later, whichever is there first is taken.
  // Places asked for together are worked out together, tile by tile: so their first tiles are complete soon.
  let lookingUp = 0;
  const lookedUp = () => { if (!lookingUp) { look(); searchNext(); onChange("search"); } };
  async function lookUp(one) {
    let isWaitedFor = true; const letGo = () => { if (isWaitedFor) lookingUp--; isWaitedFor = false; lookedUp(); };
    lookingUp++; await findKept(one, letGo); letGo();
  }
  // letGo: a store that is slow, or never answers, holds up nothing any more.
  async function findKept(one, letGo) {
    const goOn = () => { if (one.isLookedUp || searches.get(one.key) !== one) return; one.isLookedUp = true; if (!one.access) askAccess(one); if (target.has(one.key)) prepareSearch(); };
    let timer = 0;
    try {
      await openKept(); timer = setTimeout(() => { goOn(); letGo(); }, 800);
      // A worker reads the storage: on the page's thread every step of it would wait for the map.
      const found = await findInStore(one.key) || (isExample(one) && example.name === one.key ? example : null);
      if (found && found.pieces.length === index.regions.length && found.pieces.every(Boolean) && found.about && found.about.access && searches.get(one.key) === one && !one.isSearched) takeKept(one, found);
      else if (found && found.about && found.about.isPart) { clearTimeout(timer); await takePart(one, found); goOn(); } else goOn();
    } catch (error) { goOn(); }                       // regions that cannot be read are reported by the search
    clearTimeout(timer);
  }
  function takeKept(one, { pieces, about }) {
    if (state.searching === one) { if (search) search.postMessage({ type: "stop", identifier: one.identifier }); state.searching = null; }
    if (one.raw.some(Boolean)) outdate(one, new Set(index.regions.keys()));               // the store was slow, and a search has already handed over its first times
    Object.assign(one, { packed: pieces, raw: [], open: 0, position: about.position, isHome: about.isHome, access: about.access, isLookedUp: true, isBegun: true, isSearched: true, isPacking: true, isKept: true });
    announcePlace(one); stationsReady().catch((error) => fail(error.message || error));
  }
  // The example before the first own place. Its times come ready-made with the site, for the regions around it, in the form of a search kept in part
  // (prototype/make_example.mjs), so it costs no timetables until the map leaves them. The visitor has not chosen it: nothing of it is kept.
  // bringExample resolves to true when the file is here and was made for the timetables and tiles of this page.
  let example = null; const isExample = (one) => { const job = one && target.get(one.key); return Boolean(job && job.isExample); };
  async function bringExample(name) {
    if (!index.example) return false;
    const [bytes] = await Promise.all([fetchDataFile(folder + index.example), openKept()]), found = await splitPieces(bytes);
    if (!found || isPassing || found.about.version !== keptVersion || found.about.name !== name) return false;
    example = { ...found, name }; return true;
  }
  // What was kept cannot be read any more: the place is searched as if nothing had been kept. Under a new number, so that nothing of the former is taken for it.
  function searchAnew(one) {
    if (!one || !one.isKept) { if (one) fail("The times of a place are missing"); return; }
    replaceSearch(one);
  }
  function replaceSearch(one) {
    const keys = [...target.keys()].filter((key) => key !== one.key && beforeSearch(searches.get(key)) === one), isStillNeeded = isNeeded(one.key); dropSearch(one); state.isDone = false; if (!isStillNeeded) return;
    for (const key of keys) for (const chunk of everyChunk()) { forgetWork(chunk, key); if (chunk.asked.has(key)) chunk.outdated.add(key); }
    const next = { key: one.key, identifier: nextIdentifier++, job: one.job, raw: [], packed: [], open: 0, isSearched: false, isBegun: false, access: null, position: null, usedAt: one.usedAt, isLookedUp: true, isAskedFor: true, clears };
    searches.set(one.key, next); askAccess(next); if (!isLong()) prepareSearch(); look(); searchNext();
  }
  // On a phone a little later: writing takes copies of its own, and the browser needs about a second to give the memory of the raw times back.
  function keepSearch(one) { if (kept && one.clears === clears && !isExample(one)) kept.keep(one.key, one.packed, { position: one.position, isHome: one.isHome, access: one.access }); }
  // A search at rest (isMetered) is kept as far as it went, marked as a part: one piece per search region, null for those not searched. A later
  // visit begins with these; the search for the others takes them for final. The whole search, once there is one, takes the place of the part.
  async function keepPart(one) {
    if (!kept || one.isSearched || one.clears !== clears || isExample(one)) return;
    const parts = one.keptParts || (one.keptParts = []), mine = one.savesPart = (one.savesPart || 0) + 1, isStill = () => one.savesPart === mine && !one.isSearched && one.clears === clears;
    for (const [part, times] of one.raw.entries()) if (times && !(parts[part] && parts[part].of === times)) {
      const piece = await askForPacked(one, part, times);
      if (!isStill() || one.raw[part] !== times) return; parts[part] = { of: times, piece };
    }
    const pieces = Array.from({ length: one.raw.length }, (nothing, part) => (parts[part] ? parts[part].piece : null));
    if (isStill()) kept.keep(one.key, pieces, { isPart: true, position: one.position, isHome: one.isHome, access: one.access });
  }
  // The workers pack and unpack them, in the form of the other pieces, so that the page's thread is not held up. Answers by place and search region.
  const waitingForPart = new Map(), askPart = (one, part, message, buffers) => new Promise((resolve) => { const name = one.identifier + "/" + part; waitingForPart.set(name, resolve); workers[part % workers.length].postMessage({ place: one.identifier, region: part, isPart: true, ...message }, buffers); });
  const askForPacked = (one, part, times) => { const bytes = times.bytes.slice(), numbers = times.counts.reduce((sum, count) => sum + 2 * (count + (count & 1)), 0); return askPart(one, part, { type: "pack", stations: times.counts.length, numbers, bytes }, [bytes.buffer]).then((answer) => answer.bytes); };
  const askForUnpacked = (one, part, packed) => askPart(one, part, { type: "unpackPart", packed });
  const partArrived = (data) => { const name = data.place + "/" + data.region, resolve = waitingForPart.get(name); waitingForPart.delete(name); if (resolve) resolve(data); };
  async function takePart(one, { pieces, about }) {
    await stationsReady(); const raw = [], parts = [];
    for (const [part, piece] of pieces.entries()) if (piece) {
      const { counts, bytes, starts } = await askForUnpacked(one, part, piece); if (!counts) continue;      // cannot be read any more: searched like the others
      parts[part] = { of: raw[part] = { counts, bytes, starts, isKept: true }, piece };
    }
    if (searches.get(one.key) !== one || one.isSearched) return;
    if (one.isLookedUp) { for (const [part, times] of raw.entries()) if (times && !one.raw[part]) one.raw[part] = times; return; }      // the store was slow and a search is under way: these are final already
    Object.assign(one, { raw, keptParts: parts, isPart: true, isLookedUp: true, position: about.position, isHome: about.isHome, access: about.access }); announcePlace(one);
  }
  const announcePlace = (one) => workers.forEach((worker, number) => worker.postMessage({ type: "place", place: one.identifier, position: one.position, access: one.access, direction: one.job.direction, isHome: one.isHome, worksOutWalks: number === one.identifier % workers.length }));

  // Only once the sets are known: a worker would wait for them, and everything behind it too.
  function askAccess(one) { const region = regionOf(one.job.tile); loadingRegions().then(() => workerFor(region).postMessage({ type: "accessOf", place: one.identifier, region, candidates: [[positionOf(one.job.tile), isSmallTile(one.job.tile) ? 9 : 8]] })).catch((error) => fail(error.message || error)); }
  async function accessArrived({ place, found }) {
    const one = byIdentifier(place); if (!one || one.isKept) return;
    if (!found) { fail("There is no tile at " + one.job.name); return; }
    await stationsReady(); if (one.isKept) return;
    Object.assign(one, { access: found, position: found.position, isHome: found.isHome }); announcePlace(one);
    searchNext(); aside.step(); listWeek.step(); spotTrips.step();
  }

  // A long list: what is kept of it is taken; places and the search are only needed for the rest.
  const keptLists = createKeptLists({
    workers, isPhone, searches, target: () => target, neededChunks: () => neededChunks(), heldChunks: () => [...everyChunk()].filter(({ name }) => name !== "s").map(({ region, name }) => [region, name]), look: () => look(), stop: () => lists.stop(), onChange, checkDone: () => checkDone(), isDone: () => state.isDone, clears: () => clears, store: () => kept, onNamed: () => { if (kept) kept.setInUse(namesInUse()); },
    chunkAt: (region, name) => { const held = chunks.get(region); return held && held[name] || null; }, hasSums: (chunk) => hasSums(chunk), find: async (name) => { await openKept(); return findInStore(name); },
    takeAccess(one, { access, position, isHome }) { Object.assign(one, { access, position, isHome }); announcePlace(one); },
    putSums(chunk, sums, places) { const own = new Map(places.map((one) => [one.key, one])); chunk.sums = createAccumulator(sums.length / HOURS); chunk.sums.addList([sums], [...target].map(([key, job]) => ({ ...own.get(key), job, weight: job.weight }))); chunk.placesMark = [...target].map(([key, job]) => key + "*" + job.weight).join("\n"); chunk.minutes.clear(); chunk.asked.clear(); chunk.times = null; chunk.valuesFor = ""; },
  });
  function lookAtList() {
    if (keptLists.isWaiting()) return;
    if (!keptLists.look(watchedTiles.length > 0 || lacksTowns() || Boolean(rowsLacking()))) { lists.look(); return; }
    const lacking = [...target.keys()].map((key) => searches.get(key)).filter((one) => !one.access);
    for (const one of lacking) if (!one.isAccessAsked) { one.isAccessAsked = true; askAccess(one); }
    const [first] = target.values(); if (searchFor !== viewOf(first)) searchWorkerFor(first).catch((error) => fail(error.message || error));
    lists.look();
  }

  const lists = createListMap({
    isComing: (region, name) => keptLists.isComing(region, name), isFront: () => isFront(), isByPassAlone: () => isByPassAlone(), isGood: (chunk) => isGood(chunk), hasAllAtHand: (chunk) => hasAllAtHand(chunk), isBusy: () => Boolean(state.searching), // On a phone the helpers of the search have grown with all places at once: new, small ones do the quiet part.
    placesPerJob: () => (isPhone && !isLong() ? (target.size === 3 ? 3 : settings.placesPerJobOnPhones) : 0),
    onEnd: () => setTimeout(() => { if (!isFront()) return; if (isPhone && search && isComplete()) search.postMessage({ type: "rest" }); searchNext(); }, 0),
    workers, searches, searchWorkerFor, stationsReady, placeOf, neededChunks: () => neededChunks(), laterChunks: () => townChunks(), rowsLacking: () => rowsLacking(), takeRows: (found) => takeRows(found), rowsOf: (region) => rowsOf(region), onChange: (what) => { onChange(what); if (what === "search") setTimeout(() => { listWeek.step(); spotTrips.step(); }); }, fail, checkDone: () => (isNarrowed && !placesFirst() ? look() : checkDone()), target: () => target, watchedTiles: () => watchedTiles, restMilliseconds: isPhone ? 500 : 8000,
    chunkAt: (region, name) => { const held = chunks.get(region); return held && held[name] || null; }, isNeeded: (region, name) => { if (name === "s") return isTownsOpen; for (const [one, other] of neededChunks()) if (one === region && other === name) return true; return false; },
    workerNumberFor: (region) => { workerFor(region); return chunks.get(region).worker; }, accessFor,
  });
  // ---- what is in view ----------------------------------------------------------------------------------------------
  let box = null, level = 7, wantedRegions = [], heading = null;               // heading: the view a flight under way will end in
  const liesIn = (region, bounds) => { const { box: [south, west, north, east], tiles: count } = index.regions[region]; return Boolean(count) && south <= bounds.north && north >= bounds.south && west <= bounds.east && east >= bounds.west; };
  function regionsIn(bounds, around = bounds) {           // the nearest to the middle of around first
    const middle = [(around.south + around.north) / 2, (around.west + around.east) / 2], found = [];
    for (let number = 0; number < index.regions.length; number++) if (liesIn(number, bounds)) found.push(number);
    const distance = (number) => (index.regions[number].middle[0] - middle[0]) ** 2 + ((index.regions[number].middle[1] - middle[1]) * 0.6) ** 2;
    // With a single place the region around it comes before all others: it is the one the visitor has just asked about.
    const [only] = target.size === 1 ? target.values() : [], rank = (number) => (only && number === regionOf(only.tile) ? 0 : 1);
    return found.sort((one, other) => rank(one) - rank(other) || distance(one) - distance(other));
  }
  // Every chunk that is needed now: those in view, coarse before fine and the middle before the edge, then those of the watched tiles.
  // After the coarsest class a region comes whole: working out its other classes together costs little more than one of them.
  function* neededChunks() {
    const [coarsest, ...finer] = classesOfLevel(level);
    for (const region of wantedRegions) if (index.regions[region][coarsest]) yield [region, coarsest];
    for (const region of wantedRegions) for (const name of finer) if (index.regions[region][name]) yield [region, name];
    for (const tile of watchedTiles) if (tile >= 0 && shapeAt(regionOf(tile))) yield [regionOf(tile), classOf(tile)];
    if (!isLong()) for (const tile of timedTiles) if (shapeAt(regionOf(tile))) yield [regionOf(tile), classOf(tile)];
    if (isLong() && !lead) yield* chunksForBest();
  }
  // The same, a region with all its classes at once: only when nothing in view waits for its colours.
  function* regionsWhole() { const regions = new Map(); for (const [region, name] of allChunks()) { if (!regions.has(region)) regions.set(region, new Set()); regions.get(region).add(name); } for (const [region, names] of regions) for (const name of names) yield [region, name]; }
  // The times of the single places for what is in view: a region with all its classes and one place are one job. Each worker has only so many, because whatever
  // the visitor does next waits for them. Returns whether nothing was left out.
  function askHours(most, onlyRegion = null) {
    const underWay = new Set(), regions = new Map(), jobsOf = workers.map(() => 0); let isLeft = false;
    const isNew = (region, key) => { const name = region + "/" + key; if (underWay.has(name)) return false; underWay.add(name); return true; };
    for (const chunk of everyChunk()) for (const key of chunk.asked) if (isNew(chunk.region, key)) jobsOf[chunks.get(chunk.region).worker]++;
    if (pointedTile >= 0) regions.set(regionOf(pointedTile), []);                                 // under the mouse first
    for (const [region, name] of regionsWhole()) { if (onlyRegion !== null && region !== onlyRegion) continue; if (!regions.has(region)) regions.set(region, []); regions.get(region).push(name); }
    for (const [region, names] of regions) if (names.length) for (const key of target.keys()) {
      workerFor(region); const { worker } = chunks.get(region); if (isLeft && jobsOf.every((jobs) => jobs >= most)) return false;
      const one = searches.get(key), lacking = names.map((name) => chunkOf(region, name)).filter((chunk) => hasWalks(chunk) && !chunk.minutes.has(key) && !chunk.asked.has(key) && !(isPhone && hasOnlyValues(chunk) && !isWatched(chunk)) && isAtHand(one, chunk));
      if (!lacking.length) continue;
      if (jobsOf[worker] >= most) { isLeft = true; continue; }
      if (isNew(region, key)) jobsOf[worker]++; for (const chunk of lacking) chunk.asked.add(key); sendWork(one, region, lacking.map(({ name }) => name));
    }
    return !isLeft;
  }
  // Few at a time: all of Europe keeps the workers of a phone busy for ten seconds, and a place chosen meanwhile would have to wait. The next look asks for the next.
  let outlinesOpen = 0;
  function askOutline(chunk) { if (chunk.geometry || chunk.isOutlineAsked || !isSlowLine() || outlinesOpen >= workers.length) return; chunk.isOutlineAsked = true; outlinesOpen++; workerFor(chunk.region).postMessage({ type: "outline", region: chunk.region, classes: [chunk.name] }); }
  // ---- the shortest time anywhere -----------------------------------------------------------------------------------------
  // seekBest(box): the shortest value of all tiles in this box, wherever the map is: first the coarsest tiles of all its regions, then
  // every tile of the few regions that are shortest there. best(): that value, or null until it is known; then it stays the same until
  // the places, hours or view change. What a region had is written down, so that its tiles can go again when memory is short.
  let bestBox = null, bestFound = { mark: "", smallest: new Map(), stage: 0 };
  function missingForBest() {                                // the chunks still to be looked at; [] when the best is known
    if (!bestBox || !target.size) return [];
    const mark = [viewName, timeIs, shown.mark, markOfTarget(), Object.values(bestBox).join()].join("\n"); if (bestFound.mark !== mark) bestFound = { mark, smallest: new Map(), stage: 0 };
    const { smallest } = bestFound, regions = regionsIn(bestBox).filter((region) => index.regions[region].a);
    const lacks = (list) => list.filter(([region, name]) => {
      if (smallest.has(region + name)) return false;
      const held = chunks.get(region), chunk = held && held[name]; if (!isUpToDate(chunk) || !valuesOf(chunk)) return true;
      smallest.set(region + name, chunk.smallest); return false;
    });
    const coarse = lacks(regions.map((region) => [region, "a"])); if (coarse.length) return coarse;
    const nearBest = regions.sort((one, other) => smallest.get(one + "a") - smallest.get(other + "a")).slice(0, settings.regionsLookedAtForBest);
    const fine = lacks(nearBest.flatMap((region) => ["b", "c"].filter((name) => index.regions[region][name]).map((name) => [region, name]))), stage = fine.length ? 1 : 2;
    if (stage > bestFound.stage) { bestFound.stage = stage; setTimeout(() => { if (stage === 2) onChange("values"); else if (isLong()) look(); else goOnQuietly(); }, 0); }
    return fine;
  }
  function* chunksForBest() { yield* missingForBest(); }
  function seekBest(next) { if (JSON.stringify(next) === JSON.stringify(bestBox)) return; bestBox = next; if (!next) return; if (isLong()) { state.isDone = false; look(); } else goOnQuietly(); }
  function best() { return !bestBox || !target.size || missingForBest().length ? null : Math.min(...bestFound.smallest.values()); }
  // The one place with the longest trip in every tile within so many minutes of the best around the places: its key, or null when it is not always the same, not by lead minutes,
  // or when anything needed to know that is not in memory. Nothing is calculated or asked for because of it. Every region has to be there with its first tiles at least.
  function longestNearBest(box, minutes, lead, parts) {
    if (!target.size || isLong()) return null;
    const known = [];
    for (const region of regionsIn(box).filter((region) => index.regions[region].a)) for (const name of ["a", "b", "c"]) {
      const chunk = (chunks.get(region) || {})[name], isKnown = Boolean(chunk && chunk.geometry && hasSums(chunk) && [...target.keys()].every((key) => chunk.minutes.has(key)));
      if (isKnown) known.push(chunk); else if (name === "a") return null;
    }
    const limit = Math.min(...known.map((chunk) => (valuesOf(chunk), chunk.smallest))) + minutes; if (!(limit < Infinity)) return null;
    let found = null;
    for (const chunk of known) if (chunk.smallest <= limit) {
      const values = valuesOf(chunk), times = timesOf(chunk, parts);
      for (let at = 0; at < values.length; at++) if (values[at] <= limit) {
        let longest = null, most = -1, second = -1;
        for (const key of target.keys()) { const time = times.at(key, at, parts); if (time !== time) return null; if (time > most) { second = most; most = time; longest = key; } else if (time > second) second = time; }
        if (most - second < lead || found !== null && longest !== found) return null;
        found = longest;
      }
    }
    return found;
  }
  // The part of the ground within a box whose tiles take from so many minutes to less than so many (to: 0, no limit), 0 to 1; null until all of the view are there.
  function shareBetween(bounds, { from, to }) {
    if (!target.size || !isComplete()) return null;
    const top = mercatorHeight(bounds.north), bottom = mercatorHeight(bounds.south); let all = 0, between = 0;
    for (const region of regionsIn(bounds)) for (const name of classesOfLevel(level)) {
      const held = chunks.get(region), chunk = held && held[name], values = chunk && isUpToDate(chunk) ? valuesOf(chunk) : null; if (!values) continue;
      if (isWaitingForSteps(chunk)) return null;
      const { drawn: middles, small } = chunk.geometry, own = middles[level], out = shown.places || shown.residents || shown.towns || shown.near ? sieve(chunk, sievePlaces(chunk, new Uint8Array(values.length), 1), 1, 0) : null;
      for (let tile = 0; tile < values.length; tile++) {
        const longitude = own.longitudeE7[tile] / 1e7; if (longitude < bounds.west || longitude > bounds.east) continue;
        const height = own.heights ? own.heights[tile] : mercatorHeight(own.latitudeE7[tile] / 1e7); if (height < bottom || height > top) continue;
        const size = level === 9 && small[tile] ? 1 / 7 : 1; all += size; if (values[tile] >= from && values[tile] < (to || Infinity) && !(out && out[tile])) between += size;
      }
    }
    return all ? between / all : null;
  }
  // Every inhabited tile of the visible part of the map that is there (mapinwords.js): visit(latitude, longitude, residents, minutes); NaN without a connection.
  function eachInView(visit) {
    const { west, east, south, north } = mapView.box(0), top = mercatorHeight(north), bottom = mercatorHeight(south);
    for (const region of regionsIn({ west, east, south, north })) for (const name of classesOfLevel(level)) {
      const held = chunks.get(region), chunk = held && held[name], values = chunk && isUpToDate(chunk) ? valuesOf(chunk) : null; if (!values) continue;
      const { population, drawn: middles } = chunk.geometry, own = middles[level];
      for (let tile = 0; tile < values.length; tile++) {
        const longitude = own.longitudeE7[tile] / 1e7; if (!population[tile] || longitude < west || longitude > east) continue;
        const height = own.heights ? own.heights[tile] : mercatorHeight(own.latitudeE7[tile] / 1e7); if (height < bottom || height > top) continue;
        visit(Math.atan(Math.sinh(height)) * 180 / Math.PI, longitude, population[tile], values[tile]);
      }
    }
  }

  // The shortest value of the tiles drawn within a box, once all of the view are there (else null); Infinity: none has a value.
  function shortestIn(bounds) {
    if (!target.size || !isComplete()) return null;
    const top = mercatorHeight(bounds.north), bottom = mercatorHeight(bounds.south); let shortest = Infinity;
    for (const region of regionsIn(bounds)) for (const name of classesOfLevel(level)) {
      const held = chunks.get(region), chunk = held && held[name], values = chunk && isUpToDate(chunk) ? valuesOf(chunk) : null; if (!values) continue;
      const own = chunk.geometry.drawn[level];
      for (let tile = 0; tile < values.length; tile++) if (values[tile] < shortest) {
        const longitude = own.longitudeE7[tile] / 1e7, height = own.heights ? own.heights[tile] : mercatorHeight(own.latitudeE7[tile] / 1e7);
        if (longitude >= bounds.west && longitude <= bounds.east && height >= bottom && height <= top) shortest = values[tile];
      }
    }
    return shortest;
  }
  let isHeld = Boolean(mayBegin);
  if (mayBegin) mayBegin.then(() => { isHeld = false; const [first] = regionsIn(mapView.box(0)); if (first !== undefined) loadShape(first); look(); });       // the first of these files tells the speed of the line
  function look() {
    if (!workers.length || lookingUp || isHeld && !target.size) return;
    if (lead) ({ box, level } = lead); else { box = mapView.box(settings.paintedMarginShare, heading); level = levelOfZoom(heading ? heading.zoom : mapView.map.getZoom()); }
    wantedRegions = regionsIn(box, lead ? lead.view : box);
    const now = performance.now();
    if (isLong()) {
      for (const [region, name] of allChunks()) { const chunk = chunkOf(region, name); chunk.seenAt = now; if (name !== "s") { chunk.wasInView = true; if (needsShapes()) loadShape(region); } askOutline(chunk); if (!hasWalks(chunk) && !chunk.isAsked) { chunk.isAsked = true; workerFor(region).postMessage({ type: "load", region, classes: [name] }); } }
      lookAtList(); forgetFarChunks(now); checkDone(); return;
    }
    if (isFront()) lookInFront(); preferView();
    // While the map moves only a few regions are under way at a time, so that the workers always do what is needed now, not what was on the screen a second ago.
    if (state.searching && partOfStation && !isPreparing()) askForTheRest(false);
    else if (partOfStation && neededKeys().some((key) => { const one = searches.get(key); return one && (one.isPart || isMetered()) && !one.isBegun && !isEnough(one); })) searchNext();
    const first = placesFirst(), hasTownsApart = !lead && !first && !goesBySteps() && isByPassAlone(); isNarrowed = Boolean(first); if (isNarrowed) isInPortions = true; askFor(first ? [...neededChunks()].filter(([region]) => first.has(region)) : lead || hasTownsApart ? neededChunks() : allChunks(), now, lead ? 5 * workers.length : goesBySteps() ? 12 * workers.length : Infinity); if (hasTownsApart && isComplete()) askFor(townChunks(), now, settings.townsAtOnce * workers.length);       // many places: all towns of the map at once took over 4 GB
    if (isSlowLine() && wantedRegions.length) readyForPlaces();
    if (goesBySteps()) for (const [region, name] of allChunks()) chunkOf(region, name).seenAt = now;      // what still waits for its portion is needed too
    forgetFarChunks(now); checkDone();
  }
  // The page's own list of a region's tiles is for naming a tile. A phone has no pointer: far out it waits for the tap, which asks for its list (tiles.bring).
  const needsShapes = () => !isPhone || classesOfLevel(level).length > 1;
  const isUnderWay = (chunk) => chunk.asked.size > 0 || (chunk.isAsked && !hasWalks(chunk));
  // Asks the workers for what these chunks lack, in this order, until so many are under way. Returns whether nothing was left out.
  // After a change to "Arrive by" or back all the times are there already. Then the places take turns, a few at a time over the whole view, as each one's copies take memory in every worker.
  // Meanwhile the map shows the average of those that are through, as it does while the searches come in one by one.
  let turnNow = null;
  function placesInTurn(wanted) {
    if (!goesBySteps() || target.size <= settings.placesInTurn) return null;
    return new Set([...target.keys()].filter((key) => { const one = searches.get(key); return wanted.some(([region, name]) => { const chunk = chunkOf(region, name); return chunk.asked.has(key) || needsMinutes(chunk, key) && isReadyFor(one, chunk) && (!hasOnlyValues(chunk) || isWatched(chunk)); }); }).slice(0, settings.placesInTurn));
  }
  function askFor(wanted, now, most, isQuiet, withHours) {      // withHours: also for chunks that have only their values
    if (!isQuiet && !withHours) wanted = [...wanted]; const inTurn = isQuiet || withHours ? null : turnNow = placesInTurn(wanted);
    const inFront = isFront(); let underWay = 0, files = null, group = null;                      // group: the work of one region that is sent together: key -> classes
    if (most < Infinity) for (const chunk of everyChunk()) if (isUnderWay(chunk)) underWay++;
    const sendGroup = () => { if (group) for (const [key, classes] of group.classesOf) sendWork(searches.get(key), group.region, classes, { type: "work", timeIs }); group = null; };
    for (const [region, name] of wanted) {
      if (group && (group.region !== region || !withHours && group.isCoarsest !== (name === "a"))) sendGroup();
      const chunk = chunkOf(region, name); chunk.seenAt = now; if (!isQuiet && name !== "s") { if (!lead) chunk.wasInView = true; if (needsShapes() && !lead) loadShape(region); }
      if ((!withHours || isPhone) && hasOnlyValues(chunk) && !isWatched(chunk)) continue;
      const wasUnderWay = isUnderWay(chunk); if (!wasUnderWay && underWay >= most && !(withHours && group && group.region === region)) { if (isUpToDate(chunk)) continue; sendGroup(); return false; }
      askOutline(chunk);
      const byPass = inFront && !hasAllAtHand(chunk), needsHours = withHours || isWatched(chunk);
      if (!hasWalks(chunk) && !chunk.isAsked && (byPass || !([...target.keys()].some((key) => isReadyFor(searches.get(key), chunk)))) && mayLoad(region, name, isQuiet, files || (files = filesUnderWay()))) { chunk.isAsked = true; files.add(index.regions[region][name]); workerFor(region).postMessage({ type: "load", region, classes: [name] }); }
      for (const key of target.keys()) {
        const one = searches.get(key); if (inTurn && !inTurn.has(key) || chunk.asked.has(key) || !needsMinutes(chunk, key) && !(needsHours && !chunk.minutes.has(key)) || !isReadyFor(one, chunk)) continue;
        if (byPass && (chunk.asked.size || chunk.sums || chunk.values)) break;         // before the pass only one place gives the first colours
        chunk.asked.add(key);
        if (!group) group = { region, isCoarsest: name === "a", classesOf: new Map() };
        if (group.classesOf.has(key)) group.classesOf.get(key).push(name); else group.classesOf.set(key, [name]);
      }
      if (!wasUnderWay && isUnderWay(chunk)) underWay++;
      bringUpToDate(chunk);
    }
    sendGroup(); return true;
  }
  // ---- ahead of the hand ------------------------------------------------------------------------------------------------
  // While the map is dragged or zoomed, the last tenth of a second says where it is going. What will be there is asked for and painted
  // before it comes into view. lead: { view, box, level } while the map moves and no flight is under way.
  let track = [], lead = null, leadAt = 0;
  // The edges of the view in so many milliseconds, each at most mostShare of the view away from where it is now.
  function viewIn(milliseconds, mostShare) {
    const last = track[track.length - 1], first = track[0], { view } = last, passed = last.at - first.at;
    if (passed < 8) return view;
    const width = view.east - view.west, height = view.north - view.south, ahead = (edge, size) => view[edge] + Math.max(-mostShare * size, Math.min(mostShare * size, (view[edge] - first.view[edge]) / passed * milliseconds));
    return { west: ahead("west", width), east: ahead("east", width), south: Math.max(-85, ahead("south", height)), north: Math.min(85, ahead("north", height)) };
  }
  const around = (one, other) => ({ west: Math.min(one.west, other.west), east: Math.max(one.east, other.east), south: Math.min(one.south, other.south), north: Math.max(one.north, other.north) });
  const contains = (outer, inner) => inner.west >= outer.west && inner.east <= outer.east && inner.south >= outer.south && inner.north <= outer.north;
  // A map that is held but not moved, or whose mouse button was let go outside the window, says no end: after three seconds without a change it counts as at rest.
  let stillTimer = 0;
  function moving() {
    clearTimeout(stillTimer); stillTimer = setTimeout(() => { if (track.length) moved(); }, 3000);
    const now = performance.now(); track.push({ at: now, view: mapView.box(0), zoom: mapView.map.getZoom() });
    while (track.length > 2 && now - track[1].at > 100) track.shift();
    if (heading || isLong() || now - leadAt < 80) return;
    leadAt = now;
    const { view, zoom } = track[track.length - 1], zoomAhead = zoom + (zoom - track[0].zoom) / Math.max(8, now - track[0].at) * 400;
    lead = { view, box: around(mapView.box(0.1), viewIn(600, 1)), level: levelOfZoom(Math.max(zoom - 1.5, Math.min(zoom, zoomAhead))) };
    look();
  }
  // The box to paint while the map moves: larger than at rest and pushed ahead, with the proportions of the view.
  function boxAhead() {
    const { view } = track[track.length - 1], next = viewIn(500, 0.4), width = view.east - view.west, height = view.north - view.south, growth = Math.max(0, (next.east - next.west) / width - 1);
    const half = 0.5 + 0.3 + growth / 2, east = ((next.east + next.west) - (view.east + view.west)) / 2, north = ((next.north + next.south) - (view.north + view.south)) / 2, limit = (shift, size) => Math.max(-0.28 * size, Math.min(0.28 * size, shift));
    const middle = [(view.east + view.west) / 2 + limit(east, width), (view.north + view.south) / 2 + limit(north, height)];
    return { west: middle[0] - half * width, east: middle[0] + half * width, south: Math.max(-85, middle[1] - half * height), north: Math.min(85, middle[1] + half * height) };
  }
  // ---- quietly around the view --------------------------------------------------------------------------------------------
  // Once everything in view is there: the surroundings as fine as the view, then the coarsest tiles of all regions, the nearest first, as
  // far as the memory set aside for it goes. So a drag or a zoom out finds colours that are only made finer. Nothing is painted for it.
  let quietTimer = 0;
  function* quietChunks() {
    const ring = regionsIn(mapView.box(isPhone ? 0.6 : 0.75)), classes = classesOfLevel(level);
    for (const name of classes) for (const region of ring) if (index.regions[region][name]) yield [region, name];
    if (!target.size || (navigator.connection && navigator.connection.saveData)) return;
    for (const region of regionsIn({ west: -180, east: 180, south: -90, north: 90 }, box)) if (index.regions[region].a) yield [region, "a"];
  }
  function goOnQuietly() {
    if (quietTimer) return;
    quietTimer = setTimeout(() => {
      quietTimer = 0;
      if (lead) { look(); return; }
      if (!state.isDone || heading || isLong() || state.failure || state.searching && !isPreparing() || state.waitingSearches) return;
      const isSaving = isMetered(); let bytes = 0; for (const chunk of everyChunk()) if (chunk.geometry && chunk.name === "a") bytes += bytesOf(chunk);
      const now = performance.now(), most = 2 * workers.length;
      // With a pointer every tile in view tells the times of all places: those that came back with only their values get them again.
      // On a phone only what has its sums: after a pass over all places the single ones follow, as they are there after one search each.
      if (isSaving) { if (target.size) askHours(3); return; }                                          // nothing more is downloaded
      if (target.size && !(askHours(3) && askFor(regionsWhole(), now, most, false, true))) return;
      const lacking = missingForBest(); if (lacking.length) askFor(lacking, now - 1, most, true);
      else if (bytes < limits.quietMegabytes * 1e6) askFor(quietChunks(), now - 1, most, true);
      for (const [region, name] of allChunks()) chunkOf(region, name).seenAt = now;                 // the surroundings, asked for a moment "earlier", are made small first
      forgetFarChunks(now - 0.5); goOnAhead();
    }, lead ? 0 : 30);
  }
  // moved: the visitor has moved the map; the time until everything is there counts from here.
  function moved() { heading = lead = null; track = []; state.marks.movedAt = performance.now(); state.isDone = false; look(); }
  // headsFor: a flight begins; what its end needs is asked for at once, not after landing.
  function headsFor(view) { heading = view; lead = null; state.isDone = false; look(); }
  const needsMinutes = (chunk, key) => !chunk.minutes.has(key) && !(!needsTimesOf(key) && chunk.sums && chunk.sums.weightOf(key) === target.get(key).weight);
  // Brings the sums of a chunk in line with the places that count, as soon as all those are there whose search has reached this region.
  // Returns whether anything changed.
  function bringUpToDate(chunk) {
    if (!chunk.geometry || !target.size) return false;
    const isByPass = isFront() && !hasAllAtHand(chunk); if (isByPass && chunk.sums && !(isByPassAlone() && [...target.keys()].every((key) => chunk.minutes.has(key)))) return false;
    const ready = [...target].filter(([key]) => (isByPass ? chunk.minutes.has(key) : !needsMinutes(chunk, key) || isReadyFor(searches.get(key), chunk) && (!turnNow || turnNow.has(key) || chunk.asked.has(key))));
    if (!ready.length || ready.some(([key]) => needsMinutes(chunk, key))) return false;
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
  // Out of view a chunk keeps its values and lets go of the hours behind them (makeSmall). They hold for the same places, weights and hours.
  const markOfTarget = () => [...target].map(([key, job]) => key + "*" + job.weight).join("\n");
  let wantsTimes = false;
  const hasOnlyValues = (chunk) => Boolean(!wantsTimes && !chunk.sums && chunk.values && chunk.geometry && target.size && chunk.valuesFor === shown.mark + "\n" + markOfTarget() && (!shown.places || hasOneTimes(chunk)));
  const hasOneTimes = (chunk) => Boolean(chunk.one) && chunk.one.mark === String(JSON.stringify(shown.places.parts)) && [...target.keys()].every((key) => chunk.one.of.has(key));
  const isWatched = (chunk) => watchedTiles.some((tile) => tile >= 0 && regionOf(tile) === chunk.region && shapeAt(chunk.region) && classOf(tile) === chunk.name);
  // Asked for every chunk many times in one picture; with 49 places the answer took longer than the picture. It holds as long as the sums and the wanted places are the same.
  function hasSums(chunk) {
    const { sums } = chunk; if (!sums || sums.placeCount !== target.size) return false;
    const last = chunk.sumsAsked; if (last && last.target === target && last.sums === sums && last.version === sums.version) return last.answer;
    const answer = [...target].every(([key, job]) => sums.weightOf(key) === job.weight); chunk.sumsAsked = { target, sums, version: sums.version, answer }; return answer;
  }
  // "Longest trip" needs the times of every place, the slider of a place those of that place; after a pass there are only the sums.
  const limitedKeys = () => shown.limitedKeys || [], needsTimesOf = (key) => Boolean(shown.needsEachPlace) || limitedKeys().includes(key);
  const lacksTimes = (chunk) => !isLong() && Boolean(chunk.sums) && chunk.sums.keys().some((key) => needsTimesOf(key) && !chunk.minutes.has(key));
  const isGood = (chunk) => hasOnlyValues(chunk) && !isWatched(chunk) || hasSums(chunk) && !lacksTimes(chunk);
  const isUpToDate = (chunk) => Boolean(chunk && chunk.geometry && (!target.size || isGood(chunk)));
  function isComplete() { for (const [region, name] of neededChunks()) { const held = chunks.get(region); if (!isUpToDate(held && held[name])) return false; } return true; }
  // After a pass the view stands before each place's own times are there; they follow quietly, and onChange("times") says when.
  let isWaitingForTimes = false;
  function timesComing() { return (isWaitingForTimes = target.size > 1 && !isLong() && [...neededChunks()].some(([region, name]) => { const held = chunks.get(region), chunk = held && held[name]; return Boolean(chunk && chunk.sums) && [...target.keys()].some((key) => !chunk.minutes.has(key)); })); }
  let restTimer = 0;
  function checkDone() { if (lead || state.isDone || !isComplete()) return; state.isDone = true; isTurning = isInPortions = false; restartsInARow = 0; if (!isMetered() && !isPreparing()) askForTheRest(true); if (isFront()) setTimeout(searchNext, 0); state.marks.settled.push(performance.now() - state.marks.movedAt); if (state.marks.settled.length > 100) state.marks.settled.shift(); packWhenQuiet(); keptLists.done(); onChange("done"); aside.step(); listWeek.step(); spotTrips.step(); keepPictureSoon(); readyForPlaces(); goOnQuietly(); restSoon(); }
  // Not while the towns are still being worked out.
  function restSoon() { clearTimeout(restTimer); restTimer = setTimeout(() => { if (state.isDone) { if (lacksTowns()) restSoon(); else restWorkers(); } }, 3000); }
  // What is out of view is made small when much is held, the oldest first, and goes only when even that is too much. The times at the
  // stations stay, so coming back needs no search. bytesOf: of the tiles and values; hoursOf: of the hours of every place behind them.
  const bytesOf = (chunk) => (chunk.geometry ? { a: 48, b: 36, c: 24, s: 48 }[chunk.name] * chunk.geometry.count : 0);
  const hoursOf = (chunk) => [...chunk.minutes.values()].reduce((sum, own) => sum + own.byteLength, 0) + (chunk.sums && (chunk.sums.placeCount > 1 || isLong()) ? 96 * chunk.sums.tileCount : 0);
  // About 24 bytes a tile instead of 90 with one place and 250 with three. Returns whether it could be done.
  // "Who travels longer?" and the times chosen for single places: of every place one time a tile stays (in 1/40 minute), for the hours that count then.
  let oneTimeFor = null, markedParts, partsMark = "";
  function noteOneTime(chunk) {
    if (!oneTimeFor || !chunk.minutes.size || target.size < 2 || isLong()) return;
    const times = timesOf(chunk, oneTimeFor); chunk.one = { mark: String(JSON.stringify(oneTimeFor)), of: new Map() };
    for (const key of target.keys()) if (times.has(key, oneTimeFor)) chunk.one.of.set(key, Uint16Array.from({ length: chunk.geometry.count }, (nothing, at) => { const time = times.at(key, at, oneTimeFor); return time === time && time < 1600 ? Math.round(40 * time) : 65535; }));
  }
  function oneTimeAt(chunk, key, at, parts) { const own = chunk.one && chunk.one.of.get(key); if (!own || own[at] === 65535) return NaN; if (parts !== markedParts) { markedParts = parts; partsMark = String(JSON.stringify(parts)); } return chunk.one.mark === partsMark ? own[at] / 40 : NaN; }
  function makeSmall(chunk) {
    if (wantsTimes || isLong() || !isUpToDate(chunk) || !valuesOf(chunk) || chunk.asked.size) return false;
    if (chunk.sums) { if (chunk.sums.release) chunk.sums.release(); chunk.sums = null; }
    noteOneTime(chunk); release(...chunk.minutes.values()); chunk.minutes.clear(); chunk.times = null; chunk.geometry.corners = null;
    workers[chunks.get(chunk.region).worker].postMessage({ type: "drop", region: chunk.region, name: chunk.name, isLong: isLong() });
    return true;
  }
  function releaseChunk({ geometry, minutes, sums, values, colours }) {
    if (sums && sums.release) sums.release();
    release(...minutes.values(), values, colours, ...[geometry, ...Object.values(geometry.drawn)].flatMap((one) => Object.values(one || {}).filter(ArrayBuffer.isView)));
  }
  // The coarsest tiles have a limit of their own, and there the farthest go first: they are the ground that shows wherever the finer ones
  // are not ready, so a spot that had colours does not lose them when one zooms in and moves on.
  function forgetFarChunks(now) {
    let bytes = 0, coarseBytes = 0, hours = 0; const old = [], oldCoarse = [];
    for (const chunk of everyChunk()) {
      if (!chunk.geometry || chunk.name === "s" && isUpToDate(chunk)) continue;                 // the towns of the whole map are small and stay for the way back to their list
      const own = bytesOf(chunk), isOld = chunk.seenAt < now; if (chunk.name === "a") { coarseBytes += own; if (isOld) oldCoarse.push(chunk); } else { bytes += own; if (isOld) old.push(chunk); }
      if (isOld) hours += hoursOf(chunk);
    }
    const letGoOf = (chunk) => { const of = chunks.get(chunk.region); workers[of.worker].postMessage({ type: "drop", region: chunk.region, name: chunk.name, isLong: isLong() }); delete of[chunk.name]; releaseChunk(chunk); };
    old.sort((first, second) => first.seenAt - second.seenAt);
    const gone = new Set();
    if (hours > limits.fullMegabytes * 1e6) for (const chunk of [...old, ...oldCoarse]) {
      if (hours <= limits.fullMegabytes * 1e6) break;
      const own = hoursOf(chunk); if (!own || makeSmall(chunk)) { hours -= own; continue; }
      if (chunk.name === "a" || chunk.asked.size) continue;
      hours -= own; bytes -= bytesOf(chunk); gone.add(chunk); letGoOf(chunk);
    }
    for (const chunk of old) { if (bytes <= limits.megabytes * 1e6) break; if (gone.has(chunk)) continue; bytes -= bytesOf(chunk); letGoOf(chunk); }
    if (coarseBytes > limits.coarseMegabytes * 1e6) {
      const nearestFirst = new Map(regionsIn({ west: -180, east: 180, south: -90, north: 90 }, box).map((region, rank) => [region, rank]));
      oldCoarse.sort((first, second) => nearestFirst.get(second.region) - nearestFirst.get(first.region));
      for (const chunk of oldCoarse) { if (coarseBytes <= limits.coarseMegabytes * 1e6) break; coarseBytes -= bytesOf(chunk); letGoOf(chunk); }
    }
  }

  // ---- values and colours ---------------------------------------------------------------------------------------------
  // How values become colours is the page's business: { mark, shares, longest: { parts } or null, coloursMark, coloursOf(values) }.
  // needsEachPlace: the value is not a sum, so every place's own times have to be there. limitedKeys: the places with a slider that is set; their own times have to be there.
  function setShown(next) {
    const isOther = next.mark !== shown.mark, needsPlaces = Boolean(next.places && !shown.places || (next.limitedKeys || []).some((key) => !limitedKeys().includes(key))); shown = next;
    if (needsPlaces && !isComplete()) { state.isDone = false; setTimeout(() => { look(); searchNext(); }, 0); }
    if (isOther && target.size && !isLong() && !lead && (!isComplete() || lacksTowns())) { state.isDone = false; setTimeout(() => { look(); searchNext(); }, 0); }       // other hours of the day: chunks with only their values need them again
  }
  const timesOf = (chunk, parts) => { if (!chunk.times) chunk.times = createPlaceTimes(settings.noConnectionMinutes); for (const key of chunk.sums ? chunk.sums.keys() : []) if (chunk.minutes.has(key) && !chunk.times.has(key, parts)) chunk.times.put(key, chunk.minutes.get(key), parts); return chunk.times; };
  function valuesOf(chunk) {
    if (shown.places && target.size && !isLong() && (chunk.sums ? lacksTimes(chunk) : !hasOneTimes(chunk))) return null;       // a slider of one place: grey until the times of that place are there
    if (!chunk.sums || !shown.shares || !chunk.sums.placeCount) return chunk.values;
    const mark = shown.mark + "\n" + chunk.placesMark;
    if (chunk.valuesFor === mark) return chunk.values;
    const early = chunk.early && chunk.early.get(mark); if (keepsHours && chunk.values && chunk.valuesFor.endsWith("\n" + chunk.placesMark)) (chunk.early || (chunk.early = new Map())).set(chunk.valuesFor, { values: chunk.values, smallest: chunk.smallest, largest: chunk.largest, hasGaps: chunk.hasGaps });
    if (early) { chunk.early.delete(mark); Object.assign(chunk, early, { beside: null, valuesFor: mark, coloursFor: "" }); return chunk.values; }      // the hour just left stays ready: a finger often comes back
    const keys = chunk.sums.keys(); if (lacksTimes(chunk)) return null;
    const hasOwn = keys.every((key) => chunk.minutes.has(key));
    chunk.values = shown.longest && hasOwn ? timesOf(chunk, shown.longest.parts).longest(keys, shown.longest.parts) : chunk.sums.values(shown.shares);
    chunk.valuesFor = mark; chunk.coloursFor = ""; chunk.smallest = Infinity; chunk.largest = -Infinity; chunk.hasGaps = false;
    const { values } = chunk; for (let tile = 0; tile < values.length; tile++) { const value = values[tile]; if (value === value) { if (value < chunk.smallest) chunk.smallest = value; if (value > chunk.largest) chunk.largest = value; } else chunk.hasGaps = true; }
    return chunk.values;
  }
  // The averages over other hours, worked out while nothing else is to be done, for the tiles on the map: list of shares, the nearest hours first; [] lets go of them. Only for
  // the plain average, whose mark is its shares.
  let earlyTimer = 0, keepsHours = false;
  function prepareHours(list) {
    clearTimeout(earlyTimer); const isPlain = list.length && target.size && shown.shares && shown.mark === shown.shares.join(), marks = isPlain ? list.map((shares) => shares.join()) : [];
    for (const chunk of everyChunk()) if (chunk.early) { for (const mark of chunk.early.keys()) if (!marks.includes(mark.split("\n")[0])) chunk.early.delete(mark); if (!chunk.early.size) chunk.early = null; }
    if (!list.length) turned = null; keepsHours = Boolean(isPlain); if (!isPlain) return; const jobs = list.flatMap((shares, at) => [...everyChunk()].filter((chunk) => isOnMap(chunk.region)).map((chunk) => ({ chunk, shares, mark: marks[at] })));
    const next = () => {
      const until = performance.now() + 12;                // a piece at a time: a finger that comes back waits no longer than one frame
      while (jobs.length && performance.now() < until) {
        const { chunk, shares, mark } = jobs.shift(), key = mark + "\n" + chunk.placesMark; if (!chunk.sums || !chunk.sums.placeCount || !isUpToDate(chunk) || chunk.valuesFor === key || chunk.early && chunk.early.has(key)) continue;
        const values = chunk.sums.values(shares); let smallest = Infinity, largest = -Infinity, hasGaps = false; for (let tile = 0; tile < values.length; tile++) { const value = values[tile]; if (value === value) { if (value < smallest) smallest = value; if (value > largest) largest = value; } else hasGaps = true; }
        (chunk.early || (chunk.early = new Map())).set(key, { values, smallest, largest, hasGaps });
      }
      if (jobs.length) earlyTimer = setTimeout(next, 8); else if (drawn && !track.length && drawn.zoom === mapView.map.getZoom()) sortByTile({ colours: [], waitingNumber: 0 });
    };
    earlyTimer = setTimeout(next, 60);
  }
  // ---- times for single places -----------------------------------------------------------------------------------------
  // shown.places = { parts, list: [{ key, from, to }], mark, others: the mark of the other filters }: a tile passes only if the trip of every one of these places takes from so many minutes to less than so many (to: 0, no
  // limit). The others get the number shown.restNumber.
  // at -> the time of a place at the tiles of a chunk; null while it is not there.
  function timesOfPlace(chunk, key, parts) {
    if (chunk.sums && chunk.minutes.has(key)) { const times = timesOf(chunk, parts); if (times.has(key, parts)) return times.reader(key, parts); }
    return chunk.one && chunk.one.of.has(key) && chunk.one.mark === String(JSON.stringify(parts)) ? (at) => oneTimeAt(chunk, key, at, parts) : null;
  }
  const passesOne = (time, { from, to }) => !(time < from) && (!to || time < to);
  // without: the number in the list of one that does not count here.
  function sievePlaces(chunk, numbers, rest, without = -1) {
    if (shown.places) shown.places.list.forEach((one, number) => {
      const timeAt = number === without ? null : timesOfPlace(chunk, one.key, shown.places.parts); if (!timeAt) return;
      for (let tile = 0; tile < numbers.length; tile++) if (numbers[tile] !== rest && !passesOne(timeAt(tile), one)) numbers[tile] = rest;
    });
    return numbers;
  }
  function passesPlaces(tile, orShown) {
    const place = shown.places && (orShown ? shownPlaceOf(tile, orShown) : placeOf(tile)); if (!place) return true;
    return shown.places.list.every((one) => { const timeAt = timesOfPlace(place.chunk, one.key, shown.places.parts); return !timeAt || passesOne(timeAt(place.at), one); });
  }
  // The shortest and the longest trip of one place among the tiles seen, as in range().
  const seenOfPlaces = new Map();
  function rangeOfPlace(key, parts) {
    const mark = viewName + timeIs + "\n" + JSON.stringify(parts); let seen = seenOfPlaces.get(key); if (!seen || seen.mark !== mark) seenOfPlaces.set(key, seen = { mark, smallest: Infinity, largest: -Infinity });
    for (const chunk of everyChunk()) if (chunk.name !== "s" && chunk.wasInView && isUpToDate(chunk)) {
      const timeAt = timesOfPlace(chunk, key, parts); if (!timeAt) continue;
      if (!chunk.ends || chunk.ends.mark !== mark) chunk.ends = { mark, of: new Map() };
      let ends = chunk.ends.of.get(key); if (!ends) { ends = [Infinity, -Infinity]; for (let tile = 0; tile < chunk.geometry.count; tile++) { const time = timeAt(tile); if (time < ends[0]) ends[0] = time; if (time > ends[1]) ends[1] = time; } chunk.ends.of.set(key, ends); }
      seen.smallest = Math.min(seen.smallest, ends[0]); seen.largest = Math.max(seen.largest, ends[1]);
    }
    return seen;
  }
  // Tiles that nothing in the timetables joins to all places get a colour of their own (shown.apartNumber) instead of that of a long
  // journey. shown.isApart(group) says it. A tile counts with its nearest station, one without any with the stations around it: most of those of its region, or of the
  // nearest region that has some. The colours (markApart) and the words (isApartAt) ask the same function.
  let stationNames = null;
  orderLoading.then((numbers) => { stationNames = stationNames || numbers; for (const chunk of everyChunk()) chunk.coloursFor = ""; onChange("tiles"); }).catch(() => { /* told where the search needs them */ });
  let groupsOfRegions = { of: null, stations: null, groups: [] };
  function groupOfRegion(region) {
    if (groupsOfRegions.of !== shown.groupOf || groupsOfRegions.stations !== stationNames) groupsOfRegions = { of: shown.groupOf, stations: stationNames, groups: [] };
    const { groups } = groupsOfRegions; if (region in groups) return groups[region];
    const { firstStation, stations } = index.regions[region], counts = new Map();
    for (let station = firstStation; station < firstStation + stations; station++) { const group = shown.groupOf(stationNames[station]); counts.set(group, (counts.get(group) || 0) + 1); }
    if (counts.size) return (groups[region] = [...counts].reduce((most, one) => (one[1] > most[1] ? one : most))[0]);
    const here = index.regions[region].middle; let nearest = -1, least = Infinity;
    index.regions.forEach((one, number) => { if (!one.stations) return; const [latitude, longitude] = one.middle, away = Math.hypot(latitude - here[0], (longitude - here[1]) * Math.cos(here[0] * Math.PI / 180)); if (away < least) { least = away; nearest = number; } });
    return (groups[region] = least < Infinity ? groupOfRegion(nearest) : undefined);
  }
  // ---- residents nearby ----------------------------------------------------------------------------------------------
  // The filter shown.residents = { from, to } lets a tile pass whose surroundings reach so many steps of the scale (residentsAround in settings.js), from <= steps <= to.
  // The steps of the tiles come from files of their own (prototype/residents_around.mjs), asked for only while the filter is on. Until they are there a tile
  // waits for its colour; without them (state.residentsFailed) all pass, and the page says so.
  let aroundLoading = null; const aroundFiles = new Map();
  const loadAround = () => aroundLoading || (aroundLoading = downloadJson(folder + "around.json").then((found) => { if (found.radius !== residentsAround.radius || found.steps.join() !== residentsAround.steps.join()) throw new Error("The residents nearby were counted in other steps"); return found; }));
  async function loadStepsOf(chunk) {
    const { far, files, ofRegion } = await loadAround(), file = level === 7 && chunk.name === "a" ? far : files[ofRegion[chunk.region]];
    if (!aroundFiles.has(file)) aroundFiles.set(file, fetchDataFile(folder + file).then(readContainerDirectory));
    const found = await unpackStream(await aroundFiles.get(file), chunk.region + chunk.name); if (found.length !== chunk.geometry.count) throw new Error("The residents nearby do not belong to these tiles");
    chunk.around = found; chunk.coloursFor = ""; sorted = null;
  }
  let stepsTimer = 0;
  // The steps of a chunk's tiles, or null while they are on their way.
  function stepsOf(chunk) {
    if (chunk.name === "s") return towns.steps.get(chunk.region)[0]; if (chunk.around || state.residentsFailed) return chunk.around;
    if (!chunk.isAroundAsked) {
      chunk.isAroundAsked = true;
      const tell = () => { if (!stepsTimer) stepsTimer = setTimeout(() => { stepsTimer = 0; onChange("tiles"); }, 60); };
      loadStepsOf(chunk).then(tell, (error) => { chunk.isAroundAsked = false; if (!state.residentsFailed) { state.residentsFailed = true; console.warn(String(error)); aroundLoading = null; aroundFiles.clear(); for (const one of everyChunk()) one.coloursFor = ""; sorted = null; } tell(); });
    }
    return null;
  }
  const isWaitingForSteps = (chunk) => Boolean(shown.residents && !state.residentsFailed && !stepsOf(chunk) || shown.towns && !state.townsFailed && !sizesOf(chunk) || shown.near && !state.nearFailed && !nearOf(chunk));
  // Whether a tile passes; one that is not known yet does not.
  function passesResidents(tile) { return passesAround(tile) && passesTown(tile) && passesNear(tile); }
  function passesAround(tile) { if (!shown.residents || state.residentsFailed) return true; const place = placeOf(tile), around = place && stepsOf(place.chunk); return Boolean(around) && around[place.at] >= shown.residents.from && around[place.at] <= shown.residents.to; }
  // Whether a tile passes every filter but that of the time, asked of the finished class that valueAt(tile, "settled") reads; null while that is not known.
  function passesAll(tile) {
    const place = shownPlaceOf(tile, "settled"); if (!place) return null; const { chunk, at } = place, isIn = (steps, { from, to }) => steps[at] >= from && steps[at] <= to;
    if (shown.places && !shown.places.list.every((one) => { const timeAt = timesOfPlace(chunk, one.key, shown.places.parts); return !timeAt || passesOne(timeAt(at), one); })) return false;
    if (isWaitingForSteps(chunk)) return null;
    return !(shown.residents && !state.residentsFailed && !isIn(stepsOf(chunk), shown.residents) || shown.towns && !state.townsFailed && !isIn(sizesOf(chunk), shown.towns) || shown.near && !state.nearFailed && !isIn(nearOf(chunk), shown.near));
  }
  // How many steps the town of one tile reaches; undefined while the towns are not there.
  function sizeOf(tile) { if (!townAreas) return undefined; const [latitude, longitude] = tiles.point(tile); return townAreas.sizesAt([latitude], [longitude])[0]; }
  function passesTown(tile) { if (!shown.towns || state.townsFailed) return true; if (!townAreas) { askForTowns(); return false; } const size = sizeOf(tile); return size >= shown.towns.from && size <= shown.towns.to; }
  // ---- size of the town ------------------------------------------------------------------------------------------------
  // The filter "Size of the town". The filter shown.towns = { from, to } lets a tile pass whose town reaches so many steps (townSizes in settings.js), from <= steps <= to; open country has 0. Which town that is, and as
  // which city it counts, follows from the circles of the towns (townareas.js), loaded with the first use; until then as with the residents nearby.
  let townAreas = null, townsLoading = null;
  function askForTowns() {
    if (townAreas || townsLoading || state.townsFailed) return;
    const tell = () => { for (const one of everyChunk()) one.coloursFor = ""; sorted = sortedPlace = null; onChange("tiles"); };
    townsLoading = import("./townareas-76e1e2b537.js?v=76e1e2b537").then((module) => module.loadTownAreas()).then((found) => { townAreas = found; tell(); }, (error) => { state.townsFailed = true; console.warn(String(error)); tell(); }).finally(() => { townsLoading = null; });
  }
  // How many steps the town of each tile reaches, 0: open country; null while the towns are on their way.
  function sizesOf(chunk) {
    if (chunk.townSizes || !chunk.geometry) return chunk.townSizes || null; if (!townAreas) { askForTowns(); return null; }
    const { latitudeE7, longitudeE7, heights } = chunk.geometry.drawn[9];          // once painted, a chunk keeps the heights on the map in place of the latitudes
    return chunk.townSizes = townAreas.sizesAt(latitudeE7 || Float64Array.from(heights, (height) => (Math.atan(Math.exp(height)) * 360 / Math.PI - 90) * 1e7), longitudeE7);
  }
  // The town of a tile and the city it counts as (townareas.js); null: open country; undefined while that is not known.
  function townOf(tile) { if (!townAreas) return undefined; const [latitude, longitude] = tiles.point(tile); return townAreas.townAt(latitude, longitude); }
  function retryTowns() { if (state.townsFailed) { state.townsFailed = false; for (const one of everyChunk()) one.coloursFor = ""; } }
  // ---- minutes to the nearest city ---------------------------------------------------------------------------------------
  // Its minutes by public transport. The filter shown.near = { bands, sizes, from, to } lets a tile pass from which the nearest city of these sizes (their numbers in townSizes.bands) is so many steps of five minutes away:
  // 0 for up to 5 minutes ... 24 for more than 120 or no connection; of several sizes the quickest counts. The steps come from files of their own (prototype/near_city_files.mjs), only
  // those of the sizes chosen and of the regions in view; until then as with the residents nearby.
  // For "this size or any larger one" nearcity.json names in "open" which lists to load, some of them made ready for it, so that it takes few files.
  let nearLoading = null, nearIndex = null; const nearFiles = new Map();
  const loadNear = () => nearLoading || (nearLoading = downloadJson(folder + "nearcity.json").then((found) => { if (found.bands.join() !== townSizes.bands.join()) throw new Error("The minutes to a city were worked out for other sizes"); return nearIndex = found; }));
  async function loadNearOf(chunk, band) {
    const { far, files, ofRegion } = await loadNear(), file = level === 7 && chunk.name === "a" ? far[band] : files[band][ofRegion[chunk.region]];
    if (!nearFiles.has(file)) nearFiles.set(file, fetchDataFile(folder + file).then(readContainerDirectory));
    const found = await unpackStream(await nearFiles.get(file), chunk.region + chunk.name); if (found.length !== chunk.geometry.count) throw new Error("The minutes to a city do not belong to these tiles");
    chunk.nearByBand[band] = found; chunk.coloursFor = ""; sorted = null;
  }
  const tellNear = () => { if (!stepsTimer) stepsTimer = setTimeout(() => { stepsTimer = 0; onChange("tiles"); }, 60); };
  function nearFails(error) { if (!state.nearFailed) { state.nearFailed = true; console.warn(String(error)); nearLoading = null; nearFiles.clear(); for (const one of everyChunk()) one.coloursFor = ""; sorted = null; } tellNear(); }
  let isAskingNear = false;
  // The steps of a chunk's tiles for the sizes chosen, or null while they are on their way.
  function nearOf(chunk) {
    if (state.nearFailed || !shown.near || !chunk.geometry) return null;
    const isTown = chunk.name === "s", { bands, sizes } = shown.near, mark = bands.join() + (state.townsFailed ? "" : "/" + sizes.from + "-" + sizes.to); if (chunk.nearFor === mark) return chunk.near; if (!chunk.nearByBand) { chunk.nearByBand = isTown ? towns.steps.get(chunk.region).slice(1) : []; chunk.nearAsked = new Set(); }
    if (!nearIndex && !isTown) { if (!isAskingNear) { isAskingNear = true; loadNear().then(tellNear, nearFails).finally(() => { isAskingNear = false; }); } return null; }
    const lists = !isTown && bands[bands.length - 1] === townSizes.bands.length - 1 && nearIndex.open ? nearIndex.open[bands[0]] : bands;
    for (const band of lists) if (!chunk.nearByBand[band] && !chunk.nearAsked.has(band)) {
      chunk.nearAsked.add(band);
      loadNearOf(chunk, band).then(tellNear, (error) => { chunk.nearAsked.delete(band); nearFails(error); });
    }
    if (!lists.every((band) => chunk.nearByBand[band])) return null;
    const inTown = state.townsFailed ? null : sizesOf(chunk); if (!inTown && !state.townsFailed) return null;
    const least = chunk.nearByBand[lists[0]].slice(); if (lists.length > 1) { for (const band of lists.slice(1)) { const other = chunk.nearByBand[band]; for (let tile = 0; tile < least.length; tile++) if (other[tile] < least[tile]) least[tile] = other[tile]; } }
    // The minutes lead to the inner part of a city. All that counts as the city itself is no way from it, so that a longer time never shows less.
    if (inTown) for (let tile = 0; tile < least.length; tile++) if (inTown[tile] >= sizes.from && inTown[tile] <= sizes.to) least[tile] = 0;
    chunk.nearFor = mark; return chunk.near = least;
  }
  // The step of one tile; undefined while it is not known.
  function nearAt(tile) { const place = placeOf(tile), near = place && nearOf(place.chunk); return near ? near[place.at] : undefined; }
  function passesNear(tile) { if (!shown.near || state.nearFailed) return true; const step = nearAt(tile); return step !== undefined && step >= shown.near.from && step <= shown.near.to; }
  function retryNear() { if (state.nearFailed) { state.nearFailed = false; for (const one of everyChunk()) one.coloursFor = ""; } }
  // Gives the tiles that do not pass the number "rest", all of them the number "waiting" while their steps are on the way.
  function sieve(chunk, numbers, rest, waiting) {
    if (isWaitingForSteps(chunk)) return numbers.fill(waiting);
    const leaveOut = (steps, { from, to }) => { for (let tile = 0; tile < numbers.length; tile++) if (steps[tile] < from || steps[tile] > to) numbers[tile] = rest; };
    if (shown.residents && !state.residentsFailed) leaveOut(stepsOf(chunk), shown.residents);
    if (shown.towns && !state.townsFailed) leaveOut(sizesOf(chunk), shown.towns);
    if (shown.near && !state.nearFailed) leaveOut(nearOf(chunk), shown.near);
    return numbers;
  }
  // Another try, when the visitor moves the filter again after a failure.
  function retryResidents() { if (state.residentsFailed) { state.residentsFailed = false; for (const one of everyChunk()) one.coloursFor = ""; } }
  // station: the nearest one of the tile, or -1.
  const isApartWith = (station, region) => Boolean(stationNames && shown.isApart && shown.isApart(station >= 0 ? shown.groupOf(stationNames[station]) : groupOfRegion(region))), isApartIn = (chunk, at) => isApartWith(chunk.geometry.firstStation[at], chunk.region);
  function markApart(chunk, values, numbers = chunk.colours) { for (let tile = 0; tile < values.length; tile++) if (values[tile] !== values[tile] && isApartIn(chunk, tile)) { numbers[tile] = shown.apartNumber; chunk.hasApart = true; } }
  function isApartAt(tile) { const place = placeOf(tile); return place ? isApartIn(place.chunk, place.at) : tile >= 0 && isApartWith(-1, regionOf(tile)); }
  function coloursOf(chunk) { const values = valuesOf(chunk); if (!values) return null; chunk.oldColours = null; const mark = shown.coloursMark; if (chunk.coloursFor !== mark || !chunk.colours) { chunk.colours = shown.coloursOf(values); chunk.coloursFor = mark; chunk.hasApart = false; if (chunk.hasGaps && shown.isApart && stationNames) markApart(chunk, values); sievePlaces(chunk, chunk.colours, shown.restNumber); sieve(chunk, chunk.colours, shown.restNumber, shown.waitingNumber); } return chunk.colours; }
  // The shortest and the longest time among the tiles seen since the places or the view changed, so that moving the map only
  // ever widens it. hasGaps: some tile has no connection.
  let seen = { mark: "" };
  function timeForShare(share) {
    const seenValues = [];
    for (const chunk of everyChunk()) if (chunk.wasInView && isUpToDate(chunk) && valuesOf(chunk)) for (let tile = 0; tile < chunk.values.length; tile += 16) { const value = chunk.values[tile]; if (value === value) seenValues.push(value); }
    if (!seenValues.length) return Infinity;
    return Float64Array.from(seenValues).sort()[Math.floor(share * (seenValues.length - 1))];
  }
  function range() {
    const mark = viewName + timeIs + "\n" + shown.mark + "\n" + [...target].map(([key, job]) => key + "*" + job.weight).join("\n");
    if (seen.mark !== mark) seen = { mark, smallest: Infinity, largest: -Infinity, hasGaps: false };
    for (const chunk of everyChunk()) if (chunk.name !== "s" && chunk.wasInView && isUpToDate(chunk) && valuesOf(chunk)) { seen.smallest = Math.min(seen.smallest, chunk.smallest); seen.largest = Math.max(seen.largest, chunk.largest); seen.hasGaps = seen.hasGaps || chunk.hasGaps; }
    return seen;
  }
  // The value of a tile: a number (NaN: no connection), or null while it is not there. orShown: that of the tile standing for it will do; "settled": but only one with all places in it (a finer class out of use keeps what it had).
  function valueAt(tile, orShown) { const place = orShown ? shownPlaceOf(tile, orShown) : placeOf(tile), values = place && valuesOf(place.chunk); return values ? values[place.at] : null; }

  // The same, but null until all places are in it: while they come in, the value is the mean of those that are there.
  function finalValueAt(tile) { const place = placeOf(tile); return place && isUpToDate(place.chunk) ? valueAt(tile) : null; }

  // ---- the towns ------------------------------------------------------------------------------------------------------
  // The tiles at the centre of every town of alltowns.json are a small class of their own, "s", in one file (towntiles.json, prototype/town_tiles.mjs). While the list of towns is open
  // they are worked out for the whole map, those near the view first and always after the view itself. A town goes by its number in alltowns.json.
  let towns = null, townsComing = null, isTownsOpen = false, townOrder = { of: null, regions: [] }, rowsWanted = new Map(), townTimes = { mark: "", of: new Map() };
  const EVERYWHERE = { west: -180, east: 180, south: -90, north: 90 };
  async function loadTowns() {
    const found = await downloadJson(folder + "towntiles.json"), container = await fetchDataFile(folder + found.file).then(readContainerDirectory), [places, filters] = await Promise.all(["towns", "filters"].map((name) => unpackStream(container, name)));
    if (found.steps.join() !== residentsAround.steps.join() || index.nearCity && found.bands.join() !== townSizes.bands.join()) throw new Error("The towns were made for other filters");
    const count = found.towns, region = new Uint16Array(count), row = new Uint16Array(count), steps = new Map(), sizes = 1 + found.bands.length; let at = 0;
    for (let town = 0; town < count; town++) { region[town] = places[town] | (places[count + town] << 8); row[town] = places[2 * count + town] | (places[3 * count + town] << 8); }
    for (const [number, length] of Object.entries(found.regions)) steps.set(Number(number), Array.from({ length: sizes }, () => filters.subarray(at, at += length)));
    joinTowns(index, found); for (const worker of workers) worker.postMessage({ type: "towns", found }); towns = { found, count, region, row, steps };
  }
  async function openTowns() { isTownsOpen = true; if (!townsComing) { townsComing = loadTowns(); townsComing.catch(() => { townsComing = null; }); } askForTowns(); await Promise.all([townsComing, townsLoading]); if (isTownsOpen) { look(); searchNext(); } }
  function closeTowns() { isTownsOpen = false; rowsWanted = new Map(); townTimes.of.clear(); if (isLong() || isFront()) lists.look(); }
  function* townChunks() {
    if (!isTownsOpen || !towns || !target.size || !box) return;
    if (townOrder.of !== wantedRegions) townOrder = { of: wantedRegions, regions: regionsIn(EVERYWHERE, box).filter((region) => index.regions[region].s) };
    for (const region of townOrder.regions) yield [region, "s"];
  }
  function* allChunks() { yield* neededChunks(); yield* townChunks(); }
  const townChunkAt = (region) => { const held = chunks.get(region); return held && held.s || null; }, lacksTowns = () => { for (const [region] of townChunks()) if (!isUpToDate(townChunkAt(region))) return true; return false; };
  // The value of every town: NaN without a connection, -1 not known yet, -2 greyed out by a filter or without a tile. passes(value): the filter of the time.
  function townValues(passes) {
    const values = new Float64Array(towns.count).fill(-2), ofRegion = new Map();
    for (const region of towns.steps.keys()) {
      const chunk = townChunkAt(region), own = isUpToDate(chunk) && !isWaitingForSteps(chunk) ? valuesOf(chunk) : null; if (!own) continue;
      const left = sieve(chunk, sievePlaces(chunk, new Uint8Array(own.length), 1), 1, 0); ofRegion.set(region, Float64Array.from(own, (value, at) => (left[at] || !passes(value) ? -2 : value)));
    }
    for (let town = 0; town < values.length; town++) { const region = towns.region[town]; if (region === 65535) continue; const own = ofRegion.get(region); values[town] = own ? own[towns.row[town]] : -1; }
    return values;
  }
  function townTile(town) { const chunk = townChunkAt(towns.region[town]); if (!chunk || !chunk.geometry) return -1; const { positions, small } = chunk.geometry, at = towns.row[town]; return numberOf(towns.region[town], positions[at], small[at]); }
  // Each place's own time in some towns: from its hours, if the page has them, else from a pass over these towns alone (listmap.js). parts as in timesOf.
  const rowOfTown = (town) => towns.region[town] * 65536 + towns.row[town], hasEachPlace = (chunk) => Boolean(chunk && chunk.sums) && [...target.keys()].every((key) => chunk.minutes.has(key));
  const markOfTimes = (parts) => [viewName, timeIs, markOfTarget(), JSON.stringify(parts)].join("\n");
  // The times in the order of keys, or null while they are not known.
  function townTimesOf(town, keys, parts) {
    const chunk = townChunkAt(towns.region[town]), at = towns.row[town]; if (!isUpToDate(chunk)) return null;
    if (hasEachPlace(chunk)) { const times = timesOf(chunk, parts); return keys.every((key) => times.has(key, parts)) ? keys.map((key) => times.at(key, at, parts)) : null; }
    const own = townTimes.mark === markOfTimes(parts) && townTimes.of.get(rowOfTown(town)); if (!own || own.open) return null;
    const order = [...target.keys()]; return keys.map((key) => own.times[order.indexOf(key)]);
  }
  function wantTownTimes(numbers, parts) {
    const mark = markOfTimes(parts), next = new Map(); if (townTimes.mark !== mark) townTimes = { mark, parts, of: new Map() };
    if (target.size > 1) for (const town of numbers) { const region = towns.region[town]; if (region === 65535 || townTimes.of.has(rowOfTown(town)) && !townTimes.of.get(rowOfTown(town)).open) continue; if (!next.has(region)) next.set(region, new Set()); next.get(region).add(towns.row[town]); }
    rowsWanted = next; if (next.size) look();
  }
  // For a pass: { region: rows } still without the times of every place, or null.
  function rowsLacking() {
    if (!isTownsOpen || !towns || !rowsWanted.size || townTimes.mark !== markOfTimes(townTimes.parts)) return null; const found = {}; let count = 0;
    for (const [region, rows] of rowsWanted) { if (hasEachPlace(townChunkAt(region))) continue; const open = [...rows].filter((row) => { const own = townTimes.of.get(region * 65536 + row); return !own || own.open; }); if (open.length) { found[region] = open; count += open.length; } }
    return count ? { rows: found, count, mark: townTimes.mark } : null;
  }
  function takeRows({ mark, region, rows, key, hours }) {
    if (townTimes.mark !== mark) return; const at = [...target.keys()].indexOf(key), times = createPlaceTimes(settings.noConnectionMinutes); times.put(key, hours, townTimes.parts);
    rows.forEach((row, number) => { const name = region * 65536 + row; let own = townTimes.of.get(name); if (!own) townTimes.of.set(name, own = { times: new Float64Array(target.size).fill(-1), open: target.size }); if (own.times[at] === -1) own.open--; own.times[at] = times.at(key, number, townTimes.parts); });
  }

  // ---- painting -----------------------------------------------------------------------------------------------------
  let drawn = null, held = null;
  // The start map (startmap.js), or null: colours for tiles while there is no place. Kept with the tiles, so they go together.
  let startMap = null;
  const largeTilesOf = (region) => { const chunk = chunks.get(region) && chunks.get(region).a; return chunk && chunk.geometry ? chunk.geometry.positions : null; };
  const startNumbersOf = ({ region, geometry }) => geometry.startNumbers || (geometry.startNumbers = startMap.numbersOf(region, geometry.positions, largeTilesOf(region)));
  // The lists handed to the painter, made once and used again: a picture a second would otherwise leave tens of megabytes behind.
  function roomFor(count) {
    if (!held || held.size < count) { const size = Math.ceil(count * 1.25); held = { size, longitudes: new Int32Array(size), heights: new Float64Array(size), numbers: new Uint8Array(size), kinds: new Uint8Array(size) }; }
    return { longitudes: held.longitudes.subarray(0, count), heights: held.heights.subarray(0, count), numbers: held.numbers.subarray(0, count), kinds: held.kinds.fill(0, 0, count).subarray(0, count) };
  }
  // colours: the list of colours; its number waitingNumber is for tiles without a value yet. Returns whether it painted.
  // stops: { numbersOf(chunk), waiting }: instead of painting, sort the pixels by these numbers, such as the stops of the filter slider; returns the sorted picture, or null where that is not possible. "tiles": sort them by tile, for repaintHours.
  function paint({ colours, waitingNumber, oldFrom }, evenIfUnmoved, whileMoving, stops = null) {
    const zoom = mapView.map.getZoom(), isAhead = whileMoving && track.length > 0, visible = isAhead ? around(mapView.box(0), viewIn(200, 0.2)) : mapView.box(0);
    if (!evenIfUnmoved && drawn && (whileMoving ? Math.abs(drawn.zoom - zoom) < settings.zoomChangeThatRepaintsWhileMoving : drawn.zoom === zoom) && contains(drawn.box, visible)) return false;
    const began = performance.now(), into = stops ? drawn.box : isAhead ? boxAhead() : mapView.box(settings.paintedMarginShare), finest = levelOfZoom(zoom), pieces = [];
    // Every region as fine as it is ready, at most as fine as the zoom asks; coarser cells are painted first.
    for (const region of regionsIn(into)) {
      const held = chunks.get(region); if (!held) continue;
      let ready = 6; const isOld = (one) => Boolean(one && one.oldColours) && !(held.a && held.a.geometry && (valuesOf(held.a) || pictureOf(held.a)));   // a region is old or new, never both
      for (const name of classesOfLevel(finest)) { if (!index.regions[region][name]) { ready++; continue; } const one = held[name]; if (!one || !one.geometry || (target.size && ready > 6 && !valuesOf(one) && !pictureOf(one) && !isOld(one))) break; ready++; }
      if (ready > 6) for (const name of classesOfLevel(ready)) if (held[name] && held[name].geometry) pieces.push({ chunk: held[name], ready, isOld: isOld(held[name]) });
    }
    pieces.sort((one, other) => one.ready - other.ready);
    if (!stops) sorted = sortedPlace = null; else if (pieces.some(({ chunk, isOld }) => isOld || pictureOf(chunk)) || stops !== "tiles" && mapView.hexagonPixels(into, 9) >= settings.narrowestHexagonPixels) return null;
    const count = pieces.reduce((sum, { chunk }) => sum + chunk.geometry.count, 0), { longitudes, heights, numbers, kinds } = roomFor(count), owners = [];
    let at = 0, coloured = 0;
    for (const { chunk, ready, isOld } of pieces) {
      const { geometry } = chunk, own = geometry.drawn[ready], length = geometry.count;
      if (!own.heights) { own.heights = new Float32Array(length); for (let tile = 0; tile < length; tile++) own.heights[tile] = mercatorHeight(own.latitudeE7[tile] / 1e7); release(own.latitudeE7); own.latitudeE7 = null; }
      longitudes.set(own.longitudeE7, at); heights.set(own.heights, at);
      const ofChunk = stops === "tiles" ? null : stops ? stops.numbersOf(chunk) : target.size ? pictureOf(chunk) || coloursOf(chunk) : startMap ? startNumbersOf(chunk) : null; if (ofChunk) { numbers.set(ofChunk, at); coloured += length; } else if (isOld && !startMap) for (let tile = 0; tile < length; tile++) numbers[at + tile] = oldFrom + chunk.oldColours[tile]; else numbers.fill(stops ? stops.waiting : waitingNumber, at, at + length);
      if (ready < 9) kinds.fill(ready - 7, at, at + length); else for (let tile = 0; tile < length; tile++) kinds[at + tile] = 1 + geometry.small[tile];
      owners.push([at, chunk, ready]); at += length;
    }
    const cellAt = (tile, resolution) => { let owner = owners.length - 1; while (owners[owner][0] > tile) owner--; const [first, chunk] = owners[owner], cell = idOf(chunk, tile - first); return resolution ? h3.cellToParent(cell, resolution) : cell; };
    const cornersOfTile = (tile) => cornersOfCell(cellAt(tile, [7, 8, 0][kinds[tile]]));
    const isWide = mapView.hexagonPixels(into, 9) >= settings.narrowestHexagonPixels, lines = zoom >= settings.tileLines.fromZoom ? settings.tileLines : false;
    if (stops === "tiles" && !isWide) return Object.assign(mapView.paintStamps(into, longitudes, heights, null, null, cornersOfTile, kinds), { count, owners });
    if (stops && stops !== "tiles") return mapView.paintStamps(into, longitudes, heights, numbers, null, cornersOfTile, kinds);
    if (!isWide) mapView.paintStamps(into, longitudes, heights, numbers, colours, cornersOfTile, kinds);
    else {
      const under = new Map(), coarse = new Map(), fine = new Map(), top = mercatorHeight(into.north), bottom = mercatorHeight(into.south), put = (layer, colour, corners) => { if (!layer.has(colour)) layer.set(colour, []); layer.get(colour).push(corners); };
      under.withoutLines = true;
      for (const [first, chunk, ready] of owners) for (let tile = 0; tile < chunk.geometry.count; tile++) {
        const height = heights[first + tile], longitude = longitudes[first + tile] / 1e7;
        if (longitude < into.west || longitude > into.east || height < bottom || height > top) continue;
        const colour = stops ? first + tile : colours[numbers[first + tile]]; if (!stops && !colour) continue;
        const kept = chunk.geometry.corners || (chunk.geometry.corners = new Map()), key = ready + "/" + tile; let corners = kept.get(key); if (!corners) kept.set(key, corners = cornersOfTile(first + tile));
        const isFine = ready === 9 && chunk.geometry.small[tile];
        put(isFine ? fine : coarse, colour, corners);
        if (isFine && (chunk.geometry.positions[tile] & 7) === 0) { let around = kept.get("u" + tile); if (!around) kept.set("u" + tile, around = cornersOfCell(cellAt(first + tile, 8))); put(under, colour, around); }
      }
      if (stops) return Object.assign(mapView.sortHexagons(into, [under, coarse, fine], lines), { count, owners, isRough: true });
      mapView.paintHexagons(into, [under, coarse, fine], lines);
    }
    const before = turned && turned.of === drawn ? turned : null; drawn = { box: into, zoom, count, coloured, at: performance.now() };
    // The same tiles in the same place, painted again: the pixels sorted by tile stay right.
    if (before && before.count === count && ["west", "east", "south", "north"].every((side) => before.box[side] === into[side]) && before.owners.length === owners.length && owners.every(([at, chunk, ready], number) => { const other = before.owners[number]; return other[0] === at && other[1] === chunk && other[2] === ready; })) before.of = drawn;
    const { marks } = state; marks.paints.push(performance.now() - began); if (marks.paints.length > 200) marks.paints.shift();
    if (count && !marks.firstTiles) marks.firstTiles = performance.now(); if (coloured && !marks.firstColours) marks.firstColours = performance.now();
    if (state.isDone && target.size && !marks.finished) marks.finished = performance.now();
    return true;
  }

  // The filter slider moves far more often than times change. So the pixels are sorted once by the stop their tile lies under; after that a step of the
  // slider only changes the colours of the stops. Numbers: how many stops a value has reached; then no connection, waiting for a value, apart (markApart), left out by the time of a single place or the residents nearby.
  let sorted = null, sortedTimer = 0;                    // about 5 bytes per pixel: let go of a moment after the last step
  function reachedStops(values, stops) {
    const ofMinute = new Uint8Array(Math.ceil(stops[stops.length - 1]) + 1), numbers = new Uint8Array(values.length); let reached = 0;
    for (let minute = 0; minute < ofMinute.length; minute++) { while (reached < stops.length && minute >= stops[reached]) reached++; ofMinute[minute] = reached; }     // the stops are whole minutes
    for (let tile = 0; tile < values.length; tile++) { const value = values[tile]; numbers[tile] = value !== value ? stops.length + 1 : value < ofMinute.length ? ofMinute[value | 0] : stops.length; }
    return numbers;
  }
  function stopNumbersOf(chunk, stops) {
    const values = valuesOf(chunk); if (!values) return null;
    const numbers = reachedStops(values, stops);
    if (chunk.hasGaps && shown.isApart && stationNames) { const colours = coloursOf(chunk); if (chunk.hasApart) for (let tile = 0; tile < numbers.length; tile++) if (colours[tile] === shown.apartNumber) numbers[tile] = stops.length + 3; }
    return sieve(chunk, sievePlaces(chunk, numbers, stops.length + 4), stops.length + 4, stops.length + 2);
  }
  // Shows the picture that is there with the filter of now. false: not possible here, paint as always.
  function repaintAtStops({ colours, waitingNumber }, stops) {
    if (!drawn || !target.size || track.length || drawn.zoom !== mapView.map.getZoom()) return false;
    const mark = shown.places ? shown.places.mark : ""; if (sorted && sorted.mark !== mark) sorted = null;       // the times of single places are in the sorted picture
    if (!sorted && !(sorted = paint({ colours, waitingNumber }, true, false, { numbersOf: (chunk) => stopNumbersOf(chunk, stops), waiting: stops.length + 2 }))) return false;
    sorted.mark = mark;
    const numbers = shown.coloursOf(Float64Array.from([0, ...stops, NaN]));
    clearTimeout(sortedTimer); sortedTimer = setTimeout(() => { sorted = null; }, 3000);
    mapView.recolour(sorted, [...Array.from(numbers, (number) => colours[number]), colours[waitingNumber], colours[shown.apartNumber], colours[shown.restNumber]]); return true;
  }
  // The same for the slider of one place, the one with this number in shown.places.list: sorted are the pixels by the stop its trip lies under, and by the colour the tile has if
  // that trip passes.
  let sortedPlace = null, sortedPlaceTimer = 0;
  function repaintPlaceAtStops({ colours, waitingNumber }, stops, number) {
    if (!drawn || !target.size || track.length || drawn.zoom !== mapView.map.getZoom()) return false;
    const { list, parts } = shown.places, one = list[number], sort = (numbersOf, waiting) => paint({ colours, waitingNumber }, true, false, { numbersOf, waiting });
    const mark = [one.key, shown.places.others, ...list.filter((other, at) => at !== number).map(({ key, from, to }) => key + " " + from + "-" + to), stops.join()].join("|");
    if (!sortedPlace || sortedPlace.mark !== mark) {
      let isWhole = true;
      const own = sort((chunk) => { const timeAt = valuesOf(chunk) && timesOfPlace(chunk, one.key, parts); if (!timeAt) { isWhole = false; return null; } return reachedStops(Float32Array.from({ length: chunk.geometry.count }, (none, tile) => timeAt(tile)), stops); }, stops.length + 2);
      const base = own && isWhole && sort((chunk) => { const values = valuesOf(chunk), numbers = shown.coloursOf(values); if (chunk.hasGaps && shown.isApart && stationNames) markApart(chunk, values, numbers); return isWaitingForSteps(chunk) ? ((isWhole = false), null) : sieve(chunk, sievePlaces(chunk, numbers, shown.restNumber, number), shown.restNumber, waitingNumber); }, waitingNumber);
      if (!base) return false; sortedPlace = { mark, own, base };
    }
    clearTimeout(sortedPlaceTimer); sortedPlaceTimer = setTimeout(() => { sortedPlace = null; }, 3000);
    mapView.recolourBoth(sortedPlace.base, sortedPlace.own, colours, [...[0, ...stops, NaN].map((time) => passesOne(time, one)), true], shown.restNumber, waitingNumber); return true;
  }

  // While the hours change under a finger, the tiles stay where they are. So the pixels are sorted once by their tile; each further hour only looks up colours. After any
  // other painting they are sorted anew. false: not possible here, paint as always.
  let turned = null;                                     // about 8 bytes per pixel: let go of when the picker closes (prepareHours)
  function sortByTile(how) {
    if (turned && turned.of === drawn) return true;
    turned = null; const found = paint(how, true, false, "tiles"); if (found) turned = Object.assign(found, { of: drawn, colourNumbers: new Uint8Array(found.count) }); return Boolean(found);
  }
  function repaintHours({ colours, waitingNumber }, atRest) {
    if (!drawn || !target.size || track.length || drawn.zoom !== mapView.map.getZoom()) return false;
    if (!sortByTile({ colours, waitingNumber }) || atRest && turned.isRough) return false;      // wide tiles have rough edges while a finger turns, and their fine ones again when it rests
    for (const [at, chunk] of turned.owners) { const own = coloursOf(chunk); if (!own) return false; turned.colourNumbers.set(own, at); }
    mapView.recolourTiles(turned, turned.colourNumbers, colours); return true;
  }

  // ---- the workers -----------------------------------------------------------------------------------------------------
  // The H3 id of a tile, as two numbers: the same as highOf and lowOf in tileworker.js.
  function idOf({ region, geometry }, tile) { const position = geometry.positions[tile], isSmall = geometry.small[tile]; return [(((position & 0x3FFF) << 18) | 0x3FFFF | (isSmall ? 0 : 7 << 18)) >>> 0, ((index.regions[region].high & 0x000FFFF0) | 0x08000000 | ((8 + isSmall) << 20) | (position >>> 14)) >>> 0]; }
  const isOnMap = (region) => !drawn || liesIn(region, drawn.box) || Boolean(box) && liesIn(region, box);
  function receive(message, number) {
    if (message.type === "busy") { answerBusy(message); return; } standstill.heard();
    if (message.type === "failed") fail(message.text);
    else if (message.type === "unreadable") searchAnew(byIdentifier(message.place));
    else if (message.type.startsWith("sums")) keptLists.fromWorker(message);
    else if (message.type === "arrived") noteLoading(message.bytes);
    else if (message.type.startsWith("list")) lists.fromWorker(message, number);
    // To the others also when the place has gone meanwhile: one of them may be waiting for these walks, and all its later work with it. Then it forgets them.
    else if (message.type === "walks") workers.forEach((worker, number) => { if (number !== message.place % workers.length) worker.postMessage(message); if (!byIdentifier(message.place)) worker.postMessage({ type: "forget", place: message.place }); });
    else if (message.type === "picture") pictureArrived(message.found);
    else if (message.type === "kept") { const waiting = waitingForKept.get(message.name); if (waiting) waiting.shift()(message.found); if (waiting && !waiting.length) waitingForKept.delete(message.name); }
    else if (message.type === "atPlaces") { const take = evaluations.get(message.request); evaluations.delete(message.request); if (take) take(message); }
    else if (message.type === "access") accessArrived(message).catch((error) => fail(error.message || error));
    else if (message.isPart || message.type === "unpackedPart") partArrived(message);
    else if (message.type === "packed") { const one = byIdentifier(message.place); if (!one) return; one.packed[message.region] = message.bytes; if (!one.isPacking) { if (one.early) packedEarly(one, message.region); return; } partPacked(one, message.region); if (!--one.open) allPacked(one); else packNext(one); }
    else if (message.type === "tiles" || message.type === "outline") {
      if (message.type === "outline" && outlinesOpen) outlinesOpen--;
      const chunk = chunkOf(message.region, message.name), isOutline = message.type === "outline"; if (isOutline && chunk.geometry) return;     // a worker can send tiles before they are asked for: it reads those of a place by itself
      if (chunk.geometry) { const { population, firstStation, reached, knowsSets } = message; Object.assign(chunk.geometry, { population, firstStation, reached, knowsSets, isOutline: false }); chunk.parts = null; chunk.coloursFor = ""; }
      else {
        if (isOutline) Object.assign(message, { isOutline, population: new Uint32Array(0), firstStation: new Int32Array(message.count).fill(-1), reached: new Uint32Array(0) });
        chunk.geometry = message;
      }
      if (isOnMap(message.region)) onChange("tiles"); else if (message.name === "s") onChange("towns"); if (chunk.sums) onChange("values");       // the sums of a kept list can be there before their tiles
      if (isSlowLine() || !isOutline && target.size) look(); else if (!target.size) checkDone(); if (lead || state.isDone) goOnQuietly();
    } else if (message.type === "endWalks") { endWalksOfTiles.set(message.place + "/" + message.tile, message.found); onChange(message.type === "trips" ? "trips" : "waits");
    } else if (message.type === "waits") { waitsOfTiles.set(message.place + "/" + message.tile, message.seconds); onChange("waits");
    } else if (message.type === "picked") { picksOpen.get(message.request)(message.found); picksOpen.delete(message.request);
    } else if (message.type === "hours" || message.type === "trips") { tileAnswers.set(message.type + "/" + message.place + "/" + message.tile + (message.type === "hours" ? "/" + message.timeIs : ""), message.found); onChange("waits");
    } else if (message.type === "nearest") {           // the walks to the stops of additional sets are known: one of them can be the nearest one
      const held = chunks.get(message.region), chunk = held && held[message.name]; if (chunk && hasWalks(chunk)) { Object.assign(chunk.geometry, { firstStation: message.firstStation, reached: message.reached, knowsSets: true }); chunk.parts = null; if (isOnMap(message.region)) onChange("tiles"); }
    } else if (message.type === "minutes") {
      const one = byIdentifier(message.place), held = chunks.get(message.region); if (!one || !held) return;
      for (const [name, minutes] of Object.entries(message.parts)) { const chunk = held[name]; if (!chunk || !chunk.asked.has(one.key)) continue; chunk.asked.delete(one.key); if (chunk.outdated.delete(one.key)) { release(minutes); setTimeout(look, 0); continue; } chunk.minutes.set(one.key, minutes); chunk.ends = null; if (name === "s") { if (bringUpToDate(chunk)) onChange("towns"); } else if (bringUpToDate(chunk) ? isOnMap(message.region) : isWatched(chunk)) onChange(lead ? "tiles" : "values"); }      // towns outside the view: only their list hears of them, also when the map is long done
      if (pointedTile >= 0 && regionOf(pointedTile) === message.region) onChange("pointed");
      if (together) fillSoon();
      if (isWaitingForTimes && !timesComing()) { onChange("times"); packWhenQuiet(); }
      if (isNarrowed && !placesFirst()) look(); else checkDone();
      nextStep();
      if (lead || state.isDone) goOnQuietly();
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
  readPicture().catch(() => { /* told by the first search */ });
  function startWorker(number) {
    const worker = startSurely(new URL("tileworker-76e1e2b537.js?v=76e1e2b537", import.meta.url)); worker.onmessage = (event) => receive(event.data, number); worker.onerror = (event) => fail(event.message || "a worker stopped");
    worker.postMessage({ type: "start", index, folder, engineFile: "tiles-6ce62cacb3.wasm", unpackedMost: limits.unpacked, widestGap: settings.widestGapOnFootMetres, walkingKilometresPerHour: settings.walkingKilometresPerHour, detourFactor: settings.directWalkDetourFactor, noConnection: settings.noConnectionMinutes });
    if (tileSets) worker.postMessage({ type: "sets", tileSets });
    if (towns) worker.postMessage({ type: "towns", found: towns.found });
    workers[number] = worker;
  }
  for (let number = 0; number < limits.workers; number++) { startWorker(number); loadOfWorker.push(0); }

  // ---- when nothing moves any more -----------------------------------------------------------------------------------
  // The workers are asked whether they are busy (standstill.js). If all are idle although values are still to come, new ones take their place and what
  // is open begins again; what is finished stays. The second time in a row without anything finished in between, the visitor is told, with "Try again".
  const waitingForBusy = new Map(); let nextQuestion = 1, restartsInARow = 0;
  function answerBusy({ question, isBusy }) { const resolve = waitingForBusy.get(question); waitingForBusy.delete(question); if (resolve) resolve(isBusy); }
  const askWhetherBusy = (worker) => new Promise((resolve) => { const question = nextQuestion++; waitingForBusy.set(question, resolve); worker.postMessage({ type: "isBusy", question }); });
  const isOpen = () => target.size > 0 && !state.isDone && !state.failure && !lead && !heading;
  function startAgain() {
    console.warn("The calculation stood still; it begins again"); state.restarts = (state.restarts || 0) + 1; waitingForBusy.clear();
    if (++restartsInARow > 2) { restartsInARow = 0; fail("the calculation stood still"); return; }
    endSearch(); lists.giveUp();
    workers.forEach((worker, number) => { worker.terminate(); heldBy[number] = new Map(); startWorker(number); });
    for (const resolves of waitingForKept.values()) for (const resolve of resolves) resolve(null); waitingForKept.clear();
    for (const resolve of waitingForPart.values()) resolve({ counts: null, bytes: null }); waitingForPart.clear(); keptLists.forgetRequests();
    for (const take of evaluations.values()) take(null); evaluations.clear(); outlinesOpen = 0;
    for (const known of [waitsOfTiles, endWalksOfTiles, tileAnswers]) for (const [name, found] of known) if (found === null) known.delete(name);
    for (const chunk of everyChunk()) { chunk.asked.clear(); chunk.outdated.clear(); if (!hasWalks(chunk)) chunk.isAsked = chunk.isOutlineAsked = false; }
    for (const one of [...searches.values()]) {
      if (one.isSearched && one.open) { replaceSearch(one); continue; }                      // packing was under way: part of its times went with the workers
      if (one.position) announcePlace(one);
      if (!one.isSearched) { one.isBegun = one.isAccessAsked = false; if (!one.access && one.isLookedUp) askAccess(one); }
    }
    look(); searchNext(); onChange("search");
  }
  standstill = watchForStandstill({ isOpen, ask: () => [Promise.resolve(isLoading()), ...[...workers, search].filter(Boolean).map(askWhetherBusy)], onStandstill: startAgain });
  return {
    hasResidents: Boolean(index.around), hasNearCity: Boolean(index.nearCity),
    index, folder, tiles, state, chunks, isApartAt, prepare, stopPreparing, isPrepared, isPreparing, colourNumberAt: (tile) => { const place = placeOf(tile), colours = place && coloursOf(place.chunk); return colours ? colours[place.at] : null; },
    // what: the opened start map, or null. Resolves nothing and paints nothing: the page paints.
    setStartMap(what) { startMap = what; },
    startMinutesAt: (tile) => (startMap && tile >= 0 ? startMap.minutesAt(regionOf(tile), positionOf(tile), largeTilesOf(regionOf(tile))) : NaN),
    // The walk from a place to its nearest stop, in seconds: Infinity without any, NaN while it is not known yet.
    nearestWalkOf: (key) => { const one = searches.get(key); return one && one.access ? one.access.seconds.reduce((least, walk) => Math.min(least, walk), Infinity) : NaN; },
    stationOfPlace: (key) => { const one = searches.get(key), first = one && one.access ? one.access.stations[0] : undefined; return first === undefined || !stationNames ? -1 : stationNames[first]; },
    hasOld: () => !isComplete() && [...everyChunk()].some((chunk) => chunk.oldColours && isOnMap(chunk.region)), bytesLoading, hasApart: () => [...everyChunk()].some((chunk) => chunk.colours && chunk.hasApart), want, moved, moving, isMoving: () => track.length > 0, isOverEdge: () => Boolean(drawn) && !contains(drawn.box, mapView.box(0)), headsFor, look, setShown, seekBest, best, shortestIn, shareBetween, eachInView, passesPlaces, passesAll, rangeOfPlace, passesResidents, retryResidents, retryTowns, townOf, sizeOf, retryNear, nearAt, paint, repaintAtStops, repaintPlaceAtStops, repaintHours, prepareHours, timeForShare, range, valueAt, finalValueAt, valuesOf, isComplete,
    // The tiles whose own values are needed wherever the map is: the chosen one, the one of a comparison.
    // time: tiles whose exact value is wanted at every zoom, without the hours behind it.
    time(wanted) { const next = wanted.filter((tile) => tile >= 0); if (next.join() === timedTiles.join()) return; timedTiles = next; state.isDone = false; look(); },
    watch(wanted) { const next = wanted.filter((tile) => tile >= 0); if (next.join() === watchedTiles.join()) return; watchedTiles = next; state.isDone = false; look(); },
    // The value of a tile when all places that count are in it, else null: for a moment after a tap the exact tile may hold only some of them.
    wholeValueAt(tile, orShown) { const place = orShown ? shownPlaceOf(tile, orShown) : placeOf(tile); return place && (hasOnlyValues(place.chunk) || hasSums(place.chunk)) ? valueAt(tile, orShown) : null; },      // orShown "whole": or of the large tile around it
    // Whether the map shows this tile with the time of another one of its group, as it does zoomed out.
    isStandIn(tile) { const exact = placeOf(tile); return !(exact && exact.chunk.values) && Boolean(shownPlaceOf(tile)); },
    // The places counted in the value of a tile now, and what each has there. orShown as in valueAt.
    countedAt(tile, orShown) { const place = orShown ? shownPlaceOf(tile, orShown) : placeOf(tile); return place && place.chunk.sums ? place.chunk.sums.keys() : []; },
    hoursAt(key, tile, orShown) { const place = orShown ? shownPlaceOf(tile, orShown) : placeOf(tile), own = place && place.chunk.minutes.get(key); return own ? own.subarray(HOURS * place.at, HOURS * place.at + HOURS) : lists.hoursAt(key, tile); },
    timeAt(key, tile, parts, orShown) { const place = orShown ? shownPlaceOf(tile, orShown) : placeOf(tile); if (!place) return NaN; const times = timesOf(place.chunk, parts); if (times.has(key, parts)) return times.at(key, place.at, parts);
      const hours = lists.hoursAt(key, tile); if (!hours) return oneTimeAt(place.chunk, key, place.at, parts);
      const own = createPlaceTimes(settings.noConnectionMinutes); own.put(key, hours, parts); return own.at(key, 0, parts); },
    // Whether the time of one place at a tile is known, not only that of all together.
    point, timesComing,
    // For the list of towns (townlist.js).
    get towns() { return { open: openTowns, close: closeTowns, isLoaded: () => Boolean(towns), isDone: () => Boolean(towns) && state.isDone && !lacksTowns(), values: townValues, tileOf: townTile, timesOf: townTimesOf, wantTimes: wantTownTimes, nearbyOf: (town) => towns.steps.get(towns.region[town])[0][towns.row[town]] }; },
    knowsTime(key, tile, orShown) { const place = orShown ? shownPlaceOf(tile, orShown) : placeOf(tile); return Boolean(place) && (place.chunk.minutes.has(key) || Boolean(place.chunk.one && place.chunk.one.of.has(key)) || Boolean(lists.hoursAt(key, tile))); },
    keepOneTime(parts) { oneTimeFor = parts; },
    waitsAt, endWalksAt, tracingOf, isLong, bringExample, setTime, timeIs: () => timeIs, longestNearBest,
    hoursAsideAt: (key, tile) => askOfTile("hours", key, tile), tripsAt: (key, tile) => askOfTile("trips", key, tile), timesAtStations, partsOfStations, wantAside: (tile, jobs) => { if (jobs.length) stopPreparing(); aside.want(tile, jobs); if (isQuietPart() && aside.hasWork()) searchNext(); }, asideStateOf: aside.stateOf, asideNow: aside.now, asideTimes: aside.times, asideKeys: aside.keys, isMetered, get spotTrips() { return { ...spotTrips, want: (next) => { if (next) stopPreparing(); spotTrips.want(next); } }; }, get listWeek() { return { ...listWeek, want: (next) => { isListWeekWanted = Boolean(next); if (next) stopPreparing(); listWeek.want(next); } }; },
    valueForShares(tile, shares, orShown) { const place = orShown ? shownPlaceOf(tile, orShown) : placeOf(tile); return place && place.chunk.sums ? place.chunk.sums.valueAt(place.at, shares) : NaN; },
    // The fewest places any coloured part in view holds: while a further place is worked in, parts with and without it stand side by side.
    fewestInView() { let fewest = target.size; for (const [region, name] of neededChunks()) { const held = chunks.get(region), chunk = held && held[name]; if (!chunk || !chunk.sums || pictureOf(chunk)) continue; const count = [...chunk.sums.keys()].filter((key) => target.has(key)).length; if (count) fewest = Math.min(fewest, count); } return fewest; },
    // The keys of the places that are in the values of the view, wherever they have arrived first.
    countedInView() { const found = new Set(); for (const [region, name] of neededChunks()) { const held = chunks.get(region), sums = held && held[name] && held[name].sums; if (sums) for (const key of sums.keys()) if (target.has(key)) found.add(key); if (held && held[name] && hasOnlyValues(held[name])) return new Set(target.keys()); } return found; },
    isSearchReady: () => Boolean(search),
    keepTimes(on) { wantsTimes = on; state.isDone = false; look(); },
    chunksInView: () => [...neededChunks()],
    listProgress: () => lists.progress() || togetherProgress(), describeList: () => lists.describe(),
    searchesLeft: () => state.waitingSearches + (state.searching && !isPreparing() && !isResting() ? 1 : 0),
    drawn: () => drawn, limits,
    // Every file of the tiles and of the timetables in this version, or null when the timetables' list could not be read: what is kept besides them is outdated.
    async currentFiles() {
      const regions = await loadingRegions().catch(() => null); if (!regions) return null;
      const found = [], collect = (value) => { if (typeof value === "string") { if (value.startsWith("data/")) found.push(...value.split(" ")); } else if (value && typeof value === "object") Object.values(value).forEach(collect); }; collect(regions);
      for (const region of index.regions) for (const file of [region.a, region.b, region.c, region.s, region.names, region.cities, ...(region.setWalks || []).flatMap((walks) => [walks.coarse, walks.file])]) if (file) found.push(folder + file);
      for (const set of regions.tileSets || []) found.push(folder + set.order);
      if (index.startMap) found.push(folder + index.startMap);
      const ofTowns = towns ? towns.found : await downloadJson(folder + "towntiles.json").catch(() => null); if (ofTowns) found.push(...[ofTowns, ...Object.values(ofTowns.sets)].map(({ file }) => folder + file));
      found.push(...new Set(ownShapeFiles.map((file) => folder + file)));
      if (index.example) found.push(folder + index.example);
      if (index.around) { const around = await loadAround().catch(() => { aroundLoading = null; return null; }); if (!around) return null; found.push(...[around.far, ...around.files].map((file) => folder + file)); }
      if (index.nearCity) { const near = await loadNear().catch(() => { nearLoading = null; return null; }); if (!near) return null; found.push(...[...near.far, ...near.files.flat()].map((file) => folder + file)); }
      return [...found, ...Object.values(FIRST_FILES).map((file) => folder + file)];
    },
    // What is kept in this browser. After clear() nothing of it is left, and searches begun before are not kept any more.
    usageOfKept: async () => { const usage = await (await openKept()).usage(); return usage.count && await keeper.isKept() ? { ...usage, count: usage.count - 1 } : usage; },      // the picture is no search
    clearKept: async () => { clears++; keptLists.clear(); const store = await openKept(); keeper.forget(pictureName()); return store.clear(); },
  };
}
