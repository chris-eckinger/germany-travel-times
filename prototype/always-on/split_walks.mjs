// Takes the walks between stops out of the region files of a finished site and puts them into files of their own beside them (last step of prepare.sh).
//   node split_walks.mjs <site folder>
// Why: the walks come from OpenStreetMap (ODbL); some timetables may not lie in one file with them (Slovenia: CC BY-SA, Paris and Lyon: Licence Mobilites).
// regions.json and regions-set-*.json then name both files of a region ("file" and "walks"; "shared" and "sharedWalks") and have format 2. Only the browser
// puts them together again (withWalks in web/regions.js). Checked here for every file: the result is the old file, byte for byte.
import fs from "node:fs"; import path from "node:path"; import zlib from "node:zlib"; import { createHash } from "node:crypto"; import { withWalks } from "../../web/regions.js";
const site = process.argv[2]; if (!site) { console.log("Usage: see the first lines of this file"); process.exit(2); }
const HEAD = 42, FOOTPATHS = 7, SECTIONS = 21, FIRST = 1, BEHIND = 4;        // build.cpp: head of 21 numbers and 21 places of sections; foot_n, foot_to and foot_sec are sections 1 to 3
const sum = { before: 0, timetables: 0, walks: 0, files: 0 };
function split(name) {
  const packed = fs.readFileSync(path.join(site, name)), raw = zlib.inflateSync(packed), all = new Uint8Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)), head = new Int32Array(all.buffer, 0, HEAD);
  const begin = head[SECTIONS + FIRST], end = head[SECTIONS + BEHIND], block = all.slice(begin, end), walkHead = Int32Array.of(head[1], head[FOOTPATHS], head[SECTIONS + 2] - begin, head[SECTIONS + 3] - begin);
  const walks = new Uint8Array(16 + block.length); walks.set(new Uint8Array(walkHead.buffer)); walks.set(block, 16);
  const rest = new Uint8Array(all.length - block.length), restHead = new Int32Array(rest.buffer, 0, HEAD); rest.set(all.subarray(0, begin)); rest.set(all.subarray(end), begin);
  restHead[FOOTPATHS] = 0; for (let section = FIRST; section < 21; section++) restHead[SECTIONS + section] = section <= BEHIND ? begin : head[SECTIONS + section] - block.length;
  const cut = [100, 5000, rest.length].map((to, index, list) => rest.slice(index ? Math.min(list[index - 1], rest.length) : 0, Math.min(to, rest.length)));      // pieces, as a browser unpacks them
  const again = withWalks(cut, walks.slice()); if (again.length !== all.length || Buffer.compare(Buffer.concat(again.pieces), Buffer.from(all.buffer))) throw new Error(name + " does not come out the same again");
  const save = (label, bytes) => { const data = zlib.deflateSync(bytes, { level: 9, memLevel: 9 }), file = name.replace(/-[0-9a-f]{10}\.bin$/, `${label}-${createHash("sha256").update(data).digest("hex").slice(0, 10)}.bin`); fs.writeFileSync(path.join(site, file), data); return [file, data.length]; };
  const [file, size] = save("", rest), [walkFile, walkSize] = save("-walks", walks); if (file !== name) fs.rmSync(path.join(site, name));
  sum.before += packed.length; sum.timetables += size; sum.walks += walkSize; sum.files++;
  return { file, walks: walkFile };
}
for (const list of fs.readdirSync(site).filter((name) => /^regions(-set-.*)?\.json$/.test(name))) {
  const regions = JSON.parse(fs.readFileSync(path.join(site, list), "utf8")); if (regions.format !== 1) { console.log(list, "is split already"); continue; }
  regions.format = 2; regions.regions = regions.regions.map((region) => ({ ...region, ...split(region.file) }));
  if (regions.shared) { regions.sharedWalks = {}; for (const ticket of Object.keys(regions.shared)) { const { file, walks } = split(regions.shared[ticket]); regions.shared[ticket] = file; regions.sharedWalks[ticket] = walks; } }
  fs.writeFileSync(path.join(site, list), JSON.stringify(regions));
}
console.log(`walks apart: ${sum.files} files of ${(sum.before / 1e6).toFixed(2)} MB are now ${(sum.timetables / 1e6).toFixed(2)} MB timetables and ${(sum.walks / 1e6).toFixed(2)} MB walks; put together again each is the same as before`);
