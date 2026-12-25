// Browser check of the trial "suits" (web/suits.js):   node checks/site/suits_check.js <served folder> <page in it> [laptop|phone]     SHOTS=<folder> for pictures
// The colour painted at many points is compared with a plain recount from the hourly minutes of each place.
const { chromium } = require("playwright"), { address, serve } = require("./serve.js"), path = require("path"), [folder, page, ...options] = process.argv.slice(2), sizes = ["laptop", "phone"].filter((one) => !options.length || options.includes(one)), shots = process.env.SHOTS;
let failures = 0; const check = (name, isRight, detail = "") => { if (!isRight) failures++; console.log((isRight ? "ok      " : "FAILED  ") + name + (detail === "" ? "" : "  (" + detail + ")")); };
const place = (name, latitude, longitude) => ({ identifierText: "", name, weight: 1, point: [Math.round(latitude * 1e7), Math.round(longitude * 1e7)] }), KEY = "travel-times-trial-v1";
const GROUPS = [
  { name: "three cities", places: [place("Hamburg", 53.55275, 10.00792), place("Köln", 50.94303, 6.95873), place("Leipzig", 51.3453, 12.3822)], centre: [9.6, 51.4], direction: "from" },
  { name: "four, close together", places: [place("Utrecht", 52.0893, 5.1097), place("Köln", 50.94303, 6.95873), place("Antwerpen", 51.2172, 4.4214), place("Eindhoven", 51.4433, 5.4814)], centre: [5.6, 51.4], direction: "to" },
  { name: "two, one of them with weight 3", places: [place("Kassel", 51.3183, 9.4896), { ...place("Göttingen", 51.53672, 9.92588), weight: 3 }], centre: [9.75, 51.42], direction: "from" },
];
(async () => {
  const server = await serve(path.resolve(folder)), browser = await chromium.launch();
  for (const size of sizes) for (const group of GROUPS) {
    const isPhone = size === "phone", context = await browser.newContext({ acceptDownloads: true, ...(isPhone ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true } : { viewport: { width: 1366, height: 800 } }) }), tab = await context.newPage(), errors = [], name = `${size}: ${group.name}`; tab.on("pageerror", (error) => errors.push(error.message));
    if (!shots) await context.route((url) => !address.includes(url.hostname), (route) => route.abort());
    const done = async () => { await tab.waitForTimeout(500); await tab.waitForFunction(() => germanyTravelTimes.isComplete() && !germanyTravelTimes.regionMap.searchesLeft(), null, { timeout: 280000 }); await tab.waitForTimeout(500); }, mark = () => tab.evaluate(() => germanyTravelTimes.pictureMark()), there = (what) => tab.evaluate((what) => { const one = document.querySelector(what); return Boolean(one && one.offsetParent); }, what);
    await tab.goto(address + page); await tab.evaluate(([key, own]) => localStorage.setItem(key, JSON.stringify(own)), [KEY, { places: group.places, direction: group.direction, kindOfDay: "weekday" }]); await tab.reload(); await tab.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady(), null, { timeout: 200000 });
    await tab.evaluate((centre) => germanyTravelTimes.map.jumpTo({ center: centre[0], zoom: centre[1] }), [group.centre, isPhone ? 8.6 : 9.8]); await done(); check(`${name}: nothing is there without the trial`, !(await there("#suitsRow"))); const plain = await mark();
    await tab.evaluate(() => { location.hash = "#trials=1&suits=on"; }); await tab.waitForSelector("#trialStripClose"); await tab.evaluate(() => document.getElementById("trialStripClose").click()); await done(); check(`${name}: with the trial a button, and the same map until it is pressed`, (await there("#suitsButton")) && (await mark()) === plain);
    const press = () => tab.evaluate(() => document.getElementById("suitsButton").click()); await press(); await done(); await tab.waitForTimeout(700);
    const found = await tab.evaluate(async (folder) => {
      const { settings: { suitColours: SUIT_COLOURS } } = await import(folder + "settings.js"), { regionMap, map, mapView, state, shares, wantedNow } = germanyTravelTimes, up = (degrees) => Math.log(Math.tan(Math.PI / 4 + degrees * Math.PI / 360)), { box } = germanyTravelTimes.drawn(), canvas = mapView.hexagonCanvas, pixels = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
      const keys = state.places.map((place) => wantedNow().find((job) => job.tile === place.tile).key), share = shares(), bounds = map.getBounds(), counts = { all: 0, right: 0 }, wrong = [], seen = new Set(), done = new Set();
      for (let row = 1; row < 90; row++) for (let column = 1; column < 90; column++) {
        const lat = bounds.getSouth() + row / 90 * (bounds.getNorth() - bounds.getSouth()), lng = bounds.getWest() + column / 90 * (bounds.getEast() - bounds.getWest()), tile = regionMap.tiles.at(lat, lng); if (!(tile >= 0) || done.has(tile)) continue; done.add(tile);
        const each = keys.map((key) => regionMap.hoursAt(key, tile)); if (each.some((one) => !one)) continue;
        const times = each.map((hours) => hours.reduce((sum, minutes, hour) => sum + minutes * share[hour], 0)), order = times.map((time, at) => [time, at]).sort((one, other) => one[0] - other[0]), least = order[0][0], most = order[order.length - 1][0];
        const near = (value) => Math.abs(value) < 0.1; if (near(order[1][0] - least) || near(most - least - 15) || near(least - 0.75 * most) || near(most - 2 * least)) continue;       // the page rounds to a sixteenth of a minute
        const strength = most - least <= 15 || least >= 0.75 * most ? 2 : 2 * least < most ? 0 : 1, wanted = SUIT_COLOURS[order[0][1]][strength];
        const [north, east] = regionMap.tiles.point(tile).map((one) => one / 1e7), x = Math.floor((east - box.west) / (box.east - box.west) * canvas.width), y = Math.floor((up(box.north) - up(north)) / (up(box.north) - up(box.south)) * canvas.height), at = 4 * (y * canvas.width + x), colour = "#" + [0, 1, 2].map((part) => pixels[at + part].toString(16).padStart(2, "0")).join("");
        // In the middle of the tile, so that no neighbour is met; the lines between tiles are no colour of a tile.
        const isPainted = SUIT_COLOURS.flat().includes(colour); if (!isPainted) continue; counts.all++; seen.add(wanted); if (colour === wanted) counts.right++; else wrong.push([lat.toFixed(4), lng.toFixed(4), colour, wanted].join(" "));
      }
      return { ...counts, wrong: wrong.slice(0, 3), seen: seen.size };
    }, address + page);
    check(`${name}: the painted colours are those of the recount`, found.all > 500 && found.right === found.all, `${found.right} of ${found.all} tiles, ${found.seen} different fields${found.wrong.length ? ", others: " + found.wrong.join("; ") : ""}`);
    const words = await tab.evaluate(() => ({ title: document.getElementById("legendTitle").textContent, names: [...document.querySelectorAll(".suitWho")].map((one) => one.textContent).join(), scale: document.getElementById("legendScale").offsetParent, front: document.getElementById("legendFront").textContent.trim(), across: document.getElementById("acrossSwitch").innerText.replace(/\s+/g, " ") }));
    check(`${name}: the legend shows the names instead of the minutes, the row of choices is as before`, words.names === group.places.map((one) => one.name).join() && !words.scale && !/suit/i.test(words.across), `${words.title} | ${words.names} | ${words.front} | ${words.across}`);
    if (shots) { await tab.waitForTimeout(2500); await tab.screenshot({ path: `${shots}/suits-${size}-${GROUPS.indexOf(group)}.png` }); if (!isPhone && group === GROUPS[0]) { const [file] = await Promise.all([tab.waitForEvent("download", { timeout: 60000 }), tab.evaluate(() => document.getElementById("pictureButton").click())]); await file.saveAs(`${shots}/suits-saved.png`); } }
    await press(); await done(); check(`${name}: one press leads back to the same map`, (await mark()) === plain && await tab.evaluate(() => Boolean(document.getElementById("legendScale").offsetParent)));
    await press(); await done(); await tab.reload(); await tab.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady(), null, { timeout: 200000 }); await done(); check(`${name}: after loading again the page shows travel times`, await tab.evaluate(() => document.getElementById("suitsButton").textContent === "Whom does it suit best?"));
    check(`${name}: no script errors`, !errors.length, errors.slice(0, 2).join(" / ")); await context.close();
  }
  server.kill(); console.log(failures ? failures + " FAILED" : "all passed"); process.exit(failures ? 1 : 0);
})().catch((error) => { console.log("FAILED  " + error.message); process.exit(1); });
