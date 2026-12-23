// The network of a finished site for useless_walks: all countries, links, groups and additional sets on.
//   node --max-old-space-size=9000 trials/useless-walks/export_network.mjs <site folder> <output folder>
// Every trip is open, also those that a link or group replaces: whichever countries somebody switches on, no trip runs that is not in here.
// Beside the flags for all connections stand two for "D-Ticket only": as each country counts it, and also without what a link takes out.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const [siteFolder, output] = process.argv.slice(2), site = path.resolve(siteFolder) + "/";
fs.mkdirSync(output, { recursive: true });
globalThis.self = globalThis;
globalThis.fetch = async (address) => { const file = fileURLToPath(String(address)); return fs.existsSync(file) ? new Response(fs.readFileSync(file)) : new Response("", { status: 404 }); };
// The site's own code joins the countries. A copy of it is changed in three places, so that replaced trips stay open.
const copy = path.join(output, "page"), changes = [
  ["const close = (source, first, trip) => flags.fill(", "const close = () => {}, closeTrip = (source, first, trip) => flags.fill("],
  ["if (!covered[trip]) close(source, first, trip);", "if (!covered[trip]) closeTrip(source, first, trip);"],
  ['if (ticketMode !== "deutschlandticket") continue;', 'if (ticketMode !== "deutschlandticket" || globalThis.asEachCountryCounts) continue;']];
let code = fs.readFileSync(site + "countries.js", "utf8");
for (const [before, after] of changes) { if (code.split(before).length !== 2) throw new Error("web/countries.js has changed, look at how it closes trips: " + before); code = code.replace(before, after); }
fs.rmSync(copy, { recursive: true, force: true }); fs.mkdirSync(copy);
for (const name of fs.readdirSync(site)) if (/\.js(on)?$/.test(name) && name !== "countries.js") fs.copyFileSync(site + name, path.join(copy, name));
fs.symlinkSync(site + "data", path.join(copy, "data")); fs.writeFileSync(path.join(copy, "countries.js"), code);
const load = (name) => import(pathToFileURL(path.join(copy, name)).href);
const C = await load("countries.js"), D = await load("data.js"), manifest = JSON.parse(fs.readFileSync(site + "manifest.json", "utf8"));

const KIND = { Uint8Array: [1, 0], Uint16Array: [2, 0], Uint32Array: [4, 0], Int32Array: [4, 1] };
function write(name, streams) {
  const names = Object.keys(streams); let offset = 64 + 40 * names.length;
  const head = Buffer.alloc(offset), handle = fs.openSync(path.join(output, name), "w"); head.write("GTTDATA1", 0); head.writeUInt32LE(offset, 8); head.writeUInt32LE(names.length, 12); head.write("export", 20);
  names.forEach((stream, number) => {
    const values = streams[stream], [bytes, signed] = KIND[values.constructor.name], at = 64 + 40 * number; offset += (8 - offset % 8) % 8;
    if (offset + values.byteLength >= 2 ** 32) throw new Error(name + " would be larger than its format allows");
    head.write(stream, at); head[at + 24] = bytes; head[at + 25] = signed; head.writeUInt32LE(values.length, at + 28); head.writeUInt32LE(offset, at + 32); head.writeUInt32LE(values.byteLength, at + 36);
    for (let done = 0; done < values.byteLength; done += 1 << 30) fs.writeSync(handle, new Uint8Array(values.buffer, values.byteOffset + done, Math.min(1 << 30, values.byteLength - done)), 0, Math.min(1 << 30, values.byteLength - done), offset + done);
    offset += values.byteLength;
  });
  fs.writeSync(handle, head, 0, head.length, 0); fs.closeSync(handle);
}

const index = await C.loadCountryIndex(manifest), countries = C.describeCountries(index, Object.keys(index.countries), manifest, true);
if (Object.keys(index.countries).length !== Object.keys(JSON.parse(fs.readFileSync(site + "countries.json", "utf8")).countries).length) throw new Error("a country does not fit the site and was left out");
const canonical = await C.loadCanonicalStations(countries);
for (const kind of Object.keys(manifest.days)) {
  const flags = {}; let arrays;
  for (const [ticket, own, name] of [["deutschlandticket", true, "hop_flags_ticket"], ["deutschlandticket", false, "hop_flags_ticket_abroad"], ["all", false, "hop_flags"]]) {
    globalThis.asEachCountryCounts = own; arrays = {};
    const joined = await C.openJoinedTimetable(countries, manifest.days[kind].file.file, kind, canonical, ticket);
    const lists = await joined.fill((stream, type, count) => { arrays[stream] = new type(count); return () => arrays[stream]; });
    for (const [stream, values] of Object.entries(lists)) arrays[stream] = Int32Array.from(values);
    flags[name] = arrays.hop_flags;
    if (name === "hop_flags") console.log(kind, joined.tripCount, "trips", joined.hopCount, "rides");
  }
  write(kind + ".bin", { ...arrays, ...flags });
}
// Footpaths, each with the number of the country whose own file has it (0: Germany, 255: none has it).
const paths = await C.loadJoinedFootpaths(countries, manifest.footpaths.file.file, canonical), homes = new Uint8Array(paths.targets.length).fill(255);
for (const [number, { file, offset }] of [{ file: manifest.footpaths.file.file, offset: 0 }, ...countries.parts.map((part) => ({ file: part.footpaths.file, offset: part.offset }))].entries()) {
  const container = D.readContainerDirectory(await D.fetchDataFile(file)), [offsets, targets, seconds] = await Promise.all(["footpath_offsets", "footpath_targets", "footpath_seconds"].map((name) => D.unpackStream(container, name)));
  for (let station = 0; station + 1 < offsets.length; station++) for (let at = offsets[station]; at < offsets[station + 1]; at++) {
    const from = canonical[offset + station], to = canonical[offset + targets[at]];
    for (let joined = paths.offsets[from]; joined < paths.offsets[from + 1]; joined++) if (paths.targets[joined] === to && paths.seconds[joined] === seconds[at] && homes[joined] === 255) homes[joined] = number;
  }
}
write("footpaths.bin", { footpath_offsets: Int32Array.from(paths.offsets), footpath_targets: Int32Array.from(paths.targets), footpath_seconds: Uint16Array.from(paths.seconds), footpath_home: homes });
write("canonical.bin", { canonical });
fs.writeFileSync(path.join(output, "network.json"), JSON.stringify({ parts: countries.parts.map(({ key, offset }) => ({ key, offset })), links: countries.links.map(({ countries: pair, firstOffset, secondOffset }) => ({ pair, firstOffset, secondOffset })), sets: countries.sets.map(({ key, country, offset }) => ({ key, country, offset })) }));
fs.rmSync(copy, { recursive: true });
