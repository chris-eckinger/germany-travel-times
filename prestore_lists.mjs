// Prepares the results of the prestored lists (web/lists.json) for the site: for every list, both directions, the four
// kinds of day and both ticket settings, the hourly means over the list's places in the layout of engine/list_file.c.
// The page then colours the map for such a list after one download, without a calculation.
//
// Usage, from the repository folder, after sh engine/build.sh and the builds of prep/ and walking/:
//     node prestore_lists.mjs [--tile-set mixed] [--processes 2] [--only weekday,all] [--exact-folder FOLDER]
// Writes data/prestored/<list key>.<direction>.<kind of day>.<ticket setting>.bin and data/prestored/manifest.json;
// with --tile-set mixed the same into data/prestored-mixed, for the mixed tile set (walking/make_mixed_tiles.py), where a
// place is the fine tile around its point where there is one.
// package_site.py puts them into the site and refuses them when they were built for other data than it is packaging.
//   --processes      how many native engines run side by side (each needs about 0.5 GB for the engine and 1.1 GB here,
//                    and at the end of a view about 1.5 GB for packing)
//   --only           one kind of day and ticket setting only, or several joined by "+" (for trying out)
//   --data           the folder to read from and write to instead of data/ (prestore_from_site.py makes one from a finished site)
//   --exact-folder   also writes every exact sum (32-bit, tiles x 24) there, to measure the files against
// The values come from engine/build/list_results, which calculates exactly as the page's worker does; engine/build/pack_list
// packs them, reads each file back and measures it. The layout also needs the values at the stations themselves: every
// station the tiles name goes to list_results as one more tile, 0 seconds from it.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { listKeyOf } from "./web/storage.js";

const repository = path.dirname(fileURLToPath(import.meta.url)), dataAt = process.argv.indexOf("--data"), dataFolder = dataAt >= 0 ? path.resolve(process.argv[dataAt + 1]) : path.join(repository, "data"), HOURS = 24, NO_CONNECTION_MINUTES = 1440;
const h3 = createRequire(import.meta.url)(path.join(dataFolder, "raw", "vendor", "h3-js@4.5.0_dist_h3-js.umd.js"));
const KINDS_OF_DAY = ["weekday", "friday", "saturday", "sunday"], TICKET_MODES = ["all", "deutschlandticket"], DIRECTIONS = ["from", "to"];
// Which service-day table stands for yesterday, today and tomorrow; the same as in package_site.py.
const TABLES_OF_KIND = { weekday: ["weekday", "weekday", "weekday"], friday: ["weekday", "friday", "saturday"], saturday: ["friday", "saturday", "sunday"], sunday: ["saturday", "sunday", "weekday"] };
const option = (name, fallback) => { const at = process.argv.indexOf("--" + name); return at >= 0 ? process.argv[at + 1] : fallback; };
const processCount = Number(option("processes", 2)), only = option("only", ""), exactFolder = option("exact-folder", ""), tileSet = option("tile-set", "");
const nativeFolder = path.join(dataFolder, "built", "native"), walkingFolder = path.join(dataFolder, "walking", "germany"), outputFolder = path.join(dataFolder, tileSet ? "prestored-" + tileSet : "prestored");
if (tileSet && tileSet !== "mixed") throw new Error("unknown tile set " + tileSet);
const sha256Of = (file) => crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");

// One stream of an uncompressed container (prep/README.md).
function streamOf(bytes, name, arrayType) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  for (let entry = 0, count = view.getUint32(12, true); entry < count; entry++) {
    const at = 64 + 40 * entry;
    if (bytes.subarray(at, at + 24).toString("latin1").replace(/\0+$/, "") !== name) continue;
    return new arrayType(bytes.buffer.slice(bytes.byteOffset + view.getUint32(at + 32, true), bytes.byteOffset + view.getUint32(at + 32, true) + view.getUint32(at + 28, true) * arrayType.BYTES_PER_ELEMENT));
  }
  throw new Error("stream " + name + " is missing");
}

// The tiles in their order, as the page names them (tiles.js: tileIdentifierText).
const walkingManifest = JSON.parse(fs.readFileSync(path.join(walkingFolder, "manifest.json")));
const mixedFolder = path.join(dataFolder, "walking", "germany-mixed"), mixedSummary = tileSet === "mixed" ? JSON.parse(fs.readFileSync(path.join(mixedFolder, "summary.json"))) : null;
const tilePartFiles = mixedSummary ? mixedSummary.parts.map((part) => path.join(mixedFolder, part.file)) : walkingManifest.tile_parts.map((part) => path.join(walkingFolder, part.native.file));
const tilePartsSha256 = mixedSummary ? mixedSummary.parts.map((part) => part.sha256) : walkingManifest.tile_parts.map((part) => part.native.sha256);
const tileOfIdentifier = new Map(), namedStations = new Set();
let tileCount = 0;
for (const file of tilePartFiles) {
  const bytes = fs.readFileSync(file), high = streamOf(bytes, "h3_high", Uint32Array), low = streamOf(bytes, "h3_low", Uint32Array);
  for (const station of streamOf(bytes, "access_stations", Int32Array)) namedStations.add(station);
  for (let index = 0; index < high.length; index++) tileOfIdentifier.set(high[index].toString(16) + low[index].toString(16).padStart(8, "0"), tileCount++);
}

// The stations as tiles of their own (a container like the tile parts), behind the tiles.
const stationNumbers = Int32Array.from(namedStations).sort(), rowCount = tileCount + stationNumbers.length, stationTilesFile = path.join(outputFolder, "stations-as-tiles.work");
function writeStationTiles() {
  const count = stationNumbers.length, nowhere = new Int32Array(count);           // the direct walk is the page's business: no point is needed
  const streams = [["latitude_e7", nowhere, 1], ["longitude_e7", nowhere, 1], ["access_offsets", Int32Array.from({ length: count + 1 }, (_, index) => index), 1], ["access_stations", stationNumbers, 1], ["access_seconds", new Uint16Array(count), 0]];
  const head = Buffer.alloc(64 + 40 * streams.length), pieces = [head];
  head.write("GTTDATA1", 0, "latin1"); head.writeUInt32LE(head.length, 8); head.writeUInt32LE(streams.length, 12);
  let at = head.length;
  for (const [index, [name, values, signed]] of streams.entries()) {
    const entry = 64 + 40 * index, padding = (8 - values.byteLength % 8) % 8;
    head.write(name, entry, "latin1"); head[entry + 24] = values.BYTES_PER_ELEMENT; head[entry + 25] = signed;
    head.writeUInt32LE(values.length, entry + 28); head.writeUInt32LE(at, entry + 32); head.writeUInt32LE(values.byteLength, entry + 36);
    pieces.push(Buffer.from(values.buffer, values.byteOffset, values.byteLength), Buffer.alloc(padding)); at += values.byteLength + padding;
  }
  fs.writeFileSync(stationTilesFile, Buffer.concat(pieces));
}

// The lists: a place is the tile that contains its point; places on one tile share a calculation and their weights add up.
const listsFile = path.join(repository, "web", "lists.json");
const lists = JSON.parse(fs.readFileSync(listsFile)).lists.map((list) => {
  const weightOfIdentifier = new Map();
  for (const place of list.places) {
    // In the mixed tile set the fine tile around the point where the tile of today is split, as the page does (tiles.js: tileAt).
    const fineIdentifier = tileSet === "mixed" ? h3.latLngToCell(place.latitude, place.longitude, 9) : "";
    const identifier = tileOfIdentifier.has(fineIdentifier) ? fineIdentifier : h3.latLngToCell(place.latitude, place.longitude, 8);
    if (!tileOfIdentifier.has(identifier)) throw new Error(place.name + " of the list " + list.name + " lies in no tile");
    weightOfIdentifier.set(identifier, (weightOfIdentifier.get(identifier) || 0) + (Number(place.weight) >= 0 ? Number(place.weight) : 1));
  }
  const places = [...weightOfIdentifier].filter(([, weight]) => weight > 0).map(([identifierText, weight]) => ({ identifierText, weight, tile: tileOfIdentifier.get(identifierText) }));
  if (places.some((place) => !Number.isInteger(place.weight))) throw new Error("the list " + list.name + " has a weight that is not a whole number; the sums here are whole numbers");
  return { name: list.name, key: listKeyOf(places), places };
});
const placeTiles = [...new Set(lists.flatMap((list) => list.places.map((place) => place.tile)))];

// What the results depend on. package_site.py works out the same and compares.
const timetableManifest = JSON.parse(fs.readFileSync(path.join(dataFolder, "built", "site", "manifest.json")));
const builtFor = { engine_source_sha256: sha256Of(path.join(repository, "engine", "engine.c")), lists_sha256: sha256Of(listsFile), stations_sha256: walkingManifest.stations_file.sha256,
  footpaths_sha256: walkingManifest.footpaths.native.sha256, tile_parts_sha256: tilePartsSha256, list_reader_sha256: sha256Of(path.join(repository, "engine", "list_file.wasm")),
  service_days: Object.fromEntries(KINDS_OF_DAY.map((kind) => [kind, timetableManifest.days[kind].site.file])) };

fs.mkdirSync(outputFolder, { recursive: true });
if (exactFolder) fs.mkdirSync(exactFolder, { recursive: true });
const written = {}, started = Date.now(), manifestFile = path.join(outputFolder, "manifest.json");
// What an earlier, interrupted or partial run for the same data has finished stays; anything else goes.
const earlier = fs.existsSync(manifestFile) ? JSON.parse(fs.readFileSync(manifestFile)) : null;
if (earlier && JSON.stringify(earlier.built_for) === JSON.stringify(builtFor))
  for (const list of earlier.lists) written[list.key] = list.files;
const finished = new Set(Object.values(written).flatMap((files) => Object.values(files).map((file) => file.file)));
for (const name of fs.readdirSync(outputFolder)) if (name !== "manifest.json" && !finished.has(name)) fs.rmSync(path.join(outputFolder, name));
writeStationTiles();
// The manifest is written again after every view, so that package_site.py can take what is there at any time.
function writeManifest() {
  const manifest = { built_for: builtFor,
    complete: lists.every((list) => Object.keys(written[list.key] || {}).length === DIRECTIONS.length * KINDS_OF_DAY.length * TICKET_MODES.length),
    lists: lists.map((list) => ({ name: list.name, key: list.key, places: list.places.length, weight_sum: list.places.reduce((sum, place) => sum + place.weight, 0), files: Object.fromEntries(Object.entries(written[list.key] || {}).sort()) })) };
  fs.writeFileSync(manifestFile + ".new", JSON.stringify(manifest, null, 1)); fs.renameSync(manifestFile + ".new", manifestFile);
  return manifest;
}
let calculationsDone = 0;

// Packs one file with engine/build/pack_list, which reads it back and compares. Returns its size and quality.
async function pack(file, input) {
  const packer = spawn(path.join(repository, "engine", "build", "pack_list"), [file, ...tilePartFiles], { stdio: ["pipe", "pipe", "inherit"] });
  let answer = "";
  packer.stdout.on("data", (text) => { answer += text; }); packer.stdin.on("error", () => { /* it ended early: the code below says so */ });
  const ended = new Promise((resolve, reject) => { packer.on("error", reject); packer.on("close", (code) => (code === 0 ? resolve() : reject(new Error("pack_list ended with code " + code + " at " + file)))); });
  for (const piece of input) packer.stdin.write(piece);
  packer.stdin.end();
  await ended;
  return JSON.parse(answer);
}

// One native run: one direction, kind of day and ticket setting, every place once.
async function run(direction, kindOfDay, ticketMode) {
  const dayFile = (kind) => path.join(nativeFolder, "service-day-" + kind + ".raw.bin"), [yesterday, today, tomorrow] = TABLES_OF_KIND[kindOfDay].map(dayFile);
  const options = ["--footpaths", path.join(walkingFolder, walkingManifest.footpaths.native.file), "--yesterday", yesterday, "--today", today, "--tomorrow", tomorrow,
    ...[...tilePartFiles, stationTilesFile].flatMap((file) => ["--tiles", file]), "--places", placeTiles.join(","), "--directions", direction, "--stations", path.join(nativeFolder, "stations.raw.bin")];
  if (ticketMode === "deutschlandticket") options.push("--deutschlandticket-only");
  const native = spawn(path.join(repository, "engine", "build", "list_results"), options, { stdio: ["ignore", "pipe", "inherit"] });
  const ended = new Promise((resolve, reject) => { native.on("error", reject); native.on("close", (code) => (code === 0 ? resolve() : reject(new Error("list_results ended with code " + code)))); });
  const bytesPerResult = rowCount * HOURS * 2, result = Buffer.alloc(bytesPerResult);
  let filled = 0, resultNumber = 0, accumulators = null;
  const newAccumulators = () => lists.map((list) => ({ sums: new Uint32Array(rowCount * HOURS), gaps: new Array(list.places.length) }));
  async function finishView() {
    const waiting = [...lists.entries()];
    await Promise.all([1, 2].map(async () => { while (waiting.length) await packList(...waiting.shift()); }));
  }
  async function packList(listNumber, list) {
    const { sums, gaps } = accumulators[listNumber], weightSum = list.places.reduce((sum, place) => sum + place.weight, 0), name = [list.key, direction, kindOfDay, ticketMode].join(".") + ".bin";
    const text = Buffer.from(JSON.stringify({ weightSum, direction, kindOfDay, ticketMode, places: list.places.map(({ identifierText, weight }) => ({ identifierText, weight })) })), description = Buffer.concat([text, Buffer.alloc((4 - text.length % 4) % 4, " ")]);
    const bytesOf = (array) => Buffer.from(array.buffer, array.byteOffset, array.byteLength), numbers = (...values) => bytesOf(Uint32Array.from(values));
    const quality = await pack(path.join(outputFolder, name), [numbers(direction === "to" ? 1 : 0, weightSum, tileCount, stationNumbers.length, gaps.length, description.length), description, bytesOf(stationNumbers), bytesOf(sums), ...gaps.flatMap((place) => [numbers(place.tiles.length), bytesOf(place.tiles), bytesOf(place.hours)])]);
    if (exactFolder) fs.writeFileSync(path.join(exactFolder, name.replace(/bin$/, "exact")), bytesOf(sums.subarray(0, tileCount * HOURS)));
    accumulators[listNumber] = null;
    (written[list.key] = written[list.key] || {})[[direction, kindOfDay, ticketMode].join("|")] = { file: name, ...quality };
  }
  for await (const chunk of native.stdout) {
    for (let at = 0; at < chunk.length;) {
      const taken = Math.min(chunk.length - at, bytesPerResult - filled);
      chunk.copy(result, filled, at, at + taken); filled += taken; at += taken;
      if (filled < bytesPerResult) continue;
      filled = 0;
      const tile = placeTiles[resultNumber];
      if (resultNumber === 0) accumulators = newAccumulators();
      const minutes = new Uint16Array(result.buffer, result.byteOffset, rowCount * HOURS);
      // The tiles with hours that have no connection, as the page's accumulator notes them (combine.js).
      const gapTiles = [], gapHours = [];
      for (let index = 0, at2 = 0; index < tileCount; index++) {
        let hours = 0;
        for (let hour = 0; hour < HOURS; hour++, at2++) if (minutes[at2] >= NO_CONNECTION_MINUTES) hours |= 1 << hour;
        if (hours) { gapTiles.push(index); gapHours.push(hours); }
      }
      for (const [listNumber, list] of lists.entries()) {
        const position = list.places.findIndex((place) => place.tile === tile);
        if (position < 0) continue;
        const { sums, gaps } = accumulators[listNumber], weight = list.places[position].weight;
        for (let index = 0; index < sums.length; index++) sums[index] += weight * minutes[index];
        gaps[position] = { tiles: Uint32Array.from(gapTiles), hours: Uint32Array.from(gapHours) };
      }
      resultNumber++; calculationsDone++;
    }
  }
  await ended;
  if (resultNumber !== placeTiles.length) throw new Error("list_results wrote " + resultNumber + " results instead of " + placeTiles.length);
  await finishView(); writeManifest();
  console.log(`${direction} ${kindOfDay} ${ticketMode}: done, ${Math.round((Date.now() - started) / 1000)} s since the start, ${calculationsDone} calculations so far`);
}

// The view a shared link opens by default comes first (Monday to Thursday, all connections), then the other views.
const runs = TICKET_MODES.flatMap((ticketMode) => KINDS_OF_DAY.flatMap((kindOfDay) => DIRECTIONS.map((direction) => [direction, kindOfDay, ticketMode])))
  .filter(([, kindOfDay, ticketMode]) => !only || only.split("+").includes(kindOfDay + "," + ticketMode)).filter((view) => !lists.every((list) => (written[list.key] || {})[view.join("|")]));
console.log(`${lists.length} lists, ${placeTiles.length} places on tiles of their own, ${runs.length} runs of ${placeTiles.length} calculations, ${processCount} at a time`);
await Promise.all(Array.from({ length: processCount }, async () => { while (runs.length) await run(...runs.shift()); }));
fs.rmSync(stationTilesFile);
const manifest = writeManifest();
const sizes = manifest.lists.flatMap((list) => Object.values(list.files).map((file) => file.bytes)), qualities = manifest.lists.flatMap((list) => Object.values(list.files));
console.log(`${sizes.length} files, ${(sizes.reduce((sum, bytes) => sum + bytes, 0) / 1e6).toFixed(1)} MB in total, largest ${(Math.max(...sizes) / 1e6).toFixed(2)} MB, in the right colour step: hours at least ${(100 * Math.min(...qualities.map((file) => file.hours_in_step))).toFixed(2)}%, shown values at least ${(100 * Math.min(...qualities.map((file) => file.shown_in_step))).toFixed(2)}%, ${Math.round((Date.now() - started) / 1000)} s`);
for (const list of manifest.lists) console.log(`  ${list.name}: ${(Object.values(list.files).reduce((sum, file) => sum + file.bytes, 0) / 1e6).toFixed(1)} MB`);
