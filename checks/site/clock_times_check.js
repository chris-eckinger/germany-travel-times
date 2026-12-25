// Trial "times" (web/cardtimes.js): the clock times under each place on the card:   node checks/site/clock_times_check.js <served folder> <page in it> [laptop|phone]
// The basis: the page's own hourly time of a place must be the mean over the hour of waiting for and riding with exactly these trips. Then the rows, their further trips, long ranges, other clocks.
const { chromium } = require("playwright"), path = require("path"), { serve, address } = require("./serve.js"), [folder, page = "", size = "laptop"] = process.argv.slice(2), shots = process.env.SHOTS;
let failures = 0, count = 0; const check = (name, isRight, detail = "") => { count++; if (!isRight) failures++; console.log((isRight ? "ok      " : "FAILED  ") + name + (detail === "" ? "" : "  (" + detail + ")")); };
const POINTS = { Kassel: [51.3127, 9.4797], Leipzig: [51.345, 12.381], Hamburg: [53.553, 10.006], London: [51.531, -0.124], Göttingen: [51.5367, 9.9259], Frankfurt: [50.107, 8.663] };
const seconds = (text) => { const [hours, minutes] = text.split(":").map(Number); return 60 * (60 * hours + minutes); };
(async () => {
  const server = await serve(path.resolve(folder)), browser = await chromium.launch(), isPhone = size === "phone", errors = [];
  async function open(names, { hours, isArriving = false, direction = "from", kindOfDay = "weekday", tap = "Göttingen", choice = "on" }) {
    const context = await browser.newContext(isPhone ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 }), tab = await context.newPage();
    await context.route((url) => !address.includes(url.hostname), (route) => route.abort()); tab.on("pageerror", (error) => errors.push(error.message));
    await tab.addInitScript((kept) => { if (location.protocol !== "about:") for (const key of ["travel-times-trial-v1", "travel-times-v1"]) localStorage.setItem(key, JSON.stringify(kept)); }, { places: names.map((name) => ({ identifierText: "", name, weight: 1, point: POINTS[name].map((one) => Math.round(one * 1e7)) })), direction, kindOfDay, timeIs: isArriving ? "arriving" : "leaving", when: { hours } });
    await tab.goto(address + page + "#trials=1&newdesign=on&times=" + choice); await tab.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady() && germanyTravelTimes.isComplete(), null, { timeout: 120000 });
    await tab.evaluate(([latitude, longitude]) => { const { map } = germanyTravelTimes, lngLat = { lng: longitude, lat: latitude }; map.jumpTo({ center: lngLat, zoom: 9 }); map.fire("click", { lngLat, point: map.project(lngLat), originalEvent: new MouseEvent("click") }); }, POINTS[tap]);
    if (choice === "on") await tab.waitForFunction(() => { const rows = [...document.querySelectorAll("#selectionValues .clockRow")]; return document.querySelector(".clockHint") || rows.length && rows.every((row) => row.innerText.trim()); }, null, { timeout: 60000 }).catch(() => {}); await tab.waitForTimeout(700);
    return { tab, close: () => context.close(), rows: () => tab.evaluate(() => [...document.querySelectorAll("#selectionValues .clockRow")].map((row) => row.innerText.replace(/\s+/g, " ").trim())), picture: async (name) => { if (shots) await tab.screenshot({ path: `${shots}/times-${size}-${name}.png` }); } };
  }
  // For each place: the hourly minutes of the page beside those that follow from its trips.
  const basis = (tab, hours, isArriving) => tab.evaluate(([hours, isArriving]) => { const page = germanyTravelTimes, { tile } = page.state.selection; return page.wantedNow().flatMap(({ key, name }) => { const known = page.regionMap.tripsAt(key, tile), minutes = page.regionMap.hoursAt(key, tile); if (!known || !minutes) return [{ name, own: NaN }];
    const trips = []; for (let at = 0; at < known.trips.length; at += 2) trips.push([known.trips[at], known.trips[at + 1]]);
    return hours.map((hour) => { let sum = 0; for (let second = 30; second < 3600; second += 60) { const now = 3600 * hour + second; let best = known.directWalk; for (const [leaves, arrives] of trips) { if (!isArriving && leaves >= now) best = Math.min(best, arrives - now); if (isArriving && arrives <= now) best = Math.min(best, now - leaves); } sum += best / 60; } return { name, hour, page: minutes[hour], own: Math.round(sum / 60) }; }); }); }, [hours, isArriving]);
  const near = (found) => found.length > 0 && found.every((one) => Math.abs(one.page - one.own) <= 1);

  let one = await open(["Kassel", "Leipzig", "Hamburg"], { hours: [15] }), rows = await one.rows(), found = await basis(one.tab, [15], false);
  check("leave at 15: the average follows from the same trips", near(found), JSON.stringify(found));
  check("leave at 15: a row for each place, leaving from 15:00, the length is the difference", rows.length === 3 && rows.every((row) => { const [, from, to, hours, minutes] = /^(\d+:\d\d) → (\d+:\d\d) · (?:(\d+) h ?)?(\d+)?/.exec(row) || []; return from && seconds(from) >= 15 * 3600 && seconds(to) - seconds(from) === 3600 * (hours || 0) + 60 * (minutes || 0); }), rows.join(" | ")); await one.picture("leave");
  await one.tab.locator(".clockButton").first().click(); await one.tab.waitForTimeout(200); const opened = await one.tab.evaluate(() => [...document.querySelectorAll(".clockFurther > span")].map((line) => line.innerText)); await one.picture("open");
  check("a tap shows up to three later trips", opened.length === 4 && opened.slice(0, 3).every((line, at, all) => !at || seconds(line.split(" ")[0]) > seconds(all[at - 1].split(" ")[0])), opened.join(" | "));
  await one.tab.locator(".clockButton").first().click(); check("another tap closes them", await one.tab.locator(".clockFurther").count() === 0); await one.close();

  one = await open(["Kassel", "Leipzig", "Hamburg"], { hours: [18], isArriving: true }); rows = await one.rows(); found = await basis(one.tab, [18], true);
  check("arrive by 18: the average follows from the same trips", near(found), JSON.stringify(found));
  check("arrive by 18: every trip is there before 19:00", rows.length === 3 && rows.every((row) => seconds(/→ (\d+:\d\d)/.exec(row)[1]) < 19 * 3600), rows.join(" | ")); await one.picture("arrive"); await one.close();

  one = await open(["Kassel"], { hours: [23], direction: "to", kindOfDay: "saturday", tap: "Leipzig" }); rows = await one.rows(); check("one place, late on Saturday, to the place: one row", rows.length === 1, rows.join(" | ")); await one.close();
  one = await open(["Kassel"], { hours: [23], tap: "Leipzig" }); rows = await one.rows(); check("one place, late: the next day is marked", rows.length === 1 && /next day/.test(rows[0]), rows.join(" | ")); await one.close();
  one = await open(["London"], { hours: [12], tap: "Frankfurt" }); rows = await one.rows(); found = await basis(one.tab, [12], false); const ahead = await one.tab.evaluate(() => germanyTravelTimes.aheadAt(germanyTravelTimes.wantedNow()[0].tile));
  check("from London: its own clock where one leaves", near(found) && ahead === -1 && seconds(rows[0].split(" ")[0]) >= 11 * 3600, ahead + " h, " + rows.join(" | ")); await one.close();
  one = await open(["Kassel", "Leipzig"], { hours: [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20] }); rows = await one.rows(); check("a long range: no clock times, one quiet line", !rows.length && await one.tab.locator(".clockHint").count() === 1); await one.picture("long"); await one.close();
  one = await open(["Kassel", "Leipzig"], { hours: [15], choice: "off" }); check("switched off: nothing of it", !(await one.rows()).length && await one.tab.locator(".clockHint").count() === 0); await one.close();
  check("no page errors", !errors.length, errors.slice(0, 2).join(" / "));
  await browser.close(); server.kill(); console.log(failures ? `FAILED: ${failures} of ${count}` : `PASSED: ${count} checks at ${size} size`); process.exit(failures ? 1 : 0);
})().catch((error) => { console.log("STOPPED " + error.message); process.exit(1); });
