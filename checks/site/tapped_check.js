// The browser check of the trial "tapped" (keepTappedInView in web/main.js): on a phone the tapped spot stays in view beside its card.
//     node checks/site/tapped_check.js <served folder> <page in it, "" for its root>
const playwright = require("playwright"), { serve, address } = require("./serve.js");
const [folder, page] = process.argv.slice(2); if (page === undefined) { console.log("Usage: see the first lines of this file"); process.exit(2); }
const outcomes = [], check = (name, isRight, more = "") => { outcomes.push(isRight); console.log((isRight ? "ok      " : "FAILED  ") + name + (more === "" ? "" : "  (" + more + ")")); };
const FULDA = [9.684, 50.5547], HAMBURG = [10.0067, 53.5528], NUREMBERG = [11.0826, 49.4456], PLACES = [[13.3695, 52.525], [11.558, 48.1402]];

(async () => {
  const server = await serve(folder), browser = await playwright.chromium.launch();
  const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }, LAPTOP = { viewport: { width: 1366, height: 768 }, hasTouch: true };
  const open = async (fragment, screen = PHONE) => {
    const tab = await (await browser.newContext(screen)).newPage(); tab.on("pageerror", (error) => check("no script errors", false, error.message));
    await tab.goto(address + page + fragment);
    const settled = (count) => tab.waitForFunction((count) => globalThis.germanyTravelTimes && germanyTravelTimes.isReady() && germanyTravelTimes.countedPlaces() === count && germanyTravelTimes.isComplete(), count, { timeout: 120000 });
    await settled(0);
    for (const [number, [lng, lat]] of PLACES.entries()) {
      await tab.evaluate(([lng, lat]) => { const { map } = germanyTravelTimes, lngLat = { lng, lat }; map.fire("click", { lngLat, point: map.project(lngLat), originalEvent: new MouseEvent("click") }); }, [lng, lat]);
      await tab.waitForFunction(() => !document.getElementById("selectionCard").hidden && !document.getElementById("addPlaceButton").disabled, null, { timeout: 20000 });
      await tab.evaluate(() => { document.getElementById("addPlaceButton").click(); document.getElementById("selectionClose").click(); }); await settled(number + 1);
    }
    await tab.evaluate(() => germanyTravelTimes.map.jumpTo({ center: [10.6, 51], zoom: 4.65 })); await tab.waitForTimeout(4000); return tab;
  };
  const where = (tab, spot) => tab.evaluate(([lng, lat]) => { const { map } = germanyTravelTimes, at = map.project([lng, lat]), frame = map.getContainer().getBoundingClientRect(), card = document.getElementById("selectionCard"); return { x: at.x + frame.left, y: at.y + frame.top, below: card.hidden ? 0 : card.getBoundingClientRect().bottom, centre: map.getCenter().lat, zoom: map.getZoom() }; }, spot);
  const tap = async (tab, spot) => { const { x, y } = await where(tab, spot); await tab.touchscreen.tap(x, y); await tab.waitForTimeout(3000); return where(tab, spot); };
  const close = async (tab) => { await tab.evaluate(() => document.getElementById("selectionClose").click()); await tab.waitForTimeout(500); };
  const isStill = (one, other) => Math.abs(one.centre - other.centre) < 1e-6 && one.zoom === other.zoom;

  let tab = await open("#trials=1"), before = await where(tab, FULDA), after = await tap(tab, FULDA); check("without the trial the map stays where it is", isStill(before, after)); await tab.context().close();
  tab = await open("#trials=1&tapped=visible");
  await tab.evaluate(() => { const { map } = germanyTravelTimes, panBy = map.panBy.bind(map); globalThis.moves = 0; map.panBy = (...all) => { moves++; return panBy(...all); }; });
  before = await where(tab, NUREMBERG); after = await tap(tab, NUREMBERG); check("a spot the card does not cover: the map stays where it is", after.below > 0 && isStill(before, after), Math.round(after.y) + " under " + Math.round(after.below)); await close(tab);
  for (const [name, spot] of [["Fulda", FULDA], ["Hamburg", HAMBURG]]) { before = await where(tab, spot); after = await tap(tab, spot); check(name + ": in view under its card, same zoom", after.below > 0 && after.y >= after.below + 40 && after.y < 700 && after.zoom === before.zoom, Math.round(before.y) + " to " + Math.round(after.y) + ", card ends at " + Math.round(after.below)); const open = after; const moves = await tab.evaluate(() => { const count = globalThis.moves; globalThis.moves = 0; return count; }); check(name + ": in one move", moves === 1, moves); await close(tab); await tab.waitForTimeout(1500); check(name + ": closing the card does not move the map", isStill(open, await where(tab, spot))); }
  await tap(tab, FULDA); await tab.evaluate(() => { const { map } = germanyTravelTimes; map.fire("dragstart"); map.panBy([0, 150], { duration: 0 }); }); before = await where(tab, FULDA);
  await tab.evaluate(() => [...document.querySelectorAll(".segments button")].find((one) => one.textContent === "Longest trip").click()); await tab.waitForTimeout(3000); after = await where(tab, FULDA); check("once the visitor has moved the map, it stays there", isStill(before, after)); await tab.context().close();
  tab = await open("#trials=1&tapped=visible", LAPTOP); before = await where(tab, FULDA); after = await tap(tab, FULDA); check("laptop: the map stays where it is", after.below > 0 && isStill(before, after)); await tab.context().close();
  await browser.close(); server.kill();
  console.log(outcomes.every(Boolean) ? "\nALL " + outcomes.length + " PASSED" : "\nFAILED: " + outcomes.filter((one) => !one).length + " of " + outcomes.length); process.exit(outcomes.every(Boolean) ? 0 : 1);
})().catch((error) => { console.log("STOPPED: " + error.message); process.exit(1); });
