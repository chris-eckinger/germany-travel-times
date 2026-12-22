// Compares two folders holding the page: with no other country on, every tile and every shown value must be the same.
//     node checks/site/unchanged_check.js <folder before> <folder after> [laptop|phone]
const { createHash } = require("node:crypto"), http = require("node:http"), fs = require("node:fs"), path = require("node:path");
const { chromium } = require("playwright");
const SIZES = { laptop: { viewport: { width: 1366, height: 800 } }, phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } };
const place = (name, latitude, longitude) => ({ name, weight: 1, latitude, longitude });
const VIEWS = [
  { places: [place("Oberursel", 50.199, 8.5871)], direction: "from", kindOfDay: "weekday", ticketMode: "all" },
  { places: [place("Trier", 49.7567, 6.6518)], direction: "to", kindOfDay: "saturday", ticketMode: "deutschlandticket" },
  { places: [place("Flensburg", 54.7739, 9.4364)], direction: "from", kindOfDay: "sunday", ticketMode: "all" },
  { places: [place("Aachen", 50.7678, 6.0914), place("Emmerich", 51.8343, 6.2542)], direction: "to", kindOfDay: "friday", ticketMode: "all" },
];
const TYPES = { ".js": "text/javascript", ".html": "text/html", ".css": "text/css", ".json": "application/json", ".wasm": "application/wasm" };
const serve = (folder) => new Promise((done) => { const server = http.createServer((request, response) => {
  const file = path.join(folder, decodeURIComponent(new URL(request.url, "http://localhost").pathname).replace(/\/$/, "/index.html"));
  fs.readFile(file, (error, data) => { response.writeHead(error ? 404 : 200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" }); response.end(error ? "" : data); }); }).listen(0, () => done(server)); });
async function digests(browser, folder, size) {
  const server = await serve(folder), address = `http://localhost:${server.address().port}/`, found = [];
  for (const view of VIEWS) {
    const context = await browser.newContext(SIZES[size]), page = await context.newPage();
    await page.goto(address);
    await page.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.tiles, null, { timeout: 180000 });
    const started = await page.evaluate((wanted) => {
      const site = germanyTravelTimes, coarse = (latitude, longitude) => h3.latLngToCell(latitude, longitude, 8);
      localStorage.setItem(site.settings.storageKey, JSON.stringify({ places: wanted.places.map((one) => { const tile = site.tileAt(one.latitude, one.longitude);
        return { identifierText: coarse(one.latitude, one.longitude), name: one.name, weight: 1, point: [site.tiles.latitudeE7[tile], site.tiles.longitudeE7[tile]] }; }), direction: wanted.direction, kindOfDay: wanted.kindOfDay, ticketMode: wanted.ticketMode, prepareViews: false }));
      const kept = localStorage.getItem(site.settings.storageKey); addEventListener("pagehide", () => localStorage.setItem(site.settings.storageKey, kept)); return true;
    }, view);
    await page.reload();
    await page.waitForFunction((count) => globalThis.germanyTravelTimes && germanyTravelTimes.state.places.length === count && germanyTravelTimes.isComplete(), view.places.length, { timeout: 600000, polling: 300 });
    const result = await page.evaluate(() => { const site = germanyTravelTimes, values = Float32Array.from(site.allValues()), tiles = site.tiles, bytes = [values, tiles.high, tiles.low].map((list) => new Uint8Array(list.buffer, list.byteOffset, list.byteLength));
      const all = new Uint8Array(bytes.reduce((sum, list) => sum + list.length, 0)); let at = 0; for (const list of bytes) { all.set(list, at); at += list.length; }
      return Promise.all([crypto.subtle.digest("SHA-256", all)]).then(([hash]) => ({ hash: [...new Uint8Array(hash)].map((byte) => byte.toString(16).padStart(2, "0")).join("").slice(0, 16), tiles: values.length, reached: values.reduce((sum, value) => sum + (value === value ? 1 : 0), 0),
        view: [site.state.direction, site.state.kindOfDay, site.state.ticketMode].join(" ") })); });
    found.push({ ...result, name: view.places.map((one) => one.name).join(" + ") });
    await context.close();
  }
  server.close();
  return found;
}
(async () => {
  const [before, after, size = "laptop"] = process.argv.slice(2), browser = await chromium.launch();
  const one = await digests(browser, before, size), other = await digests(browser, after, size);
  let different = 0;
  one.forEach((result, index) => { const same = JSON.stringify(result) === JSON.stringify(other[index]); if (!same) different += 1;
    console.log(`${size}: ${result.name}, ${result.view}: ${same ? "same" : "DIFFERENT"}; ${result.tiles} tiles, ${result.reached} with a value, ${result.hash} ${same ? "" : JSON.stringify(other[index])}`); });
  await browser.close(); process.exit(different ? 1 : 0);
})();
