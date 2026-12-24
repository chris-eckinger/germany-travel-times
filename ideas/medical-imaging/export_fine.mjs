// node --max-old-space-size=11000 export_fine.mjs SITE OUT [tiles|days] [KIND,KIND...]: as export_inputs.mjs (branch claude/research-search), with small tiles in all countries, their H3 ids, and two or three kinds of day. Lies beside a folder "web" of the page (branch claude/equal-countries-ui).
import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module"; import { fileURLToPath } from "node:url";
const site = path.resolve(process.argv[2]), output = path.resolve(process.argv[3]), web = path.join(path.dirname(fileURLToPath(import.meta.url)), "web");
fs.mkdirSync(output, { recursive: true });
const vendor = fs.readdirSync(site + "/data").length && [site + "/vendor/h3-js.umd.js", web + "/vendor/h3-js.umd.js"].find((f) => fs.existsSync(f));
globalThis.h3 = createRequire(import.meta.url)(vendor); globalThis.location = { href: "http://localhost/" };
globalThis.fetch = async (address) => { const text = String(address), file = path.join(site, text.startsWith("file:") ? path.relative(web, fileURLToPath(text)) : text); return new Response(fs.readFileSync(file)); };
const T = await import(web + "/tiles.js"), C = await import(web + "/countries.js"), D = await import(web + "/data.js");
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
const manifest = JSON.parse(fs.readFileSync(site + "/manifest.json")), index = await C.loadCountryIndex(manifest); index.sets = [];
const countries = C.describeCountries(index, Object.keys(index.countries), manifest, true), canonical = await C.loadCanonicalStations(countries); console.log(countries.keys.join(" "));
if (process.argv[4] !== "tiles") {
  for (const kind of (process.argv[5] || "weekday,saturday,sunday").split(",").filter(Boolean)) {
    const joined = await C.openJoinedTimetable(countries, manifest.days[kind].file.file, kind, canonical, "all"), arrays = {};
    const lists = await joined.fill((name, type, count) => { arrays[name] = new type(count); return () => arrays[name]; });
    for (const [name, values] of Object.entries(lists)) arrays[name] = Int32Array.from(values);
    write(kind + ".bin", arrays); console.log(kind, joined.tripCount, "trips", joined.hopCount, "hops");
  }
  const paths = await C.loadJoinedFootpaths(countries, manifest.footpaths.file.file, canonical), changes = await C.loadJoinedChangeTimes(countries, manifest.stations.file.file, canonical);
  write("footpaths.bin", { footpath_offsets: paths.offsets, footpath_targets: paths.targets, footpath_seconds: Uint16Array.from(paths.seconds) });
  const lat = new Int32Array(countries.stationCount), lon = new Int32Array(countries.stationCount);
  const own = await read(manifest.stations.file.file); lat.set(own.latitude_e7); lon.set(own.longitude_e7);
  for (const part of countries.parts) { const one = await read(part.stations.file || part.stations.file.file); const at = part.offset ?? part.stationOffset; if (at === undefined) throw new Error(Object.keys(part).join()); lat.set(one.latitude_e7, at); lon.set(one.longitude_e7, at); }
  write("where.bin", { latitude_e7: lat, longitude_e7: lon }); fs.writeFileSync(output + "/parts.json", JSON.stringify(countries.parts.map((part) => [part.key, part.offset ?? part.stationOffset])));
  write("stations.bin", { change_row: changes.stationRows, change_rows: changes.rows });
} else {
  const tiles = await T.addCountryTiles(await T.loadTiles(manifest, () => {}, "mixed"), countries, canonical, () => {});
  console.log(tiles.count, tiles.accessStations.length, tiles.homeCount, tiles.canonicalStations); let first = tiles.homeCount; const ranges = { germany: [0, first] }; for (const part of countries.parts) { const count = C.tileCountOf({ isFine: true, tiles: part.tiles }); ranges[part.key] = [first, first += count]; } console.log(first === tiles.count, JSON.stringify(ranges)); fs.writeFileSync(output + "/ranges.json", JSON.stringify(ranges));
  write("tiles.bin", { latitude_e7: tiles.latitudeE7, longitude_e7: tiles.longitudeE7, access_offsets: Int32Array.from(tiles.accessOffsets), access_stations: Int32Array.from(tiles.accessStations), access_seconds: Uint16Array.from(tiles.accessSeconds) });
  write("ids.bin", { low: Uint32Array.from(tiles.low), high: Uint32Array.from(tiles.high), population: Int32Array.from(tiles.population) });
}
