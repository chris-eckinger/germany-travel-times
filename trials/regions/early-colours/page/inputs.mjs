// node inputs.mjs PAGE-CODE DATA-FOLDER(regions.json) DUMP PLACES OUT part parts: for every place the 24 minutes at all stations of the shared table, to and from,
// with the page's own helper: the place's region alone, then the table.
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [code, folder, dump, placesFile, out, part, parts] = process.argv.slice(2);
globalThis.fetch = async (name) => { const bytes = fs.readFileSync(path.join(folder, String(name).replace(/^.*?(data\/)/, "$1").replace(/\?.*/, ""))); return new Response(bytes, { headers: { "content-length": bytes.length } }); };
const makeHelper = async (tag) => { const waiting = new Map(); let next = 1; const self = { postMessage: (data) => { if (data.id === undefined) return; const w = waiting.get(data.id); waiting.delete(data.id); data.error ? w[1](new Error(data.error)) : w[0](data); } };
  globalThis.self = self; const copy = path.join(out + ".code" + part + tag); fs.cpSync(code, copy, { recursive: true }); fs.writeFileSync(path.join(copy, "package.json"), '{"type":"module"}');
  const file = path.join(copy, "regionhelper.js"); fs.writeFileSync(file, "const self = globalThis.self;\n" + fs.readFileSync(file, "utf8")); await import(pathToFileURL(file)); return (message) => new Promise((yes, no) => { const id = next++; waiting.set(id, [yes, no]); self.onmessage({ data: { id, ...message } }); }); };
const near = await makeHelper("a"), table = await makeHelper("b"), regions = JSON.parse(fs.readFileSync(path.join(folder, "regions.json")));
for (const ask of [near, table]) await ask({ job: "start", engineFile: regions.engine, changeRows: regions.rows, usualSpeed: 0 });
const read = (name, Type) => { const bytes = fs.readFileSync(path.join(dump, name)); return new Type(bytes.buffer, bytes.byteOffset, bytes.length / Type.BYTES_PER_ELEMENT); };
const offsets = read("tile_accessOffsets.Uint32Array", Uint32Array), stations = read("tile_accessStations.Int32Array", Int32Array), seconds = read("tile_accessSeconds.Uint16Array", Uint16Array), region = read("part_b.i4", Int32Array);
const counts = new Int32Array(256), number = Int32Array.from(region, (own) => counts[own]++), bytes = fs.readFileSync(placesFile), places = new Int32Array(bytes.buffer.slice(bytes.byteOffset + 4, bytes.byteOffset + bytes.length));
const files = (one, walks) => one + " " + walks, days = [0, 0, 0], file = fs.openSync(`${out}.${part}`, "w"), mine = [...places.keys()].filter((index) => index % parts === +part);
const shared = { file: files(regions.shared.all, regions.sharedWalks.all), days, ticket: 0, isShared: true, mostEntries: 0 }, order = mine.slice().sort((one, other) => region[stations[offsets[places[one]]]] - region[stations[offsets[places[other]]]]);
let size = 0, begun = performance.now(), done = 0;
for (const index of order) {
  const access = new Map(), tile = places[index];
  for (let entry = offsets[tile]; entry < offsets[tile + 1]; entry++) { const own = region[stations[entry]]; if (!access.has(own)) access.set(own, { stations: [], seconds: [] }); access.get(own).stations.push(number[stations[entry]]); access.get(own).seconds.push(seconds[entry]); }
  for (const direction of [0, 1]) {
    const given = [];
    for (const [own, one] of access) given.push((await near({ job: "surroundings", part: { file: files(regions.regions[own].file, regions.regions[own].walks), days, ticket: 0, isShared: false, mostEntries: 0 }, direction, access: one, tiles: null, place: null })).values);
    const { hours } = await table({ job: "shared", part: shared, direction, given, regionsOfPairs: regions.pairs, withHours: true });
    const kept = new Uint16Array(hours.length / 24 * 14); for (let one = 0; one < hours.length / 24; one++) kept.set(hours.subarray(24 * one + 6, 24 * one + 20), 14 * one);
    size = kept.length * 2; fs.writeSync(file, new Uint8Array(kept.buffer), 0, size, Math.floor(index / parts) * 2 * size + direction * size);
  }
  if (++done % 20 === 0) console.error(done, "of", order.length, ((performance.now() - begun) / 1000 / done).toFixed(2), "s a place");
}
console.error("stations of the table", size / 28);
for (const tag of ["a", "b"]) fs.rmSync(out + ".code" + part + tag, { recursive: true });
