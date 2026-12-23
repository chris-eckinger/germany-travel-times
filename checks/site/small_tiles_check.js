// A country without a place gets its small tiles when the visitor zooms in or adds a place, while the page runs.
//     SITE_FOLDER=<site with countries> node checks/site/small_tiles_check.js [denmark]      without a word: Luxembourg is looked at
// Asked: large tiles at first; the picture stays, never empty and never old and new values side by side, until the small tiles have
// theirs; then exactly the values of a page that starts with the small tiles; no calculation twice, also after a reload.
const path = require("node:path"), { chromium } = require("playwright");
const siteFolder = process.env.SITE_FOLDER || path.resolve(__dirname, "..", "..", "site"), { address, serve } = require("./serve.js");
// The country looked at (NEAR: a place in Germany, there: the middle of the view, box: the points looked at), next to the Netherlands
const LOOKED_AT = process.argv[2] === "denmark" ? { key: "denmark", near: [54.7741, 9.4363, "Flensburg"], there: [55.4030, 10.3870], box: [10.31, 55.35, 10.46, 55.45], border: [54.85, 9.36] }
  : { key: "luxembourg", near: [49.7567, 6.6518, "Trier Hbf"], there: [49.6000, 6.1343], box: [6.05, 49.55, 6.20, 49.68], border: [49.7, 6.4] };
const NEAR = LOOKED_AT.near, THERE = LOOKED_AT.there, ARNHEM = [51.9849, 5.9012], KEYS = [LOOKED_AT.key, "netherlands"];
const sizes = (own, netherlands) => (LOOKED_AT.key === "denmark" ? `netherlands:${netherlands} denmark:${own}` : `luxembourg:${own} netherlands:${netherlands}`);      // in the order of countries.json
const startedAt = Date.now(), outcomes = [];
const check = (name, passed, detail) => { outcomes.push(Boolean(passed)); console.log(((Date.now() - startedAt) / 1000).toFixed(0).padStart(4) + " s" + (passed ? "  ok      " : "  FAILED  ") + name + (detail === undefined ? "" : ": " + detail)); };
const ready = (page) => page.waitForFunction(() => globalThis.germanyTravelTimes && !document.getElementById("countriesSection").hidden, null, { timeout: 180000 });
const complete = (page) => page.waitForFunction(() => germanyTravelTimes.isComplete() && !germanyTravelTimes.isRefining() && !germanyTravelTimes.calculations.state.running, null, { timeout: 600000, polling: 100 });
const lookAt = (page, [latitude, longitude], zoom) => page.evaluate(([at, along, level]) => germanyTravelTimes.map.jumpTo({ center: [along, at], zoom: level }), [latitude, longitude, zoom]);
const clickMiddle = async (page) => { await page.waitForTimeout(700); const box = await (await page.$("#map")).boundingBox(); await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2); await page.waitForSelector("#selectionCard:not([hidden])", { timeout: 10000 }); await page.click("#addPlaceButton"); };
const asked = (page) => page.evaluate(() => globalThis.calculationsAsked);
const partsOf = (page) => page.evaluate(() => germanyTravelTimes.countries().parts.map((part) => part.key + ":" + (part.isFine ? "small" : "large")).join(" "));
const tilePoint = ([latitude, longitude]) => [Math.round(latitude * 1e7), Math.round(longitude * 1e7)];
const withKept = async (browser, places, lists, countries, more = {}) => {
  const context = await browser.newContext({ viewport: { width: 1366, height: 800 } });
  await context.addInitScript(([kept, keys]) => {
    if (location.protocol === "about:") return;                             // the empty page between two steps has no storage
    if (!localStorage.getItem("germany-travel-times-v1")) { localStorage.setItem("germany-travel-times-v1", JSON.stringify(kept)); localStorage.setItem("germany-travel-times-v1-countries", JSON.stringify(keys)); }
    globalThis.calculationsAsked = 0;
    const post = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (message, ...rest) { if (message && message.type === "calculate") globalThis.calculationsAsked++; return post.call(this, message, ...rest); };
  }, [{ places, lists, ...more }, countries]);
  return context;
};
(async () => {
  const server = await serve(siteFolder);
  const browser = await chromium.launch();
  try {
    const place = (point) => ({ identifierText: "", name: point[2] || "Place", weight: 1, point: tilePoint(point) });
    const context = await withKept(browser, [place(NEAR)], [], KEYS), page = await context.newPage(), errors = [];
    page.on("pageerror", (error) => errors.push(error.message)); page.on("dialog", (dialog) => dialog.accept());
    await page.goto(address); await ready(page); await lookAt(page, [50.5, 8], 6); await complete(page);
    check("no place abroad: both countries have their large tiles", await partsOf(page) === sizes("large", "large"), await partsOf(page));
    const askedAtFirst = await asked(page), countAtFirst = await page.evaluate(() => germanyTravelTimes.tiles.count);

    // Zooming in, while every painted moment is looked at
    await page.evaluate(([west, south, east, north]) => {
      const points = []; for (let row = 0; row < 12; row++) for (let column = 0; column < 12; column++) points.push([south + (north - south) * row / 11, west + (east - west) * column / 11]);
      globalThis.seen = [];
      // Drawn by the graphics processor, borders between tiles can move by a part of a pixel when the tiles are swapped. So two pictures
      // count as different when a pixel inside a tile (all pixels up to two away alike, in both pictures) has another colour.
      // On the canvas every pixel counts.
      globalThis.otherColours = (first, second) => {
        if (first.width !== second.width || first.height !== second.height) return true;
        const a = new Uint32Array(first.data.buffer), b = new Uint32Array(second.data.buffer), width = first.width;
        if (germanyTravelTimes.drawsBy() === "canvas") return a.some((pixel, at) => pixel !== b[at]);
        const isInside = (pixels, at) => { for (let down = -2; down <= 2; down++) for (let across = -2; across <= 2; across++) if (pixels[at + down * width + across] !== pixels[at]) return false; return true; };
        for (let at = 2 * width + 2; at < a.length - 2 * width - 2; at++) if (a[at] !== b[at] && isInside(a, at) && isInside(b, at)) return true;
        return false;
      };
      const look = () => { const values = points.map(([latitude, longitude]) => { const tile = germanyTravelTimes.tileAt(latitude, longitude); return tile < 0 ? "outside" : germanyTravelTimes.valueOfTile(tile); }), text = values.join(); if (!seen.length || seen[seen.length - 1].text !== text) seen.push({ text, empty: values.filter((value) => value === null || Number.isNaN(value)).length, count: germanyTravelTimes.tiles.count, at: performance.now() }); { const mark = germanyTravelTimes.pictureMark(); if (!globalThis.pictures) globalThis.pictures = []; if (mark !== globalThis.lastMark) { globalThis.lastMark = mark; const now = germanyTravelTimes.shownPicture(); if (!globalThis.lastPicture || otherColours(lastPicture, now)) { pictures.push(mark); globalThis.lastPicture = now; } } } globalThis.leastPainted = Math.min(globalThis.leastPainted ?? 1, germanyTravelTimes.paintedShare()); globalThis.looking = requestAnimationFrame(look); };
      globalThis.startLooking = look;
    }, LOOKED_AT.box);
    await lookAt(page, THERE, 11.5);
    const before = Date.now();
    await page.evaluate(() => startLooking());
    await page.waitForFunction((key) => germanyTravelTimes.countries().parts.find((part) => part.key === key).isFine, LOOKED_AT.key, { timeout: 60000 }); const swapped = (Date.now() - before) / 1000;
    await page.screenshot({ path: path.join(__dirname, "screenshots", "small-tiles-waiting.png") });
    await complete(page); const done = (Date.now() - before) / 1000; await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(__dirname, "screenshots", "small-tiles-done.png") });
    const seen = await page.evaluate(() => { cancelAnimationFrame(looking); return { steps: globalThis.seen.map(({ text, ...rest }) => rest), leastPainted, pictures }; });
    check("zoomed into the country: it has its small tiles, the Netherlands keep their large ones", await partsOf(page) === sizes("small", "large"), `tiles after ${swapped.toFixed(1)} s, their own values after ${done.toFixed(1)} s, ${countAtFirst.toLocaleString("en")} -> ${(await page.evaluate(() => germanyTravelTimes.tiles.count)).toLocaleString("en")} tiles`);
    check("the picture changed once: no tile gets another colour until the small tiles have their values", seen.pictures.length === 2 && seen.pictures[0] !== seen.pictures[1], seen.pictures.join(" "));
    // Two steps at most: at the change of tiles a point near the edge of a large tile can fall into a small one of the neighbour.
    check("the values in view were never missing and changed together", seen.steps.length <= 3 && seen.steps.every((step) => step.empty === seen.steps[0].empty), JSON.stringify(seen.steps));
    check("the picture was never empty", seen.leastPainted > 0.3, "least painted share " + seen.leastPainted.toFixed(2));
    const askedForSmall = await asked(page) - askedAtFirst;
    check("one calculation for one place", askedForSmall === 1, askedForSmall);
    await lookAt(page, [50.5, 8], 6); await page.waitForTimeout(1500); await lookAt(page, THERE, 11.5); await page.waitForTimeout(2500); await complete(page);
    check("zooming out and in again calculates nothing", await asked(page) === askedAtFirst + 1);
    const values = await page.evaluate(() => Array.from(germanyTravelTimes.allValues(), (value) => (Number.isNaN(value) ? -1 : value)));

    // One page at a time, for the memory: this one is left while the other is open.
    await page.waitForFunction(() => germanyTravelTimes.allKept(), null, { timeout: 180000, polling: 250 }); await page.waitForTimeout(1500); await page.goto("about:blank");
    // The reference: a page that has Luxembourg's small tiles from the start, because a list of the visitor's own has a place there
    const other = await withKept(browser, [place(NEAR)], [{ name: "Own", places: [place(THERE), place(NEAR)] }], KEYS), reference = await other.newPage();
    await reference.goto(address); await ready(reference); await lookAt(reference, [50.5, 8], 6); await complete(reference);
    check("a list with a place there: small tiles from the start", await partsOf(reference) === sizes("small", "large"));
    const wanted = await reference.evaluate(() => Array.from(germanyTravelTimes.allValues(), (value) => (Number.isNaN(value) ? -1 : value)));
    let largest = 0; for (let tile = 0; tile < wanted.length; tile++) largest = Math.max(largest, Math.abs(wanted[tile] - values[tile]));
    check("all values are those of that page", wanted.length === values.length && largest < 0.001, `${wanted.length.toLocaleString("en")} tiles, largest difference ${largest}`);
    await other.close();

    // A reload: what is kept is used, for the large and the small tiles
    await page.goto(address); await ready(page); await lookAt(page, [50.5, 8], 6); await complete(page);
    check("after a reload the large tiles again, from what is kept", await partsOf(page) === sizes("large", "large") && await asked(page) === 0, await asked(page));
    await lookAt(page, THERE, 11.5); await page.waitForFunction((key) => germanyTravelTimes.countries().parts.find((part) => part.key === key).isFine, LOOKED_AT.key, { timeout: 60000 }); await complete(page);
    const again = await page.evaluate(() => Array.from(germanyTravelTimes.allValues(), (value) => (Number.isNaN(value) ? -1 : value)));
    let off = 0; for (let tile = 0; tile < again.length; tile++) off = Math.max(off, Math.abs(again[tile] - values[tile]));
    check("zoomed in after the reload: the kept values of the small tiles, nothing calculated", again.length === values.length && await asked(page) === 0, `calculations ${await asked(page)}, largest difference ${off.toFixed(2)} min (kept results are rounded)`);

    // A place in a country with large tiles, added from far away
    await lookAt(page, ARNHEM, 7.5); await clickMiddle(page);
    await page.waitForFunction(() => germanyTravelTimes.state.places.length === 2, null, { timeout: 60000 }); await complete(page);
    const added = await page.evaluate(() => { const { places } = germanyTravelTimes.state, { tiles } = germanyTravelTimes; return { size: (tiles.high[places[1].tile] >>> 20) & 15, fits: places.every((one) => one.identifierText === tiles.high[one.tile].toString(16) + tiles.low[one.tile].toString(16).padStart(8, "0")), counted: germanyTravelTimes.countedPlaces() }; });
    check("a place added there is a small tile, and both places count", await partsOf(page) === sizes("small", "small") && added.size === 9 && added.fits && added.counted === 2, JSON.stringify(added));

    await page.goto("about:blank");
    // What the visitor does while the small tiles wait for their values: another direction, one more place, another weight; and two places from the start
    const KOBLENZ = [50.3509, 7.5890, "Koblenz Hbf"], two = [place(NEAR), place(KOBLENZ)], own = [{ name: "Own", places: [place(THERE), place(NEAR)] }];
    const busy = await withKept(browser, two, [], KEYS), hurried = await busy.newPage();
    hurried.on("pageerror", (error) => errors.push(error.message)); hurried.on("dialog", (dialog) => dialog.accept());
    await hurried.goto(address); await ready(hurried); await lookAt(hurried, [50.5, 8], 6); await complete(hurried); await lookAt(hurried, THERE, 11.5);
    await hurried.waitForFunction((key) => germanyTravelTimes.countries().parts.find((part) => part.key === key).isFine, LOOKED_AT.key, { timeout: 60000, polling: 50 });
    const wasWaiting = await hurried.evaluate(() => { const waited = germanyTravelTimes.isRefining(); document.querySelector("#directionSwitch button[data-value=to]").click(); return waited; });
    await hurried.waitForTimeout(1200); await lookAt(hurried, [50.0, 8.2589], 12); await clickMiddle(hurried);
    await hurried.waitForTimeout(500); await hurried.evaluate(() => { const box = document.querySelectorAll("#placesList input[type=number]")[0]; if (box) { box.value = "3"; box.dispatchEvent(new Event("input")); box.dispatchEvent(new Event("change")); } });
    await complete(hurried);
    const state = await hurried.evaluate(() => ({ places: germanyTravelTimes.state.places.map(({ name, weight, tile }) => ({ name, weight, point: [germanyTravelTimes.tiles.latitudeE7[tile], germanyTravelTimes.tiles.longitudeE7[tile]], identifierText: "" })), direction: germanyTravelTimes.state.direction }));
    const valuesAndPicture = async (from) => {
      const values = await from.evaluate(() => Array.from(germanyTravelTimes.allValues(), (value) => (Number.isNaN(value) ? -1 : value)));
      await from.evaluate(() => document.querySelector("#selectionClose").click()); await lookAt(from, LOOKED_AT.border, 11.5); await from.waitForTimeout(1500);
      return { values, picture: await from.evaluate(() => germanyTravelTimes.pictureMark()) };
    }, largestDifference = (first, second) => { let most = first.length === second.length ? 0 : Infinity; for (let tile = 0; tile < first.length; tile++) most = Math.max(most, Math.abs(first[tile] - second[tile])); return most; };
    const ofHurried = await valuesAndPicture(hurried); await busy.close();
    const calm = await withKept(browser, state.places, own, KEYS, { direction: "to" }), rested = await calm.newPage();
    await rested.goto(address); await ready(rested); await complete(rested);
    const ofRested = await valuesAndPicture(rested), most = largestDifference(ofHurried.values, ofRested.values);
    check("another direction, a third place and a weight while the small tiles waited: the values of a page that starts so", wasWaiting && state.places.length === 3 && state.places[0].weight === 3 && state.direction === "to" && most < 0.01, `was waiting ${wasWaiting}, ${state.places.length} places, first weight ${state.places[0].weight}, largest difference ${most}`);
    check("and the same picture at the border", ofHurried.picture === ofRested.picture, ofHurried.picture + " " + ofRested.picture);
    await calm.close();
    check("no script errors", errors.length === 0, errors.join(" | ") || undefined);
  } catch (error) { check("the run", false, error.message); } finally { await browser.close(); server.kill(); }
  console.log(outcomes.every(Boolean) ? `PASSED, ${outcomes.length} checks` : `FAILED, ${outcomes.filter((passed) => !passed).length} of ${outcomes.length}`);
  process.exit(outcomes.every(Boolean) ? 0 : 1);
})();
