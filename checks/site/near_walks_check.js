// Close to a place the walk from door to door counts (web/directwalk.js), and four parts of the tile worker work it out: for the map, for the hours of a tile, for the
// answers beside the map (aside.js) and for the trips worth taking. Around a place in a city by a river all have to say the same.
//     node checks/site/near_walks_check.js <folder with the packed page, vendor/ in it> [phone|laptop]
const { chromium } = require("playwright"), fs = require("fs"), path = require("path"), { address, serve } = require("./serve.js"), [folder, size = "laptop"] = process.argv.slice(2); let failed = 0;
const check = (name, passed, detail) => { if (!passed) failed++; console.log((passed ? "ok      " : "FAILED  ") + name + ": " + JSON.stringify(detail)); };
(async () => {
  await serve(path.resolve(folder)); const key = /storageKey: "([^"]+)"/.exec(fs.readFileSync(path.join(folder, "settings.js"), "utf8"))[1], browser = await chromium.launch();
  const page = await (await browser.newContext(size === "phone" ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1366, height: 768 } })).newPage(), errors = []; page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(address + "lists.json"); await page.evaluate((key) => localStorage.setItem(key, JSON.stringify({ places: [{ identifierText: "", name: "Cologne", weight: 1, point: [509413000, 69583000] }] })), key); await page.goto(address);
  const settled = () => page.waitForFunction(() => { const g = globalThis.germanyTravelTimes; return g && g.regionMap && (g.regionMap.state.failure || g.isReady() && g.isComplete() && g.countedPlaces() === 1 && !g.regionMap.searchesLeft()); }, null, { timeout: 120000 });
  await settled(); await page.evaluate(() => germanyTravelTimes.map.jumpTo({ center: [6.9583, 50.9413], zoom: 12.5 })); await page.waitForTimeout(500); await settled();
  const seen = await page.evaluate(async () => {
    const g = germanyTravelTimes, { regionMap: map } = g, key = g.wantedNow()[0].key, tiles = new Set(), pause = (time) => new Promise((resolve) => setTimeout(resolve, time));
    for (let north = -6; north <= 6; north++) for (let east = -6; east <= 6; east++) { const tile = g.tileAtPoint(50.9413 + north * 0.0033, 6.9583 + east * 0.0052); if (tile >= 0) tiles.add(tile); }
    const wait = async (ask) => { for (let tries = 0; tries < 400; tries++) { const found = ask(); if (found) return found; if (map.state.failure) return null; await pause(20); } return null; };
    const result = { tiles: tiles.size, hoursUnlike: 0, missing: 0, walked: 0, tripsWrong: 0 };
    for (const tile of tiles) {
      const own = await wait(() => map.hoursAt(key, tile)), beside = await wait(() => map.hoursAsideAt(key, tile)), trips = await wait(() => map.tripsAt(key, tile)); if (!own || !beside || !trips) { result.missing++; continue; }
      if (Array.from(own).some((minutes, hour) => minutes !== beside[hour])) result.hoursUnlike++;
      const walk = Math.ceil(trips.directWalk / 60); if (walk < 120) result.walked++; if (Array.from(own).some((minutes) => minutes > walk + 1)) result.tripsWrong++;      // nobody travels longer than the walk takes
    }
    return { ...result, failure: map.state.failure };
  });
  check("the hours on the card are those of the map", seen.tiles > 60 && !seen.missing && !seen.hoursUnlike && !seen.failure, seen); check("no hour takes longer than the walk", seen.walked > 60 && !seen.tripsWrong, seen); check("no errors", !errors.length, errors);
  console.log(failed ? failed + " FAILED" : "PASSED"); process.exit(failed ? 1 : 0);
})().catch((error) => { console.log("FAILED  " + error.message); process.exit(1); });
