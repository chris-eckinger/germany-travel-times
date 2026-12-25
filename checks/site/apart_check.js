// The colour of a tile and the words about it agree: where nothing in the timetables joins a tile to the places it is grey and "not connected"; "over 24 h" is for
// tiles that are joined and only far away. Every tile of Iceland in view is looked at, stops nearby or not; then the empty north of countries that are joined.
//     node checks/site/apart_check.js <site folder> <page, such as trial/> [phone|laptop]
const { chromium } = require("playwright"), path = require("path"), { address, serve } = require("./serve.js"), [, , site, start = "", only] = process.argv;
let failed = 0, count = 0; const check = (what, isGood, detail = "") => { count++; if (!isGood) failed++; console.log((isGood ? "ok      " : "FAILED  ") + what + (detail === "" ? "" : "  (" + String(detail).slice(0, 400) + ")")); };
const place = (name, latitude, longitude) => ({ identifierText: "", name, weight: 1, point: [Math.round(latitude * 1e7), Math.round(longitude * 1e7)] }), PLACES = [place("Köln Hbf", 50.943, 6.9587), place("Oslo S", 59.911, 10.7528)];
const ISLAND = [["north-east, 65.75, -15.1872", 65.75, -15.1872], ["Westman Islands", 63.4427, -20.2734], ["Reykjavík", 64.1466, -21.9426], ["West Fjords", 66.07, -23.13], ["Highlands' edge", 64.35, -19.5]], JOINED = [["Finnmark", 69.6, 24.9], ["Lapland, Sweden", 67.85, 20.2], ["Lapland, Finland", 68.4, 27.0]];
(async () => {
  const server = await serve(path.resolve(site)), browser = await chromium.launch();
  for (const size of ["phone", "laptop"].filter((one) => !only || one === only)) {
    const context = await browser.newContext(size === "phone" ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1366, height: 800 } }), tab = await context.newPage(), errors = []; tab.on("pageerror", (error) => errors.push(error.message)); await context.route((url) => !address.includes(url.hostname), (route) => route.abort());
    await tab.goto(address + "privacy.html"); await tab.evaluate(([key, places]) => localStorage.setItem(key, JSON.stringify({ places, lists: [] })), [start === "trial/" ? "travel-times-trial-v1" : "travel-times-v1", PLACES]); await tab.goto(address + start);
    const settled = async () => { await tab.waitForTimeout(800); await tab.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady() && germanyTravelTimes.countedPlaces() === 2 && germanyTravelTimes.isComplete(), null, { timeout: 300000 }); await tab.waitForTimeout(500); }; await settled();
    // Each tile in view, by a net of points: is it painted as apart, and what do the words say?
    const look = () => tab.evaluate(() => { const { map, regionMap, apartNumber } = germanyTravelTimes, frame = map.getContainer(), found = { tiles: 0, apart: 0, far: 0, wrong: [], noStop: 0 }, seen = new Set();
      for (let y = 20; y < frame.clientHeight - 20; y += 7) for (let x = 20; x < frame.clientWidth - 20; x += 7) { const { lat, lng } = map.unproject([x, y]), tile = regionMap.tiles.at(lat, lng); if (!(tile >= 0) || seen.has(tile)) continue; seen.add(tile); const value = regionMap.valueAt(tile), colour = regionMap.colourNumberAt(tile); if (value === null || value === undefined) continue; found.tiles++;
        if (value === value) continue; const isApart = regionMap.isApartAt(tile); if (isApart) found.apart++; else found.far++; if (regionMap.tiles.firstStation(tile) < 0) found.noStop++; if (colour !== null && (colour === apartNumber) !== isApart) found.wrong.push([lat.toFixed(4), lng.toFixed(4), colour, isApart].join(" ")); }
      return found; });
    for (const [name, latitude, longitude] of [...ISLAND, ...JOINED]) for (const zoom of [8, 10.5]) {
      await tab.evaluate(([center, zoom]) => germanyTravelTimes.map.jumpTo({ center, zoom }), [[longitude, latitude], zoom]); await settled(); const isIsland = ISLAND.some(([one]) => one === name), found = await look();
      check(`${size}, ${name}, zoom ${zoom}: colour and words agree`, found.tiles > 0 && !found.wrong.length && (isIsland ? found.far === 0 && found.apart > 0 : found.apart === 0), JSON.stringify({ ...found, wrong: found.wrong.slice(0, 4), wrongs: found.wrong.length }));
    }
    check(size + ": no error", !errors.length, errors.join(" / ")); await context.close();
  }
  console.log(failed ? "FAILED: " + failed + " of " + count : "ALL " + count + " PASSED"); await browser.close(); server.kill(); process.exitCode = failed ? 1 : 0;
})().catch((error) => { console.log("STOPPED: " + error.message.slice(0, 400)); process.exit(1); });
