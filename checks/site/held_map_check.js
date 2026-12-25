// The map dragged and then held for good, as when a mouse button is let go outside the window: the page has to finish its calculation all the same, and a further drag still works.
//     node checks/site/held_map_check.js <site folder> <page> [laptop|phone]
const { chromium } = require("playwright"), { address, serve } = require("./serve.js"), [, , site, start = "", size = "laptop"] = process.argv;
const PLACES = [["Freiburg", 47.9977, 7.8421], ["Görlitz", 51.1473, 14.9789], ["Zwolle", 52.5047, 6.0914]].map(([name, latitude, longitude]) => ({ identifierText: "", name, weight: 1, point: [Math.round(latitude * 1e7), Math.round(longitude * 1e7)] }));
let failed = 0; const check = (what, isGood, detail = "") => { if (!isGood) failed++; console.log((isGood ? "ok      " : "FAILED  ") + what + "  (" + detail + ")"); };
(async () => {
  const server = await serve(site), browser = await chromium.launch(), errors = [], tab = await (await browser.newContext({ viewport: size === "phone" ? { width: 360, height: 640 } : { width: 1366, height: 800 } })).newPage(); tab.on("pageerror", (error) => errors.push(error.message));
  await tab.addInitScript((places) => { if (location.protocol !== "about:") for (const key of ["travel-times-trial-v1", "travel-times-v1"]) if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ places })); }, PLACES);
  await tab.route((url) => !address.includes(url.host), (route) => route.abort());
  await tab.goto(address + start); await tab.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady(), null, { timeout: 90000 });
  const [x, y] = await tab.evaluate(() => { const box = germanyTravelTimes.map.getCanvas().getBoundingClientRect(); return [(box.left + box.right) / 2, (Math.max(box.top, 0) + Math.min(box.bottom, innerHeight)) / 2].map((middle, at) => (at && innerWidth <= 700 ? innerHeight * 0.25 : middle)); });      // on a phone the legend and the settings lie over the middle
  const drag = async (by) => { for (let step = 1; step <= 5; step++) { await tab.mouse.move(x + by * step / 5, y + by * step / 10); await tab.waitForTimeout(30); } };
  const finishes = () => tab.waitForFunction(() => germanyTravelTimes.isComplete() && !germanyTravelTimes.regionMap.searchesLeft() && germanyTravelTimes.countedPlaces() === 3, null, { timeout: 90000, polling: 200 }).then(() => true, () => false);
  const now = () => tab.evaluate(() => "map moving " + germanyTravelTimes.map.isMoving() + ", searches left " + germanyTravelTimes.regionMap.searchesLeft() + ", " + document.getElementById("statusLine").innerText.slice(0, 60));
  await tab.mouse.move(x, y); await tab.mouse.down(); await drag(60); const isDone = await finishes();
  check("held for good: the calculation finishes", isDone && await tab.evaluate(() => germanyTravelTimes.map.isMoving()), await now());
  if (isDone) { await drag(-90); check("moved on after that: it finishes again", await finishes(), await now()); await tab.mouse.up(); check("let go: it finishes again", await finishes(), await now()); }
  check("no error on the page", !errors.length, errors.join("; ").slice(0, 300));
  console.log(failed ? "FAILED: " + failed : "ALL PASSED"); await browser.close(); server.kill(); process.exit(failed ? 1 : 0);
})().catch((error) => { console.log("STOPPED: " + error.message.slice(0, 300)); process.exit(1); });
