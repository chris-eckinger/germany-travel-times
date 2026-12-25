// On opening, every kept place is in view, not under the colours or the settings; a visitor who has moved the map keeps their view.
//     node checks/site/opens_in_view_check.js <site folder> <page, such as trial/>
const { chromium } = require("playwright"), { address, serve } = require("./serve.js"), [, , site, start = ""] = process.argv;
const AT = { Mainz: [50.0012, 8.2588], Kassel: [51.3127, 9.4797], "Göttingen": [51.5367, 9.9259], Leipzig: [51.3397, 12.3731], Hanover: [52.3759, 9.732], Hamburg: [53.5528, 10.0067], Munich: [48.1402, 11.56] };
let failed = 0; const check = (what, isGood, detail) => { if (!isGood) failed++; console.log((isGood ? "ok      " : "FAILED  ") + what + "  (" + detail + ")"); };
(async () => {
  const server = await serve(site), browser = await chromium.launch();
  for (const [width, height] of [[320, 568], [390, 844], [1366, 768]]) for (const names of [["Mainz", "Kassel", "Göttingen"], ["Kassel", "Leipzig", "Hanover"], ["Hamburg", "Munich"]]) for (const isTouched of names.length === 2 ? [false, "by hand", "by the page"] : [false]) {
    const context = await browser.newContext({ viewport: { width, height }, ...(width < 600 ? { isMobile: true, hasTouch: true } : {}) }), tab = await context.newPage(), errors = []; tab.on("pageerror", (error) => errors.push(error.message));
    await tab.addInitScript((places) => { if (location.protocol !== "about:") for (const key of ["travel-times-trial-v1", "travel-times-v1"]) localStorage.setItem(key, JSON.stringify({ places, direction: "from", kindOfDay: "weekday" })); }, names.map((name) => ({ identifierText: "", name, weight: 1, point: AT[name].map((one) => Math.round(one * 1e7)) })));
    await tab.goto(address + start); const name = `${width}x${height}, ${names.join()}: `;
    if (isTouched) { await tab.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.map); await tab.evaluate((isByHand) => { if (isByHand) dispatchEvent(new PointerEvent("pointerdown")); germanyTravelTimes.map.jumpTo({ center: [2.35, 48.85], zoom: 7 }); }, isTouched === "by hand"); }
    await tab.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady() && germanyTravelTimes.isComplete(), null, { timeout: 120000 }); await tab.waitForTimeout(1500);
    if (isTouched) { const { lng, lat } = await tab.evaluate(() => germanyTravelTimes.map.getCenter()); check(name + "a map moved " + isTouched + " stays", Math.abs(lng - 2.35) < 0.01 && Math.abs(lat - 48.85) < 0.01, lng.toFixed(2) + " " + lat.toFixed(2)); }
    else { const hidden = await tab.evaluate((places) => places.filter(([, latitude, longitude]) => { const { map } = germanyTravelTimes, frame = map.getContainer().getBoundingClientRect(), { x, y } = map.project([longitude, latitude]), hit = document.elementFromPoint(x + frame.left, y + frame.top); return !hit || !hit.closest(".maplibregl-map") || Boolean(hit.closest("#legend")); }).map(([one]) => one), names.map((one) => [one, ...AT[one]])); check(name + "every place in view", !hidden.length, hidden.join() || "none hidden"); }
    if (errors.length) check(name + "no error", false, errors.join("; ").slice(0, 200)); await context.close();
  }
  console.log(failed ? "FAILED: " + failed : "ALL PASSED"); await browser.close(); server.kill(); process.exit(failed ? 1 : 0);
})().catch((error) => { console.log("STOPPED: " + error.message.slice(0, 300)); process.exit(1); });
