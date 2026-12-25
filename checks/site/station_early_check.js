// A main station tapped as soon as the map can be tapped, before walks and station lists are there: the title turns into the station's name by itself and stays.
//     node checks/site/station_early_check.js <folder with the packed page, vendor/ in it> [phone|laptop]
const { chromium } = require("playwright"), path = require("path"), { address, serve } = require("./serve.js"), [folder, size = "laptop"] = process.argv.slice(2);
const STATIONS = [["Berlin", 52.5251, 13.3694, "Berlin (Hauptbahnhof|Hbf)"], ["Frankfurt", 50.1069, 8.6634, "Frankfurt.*(Hauptbahnhof|Hbf)"], ["Paris Nord", 48.8809, 2.3553, "Gare du Nord"], ["Oslo", 59.9109, 10.7531, "Oslo S"]];
(async () => {
  await serve(path.resolve(folder)); const browser = await chromium.launch(); let failed = 0;
  for (const [name, latitude, longitude, words] of STATIONS) {
    const page = await (await browser.newContext(size === "phone" ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1366, height: 768 } })).newPage(), errors = []; page.on("pageerror", (error) => errors.push(error.message));
    // walks and station lists come late, as on a slow connection
    await page.route(/trainstations|cities\.json/, async (route) => { await new Promise((done) => setTimeout(done, 3000)); await route.continue(); });
    await page.goto(address); await page.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.map && germanyTravelTimes.map.loaded(), null, { timeout: 90000 });
    await page.evaluate(([latitude, longitude]) => germanyTravelTimes.map.jumpTo({ center: [longitude, latitude], zoom: 14 }), [latitude, longitude]);
    const [x, y] = await page.evaluate(([latitude, longitude]) => { const { left, top } = document.getElementById("map").getBoundingClientRect(), { x, y } = germanyTravelTimes.map.project([longitude, latitude]); return [left + x, top + y]; }, [latitude, longitude]);
    if (size === "phone") await page.touchscreen.tap(x, y); else await page.mouse.click(x, y);
    const seen = [], title = () => page.evaluate(() => (document.getElementById("selectionName") || {}).textContent || "");
    for (const began = Date.now(); Date.now() - began < 15000;) { const now = await title(); if (now && now !== seen.at(-1)) seen.push(now); await page.waitForTimeout(100); }
    const passed = new RegExp(words, "i").test(seen.at(-1) || "") && !errors.length; if (!passed) failed++; console.log((passed ? "ok      " : "FAILED  ") + name + ": " + seen.join(" -> ") + (errors.length ? " | " + errors.join() : "")); await page.context().close();
  }
  console.log(failed ? "FAILED " + failed : "PASSED"); process.exit(failed ? 1 : 0);
})().catch((error) => { console.log("FAILED  the check ran to its end: " + error.message); process.exit(1); });
