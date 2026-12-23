// Prototype: all countries always on. Only the tiles in view are loaded and worked out, as finely as the screen can show them.
//     ?places=52.525,13.369;48.14,11.56&direction=from&day=weekday
import { settings } from "./settings.js";
import { createMapView, CREDITS, GERMAN_CREDITS } from "./mapview.js";
import { COLOUR_LIST, colourNumbersOf } from "./combine.js";
import { downloadJson, fetchDataFile, usualSpeed } from "./data.js";
import { describeCountries, loadCountryIndex } from "./countries.js";
import { loadRegions } from "./regions.js";
import { cornersOf, mercatorHeight } from "./tiles.js";

const h3 = globalThis.h3, asked = new URLSearchParams(location.search), CLASSES = ["a", "b", "c"], HOURS = 24;
const STARTS = [["Berlin", "52.525,13.369"], ["Hamburg", "53.553,10.006"], ["Munich", "48.140,11.558"], ["Copenhagen", "55.673,12.565"], ["Prague", "50.083,14.435"], ["Utrecht", "52.089,5.110"]];
const placesAsked = (asked.has("places") ? asked.get("places") : STARTS[0][1]).split(";").filter(Boolean).map((text) => text.split(",").map(Number)), direction = asked.get("direction") || "from", kindOfDay = asked.get("day") || "weekday";
const isPhone = matchMedia("(pointer: coarse) and (max-width: 700px)").matches, workerCount = isPhone ? 2 : Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 2) - 1));
const element = (name) => document.getElementById(name), addressOf = (places) => "?places=" + places + "&direction=" + direction;
// Shown on the page as well as in the console: whoever tries the page on a phone sees no console.
function showProblem(text) { marks.failed = text; console.error(text); element("problem").hidden = false; element("problem").textContent = (/memory|allocat|RangeError/i.test(text) ? "This device has too little free memory for the trial. " : "The trial stopped. ") + "(" + String(text).split("\n")[0] + ")"; }
const marks = { firstTiles: 0, firstColours: 0, finished: 0, searches: [], paints: [], refreshes: [], settled: [] };
settings.tileInnerRadiusMetres /= Math.sqrt(7); settings.tileOuterRadiusMetres /= Math.sqrt(7);

let everything = false;          // for the comparison: every region with all its tiles
let index = null, order = null, box = null, level = 7, wantedRegions = [], paintedBox = null, paintedZoom = -1, movedAt = 0;
const chunks = new Map();        // region -> { a: { geometry, minutes: Map(place -> Uint16Array), asked: Set of places }, ... }
const places = [];               // { name, weight, position, isHome, profiles: null or { raw, open, packed } }
// The timetables are cut into search regions of their own (web/regions.js of the timetables). partOfStation: today's number of a station -> its search region.
// partsOf: tile region -> the search regions its own stations lie in; a tile region can be worked out once those of all its needs are there.
let partOfStation = null, numberInPart = null, partsOf = null, waitsFor = null;
const workers = [], loadOfWorker = [];
const shares = new Array(HOURS).fill(1 / HOURS);
const chunkOf = (region, name) => { let chunk = chunks.get(region); if (!chunk) chunks.set(region, chunk = { worker: -1 }); return chunk[name] || (chunk[name] = { geometry: null, minutes: new Map(), sums: null, have: 0, asked: new Set(), values: null, seenAt: 0 }); };
const workerFor = (region) => { const chunk = chunks.get(region); if (chunk.worker < 0) { chunk.worker = loadOfWorker.indexOf(Math.min(...loadOfWorker)); loadOfWorker[chunk.worker] += index.regions[region].tiles; } return workers[chunk.worker]; };

const mapView = createMapView("map", { onSelect() {}, onPoint() {}, onPointLeft() {}, onMoved: () => { look(); paint(false); }, onMoving: () => paint(false, true), onBackground() {} });

// How fine the tiles have to be: the finest cells that are still about two screen points wide.
function levelOfZoom(zoom) { const pointsPerDegree = 512 * 2 ** zoom / 360, narrowest = settings.narrowestCellPoints || 1.9; return 0.0132 * pointsPerDegree / Math.sqrt(7) >= narrowest ? 9 : 0.0132 * pointsPerDegree >= narrowest ? 8 : 7; }
const classesOfLevel = (of) => CLASSES.slice(0, of - 6);

function regionsIn(bounds) {
  const middle = [(bounds.south + bounds.north) / 2, (bounds.west + bounds.east) / 2], found = [];
  index.regions.forEach((region, number) => { const [south, west, north, east] = region.box; if (region.tiles && south <= bounds.north && north >= bounds.south && west <= bounds.east && east >= bounds.west) found.push(number); });
  const distance = (number) => (index.regions[number].middle[0] - middle[0]) ** 2 + ((index.regions[number].middle[1] - middle[1]) * 0.6) ** 2;
  return found.sort((one, other) => distance(one) - distance(other));
}
// Asks for what the view lacks: coarse before fine, the middle of the view before its edge.
function look() {
  if (!index || !workers.length) return;
  movedAt = performance.now(); box = mapView.box(settings.paintedMarginShare); level = levelOfZoom(mapView.map.getZoom()); wantedRegions = regionsIn(box);
  if (everything) { level = 9; wantedRegions = index.regions.map((region, number) => number).filter((number) => index.regions[number].tiles); }
  const now = performance.now();
  for (const name of classesOfLevel(level)) for (const region of wantedRegions) {
    if (!index.regions[region][name]) continue;
    const chunk = chunkOf(region, name); chunk.seenAt = now;
    if (!chunk.geometry && !chunk.isAsked && !places.some((place) => place.profiles)) { chunk.isAsked = true; workerFor(region).postMessage({ type: "load", region, classes: [name] }); }
    for (const [number, place] of places.entries()) if (place.profiles && !chunk.asked.has(number) && isSearched(place, region)) { chunk.asked.add(number); workerFor(region).postMessage({ type: "work", place: number, region, classes: [name], profiles: index.regions[region].needs.map((need) => profileOf(place, need)) }); }
  }
  if (!everything) forgetFarChunks();
}
const isSearched = (place, region) => waitsFor[region].every((part) => place.profiles.raw[part] || place.profiles.packed.length === index.regions.length);
// The profiles of a place at the stations of one region: put together from what the search regions handed over, or packed (tileworker.js) once that is done.
function profileOf(place, region) {
  const { raw, packed } = place.profiles;
  if (packed[region]) return { region, packed: packed[region] };
  const { firstStation, stations } = index.regions[region], counts = new Uint32Array(stations);
  let total = 0;
  for (let station = 0; station < stations; station++) { const today = order[firstStation + station], count = raw[partOfStation[today]].counts[numberInPart[today]]; counts[station] = count; total += count + (count & 1); }
  const pairs = new Int32Array(2 * total);
  for (let station = 0, at = 0; station < stations; station++) {
    const count = counts[station]; if (!count) continue;
    const today = order[firstStation + station], part = raw[partOfStation[today]], from = 2 * part.starts[numberInPart[today]];
    pairs.set(part.pairs.subarray(from, from + 2 * count), at); at += 2 * (count + (count & 1));
  }
  return { region, counts, pairs };
}
// When a view is complete the workers pack the profiles, about a fifth of the size; the long lists then go.
function packProfiles() {
  for (const [number, place] of places.entries()) if (!place.profiles.isPacking && place.profiles.isSearched) {
    place.profiles.isPacking = true; place.profiles.open = index.regions.length;
    index.regions.forEach((region, at) => { const { counts, pairs } = profileOf(place, at); workers[at % workers.length].postMessage({ type: "pack", place: number, region: at, counts, pairs }, [counts.buffer, pairs.buffer]); });
  }
}
function packed({ place, region, bytes }) {
  const { profiles } = places[place]; profiles.packed[region] = bytes;
  if (!--profiles.open) { profiles.raw = []; marks.packedMegabytes = profiles.packed.reduce((sum, one) => sum + one.length, 0) / 1e6; marks.packedPlaces = (marks.packedPlaces || 0) + 1; }
}
// Results of regions out of view go when many are held; the profiles stay, so coming back needs no search.
function forgetFarChunks() {
  const most = isPhone ? 300000 : 1200000; let held = 0; const old = [];
  for (const [region, chunk] of chunks) for (const name of CLASSES) if (chunk[name] && chunk[name].geometry) { held += chunk[name].geometry.count; if (chunk[name].seenAt < movedAt) old.push([chunk[name].seenAt, region, name, chunk[name].geometry.count]); }
  old.sort((one, other) => one[0] - other[0]);
  for (const [, region, name, count] of old) { if (held <= most) break; held -= count; const chunk = chunks.get(region); workers[chunk.worker].postMessage({ type: "drop", region, name }); delete chunk[name]; }
}
const isOpen = () => wantedRegions.some((region) => classesOfLevel(level).some((name) => index.regions[region][name] && places.some((place, number) => { const chunk = chunkOf(region, name); return chunk.have < places.length; })));

// One value per tile of a chunk: the mean over the counted hours and the places. NaN: a place has no connection in a counted hour.
function valuesOf(chunk) {
  if (chunk.values || !places.length || chunk.have < places.length) return chunk.values;
  const { count } = chunk.geometry, values = new Float32Array(count), hours = shares.map((share, hour) => hour).filter((hour) => shares[hour] > 0), weightSum = places.reduce((sum, place) => sum + place.weight, 0);
  if (chunk.sums) for (let tile = 0, base = 0; tile < count; tile++, base += HOURS) { let sum = 0; for (const hour of hours) sum += shares[hour] * chunk.sums[base + hour]; values[tile] = sum / weightSum; }
  else for (const [number, minutes] of chunk.minutes) for (let tile = 0, base = 0; tile < count; tile++, base += HOURS) {
    let sum = 0;
    for (const hour of hours) { const value = minutes[base + hour]; sum += value >= settings.noConnectionMinutes ? NaN : shares[hour] * value; }
    values[tile] += places[number].weight * sum / weightSum;
  }
  chunk.colours = colourNumbersOf(values);
  return (chunk.values = values);
}
// With few places each keeps its own minutes, so that a changed weight costs nothing; with more only their sums are held.
function takeMinutes(chunk, place, minutes) {
  if (!chunk.asked.has(place)) return;                                   // forgotten and not asked for again
  const add = (one, own) => { const { weight } = places[one], { sums } = chunk; for (let at = 0; at < own.length; at++) sums[at] += own[at] >= settings.noConnectionMinutes ? NaN : weight * own[at]; };
  chunk.have++; chunk.values = null;
  if (placesAsked.length <= 3) { chunk.minutes.set(place, minutes); return; }
  if (!chunk.sums) chunk.sums = new Float32Array(minutes.length);
  add(place, minutes);
}
let paintTimer = 0;
const paintSoon = () => { if (!paintTimer) paintTimer = setTimeout(() => { paintTimer = 0; paint(true); }, 80); };
function paint(evenIfUnmoved, whileMoving) {
  if (!index) return;
  const visible = mapView.box(0), zoom = mapView.map.getZoom();
  if (!evenIfUnmoved && paintedBox && (whileMoving ? Math.abs(paintedZoom - zoom) < settings.zoomChangeThatRepaintsWhileMoving : paintedZoom === zoom) && visible.west >= paintedBox.west && visible.east <= paintedBox.east && visible.south >= paintedBox.south && visible.north <= paintedBox.north) return;
  const began = performance.now(), into = mapView.box(settings.paintedMarginShare), shown = levelOfZoom(zoom);
  // Every region as fine as it is ready, at most as fine as the zoom asks; coarser cells are painted first.
  const pieces = [];
  for (const region of regionsIn(into)) {
    const chunk = chunks.get(region); if (!chunk) continue;
    let ready = 6;
    for (const name of classesOfLevel(shown)) { if (!index.regions[region][name]) { ready++; continue; } const one = chunk[name]; if (!one || !one.geometry || (places.length && !valuesOf(one) && ready > 6)) break; ready++; }
    if (ready > 6) for (const name of classesOfLevel(ready)) if (chunk[name] && chunk[name].geometry) pieces.push({ chunk: chunk[name], ready });
  }
  pieces.sort((one, other) => one.ready - other.ready);
  const count = pieces.reduce((sum, { chunk }) => sum + chunk.geometry.count, 0), longitudes = new Int32Array(count), heights = new Float64Array(count), numbers = new Uint8Array(count), kinds = new Uint8Array(count), owners = [];
  const grey = COLOUR_LIST.length; let at = 0, coloured = 0;
  for (const { chunk, ready } of pieces) {
    const { geometry } = chunk, drawn = geometry.drawn[ready], length = geometry.count;
    if (!drawn.heights) { drawn.heights = new Float64Array(length); for (let tile = 0; tile < length; tile++) drawn.heights[tile] = mercatorHeight(drawn.latitudeE7[tile] / 1e7); }
    longitudes.set(drawn.longitudeE7, at); heights.set(drawn.heights, at);
    const values = valuesOf(chunk); if (values) { numbers.set(chunk.colours, at); coloured += length; } else numbers.fill(grey, at, at + length);
    if (ready < 9) kinds.fill(ready - 7, at, at + length); else for (let tile = 0; tile < length; tile++) kinds[at + tile] = 1 + geometry.small[tile];
    owners.push([at, chunk, ready]); at += length;
  }
  const colours = [...COLOUR_LIST, settings.notCalculatedYetColour];
  const cellOf = (tile, resolution) => { let owner = owners.length - 1; while (owners[owner][0] > tile) owner--; const [first, chunk] = owners[owner], cell = [chunk.geometry.low[tile - first], chunk.geometry.high[tile - first]]; return resolution ? h3.cellToParent(cell, resolution) : cell; };
  const cornersOfCell = (cell) => { const ring = h3.cellToBoundary(cell), corners = new Float64Array(2 * ring.length); ring.forEach(([latitude, longitude], corner) => { corners[2 * corner] = longitude; corners[2 * corner + 1] = mercatorHeight(latitude); }); return corners; };
  const cornersOfTile = (tile) => cornersOfCell(cellOf(tile, [7, 8, 0][kinds[tile]]));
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
      if (isFine && ((chunk.geometry.low[tile] >>> 18) & 7) === 0) { let around = kept.get("u" + tile); if (!around) kept.set("u" + tile, around = cornersOfCell(cellOf(first + tile, 8))); put(under, colour, around); }
    }
    mapView.paintHexagons(into, [under, coarse, fine], mapView.map.getZoom() >= settings.tileLines.fromZoom ? settings.tileLines : false);
  }
  paintedBox = into; paintedZoom = zoom; marks.paints.push(performance.now() - began); if (marks.paints.length > 200) marks.paints.shift(); marks.paintedTiles = count;
  if (count && !marks.firstTiles) marks.firstTiles = performance.now(); if (coloured && !marks.firstColours) marks.firstColours = performance.now();
  const isDone = places.length === placesAsked.length && !isOpen();
  if (isDone && places.length && !marks.finished) marks.finished = performance.now();
  if (isDone && places.length) packProfiles();
  element("status").textContent = marks.finished ? `First colours after ${(marks.firstColours / 1000).toFixed(1)} s, first view complete after ${(marks.finished / 1000).toFixed(1)} s. ${isDone ? "" : "Working …"}` : `Working … ${(performance.now() / 1000).toFixed(0)} s`;
}

function receive(message) {
  if (message.type === "failed") { showProblem(message.text); return; }
  if (message.type === "packed") { packed(message); return; }
  if (message.type === "tiles") { chunkOf(message.region, message.name).geometry = message; if (!places.length) paintSoon(); return; }
  if (message.type === "minutes") { for (const [name, minutes] of Object.entries(message.parts)) { takeMinutes(chunkOf(message.region, name), message.place, minutes); } if (!isOpen()) { clearTimeout(paintTimer); paintTimer = 0; paint(true); marks.settled.push(performance.now() - movedAt); } else paintSoon(); }
}
async function start() {
  const manifestLoading = downloadJson("manifest.json"), orderLoading = fetchDataFile("regions/stations-map.bin");
  index = await downloadJson("regions/index.json");
  for (const region of index.regions) { const ring = h3.cellToBoundary(region.cell); region.middle = h3.cellToLatLng(region.cell); region.box = [Math.min(...ring.map((one) => one[0])) - 0.1, Math.min(...ring.map((one) => one[1])) - 0.15, Math.max(...ring.map((one) => one[0])) + 0.1, Math.max(...ring.map((one) => one[1])) + 0.15]; }
  for (let number = 0; number < workerCount; number++) {
    const worker = new Worker("tileworker.js", { type: "module" }); worker.onmessage = (event) => { if (event.data.type === "access") accessArrived(event.data); else receive(event.data); }; worker.onerror = (event) => receive({ type: "failed", text: event.message });
    worker.postMessage({ type: "start", index, folder: "regions/", engineFile: "tiles.wasm", widestGap: settings.widestGapOnFootMetres, walkingKilometresPerHour: settings.walkingKilometresPerHour, detourFactor: settings.directWalkDetourFactor });
    workers.push(worker); loadOfWorker.push(0);
  }
  look();
  const manifest = await manifestLoading, countryIndex = await loadCountryIndex(manifest), countries = describeCountries(countryIndex, Object.keys(countryIndex.countries), manifest, true);
  const text = (value) => String(value).replace(/[&<>"]/g, (letter) => `&#${letter.charCodeAt(0)};`), link = (source) => `<a href="${text(source.url)}" target="_blank" rel="noopener">${text(source.publisher)}</a>, <a href="${text(source.licence_url)}" target="_blank" rel="noopener">${text(source.licence)}</a>`;
  mapView.showCredits("Libraries: MapLibre GL JS (BSD 3-Clause), h3-js (Apache 2.0) · " + CREDITS + "<br><b>Germany</b>: " + GERMAN_CREDITS + countries.keys.map((key) => { const country = countryIndex.countries[key]; return `<br><b>${text(country.name)}</b>: timetable ${link(country.timetable)}, residents ${link(country.residents_source)}`; }).join(""));
  if (!placesAsked.length) return;
  mapView.setPlaceMarkers(placesAsked.map(([latitude, longitude], number) => ({ latitude, longitude, label: String(number + 1), title: "" })), "pin", "thin");
  const regions = await loadRegions(countries, manifest);
  if (!regions) throw new Error("regions.json does not belong to these timetables");
  const search = new Worker("regionsearch.js", { type: "module" }), partLoading = fetchDataFile(regions.partOfStation).then((bytes) => new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate"))).arrayBuffer());
  search.postMessage({ type: "start", regions, countries: null, tiles: null, ticketMode: "all", tableKinds: [kindOfDay, kindOfDay, kindOfDay], helperCount: Number(asked.get("helpers")) || (isPhone ? 2 : 3), usualSpeed: usualSpeed() });
  order = new Int32Array(await orderLoading); partOfStation = new Uint8Array(await partLoading);
  numberInPart = new Uint16Array(partOfStation.length); const inPart = new Uint32Array(regions.regions.length);
  for (let station = 0; station < partOfStation.length; station++) numberInPart[station] = inPart[partOfStation[station]]++;
  partsOf = index.regions.map(({ firstStation, stations }) => { const parts = new Set(); for (let station = firstStation; station < firstStation + stations; station++) parts.add(partOfStation[order[station]]); return [...parts]; });
  waitsFor = index.regions.map((region) => [...new Set((region.needs || []).flatMap((need) => partsOf[need]))]);
  const found = [];
  accessArrived = ({ place, found: access }) => {
    if (!access) { showProblem("There is no tile at this place"); return; }
    found[place] = access;
    search.postMessage({ type: "search", identifier: place, direction, stations: access.stations.map((station) => order[station]), seconds: access.seconds, firstRegions: [...new Set(wantedRegions.flatMap((region) => waitsFor[region]))] });
  };
  placesAsked.forEach(([latitude, longitude], place) => { const idOf = (resolution) => { const cell = h3.latLngToCell(latitude, longitude, resolution), high = parseInt(cell.slice(0, 7), 16), low = parseInt(cell.slice(7), 16); return [cell, high, low]; }, candidates = [9, 8].map((resolution) => { const [, high, low] = idOf(resolution); return [((high & 0xF) << 14) | (low >>> 18), resolution]; });
    const region = index.regions.findIndex((one) => one.cell === h3.cellToParent(idOf(9)[0], 3)); chunkOf(region, "a"); workerFor(region).postMessage({ type: "accessOf", place, region, candidates }); });
  search.onmessage = ({ data }) => {
    if (data.type === "failed") receive(data);
    if (data.type === "ready") { marks.searchReady = performance.now(); marks.loadSeconds = data.loadSeconds; }
    // The surroundings searched alone come first and can still improve: left out, so that no value changes on the screen.
    if (data.type === "profiles" && data.isFinal) {
      let place = places.find((one) => one.identifier === data.identifier);
      if (!place) {
        const { position, isHome } = found[data.identifier], number = places.length;       // the places are numbered in the order in which their searches answer
        places.push(place = { identifier: data.identifier, name: "p" + data.identifier, weight: 1, position, isHome, profiles: { raw: [], packed: [], isSearched: false } });
        for (const worker of workers) worker.postMessage({ type: "place", place: number, position, direction, isHome });
        for (const chunk of chunks.values()) for (const name of CLASSES) if (chunk[name]) chunk[name].values = null;
        if (!marks.firstProfiles) marks.firstProfiles = performance.now();
      }
      const starts = new Uint32Array(data.counts.length + 1); for (let station = 0; station < data.counts.length; station++) starts[station + 1] = starts[station] + data.counts[station] + (data.counts[station] & 1);
      place.profiles.raw[data.region] = { counts: data.counts, pairs: data.pairs, starts }; marks.profileMegabytes = (marks.profileMegabytes || 0) + data.pairs.byteLength / 1e6;
      look();
    }
    if (data.type === "searched") {
      marks.searches.push(data.seconds); marks.engineMegabytes = data.memoryBytes / 1e6; marks.searched = performance.now();
      places.find((one) => one.identifier === data.identifier).profiles.isSearched = true;
      if (places.length === placesAsked.length && places.every((place) => place.profiles.isSearched)) { search.terminate(); paint(true); }
    }
  };
}
let accessArrived = () => {};
globalThis.prototypePage = { bringEverything() { everything = true; look(); }, marks, map: mapView.map, chunks, places, isDone: () => Boolean(marks.finished) && !isOpen(), get index() { return index; }, levelOfZoom, look, valuesOf, cornersOf, shares };
element("what").textContent = `14 countries at once. One place, ${direction === "from" ? "from there" : "to there"}, ${kindOfDay}, all connections.`;
element("scale").innerHTML = COLOUR_LIST.slice(0, -1).map((colour) => `<span style="background:${colour}"></span>`).join("");
for (const [name, places] of [...STARTS, ["Middle of the map", ""]]) {
  const link = document.createElement("a"); link.textContent = name; link.href = addressOf(places); element("choices").append(link, " ");
  if (!places) link.onclick = () => { const middle = mapView.map.getCenter(); link.href = addressOf(middle.lat.toFixed(5) + "," + middle.lng.toFixed(5)); };
}
const ticking = setInterval(() => { if (marks.finished || marks.failed) clearInterval(ticking); else element("status").textContent = `Working … ${(performance.now() / 1000).toFixed(0)} s`; }, 500);
const copy = document.createElement("button"); copy.type = "button"; copy.textContent = "Copy result"; element("choices").append(document.createElement("br"), copy);
copy.onclick = async () => {
  const seconds = (moment) => (moment ? (moment / 1000).toFixed(1) + " s" : "not reached"), later = marks.settled.slice(-20).map((one) => (one / 1000).toFixed(1)).join(" ");
  const line = `Trial, 14 countries, ${placesAsked.join(";")} ${direction}: tiles ${seconds(marks.firstTiles)}, first colours ${seconds(marks.firstColours)}, view complete ${seconds(marks.finished)}, search ${seconds(marks.searched)}; after moves ${later || "none"} s; ${innerWidth}x${innerHeight}, ${navigator.hardwareConcurrency} cores, ${marks.failed || "no failure"}; ${navigator.userAgent}`;
  try { await navigator.clipboard.writeText(line); copy.textContent = "Copied"; } catch (error) { prompt("Copy this line", line); }
};
start().catch((error) => showProblem(String(error.stack || error)));
