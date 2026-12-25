// The body for the 3D printer (web/relief.js): node checks/site/relief_check.mjs [file.stl ...]
// Closed (every edge belongs to two triangles that run along it in opposite directions), no triangle without area, volume as the heights say, no overhang. Random fields, nasty ones, and the files named.
import fs from "node:fs";
import { makeRelief, stlOf } from "../../web/relief.js";
let failed = 0; const say = (name, isRight, more = "") => { if (!isRight) failed++; console.log((isRight ? "ok      " : "FAILED  ") + name + (more ? "  " + more : "")); };
export function look(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length), count = view.getUint32(80, true), edges = new Map(); let volume = 0, flat = 0, hanging = 0, turned = 0; const least = [1e9, 1e9, 1e9], most = [-1e9, -1e9, -1e9], names = new Map(), nameOf = (p) => { const text = p.map((one) => Math.round(one * 1000)).join(); if (!names.has(text)) names.set(text, names.size); return names.get(text); };
  if (bytes.length !== 84 + 50 * count) return { count, wrong: "length" };
  for (let at = 84; at < bytes.length; at += 50) {
    const p = [0, 1, 2].map((corner) => [0, 1, 2].map((axis) => view.getFloat32(at + 12 + 12 * corner + 4 * axis, true))), [a, b, c] = p, u = b.map((one, i) => one - a[i]), v = c.map((one, i) => one - a[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (Math.hypot(...n) < 1e-6) flat++; if (n[2] < -1e-6 && p.some((one) => one[2] > 1e-6)) hanging++; if (n[0] * view.getFloat32(at, true) + n[1] * view.getFloat32(at + 4, true) + n[2] * view.getFloat32(at + 8, true) <= 0) turned++;
    volume += (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6; for (const one of p) one.forEach((value, axis) => { least[axis] = Math.min(least[axis], value); most[axis] = Math.max(most[axis], value); });
    const ids = p.map(nameOf); for (let i = 0; i < 3; i++) { const key = ids[i] * 4194304 + ids[(i + 1) % 3]; edges.set(key, (edges.get(key) || 0) + 1); }
  }
  let open = 0; for (const [key, times] of edges) { const from = Math.floor(key / 4194304), to = key % 4194304; if (times !== 1 || edges.get(to * 4194304 + from) !== 1) open++; }
  return { count, open, flat, hanging, turned, volume, size: most.map((one, axis) => one - least[axis]) };
}
const judge = (name, bytes, expected) => { const found = look(bytes), isRight = !found.wrong && !found.open && !found.flat && !found.hanging && !found.turned && found.volume > 0 && (expected === undefined || Math.abs(found.volume - expected) < 1e-3 * expected); say(name, isRight, `${found.count} triangles, ${(bytes.length / 1e6).toFixed(1)} MB, open edges ${found.open}, without area ${found.flat}, overhanging ${found.hanging}, ${(found.volume / 1000).toFixed(1)} cm³, ${found.size.map((one) => one.toFixed(1)).join(" x ")} mm`); };
if (!process.argv[1].endsWith("relief_check.mjs")) { /* only look() is wanted */ }
else if (process.argv.length > 2) for (const file of process.argv.slice(2)) judge(file, new Uint8Array(fs.readFileSync(file)));
else {
  let seed = 5; const next = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const fields = { "all alike": () => 3, "nothing": () => -1, "chessboard": (x, y) => ((x >> 2) + (y >> 2)) % 2 * 5, "slanting stripes": (x, y) => ((x + y) >> 2) % 9, "noise": () => Math.floor(next() * 11) - 1, "patches": (x, y) => Math.floor(5 + 5 * Math.sin(x / 7) * Math.cos(y / 5 + x / 11)) };
  for (const [name, one] of Object.entries(fields)) { const across = 90, down = 120, numbers = Int16Array.from({ length: across * down }, (_, at) => one(at % across, Math.floor(at / across))), made = makeRelief({ numbers, across, down, steps: 10, pegs: [{ x: 0.5, y: 0.5 }, { x: 0, y: 0 }, { x: 0.52, y: 0.5 }, { x: 1, y: 1 }] }); judge(name, stlOf(made.triangles, 0.5, "x"), made.field.reduce((sum, height) => sum + height * 0.2 * 0.25, 0)); }
}
if (process.argv[1].endsWith("relief_check.mjs")) process.exit(failed ? 1 : 0);
