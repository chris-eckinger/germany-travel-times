// A data file of an additional set that fails while the page works: only the set drops out, the rest is calculated, and the page says so.
//     node checks/site/set_failure_check.js <packed page of pack_trial.py, its folder above> <folder of the page in it> [laptop|phone]
// Every kind of file, with a place in Paris and one in Berlin. Then "Try again" with the file back, and the case that the site no longer answers: then the page must not load itself again.
const { chromium, devices } = require("playwright"), { address, serve } = require("./serve.js");
const [root, folder, size = "laptop"] = process.argv.slice(2);
(async () => {
  const server = await serve(root), browser = await chromium.launch(); let passed = true;
  const check = (name, isRight, facts) => { if (!isRight) passed = false; console.log((isRight ? "ok      " : "FAILED  ") + name + ": " + JSON.stringify(facts)); };
  const cases = [["walks at large tiles", /set-paris-lyon-a\./], ["walks at small tiles", /set-paris-lyon-83/], ["order of the stops", /set-paris-lyon-order/], ["timetable", /regions-set-paris-lyon-0/], ["regions of the stops", /regions-set-paris-lyon-stations/], ["names of the stops", /countries\/set-paris-lyon-stations\./], ["the whole site", /set-paris-lyon|manifest\.json/]];
  for (const [place, center] of [["Paris", [2.347, 48.8586]], ["Berlin", [13.369, 52.525]]]) for (const [name, file] of cases) {
    if (place === "Berlin" && name !== "order of the stops" && name !== "timetable") continue;
    const context = await browser.newContext(size === "phone" ? devices["Pixel 7"] : { viewport: { width: 1300, height: 850 } }), page = await context.newPage(); let isBroken = name !== "the whole site", isBack = false, loads = 0; const errors = [];
    page.on("pageerror", (error) => errors.push(error.message)); page.on("load", () => loads++);
    await context.route((url) => url.href.startsWith(address) && file.test(url.pathname), async (route) => {
      // The page loads ahead: what it needs last is held back until the site is cut off, or it would have everything by then.
      if (name === "the whole site" && loads < 2 && !isBroken && !isBack && /walks-france|regions-set-paris-lyon-0/.test(route.request().url())) while (!isBroken) await new Promise((resolve) => setTimeout(resolve, 50));
      return isBroken ? (name === "the whole site" ? route.abort() : route.fulfill({ status: 404, body: "" })) : route.continue();
    });
    const ready = () => page.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.regionMap, null, { timeout: 60000 });
    const finished = async (seconds, wanted) => { for (const end = Date.now() + 1000 * seconds; Date.now() < end; await page.waitForTimeout(250)) { const now = await look().catch(() => null); if (now && wanted(now)) return now; } return look().catch((error) => ({ error: error.message })); };
    const look = () => page.evaluate(() => { const { regionMap, map, state, countries } = germanyTravelTimes, center = map.getCenter(); return { isDone: regionMap.state.isDone && regionMap.isComplete() && regionMap.state.finished.length > 0, failure: regionMap.state.failure.slice(0, 60), sets: countries().sets.map((set) => set.key).join(), places: state.places.length, note: document.querySelector("#startNote").hidden ? "" : document.querySelector("#startNote").textContent, center: [center.lng, center.lat, map.getZoom()].map((one) => Number(one.toFixed(3))) }; });
    await page.goto(address + folder + "/"); await ready(); await page.evaluate((view) => germanyTravelTimes.map.jumpTo(view), { center, zoom: 9.5 }); await page.waitForTimeout(2500);
    const before = await look(); if (name === "the whole site") isBroken = true;
    const box = await page.locator(".maplibregl-canvas").first().boundingBox(); await page.mouse.click(box.x + box.width * 0.6, box.y + box.height * 0.45); await page.waitForTimeout(1000);
    const start = Date.now(); await page.locator("#addPlaceButton").click();
    if (name === "the whole site") {
      const now = await finished(90, (one) => one.failure && one.note); check("a file of the set fails and the site does not answer: the page stays and says so", loads === 1 && now.note.length > 20 && now.places === 1, { loads, ...now }); isBroken = false; isBack = true; await page.locator("#tryAgain").click(); const later = await finished(60, (one) => one.isDone); check("        Try again with the site back: finished, with the set", later.isDone && !later.failure && later.sets === "paris-lyon", later); await context.close(); continue;
    }
    if (name === "names of the stops") { const now = await finished(60, (one) => one.isDone); await page.waitForTimeout(3000); check("Paris, names of the stops: only names, so the set stays and is calculated", now.isDone && now.sets === "paris-lyon" && loads === 1 && !now.failure && !errors.length, { loads, sets: now.sets, errors }); await context.close(); continue; }
    const now = await finished(60, (one) => one.isDone && loads > 1), sameView = now.center && now.center.every((one, at) => Math.abs(one - before.center[at]) < 0.02);
    check(`${place}, ${name}: goes on without the set`, now.isDone && !now.failure && now.sets === "" && now.places === 1 && /Paris and Lyon could not be loaded/.test(now.note) && loads === 2 && sameView && !errors.length, { seconds: (Date.now() - start) / 1000, loads, sameView, ...now, errors });
    if (place === "Paris") { isBroken = false; await page.locator("#tryAgain").click(); await page.waitForEvent("load").catch(() => {}); await ready(); const again = await finished(60, (one) => one.isDone && loads === 3); check("        Try again with the file back: the set is there again", again.isDone && again.sets === "paris-lyon" && !again.note, { loads, sets: again.sets, note: again.note }); }
    await context.close();
  }
  await browser.close(); server.kill(); console.log(passed ? "PASSED" : "FAILED"); process.exit(passed ? 0 : 1);
})().catch((error) => { console.log("FAILED", error.message); process.exit(1); });
