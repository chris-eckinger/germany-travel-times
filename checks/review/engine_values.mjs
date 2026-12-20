// Reviewer's test, step 2: what the engine says. For each journey (origin tile O, destination tile D, kind of day):
// the 24 door-to-door hourly values by the exact rule, once as "to the place D" read at tile O and once as "from the place O"
// read at tile D. Both are the same quantity: mean travel time O -> D by the hour of leaving O.
// Writes checks/build/review/journeys-<kind>.txt (access lists, direct walk, engine values) and the footpaths as plain
// 32-bit files for reference_search.c.
// Usage: node checks/review/engine_values.mjs
import fs from "node:fs";
import path from "node:path";
import { projectFolder, TO_PLACE, FROM_PLACE } from "../engine_host.mjs";
import { prepare, readContainer } from "../real_data.mjs";

const JOURNEYS = [   // name, kind of day, origin [latitude, longitude], destination
  ["Bodenmais (Bavarian Forest) -> Regensburg centre", "weekday", [49.067, 13.100], [49.0170, 12.0970]],
  ["Oberursel -> Frankfurt Hauptwache", "weekday", [50.2020, 8.5790], [50.1136, 8.6790]],
  ["Hamburg-Altona -> Lueneburg centre", "friday", [53.5520, 9.9350], [53.2490, 10.4080]],
  ["Mirow (Mecklenburg lakes) -> Berlin Alexanderplatz", "friday", [53.2770, 12.8110], [52.5219, 13.4132]],
  ["Leipzig-Connewitz -> Dresden-Neustadt", "sunday", [51.3100, 12.3730], [51.0660, 13.7400]],
];
const out = path.join(projectFolder, "checks/build/review");
const metres = (a, b) => { const r = Math.PI / 180, h = Math.sin((b[0] - a[0]) * r / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin((b[1] - a[1]) * r / 2) ** 2; return 2 * 6371008.8 * Math.asin(Math.sqrt(h)); };

// all tiles of Germany: centre and access list
const tiles = [];
for (const part of ["000", "001", "002"]) {
  const s = readContainer(path.join(projectFolder, `data/walking/germany/containers/tiles-${part}.raw.bin`)).streams;
  for (let tile = 0; tile < s.latitude_e7.length; tile++) tiles.push({ s, tile });
}
const centre = ({ s, tile }) => [s.latitude_e7[tile] / 1e7, s.longitude_e7[tile] / 1e7];
const access = ({ s, tile }) => { const list = []; for (let e = s.access_offsets[tile]; e < s.access_offsets[tile + 1]; e++) list.push([s.access_stations[e], s.access_seconds[e]]); return list; };
const nearest = (point) => { let best = null, bestMetres = Infinity; for (const t of tiles) { const c = centre(t); if (Math.abs(c[0] - point[0]) > 0.02) continue; const d = metres(c, point); if (d < bestMetres) { bestMetres = d; best = t; } } return best; };

{ const f = readContainer(path.join(projectFolder, "data/walking/germany/containers/footpaths.raw.bin")).streams;
  for (const name of ["footpath_offsets", "footpath_targets", "footpath_seconds"]) fs.writeFileSync(path.join(out, name + ".i32"), Buffer.from(Int32Array.from(f[name]).buffer)); }

for (const kind of [...new Set(JOURNEYS.map((j) => j[1]))]) {
  const { host, stations } = await prepare(kind);
  let text = "";
  for (const [name, , from, to] of JOURNEYS.filter((j) => j[1] === kind)) {
    const O = nearest(from), D = nearest(to), direct = Math.ceil(metres(centre(O), centre(D)) * 1.33 / (4.8 / 3.6));
    host.scan(TO_PLACE, access(D), true); const toValues = [...host.evaluateTiles([{ access: access(O), directWalkSeconds: direct }], 0)];
    host.scan(FROM_PLACE, access(O), true); const fromValues = [...host.evaluateTiles([{ access: access(D), directWalkSeconds: direct }], 0)];
    text += `J ${name}\nW ${direct}\n`;
    for (const [letter, tile] of [["O", O], ["D", D]]) text += `${letter} ${access(tile).length} ${access(tile).flat().join(" ")}\n`;
    text += `T ${toValues.join(" ")}\nF ${fromValues.join(" ")}\n`;
    console.log(kind, name, "origin", centre(O), access(O).map(([s, w]) => `${stations.names(s)} ${w}s`).join("; "), "| destination", centre(D), access(D).map(([s, w]) => `${stations.names(s)} ${w}s`).join("; "));
    console.log("  engine to  :", toValues.join(" ")); console.log("  engine from:", fromValues.join(" "));
  }
  fs.writeFileSync(path.join(out, `journeys-${kind}.txt`), text);
}
