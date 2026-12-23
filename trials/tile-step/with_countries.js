// The page with other countries on, in two folders (before, after): are all tiles and all shown values the same? Also the seconds and the engine's memory.
//     node trials/tile-step/with_countries.js FOLDER_BEFORE FOLDER_AFTER COUNTRY,COUNTRY|all from|to KIND_OF_DAY all|deutschlandticket [LATITUDE,LONGITUDE]
const http = require("node:http"), fs = require("node:fs"), path = require("node:path"), { createHash } = require("node:crypto"), { chromium } = require("playwright");
const [before, after, countriesText, direction, kindOfDay, ticketMode, placeText = "50.7678,6.0914"] = process.argv.slice(2);
const TYPES = { ".js": "text/javascript", ".html": "text/html", ".css": "text/css", ".json": "application/json", ".wasm": "application/wasm" };
const serve = (folder) => new Promise((done) => { const server = http.createServer((request, response) => {
  const file = path.join(folder, decodeURIComponent(new URL(request.url, "http://localhost").pathname).replace(/\/$/, "/index.html"));
  fs.readFile(file, (error, data) => { response.writeHead(error ? 404 : 200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" }); response.end(error ? "" : data); }); }).listen(0, () => done(server)); });
const [latitude, longitude] = placeText.split(",").map(Number);
async function run(folder) {
  const server = await serve(folder), browser = await chromium.launch(), context = await browser.newContext({ viewport: { width: 1366, height: 800 } }), page = await context.newPage(), problems = [];
  page.on("pageerror", (error) => problems.push(error.message)); page.on("console", (message) => { if (message.type() === "error") problems.push(message.text()); });
  const every = Object.keys(JSON.parse(fs.readFileSync(path.join(folder, "countries.json"))).countries).filter((key) => key !== "germany"), countries = countriesText === "all" ? every : countriesText.split(",");
  await context.addInitScript(([places, keys, view]) => { if (location.protocol === "about:") return; localStorage.setItem("germany-travel-times-v1", JSON.stringify({ places, prepareViews: false, ...view })); localStorage.setItem("germany-travel-times-v1-countries", JSON.stringify(keys)); },
    [[{ identifierText: "", name: "Place", weight: 1, point: [Math.round(latitude * 1e7), Math.round(longitude * 1e7)] }], countries, { direction, kindOfDay, ticketMode }]);
  await page.goto(`http://localhost:${server.address().port}/`);
  let isComplete = true;
  await page.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.countries() && germanyTravelTimes.state.places.length === 1 && germanyTravelTimes.calculations.state.finished.length > 0 && germanyTravelTimes.isComplete() && !germanyTravelTimes.isRefining(), null, { timeout: 240000, polling: 500 }).catch(() => { isComplete = false; });
  const result = await page.evaluate(() => { const site = germanyTravelTimes, values = Float32Array.from(site.allValues() || []), done = site.calculations.state.finished[0] || {}; let text = "";
    const bytes = new Uint8Array(values.buffer); for (let at = 0; at < bytes.length; at += 32768) text += String.fromCharCode(...bytes.subarray(at, at + 32768));
    return { values: btoa(text), tiles: site.tiles && site.tiles.count, on: site.countries() && site.countries().keys, view: [site.state.direction, site.state.kindOfDay, site.state.ticketMode].join(" "), search: done.searchSeconds, tilesSeconds: done.tilesSeconds, memory: done.memoryMegabytes }; });
  const values = Buffer.from(result.values, "base64"); let reached = 0; for (let at = 0; at < values.length; at += 4) if (!Number.isNaN(values.readFloatLE(at))) reached++;
  await browser.close(); server.close();
  return { ...result, isComplete, values: undefined, hash: createHash("sha256").update(values).digest("hex").slice(0, 16), reached, problems: problems.slice(0, 3) };
}
(async () => {
  const one = await run(before), other = await run(after);
  for (const [name, result] of [["before", one], ["after ", other]]) console.log(name, JSON.stringify(result));
  const same = one.isComplete && other.isComplete && one.hash === other.hash && one.tiles === other.tiles && one.reached > 0;
  console.log(same ? "SAME" : "NOT SHOWN TO BE THE SAME"); process.exit(same ? 0 : 1);
})();
