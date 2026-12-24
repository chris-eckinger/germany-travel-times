// Lets the published page calculate the times from (or, with DIRECTION=to, to) single stations and writes them as plain numbers.
//   [DIRECTION=to] [DAY=friday] node collect_times.js <folder of the finished site> <folder for the numbers> [station ...]
// A copy of research/reading-maps/measure/collect_times.js (branch claude/research-reading-maps) with more stations and the other direction.
// Writes <station>.u16 (24 hourly minutes per tile, Mon-Thu unless DAY says otherwise) and lat.i32, lon.i32 (degrees x 10^7), residents.u32. Everything stays on this computer.
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path");
const STATIONS = { Hamburg: [53.5528, 10.0067], Berlin: [52.5251, 13.3694], Koeln: [50.9430, 6.9589], Muenchen: [48.1402, 11.5600], Frankfurt: [50.1071, 8.6638], Leipzig: [51.3455, 12.3821],
  Stuttgart: [48.7840, 9.1816], Hannover: [52.3766, 9.7410], Passau: [48.5740, 13.4510], Meschede: [51.3490, 8.2830], Goerlitz: [51.1470, 14.9790], Freiburg: [47.9977, 7.8415], Kassel: [51.3127, 9.4476], Muenster: [51.9567, 7.6352], Nuernberg: [49.4456, 11.0826], Dresden: [51.0404, 13.7320], Bremen: [53.0834, 8.8138], Saarbruecken: [49.2410, 6.9910], Rostock: [54.0782, 12.1310], Darmstadt: [49.8725, 8.6295], Hanau: [50.1206, 8.9292], Oberursel: [50.1990, 8.5871], Mainz: [50.0012, 8.2590] };
if (process.env.LIST) for (const [index, place] of JSON.parse(fs.readFileSync(path.join(process.argv[2], "lists.json"))).lists[0].places.entries()) STATIONS[place.name.replace(/[^A-Za-z]/g, "_") + "_" + index] = [place.latitude, place.longitude];   // LIST=1: the places of the first list, too
if (process.env.EXTRA) Object.assign(STATIONS, JSON.parse(fs.readFileSync(process.env.EXTRA)));   // EXTRA=<file>: more stations, name and coordinates
const [site, target, ...chosen] = process.argv.slice(2), names = chosen.length ? chosen : Object.keys(STATIONS);
if (!site || !target || names.some((name) => !STATIONS[name])) { console.error("Usage: node collect_times.js <site> <target> [" + Object.keys(STATIONS).join(" ") + "]"); process.exit(1); }
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".wasm": "application/wasm", ".svg": "image/svg+xml" }, root = path.resolve(site);
fs.mkdirSync(target, { recursive: true });
const server = http.createServer((request, response) => {
  const asked = decodeURIComponent(request.url.split("?")[0]);
  if (request.method === "POST") { request.pipe(fs.createWriteStream(path.join(target, path.basename(asked)))).on("finish", () => response.end("ok")); return; }
  const file = path.join(root, asked === "/" ? "index.html" : asked);
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { response.writeHead(404); response.end(); return; }
  response.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream", "Content-Length": fs.statSync(file).size }); fs.createReadStream(file).pipe(response);
});
const KEY = "germany-travel-times-v1", kept = (places) => JSON.stringify({ places, direction: process.env.DIRECTION || "from", kindOfDay: process.env.DAY || "weekday", prepareViews: false });
(async () => {
  await new Promise((ready) => server.listen(0, "127.0.0.1", ready));
  const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  page.on("pageerror", (error) => console.log("page error:", error.message));
  await page.addInitScript(([key, start]) => {                    // hears every finished result of the page's workers
    const Original = Worker; window.__results = [];
    window.Worker = class extends Original { constructor(...given) { super(...given); this.addEventListener("message", ({ data }) => { if (data && data.type === "result" && data.minutes) window.__results.push(data.minutes.slice()); }); } };
    window.__send = (name, list) => fetch("/" + name, { method: "POST", body: new Uint8Array(list.buffer, list.byteOffset, list.byteLength) });
    if (!localStorage.getItem(key)) localStorage.setItem(key, start);
  }, [KEY, kept([])]);
  await page.goto("http://127.0.0.1:" + server.address().port + "/");
  console.log("tiles", await page.evaluate(async () => {
    const tiles = await (await import("./tiles.js")).loadTiles(await (await fetch("manifest.json")).json(), () => {}, "mixed");
    await window.__send("lat.i32", tiles.latitudeE7); await window.__send("lon.i32", tiles.longitudeE7); await window.__send("residents.u32", Uint32Array.from(tiles.population)); return tiles.count;
  }));
  for (const name of names) {
    await page.evaluate(([key, text]) => localStorage.setItem(key, text), [KEY, kept([{ identifierText: "", name, weight: 1, point: STATIONS[name].map((degrees) => Math.round(degrees * 1e7)) }])]);
    await page.reload(); await page.waitForFunction(() => window.__results.length > 0, null, { timeout: 180000 });
    await page.evaluate((file) => window.__send(file, window.__results[0]), name + ".u16"); console.log(name);
  }
  await browser.close(); server.close();
})().catch((error) => { console.error(error); process.exit(1); });
