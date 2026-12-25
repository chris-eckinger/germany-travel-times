// Idea 60: what each tile in view is worth. node view_colours.js <docs folder of the site> <out.json> "name|place lat,lon|centre lat,lon|width km" ...
// One browser per line: the page with that one place, the view on that spot; every tile in view with its minutes (as the page shows them), its corners and nothing else.
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path");
const [folder, out, ...views] = process.argv.slice(2), T = { ".js": "text/javascript", ".html": "text/html", ".css": "text/css", ".json": "application/json", ".wasm": "application/wasm" };
(async () => {
  const server = http.createServer((q, r) => { const f = path.join(folder, decodeURIComponent(new URL(q.url, "http://x").pathname).replace(/\/$/, "/index.html")); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); r.end(e ? "" : f.endsWith("regionmap.js") ? d.toString().replace("clearKept: async", "everyChunk, shapeAt, clearKept: async") : d); }); }).listen(0);
  await new Promise((r) => server.once("listening", r)); const b = await chromium.launch(), all = {};
  const one = async (line) => {
    const [name, from, to, wide] = line.split("|"), [a, o] = from.split(",").map(Number), [y, x] = to.split(",").map(Number), h = wide / 222, w = h / Math.cos(y * Math.PI / 180), t0 = Date.now();
    const c = await b.newContext({ viewport: { width: 900, height: 900 } }), p = await c.newPage(); p.on("pageerror", (e) => console.log(name, "ERR", e.message));
    await c.addInitScript(([P, K]) => { if (location.protocol !== "about:") localStorage.setItem(K, JSON.stringify({ places: P, prepareViews: false })); }, [[{ identifierText: "", name: "p", weight: 1, point: [Math.round(a * 1e7), Math.round(o * 1e7)] }], process.env.KEY || "travel-times-trial-v1"]);
    await p.goto(`http://127.0.0.1:${server.address().port}/${process.env.PAGE || "trial"}/`); await p.waitForFunction(() => globalThis.germanyTravelTimes, null, { timeout: 120000 });
    await p.evaluate((B) => germanyTravelTimes.map.fitBounds(B, { duration: 0, padding: 0 }), [[x - w, y - h], [x + w, y + h]]); await p.waitForTimeout(3000);
    await p.waitForFunction(() => germanyTravelTimes.isComplete() && germanyTravelTimes.countedPlaces() === 1, null, { timeout: +process.env.WAIT || 300000, polling: 500 });
    all[name] = await p.evaluate((B) => { const G = germanyTravelTimes, R = G.regionMap, rows = [];
      for (const k of R.everyChunk()) { const shape = k.geometry && k.values && R.shapeAt(k.region); if (!shape) continue; const small = new Map(shape.positions.map ? Array.from(shape.positions, (q, i) => [q, shape.kinds[i] & 1]) : []), own = k.geometry.positions;
        for (let i = 0; i < own.length; i++) { const id = G.tiles.idText(k.region * 2 ** 19 + own[i] * 2 + small.get(own[i])), [la, lo] = h3.cellToLatLng(id); if (lo > B[0][0] && lo < B[1][0] && la > B[0][1] && la < B[1][1]) rows.push([k.values[i], h3.getResolution(id), ...h3.cellToBoundary(id).flat().map((z) => +z.toFixed(5))]); } }
      return rows; }, [[x - w, y - h], [x + w, y + h]]);
    console.log(name, all[name].length, "tiles", Math.round((Date.now() - t0) / 1000) + " s"); await c.close(); };
  const list = [...views]; await Promise.all([0, 1, 2].map(async () => { while (list.length) { const v = list.shift(); await one(v).catch((e) => console.log(v, "FAILED", e.message.slice(0, 200))); } }));
  fs.writeFileSync(out, JSON.stringify(all)); await b.close(); server.close();
})();
