// Reads finished lists in a real browser the way the page does, with the walks of the region files of build_regions.mjs;
// for views with the D-Ticket with those of list_inputs.mjs, because the region files do not hold the additional ones.
//   node check_reader.mjs <folder of build_regions.mjs> <target folder of make_lists.sh> <folder of list_inputs.mjs> <list> <view, e.g. "from|weekday|all"> [views]
// PHONE=<site folder>: only Germany's regions, in a page of a phone's size, with the memory of the browser's page process. For a phone's speed, start it with less processor.
// Every region and class has to come back; the file's own check numbers prove that the values are those the writer had.
import fs from "node:fs"; import path from "node:path"; import http from "node:http"; import { createRequire } from "node:module"; import { fileURLToPath } from "node:url";
import { keyOfList } from "./regionlists.js";
const { chromium, devices } = createRequire(import.meta.url)("playwright"), [regions, lists, inputs, position, ...views] = process.argv.slice(2), list = keyOfList(JSON.parse(fs.readFileSync(path.join(inputs, "lists.json")))[position].places), here = path.dirname(fileURLToPath(import.meta.url));
const page = `<!doctype html><script type="module">
import { openRegionLists } from "/here/regionlists.js";
const load = async (file) => { const answer = await fetch(file); if (!answer.ok) throw new Error(file); return new Uint8Array(await answer.arrayBuffer()); }, json = async (file) => (await fetch(file)).json();
const inflate = async (bytes) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate"))).arrayBuffer());
const index = await json("/regions/index.json"), about = await json("/lists/index.json"), containers = new Map();
let isTicket = false;
async function walksOf(region, name) {
  if (isTicket) { const numbers = new Int32Array((await load("/walks/" + region + "-" + "abc".indexOf(name))).buffer), count = numbers[0]; if (!count) return null; const entries = numbers[count + 1]; return { offsets: numbers.slice(1, count + 2), stations: numbers.slice(count + 2, count + 2 + entries), seconds: numbers.slice(count + 2 + entries), areAllStations: true }; }
  const file = index.regions[region][name]; if (!file) return null; if (!containers.has(file)) containers.set(file, await load("/regions/" + file));
  const all = containers.get(file), view = new DataView(all.buffer), wanted = name === "a" ? String(region) : "block"; let bytes = null; if (name !== "a") containers.delete(file);
  for (let entry = 0; entry < view.getUint32(12, true); entry++) { const at = 64 + 40 * entry; if (new TextDecoder().decode(all.subarray(at, at + 24)).replace(/\\0+$/, "") === wanted) bytes = await inflate(all.subarray(view.getUint32(at + 32, true), view.getUint32(at + 32, true) + view.getUint32(at + 36, true))); }
  const number = (at) => (bytes[at] | bytes[at + 3] << 8 | bytes[at + 6] << 16 | bytes[at + 9] << 24), count = number(0), entries = number(1), added = number(2), counts = 12 + 3 * count, codes = counts + count, news = codes + entries, times = news + 3 * added, back = (value) => (value >>> 1) ^ -(value & 1);
  const { needs } = index.regions[region], starts = needs.map((need, at) => needs.slice(0, at).reduce((sum, one) => sum + index.regions[one].stations, 0)), localOf = (station) => { const at = needs.findIndex((need) => station >= index.regions[need].firstStation && station < index.regions[need].firstStation + index.regions[need].stations); return starts[at] + station - index.regions[needs[at]].firstStation; };
  const offsets = new Int32Array(count + 1), stations = new Int32Array(entries), seconds = new Int32Array(entries), recent = []; let last = 0, fresh = 0;
  for (let tile = 0, entry = 0; tile < count; tile++) { let before = 0; for (let one = 0; one < bytes[counts + tile]; one++, entry++) { const code = bytes[codes + entry]; let station; if (code < 255) [station] = recent.splice(code, 1); else { station = last += back(bytes[news + fresh] | bytes[news + added + fresh] << 8 | bytes[news + 2 * added + fresh] << 16); fresh++; } recent.unshift(station); if (recent.length > 250) recent.pop(); stations[entry] = localOf(station); seconds[entry] = before += back(bytes[times + entry] | bytes[times + entries + entry] << 8 | bytes[times + 2 * entries + entry] << 16); } offsets[tile + 1] = entry; }
  return { offsets, stations, seconds };
}
globalThis.run = async (list, view, damage, only) => { isTicket = view.endsWith("|deutschlandticket");
  const lists = await openRegionLists({ load: (file) => load("/lists/" + file).then((bytes) => { if (damage && file.endsWith(".bin") && !file.startsWith("points")) bytes[bytes.length >> 1] ^= 4; return bytes; }), index, about, workerAddress: "/here/regionlistworker.js" }), began = performance.now(), open = await lists.open(list, view); if (!open) { lists.close(); return "refused"; }
  const opened = performance.now() - began, result = { places: open.places.length, openMilliseconds: Math.round(opened), tiles: 0, refused: 0, milliseconds: { a: 0, b: 0, c: 0 }, blank: 0, gaps: 0, slowest: 0 };
  for (let region = 0; region < index.regions.length; region++) { if (!index.regions[region].tiles || only && !only.includes(region)) continue; const walks = {};
    for (const name of ["a", "b", "c"]) { const own = await walksOf(region, name); if (!own) continue; walks[name] = own; const from = performance.now(), sums = await open.sumsOf(region, name, walks), took = performance.now() - from; result.milliseconds[name] += took; result.slowest = Math.max(result.slowest, took); if (!sums || sums.sixteenths.length !== 24 * (own.offsets.length - 1)) { result.refused++; continue; } result.tiles += own.offsets.length - 1; for (const { hours } of sums.gaps) for (const one of hours) if (one === 0xFFFFFF) result.blank++; else result.gaps++; } }
  // other walks than those of the file have to be refused or to change nothing: at blank tiles they play no part, and walks count as 4.5 hours at most
  if (only) { globalThis.kept = [lists, open]; return result; }
  result.otherWalks = { refused: 0, sameValues: 0, wrongValues: 0 };
  for (let region = 0; region < index.regions.length; region++) { const own = index.regions[region].tiles ? await walksOf(region, "a") : null; if (!own) continue; const right = await open.sumsOf(region, "a", { a: own });
    const wrong = await open.sumsOf(region, "a", { a: { ...own, seconds: own.seconds.map((one) => one + 120) } }); if (!wrong) result.otherWalks.refused++; else if (wrong.sixteenths.every((one, at) => one === right.sixteenths[at])) result.otherWalks.sameValues++; else result.otherWalks.wrongValues++; }
  lists.close(); return result;
};
globalThis.isReady = true;
</script>`;
const read = (name) => { const bytes = fs.readFileSync(path.join(inputs, name)); return new Int32Array(bytes.buffer, bytes.byteOffset, bytes.length / 4); }; let ticket = null;
function ticketWalks(name) {
  if (!ticket) { ticket = { order: read("order.u4"), blocks: read("blocks.u4"), offsets: read("deutschlandticket/access_offsets.u4"), stations: read("deutschlandticket/access_stations.i4"), seconds: read("deutschlandticket/access_seconds.i4"), numberOf: [] }; read("station_order.i4").forEach((station, number) => { ticket.numberOf[station] = number; }); }
  const [region, part] = name.split("-").map(Number), at = 4 * (3 * region + part), first = ticket.blocks[at + 2], count = ticket.blocks[at + 3], offsets = [0], stations = [], seconds = [];
  for (let tile = first; tile < first + count; tile++) { const own = ticket.order[tile]; for (let entry = ticket.offsets[own]; entry < ticket.offsets[own + 1]; entry++) { stations.push(ticket.numberOf[ticket.stations[entry]]); seconds.push(ticket.seconds[entry]); } offsets.push(stations.length); }
  return Buffer.from(Int32Array.from([count, ...offsets].concat(stations, seconds)).buffer);
}
const server = http.createServer((request, answer) => { const { pathname } = new URL(request.url, "http://x"); if (pathname === "/") { answer.setHeader("content-type", "text/html"); answer.end(page); return; } const [, root, ...rest] = pathname.split("/"); if (root === "walks") { answer.end(ticketWalks(rest[0])); return; } const folder = { here, regions, lists }[root], file = folder && path.join(folder, path.basename(rest.join("/"))); if (!file || !fs.existsSync(file)) { answer.statusCode = 404; answer.end(); return; } answer.setHeader("content-type", file.endsWith(".js") ? "text/javascript" : "application/octet-stream"); fs.createReadStream(file).pipe(answer); }).listen(0);
await new Promise((resolve) => server.on("listening", resolve)); const isPhone = Boolean(process.env.PHONE), browser = await chromium.launch(), tab = await browser.newPage(isPhone ? devices["Pixel 7"] : {}); let failed = false;
tab.on("console", (message) => console.log("  page:", message.text())); tab.on("pageerror", (error) => { console.log("  page:", String(error)); failed = true; });
await tab.goto(`http://localhost:${server.address().port}/`); await tab.waitForFunction(() => globalThis.isReady);
if (isPhone) {
  const h3 = createRequire(import.meta.url)(path.join(process.env.PHONE, "vendor/h3-js.umd.js")), index = JSON.parse(fs.readFileSync(path.join(regions, "index.json"))), only = index.regions.flatMap(({ cell }, region) => { const [latitude, longitude] = h3.cellToLatLng(cell); return latitude > 47 && latitude < 55.2 && longitude > 5.8 && longitude < 15.1 ? [region] : []; });
  const memory = () => Math.max(...fs.readdirSync("/proc").filter((one) => /^\d+$/.test(one)).map((one) => { try { return fs.readFileSync(`/proc/${one}/cmdline`, "utf8").includes("--type=renderer") ? Number(/VmHWM:\s+(\d+)/.exec(fs.readFileSync(`/proc/${one}/status`, "utf8"))[1]) / 1024 : 0; } catch { return 0; } }));
  const before = memory(); for (const view of views) { const result = await tab.evaluate(([one, other, some]) => run(one, other, false, some), [list, view, only]); console.log(view, only.length, "regions", JSON.stringify(result)); if (result === "refused" || result.refused) failed = true; }
  console.log(`page process: ${Math.round(before)} MB before, at most ${Math.round(memory())} MB`); await browser.close(); server.close(); console.log(failed ? "FAILED" : "all right"); process.exit(failed ? 1 : 0);
}
for (const view of views) { const result = await tab.evaluate(([one, other]) => run(one, other), [list, view]); console.log(view, JSON.stringify(result)); if (result === "refused" || result.refused || result.otherWalks.wrongValues || !result.otherWalks.refused) failed = true; }
const damaged = await tab.evaluate(([one, other]) => run(one, other, true), [list, views[0]]); console.log("one changed bit:", damaged); if (damaged !== "refused") failed = true;
await browser.close(); server.close(); console.log(failed ? "FAILED" : "all right"); process.exit(failed ? 1 : 0);
