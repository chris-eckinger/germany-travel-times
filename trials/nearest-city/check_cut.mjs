// Whether the cut lists "this size or larger" (farUp, filesUp) hold in every tile the smallest number of the single lists of these sizes: node check_cut.mjs <region folder after near_city_files.mjs>
import fs from "node:fs"; import path from "node:path"; import zlib from "node:zlib";
const folder = process.argv[2], near = JSON.parse(fs.readFileSync(path.join(folder, "nearcity.json")));
const read = (file) => { const bytes = fs.readFileSync(path.join(folder, file)), found = new Map(); for (let entry = 0; entry < bytes.readUInt32LE(12); entry++) { const at = 64 + 40 * entry, from = bytes.readUInt32LE(at + 32); found.set(bytes.toString("latin1", at, at + 24).replace(/\0.*/s, ""), zlib.inflateSync(bytes.subarray(from, from + bytes.readUInt32LE(at + 36)))); } return found; };
let tiles = 0, wrong = 0;
const compare = (singles, ups) => { const all = singles.map(read); ups.forEach((file, band) => { for (const [name, bytes] of read(file)) for (let tile = 0; tile < bytes.length; tile++) { let least = 24; for (let one = band; one < all.length; one++) least = Math.min(least, all[one].get(name)[tile]); tiles++; if (least !== bytes[tile]) wrong++; } }); };
compare(near.far, near.farUp); near.files[0].forEach((_, cell) => compare(near.files.map((one) => one[cell]), near.filesUp.map((one) => one[cell])));
console.log(near.bands.length + " sizes, values compared: " + tiles + ", wrong: " + wrong);
