// Makes the files of prepared surroundings (web/surroundings.js) for a finished site, with the site's own page and engine.
//     node build.js SITE OUT [--country estonia] [--browsers 2] [--most N] [--cells a,b] [--plan] [--report]
// SITE: the folder of the page (index.html, regions.json, regions-<mark>-.../); OUT: gets one file per area (H3 cell of size 4) and index.json.
// Only what an update changed is made again: index.json holds a key per area, made of the names of all files its values come from (the
// timetables of the regions around, the tiles around; their names change with their contents) and of the method's version. An area whose key is
// the same is left alone, one that no longer exists is removed (not with --country, --cells or --most). It can be stopped and started again at any time.
// Not in the key: the table shared by all regions, which changes with every update. It only matters here for journeys through other regions.
// --plan: only says what would be made.
const fs = require("fs"), path = require("path"), zlib = require("zlib"), http = require("http"), crypto = require("crypto"), { chromium } = require("playwright");
const VERSION = 3, STARTS = 14, MOST_STARTS = 70, MISSING = 0.1, CONTROLS = 12, TRUSTED = 10, REACH = 50, HOP = 0.08;       // starts and control places per area, kilometres, the steps beyond an hour; TRUSTED: a tile whose controls differ by more minutes gets no estimate; as long as
// more than the share MISSING of an area's residents have none, it gets further starts, at most MOST_STARTS in all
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
  // Starts are chosen where most residents gain, among the tiles with most residents of every small cell and others drawn by residents. How well a
  // start fits a tile the control places tell: all of them should see the same difference in minutes (like the runs of a weather forecast that agree).
  const candidates = new Set([...group(tiles.map((one, at) => [one, at]), ([one]) => one[7] >> 9).values()].map((list) => list.reduce((a, b) => (b[0][6] > a[0][6] ? b : a))[1])), sums = []; let people = 0; for (const one of tiles) sums.push(people += one[6]);
  if (people) for (let draw = 0; draw < 700; draw++) { const wanted = chance() * people; let low = 0, high = sums.length - 1; while (low < high) { const half = (low + high) >> 1; if (sums[half] < wanted) low = half + 1; else high = half; } candidates.add(low); }
  const list = [...candidates], used = new Float64Array(toControls.length), usualOf = (one, other) => { let count = 0; for (const row of toControls) { const more = row[one] - row[other]; if (more === more) { let at = count++; while (at && used[at - 1] > more) { used[at] = used[at - 1]; at--; } used[at] = more; } } return count ? { count, usual: count % 2 ? used[count >> 1] : (used[count / 2 - 1] + used[count / 2]) / 2 } : null; };
  const spreadOf = (one, other) => { const found = usualOf(one, other); if (!found) return one === other ? 0 : 99; let sum = 0; for (let at = 0; at < found.count; at++) sum += Math.abs(used[at] - found.usual); return sum / found.count; };
  const spreads = list.map((other) => Float32Array.from(tiles, (_, one) => spreadOf(one, other))), least = new Float32Array(tiles.length).fill(99), use = new Uint8Array(tiles.length), chosen = [];
  while (chosen.length < Math.min(STARTS, list.length)) {
    let best = -1, most = -1; spreads.forEach((spread, j) => { if (chosen.includes(j)) return; let gain = 0; for (let one = 0; one < tiles.length; one++) if (spread[one] < least[one]) gain += (tiles[one][6] + 0.1) * (Math.min(25, least[one]) - Math.min(25, spread[one])); if (gain > most) { most = gain; best = j; } });
    const spread = spreads[best]; for (let one = 0; one < tiles.length; one++) if (spread[one] < least[one]) { least[one] = spread[one]; use[one] = chosen.length; } chosen.push(best);
  }
  const withoutOne = () => tiles.reduce((sum, one, at) => sum + (least[at] > TRUSTED ? one[6] : 0), 0);
  while (people && chosen.length < Math.min(MOST_STARTS, list.length) && withoutOne() > MISSING * people) {
    let best = -1, most = 0; spreads.forEach((spread, j) => { let gain = 0; for (let one = 0; one < tiles.length; one++) if (least[one] > TRUSTED && spread[one] <= TRUSTED) gain += tiles[one][6]; if (gain > most) { most = gain; best = j; } });
    if (best < 0) break; const spread = spreads[best]; for (let one = 0; one < tiles.length; one++) if (spread[one] < least[one]) { least[one] = spread[one]; use[one] = chosen.length; } chosen.push(best);
  }
  const starts = chosen.map((j) => tiles[list[j]]);
  if (!(await look(area.middle, 6.5, wide.map((region) => [region, "a"])))) throw new Error("the wide view did not come back");
  const corners = [...group(tiles, (one) => one[7] >> 9).values()].map((list) => list[0]), around = inOrder(coarse.filter((one) => corners.some((best) => kilometres([best[4], best[5]], [one[4], one[5]]) < REACH)).sort((a, b) => a[0] - b[0] || a[2] - b[2])), rows = [];
  for (const start of starts) { const row = await search(start, "from", asWanted(around)); if (!row) throw new Error("no answer for " + start[3]); rows.push(Uint8Array.from(row, (one) => (one === 65535 ? 254 : one < 60 ? Math.max(1, Math.round(one / 5)) : Math.min(253, 12 + Math.round(Math.log(one / 60) / HOP))))); }
  // the file; its layout is described in web/surroundings.js
  const parts = [], before = [], regions = [...new Set(around.map((one) => one[0]))];
  for (const region of regions) { const bits = new Uint8Array(Math.ceil(index.regions[region].coarse / 8)); for (const one of around) if (one[0] === region) bits[one[2] >> 3] |= 1 << (one[2] & 7); parts.push(bits); }
  starts.forEach((start, at) => { let nearest = -1, least = Infinity; for (let other = 0; other < at; other++) { const far = kilometres([start[4], start[5]], [starts[other][4], starts[other][5]]); if (far < least) { least = far; nearest = other; } } before.push(nearest); const own = nearest < 0 ? rows[at] : rows[at].map((one, tile) => one - rows[nearest][tile]); parts.push(own.map((one, tile) => one - (tile ? own[tile - 1] : 0))); });
  const byPosition = tiles.map((one, at) => [one[7], at]).sort((a, b) => a[0] - b[0]).map(([, at]) => at);
  parts.push(Uint8Array.from(byPosition, (at) => use[at]), Uint8Array.from(byPosition, (at) => { const found = least[at] <= TRUSTED && usualOf(at, list[chosen[use[at]]]); return found ? Math.max(0, Math.min(254, 128 + Math.round(found.usual / 2))) : 255; }));
  const header = Buffer.from(JSON.stringify({ format: 2, cell: area.cell, shares: shares.map((one) => +one.toFixed(6)), regions: regions.map((region) => [region, index.regions[region].coarse]), coarse: around.length, before, tiles: tiles.length })), length = Buffer.alloc(4); length.writeUInt32LE(header.length);
  return { bytes: Buffer.concat([length, header, zlib.deflateSync(Buffer.concat(parts.map((one) => Buffer.from(one))), { level: 9 })]), searches: controls.length + starts.length, starts: starts.length, people, missing: withoutOne() };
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
        const file = await makeArea(area, all, one); fs.writeFileSync(path.join(OUT, area.cell + ".bin"), file.bytes); known[area.cell] = area.key; write(); made++; if (rest.includes("--report")) console.log([area.cell, "starts " + file.starts, "residents " + Math.round(file.people), "without " + (file.people ? file.missing / file.people : 0).toFixed(3), file.bytes.length + " bytes", ((Date.now() - start) / 1000).toFixed(1) + " s"].join("  ")); bytes += file.bytes.length; searches += file.searches; seconds.push((Date.now() - start) / 1000); break;
      } catch (error) { if (browser) await browser.close().catch(() => {}); browser = null; if (attempt === 2) { failed.push(area.cell + " (" + error.message.split("\n")[0].slice(0, 120) + ")"); break; } }
      if (seconds.length && seconds.length % 10 === 0) console.log(seconds.length + " of " + due.length + " after " + Math.round((Date.now() - began) / 1000) + " s");
    }
    if (browser) await browser.close();
  }));
  server.close(); seconds.sort((a, b) => a - b);
  console.log("made " + seconds.length + " in " + Math.round((Date.now() - began) / 1000) + " s, " + searches + " searches, " + (bytes / 1000).toFixed(0) + " KB; seconds an area " + (seconds[seconds.length >> 1] || 0).toFixed(1) + " (middle), " + (seconds[seconds.length - 1] || 0).toFixed(1) + " (longest)" + (failed.length ? "; FAILED " + failed.join(", ") : "")); process.exitCode = failed.length ? 1 : 0;
})();
