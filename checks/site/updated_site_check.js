// The site is updated while the page is open: the files this page asks for are gone. It has to say so and offer to load afresh, and keep
// that apart from a file that is only missing and from a connection that fails.
//     node checks/site/updated_site_check.js <site folder>
const playwright = require("playwright"), { serve, address } = require("./serve.js"), folder = process.argv[2];
if (!folder) { console.log("The folder of the site is missing"); process.exit(2); }
let failed = 0, count = 0;
const check = (name, passed, detail) => { count++; if (!passed) failed++; console.log(`${passed ? "ok     " : "FAILED "} ${name}${detail === undefined ? "" : ": " + JSON.stringify(detail)}`); };
const UPDATED = "This map has been updated. Reload the page. Reload", MISSING = "Some data could not be loaded. Try again", tileFiles = /\/(regions-?[^/]*|tiles)\/[abc]-/, timetables = /\/data\/regions-/;
const otherMark = (text) => text.replace(/("mark": ?")[^"]*/, "$1another"), otherStations = (text) => { const manifest = JSON.parse(text); manifest.stations.file.file += "x"; return JSON.stringify(manifest); };
const CASES = [
  { name: "the tiles are new, their folder is gone", files: tileFiles, gone: /\/regions-?[^/]*\/index\.json/, expected: UPDATED },
  { name: "the tiles are new in the same folder", files: tileFiles, changed: [/\/regions-?[^/]*\/index\.json/, otherMark], expected: UPDATED },
  { name: "the timetables are new", files: timetables, changed: [/\/manifest\.json/, otherStations], expected: UPDATED },
  { name: "the program is new", files: tileFiles, stamps: ["aaaa", "bbbb"], expected: UPDATED },
  { name: "a file is missing in a site with stamps, nothing is new", files: tileFiles, stamps: ["aaaa", "aaaa"], expected: MISSING },
  { name: "a file is missing, nothing is new", files: tileFiles, expected: MISSING },
  { name: "the connection fails", files: tileFiles, isOffline: true, expected: MISSING }];
(async () => {
  const server = await serve(folder), browser = await playwright.chromium.launch();
  for (const { name, files, gone, changed, isOffline, stamps, expected } of CASES) {
    const page = await (await browser.newContext({ viewport: { width: 1200, height: 800 } })).newPage(), errors = []; let isUpdated = false, loads = 0;
    page.on("load", () => loads++); page.on("pageerror", (error) => errors.push(error.message));
    await page.route((url) => url.href.startsWith(address), async (route) => {
      const { pathname } = new URL(route.request().url());
      // The marks package_site.py puts behind the names of the program files.
      if (stamps && pathname === "/") { const response = await route.fetch(); return route.fulfill({ response, body: (await response.text()).replace(/main\.js(\?v=\w+)?"/, `main.js?v=${stamps[Number(isUpdated)]}"`) }); }
      if (!isUpdated) return route.continue();
      if (files.test(pathname)) return isOffline ? route.abort() : route.fulfill({ status: 404 });
      if (gone && gone.test(pathname)) return route.fulfill({ status: 404 });
      if (changed && changed[0].test(pathname)) { const response = await route.fetch(); return route.fulfill({ response, body: changed[1](await response.text()) }); }
      return route.continue();
    });
    const isWhole = () => page.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady() && germanyTravelTimes.isComplete() && !germanyTravelTimes.regionMap.state.failure, null, { timeout: 120000 }).then(() => true, () => false);
    await page.goto(address); await isWhole(); isUpdated = true;
    await page.evaluate(() => { const middle = { lng: 13.369, lat: 52.525 }; germanyTravelTimes.map.fire("click", { lngLat: middle, point: germanyTravelTimes.map.project(middle), originalEvent: new MouseEvent("click") }); });
    await page.waitForFunction(() => !document.getElementById("addPlaceButton").disabled); await page.evaluate(() => { document.getElementById("addPlaceButton").click(); germanyTravelTimes.map.jumpTo({ center: [2.35, 48.85], zoom: 9 }); });
    await page.waitForSelector("#tryAgain", { timeout: 120000 }).catch(() => {}); await page.waitForTimeout(3000);
    const texts = await page.evaluate(() => ["startNote", "failureNote"].map((id) => document.getElementById(id).textContent)); check(name + ": what it says", texts.every((text) => text === expected), texts);
    if (expected === UPDATED) { isUpdated = false; await page.click("#tryAgain"); await page.waitForTimeout(1500); check(name + ": loaded afresh, the place is still there", await isWhole() && loads === 2 && await page.evaluate(() => germanyTravelTimes.countedPlaces()) === 1); }
    check(name + ": no errors", !errors.length, errors); await page.context().close();
  }
  await browser.close(); server.kill();
  console.log(`${failed ? "FAILED" : "PASSED"}: ${count} checks`); process.exit(failed ? 1 : 0);
})().catch((error) => { console.log("FAILED", String(error.stack || error).slice(0, 600)); process.exit(1); });
