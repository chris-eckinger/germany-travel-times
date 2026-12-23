// Ready-made lists, last step: index.json of what is there, and the points of the stations.   node list_index.mjs <folder of list_inputs.mjs> <target folder>
import fs from "node:fs"; import path from "node:path"; import zlib from "node:zlib"; import crypto from "node:crypto";
const [inputs, target] = process.argv.slice(2), lists = JSON.parse(fs.readFileSync(path.join(inputs, "lists.json"))), about = { format: 1, mark: lists[0].mark, engine: "", points: "", lists: {} };
const named = (name, bytes, end) => { const file = `${name}-${crypto.createHash("sha256").update(bytes).digest("hex").slice(0, 10)}.${end}`; for (const old of fs.readdirSync(target)) if (old.startsWith(name + "-") && old !== file) fs.rmSync(path.join(target, old)); fs.writeFileSync(path.join(target, file), bytes); return file; };
about.engine = named("reader", fs.readFileSync(path.join(target, "region_list.wasm")), "wasm");
const raw = fs.readFileSync(path.join(inputs, "station_points.u2")), points = new Uint16Array(raw.buffer, raw.byteOffset, raw.length / 2), half = points.length / 2, planes = Buffer.alloc(raw.length);
for (let at = 0; at < points.length; at++) { const step = (points[at] - (at % half ? points[at - 1] : 0)) & 65535; planes[at] = step & 255; planes[at + points.length] = step >> 8; }
about.points = named("points", zlib.deflateSync(planes, { level: 9 }), "bin");
// The key of a list, as in web/storage.js, belongs to the page; here a list has its position in lists.json.
let total = 0, files = 0, worst = 1;
for (const file of fs.readdirSync(target).filter((one) => /^\d+-(from|to)-\w+-\w+\.json$/.test(one)).sort()) {
  const [list, ...view] = file.replace(".json", "").split("-"), quality = JSON.parse(fs.readFileSync(path.join(target, file))); if (!lists[list]) continue;
  (about.lists[list] = about.lists[list] || {})[view.join("|")] = { file: file.replace(".json", ".bin"), bytes: quality.bytes }; total += quality.bytes; files++; worst = Math.min(worst, quality.shown_in_step);
}
fs.writeFileSync(path.join(target, "index.json"), JSON.stringify(about)); console.log(`${files} files, ${(total / 1e6).toFixed(1)} MB, points ${(fs.statSync(path.join(target, about.points)).size / 1e6).toFixed(2)} MB; shown values in the right colour step, worst file: ${(100 * worst).toFixed(2)}%`);
