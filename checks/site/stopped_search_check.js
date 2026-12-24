// A search that is stopped and wanted again: the direction switched to and fro, and a place taken out and put back, by clicking, while its
// search runs. The map has to be finished afterwards, with the same values as without the haste.
//     node checks/site/stopped_search_check.js <site folder> [phone]
// The folder holds the page by regions with vendor/ beside or in it. The click comes while the search runs and tiles are with a worker, at
// several moments of it; a map that is never finished counts as failed after 30 seconds.
const playwright = require("playwright"), { serve, address } = require("./serve.js"), folder = process.argv[2], isPhone = process.argv[3] === "phone";
if (!folder) { console.log("The folder of the site is missing"); process.exit(2); }
let failed = 0, count = 0, hits = 0;
const check = (name, passed, detail) => { count++; if (!passed) failed++; console.log(`${passed ? "ok     " : "FAILED "} ${name}${detail === undefined ? "" : ": " + JSON.stringify(detail)}`); };
const WIDTH = isPhone ? 390 : 1366, HEIGHT = isPhone ? 844 : 800, MOMENTS = [0, 100, 250, 500, 900], pause = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));
(async () => {
  const server = await serve(folder), browser = await playwright.chromium.launch(), errors = [];
  const context = await browser.newContext(isPhone ? { viewport: { width: WIDTH, height: HEIGHT }, isMobile: true, hasTouch: true } : { viewport: { width: WIDTH, height: HEIGHT } }), page = await context.newPage();
  page.on("pageerror", (error) => errors.push(error.message)); await context.route((url) => !address.includes(url.hostname), (route) => route.abort());
  const ready = () => page.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady(), null, { timeout: 60000 });
  const finished = async () => { await pause(300); return page.waitForFunction(() => germanyTravelTimes.state.places.length && germanyTravelTimes.isComplete() && !germanyTravelTimes.regionMap.searchesLeft(), null, { timeout: 30000, polling: 50 }).then(() => true, () => false); };
  const open = async () => {                          // a place as kept from an earlier visit, but no searches of one
    await page.goto(address); await ready();
    const key = await page.evaluate(() => Object.keys(localStorage).find((name) => /^travel-times.*-v1$/.test(name)) || "travel-times-trial-v1");
    await page.evaluate(async (name) => { localStorage.setItem(name, JSON.stringify({ places: [{ identifierText: "", name: "Berlin", weight: 1, point: [525250000, 133690000] }] })); }, key);
    await page.goto(address + "lists.json"); await page.evaluate(async () => {                     // with the page closed: it holds its stores open
      for (const { name: store } of await indexedDB.databases()) await new Promise((resolve) => { const request = indexedDB.deleteDatabase(store); request.onsuccess = request.onerror = request.onblocked = resolve; });
      const files = await navigator.storage.getDirectory(); for await (const name of files.keys()) await files.removeEntry(name, { recursive: true }); for (const name of await caches.keys()) await caches.delete(name);
    });
    await page.goto(address); await ready(); return finished();
  };
  // Of the tile groups that stand on every place: one out of view may still have the values of the list before.
  const values = () => page.evaluate(() => { const { regionMap } = germanyTravelTimes, all = {}; for (const [region, held] of regionMap.chunks) { const chunk = held.a, own = chunk && chunk.geometry && chunk.sums && chunk.sums.placeCount === germanyTravelTimes.state.places.length && regionMap.valuesOf(chunk); if (own) all[region] = Array.from(own, (value) => (value === value ? Math.round(value * 1000) : -1)); } return all; });
  const differences = (one, other) => { let tiles = 0, different = 0; for (const region in one) if (other[region]) one[region].forEach((value, tile) => { tiles++; if (value !== other[region][tile]) different++; }); return { tiles, different }; };
  const click = (selector) => page.evaluate((chosen) => document.querySelector(chosen).click(), selector), direction = (name) => click(`#directionSwitch [data-value=${name}]`);

  // Clicks as soon as tiles have been under way for this long while the search still runs; says whether there was such a moment.
  const clickMeanwhile = (selector, after) => page.evaluate(([chosen, wait]) => new Promise((resolve) => {
    const { regionMap } = germanyTravelTimes, began = performance.now(); let since = 0;
    const isUnderWay = () => { for (const held of regionMap.chunks.values()) for (const name of "abc") if (held[name] && held[name].asked.size) return true; return false; };
    const timer = setInterval(() => {
      const isNow = regionMap.state.searching && isUnderWay(), now = performance.now(); if (isNow && !since) since = now;
      if (isNow && now - since >= wait || now - began > 15000) { clearInterval(timer); document.querySelector(chosen).click(); resolve(Boolean(isNow)); }
    }, 1);
  }), [selector, after]);

  await open(); await direction("to"); await finished(); const calm = await values();
  for (const wait of MOMENTS) {
    await open(); await direction("to"); const wasUnderWay = await clickMeanwhile("#directionSwitch [data-value=from]", wait); await pause(150); await direction("to");
    const isFinished = await finished(), result = differences(calm, await values()); check(`from, to, from, to; stopped ${wait} ms after the first tiles were asked for`, isFinished && result.tiles > 0 && !result.different, { wasUnderWay, isFinished, ...result }); if (wasUnderWay) hits++;
  }
  // A second place from its card on the map, taken out with ✕ and added again from the same card.
  const add = async () => { await page.mouse.click(WIDTH / 2 + 60, HEIGHT / 2 - 40); await page.waitForFunction(() => { const button = document.querySelector("#addPlaceButton"); return button && button.offsetParent && !button.disabled; }, null, { timeout: 15000 }); await click("#addPlaceButton"); };
  await open(); await add(); await finished(); const both = await values();
  for (const wait of MOMENTS) {
    await open(); await add(); const wasUnderWay = await clickMeanwhile('button[aria-label="Remove place 2"]', wait); await pause(150); await add();
    const isFinished = await finished(), result = differences(both, await values()); check(`a place taken out and put back; stopped ${wait} ms after the first tiles were asked for`, isFinished && result.tiles > 0 && !result.different, { wasUnderWay, isFinished, ...result }); if (wasUnderWay) hits++;
  }
  check("most clicks came while tiles were under way", hits >= 6, hits);          // a quick machine has finished the search before the later moments
  check("no errors", !errors.length, errors);
  await browser.close(); server.kill();
  console.log(failed ? `FAILED: ${failed} of ${count}` : `PASSED: ${count} checks`); process.exit(failed ? 1 : 0);
})().catch((error) => { console.error(error); process.exit(1); });
