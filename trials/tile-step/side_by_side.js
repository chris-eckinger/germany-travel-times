// Several places at once with 1, 2, 3 ... engines side by side, two folders holding the page: seconds until all are finished, and what one calculation takes.
//     node trials/tile-step/side_by_side.js FOLDER_BEFORE FOLDER_AFTER ENGINES,ENGINES|0 (as the page decides) [COUNTRIES|none|all] [ROUNDS]          PLACES=3 in front: only the first three
// "All" counts from opening the page, loading included (from this machine, so without a real download). With several engines the later places are
// already under way when the first is finished, so "the last" flatters them; compare "all".
const http = require("node:http"), fs = require("node:fs"), path = require("node:path"), { execSync } = require("node:child_process"), { chromium } = require("playwright");
const [before, after, enginesText = "1,2,3", countriesText = "none", roundsText = "1"] = process.argv.slice(2);
const PLACES = [["Aachen", 50.7678, 6.0914], ["Berlin", 52.5251, 13.3694], ["Munich", 48.1402, 11.5600], ["Hamburg", 53.5528, 10.0067], ["Leipzig", 51.3455, 12.3821], ["Cologne", 50.9430, 6.9589], ["Stuttgart", 48.7840, 9.1829], ["Bremen", 53.0834, 8.8137], ["Dresden", 51.0405, 13.7320], ["Hanover", 52.3768, 9.7410], ["Nuremberg", 49.4456, 11.0825], ["Freiburg", 47.9977, 7.8413]].slice(0, Number(process.env.PLACES || 7));
const TYPES = { ".js": "text/javascript", ".html": "text/html", ".css": "text/css", ".json": "application/json", ".wasm": "application/wasm" };
const serve = (folder) => new Promise((done) => { const server = http.createServer((request, response) => {
  const file = path.join(folder, decodeURIComponent(new URL(request.url, "http://localhost").pathname).replace(/\/$/, "/index.html"));
  fs.readFile(file, (error, data) => { response.writeHead(error ? 404 : 200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" }); response.end(error ? "" : data); }); }).listen(0, () => done(server)); });
const point = ([name, latitude, longitude]) => ({ identifierText: "", name, weight: 1, point: [Math.round(latitude * 1e7), Math.round(longitude * 1e7)] });
const middle = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];
async function run(folder, engines) {
  const server = await serve(folder), browser = await chromium.launch(), context = await browser.newContext({ viewport: { width: 1366, height: 800 } }), page = await context.newPage();
  const keys = countriesText === "none" ? [] : countriesText === "all" ? Object.keys(JSON.parse(fs.readFileSync(path.join(folder, "countries.json"))).countries).filter((key) => key !== "germany") : countriesText.split(",");
  await context.addInitScript(([places, countries]) => { if (location.protocol === "about:") return; localStorage.setItem("germany-travel-times-v1", JSON.stringify({ places, prepareViews: false, direction: "from", kindOfDay: "weekday", ticketMode: "all" })); localStorage.setItem("germany-travel-times-v1-countries", JSON.stringify(countries)); }, [PLACES.map(point), keys]);
  const opened = Date.now();
  await page.goto(`http://localhost:${server.address().port}/`);
  await page.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.calculations, null, { timeout: 180000, polling: 20 });
  const own = await page.evaluate((count) => { const { calculations } = germanyTravelTimes, own = calculations.state.engineLimit; if (count) calculations.setEngineLimit(count); return own; }, engines);
  let most = 0; const watch = setInterval(() => { try { const now = execSync("ps -eo rss,args | grep -- --type=renderer | grep -v grep | awk '{s+=$1} END {print s}'").toString(); most = Math.max(most, Number(now) / 1024); } catch {} }, 500);
  const wait = (test, value) => page.waitForFunction(test, value, { timeout: 280000, polling: 20 }).then(() => Date.now());
  const first = await wait(() => germanyTravelTimes.calculations.state.finishedCount >= 1), end = await wait((count) => germanyTravelTimes.calculations.state.finishedCount >= count, PLACES.length);
  clearInterval(watch);
  const done = await page.evaluate(() => germanyTravelTimes.calculations.state.finished.map((one) => [one.searchSeconds, one.tilesSeconds, one.memoryMegabytes]));
  await browser.close(); server.close();
  return { own, rest: (end - first) / 1000, all: (end - opened) / 1000, first: (first - opened) / 1000, search: middle(done.map((one) => one[0])), tiles: middle(done.map((one) => one[1])), engine: done[0][2], most };
}
(async () => {
  for (const [name, folder] of [["before", before], ["after ", after]]) if (folder !== "-") for (const engines of enginesText.split(",").map(Number)) {
    const runs = []; for (let round = 0; round < Number(roundsText); round++) runs.push(await run(folder, engines));
    const show = (key, digits = 1) => { const list = runs.map((one) => one[key]); return middle(list).toFixed(digits) + (list.length > 1 ? ` (${Math.min(...list).toFixed(digits)}-${Math.max(...list).toFixed(digits)})` : ""); };
    console.log(`${name} ${countriesText}, ${engines} engines (the page would take ${runs[0].own}): first place ${show("first")} s, all ${PLACES.length} places ${show("all")} s after opening the page, the last ${PLACES.length - 1} within ${show("rest")} s; one: search ${show("search")} + tiles ${show("tiles")} s; engine ${show("engine", 0)} MB, page processes at most ${show("most", 0)} MB`);
  }
})();
