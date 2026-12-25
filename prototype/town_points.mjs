// Every town of web/alltowns.json as a list for prototype/fit_summits.mjs (in place of its summits/points.json): the small and the large tile at the centre of each; that script keeps the one that exists.
//     node prototype/town_points.mjs <h3-js as .cjs> web/alltowns.json <points.json>
import fs from "node:fs"; import { createRequire } from "node:module"; const h3 = createRequire(import.meta.url)(process.argv[2]);
const { names, steps } = JSON.parse(fs.readFileSync(process.argv[3])); let n = 0, e = 0; const out = {}; const seen = new Set();
names.forEach((name, i) => { n += steps[2 * i]; e += steps[2 * i + 1]; const c = h3.latLngToCell(n / 1000, e / 1000, 9), cell = h3.cellToParent(c, 3), id = BigInt("0x" + c), pos = Number((id >> 18n) & 0x3FFFFn);
  for (const key of [pos * 2 + 1, (pos & ~7) * 2]) if (!seen.has(cell + key)) { seen.add(cell + key); (out[cell] = out[cell] || []).push([key, 0, ""]); } });
for (const l of Object.values(out)) l.sort((a, b) => a[0] - b[0]); fs.writeFileSync(process.argv[4], JSON.stringify(out)); console.log(names.length, seen.size);
