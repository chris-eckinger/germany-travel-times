// Browser check of the trial "second" (web/second.js; long lists: web/listmap.js, web/listwork.js):   node checks/site/second_check.js <served folder> <page in it> [laptop|phone]     SHOTS=<folder> for pictures
// Every tile of a grid (few places) or some tapped tiles (49 places) against a plain recount from the hourly minutes of each place.
const { chromium } = require("playwright"), { address, serve } = require("./serve.js"), path = require("path"), fs = require("fs"), [folder, page, ...options] = process.argv.slice(2), sizes = ["laptop", "phone"].filter((one) => !options.length || options.includes(one)), shots = process.env.SHOTS;
let failures = 0; const check = (name, isRight, detail = "") => { if (!isRight) failures++; console.log((isRight ? "ok      " : "FAILED  ") + name + (detail === "" ? "" : "  (" + detail + ")")); };
const place = (name, latitude, longitude, weight = 1) => ({ identifierText: "", name, weight, point: [Math.round(latitude * 1e7), Math.round(longitude * 1e7)] }), KEY = "travel-times-trial-v1";
const all = JSON.parse(fs.readFileSync(path.join(folder, page, "lists.json"))).lists[0].places.map((one) => place(one.name, one.latitude, one.longitude, one.weight || 1));
const SIX = [place("Utrecht", 52.0893, 5.1097), place("Antwerpen", 51.2172, 4.4214), place("Köln", 50.94303, 6.95873, 3), place("Berlin", 52.5256, 13.36908), place("Leipzig", 51.3453, 12.3822), place("Praha", 50.0830, 14.4353)];
const GROUPS = [{ name: "six places, one with weight 3", places: SIX, direction: "from", first: [6.9587, 50.9430] }, { name: "six places, trips from there", places: SIX, direction: "to", first: [6.9587, 50.9430] }, { name: "49 places", places: all, direction: "from", first: [9.9259, 51.5367] }];
const SPOTS = [[11.5587, 48.1402], [13.3691, 52.5256], [9.1829, 48.7841], [8.8139, 53.0833], [10.6, 50.6]];
(async () => {
  const server = await serve(path.resolve(folder)), browser = await chromium.launch();
  for (const size of sizes) for (const group of GROUPS) {
    const isPhone = size === "phone", isLong = group.places.length > 12, context = await browser.newContext(isPhone ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true } : { viewport: { width: 1366, height: 800 } }), tab = await context.newPage(), errors = [], name = `${size}: ${group.name}`; tab.on("pageerror", (error) => errors.push(error.message));
    if (!shots) await context.route((url) => !address.includes(url.hostname), (route) => route.abort());
    const done = async () => { await tab.waitForTimeout(700); await tab.waitForFunction(() => germanyTravelTimes.isComplete() && !germanyTravelTimes.regionMap.searchesLeft(), null, { timeout: 280000 }); await tab.waitForTimeout(700); }, mark = () => tab.evaluate(() => germanyTravelTimes.pictureMark());
    const tap = async ([longitude, latitude]) => { await tab.evaluate(([lng, lat]) => { const { map } = germanyTravelTimes; map.fire("click", { lngLat: { lng, lat }, point: map.project([lng, lat]), originalEvent: new MouseEvent("click") }); }, [longitude, latitude]); await done(); };
    const start = async () => { await tab.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady(), null, { timeout: 200000 }); };
    await tab.goto(address + page); await tab.evaluate(([key, own]) => localStorage.setItem(key, JSON.stringify(own)), [KEY, { places: group.places, direction: group.direction, kindOfDay: "weekday" }]); await tab.reload(); await start();
    await tab.evaluate((zoom) => germanyTravelTimes.map.jumpTo({ center: [10, 52.2], zoom }), isPhone ? 5.2 : 6.2); await done(); await tap(group.first); const plain = await mark();
    check(`${name}: nothing is there without the trial`, await tab.evaluate(() => !document.getElementById("secondButton") && !document.getElementById("secondRow")));
    await tab.evaluate(() => { location.hash = "#trials=1&second=on"; }); await tab.waitForSelector("#trialStripClose"); await tab.evaluate(() => document.getElementById("trialStripClose").click()); await done();
    const isSelected = await tab.evaluate(() => Boolean(germanyTravelTimes.state.selection)); if (!isSelected) await tap(group.first);
    check(`${name}: with the trial a button on the card, and the same map until it is pressed`, await tab.evaluate(() => Boolean(document.getElementById("secondButton").offsetParent)) && (await mark()) === plain);
    const read = () => tab.evaluate(() => {                                  // the plain means of every place at the chosen tile
      const { regionMap, state, shares, wantedNow, valueOfTile } = germanyTravelTimes, share = shares(), tile = state.selection.tile, jobs = wantedNow();
      return { value: valueOfTile(tile), card: document.getElementById("selectionValues").innerText.replace(/\s+/g, " "), times: jobs.map(({ key, weight }) => { const hours = regionMap.hoursAt(key, tile); return hours ? [key, weight, hours.reduce((sum, minutes, hour) => sum + minutes * share[hour], 0)] : null; }) }; });
    await tab.waitForFunction(() => germanyTravelTimes.wantedNow().every(({ key }) => germanyTravelTimes.regionMap.hoursAt(key, germanyTravelTimes.state.selection.tile)), null, { timeout: 100000 }); await tab.waitForTimeout(600); const first = await read(), known = new Map(first.times.map(([key, , time]) => [key, time]));
    const began = Date.now(); await tab.evaluate(() => document.getElementById("secondButton").click()); if (isLong) { await tab.waitForTimeout(4000); const waiting = await tab.evaluate(() => document.body.innerText.match(/Calculating[^\n]*/i)); check(`${name}: the page says that it is calculating`, Boolean(waiting), waiting ? waiting[0] : ""); if (shots) await tab.screenshot({ path: `${shots}/second-${size}-waiting.png` }); } await done(); const seconds = ((Date.now() - began - 1400) / 1000).toFixed(1);
    const recount = (times) => times.reduce((sum, [key, weight, time]) => sum + weight * Math.min(time, known.get(key)), 0) / times.reduce((sum, [, weight]) => sum + weight, 0);
    if (!isLong) {
      const found = await tab.evaluate((known) => {
        const { regionMap, map, shares, wantedNow, valueOfTile } = germanyTravelTimes, share = shares(), jobs = wantedNow(), bounds = map.getBounds(), first = new Map(known), seen = new Set(); let count = 0, worst = 0, helped = 0;
        for (let row = 1; row < 100; row++) for (let column = 1; column < 100; column++) {
          const tile = regionMap.tiles.at(bounds.getSouth() + row / 100 * (bounds.getNorth() - bounds.getSouth()), bounds.getWest() + column / 100 * (bounds.getEast() - bounds.getWest())); if (!(tile >= 0) || seen.has(tile)) continue; seen.add(tile);
          const value = valueOfTile(tile), each = jobs.map(({ key }) => regionMap.hoursAt(key, tile)); if (value === null || each.some((one) => !one)) continue;
          let sum = 0, weights = 0, alone = 0; jobs.forEach(({ key, weight }, at) => { let mean = 0; for (let hour = 0; hour < 24; hour++) mean += share[hour] * each[at][hour]; if (mean >= 1440) mean = Infinity; sum += weight * Math.min(mean, first.get(key)); alone += weight * first.get(key); weights += weight; });
          count++; worst = Math.max(worst, Math.abs(value - sum / weights)); if (sum < alone - 1) helped++;
        }
        return { count, worst, helped };
      }, [...known]);
      check(`${name}: the tiles show the recount`, found.count > 400 && found.worst < 0.1, `${found.count} tiles, at most ${found.worst.toFixed(3)} min apart, a second place there helps at ${found.helped}; ${seconds} s`);
    }
    check(`${name}: the first place alone shows its own average`, Math.abs((await read()).value - recount(first.times)) < 0.1, (await read()).card);
    const words = await tab.evaluate(() => document.getElementById("legend").innerText.replace(/\s+/g, " ")); check(`${name}: the legend says so`, /Two meeting places/.test(words) && /Back to one meeting place/.test(words), words.slice(0, 330));
    let worst = 0; const cards = [];
    for (const spot of SPOTS) { await tap(spot); await tab.waitForFunction(() => germanyTravelTimes.wantedNow().every(({ key }) => germanyTravelTimes.regionMap.hoursAt(key, germanyTravelTimes.state.selection.tile)), null, { timeout: 100000 }); await tab.waitForTimeout(600); const now = await read(); worst = Math.max(worst, Math.abs(now.value - recount(now.times))); const coming = now.times.filter(([key, , time]) => time < known.get(key)).length; cards.push(`${now.value.toFixed(2)} for ${recount(now.times).toFixed(2)}, ${coming} come: ${now.card}`); }
    check(`${name}: tapped tiles show the recount`, worst < 0.1, `at most ${worst.toFixed(3)} min apart in ${SPOTS.length}${isLong ? "; " + seconds + " s" : ""}`); for (const card of cards) console.log("          " + card);
    check(`${name}: no other time on the card that counts only one meeting place`, !cards.some((card) => /Morning|Evening|Of this|checks the timetable/.test(card)));
    if (shots) { await tab.waitForTimeout(2500); await tab.screenshot({ path: `${shots}/second-${size}-${GROUPS.indexOf(group)}.png` }); }
    if (isLong) { await tab.evaluate(() => germanyTravelTimes.map.jumpTo({ center: [11.5, 48.6], zoom: 7.6 })); await done(); await tap(SPOTS[0]); await tab.waitForTimeout(1500); const now = await read(); check(`${name}: also after moving the map`, Math.abs(now.value - recount(now.times)) < 0.1, now.value.toFixed(2)); await tab.evaluate((zoom) => germanyTravelTimes.map.jumpTo({ center: [10, 52.2], zoom }), isPhone ? 5.2 : 6.2); await done(); }
    await tab.evaluate(() => document.getElementById("secondEnd").click()); await done(); check(`${name}: one press leads back to the same map`, (await mark()) === plain && await tab.evaluate(() => !document.getElementById("secondRow").offsetParent));
    check(`${name}: no script errors`, !errors.length, errors.slice(0, 2).join(" / ")); await context.close();
  }
  server.kill(); console.log(failures ? failures + " FAILED" : "all passed"); process.exit(failures ? 1 : 0);
})().catch((error) => { console.log("FAILED  " + error.message); process.exit(1); });
