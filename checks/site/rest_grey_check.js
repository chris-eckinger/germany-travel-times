// The grey of the tiles outside "Show tiles" goes by the colours at the edge of the range, and never flashes.
//     node checks/site/rest_grey_check.js <site folder> [chromium|firefox|webkit] [folder for pictures]
// The folder holds the packed page with vendor/ in it. Which grey is best is checked by checks/rest_greys.mjs; here: that the map, the track and the legend show it, and when it changes.
const playwright = require("playwright"), path = require("path"), { serve, address } = require("./serve.js"), [folder, engine = "chromium", pictures] = process.argv.slice(2);
if (!folder) { console.log("The folder of the site is missing"); process.exit(2); }
let failed = 0, count = 0; const check = (name, passed, detail) => { count++; if (!passed) failed++; console.log(`${passed ? "ok     " : "FAILED "} ${name}: ${JSON.stringify(detail)}`); };
(async () => {
  const { settings } = await import("../../web/settings.js"), { restGreyFor, FIELD_ENDS } = await import("../../web/combine.js"), [light, middle, dark] = settings.restGreys.colours, rgb = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)).join();
  const server = await serve(folder), browser = await playwright[engine].launch();
  for (const [width, height] of [[390, 844], [1366, 800]]) {
    const name = width + ": ", context = await browser.newContext({ viewport: { width, height }, ...(width < 700 && engine !== "firefox" ? { isMobile: true, hasTouch: true } : {}) }), tab = await context.newPage(), errors = []; tab.on("pageerror", (error) => errors.push(error.message)); await context.route((url) => !address.includes(url.hostname), (route) => route.abort());
    const settled = async () => { await tab.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady() && germanyTravelTimes.countedPlaces() === 1 && germanyTravelTimes.isComplete() && !germanyTravelTimes.regionMap.searchesLeft(), null, { timeout: 90000 }); await tab.waitForTimeout(800); };
    await tab.goto(address); await tab.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady(), null, { timeout: 60000 }); await tab.evaluate(() => { const key = Object.keys(localStorage).find((one) => /^travel-times.*-v1$/.test(one)) || "travel-times-trial-v1"; localStorage.setItem(key, JSON.stringify({ places: [{ identifierText: "", name: "Berlin", weight: 1, point: [525250000, 133690000] }] })); }); await tab.reload(); await settled(); await tab.evaluate(() => germanyTravelTimes.map.jumpTo({ center: [13.37, 52.52], zoom: 8 })); await settled();
    await tab.evaluate(() => {
      // Sets the handles by the time wanted (0: at rest), as a visitor does step by step.
      globalThis.handles = (from, to) => { const { filterFrom: lower, filterSlider: upper } = Object.fromEntries(["filterFrom", "filterSlider"].map((id) => [id, document.getElementById(id)])), put = (input, value) => { input.value = value; input.dispatchEvent(new Event("input", { bubbles: true })); }, { state } = germanyTravelTimes; put(lower, 0); put(upper, upper.max); if (to) { let at = 0; do put(upper, at++); while (state.filterMinutes < to && at <= upper.max); } if (from) { let at = 1; do put(lower, at++); while (state.filterFrom < from && at <= upper.value); } };
      // The grey that fills most of the map's own picture among the three.
      globalThis.greyShown = (greys) => { const canvas = germanyTravelTimes.mapView.hexagonCanvas, { data } = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height), counts = greys.map(() => 0); for (let at = 0; at < data.length; at += 16) greys.forEach((grey, number) => { if (data[at + 3] > 250 && data[at] === grey && data[at + 1] === grey && data[at + 2] === grey) counts[number]++; }); return counts; };
      globalThis.look = (greys) => ({ counts: greyShown(greys), track: getComputedStyle(document.getElementById("filterTrack")).getPropertyValue("--rest"), legend: (document.querySelector("#legendNote .swatch") || { style: {} }).style.background, times: [germanyTravelTimes.state.filterFrom, germanyTravelTimes.state.filterMinutes] });
    });
    const greys = [light, middle, dark].map((grey) => parseInt(grey.slice(1, 3), 16)), look = () => tab.evaluate((greys) => look(greys), greys), colourAt = (isPast) => { const at = FIELD_ENDS.findIndex(isPast); return at < 0 ? FIELD_ENDS.length : at; };
    for (const [from, to] of [[0, 15], [0, 30], [0, 40], [0, 60], [0, 90], [0, 120], [30, 0], [60, 0], [90, 0], [30, 60], [40, 90], [60, 120], [30, 240]]) {
      await tab.evaluate(([from, to]) => handles(from, to), [from, to]); await tab.waitForTimeout(700); const now = await look(), [isFrom, isTo] = now.times, wanted = restGreyFor([...(isFrom ? [colourAt((end) => end > isFrom)] : []), ...(isTo ? [colourAt((end) => end >= isTo)] : [])]), at = [light, middle, dark].indexOf(wanted);
      check(name + (from || "all") + " to " + (to || "all") + ": map, track and legend show " + wanted, now.counts[at] > 100 && now.counts.every((one, number) => number === at || !one) && now.track.replace(/\D+/g, ",").startsWith("," + rgb(wanted)) && now.legend.replace(/\s/g, "") === `rgb(${rgb(wanted)})`, [now.times, now.counts, now.track, now.legend]);
      if (pictures) await tab.screenshot({ path: path.join(pictures, `rest-grey-${width}-${from}-${to}.png`) });
    }
    // A quick drag over the whole track: the grey may change at its start and after it, not on the way.
    await tab.evaluate(() => handles(0, 0)); await tab.waitForTimeout(700);
    const seen = await tab.evaluate(async () => { const upper = document.getElementById("filterSlider"), found = []; for (let at = Number(upper.max) - 1; at >= 5; at--) { upper.value = at; upper.dispatchEvent(new Event("input", { bubbles: true })); await new Promise(requestAnimationFrame); const rest = getComputedStyle(document.getElementById("filterTrack")).getPropertyValue("--rest"); if (found[found.length - 1] !== rest) found.push(rest); } await new Promise((resolve) => setTimeout(resolve, 700)); found.push(getComputedStyle(document.getElementById("filterTrack")).getPropertyValue("--rest")); return found; });
    check(name + "a quick drag keeps one grey and changes at most once, when it has come to rest", seen.length === 2, seen);
    await tab.evaluate(() => handles(0, 15)); await tab.waitForTimeout(700); await tab.reload(); await settled(); await tab.waitForTimeout(500); const track = await tab.evaluate(() => getComputedStyle(document.getElementById("filterTrack")).getPropertyValue("--rest")); check(name + "a reload shows the same grey", track.replace(/\D+/g, ",").startsWith("," + rgb(restGreyFor([0]))), track);
    check(name + "no script errors", !errors.length, errors); await context.close();
  }
  await browser.close(); server.kill(); console.log(failed ? `FAILED: ${failed} of ${count}` : `PASSED in ${engine}: ${count} checks`); process.exit(failed ? 1 : 0);
})().catch((error) => { console.error(error); process.exit(1); });
