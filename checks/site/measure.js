// Where the memory, the seconds and the frames go: one visit from nothing, measured.
//     SITE_FOLDER=<site> node checks/site/measure.js laptop|phone none|all|<country,country> [near|everywhere] [runs]
// Prints one line of JSON per run:
//   seconds   from opening the page: manifest known, tiles at hand, first colours, finished view; paint: longest painting
//   megabytes downloaded (as stored on the site); peak: the page's process (engines are threads of it); atRest: the same 5 s after the end
//   arrays    megabytes of the large arrays the page holds, by name (tiles, sums, results)
//   moving    a scripted journey of 6 s over the map (drag at the start zoom, zoom in, drag, zoom out): frames per second, the frame that
//             took longest, the share of the time the page's own thread was busy, and the seconds of single paintings
// The machine paints without a graphics card, so the frames are lower than on a real device: compare, do not take as they are.
const fs = require("node:fs"), path = require("node:path"), http = require("node:http"), { chromium } = require("playwright");
const [size = "laptop", which = "none", where = "near", runs = "1"] = process.argv.slice(2);
const siteFolder = process.env.SITE_FOLDER || path.resolve(__dirname, "..", "..", "site");
const SIZES = { laptop: { viewport: { width: 1366, height: 800 } }, phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } };
const ALL = ["luxembourg", "netherlands", "denmark", "belgium", "czechia", "ireland", "finland", "estonia", "latvia", "cyprus", "sweden", "norway", "iceland"];
const POINTS = { luxembourg: [49.6, 6.1343], netherlands: [52.0894, 5.1101], denmark: [55.6727, 12.5646], belgium: [50.8457, 4.3570], czechia: [50.083, 14.435], ireland: [53.3466, -6.2930], estonia: [59.44, 24.737], latvia: [56.947, 24.12], cyprus: [35.1725, 33.3617], iceland: [64.144, -21.941], finland: [60.1719, 24.9414], norway: [59.911, 10.753], sweden: [59.3303, 18.0586] };
const TYPES = { ".js": "text/javascript", ".html": "text/html", ".css": "text/css", ".json": "application/json", ".wasm": "application/wasm" };
let sent = 0;
const serve = () => new Promise((done) => { const server = http.createServer((request, response) => {
  const file = path.join(siteFolder, decodeURIComponent(new URL(request.url, "http://localhost").pathname).replace(/\/$/, "/index.html"));
  fs.readFile(file, (error, data) => { if (!error) sent += data.length; response.writeHead(error ? 404 : 200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" }); response.end(error ? "" : data); }); }).listen(0, "127.0.0.1", () => done(server)); });
const kept = ([latitude, longitude], name) => ({ identifierText: "", name, weight: 1, point: [Math.round(latitude * 1e7), Math.round(longitude * 1e7)] });
const parentOf = (pid) => { try { return Number(fs.readFileSync(`/proc/${pid}/stat`, "utf8").split(") ").pop().split(" ")[1]); } catch (error) { return 0; } };
const isOurs = (pid) => { for (let at = pid; at > 1; at = parentOf(at)) if (at === process.pid) return true; return false; };
function rendererMegabytes() { let most = 0; for (const pid of fs.readdirSync("/proc")) { if (!/^\d+$/.test(pid)) continue; try { if (!fs.readFileSync(`/proc/${pid}/cmdline`, "utf8").includes("--type=renderer") || !isOurs(Number(pid))) continue; most = Math.max(most, Number(fs.readFileSync(`/proc/${pid}/status`, "utf8").match(/VmRSS:\s+(\d+)/)[1]) / 1024); } catch (error) { /* gone */ } } return most; }
const round = (number, digits = 1) => Number(number.toFixed(digits));
(async () => {
  const server = await serve(), address = `http://127.0.0.1:${server.address().port}/`, countries = which === "none" ? [] : which === "all" ? ALL : which.split(",");
  for (let run = 0; run < Number(runs); run++) {
    sent = 0;
    const browser = await chromium.launch(), context = await browser.newContext(SIZES[size]), page = await context.newPage(), session = await context.newCDPSession(page), errors = [];
    page.on("pageerror", (error) => errors.push(error.message)); page.on("crash", () => errors.push("CRASHED"));
    let peak = 0; const curve = [], opened = Date.now(), watch = setInterval(() => { const now = rendererMegabytes(); peak = Math.max(peak, now); curve.push([round((Date.now() - opened) / 1000), Math.round(now)]); }, 200);
    const places = [kept([52.525, 13.369], "Berlin"), ...(where === "everywhere" ? countries.map((key) => kept(POINTS[key], key)) : [])];
    await context.addInitScript(([places, countries]) => {
      if (location.protocol === "about:") return;
      if (!localStorage.getItem("germany-travel-times-v1")) { localStorage.setItem("germany-travel-times-v1", JSON.stringify({ places, prepareViews: false })); localStorage.setItem("germany-travel-times-v1-countries", JSON.stringify(countries)); }
      const seen = globalThis.measured = { page: null, coloured: null, finished: null, longestTask: 0, busyTo: 0 };
      new PerformanceObserver((list) => { for (const entry of list.getEntries()) { seen.busyTo += entry.duration; seen.longestTask = Math.max(seen.longestTask, entry.duration); } }).observe({ entryTypes: ["longtask"] });
      const look = setInterval(() => { const site = globalThis.germanyTravelTimes, now = performance.now(); if (!site) return; seen.page ??= now; if (site.allValues()) seen.coloured ??= now; if (site.isComplete()) { seen.finished ??= now; clearInterval(look); } }, 20);
    }, [places, countries]);
    try {
      await page.goto(address);
      await page.waitForFunction(() => measured.finished, null, { timeout: 900000, polling: 200 });
      const start = await page.evaluate(() => ({ ...measured })), downloaded = sent, peakAtEnd = peak;
      await page.waitForTimeout(5000);
      const atRest = rendererMegabytes();
      const held = await page.evaluate(() => { const site = germanyTravelTimes, megabytes = (array) => Math.round((array && array.byteLength || 0) / 1e5) / 10, tiles = site.tiles, out = { tileCount: tiles.count };
        for (const name of ["high", "low", "latitudeE7", "longitudeE7", "population", "accessOffsets", "accessStations", "accessSeconds", "sortedNumbers", "heights", "isFine"]) if (tiles[name]) out[name] = megabytes(tiles[name]);
        out.results = site.calculations.resultsInMemory(); out.oneResult = Math.round(tiles.count * 48 / 1e5) / 10; out.sums = Math.round(tiles.count * 96 / 1e5) / 10; out.engine = (site.calculations.state.engine || {}).memoryMegabytes || 0; return out; });
      const heap = await session.send("Runtime.getHeapUsage");
      const calculation = await page.evaluate(() => germanyTravelTimes.calculations.state.finished.map((one) => [one.loadSeconds, one.searchSeconds, one.tilesSeconds].map((seconds) => Math.round(seconds * 100) / 100))[0]);
      const moving = await page.evaluate(async () => {
        const map = germanyTravelTimes.map, frames = [], paints = [], wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds)); let on = true, last = performance.now(), painted = -1;
        measured.busyTo = 0; measured.longestTask = 0;
        const frame = (now) => { frames.push(now - last); last = now; const lately = germanyTravelTimes.lastPaintMilliseconds(); if (lately !== painted) { painted = lately; paints.push(lately); } if (on) requestAnimationFrame(frame); };
        const began = performance.now(); requestAnimationFrame(frame);
        const linear = { easing: (share) => share };
        map.panBy([400, 250], { duration: 1200, ...linear }); await wait(1300); map.panBy([-400, -250], { duration: 1200, ...linear }); await wait(1300);
        map.easeTo({ zoom: map.getZoom() + 3.5, duration: 1200, ...linear }); await wait(1300); map.panBy([500, 300], { duration: 800, ...linear }); await wait(900); map.easeTo({ zoom: map.getZoom() - 3.5, duration: 1100, ...linear }); await wait(1200);
        on = false; const took = performance.now() - began; frames.shift();
        return { framesPerSecond: frames.length / took * 1000, longestFrame: Math.max(...frames), above50: frames.filter((one) => one > 50).length, busyShare: measured.busyTo / took, paintings: paints.length, meanPaint: paints.reduce((sum, one) => sum + one, 0) / Math.max(1, paints.length), longestPaint: Math.max(...paints) }; });
      console.log(JSON.stringify({ size, countries: countries.length, places: places.length, millionTiles: round(held.tileCount / 1e6, 2), seconds: { page: round(start.page / 1000), coloured: round(start.coloured / 1000), finished: round(start.finished / 1000), longestTask: round(start.longestTask / 1000, 2) }, calculation, megabytes: { download: round(downloaded / 1e6), peak: Math.round(peakAtEnd), atRest: Math.round(atRest), heap: Math.round(heap.usedSize / 1e6), backing: Math.round((heap.backingStorageSize || 0) / 1e6) }, arrays: held, moving: Object.fromEntries(Object.entries(moving).map(([key, value]) => [key, round(value, 2)])), errors, ...(process.env.CURVE ? { curve } : {}) }));
    } catch (error) { console.log(JSON.stringify({ size, countries: countries.length, stopped: error.message.split("\n")[0], peak: Math.round(peak), errors })); }
    clearInterval(watch); await browser.close();
  }
  server.close();
})();
