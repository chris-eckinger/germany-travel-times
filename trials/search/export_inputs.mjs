// Writes what the page's worker hands to the engine (timetables of all four kinds of day, footpaths, change times, tiles) as
// uncompressed containers, for the native programs of this folder and engine/list_results.c. With countries: joined as the page does it.
//   node --max-old-space-size=9000 trials/search/export_inputs.mjs <site folder> <output folder> [<country> ... | all]
// Germany has the mixed tiles, other countries the large ones, as on the page at the start.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath, pathToFileURL } from "node:url";

const [siteFolder, output, ...wanted] = process.argv.slice(2), site = path.resolve(siteFolder) + "/";
fs.mkdirSync(output, { recursive: true });
globalThis.self = globalThis;
globalThis.fetch = async (address) => { const file = fileURLToPath(String(address)); return fs.existsSync(file) ? new Response(fs.readFileSync(file)) : new Response("", { status: 404 }); };
const h3File = fs.readdirSync(site + "vendor").find((name) => /^h3.*js$/.test(name) && !/LICEN/i.test(name)), module_ = { exports: {} };
vm.runInThisContext("(function(exports,module){" + fs.readFileSync(site + "vendor/" + h3File, "utf8") + "\n;return typeof h3!=='undefined'?h3:module.exports})")(module_.exports, module_);
if (module_.exports.latLngToCell) globalThis.h3 = module_.exports;
const load = (name) => import(pathToFileURL(site + name).href);
const C = await load("countries.js"), T = await load("tiles.js"), D = await load("data.js");
const manifest = JSON.parse(fs.readFileSync(site + "manifest.json", "utf8"));

const KIND = { Uint8Array: [1, 0], Uint16Array: [2, 0], Uint32Array: [4, 0], Int32Array: [4, 1] };
function write(name, streams) {
  const names = Object.keys(streams); let offset = 64 + 40 * names.length;
  const head = Buffer.alloc(offset); head.write("GTTDATA1", 0); head.writeUInt32LE(offset, 8); head.writeUInt32LE(names.length, 12); head.writeUInt32LE(0, 16); head.write("export", 20);
  const handle = fs.openSync(path.join(output, name), "w");
  names.forEach((stream, number) => {
    const values = streams[stream], [bytes, signed] = KIND[values.constructor.name], at = 64 + 40 * number;
    offset += (8 - offset % 8) % 8;
    head.write(stream, at); head[at + 24] = bytes; head[at + 25] = signed; head.writeUInt32LE(values.length, at + 28); head.writeUInt32LE(offset, at + 32); head.writeUInt32LE(values.byteLength, at + 36);
    if (values.byteLength) fs.writeSync(handle, new Uint8Array(values.buffer, values.byteOffset, values.byteLength), 0, values.byteLength, offset);
    offset += values.byteLength;
  });
  fs.writeSync(handle, head, 0, head.length, 0); fs.closeSync(handle);
}
const read = async (file) => { const container = D.readContainerDirectory(await D.fetchDataFile(file)), streams = {}; for (const name of Object.keys(container.streams)) streams[name] = await D.unpackStream(container, name); return streams; };

let countries = null, canonical = null;
if (wanted.length) {
  const index = await C.loadCountryIndex(manifest);
  countries = C.describeCountries(index, wanted[0] === "all" ? Object.keys(index.countries) : wanted, manifest, false);
  canonical = await C.loadCanonicalStations(countries);
  console.log(countries.keys.join(" "));
}
for (const kind of Object.keys(manifest.days)) {
  if (!countries) { write(kind + ".bin", await read(manifest.days[kind].file.file)); continue; }
  const joined = await C.openJoinedTimetable(countries, manifest.days[kind].file.file, kind, canonical, "all"), arrays = {};
  const lists = await joined.fill((name, type, count) => { arrays[name] = new type(count); return () => arrays[name]; });
  for (const [name, values] of Object.entries(lists)) arrays[name] = Int32Array.from(values);
  write(kind + ".bin", arrays); console.log(kind, joined.tripCount, "trips", joined.hopCount, "hops");
}
if (countries) {
  const paths = await C.loadJoinedFootpaths(countries, manifest.footpaths.file.file, canonical), changes = await C.loadJoinedChangeTimes(countries, manifest.stations.file.file, canonical);
  write("footpaths.bin", { footpath_offsets: paths.offsets, footpath_targets: paths.targets, footpath_seconds: Uint16Array.from(paths.seconds) });
  write("stations.bin", { change_row: changes.stationRows, change_rows: changes.rows });
} else {
  const paths = await read(manifest.footpaths.file.file), stations = await read(manifest.stations.file.file);
  write("footpaths.bin", { footpath_offsets: Int32Array.from(paths.footpath_offsets), footpath_targets: Int32Array.from(paths.footpath_targets), footpath_seconds: Uint16Array.from(paths.footpath_seconds) });
  write("stations.bin", { change_row: stations.change_row, change_rows: Int32Array.from(stations.change_rows) });
}
let tiles = await T.loadTiles(manifest, () => {}, "mixed");
if (countries) tiles = await T.addCountryTiles(tiles, countries, canonical, () => {});
write("tiles.bin", { latitude_e7: tiles.latitudeE7, longitude_e7: tiles.longitudeE7, access_offsets: Int32Array.from(tiles.accessOffsets), access_stations: Int32Array.from(tiles.accessStations), access_seconds: Uint16Array.from(tiles.accessSeconds) });
const lists = JSON.parse(fs.readFileSync(site + "lists.json", "utf8")).lists.map((list) => ({ name: list.name, tiles: list.places.map((place) => T.tileAt(tiles, place.latitude, place.longitude)) }));
const rural = [["Dobbertin", 53.6230, 12.0760], ["Schierke", 51.7655, 10.6560], ["Garmisch", 47.4917, 11.0955], ["Berlin Alexanderplatz", 52.5219, 13.4132], ["Koeln Hbf", 50.9430, 6.9589], ["Oberursel", 50.1990, 8.5871], ["Emmerich", 51.8347, 6.2455], ["Praha", 50.0830, 14.4353], ["Amsterdam", 52.3789, 4.9003], ["Stockholm", 59.3300, 18.0570]];
fs.writeFileSync(path.join(output, "places.json"), JSON.stringify({ tiles: tiles.count, lists, single: rural.map(([name, latitude, longitude]) => ({ name, tile: T.tileAt(tiles, latitude, longitude) })) }, null, 1));
console.log(tiles.count, "tiles");
