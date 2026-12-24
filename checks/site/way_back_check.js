// Browser check of the trial "back" (web/wayback.js): node checks/site/way_back_check.js <served folder> <page in it> [laptop|phone]
// The minutes of the way back are compared with the page's own after a change of the direction; the last trip with the hourly minutes around it.
const { chromium } = require("playwright"), { address, serve } = require("./serve.js"), path = require("path"), [folder, page, ...options] = process.argv.slice(2), sizes = ["laptop", "phone"].filter((one) => !options.length || options.includes(one)), shots = process.env.SHOTS;
let failures = 0; const check = (name, isRight, detail = "") => { if (!isRight) failures++; console.log((isRight ? "ok      " : "FAILED  ") + name + (detail === "" ? "" : "  (" + detail + ")")); };
const minutesOf = (text) => { const found = /(?:(\d+) h )?(\d+)(?: min)?/.exec(text); return found ? 60 * Number(found[1] || 0) + Number(found[2]) : NaN; };
const SPOTS = [["Nordstemmen", 52.1600, 9.7830], ["Stadthagen", 52.3270, 9.2030], ["Hildesheim", 52.1505, 9.9510], ["Uckermark", 53.2, 13.75], ["Amsterdam", 52.3791, 4.9003]];
(async () => {
  const server = await serve(path.resolve(folder)), browser = await chromium.launch();
  for (const size of sizes) {
    const isPhone = size === "phone", context = await browser.newContext(isPhone ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true } : { viewport: { width: 1366, height: 800 } }), tab = await context.newPage(), errors = []; tab.on("pageerror", (error) => errors.push(error.message));
    await tab.goto(address + page + "#trials=1&back=on"); await tab.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.drawn() && germanyTravelTimes.drawn().count > 0, null, { timeout: 60000 });
    const done = async () => { await tab.waitForTimeout(300); await tab.waitForFunction(() => germanyTravelTimes.regionMap.state.isDone && !germanyTravelTimes.regionMap.searchesLeft(), null, { timeout: 150000 }); };
    const press = (label) => tab.evaluate((label) => [...document.querySelectorAll(".segments button")].find((button) => button.textContent.includes(label)).click(), label);
    const tap = async ([, latitude, longitude]) => { await tab.evaluate(([latitude, longitude]) => { if (!document.querySelector("#selectionCard").hidden) document.querySelector("#selectionClose").click(); germanyTravelTimes.map.jumpTo({ center: [longitude, latitude], zoom: 11 }); }, [latitude, longitude]); await tab.waitForTimeout(700); const at = await tab.evaluate(([latitude, longitude]) => { const spot = germanyTravelTimes.map.project([longitude, latitude]), frame = germanyTravelTimes.map.getContainer().getBoundingClientRect(); return [frame.left + spot.x, frame.top + spot.y]; }, [latitude, longitude]); if (isPhone) await tab.touchscreen.tap(...at); else await tab.mouse.click(...at); await tab.waitForFunction(() => /\d/.test((document.querySelector("#selectionValues .mainTime") || {}).textContent || ""), null, { timeout: 60000 }); };
    const main = () => tab.evaluate(() => document.querySelector("#selectionValues .mainTime").textContent);
    await tab.evaluate(() => germanyTravelTimes.map.jumpTo({ center: [9.741, 52.3765], zoom: 11 })); await tab.waitForTimeout(800); { const at = await tab.evaluate(() => { const spot = germanyTravelTimes.map.project([9.741, 52.3765]), frame = germanyTravelTimes.map.getContainer().getBoundingClientRect(); return [frame.left + spot.x, frame.top + spot.y]; }); if (isPhone) await tab.touchscreen.tap(...at); else await tab.mouse.click(...at); } await tab.click("#addPlaceButton"); await done();
    const others = { from: [], to: [] };
    for (const direction of ["from", "to"]) {
      if (direction === "to") { await press("to the places"); await done(); }
      for (const spot of SPOTS) {
        await tap(spot); await done(); const there = await main(), height = await tab.evaluate(() => document.querySelector("#selectionCard").offsetHeight), from = Date.now(); await tab.click("#backButton");
        await tab.waitForFunction(() => /^Back: .*\d/.test(document.querySelector("#backLine").textContent), null, { timeout: 60000 }); const took = (Date.now() - from) / 1000, line = await tab.evaluate(() => document.querySelector("#backLine").textContent), after = await tab.evaluate(() => [document.querySelector("#selectionCard").offsetHeight, document.querySelector("#backLine").getClientRects().length && document.querySelector("#backLine").offsetHeight]);
        others[direction].push({ spot, there, line }); check(`${size}: ${direction}: ${spot[0]}: an answer in one line, nothing moves`, after[0] === height && after[1] < 24, `there ${there} | ${line} | ${took.toFixed(1)} s, card ${height} then ${after}`);
        // The trips behind "last trip" give the page's own hourly minutes again: from every second of an hour the next trip is taken.
        const own = await tab.evaluate(async () => { const { regionMap, map } = germanyTravelTimes, name = regionMap.asideKeys()[0], at = map.getCenter(), tile = regionMap.tiles.at(at.lat, at.lng), flat = (regionMap.tripsAt(name, tile) || {}).trips, trips = flat && Array.from({ length: flat.length / 2 }, (none, at) => [flat[2 * at], flat[2 * at + 1]]), hours = regionMap.hoursAsideAt(name, tile); if (!trips || !hours) return null;
          let worst = 0, count = 0; for (let hour = 0; hour < 24; hour++) { let sum = 0, next = 0, isWhole = true; for (let second = 3600 * hour; second < 3600 * hour + 3600; second += 5) { while (next < trips.length && trips[next][0] < second) next++; if (next === trips.length) { isWhole = false; break; } sum += trips[next][1] - second; } if (isWhole) { count++; worst = Math.max(worst, Math.abs(sum / 720 / 60 - hours[hour])); } } return { worst, count }; });
        check(`${size}: ${direction}: ${spot[0]}: the trips give the hourly minutes`, own && own.count >= 20 && own.worst < 1.5, own && `${own.count} hours, at most ${own.worst.toFixed(2)} min apart`);
        if (shots && spot === SPOTS[0]) await tab.screenshot({ path: `${shots}/back-${size}-${direction}.png` });
      }
    }
    others.from.forEach((one, at) => { const back = others.to[at]; check(`${size}: ${one.spot[0]}: the way back is what the map says the other way round`, minutesOf(one.line) === minutesOf(back.there) && minutesOf(back.line) === minutesOf(one.there), `${one.there} / ${back.there}`); });
    check(`${size}: no script errors`, !errors.length, errors.slice(0, 2).join(" / ")); await context.close();
  }
  server.kill(); console.log(failures ? failures + " FAILED" : "all passed"); process.exit(failures ? 1 : 0);
})().catch((error) => { console.log("FAILED  " + error.message); process.exit(1); });
