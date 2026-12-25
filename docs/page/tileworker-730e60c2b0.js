// Works out the tiles of some regions for the page, from the profiles of the places. Holds no timetable.
// In:  { type: "start", index, folder, engineFile, unpackedMost, widestGap, walkingKilometresPerHour, detourFactor }
//      { type: "place", place, position: [latitudeE7, longitudeE7], access: { stations, seconds }, direction, isHome, worksOutWalks }      a place; one worker finds its walks across land
//      { type: "walks", place, walks }                          and answers with the same message, which goes to the others
//      { type: "sets", tileSets }         the additional sets (regionsets.js), once, before any work for a place
//      { type: "work", place, region, classes: ["a", ...], profiles: [{ region, stations, numbers, bytes } (shorttimes.js) or { region, packed }, ...] }   of the regions in needs, in their order
//          a region of profiles without its times: the worker still has them; bytes may hold only some stations and are added to what it has
//      { type: "pack", place, region, stations, numbers, bytes }   answered by { type: "packed", place, region, bytes }
//      { type: "forget", place }
//      { type: "rest" }                   nothing to do for now: the times kept for neighbours are let go
//      { type: "findPicture", version }      answered by { type: "picture", found }: the colours of the last visit (keptpicture.js), or null
//      { type: "packSums", request, sums, gaps }, { type: "unpackSums", request, packed }      the sums of a kept list (keptlists.js); do not wait for the calculations
//      { type: "findKept", name, version }   answered by { type: "kept", name, found }: what keptsearches.js holds of a search, or null
//      { type: "outline", region, classes }   answered by { type: "outline", region, name, ... } per class: "tiles" without what comes from the walks
// Out: { type: "started" }, { type: "tiles", region, name, ... } once per region and class, { type: "minutes", place, region, parts: { a: Uint16Array of 24 per tile } }
import { asStep, isGettingOn } from "./progress-730e60c2b0.js?v=730e60c2b0";
import { keepWithinKnownWalks } from "./directwalk-730e60c2b0.js?v=730e60c2b0";
import { createListWork } from "./listwork-730e60c2b0.js?v=730e60c2b0";
import { download, fetchDataFile, isLoading, onLoading, readContainerDirectory, release, sendThrough, unpackStream } from "./data-730e60c2b0.js?v=730e60c2b0";
import { facesOf, middles, planeOf } from "./middles-730e60c2b0.js?v=730e60c2b0";
import { inflate, openKeptSearches } from "./keptsearches-730e60c2b0.js?v=730e60c2b0";
import { LIST_MARK, packSums, unpackSums } from "./keptlists-730e60c2b0.js?v=730e60c2b0";
import { openKeptPicture } from "./keptpicture-730e60c2b0.js?v=730e60c2b0";
import { joinSets, joinTowns, withSetWalks } from "./regionsets-730e60c2b0.js?v=730e60c2b0";
import { CHANGE_BITS, CHANGE_LIMIT, CHANGE_MASK, CHANGE_SECONDS, quickestTrips } from "./quickesttrips-730e60c2b0.js?v=730e60c2b0";
import { placesOfTimes, readTimes } from "./shorttimes-730e60c2b0.js?v=730e60c2b0";
const NEVER = 0x3fffffff, DAY_SECONDS = 86400, EARTH_RADIUS_METRES = 6371008.8;
// The H3 library is no module; it is run as a plain script.
let h3 = null;
const h3Ready = download("../vendor/h3-js.umd.js").then(({ buffer }) => new TextDecoder().decode(buffer)).then((text) => { (0, eval)(text); h3 = globalThis.h3; });
let engineIsReady = null; const engineReady = new Promise((resolve) => { engineIsReady = resolve; });
let faces = null, engine = null, index = null, folder = "", settings = null;
const regions = new Map(), places = new Map(), containers = new Map();

// What could not be loaded is not remembered: "Try again" asks for it afresh.
const containerOf = (file) => { if (!containers.has(file)) { const loading = fetchDataFile(folder + file).then(readContainerDirectory); containers.set(file, loading); loading.catch(() => containers.delete(file)); } return containers.get(file); };
// Which tiles a region has: position (18 bits: the digits 4 to 9 of the H3 id), kind (bit 0: small, bit 1: German), and the class of each.
// The whole list of a region is only needed to read its blocks: the last few are kept (with all of Europe in view it would be 70 MB a
// worker). What a region's blocks are stays in blocksOf, which all its shapes share.
// Only a few are unpacked at a time: a view of all Europe asks for 230 at once, and WebKit does not give back what that takes.
let unpacking = 0; const turns = [];
const myTurn = () => (unpacking < 3 ? (unpacking++, Promise.resolve()) : new Promise((resolve) => turns.push(resolve)));
const turnOver = () => { const next = turns.shift(); if (next) next(); else unpacking--; };
// The tiles of a region's towns stand in the file of the towns itself: the list of all its tiles is not needed for them, which spares unpacking 12 million.
const townShapes = new Map();
async function townShapeOf(region) {
  if (townShapes.has(region)) return townShapes.get(region);
  await h3Ready; const bytes = await unpackStream(await containerOf(index.regions[region].s), "k" + region), count = index.regions[region].towns, positions = new Uint32Array(count), kinds = new Uint8Array(count);
  if (bytes.length !== 4 * count) throw new Error("The file of the towns is damaged");
  for (let tile = 0, key = 0; tile < count; tile++) { key += bytes[tile] | (bytes[count + tile] << 8) | (bytes[2 * count + tile] << 16); positions[tile] = key >>> 1; kinds[tile] = bytes[3 * count + tile]; }
  const shape = { positions, kinds, numbers: { s: Uint32Array.from(positions, (nothing, tile) => tile) }, high: highIn(region) }; townShapes.set(region, shape); return shape;
}
const highIn = (region) => parseInt(index.regions[region].cell.slice(0, 7), 16);
const SHAPES_KEPT = 8, blocksOf = new Map();           // region -> { a, b, c }: blocks, or the promises of them
async function shapeOf(region) {
  if (regions.has(region)) { const known = regions.get(region); regions.delete(region); regions.set(region, known); return known; }
  if (!blocksOf.has(region)) blocksOf.set(region, {});
  const loading = (async () => {
    await h3Ready; await myTurn();
    try {
      const bytes = await unpackStream(await containerOf(index.regions[region].shape || index.shapes || "shapes.bin"), String(region)), count = bytes.length / 4, positions = new Uint32Array(count), kinds = bytes.slice(0, count), classOf = new Uint8Array(count), counts = [0, 0, 0];
      let position = 0, last7 = -1, last8 = -1;
      for (let tile = 0; tile < count; tile++) {
        position += bytes[count + tile] | (bytes[2 * count + tile] << 8) | (bytes[3 * count + tile] << 16); positions[tile] = position;
        const of7 = position >>> 6, of8 = position >>> 3;
        counts[classOf[tile] = of7 !== last7 ? 0 : of8 !== last8 ? 1 : 2]++; last7 = of7; last8 = of8;
      }
      const lists = counts.map((length) => new Uint32Array(length)), filled = [0, 0, 0];
      for (let tile = 0; tile < count; tile++) { const own = classOf[tile]; lists[own][filled[own]++] = tile; }
      release(bytes, classOf);
      return { positions, kinds, numbers: { a: lists[0], b: lists[1], c: lists[2] }, high: highIn(region), blocks: blocksOf.get(region) };
    } finally { turnOver(); }
  })();
  regions.set(region, loading); while (regions.size > SHAPES_KEPT) regions.delete(regions.keys().next().value);
  loading.catch(() => { if (regions.get(region) === loading) regions.delete(region); });
  return loading;
}
// The H3 id of a tile: the region's first digits, its own six, and 7 for every digit it does not have.
const highOf = (shape, position, resolution) => ((shape.high & 0x000FFFF0) | 0x08000000 | (resolution << 20) | (position >>> 14)) >>> 0;
const lowOf = (position, resolution) => (((position & 0x3FFF) << 18) | 0x3FFFF | (resolution < 9 ? 7 << 18 : 0) | (resolution < 8 ? 7 << 21 : 0)) >>> 0;
const middleOf = (shape, position, resolution) => { const [latitude, longitude] = h3.cellToLatLng([lowOf(position, resolution), highOf(shape, position, resolution)]); return [Math.round(latitude * 1e7), Math.round(longitude * 1e7)]; };
// The middles of many cells at once (middles.js). resolutionOf(tile): 9, 8 or 7. Near the corners of the H3 grid the library is asked for each.
function middlesOf(shape, positions, resolutionOf) {
  const count = positions.length, latitudeE7 = new Int32Array(count), longitudeE7 = new Int32Array(count);
  if (shape.plane === undefined) shape.plane = planeOf(h3, faces || (faces = facesOf(h3)), (position) => [lowOf(position, 9), highOf(shape, position, 9)]);
  if (shape.plane) { const rounded = new Uint32Array(count); for (let tile = 0; tile < count; tile++) rounded[tile] = positions[tile] & [~63, ~7, ~0][resolutionOf(tile) - 7]; middles(shape.plane, rounded, latitudeE7, longitudeE7); }
  else for (let tile = 0; tile < count; tile++) [latitudeE7[tile], longitudeE7[tile]] = middleOf(shape, positions[tile], resolutionOf(tile));
  return { latitudeE7, longitudeE7 };
}

// Half the size where every number fits.
const smallest = (values) => { let all = 0; for (let at = 0; at < values.length; at++) all |= values[at]; return all >= 0 && all < 65536 ? new Uint16Array(values) : values.slice(); };
// Forgets which tiles a region has, once none of its blocks is held any more.
function letGo(region) { const blocks = blocksOf.get(region); if (blocks && !Object.keys(blocks).length) regions.delete(region); }
// The page gets the tiles of a block to draw them, once, until it lets go of them. isQuiet: only this worker needs the block.
const sent = new Set();
async function blockOf(region, name, isQuiet) {
  const block = await loadBlock(region, name);
  // At once, without another wait: a long list lets go of its blocks as soon as it has sorted them.
  if (!isQuiet && !sent.has(region + name)) { sent.add(region + name); sendTiles(region, name, block); }
  return block;
}
// The same with the walks to the stops of additional sets: whatever is worked out for a place needs them. Drawing the tiles does not wait for them.
let setsAreKnown = null; const setsKnown = new Promise((resolve) => { setsAreKnown = resolve; });
async function wholeBlockOf(region, name, isQuiet) {
  await setsKnown;
  const block = await blockOf(region, name, isQuiet); if (!index.regions[region].setWalks) return block;
  if (!block.joining) block.joining = withSetWalks(index, region, name, block, index.regions[region].needs, containerOf).then((joined) => {
    if (joined) { release(block.offsets, block.stations, block.seconds); Object.assign(block, { offsets: joined.offsets, stations: smallest(joined.stations), seconds: smallest(joined.seconds) }); }
    else if (block.offsets.length !== block.count + 1) return;         // let go of meanwhile
    block.knowsSets = true;                                           // goes along when the tiles are sent only after this
    if (sent.has(region + name)) { const { needs } = index.regions[region], firstStation = nearestOf(block, needs), reached = reachedOf(block, needs); postMessage({ type: "nearest", region, name, firstStation, reached }, [firstStation.buffer, reached.buffer]); }
  });
  try { await block.joining; } catch (error) { block.joining = null; throw error; }                 // "Try again" asks for it afresh
  return block;
}
async function loadBlock(region, name) {
  const known = blocksOf.get(region); if (known && known[name]) return known[name];
  const shape = await (name === "s" ? townShapeOf(region) : shapeOf(region)); if (!blocksOf.has(region)) blocksOf.set(region, {}); const blocks = blocksOf.get(region);
  if (blocks[name]) return blocks[name];
  const loading = (async () => {
    const container = await containerOf(index.regions[region][name]), bytes = await unpackStream(container, name === "a" || name === "s" ? String(region) : "block"), number = (at) => bytes[at] | (bytes[at + 3] << 8) | (bytes[at + 6] << 16) | (bytes[at + 9] << 24);
    if (name !== "a" && name !== "s") containers.delete(index.regions[region][name]);
    const count = number(0), entryCount = number(1), numbers = shape.numbers[name];
    if (count !== numbers.length) throw new Error("The files of a region do not belong together");
    await engineReady;
    const residents = 12, positions = new Uint32Array(count), small = new Uint8Array(count), kinds = new Uint8Array(count), population = new Uint32Array(count);
    for (let tile = 0; tile < count; tile++) { positions[tile] = shape.positions[numbers[tile]]; kinds[tile] = shape.kinds[numbers[tile]]; small[tile] = kinds[tile] & 1; }
    for (let tile = 0; tile < count; tile++) { population[tile] = bytes[residents + tile] | (bytes[residents + count + tile] << 8) | (bytes[residents + 2 * count + tile] << 16); }
    // Station numbers become positions in the row of all stations of the regions in needs. From here to the end nothing waits, so the engine's room is free.
    // numbersByRegion: a station goes by its place in its region, plus 2^17 for each region before that one in needs; without it by its number among all.
    const { needs } = index.regions[region], firstOf = (need, at) => (index.numbersByRegion ? at << 17 : index.regions[need].firstStation), starts = []; let before = 0; for (const [at, need] of needs.entries()) { starts.push(firstOf(need, at) - before); before += index.regions[need].stations; }
    engine.release_from(floor);
    const blockAt = room(bytes.length), endsAt = room(4 * needs.length), startsAt = room(4 * needs.length), offsetsAt = room(4 * count + 4), stationsAt = room(4 * entryCount), secondsAt = room(4 * entryCount), { buffer } = engine.memory;
    new Uint8Array(buffer, blockAt, bytes.length).set(bytes); new Int32Array(buffer, startsAt, needs.length).set(starts); new Int32Array(buffer, endsAt, needs.length).set(needs.map((need, at) => firstOf(need, at) + index.regions[need].stations));
    if (engine.unpack_walks(blockAt, bytes.length, needs.length, endsAt, startsAt, offsetsAt, stationsAt, secondsAt) !== count) throw new Error("A tile file is damaged");
    release(bytes);
    const block = { count, numbers, positions, small, kinds, population, ...middlesOf(shape, positions, (tile) => 8 + small[tile]), offsets: new Int32Array(buffer, offsetsAt, count + 1).slice(), stations: smallest(new Int32Array(buffer, stationsAt, entryCount)), seconds: smallest(new Int32Array(buffer, secondsAt, entryCount)) };
    block.frame = { high: shape.high, plane: shape.plane };         // all of the shape that sending its tiles needs
    return block;
  })();
  blocks[name] = loading; loading.then((block) => { if (blocks[name] === loading) blocks[name] = block; }, () => { if (blocks[name] === loading) delete blocks[name]; });
  return loading;
}
// The number in the index of a station that a block names by its position in the row of all stations of the regions in needs.
const stationOf = (local, needs) => { for (let at = 0; at < needs.length; at++) { const { stations: own, firstStation: first } = index.regions[needs[at]]; if (local < own) return first + local; local -= own; } return -1; };
// Every station the tiles of a block walk to, in the order of their numbers.
const reachedOf = ({ stations }, needs) => Int32Array.from(new Set(stations), (local) => stationOf(local, needs)).sort();
// The nearest station of every tile, by its number in the index (-1: none within reach), for the name of a point.
function nearestOf({ count, offsets, stations }, needs) {
  const firstStation = new Int32Array(count).fill(-1);
  for (let tile = 0; tile < count; tile++) if (offsets[tile + 1] > offsets[tile]) firstStation[tile] = stationOf(stations[offsets[tile]], needs);
  return firstStation;
}
// Where the tiles of a class lie and which size they have needs only the file with its shapes: the page can draw them long before their walks are here.
async function sendOutline(region, name) {
  const shape = await (name === "s" ? townShapeOf(region) : shapeOf(region)); if (sent.has(region + name)) return;
  const numbers = shape.numbers[name], count = numbers.length, positions = new Uint32Array(count), small = new Uint8Array(count);
  for (let tile = 0; tile < count; tile++) { positions[tile] = shape.positions[numbers[tile]]; small[tile] = shape.kinds[numbers[tile]] & 1; }
  const outline = outlineOf(name, shape, { count, positions, small, ...middlesOf(shape, positions, (tile) => 8 + small[tile]) });
  postMessage({ type: "outline", region, name, count, ...outline }, buffersOf(outline));
}
const buffersOf = ({ small, positions, drawn }) => [small.buffer, positions.buffer, ...Object.values(drawn).flatMap((one) => [one.latitudeE7.buffer, one.longitudeE7.buffer])];
function outlineOf(name, shape, { count, positions, small, latitudeE7, longitudeE7 }) {
  // What the page draws: the tile itself, or the cell of resolution 8 or 7 around it, whose first tile it is.
  const drawn = { 9: { latitudeE7: latitudeE7.slice(), longitudeE7: longitudeE7.slice() } };
  if (name !== "c") drawn[8] = middlesOf(shape, positions, () => 8);
  if (name === "a") drawn[7] = middlesOf(shape, positions, () => 7);
  return { small: small.slice(), positions: positions.slice(), drawn };
}
function sendTiles(region, name, block) {
  const population = smallest(block.population), { needs } = index.regions[region], firstStation = nearestOf(block, needs), reached = reachedOf(block, needs), outline = outlineOf(name, block.frame, block);
  postMessage({ type: "tiles", region, name, knowsSets: Boolean(block.knowsSets), count: block.count, population, firstStation, reached, ...outline }, [firstStation.buffer, reached.buffer, population.buffer, ...buffersOf(outline)]);
}

// How far one can walk from the place in every direction without crossing open water (web/worker.js, lookForGaps).
async function walksFrom([placeLatitude, placeLongitude], isHome) {
  const cell = 125, reach = DAY_SECONDS * settings.walkingKilometresPerHour / 3.6 / settings.detourFactor, half = Math.ceil(reach / cell) + 3, width = 2 * half + 1, furthest = (half - 3) * cell;
  const metresPerUnit = Math.PI / 180e7 * EARTH_RADIUS_METRES, eastPerUnit = metresPerUnit * Math.cos(placeLatitude * Math.PI / 180e7), covered = new Uint8Array(width * width);
  const near = index.regions.map((region, number) => number).filter((number) => { const { cell: name, tiles } = index.regions[number]; return tiles && h3.greatCircleDistance(h3.cellToLatLng(name), [placeLatitude / 1e7, placeLongitude / 1e7], "m") < furthest * Math.SQRT2 + 90000; });
  let hasForeign = !isHome;
  for (const shape of await Promise.all(near.map(shapeOf))) for (let tile = 0, { latitudeE7, longitudeE7 } = middlesOf(shape, shape.positions, (one) => 8 + (shape.kinds[one] & 1)); tile < shape.positions.length; tile++) {
    const isSmall = shape.kinds[tile] & 1, latitude = latitudeE7[tile], longitude = longitudeE7[tile], north = (latitude - placeLatitude) * metresPerUnit, east = (longitude - placeLongitude) * eastPerUnit;
    if (north > furthest || north < -furthest || east > furthest || east < -furthest) continue;
    if (!(shape.kinds[tile] & 2)) hasForeign = true;
    const radius = isSmall ? 200 : 530, column = east / cell + half, row = north / cell + half, cells = radius / cell;
    covered[Math.round(row) * width + Math.round(column)] = 1;
    for (let y = Math.ceil(row - cells); y <= row + cells; y++) for (let x = Math.ceil(column - cells); x <= column + cells; x++) if ((x - column) ** 2 + (y - row) ** 2 <= cells * cells) covered[y * width + x] = 1;
  }
  for (const region of near) letGo(region);
  if (!hasForeign) return { reached: null, rays: 0, metresPerUnit, eastPerUnit };
  const step = cell / 2, rays = Math.ceil(2 * Math.PI * furthest / cell), reached = new Float32Array(rays);
  for (let ray = 0; ray < rays; ray++) {
    const angle = 2 * Math.PI * ray / rays, x = Math.cos(angle) / cell, y = Math.sin(angle) / cell;
    let last = 0;
    for (let distance = step; distance <= furthest; distance += step) { if (covered[Math.round(half + distance * y) * width + Math.round(half + distance * x)]) last = distance; else if (distance - last > settings.widestGap) break; }
    reached[ray] = last;
  }
  return { reached, rays, metresPerUnit, eastPerUnit };
}
// The place's walking seconds to the stations a region can reach, by their number there; null when it reaches none of them. One table for all, cleared by the next call.
let secondsFrom = new Int32Array(0), filled = [];
function walksInRegion(place, region) {
  for (const station of filled) secondsFrom[station] = -1; filled = [];
  const { needs } = index.regions[region]; let before = 0;
  for (const need of needs) {
    const { firstStation, stations } = index.regions[need];
    place.access.stations.forEach((station, at) => { if (station >= firstStation && station < firstStation + stations) filled.push([before + station - firstStation, place.access.seconds[at]]); });
    before += stations;
  }
  if (secondsFrom.length < before) secondsFrom = new Int32Array(before).fill(-1);
  filled = filled.map(([station, seconds]) => { secondsFrom[station] = seconds; return station; });
  return filled.length ? secondsFrom : null;
}
// kinds: those of all tiles of the region, for a list's groups; a block brings its own. A group also has rows: the number in the region of each of its stations.
function fillDirectWalk(place, walks, region, block, kinds, directWalk) {
  const toRadians = Math.PI / 180e7, metresPerSecond = settings.walkingKilometresPerHour / 3.6, [placeLatitudeE7, placeLongitudeE7] = place.position, placeLatitude = placeLatitudeE7 * toRadians, placeLongitude = placeLongitudeE7 * toRadians, placeCosine = Math.cos(placeLatitude);
  for (let tile = 0; tile < block.count; tile++) {
    const latitude = block.latitudeE7[tile] * toRadians, longitude = block.longitudeE7[tile] * toRadians;
    const sineLatitude = Math.sin((latitude - placeLatitude) / 2), sineLongitude = Math.sin((longitude - placeLongitude) / 2);
    const seconds = Math.ceil(2 * EARTH_RADIUS_METRES * Math.asin(Math.sqrt(sineLatitude * sineLatitude + placeCosine * Math.cos(latitude) * sineLongitude * sineLongitude)) * settings.detourFactor / metresPerSecond);
    directWalk[tile] = seconds < DAY_SECONDS ? seconds : NEVER;
    if (walks.reached && seconds < DAY_SECONDS && (!place.isHome || !((kinds ? kinds[block.numbers[tile]] : block.kinds[tile]) & 2))) {
      const north = (block.latitudeE7[tile] - placeLatitudeE7) * walks.metresPerUnit, east = (block.longitudeE7[tile] - placeLongitudeE7) * walks.eastPerUnit;
      const ray = Math.round((Math.atan2(north, east) / (2 * Math.PI) + 1) * walks.rays) % walks.rays;
      if (Math.hypot(north, east) > walks.reached[ray] + 530) directWalk[tile] = NEVER;
    }
  }
  const known = place.access && region !== null && walksInRegion(place, region); if (!known) return;
  const own = block.rows ? block.rows.map((row) => known[row]) : known;
  if (!block.rows || own.some((seconds) => seconds >= 0)) keepWithinKnownWalks(directWalk, block.count, block.offsets, block.stations, block.seconds, own);
}

let floor = 0;
const room = (bytes) => { const pointer = engine.allocate(Math.max(16, bytes)); if (!pointer) throw new Error("too little memory"); return pointer; };
// The times at the stations of a region for keeping: the short form (shorttimes.js) with two numbers before it, compressed.
async function pack({ place, region, stations, numbers, bytes: short, isPart }) {
  const bytes = new Uint8Array(await new Response(sendThrough(new CompressionStream("deflate-raw"), new Uint32Array([stations, numbers]), short)).arrayBuffer()); release(short);
  postMessage({ type: "packed", place, region, bytes, isPart }, [bytes.buffer]);
}
// A part of a search kept on mobile data (regionmap.js, takePart), back in the form in which the search hands it over.
async function unpackPart({ place, region, packed }) {
  const buffer = await inflate(packed), [stations] = new Uint32Array(buffer, 0, 1), bytes = new Uint8Array(buffer.slice(8)), { counts, starts } = placesOfTimes({ stations, bytes });
  postMessage({ type: "unpackedPart", place, region, counts, bytes, starts }, [counts.buffer, bytes.buffer, starts.buffer]);
}
async function unpack(packed) {
  const buffer = await inflate(packed), [stations, numbers] = new Uint32Array(buffer, 0, 2);
  release(packed);                                                   // a copy of the page's, made for this message
  return read({ stations, numbers, bytes: new Uint8Array(buffer, 8) });
}
// The times at single stations of a packed region (trial "share").
async function pick({ request, packed, numbers }) {
  const { counts, pairs } = await unpack(packed), from = new Uint32Array(counts.length + 1); for (let station = 0; station < counts.length; station++) from[station + 1] = from[station] + 2 * (counts[station] + (counts[station] & 1));
  postMessage({ type: "picked", request, found: numbers.map((station) => pairs.slice(from[station], from[station] + 2 * counts[station])) }); release(counts, pairs);
}
const read = (short) => { const times = readTimes(short); release(short.bytes); return times; };
// The profiles of a place at the stations of several regions, behind each other. The latest are kept, as neighbours need them too; the page
// sends one without its times when it is still here (heldBy in regionmap.js follows the same rule).
const unpacked = new Map();
// spared: pieces still needed that must not be let go of.
async function joinProfiles(place, given, spared = []) {
  const pieces = await Promise.all(given.map((one) => { const key = place + "/" + one.region; let piece = unpacked.get(key); if (one.packed) piece = unpack(one.packed).catch((error) => { unpacked.delete(key); throw Object.assign(new Error(String(error && error.message || error)), { unreadable: place }); }); else if (one.bytes) { const own = read(one); piece = piece && !one.isAnew ? Promise.resolve(piece).then((had) => { const both = together(had, own); if (both !== had) release(had.counts, had.pairs); if (both !== own) release(own.counts, own.pairs); return both; }) : own; } else if (!piece) throw Object.assign(new Error("the times of a place are missing"), { unreadable: place }); unpacked.delete(key); unpacked.set(key, piece); return piece; }));
  while (unpacked.size > settings.unpackedMost) { const [oldest, piece] = unpacked.entries().next().value, { counts, pairs } = await piece; unpacked.delete(oldest); if (![...pieces, ...spared].some((one) => one.pairs === pairs)) release(counts, pairs); }
  return pieces;
}
// Two pieces of one region with the times of different stations, as one.
function together(one, other) {
  if (!other.pairs.length) return one; if (!one.pairs.length) return other;
  const counts = new Uint32Array(one.counts.length), pairs = new Int32Array(one.pairs.length + other.pairs.length), from = [0, 0];
  for (let station = 0, at = 0; station < counts.length; station++) {
    const side = one.counts[station] ? 0 : 1, { counts: theirs, pairs: list } = side ? other : one, count = theirs[station], length = 2 * (count + (count & 1)); if (!count) continue;
    counts[station] = count; pairs.set(list.subarray(from[side], from[side] + length), at); from[side] += length; at += length;
  }
  return { counts, pairs };
}
// Puts the profiles of a place into the engine's memory.
function intoEngine(pieces) {
  const stationCount = pieces.reduce((sum, { counts }) => sum + counts.length, 0), numberCount = pieces.reduce((sum, { pairs }) => sum + pairs.length, 0);
  const countsAt = room(4 * stationCount), pairsAt = room(4 * numberCount), states = room(32 * stationCount), memory = engine.memory.buffer; let countAt = 0, pairAt = 0;
  for (const { counts, pairs } of pieces) { new Uint32Array(memory, countsAt + 4 * countAt, counts.length).set(counts); new Int32Array(memory, pairsAt + 4 * pairAt, pairs.length).set(pairs); countAt += counts.length; pairAt += pairs.length; }
  return [stationCount, countsAt, pairsAt, states];
}
// before, for "Arrive by": the search for the day before, as { place, profiles }; without it (Monday to Thursday) the day before is like the day itself.
// Nothing may wait between here and the end of the calculation: blocks that arrive meanwhile are unpacked in the same memory of the engine.
function useDays(place, pieces, piecesBefore, timeIs) {
  engine.release_from(floor); const own = intoEngine(pieces); engine.use_profiles(place.direction === "from" ? 1 : 0, index.mostTakenOff, ...own);
  if (timeIs === "arriving") engine.use_profiles_before(...(piecesBefore ? intoEngine(piecesBefore) : own));
}
async function joinDays(name, profiles, before) { const pieces = await joinProfiles(name, profiles); return [pieces, before ? await joinProfiles(before.place, before.profiles, pieces) : null]; }
// timeIs: "arriving" for the hours of arrival (prototype/arrivals.c) instead of those of leaving.
async function work({ place: name, region, classes, profiles, timeIs, before }) {
  const place = places.get(name), blocks = await Promise.all(classes.map((one) => wholeBlockOf(region, one))), walks = await walksOf(name).ready, parts = {};
  useDays(place, ...await joinDays(name, profiles, before), timeIs);
  const blocksFloor = room(16);
  blocks.forEach((block, position) => {
    engine.release_from(blocksFloor);
    const { count } = block, offsets = room(4 * count + 4), stations = room(4 * block.stations.length), seconds = room(4 * block.seconds.length), directWalk = room(4 * count), minutes = room(48 * count), memory = engine.memory.buffer;
    new Int32Array(memory, offsets, count + 1).set(block.offsets); new Int32Array(memory, stations, block.stations.length).set(block.stations); new Int32Array(memory, seconds, block.seconds.length).set(block.seconds);
    fillDirectWalk(place, walks, region, block, null, new Int32Array(memory, directWalk, count));
    if (timeIs === "arriving") engine.evaluate_arrivals(count, offsets, stations, seconds, directWalk, minutes); else engine.evaluate_tiles(count, offsets, stations, seconds, directWalk, 0, minutes);
    parts[classes[position]] = new Uint16Array(memory, minutes, 24 * count).slice();
  });
  postMessage({ type: "minutes", place: name, region, parts }, Object.values(parts).map((part) => part.buffer));
}
// The 24 hourly minutes of one tile (aside.js). at: its number in the block.
async function hours({ place: name, region, classes: [own], at, tile, profiles, timeIs, before }) {
  const place = places.get(name), block = await wholeBlockOf(region, own), walks = await walksOf(name).ready, begin = block.offsets[at], entries = block.offsets[at + 1] - begin;
  useDays(place, ...await joinDays(name, profiles, before), timeIs);
  const offsets = room(8), stations = room(4 * entries), seconds = room(4 * entries), directWalk = room(4), out = room(48), memory = engine.memory.buffer;
  new Int32Array(memory, offsets, 2).set([0, entries]); new Int32Array(memory, stations, entries).set(block.stations.subarray(begin, begin + entries)); new Int32Array(memory, seconds, entries).set(block.seconds.subarray(begin, begin + entries));
  const one = (values) => values.subarray(at, at + 1);
  fillDirectWalk(place, walks, region, { count: 1, offsets: block.offsets.subarray(at, at + 2), stations: block.stations, seconds: block.seconds, latitudeE7: one(block.latitudeE7), longitudeE7: one(block.longitudeE7), kinds: one(block.kinds) }, null, new Int32Array(memory, directWalk, 1));
  if (timeIs === "arriving") engine.evaluate_arrivals(1, offsets, stations, seconds, directWalk, out); else engine.evaluate_tiles(1, offsets, stations, seconds, directWalk, 0, out);
  postMessage({ type: "hours", place: name, tile, timeIs, found: new Uint16Array(memory, out, 24).slice() });
}
// The 24 hourly minutes between a spot and each place of a list (listweek.js). rows: the places, each with its stations by their numbers in profile.
async function atPlaces({ place: name, rows, own, profile, request }) {
  const place = places.get(name), walks = await walksOf(name).ready, { counts, pairs } = read(profile), entries = rows.reduce((sum, row) => sum + row.stations.length, 0), count = rows.length;
  engine.release_from(floor);
  const countsAt = room(4 * counts.length), pairsAt = room(4 * pairs.length), states = room(32 * counts.length), offsets = room(4 * count + 4), stations = room(4 * entries), seconds = room(4 * entries), directWalk = room(4 * count), out = room(48 * count), memory = engine.memory.buffer;
  new Uint32Array(memory, countsAt, counts.length).set(counts); new Int32Array(memory, pairsAt, pairs.length).set(pairs);
  let at = 0; new Int32Array(memory, offsets, count + 1).set([0, ...rows.map((row) => (at += row.stations.length))]); new Int32Array(memory, stations, entries).set(rows.flatMap((row) => row.stations)); new Int32Array(memory, seconds, entries).set(rows.flatMap((row) => row.seconds));
  engine.use_profiles(place.direction === "from" ? 1 : 0, index.mostTakenOff, counts.length, countsAt, pairsAt, states);
  const onFoot = new Int32Array(memory, directWalk, count); fillDirectWalk(place, walks, null, { count, latitudeE7: rows.map((row) => row.position[0]), longitudeE7: rows.map((row) => row.position[1]), kinds: rows.map((row) => (row.isHome ? 2 : 0)) }, null, onFoot);
  // The stations of the rows have numbers of their own here; own: the spot's walks to them, -1 for those it does not reach.
  keepWithinKnownWalks(onFoot, count, new Int32Array(memory, offsets, count + 1), new Int32Array(memory, stations, entries), new Int32Array(memory, seconds, entries), own);
  engine.evaluate_tiles(count, offsets, stations, seconds, directWalk, 0, out);
  postMessage({ type: "atPlaces", request, minutes: new Uint16Array(memory, out, 24 * count).slice(), onFoot: new Int32Array(memory, directWalk, count).slice() });
}
// The waiting before setting out, for one tile (trial "wait"): 24 numbers of seconds. at: its number in the block.
async function waits({ place: name, region, classes: [own], at, tile, profiles }) {
  const place = places.get(name), block = await wholeBlockOf(region, own), walks = await walksOf(name).ready, pieces = await joinProfiles(name, profiles);
  const stationCount = pieces.reduce((sum, { counts }) => sum + counts.length, 0), numberCount = pieces.reduce((sum, { pairs }) => sum + pairs.length, 0), begin = block.offsets[at], entries = block.offsets[at + 1] - begin;
  engine.release_from(floor);
  const countsAt = room(4 * stationCount), pairsAt = room(4 * numberCount), states = room(32 * stationCount), stations = room(4 * entries), seconds = room(4 * entries), out = room(96), memory = engine.memory.buffer;
  let countAt = 0, pairAt = 0;
  for (const { counts, pairs } of pieces) { new Uint32Array(memory, countsAt + 4 * countAt, counts.length).set(counts); new Int32Array(memory, pairsAt + 4 * pairAt, pairs.length).set(pairs); countAt += counts.length; pairAt += pairs.length; }
  new Int32Array(memory, stations, entries).set(block.stations.subarray(begin, begin + entries)); new Int32Array(memory, seconds, entries).set(block.seconds.subarray(begin, begin + entries));
  engine.use_profiles(place.direction === "from" ? 1 : 0, index.mostTakenOff, stationCount, countsAt, pairsAt, states);
  const directWalk = new Int32Array(1), one = (values) => values.subarray(at, at + 1);
  fillDirectWalk(place, walks, region, { count: 1, offsets: block.offsets.subarray(at, at + 2), stations: block.stations, seconds: block.seconds, latitudeE7: one(block.latitudeE7), longitudeE7: one(block.longitudeE7), kinds: one(block.kinds) }, null, directWalk);
  engine.waits_of_tile(entries, stations, seconds, directWalk[0], out);
  postMessage({ type: "waits", place: name, tile, seconds: new Int32Array(memory, out, 24).slice() });
}
// Which walk between the tile and its station the quickest trips use (trial "longwalk"), for one tile: walks, the seconds of each entry in its list, and
// counts, for each hour of the day the number of starting seconds that go by each entry. The rule of waits_of_tile (prototype/tiles.c); seconds that are
// quicker on foot all the way, or have no connection within 24 hours, count for no entry. sums: the travel seconds, for the check against the map.
async function endWalks({ place: name, region, classes: [own], at, tile, profiles }) {
  const place = places.get(name), block = await wholeBlockOf(region, own), known = await walksOf(name).ready, pieces = await joinProfiles(name, profiles), isFrom = place.direction === "from";
  const begin = block.offsets[at], walks = Array.from(block.seconds.subarray(begin, block.offsets[at + 1])), directWalk = new Int32Array(1), one = (values) => values.subarray(at, at + 1);
  fillDirectWalk(place, known, region, { count: 1, offsets: block.offsets.subarray(at, at + 2), stations: block.stations, seconds: block.seconds, latitudeE7: one(block.latitudeE7), longitudeE7: one(block.longitudeE7), kinds: one(block.kinds) }, null, directWalk);
  const limit = Math.min(directWalk[0], DAY_SECONDS), { counts, sums, trips } = quickestTrips(walks, (entry) => {
    let station = block.stations[begin + entry], piece = 0, from = 0; while (station >= pieces[piece].counts.length) station -= pieces[piece++].counts.length;
    const { counts, pairs } = pieces[piece]; for (let before = 0; before < station; before++) from += 2 * (counts[before] + (counts[before] & 1));
    return { pairs, from, count: counts[station] };
  }, isFrom, limit);
  postMessage({ type: "endWalks", place: name, tile, found: { walks, counts, sums, trips, onFoot: limit, stations: Array.from(block.stations.subarray(begin, begin + walks.length)) } });
}
// The trips worth taking of one tile, door to door (trials "lasttrip" and "rhythm"): whoever stands ready at any second takes the one that arrives first, and of those
// that arrive together the one that leaves last. trips: [leaving, arriving, ...] in seconds; directWalk: the seconds on foot all the way.
async function trips({ place: name, region, classes: [own], at, tile, profiles }) {
  const place = places.get(name), block = await wholeBlockOf(region, own), known = await walksOf(name).ready, pieces = await joinProfiles(name, profiles), isFrom = place.direction === "from", found = [];
  const directWalk = new Int32Array(1), one = (values) => values.subarray(at, at + 1), takenOff = (packed) => (CHANGE_LIMIT - (packed & CHANGE_MASK)) * CHANGE_SECONDS;
  fillDirectWalk(place, known, region, { count: 1, offsets: block.offsets.subarray(at, at + 2), stations: block.stations, seconds: block.seconds, latitudeE7: one(block.latitudeE7), longitudeE7: one(block.longitudeE7), kinds: one(block.kinds) }, null, directWalk);
  for (let entry = block.offsets[at]; entry < block.offsets[at + 1]; entry++) {
    let station = block.stations[entry], piece = 0, from = 0; const walk = block.seconds[entry]; while (station >= pieces[piece].counts.length) station -= pieces[piece++].counts.length;
    const { counts, pairs } = pieces[piece]; for (let before = 0; before < station; before++) from += 2 * (counts[before] + (counts[before] & 1));
    for (let pair = from; pair < from + 2 * counts[station]; pair += 2) { const leave = pairs[pair], packed = pairs[pair + 1]; found.push(isFrom ? [-(packed >> CHANGE_BITS), -leave - takenOff(packed) + walk] : [leave - walk + takenOff(packed), packed >> CHANGE_BITS]); }
  }
  found.sort((first, second) => second[0] - first[0] || first[1] - second[1]);
  const kept = []; let earliest = Infinity; for (const trip of found) if (trip[1] < earliest) { earliest = trip[1]; kept.push(trip); }
  postMessage({ type: "trips", place: name, tile, found: { trips: Int32Array.from(kept.reverse().flat()), directWalk: directWalk[0] } });
}
const listWork = createListWork({ blockOf: wholeBlockOf, letGo, forgetBlock: (region, name) => { const blocks = blocksOf.get(region); if (blocks) delete blocks[name]; letGo(region); }, walksOf: (place) => walksOf(place), places, fillDirectWalk, room, never: NEVER, engine: () => engine, clearRoom: () => engine.release_from(floor), index: () => index, noConnection: () => settings.noConnection });
// The calculations go one after the other, in the order they came. Only the walks and the places of a tapped spot (accessOf, atPlaces: a tenth of a second) go before the tiles that wait:
// with twelve places those can take 6 s. They need nothing the others leave behind.
const line = [], first = []; let isAtWork = false;
async function workOff() {
  if (isAtWork) return; isAtWork = true;
  while (line.length || first.length) {
    const message = (engine && first.shift()) || line.shift() || first.shift();      // the first message of all starts the engine
    try { await h3Ready; await handle(message); } catch (error) { if (error && error.unreadable !== undefined) postMessage({ type: "unreadable", place: error.unreadable }); else { console.error(error); postMessage({ type: "failed", text: String(error && error.message || error) }); } }
  }
  isAtWork = false;
}
// Downloads begin at once; the calculations go one after the other.
let kept = null;
// The walks around a place are worked out by one of the workers and handed to the others. That does not wait for its turn.
const walksKnown = new Map();
function walksOf(place) { if (!walksKnown.has(place)) { const one = {}; one.ready = new Promise((resolve, reject) => { one.resolve = resolve; one.reject = reject; }); one.ready.catch(() => {}); walksKnown.set(place, one); } return walksKnown.get(place); }
onLoading((bytes) => postMessage({ type: "arrived", bytes }));
self.onmessage = (event) => { const { type, region, classes } = event.data;
  if (type === "isBusy") { postMessage({ type: "busy", question: event.data.question, isBusy: isLoading() || isGettingOn() }); return; }                       // standstill.js
  if (type === "walks") { walksOf(event.data.place).resolve(event.data.walks); return; }
  if (type === "place" && event.data.worksOutWalks) { const { place, position, isHome } = event.data; engineReady.then(() => walksFrom(position, isHome)).then((walks) => { walksOf(place).resolve(walks); postMessage({ type: "walks", place, walks }); }, (error) => { walksOf(place).reject(error); postMessage({ type: "failed", text: String(error && error.message || error) }); }); }
  if (type === "outline") { for (const name of classes) sendOutline(region, name).catch((error) => postMessage({ type: "failed", text: String(error && error.message || error) })); return; }
  if (type === "findPicture") { openKeptPicture(openKeptSearches({ version: event.data.version, megabytes: 0 })).read().then((found) => postMessage({ type: "picture", found }, found ? [found.colours.buffer] : [])); return; }
  // Packing needs no engine and does not wait for its turn: behind the work of the next place, the unpacked times of several places would pile up.
  if (type === "pack") { asStep(() => pack(event.data)).catch((error) => postMessage({ type: "failed", text: String(error && error.message || error) })); return; }
  if (type === "packSums") { const { request } = event.data; packSums(event.data).then((packed) => postMessage({ type: "sumsPacked", request, packed }, [packed.buffer]), () => postMessage({ type: "sumsPacked", request, packed: null })); return; }
  if (type === "pick") { const { request, numbers } = event.data; pick(event.data).catch(() => postMessage({ type: "picked", request, found: numbers.map(() => new Int32Array(0)) })); return; }
  if (type === "unpackPart") { const { place } = event.data; unpackPart(event.data).catch(() => postMessage({ type: "unpackedPart", place, region, counts: null })); return; }
  if (type === "unpackSums") { const { request } = event.data; unpackSums(event.data.packed).then(({ sums, gaps }) => postMessage({ type: "sumsUnpacked", request, sums, gaps }, [sums.buffer]), () => postMessage({ type: "sumsUnpacked", request, sums: null, gaps: [] })); return; }
  if (type === "findKept") { const { name, version } = event.data; kept = kept || openKeptSearches({ version, megabytes: 0 }); const isList = name.startsWith(LIST_MARK); kept.find(name, isList).then((found) => postMessage({ type: "kept", name, found }, found && isList ? found.pieces.filter(Boolean).map((piece) => piece.buffer) : [])); return; }
  if (type === "towns") { joinTowns(index, event.data.found); return; }
  if (type === "sets") { joinSets(index, event.data.tileSets); setsAreKnown(); return; }
  if (type === "start") ({ index, folder } = event.data); if (type === "listRegion") for (const name of classes) blockOf(region, name, !event.data.isOwner).catch(() => {});
  if (type === "work" || type === "load") for (const name of classes) blockOf(region, name).catch(() => {}); if (type === "place") places.set(event.data.place, event.data); else (type === "atPlaces" || type === "accessOf" ? first : line).push(event.data); workOff(); };
// Asked for again with the next message when it could not be loaded ("Try again" sends one).
async function startEngine() { engine = (await WebAssembly.instantiate((await download(settings.engineFile)).buffer, {})).instance.exports; floor = room(16); engineIsReady(); postMessage({ type: "started" }); }
const handle = (message) => asStep(() => carryOut(message));
async function carryOut(message) {
  if (message.type === "start") settings = message;
  if (!engine) await startEngine();
  if (message.type === "start") return;
  if (message.type === "accessOf") {                          // the walks of one tile, for the search: { region, position, resolution }
    const shape = await shapeOf(message.region); let found = null;
    for (const [position, resolution] of message.candidates) {
      const number = shape.positions.indexOf(position); if (number < 0 || (shape.kinds[number] & 1 ? 9 : 8) !== resolution) continue;
      const name = ["a", "b", "c"].find((one) => shape.numbers[one].includes(number)), block = await wholeBlockOf(message.region, name, true), tile = shape.numbers[name].indexOf(number), { needs } = index.regions[message.region];
      const stationOf = (local) => { for (const need of needs) { if (local < index.regions[need].stations) return index.regions[need].firstStation + local; local -= index.regions[need].stations; } return -1; };
      found = { stations: Array.from(block.stations.subarray(block.offsets[tile], block.offsets[tile + 1]), stationOf), seconds: Array.from(block.seconds.subarray(block.offsets[tile], block.offsets[tile + 1])), position: [block.latitudeE7[tile], block.longitudeE7[tile]], isHome: Boolean(shape.kinds[number] & 2) };
      break;
    }
    postMessage({ type: "access", place: message.place, found });
  } else if (message.type.startsWith("list")) await listWork(message);
  else if (message.type === "load") for (const name of message.classes) blockOf(message.region, name).then(() => { if (blocksOf.has(message.region) && blocksOf.get(message.region)[name]) wholeBlockOf(message.region, name).catch(() => { /* told by the first work */ }); }, (error) => { console.error(error); postMessage({ type: "failed", text: String(error && error.message || error) }); });          // nobody waits for it: a place has its turn while a large file is on its way
  else if (message.type === "work") await work(message);
  else if (message.type === "waits") await waits(message);
  else if (message.type === "hours") await hours(message);
  else if (message.type === "atPlaces") await atPlaces(message);
  else if (message.type === "endWalks") await endWalks(message);
  else if (message.type === "trips") await trips(message);
  else if (message.type === "rest") { for (const piece of unpacked.values()) { const { counts, pairs } = await piece; release(counts, pairs); } unpacked.clear(); }      // in its turn: work asked for before still needs them
  else if (message.type === "drop") { sent.delete(message.region + message.name); const blocks = blocksOf.get(message.region); if (blocks) { const block = blocks[message.name]; delete blocks[message.name]; letGo(message.region); if (block && !message.isLong) { const own = { ...await block, numbers: null }; release(...Object.values(own).filter(ArrayBuffer.isView)); } } }                   // the numbers belong to the region; with a long list a pass may be waiting for the block
  else if (message.type === "forget") { places.delete(message.place); walksKnown.delete(message.place); }
}
// For measuring: what this worker holds, in megabytes.
globalThis.held = async () => {
  const sizeOf = (value) => (!value || typeof value !== "object" ? 0 : value.byteLength !== undefined ? value.byteLength : Object.values(value).reduce((sum, one) => sum + sizeOf(one), 0)), of = (bytes) => Math.round(bytes / 1e5) / 10;
  const files = await Promise.all([...containers.values()]), pieces = await Promise.all([...unpacked.values()]);
  return { engine: of(engine.memory.buffer.byteLength), files: of(files.reduce((sum, { buffer }) => sum + buffer.byteLength, 0)), unpacked: of(sizeOf(pieces)), regions: regions.size, shapes: of((await Promise.all([...regions.values()])).reduce((sum, { positions, kinds, numbers }) => sum + sizeOf(positions) + sizeOf(kinds) + 8 * numbers.a.length + 8 * numbers.b.length + 8 * numbers.c.length, 0)), blocks: of([...blocksOf.values()].reduce((sum, blocks) => sum + sizeOf(blocks), 0)) };
};
postMessage({ isHere: true });                                          // sureworker.js: the program runs
