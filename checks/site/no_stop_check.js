// A tile from which no stop can be walked to says so, instead of "more than 24 h"; a tile with a stop and a tile close to the place, reached on foot, show their times.
//     node checks/site/no_stop_check.js <folder with the packed page, vendor/ in it> [phone|laptop]
const { chromium } = require("playwright"), fs = require("fs"), path = require("path"), { address, serve } = require("./serve.js"), [folder, size = "laptop"] = process.argv.slice(2); let failed = 0;
const SENTENCE = "No stop within reach on foot.", check = (name, passed, detail) => { if (!passed) failed++; console.log((passed ? "ok      " : "FAILED  ") + name + ": " + JSON.stringify(detail)); };
(async () => {
  await serve(path.resolve(folder)); const key = /storageKey: "([^"]+)"/.exec(fs.readFileSync(path.join(folder, "settings.js"), "utf8"))[1], browser = await chromium.launch();
  const page = await (await browser.newContext(size === "phone" ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1366, height: 768 } })).newPage(), errors = []; page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(address + "lists.json"); await page.evaluate((key) => localStorage.setItem(key, JSON.stringify({ places: [{ identifierText: "", name: "Kiruna", weight: 1, point: [678557000, 202253000] }] })), key); await page.goto(address);
  const settled = () => page.waitForFunction(() => { const g = globalThis.germanyTravelTimes; return g && g.regionMap && (g.regionMap.state.failure || g.isReady() && g.isComplete() && g.countedPlaces() === 1 && !g.regionMap.searchesLeft()); }, null, { timeout: 120000 });
  await settled();
  // Goes there, taps the tile in the middle of the map and reads the card.
  const cardAt = async (latitude, longitude) => {
    await page.evaluate(() => { const close = document.getElementById("selectionClose"); if (close.offsetParent) close.click(); }); await page.waitForTimeout(300);      // on a phone the open card can lie over the next spot
    await page.evaluate(([latitude, longitude]) => { germanyTravelTimes.map.jumpTo({ center: [longitude, latitude], zoom: 11 }); }, [latitude, longitude]); await page.waitForTimeout(600); await settled(); await page.waitForTimeout(600);
    const spot = await page.evaluate(([latitude, longitude]) => { const { left, top } = document.getElementById("map").getBoundingClientRect(), { x, y } = germanyTravelTimes.map.project([longitude, latitude]); return [left + x, top + y]; }, [latitude, longitude]);
    if (size === "phone") await page.touchscreen.tap(...spot); else await page.mouse.click(...spot); await page.waitForTimeout(1500); await settled(); await page.waitForTimeout(700);
    await page.evaluate(() => { const more = document.getElementById("moreButton"); if (more && !more.hidden && more.textContent === "More") more.click(); }); await page.waitForTimeout(300);
    return page.evaluate(([latitude, longitude]) => { const g = germanyTravelTimes, tile = g.tileAtPoint(latitude, longitude), value = g.valueOfTile(tile); return { isTile: tile >= 0 && g.state.selection && g.state.selection.tile === tile, hasNoStop: tile >= 0 && g.tiles.hasNoStop(tile), minutes: value === null ? null : Number.isNaN(value) ? "none" : Math.round(value), parts: document.querySelectorAll(".daypartTime").length, text: document.body.innerText.replace(/\s+/g, " ") }; }, [latitude, longitude]);
  };
  const about = ({ text, ...rest }) => ({ ...rest, says: text.includes(SENTENCE) });
  const none = about(await cardAt(67.41, 18.00)); check("no stop on foot: the sentence, no times", none.isTile && none.hasNoStop && none.minutes === "none" && none.says && !none.parts, none);
  const town = about(await cardAt(67.8557, 20.2253)); check("at the place itself: times, no sentence", town.isTile && !town.hasNoStop && !town.says && town.minutes >= 0 && town.minutes !== "none", town);
  const far = about(await cardAt(68.3495, 18.8313)); check("a village with a stop: times, no sentence", far.isTile && !far.says && typeof far.minutes === "number" && far.parts > 1, far);
  check("no errors", !errors.length, errors); console.log(failed ? failed + " FAILED" : "PASSED"); process.exit(failed ? 1 : 0);
})().catch((error) => { console.log("FAILED  " + error.message); process.exit(1); });
