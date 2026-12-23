// Makes the files of prepared surroundings (web/surroundings.js) for a finished site, with the site's own page and engine.
//     node build.js SITE OUT [--country estonia] [--browsers 2] [--most N] [--cells a,b] [--plan]
// SITE: the folder of the page (index.html, regions.json, regions-<mark>-.../); OUT: gets one file per area (H3 cell of size 4) and index.json.
// Only what an update changed is made again: index.json holds a key per area, made of the names of all files its values come from (the
// timetables of the regions around, the tiles around; their names change with their contents) and of the method's version. An area whose key is
// the same is left alone, one that no longer exists is removed (not with --country, --cells or --most). It can be stopped and started again at any time.
// Not in the key: the table shared by all regions, which changes with every update. It only matters here for journeys through other regions.
// --plan: only says what would be made.
const fs = require("fs"), path = require("path"), zlib = require("zlib"), http = require("http"), crypto = require("crypto"), { chromium } = require("playwright");
const VERSION = 1, STARTS = 14, CONTROLS = 12, REACH = 50, HOP = 0.08;       // starts and control places per area, kilometres, the steps beyond an hour
const [, , SITE, OUT, ...rest] = process.argv, option = (name, usual) => (rest.includes("--" + name) ? rest[rest.indexOf("--" + name) + 1] : usual);
const h3 = require(fs.existsSync(path.join(SITE, "vendor/h3-js.umd.js")) ? path.resolve(SITE, "vendor/h3-js.umd.js") : path.resolve(SITE, "../vendor/h3-js.umd.js"));
const read = (name) => fs.readFileSync(path.join(SITE, name)), inflate = (name) => zlib.inflateSync(read(name)), group = (list, of) => { const found = new Map(); for (const one of list) { const key = of(one); if (!found.has(key)) found.set(key, []); found.get(key).push(one); } return found; };
const middle = (list) => { const sorted = list.filter((one) => one === one).sort((a, b) => a - b), half = sorted.length >> 1; return sorted.length ? (sorted.length % 2 ? sorted[half] : (sorted[half - 1] + sorted[half]) / 2) : 0; };
const kilometres = (a, b) => Math.hypot((a[0] - b[0]) * 110.57, (a[1] - b[1]) * 111.32 * Math.cos(a[0] * Math.PI / 180));

// ---- the plan: every area with its tiles and the names of the files it depends on ----
const folder = fs.readdirSync(SITE).find((name) => /^regions-[0-9a-f]+(-[0-9a-f]+)?$/.test(name)), index = JSON.parse(read(folder + "/index.json")), timetables = JSON.parse(read("regions.json"));
const cellOfSize4 = (region, digit) => { let id = BigInt("0x" + region); id = (id & ~(15n << 52n)) | (4n << 52n); return ((id & ~(7n << 33n)) | (BigInt(digit) << 33n)).toString(16); };
function plan() {
  const shapes = read(folder + "/shapes.bin"), entries = new Map(), isPacked = shapes.readUInt32LE(16) === 1;
  for (let entry = 0; entry < shapes.readUInt32LE(12); entry++) { const at = 64 + 40 * entry; entries.set(shapes.toString("latin1", at, at + 24).split("\0")[0], [shapes.readUInt32LE(at + 32), shapes.readUInt32LE(at + 36)]); }
  const parts = inflate(timetables.partOfStation), steps = inflate(folder + "/stations-map.bin"), count = steps.length / 4, order = new Int32Array(count);
  for (let at = 0, number = 0; at < count; at++) { const step = steps[at] | steps[count + at] << 8 | steps[2 * count + at] << 16 | steps[3 * count + at] << 24; order[at] = number += (step >>> 1) ^ -(step & 1); }
  const partsOf = index.regions.map(({ firstStation, stations }) => { const found = new Set(); for (let at = firstStation; at < firstStation + stations; at++) found.add(parts[order[at]]); return [...found]; });
  const areas = [];
  index.regions.forEach((region, number) => {
    if (!region.tiles) return;
    const [from, length] = entries.get(String(number)), raw = isPacked ? zlib.inflateSync(shapes.subarray(from, from + length)) : shapes.subarray(from, from + length), tiles = raw.length / 4, positions = new Int32Array(tiles);
    for (let at = 0, position = 0; at < tiles; at++) { position += raw[tiles + at] | raw[2 * tiles + at] << 8 | raw[3 * tiles + at] << 16; positions[at] = position; }
    region.coarse = new Set(Array.from(positions, (one) => one >> 6)).size;
    region.files = [region.a, region.b, region.c, crypto.createHash("sha256").update(raw).digest("hex").slice(0, 12), ...[...new Set((region.needs || []).flatMap((need) => partsOf[need]))].map((part) => timetables.regions[part].file)];
    for (const [digit, list] of group(positions, (one) => one >> 15)) { const cell = cellOfSize4(region.cell, digit); areas.push({ cell, region: number, middle: h3.cellToLatLng(cell), tiles: list.length }); }
  });
  for (const area of areas) {
    const around = new Set(areas.filter((other) => Math.abs(other.middle[0] - area.middle[0]) < 1.5 && kilometres(area.middle, other.middle) < REACH + 55).map((other) => other.region));
    area.key = crypto.createHash("sha256").update([VERSION, STARTS, CONTROLS, area.cell, ...[...new Set([...around].flatMap((number) => index.regions[number].files))].sort()].join()).digest("hex").slice(0, 16);
  }
  return areas.sort((a, b) => a.region - b.region || (a.cell < b.cell ? -1 : 1));
}
function isIn(name) {        // the middle of the area lies in the country
  const rings = JSON.parse(read(JSON.parse(read("countries.json")).countries[name].outline.file));
  return ({ middle: [north, east] }) => { let inside = false; for (const ring of rings) for (let at = 0, before = ring.length - 1; at < ring.length; before = at++) { const [x, y] = ring[at], [u, v] = ring[before]; if (y > north !== v > north && east < (u - x) * (north - y) / (v - y) + x) inside = !inside; } return inside; };
}

// ---- the page as a calculator ----
function serve() {
  const root = path.resolve(SITE, ".."), kinds = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".wasm": "application/wasm", ".css": "text/css" };
  return new Promise((done) => { const server = http.createServer((request, answer) => { const file = path.join(root, path.normalize(decodeURIComponent(request.url.split("?")[0]))); fs.readFile(file, (error, bytes) => { answer.writeHead(error ? 404 : 200, { "Content-Type": kinds[path.extname(file)] || "application/octet-stream", "Cache-Control": "max-age=3600" }); answer.end(error ? "" : bytes); }); }).listen(0, "127.0.0.1", () => done(server)); });
}
async function openPage(browser, port) {
  const page = await browser.newPage({ viewport: { width: 900, height: 900 } }), failures = []; page.on("pageerror", (error) => failures.push(error.message));
  await page.goto("http://localhost:" + port + "/" + path.basename(path.resolve(SITE)) + "/index.html"); await page.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady(), null, { timeout: 120000 });
  await page.evaluate(() => {
    const page = germanyTravelTimes, map = page.regionMap, wait = (time) => new Promise((done) => setTimeout(done, time));
    globalThis.calculator = {
      async look([north, east], zoom, needed) {       // needed: [[region, classes]]; the tiles of those regions as [region, class, number, id, latitude, longitude, residents]
        map.want([]); page.map.jumpTo({ center: [east, north], zoom });
        const isThere = () => needed.every(([region, classes]) => { const held = map.chunks.get(region); return [...classes].every((name) => !map.index.regions[region][name] || held && held[name] && held[name].geometry); });
        for (let turn = 0; !isThere() || !map.isComplete(); turn++) { if (turn > 1200) return null; await wait(25); }
        const tiles = []; for (const [region, classes] of needed) for (const name of classes) { const held = map.chunks.get(region)[name], shape = held && held.geometry; if (shape) for (let at = 0; at < shape.count; at++) { const id = map.tiles.idText(region * 2 ** 19 + shape.positions[at] * 2 + (shape.small[at] ? 1 : 0)), [latitude, longitude] = h3.cellToLatLng(id); tiles.push([region, name, at, id, latitude, longitude, shape.population[at], shape.positions[at]]); } }
        return tiles;
      },
      async search([north, east, id], direction, wanted) {        // wanted: [[region, class, numbers]]; mean minutes with the page's usual hours; 65535: an hour without a connection
        await map.tiles.bring([[north, east]]); const tile = map.tiles.at(north, east); if (tile < 0) return null;
        const key = [map.tiles.idText(tile), direction, "weekday", "all"].join("|"), shares = page.shares(), minutesOf = ([region, name]) => { const held = map.chunks.get(region); return held && held[name] && held[name].minutes.get(key); };
        map.want([{ key, tile, direction, kindOfDay: "weekday", ticketMode: "all", weight: 1, name: id }]);
        for (let turn = 0; !map.isComplete() || !wanted.every(minutesOf); turn++) { if (turn > 6000 || map.state.failure) return null; await wait(10); }
        return wanted.flatMap((one) => { const minutes = minutesOf(one); return one[2].map((at) => { let sum = 0; for (let hour = 0; hour < 24; hour++) { if (!shares[hour]) continue; if (minutes[24 * at + hour] >= 1440) return 65535; sum += shares[hour] * minutes[24 * at + hour]; } return Math.round(sum); }); });
      } };
  });
  return { page, failures, shares: await page.evaluate(() => germanyTravelTimes.shares()) };
}

// ---- one area ----
const asWanted = (tiles) => [...group(tiles, (one) => one[0] + one[1]).values()].map((list) => [list[0][0], list[0][1], list.map((one) => one[2])]), inOrder = (tiles) => [...group(tiles, (one) => one[0] + one[1]).values()].flat();
async function makeArea(area, areas, { page, shares }) {
  const look = (at, zoom, needed) => page.evaluate(([at, zoom, needed]) => calculator.look(at, zoom, needed), [at, zoom, needed]), search = (tile, direction, wanted) => page.evaluate(([tile, direction, wanted]) => calculator.search(tile, direction, wanted), [[tile[4], tile[5], tile[3]], direction, wanted]);
  const near = areas.filter((other) => kilometres(area.middle, other.middle) < REACH + 55), wide = [...new Set(near.map((other) => other.region))].sort((a, b) => a - b);
  // the control places: coarse tiles 15 to 55 km from the middle, drawn by residents, the same in every run
  const coarse = await look(area.middle, 6.5, wide.map((region) => [region, "a"])); if (!coarse) throw new Error("the wide view did not come");
  let seed = parseInt(area.cell.slice(1, 8), 16) % 2147483647; const chance = () => (seed = seed * 48271 % 2147483647) / 2147483647, controls = [], far = coarse.filter((one) => one[6] > 0 && kilometres(area.middle, [one[4], one[5]]) > 15 && kilometres(area.middle, [one[4], one[5]]) < 55);
  while (controls.length < Math.min(CONTROLS, far.length)) { let left = chance() * far.reduce((sum, one) => sum + one[6], 0), at = 0; while (at < far.length - 1 && (left -= far[at][6]) > 0) at++; controls.push(far.splice(at, 1)[0]); }
  let tiles = null; for (const zoom of [9.4, 8.5]) { const all = await look(area.middle, zoom, [[area.region, "abc"]]); tiles = all && inOrder(all.filter((one) => h3.cellToParent(one[3], 4) === area.cell)); if (tiles && tiles.length === area.tiles) break; }
  if (!tiles || tiles.length !== area.tiles) throw new Error("tiles " + (tiles && tiles.length) + " of " + area.tiles);
  const toControls = []; for (const control of controls) { const row = await search(control, "to", asWanted(tiles)); if (row) toControls.push(row.map((one) => (one === 65535 ? NaN : one))); }
  // small cells that see the control places alike share a start; the candidates are the tiles with most residents
  const cells = [...group(tiles.map((one, at) => [...one, at]), (one) => one[7] >> 9)].sort((a, b) => a[0] - b[0]).map(([small, list]) => ({ small, best: list.reduce((a, b) => (b[6] > a[6] ? b : a)), residents: list.reduce((sum, one) => sum + one[6], 20) }));
  const differ = (one, other) => toControls.map((row) => row[one] - row[other]), alike = cells.map((a, i) => cells.map((b, j) => { const found = differ(a.best[8], b.best[8]).filter((x) => x === x); if (!found.length) return i === j ? 1 : 0; const usual = middle(found); return 1 / (1 + found.reduce((sum, x) => sum + Math.abs(x - usual), 0) / found.length / 10); }));
  const kept = []; while (kept.length < Math.min(STARTS, cells.length)) { let best = -1, most = -1; cells.forEach((_, j) => { if (kept.includes(j)) return; const sum = cells.reduce((all, one, i) => all + one.residents * Math.max(alike[i][j], ...kept.map((k) => alike[i][k])), 0); if (sum > most) { most = sum; best = j; } }); kept.push(best); }
  kept.sort((a, b) => a - b); const starts = kept.map((k) => cells[k].best), use = cells.map((_, i) => kept.reduce((best, k, at) => (alike[i][k] > alike[i][kept[best]] ? at : best), 0));
  if (!(await look(area.middle, 6.5, wide.map((region) => [region, "a"])))) throw new Error("the wide view did not come back");
  const around = inOrder(coarse.filter((one) => cells.some(({ best }) => kilometres([best[4], best[5]], [one[4], one[5]]) < REACH)).sort((a, b) => a[0] - b[0] || a[2] - b[2])), rows = [];
  for (const start of starts) { const row = await search(start, "from", asWanted(around)); if (!row) throw new Error("no answer for " + start[3]); rows.push(Uint8Array.from(row, (one) => (one === 65535 ? 254 : one < 60 ? Math.max(1, Math.round(one / 5)) : Math.min(253, 12 + Math.round(Math.log(one / 60) / HOP))))); }
  // the file; its layout is described in web/surroundings.js and pack.js
  const parts = [], before = [], regions = [...new Set(around.map((one) => one[0]))];
  for (const region of regions) { const bits = new Uint8Array(Math.ceil(index.regions[region].coarse / 8)); for (const one of around) if (one[0] === region) bits[one[2] >> 3] |= 1 << (one[2] & 7); parts.push(bits); }
  starts.forEach((start, at) => { let nearest = -1, least = Infinity; for (let other = 0; other < at; other++) { const far = kilometres([start[4], start[5]], [starts[other][4], starts[other][5]]); if (far < least) { least = far; nearest = other; } } before.push(nearest); const own = nearest < 0 ? rows[at] : rows[at].map((one, tile) => one - rows[nearest][tile]); parts.push(own.map((one, tile) => one - (tile ? own[tile - 1] : 0))); });
  const cellAt = new Map(cells.map((cell, at) => [cell.small, at]));
  parts.push(Uint8Array.from(tiles.map((one, at) => [one[7], at]).sort((a, b) => a[0] - b[0]), ([position, at]) => Math.max(0, Math.min(255, 128 + Math.round(middle(differ(at, starts[use[cellAt.get(position >> 9)]][8])) / 2)))));
  const header = Buffer.from(JSON.stringify({ format: 1, cell: area.cell, shares: shares.map((one) => +one.toFixed(6)), regions: regions.map((region) => [region, index.regions[region].coarse]), coarse: around.length, small: cells.map((one) => one.small), use, before, tiles: tiles.length })), length = Buffer.alloc(4); length.writeUInt32LE(header.length);
  return { bytes: Buffer.concat([length, header, zlib.deflateSync(Buffer.concat(parts.map((one) => Buffer.from(one))), { level: 9 })]), searches: controls.length + starts.length };
}

(async () => {
  const began = Date.now(), all = plan(), cells = option("cells", "").split(",").filter(Boolean), chosen = (option("country") ? all.filter(isIn(option("country"))) : all).filter((area) => !cells.length || cells.includes(area.cell)), most = +option("most", Infinity), indexFile = path.join(OUT, "index.json"); fs.mkdirSync(OUT, { recursive: true });
  const known = fs.existsSync(indexFile) ? JSON.parse(fs.readFileSync(indexFile)) : {}, write = () => { fs.writeFileSync(indexFile + ".new", JSON.stringify(known)); fs.renameSync(indexFile + ".new", indexFile); };
  const due = chosen.filter((area) => known[area.cell] !== area.key || !fs.existsSync(path.join(OUT, area.cell + ".bin"))).slice(0, most);
  if (!option("country") && !cells.length && most === Infinity && !rest.includes("--plan")) for (const cell of Object.keys(known)) if (!all.some((area) => area.cell === cell)) { fs.rmSync(path.join(OUT, cell + ".bin"), { force: true }); delete known[cell]; write(); }
  console.log(all.length + " areas, " + chosen.length + " looked at, " + due.length + " to make, planned in " + ((Date.now() - began) / 1000).toFixed(1) + " s"); if (rest.includes("--plan") || !due.length) return;
  const server = await serve(), port = server.address().port, seconds = [], failed = []; let bytes = 0, searches = 0, next = 0;
  await Promise.all(Array.from({ length: Math.min(+option("browsers", 2), due.length) }, async () => {
    let browser = null, one = null, made = 0;
    while (next < due.length) {
      const area = due[next++]; const start = Date.now();
      for (let attempt = 1; ; attempt++) try {
        if (!browser || made >= 40) { if (browser) await browser.close(); browser = await chromium.launch({ args: ["--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost"] }); one = await openPage(browser, port); made = 0; }
        const file = await makeArea(area, all, one); fs.writeFileSync(path.join(OUT, area.cell + ".bin"), file.bytes); known[area.cell] = area.key; write(); made++; bytes += file.bytes.length; searches += file.searches; seconds.push((Date.now() - start) / 1000); break;
      } catch (error) { if (browser) await browser.close().catch(() => {}); browser = null; if (attempt === 2) { failed.push(area.cell + " (" + error.message.split("\n")[0].slice(0, 120) + ")"); break; } }
      if (seconds.length && seconds.length % 10 === 0) console.log(seconds.length + " of " + due.length + " after " + Math.round((Date.now() - began) / 1000) + " s");
    }
    if (browser) await browser.close();
  }));
  server.close(); seconds.sort((a, b) => a - b);
  console.log("made " + seconds.length + " in " + Math.round((Date.now() - began) / 1000) + " s, " + searches + " searches, " + (bytes / 1000).toFixed(0) + " KB; seconds an area " + (seconds[seconds.length >> 1] || 0).toFixed(1) + " (middle), " + (seconds[seconds.length - 1] || 0).toFixed(1) + " (longest)" + (failed.length ? "; FAILED " + failed.join(", ") : "")); process.exitCode = failed.length ? 1 : 0;
})();
