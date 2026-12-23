// Results kept by an earlier version of the page must not be shown by the new one when they could be wrong: another place's result is planted as Berlin's.
//     node checks/site/old_results_check.js <folder of the earlier page> <folder of the new page>
// The control plants the same in the new page's own store, where it has to be used: otherwise the check would see nothing.
const fs = require("node:fs"), http = require("node:http"), path = require("node:path"), { chromium } = require("playwright");
const [before, after] = process.argv.slice(2, 4).map((one) => path.resolve(one)), outcomes = []; let folder = before;
const TYPES = { ".js": "text/javascript", ".html": "text/html", ".css": "text/css", ".json": "application/json", ".wasm": "application/wasm" };
const server = http.createServer((request, response) => {
  let file = path.join(folder, decodeURIComponent(new URL(request.url, "http://x").pathname).replace(/^\/site/, "")); if (!file.startsWith(folder)) { response.writeHead(400).end(); return; }
  try { if (fs.statSync(file).isDirectory()) file = path.join(file, "index.html"); response.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream", "content-length": fs.statSync(file).size, "cache-control": "max-age=600" }); fs.createReadStream(file).pipe(response); } catch (error) { response.writeHead(404).end(); }
});
const check = (name, passed, detail) => { outcomes.push(Boolean(passed)); console.log(passed ? "ok     " : "FAILED ", name, detail === undefined ? "" : JSON.stringify(detail)); };
const BERLIN = { identifierText: "", name: "Berlin", weight: 3, point: [525250000, 133690000] }, HAMBURG = { identifierText: "", name: "Hamburg", weight: 1, point: [535530000, 100060000] };
const KEPT = { places: [BERLIN], lists: [{ name: "My list", places: [BERLIN, HAMBURG] }], direction: "to", kindOfDay: "saturday" };
server.listen(0, "127.0.0.1", async () => {
  const home = `http://127.0.0.1:${server.address().port}/site/`, browser = await chromium.launch(), context = await browser.newContext({ viewport: { width: 1366, height: 800 } });
  const store = async (work, argument) => { const page = await context.newPage(); await page.goto(home + "privacy.html"); const answer = await page.evaluate(work, argument); await page.close(); return answer; };
  const visit = async (places, query) => {
    await store((kept) => localStorage.setItem("travel-times-v1", JSON.stringify(kept)), { ...KEPT, places });
    const page = await context.newPage(); await page.goto(home + query); await page.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady() && germanyTravelTimes.isComplete() && germanyTravelTimes.countedPlaces() > 0, null, { timeout: 240000, polling: 300 });
    await page.evaluate(() => germanyTravelTimes.map.jumpTo({ center: [10.006, 53.553], zoom: 10 })); await page.waitForTimeout(2000); await page.waitForFunction(() => germanyTravelTimes.isComplete(), null, { timeout: 120000 }); await page.waitForTimeout(5000);
    const seen = await page.evaluate(() => { const own = germanyTravelTimes, { state } = own; return { minutes: Math.round(own.valueOfTile(own.tileAtPoint(53.553, 10.006))), searches: own.regionMap.state.searchSeconds.length, kept: { places: state.places.map((one) => one.name + " " + one.weight).join(), lists: state.ownLists.map((one) => one.name).join(), direction: state.direction, day: state.kindOfDay } }; });
    await page.close(); return seen;
  };
  // The address of the result kept last. A page may keep only one, so Berlin's is noted before Hamburg is calculated.
  const addressOf = async (tile) => { for (let turn = 0; turn < 20; turn++) { const found = await store(async (wanted) => (await (await caches.open("travel-times-kept-searches")).keys()).map((one) => one.url).find((one) => one.includes("/search/" + wanted)), tile); if (found) return found; await new Promise((resolve) => setTimeout(resolve, 1000)); } throw new Error("nothing kept for " + tile); };
  // Hamburg's result becomes Berlin's, at the addresses named; the kept picture of the map goes, so that the result itself has to be read.
  const plant = (berlin, hamburg, bases) => store(async ([right, wrong, addresses]) => {
    const cache = await caches.open("travel-times-kept-searches"), result = await (await cache.match(wrong)).arrayBuffer(), note = await (await cache.match(wrong.replace("/search/", "/note/"))).text(), planted = [];
    for (const one of (await cache.keys()).map((request) => request.url)) if (one.endsWith("/picture")) await cache.delete(one);
    for (const base of addresses) { const address = base + "kept-searches/" + right.split("/kept-searches/")[1]; await cache.put(address, new Response(result.slice(0), { headers: { "content-type": "application/octet-stream" } })); await cache.put(address.replace("/search/", "/note/"), new Response(note)); planted.push(address); }
    return { planted, bytes: result.byteLength };
  }, [berlin, hamburg, bases]);
  try {
    const right = await visit([BERLIN], "?a"); const berlin = await addressOf("891f1d4"); await visit([HAMBURG], "?b"); const old = await plant(berlin, await addressOf("891f15"), [home, home + "page/"]); check("a wrong result lies under both addresses of the earlier page", old.planted.length === 2, old);
    folder = after; const now = await visit([BERLIN], "?c"); check("the new page searches anew and shows the right value", now.searches === 1 && Math.abs(now.minutes - right.minutes) <= 15 && now.minutes > 60, { before: right.minutes, now: now.minutes, searches: now.searches });
    check("places, weights, lists, direction and day stay", JSON.stringify(now.kept) === JSON.stringify(right.kept), now.kept);
    const left = await store(async (planted) => { const cache = await caches.open("travel-times-kept-searches"), found = []; for (const one of planted) if (await cache.match(one)) found.push(one); return found; }, old.planted); console.log("still lying there, unused:", left.length);
    const again = await visit([BERLIN], "?d"); check("the next visit shows the right value from its own store", again.searches === 0 && again.minutes === now.minutes, { minutes: again.minutes, searches: again.searches });
    const berlinNow = await addressOf("891f1d4"); await store(async (planted) => { const cache = await caches.open("travel-times-kept-searches"); for (const one of planted) { await cache.delete(one); await cache.delete(one.replace("/search/", "/note/")); } }, old.planted);
    await visit([HAMBURG], "?e"); const own = await plant(berlinNow, await addressOf("891f15"), [home + "page/"]), control = await visit([BERLIN], "?f"); check("control: planted in the new page's own store it would be used", control.searches === 0 && control.minutes < 30, { minutes: control.minutes, searches: control.searches, own: own.planted });
  } catch (error) { check("the check ran to its end", false, error.message.split("\n")[0]); }
  await browser.close(); console.log(outcomes.every(Boolean) ? "PASSED" : "FAILED", outcomes.filter(Boolean).length, "of", outcomes.length); process.exit(outcomes.every(Boolean) ? 0 : 1);
});
