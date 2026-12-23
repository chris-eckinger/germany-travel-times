// Helper of missing_stops_link.sh: the timetables, footpaths and change times of two countries joined by their link, as the page joins them (web/countries.js).
//   node walking/missing_stops_link.mjs <first built> <first tiles> <second built> <second tiles> <link folder> <work folder>
// Written: the four kinds of day, footpaths.bin and stations.bin for missing_stops.c, and canonical.bin: the page's number of every station, the first country's
// stations before the second's.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const [firstBuilt, firstTiles, secondBuilt, secondTiles, link, work] = process.argv.slice(2).map((folder) => path.resolve(folder));
globalThis.self = globalThis;
globalThis.fetch = async (address) => new Response(fs.readFileSync(fileURLToPath(String(address))));
const C = await import("../web/countries.js"), D = await import("../web/data.js"), KINDS = ["weekday", "friday", "saturday", "sunday"];
const address = (folder, name) => ({ file: pathToFileURL(path.join(folder, name)).href });
const daysOf = (folder, start) => Object.fromEntries(KINDS.map((kind) => [kind, { file: address(folder, `${start}-${kind}.bin`) }]));
const countOf = async (folder) => D.readContainerDirectory(await D.fetchDataFile(address(folder, "stations.bin").file)).streams.latitude_e7.count;
const firstCount = await countOf(firstBuilt), secondCount = await countOf(secondBuilt);
const part = { key: "second", offset: firstCount, stationCount: secondCount, stations: address(secondBuilt, "stations.bin"), footpaths: address(secondTiles, "footpaths.bin"), days: daysOf(secondBuilt, "service-day") };
const linkDays = Object.fromEntries(KINDS.map((kind) => [kind, address(link, `link-${kind}.bin`)]));
const countries = { stationCount: firstCount + secondCount, parts: [part], sets: [], feeds: [part], groups: [], offsets: { germany: 0, second: firstCount },
  links: [{ countries: ["germany", "second"], firstOffset: 0, secondOffset: firstCount, stations: address(link, "link-stations.bin"), footpaths: address(link, "link-footpaths.bin"), days: linkDays }] };

function write(name, streams) {        // the layout of prep/container.py, not compressed
  const names = Object.keys(streams), head = Buffer.alloc(64 + 40 * names.length), handle = fs.openSync(path.join(work, name), "w");
  let offset = head.length;
  head.write("GTTDATA1", 0); head.writeUInt32LE(offset, 8); head.writeUInt32LE(names.length, 12); head.write("export", 20);
  names.forEach((stream, number) => {
    const values = streams[stream], at = 64 + 40 * number, bytes = new Uint8Array(values.buffer, values.byteOffset, values.byteLength);
    offset += (8 - offset % 8) % 8;
    head.write(stream, at); head[at + 24] = values.BYTES_PER_ELEMENT; head[at + 25] = values instanceof Int32Array ? 1 : 0;
    head.writeUInt32LE(values.length, at + 28); head.writeUInt32LE(offset, at + 32); head.writeUInt32LE(bytes.length, at + 36);
    for (let done = 0; done < bytes.length; done += 1 << 30) fs.writeSync(handle, bytes, done, Math.min(1 << 30, bytes.length - done), offset + done);
    offset += bytes.length;
  });
  fs.writeSync(handle, head, 0, head.length, 0); fs.closeSync(handle);
}

fs.mkdirSync(work, { recursive: true });
const canonical = await C.loadCanonicalStations(countries);
for (const kind of KINDS) {
  const arrays = {}, joined = await C.openJoinedTimetable(countries, address(firstBuilt, `service-day-${kind}.bin`).file, kind, canonical, "all");
  const lists = await joined.fill((stream, type, count) => { arrays[stream] = new type(count); return () => arrays[stream]; });
  for (const [stream, values] of Object.entries(lists)) arrays[stream] = Int32Array.from(values);
  write(kind + ".bin", arrays);
  console.log(kind, joined.tripCount, "trips");
}
const paths = await C.loadJoinedFootpaths(countries, address(firstTiles, "footpaths.bin").file, canonical), change = await C.loadJoinedChangeTimes(countries, address(firstBuilt, "stations.bin").file, canonical);
write("footpaths.bin", { footpath_offsets: paths.offsets, footpath_targets: paths.targets, footpath_seconds: Uint16Array.from(paths.seconds) });
write("stations.bin", { change_row: change.stationRows, change_rows: change.rows });
write("canonical.bin", { canonical });
