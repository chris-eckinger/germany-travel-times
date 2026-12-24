// The browser's storage is slow or never answers: the map has to be finished all the same, also when a place is taken out and put back meanwhile.
//     node checks/site/slow_storage_check.js <site folder> [page in it] [chromium|firefox|webkit]
const path = require("path"), playwright = require("playwright"), { serve, address } = require("./serve.js"), [, , folder, start = "", engine = "chromium"] = process.argv;
if (!folder) { console.log("The folder of the site is missing"); process.exit(2); }
const KEPT = JSON.stringify({ places: [{ identifierText: "", name: "Berlin", weight: 1, point: [525250000, 133690000] }], direction: "from", kindOfDay: "weekday", ticketMode: "all" });
let failed = 0; const check = (name, isRight) => { if (!isRight) failed++; console.log((isRight ? "ok      " : "FAILED  ") + name); };
(async () => {
  const server = await serve(path.resolve(folder)), browser = await playwright[engine].launch();
  const finished = (page, count) => page.waitForFunction((count) => globalThis.germanyTravelTimes && germanyTravelTimes.isReady() && germanyTravelTimes.state.places.length === count && germanyTravelTimes.isComplete(), count, { timeout: 40000 }).then(() => true, () => false);
  // late: how long a question to the storage is held back, in milliseconds (-1: for good); isLater: only from globalThis.isLate on.
  const open = async (late, isLater) => {
    const context = await browser.newContext({ viewport: { width: 1366, height: 800 } }), page = await context.newPage(); await context.route((url) => !address.includes(url.hostname), (route) => route.abort());
    await context.addInitScript(([late, isLater, kept]) => {
      const Usual = Worker; globalThis.isLate = !isLater;
      globalThis.Worker = class extends Usual { postMessage(message, list = []) { if (!message || message.type !== "findKept" || !globalThis.isLate) super.postMessage(message, list); else if (late >= 0) setTimeout(() => super.postMessage(message, list), late); } };
      for (const name of ["travel-times-trial-v1", "travel-times-v1"]) if (!localStorage.getItem(name)) localStorage.setItem(name, kept);
    }, [late, isLater, KEPT]);
    await page.goto(address + start); return { context, page };
  };
  for (const [name, late] of [["the storage answers after 2.5 seconds", 2500], ["the storage never answers", -1]]) { const { context, page } = await open(late, false); check(name, await finished(page, 1)); await context.close(); }
  for (const wait of [300, 1500]) {
    const { context, page } = await open(3000, true); await finished(page, 1); await page.evaluate(() => { globalThis.isLate = true; });
    const add = async () => { await page.mouse.click(743, 360); await page.waitForTimeout(300); await page.waitForFunction(() => !document.querySelector("#addPlaceButton").disabled); await page.evaluate(() => document.querySelector("#addPlaceButton").click()); };
    await add(); await page.waitForTimeout(wait); await page.evaluate(() => document.querySelector('[aria-label="Remove place 2"]').click()); await page.waitForTimeout(300); await add();
    check(`a slow storage, a place taken out after ${wait} ms and put back`, await finished(page, 2)); await context.close();
  }
  await browser.close(); server.kill(); console.log(failed ? "FAILED: " + failed + " of 4" : "PASSED in " + engine + ": 4 checks"); process.exit(failed ? 1 : 0);
})().catch((error) => { console.error(error); process.exit(1); });
