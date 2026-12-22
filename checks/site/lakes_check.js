// Lakes in Germany are not painted (web/water-tiles.json); everything around them is, and no value changes.
//     SITE_FOLDER=<site> node checks/site/lakes_check.js [laptop|phone]
const path = require("node:path"), { spawn } = require("node:child_process"), { chromium } = require("playwright");
const site = process.env.SITE_FOLDER || path.resolve(__dirname, "..", "..", "site"), port = 20000 + process.pid % 40000, address = `http://localhost:${port}/`;
const SIZES = { laptop: { viewport: { width: 1366, height: 800 } }, phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } };
const LAKES = { "Müritz": [53.42, 12.70], "Chiemsee": [47.89, 12.47], "Starnberger See": [47.90, 11.31], "Lake Constance": [47.62, 9.42] };
const LAND = { "Fraueninsel": [47.8722, 12.4268], "Lindau island": [47.5460, 9.6840], "Reichenau": [47.6990, 9.0620], "Mainau": [47.7050, 9.1950], "Waren": [53.5130, 12.6850], "Starnberg": [47.9980, 11.3430], "Friedrichshafen harbour": [47.6510, 9.4830] };
let failed = 0;
const check = (size, name, passed, detail) => { if (!passed) failed++; console.log(size.padEnd(7), passed ? "ok     " : "FAILED ", name, detail || ""); };
(async () => {
  const server = spawn("python3", ["-I", "-m", "http.server", String(port), "--directory", site], { stdio: "ignore" }), browser = await chromium.launch();
  server.on("exit", (code) => { if (code) { console.error("the web server of this check did not start"); process.exit(1); } });
  await new Promise((resolve) => setTimeout(resolve, 1500));
  for (const size of process.argv[2] ? [process.argv[2]] : ["laptop", "phone"]) for (const coarse of [false, true]) {
    const page = await (await browser.newContext(SIZES[size])).newPage(), label = coarse ? ", coarse tiles" : "", errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    if (coarse) await page.addInitScript(() => localStorage.setItem("germany-travel-times-v1-coarse-tiles-since", String(Date.now())));
    await page.goto(address + "#list=esn-germany");
    await page.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.waterTileCount() > 0 && germanyTravelTimes.allValues() && germanyTravelTimes.isComplete(), null, { timeout: 240000 });
    check(size, "the tile set" + label, true, await page.evaluate(() => germanyTravelTimes.tileSetOfVisit() + ", " + germanyTravelTimes.tiles.count + " tiles, " + germanyTravelTimes.waterTileCount() + " of them water"));
    // the ink of the hexagon picture at a point: 0 = nothing painted
    const inkAt = async ([latitude, longitude], zoom) => { await page.evaluate(([at, along, zoom]) => { germanyTravelTimes.map.jumpTo({ center: [along, at], zoom }); }, [latitude, longitude, zoom]); await page.waitForTimeout(500);
      return page.evaluate(([at, along]) => { const { canvas, coordinates: [[west, north], , [east, south]] } = germanyTravelTimes.map.getSource("hexagons"), height = (latitude) => Math.log(Math.tan(Math.PI / 4 + latitude * Math.PI / 360));
        return canvas.getContext("2d").getImageData(Math.floor((along - west) / (east - west) * canvas.width), Math.floor((height(north) - height(at)) / (height(north) - height(south)) * canvas.height), 1, 1).data[3]; }, [latitude, longitude]); };
    for (const zoom of [7, 11]) {
      for (const [name, point] of Object.entries(LAKES)) check(size, `${name} is clear at zoom ${zoom}${label}`, await inkAt(point, zoom) === 0);
      for (const [name, point] of Object.entries(LAND)) check(size, `${name} is painted at zoom ${zoom}${label}`, await inkAt(point, zoom) > 0);
    }
    const water = LAKES["Chiemsee"]; await inkAt(water, 11);
    const box = await (await page.$("#map")).boundingBox(), x = box.x + box.width / 2, y = box.y + box.height / 2;
    if (size === "laptop") { await page.mouse.move(x, y); check(size, "pointing at a lake shows nothing" + label, await page.evaluate(() => document.getElementById("tooltip").hidden)); }
    await page.mouse.click(x, y); await page.waitForTimeout(500);
    check(size, "tapping a lake chooses nothing" + label, await page.evaluate(() => !germanyTravelTimes.state.selection));
    if (!coarse) for (const [name, point, zoom] of [["chiemsee", water, 10], ["constance", LAKES["Lake Constance"], 9]]) { await inkAt(point, zoom); await page.waitForTimeout(1500); await page.screenshot({ path: path.join(__dirname, "screenshots", `lake-${name}-${size}.png`) }); }
    check(size, "no script errors" + label, !errors.length, errors.join("; "));
  }
  await browser.close(); server.kill(); console.log(failed ? `FAILED, ${failed}` : "PASSED"); process.exit(failed ? 1 : 0);
})();
