// The page itself in Chromium, two folders holding it (before, after) in turn: seconds of the search and of the tile step as the
// page reports them for its first full calculation of a place. From the repository folder, on a quiet machine:
//     node trials/tile-step/in_browser.js FOLDER_BEFORE FOLDER_AFTER [ROUNDS] [laptop|phone]
const http = require("node:http"), fs = require("node:fs"), path = require("node:path"), { chromium } = require("playwright");
const [before, after, roundsText = "3", size = "laptop"] = process.argv.slice(2);
const SIZES = { laptop: { viewport: { width: 1366, height: 800 } }, phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } };
const VIEWS = [["Oberursel", 50.199, 8.5871, "from", "weekday", "all"], ["Oberursel", 50.199, 8.5871, "to", "weekday", "all"], ["Trier", 49.7567, 6.6518, "to", "saturday", "deutschlandticket"]];
const TYPES = { ".js": "text/javascript", ".html": "text/html", ".css": "text/css", ".json": "application/json", ".wasm": "application/wasm" };
const serve = (folder) => new Promise((done) => { const server = http.createServer((request, response) => {
  const file = path.join(folder, decodeURIComponent(new URL(request.url, "http://localhost").pathname).replace(/\/$/, "/index.html"));
  fs.readFile(file, (error, data) => { response.writeHead(error ? 404 : 200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" }); response.end(error ? "" : data); }); }).listen(0, () => done(server)); });
const spread = (list) => { const sorted = [...list].sort((a, b) => a - b); return `${sorted[sorted.length >> 1].toFixed(2)} (${sorted[0].toFixed(2)}-${sorted[sorted.length - 1].toFixed(2)})`; };
(async () => {
  const browser = await chromium.launch(), servers = [await serve(before), await serve(after)];
  for (const [name, latitude, longitude, direction, kindOfDay, ticketMode] of VIEWS) {
    const times = [[], []];
    for (let round = 0; round < Number(roundsText); round++) for (const which of round % 2 ? [1, 0] : [0, 1]) {
      const context = await browser.newContext(SIZES[size]), page = await context.newPage(), address = `http://localhost:${servers[which].address().port}/`;
      await page.goto(address);
      await page.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.tiles, null, { timeout: 180000 });
      await page.evaluate((view) => { const site = germanyTravelTimes, tile = site.tileAt(view.latitude, view.longitude);
        const kept = JSON.stringify({ places: [{ identifierText: h3.latLngToCell(view.latitude, view.longitude, 8), name: view.name, weight: 1, point: [site.tiles.latitudeE7[tile], site.tiles.longitudeE7[tile]] }], direction: view.direction, kindOfDay: view.kindOfDay, ticketMode: view.ticketMode, prepareViews: false });
        localStorage.setItem(site.settings.storageKey, kept); addEventListener("pagehide", () => localStorage.setItem(site.settings.storageKey, kept)); }, { name, latitude, longitude, direction, kindOfDay, ticketMode });
      await page.reload();
      await page.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.state.places.length === 1 && germanyTravelTimes.isComplete() && germanyTravelTimes.calculations.state.finished.length > 0, null, { timeout: 180000, polling: 200 });
      times[which].push(await page.evaluate(() => { const list = germanyTravelTimes.calculations.state.finished, one = list[list.length - 1]; return [one.searchSeconds, one.tilesSeconds, one.firstSeconds, one.memoryMegabytes, list.length]; }));
      await context.close();
    }
    for (const which of [0, 1]) console.log(`${size}, ${direction} ${name}, ${kindOfDay}, ${ticketMode}, ${which ? "after " : "before"}: search ${spread(times[which].map((one) => one[0]))} s, tiles ${spread(times[which].map((one) => one[1]))} s, first picture ${spread(times[which].map((one) => one[2]))} s, engine memory ${times[which][0][3]} MB, calculations ${times[which][0][4]}`);
  }
  for (const server of servers) server.close();
  await browser.close();
})();
