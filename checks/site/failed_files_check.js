// What a visitor of the page by regions sees when files do not arrive, and whether "Try again" then finishes the work.
//     node checks/site/failed_files_check.js <site folder>
// The files are refused in the browser. Each failure has to be told in plain words, without file names or technical text.
const playwright = require("playwright"), { serve, address } = require("./serve.js"), folder = process.argv[2];
if (!folder) { console.log("The folder of the site is missing"); process.exit(2); }
let failed = 0, count = 0;
const check = (name, passed, detail) => { count++; if (!passed) failed++; console.log(`${passed ? "ok     " : "FAILED "} ${name}${detail === undefined ? "" : ": " + JSON.stringify(detail)}`); };
// atStart: missing from the beginning; twice: still missing at the first "Try again", after which the page loads itself afresh.
const CASES = [
  { name: "timetables", files: /\/data\/regions-/ }, { name: "tiles", files: /\/(regions-[^/]*|tiles)\/[abc]-/ }, { name: "tiles, twice", files: /\/(regions-[^/]*|tiles)\/[abc]-/, twice: true },
  { name: "calculation program", files: /\/tiles[^/]*\.wasm/, atStart: true }, { name: "first file of the page", files: /\/manifest\.json/, atStart: true }];
(async () => {
  const server = await serve(folder), browser = await playwright.chromium.launch();
  for (const { name, files, atStart, twice } of CASES) {
    const page = await (await browser.newContext({ viewport: { width: 1200, height: 800 } })).newPage(); let isBroken = Boolean(atStart), loads = 0;
    page.on("load", () => loads++);
    await page.route((url) => url.href.startsWith(address) && files.test(url.pathname), (route) => (isBroken ? route.abort() : route.continue()));
    const isWhole = () => page.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady() && germanyTravelTimes.isComplete() && !germanyTravelTimes.regionMap.state.failure && !document.getElementById("tryAgain"), null, { timeout: 120000 }).then(() => true, () => false);
    await page.goto(address);
    if (!atStart) {
      await isWhole(); isBroken = true;
      await page.evaluate(() => { const middle = { lng: 13.369, lat: 52.525 }; germanyTravelTimes.map.fire("click", { lngLat: middle, point: germanyTravelTimes.map.project(middle), originalEvent: new MouseEvent("click") }); });
      await page.waitForFunction(() => !document.getElementById("addPlaceButton").disabled); await page.evaluate(() => { document.getElementById("addPlaceButton").click(); germanyTravelTimes.map.jumpTo({ center: [2.35, 48.85], zoom: 9 }); });
    }
    const fails = () => page.waitForSelector("#tryAgain", { timeout: 120000 }).then(() => true, () => false);
    const isTold = await fails(), texts = isTold ? await page.evaluate(() => ["startNote", "failureNote", "statusLine"].map((id) => document.getElementById(id)).filter((one) => !one.hidden).map((one) => one.textContent)) : [];
    check(name + ": told in plain words", isTold && texts.every((text) => /^[A-Z][a-z ]+\.?( Try again)?$/.test(text)), texts);
    if (twice) { await page.click("#tryAgain"); await page.waitForTimeout(1500); await fails(); }
    isBroken = false; await page.click("#tryAgain").catch(() => {}); await page.waitForTimeout(1500);
    check(name + ": “Try again” finishes", await isWhole() && (atStart || await page.evaluate(() => germanyTravelTimes.countedPlaces()) === 1), { loads });
    await page.context().close();
  }
  await browser.close(); server.kill();
  console.log(`${failed ? "FAILED" : "PASSED"}: ${count} checks`); process.exit(failed ? 1 : 0);
})().catch((error) => { console.log("FAILED", String(error.stack || error).slice(0, 600)); process.exit(1); });
