// Cuts shapes.bin (which tiles there are, one stream per region) into one file per H3 cell of resolution 1, like the files of class a:
//     node prototype/split_shapes.mjs <region folder>          after build_regions.mjs, or in a packed page (its folder regions-...)
// A map of one city needs a few of these files instead of the whole. Every region of index.json gets "shape", the name of its file, named after its content.
// shapes.bin stays: the programs that prepare the tiles read it, and a page from before.
import { createHash } from "node:crypto"; import fs from "node:fs"; import path from "node:path";
const folder = process.argv[2], index = JSON.parse(fs.readFileSync(path.join(folder, "index.json"))), inFolder = path.dirname(index.shapes), whole = fs.readFileSync(path.join(folder, index.shapes)), groups = new Map();
if (whole.toString("latin1", 0, 8) !== "GTTDATA1") throw new Error("shapes.bin is not in the expected format");
for (let entry = 0; entry < whole.readUInt32LE(12); entry++) {
  const at = 64 + 40 * entry, number = Number(whole.toString("latin1", at, at + 24).replace(/\0.*/s, "")), coarse = /a-([0-9a-f]{6})\./.exec(index.regions[number].a)[1];
  if (!groups.has(coarse)) groups.set(coarse, []); groups.get(coarse).push({ at, number, offset: whole.readUInt32LE(at + 32), length: whole.readUInt32LE(at + 36) });
}
let bytes = 0;
for (const [coarse, list] of groups) {
  const start = 64 + 40 * list.length, file = Buffer.alloc(start + list.reduce((sum, { length }) => sum + length, 0)); whole.copy(file, 0, 0, 64); file.writeUInt32LE(list.length, 12);
  list.reduce((position, { at, offset, length }, entry) => { const own = 64 + 40 * entry; whole.copy(file, own, at, at + 40); file.writeUInt32LE(position, own + 32); whole.copy(file, position, offset, offset + length); return position + length; }, start);
  const name = path.join(inFolder, `shapes-${coarse}.${createHash("sha256").update(file).digest("hex").slice(0, 10)}.bin`).replace(/\\/g, "/");
  fs.writeFileSync(path.join(folder, name), file); bytes += file.length; for (const { number } of list) index.regions[number].shape = name;
}
fs.writeFileSync(path.join(folder, "index.json"), JSON.stringify(index));
console.log(`${groups.size} files with the shapes of ${[...groups.values()].flat().length} regions, ${(bytes / 1e6).toFixed(1)} MB`);
