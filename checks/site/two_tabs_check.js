// Long lists kept between visits, with two tabs of the page open in one browser: both work at the same list, then one of them changes it.
//     node checks/site/two_tabs_check.js <folder with the packed page, vendor/ in it> [laptop|phone]
// Equal pictures: the map's pixels in the same view. About 8 minutes, as four times a list of 49 places is worked out.
const fs = require("fs"), path = require("path"), { chromium } = require("playwright"), { serve, address } = require("./serve.js");
const [folder, size = "laptop"] = process.argv.slice(2), read = (name) => fs.readFileSync(path.join(folder, name), "utf8"), key = /storageKey: "([^"]+)"/.exec(read("settings.js"))[1];
const longest = JSON.parse(read("lists.json")).lists.map((list) => list.places).sort((first, second) => second.length - first.length)[0];
const places = longest.map((one) => ({ identifierText: "", name: one.name, weight: one.weight || 1, point: (one.point || [one.latitude * 1e7, one.longitude * 1e7]).map(Math.round) }));
const window = size === "phone" ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1366, height: 800 } };
let count = 0, failed = 0; const check = (name, isRight, detail) => { count++; if (!isRight) failed++; console.log(`${isRight ? "ok     " : "FAILED "} ${name}: ${JSON.stringify(detail)}`); };
(async () => {
  const server = await serve(path.resolve(folder)), browser = await chromium.launch(), errors = [];
  const visitor = async (kept) => { const context = await browser.newContext(window); await context.addInitScript(([key, kept]) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(kept));
    globalThis.asked = {}; const real = Worker.prototype.postMessage; Worker.prototype.postMessage = function (message, ...rest) { if (message && message.type) asked[message.type] = (asked[message.type] || 0) + 1; return real.call(this, message, ...rest); };
  }, [key, { places: kept, direction: "from", kindOfDay: "weekday" }]); return context; };
  const open = async (context) => { const page = await context.newPage(); page.on("pageerror", (error) => errors.push(String(error.stack || error.message).slice(0, 400))); await page.goto(address); return page; };
  // Complete, then long enough for the list to be written.
  const settled = async (page) => { const from = Date.now(); await page.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady() && germanyTravelTimes.countedPlaces() > 0 && germanyTravelTimes.isComplete(), null, { timeout: 400000, polling: 100 }); const seconds = (Date.now() - from) / 1000;
    await page.waitForTimeout(6000); return { seconds, ...await page.evaluate(async () => { const own = germanyTravelTimes; return { places: own.state.places.length, mark: own.pictureMark(), passes: asked.listRegion || 0, unpacked: asked.unpackSums || 0, stored: await own.regionMap.usageOfKept(), lists: own.state.ownLists.map((list) => list.name), failure: own.regionMap.state.failure, zoom: own.map.getZoom() }; }) }; };
  try {
    // The page keeps the middle of a place's tile and fits its view to the places at every start: begun with the middles, every visit has the same view.
    const rounding = await visitor(places), sample = await open(rounding); await sample.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady() && germanyTravelTimes.countedPlaces() > 0, null, { timeout: 120000 });
    const rounded = await sample.evaluate(() => germanyTravelTimes.state.places.map(({ identifierText, name, weight, tile }) => ({ identifierText, name, weight, point: [...germanyTravelTimes.tiles.point(tile)] }))); await rounding.close();
    const context = await visitor(rounded), first = await open(context), second = await open(context), [one, other] = await Promise.all([settled(first), settled(second)]);
    check("both tabs work the same list out at once: the same picture, stored once", one.mark === other.mark && one.places === places.length && one.stored.lists === 1 && !one.failure && !other.failure, { one, other });
    await first.reload(); const again = await settled(first);
    check("one tab is loaded again: from the storage, the same picture", again.passes === 0 && again.unpacked > 0 && again.mark === one.mark, again);
    // One tab takes a place out; the other one keeps its places and its picture.
    const inner = await second.evaluate(() => { const points = germanyTravelTimes.state.places.map((place) => [...germanyTravelTimes.tiles.point(place.tile)]), ends = [0, 1].flatMap((at) => [Math.min, Math.max].map((most) => points.map((point) => point[at]).indexOf(most(...points.map((point) => point[at])))));
      const at = points.findIndex((point, number) => !ends.includes(number)); document.querySelectorAll("#placesList .placeRow button[title=Remove]")[at].click(); return at; }); await second.waitForTimeout(300); const shorter = await settled(second), stays = await settled(first);
    check("one tab takes a place out: the other one stays as it is, both lists are stored", shorter.places === places.length - 1 && shorter.mark !== one.mark && stays.places === places.length && stays.mark === one.mark && shorter.stored.lists === 2, { inner, shorter, stays });
    await second.reload(); const back = await settled(second);
    check("the changed tab is loaded again: from the storage, the same picture", back.places === places.length - 1 && back.passes === 0 && back.unpacked > 0 && back.mark === shorter.mark, back);
    // In an empty browser, worked out anew, with the places as the changed tab has them.
    const left = await second.evaluate((key) => JSON.parse(localStorage.getItem(key)).places, key), fresh = await settled(await open(await visitor(left)));
    check("worked out anew in an empty browser: the same picture", fresh.passes > 0 && fresh.mark === back.mark, fresh);
    // Everything kept is deleted in one tab while the other one is open.
    await first.evaluate(() => germanyTravelTimes.regionMap.clearKept()); const cleared = await settled(second); await second.reload(); const after = await settled(second);
    check("one tab deletes what is kept: nothing is left, the other one still finishes", cleared.stored.count === 0 && after.mark === back.mark && !after.failure, { stored: cleared.stored, after });
    check("no error in the page", !errors.length, errors);
  } finally { await browser.close(); server.kill(); }
  console.log(failed ? `FAILED: ${failed} of ${count}` : `PASSED: ${count} checks`); process.exit(failed ? 1 : 0);
})().catch((error) => { console.error("STOPPED", error); process.exit(1); });
