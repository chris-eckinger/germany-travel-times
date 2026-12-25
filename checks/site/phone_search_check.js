// The search on phones: every result can be tapped or scrolled to, nothing lies over the list, and a card that opens while the earlier searches are listed takes their place, so that a slow tap on "Add as place" counts.
//     node checks/site/phone_search_check.js <served folder> <page>
const { chromium } = require("playwright"), { address, serve } = require("./serve.js"), [site, page = ""] = process.argv.slice(2); let failed = 0, count = 0;
const check = (what, isGood, more = "") => { count++; if (!isGood) failed++; console.log((isGood ? "ok      " : "FAILED  ") + what + (more === "" ? "" : "  (" + more + ")")); };
const NAMES = ["Göttingen", "Göttingen West", "Göttinger Tor", "Göttingen Uni", "Göttingen Süd", "Göttinger Wald"], ANSWER = { type: "FeatureCollection", features: NAMES.map((name, at) => ({ type: "Feature", geometry: { type: "Point", coordinates: [9.9 + 0.02 * at, 51.5 + 0.01 * at] }, properties: { name, city: "Göttingen", country: "Germany", countrycode: "DE", osm_id: at + 1, osm_key: "place", osm_value: "suburb", type: "district" } })) };
(async () => {
  const server = await serve(site), browser = await chromium.launch();
  for (const [width, height] of [[320, 568], [375, 667], [390, 844]]) {
    const context = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true }), tab = await context.newPage(), errors = []; tab.on("pageerror", (error) => errors.push(error.message)); tab.setDefaultTimeout(20000);
    await context.route((url) => !address.includes(url.hostname), (route) => (/photon/.test(route.request().url()) ? route.fulfill({ json: ANSWER }) : route.abort()));
    await tab.goto(address + page); await tab.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady(), null, { timeout: 90000 });
    await tab.tap("#searchInput"); await tab.fill("#searchInput", "Göttingen"); await tab.waitForFunction(() => document.querySelectorAll("#searchResults .searchResult").length > 5);
    const covered = await tab.evaluate(async () => { const out = []; for (const one of document.querySelectorAll("#searchResults button")) { one.scrollIntoView({ block: "nearest" }); await new Promise(requestAnimationFrame); const box = one.getBoundingClientRect(), there = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2); if (!there || !one.contains(there)) out.push(one.textContent); } document.getElementById("searchResults").scrollTop = 0; return out; });
    check(width + ": every result can be tapped", !covered.length, covered.join(", "));
    await tab.locator("#searchResults .searchResult").first().tap(); await tab.waitForFunction(() => !document.getElementById("selectionCard").hidden); await tab.waitForTimeout(500);
    await tab.evaluate(() => { document.getElementById("selectionClose").click(); document.activeElement.blur(); }); await tab.tap("#searchInput"); await tab.waitForTimeout(500); check(width + ": the earlier search is offered", await tab.evaluate(() => Boolean(document.querySelector("#searchResults .searchedLine"))));
    await tab.evaluate(() => { const { map } = germanyTravelTimes, lngLat = map.getCenter(); map.fire("click", { lngLat, point: map.project(lngLat), originalEvent: new MouseEvent("click") }); });      // as after a tap whose card comes late: nothing touches the page meanwhile
    await tab.waitForFunction(() => !document.getElementById("selectionCard").hidden && !document.getElementById("addPlaceButton").disabled); await tab.waitForTimeout(3000);
    const box = await tab.locator("#addPlaceButton").boundingBox(), finger = await context.newCDPSession(tab); await finger.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }] }); await tab.waitForTimeout(450); await finger.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await tab.waitForTimeout(800);
    check(width + ": a slow tap on “Add as place” adds it", await tab.evaluate(() => germanyTravelTimes.state.places.length) === 1); check(width + ": no error on the page", !errors.length, errors.join("; ")); await context.close();
  }
  await browser.close(); server.kill(); console.log(failed ? "FAILED: " + failed + " of " + count : "ALL " + count + " PASSED"); process.exit(failed ? 1 : 0);
})().catch((error) => { console.log("STOPPED: " + error.message.slice(0, 300)); process.exit(1); });
