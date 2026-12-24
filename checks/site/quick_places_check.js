// Does the map finish when three places are added quickly one after another? node checks/site/quick_places_check.js <served folder> <page in it> [runs, 14] [phone|laptop]
// Now and then it does not, without any message: seen once in 14 runs at phone size, and not in 32 more, always with a second one of these beside it on four cores.
const { chromium } = require("playwright"), { address, serve } = require("./serve.js"), path = require("path"), [folder, page, runs = "14", size = "phone"] = process.argv.slice(2);
const PLACES = [[50.943, 6.9589], [48.7838, 9.1829], [47.9977, 7.8421]], PATIENCE = 45000;
(async () => {
  const server = await serve(path.resolve(folder)), browser = await chromium.launch(); let stuck = 0;
  for (let run = 1; run <= Number(runs); run++) {
    const isPhone = size === "phone", context = await browser.newContext(isPhone ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : { viewport: { width: 1366, height: 800 } }), tab = await context.newPage(), errors = []; tab.on("pageerror", (error) => errors.push(error.message));
    try {
      await tab.goto(address + page); await tab.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.drawn() && germanyTravelTimes.drawn().count > 0, null, { timeout: 60000 });
      for (const place of PLACES) {
        await tab.evaluate(([latitude, longitude]) => { if (!document.querySelector("#selectionCard").hidden) document.querySelector("#selectionClose").click(); germanyTravelTimes.map.jumpTo({ center: [longitude, latitude], zoom: 11 }); }, place); await tab.waitForTimeout(900);
        const at = await tab.evaluate(([latitude, longitude]) => { const spot = germanyTravelTimes.map.project([longitude, latitude]), frame = germanyTravelTimes.map.getContainer().getBoundingClientRect(); return [frame.left + spot.x, frame.top + spot.y]; }, place); if (isPhone) await tab.touchscreen.tap(...at); else await tab.mouse.click(...at);
        await tab.click("#addPlaceButton"); await tab.waitForTimeout(500);
      }
      await tab.waitForTimeout(400); await tab.waitForFunction(() => germanyTravelTimes.regionMap.state.isDone && !germanyTravelTimes.regionMap.searchesLeft(), null, { timeout: PATIENCE }); console.log(`ok      run ${run}`);
    } catch (error) {
      stuck++; const state = await tab.evaluate(() => { const { regionMap } = germanyTravelTimes, { isDone, waitingSearches, failure, searching } = regionMap.state; return { isDone, waitingSearches, left: regionMap.searchesLeft(), failure: String((failure && failure.message) || failure), searching: searching && { key: searching.key, isBegun: searching.isBegun, partsHere: searching.raw.filter(Boolean).length } }; }).catch((problem) => problem.message);
      console.log(`FAILED  run ${run}: ${error.message.split("\n")[0]}  ${JSON.stringify(state)} ${errors.slice(0, 2).join(" / ")}`);
    }
    await context.close();
  }
  server.kill(); console.log(stuck ? `${stuck} of ${runs} runs never finished` : "all passed"); process.exit(stuck ? 1 : 0);
})().catch((error) => { console.log("FAILED  " + error.message); process.exit(1); });
