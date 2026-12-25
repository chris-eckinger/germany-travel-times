// A spot tapped before the walks of its area are there gets the name of its stop when they come, instead of keeping its coordinates as a title. The page alone does it: nothing here asks for a name.
//     node checks/site/late_name_check.js <site folder> <page> [phone|laptop]
const path = require("path"), { chromium } = require("playwright"), { address, serve } = require("./serve.js"), [site, start, size = "phone"] = process.argv.slice(2);
(async () => {
  const server = await serve(path.resolve(site)), browser = await chromium.launch(), context = await browser.newContext(size === "phone" ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1200, height: 850 } }), tab = await context.newPage(), errors = [];
  tab.on("pageerror", (error) => errors.push(error.message)); await context.route((url) => !address.includes(url.hostname), (route) => route.abort());
  await tab.goto(address + start); await tab.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady(), null, { timeout: 90000 }); await tab.evaluate(() => { const { map } = germanyTravelTimes, lngLat = { lng: 13.3695, lat: 52.525 }; map.fire("click", { lngLat, point: map.project(lngLat), originalEvent: new MouseEvent("click") }); }); const title = () => tab.evaluate(() => (document.getElementById("selectionName") || {}).textContent || ""), seen = [];
  for (const began = Date.now(); Date.now() - began < 90000 && !/^Near /.test(seen.at(-1) || "");) { const now = await title(); if (now && now !== seen.at(-1)) seen.push(now); await tab.waitForTimeout(200); }
  const isRight = /^Near .*Berlin/.test(seen.at(-1) || "") && !errors.length; console.log((isRight ? "PASSED" : "FAILED") + ": " + seen.join(" -> ") + (errors.length ? " | " + errors.join() : ""));
  await browser.close(); server.kill(); process.exit(isRight ? 0 : 1);
})().catch((error) => { console.log("STOPPED: " + error.message.slice(0, 300)); process.exit(1); });
