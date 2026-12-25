// Writes web/overview.json: a rough outline of every country of the site, Germany like the others, in one small file.
// The page draws them in the grey of "not calculated yet" while the tiles are still being loaded.
// Usage: node trials/overview/build_overview.js again   (after a country was added: takes all outlines from docs/trial and keeps Germany's rough one)
//        node trials/overview/build_overview.js         (Germany's too; needs docs/ with the page of one country at a time and the pre-installed Playwright)
// Germany has no outline file of its own, so its shape is taken from its tiles, by the page itself.
const fs = require("fs"), path = require("path"), http = require("http");
const root = path.join(__dirname, "..", ".."), docs = path.join(root, "docs");
const TOLERANCE = 0.03, SMALLEST_SHARE = 0.0004, SMALLEST_SQUARE_DEGREES = 0.02;

const areaOf = (ring) => Math.abs(ring.reduce((sum, [x, y], at) => { const [nextX, nextY] = ring[(at + 1) % ring.length]; return sum + x * nextY - nextX * y; }, 0)) / 2 * Math.cos(ring[0][1] * Math.PI / 180);
// Douglas and Peucker, on a ring cut at its first point and the one farthest from it.
function simplified(line) {
  if (line.length < 3) return line;
  const [ax, ay] = line[0], [bx, by] = line[line.length - 1], narrowing = Math.cos(ay * Math.PI / 180), length = Math.hypot((bx - ax) * narrowing, by - ay) || 1e-9;
  let farthest = 0, distance = 0;
  for (let at = 1; at < line.length - 1; at++) { const off = Math.abs((line[at][0] - ax) * narrowing * (by - ay) - (line[at][1] - ay) * (bx - ax) * narrowing) / length; if (off > distance) { distance = off; farthest = at; } }
  return distance <= TOLERANCE ? [line[0], line[line.length - 1]] : [...simplified(line.slice(0, farthest + 1)).slice(0, -1), ...simplified(line.slice(farthest))];
}
function simplifiedRing(ring) {
  let far = 0, distance = 0;
  ring.forEach(([x, y], at) => { const here = Math.hypot(x - ring[0][0], y - ring[0][1]); if (here > distance) { distance = here; far = at; } });
  return [...simplified(ring.slice(0, far + 1)).slice(0, -1), ...simplified([...ring.slice(far), ring[0]]).slice(0, -1)].map(([x, y]) => [Number(x.toFixed(2)), Number(y.toFixed(2))]);
}
const roughOf = (rings) => { const whole = rings.reduce((sum, ring) => sum + areaOf(ring), 0); return rings.filter((ring) => areaOf(ring) > Math.min(SMALLEST_SQUARE_DEGREES, SMALLEST_SHARE * whole)).map(simplifiedRing).filter((ring) => ring.length > 2); };

const isAgain = process.argv[2] === "again", kept = path.join(root, "web", "overview.json");
async function shapeOfGermany() {
  const { chromium } = require("playwright");
  const types = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".wasm": "application/wasm" };
  const server = http.createServer((request, response) => { const file = path.join(docs, decodeURIComponent(new URL(request.url, "http://x").pathname)), wanted = file.endsWith(path.sep) ? file + "index.html" : file; if (!wanted.startsWith(docs) || !fs.existsSync(wanted)) { response.writeHead(404).end(); return; } response.writeHead(200, { "content-type": types[path.extname(wanted)] || "application/octet-stream" }); fs.createReadStream(wanted).pipe(response); }).listen(0, "127.0.0.1");
  await new Promise((done) => server.once("listening", done));
  const browser = await chromium.launch(), page = await browser.newPage();
  await page.goto("http://127.0.0.1:" + server.address().port + "/");
  await page.waitForFunction(() => globalThis.germanyTravelTimes, null, { timeout: 120000 });
  const germany = await page.evaluate(() => {
    const { tiles } = germanyTravelTimes, cells = new Set();
    for (let tile = 0; tile < tiles.count; tile++) cells.add(h3.cellToParent(tiles.high[tile].toString(16) + tiles.low[tile].toString(16).padStart(8, "0"), 7));
    return h3.cellsToMultiPolygon([...cells], true).flatMap((polygon) => polygon.slice(0, 1)).map((ring) => ring.slice(0, -1));
  });
  await browser.close(); server.close();
  return germany;
}
(async () => {
  const folder = isAgain ? path.join(docs, "trial") : docs, index = JSON.parse(fs.readFileSync(path.join(folder, "countries.json"), "utf8")), rough = {};
  rough.germany = isAgain ? JSON.parse(fs.readFileSync(kept, "utf8")).germany : roughOf(await shapeOfGermany());
  for (const [key, country] of Object.entries(index.countries)) rough[key] = roughOf(JSON.parse(fs.readFileSync(path.join(folder, country.outline.file), "utf8")));
  const text = JSON.stringify(Object.fromEntries(Object.keys(rough).sort().map((key) => [key, rough[key]])));
  fs.writeFileSync(kept, text + "\n");
  console.log(text.length + " bytes;", Object.entries(JSON.parse(text)).map(([key, rings]) => key + " " + rings.length + "/" + rings.flat().length).join(", "));
})().catch((error) => { console.error(error); process.exit(1); });
