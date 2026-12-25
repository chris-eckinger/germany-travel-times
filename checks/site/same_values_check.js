// Two pages in one folder show the same travel times, such as the page for everyone and a trial that reads its country files (prototype/share_with_page.py).
//     node checks/site/same_values_check.js <served folder> <page, "" for its root> <other page, such as trial/>
// One place, three places and a ready-made list of 49, from and to them: the value of each of these spots and, for few places, all 24 hours of each place.
const path = require("node:path"), { chromium } = require("playwright"), { address, serve } = require("./serve.js"), [folder, one, other] = process.argv.slice(2);
const SPOTS = [[52.531, 13.365], [53.553, 10.006], [52.142, 12.595], [52.944, 12.397], [54.1816, 7.889], [47.6588, 9.1775], [52.3791, 4.9003], [50.8453, 4.3571], [49.6, 6.1342], [50.083, 14.435], [56.1502, 10.2045], [59.33, 18.058], [48.8566, 2.3522], [45.764, 4.8357], [51.5074, -0.1278], [46.948, 7.4474], [48.2082, 16.3738], [55.2, 4.5]];
const PLACES = [["Berlin", 52.525, 13.369], ["Munich", 48.1402, 11.56], ["Copenhagen", 55.6728, 12.5646]].map(([name, latitude, longitude]) => ({ identifierText: "", name, weight: 1, point: [Math.round(latitude * 1e7), Math.round(longitude * 1e7)] }));
(async () => {
  const server = await serve(path.resolve(folder)), browser = await chromium.launch(); let wrong = 0, count = 0;
  async function read(page, places, hash, direction) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } }), tab = await context.newPage();
    await tab.addInitScript((kept) => { for (const key of ["germany-travel-times-v1", "travel-times-trial-v1"]) if (!localStorage.getItem(key)) localStorage.setItem(key, kept); }, JSON.stringify({ places, direction, kindOfDay: "weekday" }));
    await tab.goto(address + page + hash); await tab.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady() && germanyTravelTimes.state.places.length, null, { timeout: 90000 });
    if (hash) await tab.evaluate((wanted) => { const button = document.querySelector(`#directionSwitch button[data-value=${wanted}]`); if (germanyTravelTimes.state.direction !== wanted) button.click(); }, direction);
    const found = []; for (const [latitude, longitude] of SPOTS) {
      await tab.evaluate(([latitude, longitude]) => germanyTravelTimes.map.jumpTo({ center: [longitude, latitude], zoom: 11 }), [latitude, longitude]); await tab.waitForTimeout(300); await tab.waitForFunction(() => germanyTravelTimes.isComplete(), null, { timeout: 300000 });
      await tab.waitForFunction(([latitude, longitude]) => germanyTravelTimes.tiles.at(latitude, longitude) >= 0, [latitude, longitude], { timeout: 5000 }).catch(() => { /* the sea */ }); await tab.waitForTimeout(300); await tab.waitForFunction(() => germanyTravelTimes.isComplete(), null, { timeout: 300000 });
      found.push(await tab.evaluate(([latitude, longitude]) => { const { regionMap, tiles, valueOfTile, wantedNow, state } = germanyTravelTimes, tile = tiles.at(latitude, longitude); return tile < 0 ? "no tile" : JSON.stringify([tiles.idText(tile), valueOfTile(tile), state.places.length > 6 ? state.places.length : wantedNow().map(({ key }) => [...(regionMap.hoursAt(key, tile) || [])])]); }, [latitude, longitude]));
    }
    await context.close(); return found;
  }
  for (const [what, places, hash] of [["one place", PLACES.slice(0, 1), ""], ["three places", PLACES, ""], ["a list of 49", [], "#list=esn-germany"]]) for (const direction of ["from", "to"]) {
    const [first, second] = [await read(one, places, hash, direction), await read(other, places, hash, direction)], apart = first.map((value, at) => [SPOTS[at], value, second[at]]).filter(([, a, b]) => a !== b), tiles = first.filter((value) => value !== "no tile").length;
    count++; const isGood = !apart.length && tiles > 12; if (!isGood) wrong++; console.log((isGood ? "ok      " : "FAILED  ") + `${what}, ${direction}: ${SPOTS.length - apart.length} of ${SPOTS.length} spots the same, ${tiles} with a tile` + apart.slice(0, 2).map((one) => "  " + JSON.stringify(one).slice(0, 300)).join(""));
  }
  await browser.close(); server.kill(); console.log(wrong ? `FAILED: ${wrong} of ${count}` : `PASSED: ${count} checks`); process.exit(wrong ? 1 : 0);
})().catch((error) => { console.log("STOPPED: " + error.message); process.exit(1); });
