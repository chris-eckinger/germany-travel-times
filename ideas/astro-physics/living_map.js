// Idea 71: node living_map.js <docs folder> <page inside, e.g. trial/> <lists.json of the page> <out.json> <meeting place ...>. Times of the page from a meeting place to the places of the first stored list.
// For homes drawn by residents within 100 km of a place: is there a well-known city at least 2, 3 or 5 times as far away that is reached sooner? Times are those of the page.
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path");
const [folder, inside, townsFile, out, ...wanted] = process.argv.slice(2), T = { ".js": "text/javascript", ".html": "text/html", ".css": "text/css", ".json": "application/json", ".wasm": "application/wasm" };
const cities = JSON.parse(fs.readFileSync(townsFile)).lists[0].places.map((p) => [p.name, p.latitude, p.longitude]);
(async () => {
  const s = http.createServer((q, r) => { const f = path.join(folder, decodeURIComponent(new URL(q.url, "http://x").pathname).replace(/\/$/, "/index.html")); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); r.end(e ? "" : d); }); }).listen(0);
  await new Promise((r) => s.once("listening", r)); const b = await chromium.launch(), all = {};
  await Promise.all([0, 1, 2].map(async () => { for (;;) { const place = wanted.shift(); if (!place) return; const x = await b.newContext({ viewport: { width: 1500, height: 1000 } }), p = await x.newPage(); try {
    await p.goto(`http://127.0.0.1:${s.address().port}/${inside}`); await p.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady(), null, { timeout: 180000 });
    await p.fill("#searchInput", place); await p.waitForSelector(".searchResult"); await p.click(".searchResult"); await p.waitForSelector("#addPlaceButton:visible"); await p.click("#addPlaceButton");
    const see = async (zoom) => { await p.evaluate((zoom) => { const t = germanyTravelTimes, [a, o] = t.tiles.point(t.state.places[0].tile); t.map.jumpTo({ center: [o / 1e7, a / 1e7], zoom }); }, zoom); await p.waitForTimeout(1500); await p.waitForFunction(() => germanyTravelTimes.isComplete(), null, { timeout: 300000, polling: 400 }); await p.waitForTimeout(1500); };
    const near = await p.evaluate(() => { const t = germanyTravelTimes, [a, o] = t.tiles.point(t.state.places[0].tile); return { home: [a / 1e7, o / 1e7] }; }); await see(5.7);  const far = await p.evaluate((cities) => cities.map(([n, a, o]) => { const t = germanyTravelTimes; for (let ring = 0; ring < 9; ring++) for (let w = 0; w < (ring ? 6 * ring : 1); w++) { const g = 2 * Math.PI * w / (6 * ring || 1), i = t.tileAtPoint(a + ring * .0025 * Math.cos(g), o + ring * .004 * Math.sin(g)), v = i >= 0 ? t.valueOfTile(i) : null; if (v > 0 && v < 1440) return [n, a, o, v]; } return [n, a, o, null]; }), cities);
    all[place] = { near, far }; console.log(place, far.filter((f) => f[3] > 0).length, "of", far.length); } catch (e) { console.log(place, e.message.slice(0, 200)); } await x.close(); } }));
  fs.writeFileSync(out, JSON.stringify(all)); await b.close(); s.close();
})();
