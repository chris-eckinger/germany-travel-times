// node read_list.mjs REGION_FOLDER LIST: reads a list of well_connected.py as the page could, and checks it against shapes.bin and index.json of the region files.
import fs from "node:fs"; import zlib from "node:zlib";
const [folder, list] = process.argv.slice(2), index = JSON.parse(fs.readFileSync(folder + "/index.json")), shapes = fs.readFileSync(folder + "/shapes.bin"), file = fs.readFileSync(list);
const plane = (bytes, at, count, width, item) => { let value = 0; for (let one = 0; one < width; one++) value += bytes[at + one * count + item] * 2 ** (8 * one); return value; };
const entries = new Map(); for (let entry = 0; entry < shapes.readUInt32LE(12); entry++) { const at = 64 + 40 * entry; entries.set(shapes.toString("latin1", at, at + 24).replace(/\0.*$/, ""), zlib.inflateSync(shapes.subarray(shapes.readUInt32LE(at + 32), shapes.readUInt32LE(at + 32) + shapes.readUInt32LE(at + 36)))); }
if (file.toString("latin1", 0, 8) !== "WELLCON1") throw new Error("not a list");
const level = file.readUInt32LE(8), regions = file.readUInt32LE(12), body = zlib.inflateSync(file.subarray(20)), bits = 3 * (9 - level), groupsInAll = (body.length - 4 * regions) / 2;
let group = 0, wrong = 0, chosen = 0, sameAsFirst = 0;
for (let at = 0; at < regions; at++) {
  const region = plane(body, 0, regions, 2, at), groups = plane(body, 2 * regions, regions, 2, at), cell = ((0x08300000 | region << 4 | 0xF) >>> 0).toString(16) + "ffffffff", number = index.regions.findIndex((one) => one.cell === cell);
  const shape = entries.get(String(number)); if (!shape) { wrong += groups; group += groups; continue; }
  const count = shape.length / 4, positions = []; let before = 0; for (let tile = 0; tile < count; tile++) positions.push(before += plane(shape, count, count, 3, tile));
  const there = new Set(positions), order = [...new Set(positions.map((position) => position >>> bits))]; if (order.length !== groups) wrong++;
  const first = new Map(); for (const position of positions) if (!first.has(position >>> bits)) first.set(position >>> bits, position);
  for (let one = 0; one < groups; one++, group++) { const position = order[one] * 2 ** bits + plane(body, 4 * regions, groupsInAll, 2, group); chosen++; if (!there.has(position)) wrong++; if (first.get(order[one]) === position) sameAsFirst++; }
}
console.log(`H3 ${level}: ${regions} regions (${index.regions.filter((one) => one.tiles).length} with tiles in the page), ${chosen} tiles chosen, ${wrong} not found, ${sameAsFirst} the same as the coarse tile`);
