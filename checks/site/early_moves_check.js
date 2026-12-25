// The map moves, or a second place comes, right after a place was added, while the first answer of the shared table is still being worked out.
//     node checks/site/early_moves_check.js <folder with the packed page, vendor/ in it> [laptop|phone]
// Three places, four pauses between the moves (0.1 to 1 second), each with five moves; every second case adds another place after the first move.
const { chromium } = require("playwright"), { address, serve } = require("./serve.js"), [root, size = "laptop"] = process.argv.slice(2), isPhone = size === "phone";
(async () => {
  const wrong = []; await serve(root); let count = 0;
  for (const place of [[50.107, 8.663], [48.85, 2.35], [52.525, 13.369]]) for (const pause of [100, 300, 600, 1000]) for (const isTwo of [false, true]) {
    const browser = await chromium.launch(), page = await (await browser.newContext(isPhone ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1366, height: 768 } })).newPage(), errors = []; page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(address); await page.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady && germanyTravelTimes.isReady(), null, { timeout: 60000 });
    const add = async ([lat, lng]) => {
      await page.evaluate((point) => { const { map } = germanyTravelTimes; map.jumpTo({ center: point, zoom: 8 }); map.fire("click", { lngLat: point, point: map.project(point), originalEvent: new MouseEvent("click") }); }, { lat, lng });
      await page.waitForFunction(() => germanyTravelTimes.state.selection && !document.querySelector("#addPlaceButton").disabled, null, { timeout: 20000 }); await page.evaluate(() => document.querySelector("#addPlaceButton").click());
    };
    await add(place);
    for (let move = 1; move <= 5; move++) {
      await page.waitForTimeout(pause); await page.evaluate((view) => germanyTravelTimes.map.jumpTo(view), { center: [place[1] + move * 2.2 * (move % 2 ? 1 : -1), place[0] + (move % 3 - 1) * 1.5], zoom: 7.5 });
      if (isTwo && move === 1) await add([place[0] + 0.3, place[1] + 0.4]);
    }
    const end = await page.waitForFunction(() => { const { state, isComplete, searchesLeft } = germanyTravelTimes.regionMap; return state.failure || (state.isDone && isComplete() && !searchesLeft() && "finished"); }, null, { timeout: 90000, polling: 100 }).then((found) => found.jsonValue(), () => "not finished after 90 s");
    count++; if (end !== "finished" || errors.length) wrong.push(`${place}, ${pause} ms${isTwo ? ", second place" : ""}: ${end} ${errors.join("; ")}`); await browser.close();
  }
  for (const one of wrong) console.log("FAILED  " + one);
  console.log(wrong.length ? `${wrong.length} of ${count} FAILED` : `PASSED: ${count} cases`); process.exit(wrong.length ? 1 : 0);
})();
