// A place taken out while its walks are still being worked out, then put back, or another one in its stead: the map has to be finished afterwards.
//     node checks/site/late_walks_check.js <site folder> [laptop|phone] [chromium|firefox|webkit]
// The folder holds the packed page. The walks are held back for 6 seconds here, as on a slow or busy device, and the place is taken out once tiles wait for them.
const playwright = require("playwright"), fs = require("fs"), path = require("path"), { serve, address } = require("./serve.js"), [folder, size = "laptop", engine = "chromium"] = process.argv.slice(2);
if (!folder) { console.log("The folder of the site is missing"); process.exit(2); }
const isPhone = size === "phone", WIDTH = isPhone ? 390 : 1366, HEIGHT = isPhone ? 844 : 800, START = ".then(() => walksFrom(position, isHome))", LATE = ".then(() => new Promise((go) => setTimeout(go, 6000)))";
let failed = 0, count = 0;
const check = (name, passed, detail) => { count++; if (!passed) failed++; console.log(`${passed ? "ok     " : "FAILED "} ${name}: ${JSON.stringify(detail)}`); };
(async () => {
  const server = await serve(folder), browser = await playwright[engine].launch();
  for (const [name, aside] of [["taken out and put back", 60], ["taken out, another place in its stead", -60]]) {
    const context = await browser.newContext({ viewport: { width: WIDTH, height: HEIGHT }, ...(isPhone && engine !== "firefox" ? { isMobile: true, hasTouch: true } : {}) }), page = await context.newPage(), errors = []; let isHeldBack = false;
    page.on("pageerror", (error) => errors.push(error.message));
    await context.route((url) => !address.includes(url.hostname), (route) => route.abort());
    await context.route("**/tileworker.js", (route) => { const text = fs.readFileSync(path.join(folder, "tileworker.js"), "utf8"); isHeldBack = text.includes(START); return route.fulfill({ contentType: "text/javascript", body: text.replace(START, LATE + START) }); });
    const ready = () => page.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady(), null, { timeout: 60000 });
    const finished = () => page.waitForFunction(() => germanyTravelTimes.isComplete() && !germanyTravelTimes.regionMap.searchesLeft(), null, { timeout: 60000, polling: 50 }).then(() => true, () => false);
    const add = async (east) => { await page.mouse.click(WIDTH / 2 + east, HEIGHT / 2 - 40); await page.waitForFunction(() => { const button = document.querySelector("#addPlaceButton"); return button && button.offsetParent && !button.disabled; }, null, { timeout: 15000 }); await page.evaluate(() => document.querySelector("#addPlaceButton").click()); };
    await page.goto(address); await ready();
    await page.evaluate(() => { const key = Object.keys(localStorage).find((one) => /^travel-times.*-v1$/.test(one)) || "travel-times-trial-v1"; localStorage.setItem(key, JSON.stringify({ places: [{ identifierText: "", name: "Berlin", weight: 1, point: [525250000, 133690000] }] })); });
    await page.reload(); await ready(); await page.waitForTimeout(500); const hasFirst = await finished();
    await page.evaluate(() => { globalThis.firstKey = [...germanyTravelTimes.regionMap.chunks.values()].flatMap((held) => ["a", "b", "c"].flatMap((one) => (held[one] ? [...held[one].minutes.keys()] : [])))[0]; }); await add(60);
    const wasWaiting = await page.waitForFunction(() => [...germanyTravelTimes.regionMap.chunks.values()].some((held) => ["a", "b", "c"].some((one) => held[one] && [...held[one].asked].some((key) => key !== firstKey))), null, { timeout: 20000, polling: 10 }).then(() => true, () => false);
    await page.waitForTimeout(100); await page.evaluate(() => document.querySelector('button[aria-label="Remove place 2"]').click()); await page.waitForTimeout(150); await add(aside); await page.waitForTimeout(300);
    const isFinished = await finished(), places = await page.evaluate(() => germanyTravelTimes.state.places.length);
    check(name, isHeldBack && hasFirst && wasWaiting && isFinished && places === 2 && !errors.length, { isHeldBack, hasFirst, wasWaiting, isFinished, places, errors }); await context.close();
  }
  await browser.close(); server.kill(); console.log(failed ? `FAILED: ${failed} of ${count}` : `PASSED in ${engine}, ${size}: ${count} checks`); process.exit(failed ? 1 : 0);
})().catch((error) => { console.error(error); process.exit(1); });
