// The browser check of the trial "changes" (changesLineOf in web/main.js): the card says what is different from the spot tapped before.
//     node checks/site/changes_check.js <served folder> <page in it, "" for its root> [folder for pictures]
// What it should say is worked out here from the times that stand in the two cards.
const playwright = require("playwright"), { serve, address } = require("./serve.js");
const [folder, page, pictures] = process.argv.slice(2); if (page === undefined) { console.log("Usage: see the first lines of this file"); process.exit(2); }
const outcomes = [], check = (name, isRight, more = "") => { outcomes.push(isRight); console.log((isRight ? "ok      " : "FAILED  ") + name + (more === "" ? "" : "  (" + more + ")")); };
const FULDA = [9.684, 50.5547], ERFURT = [11.038, 50.9725], NUREMBERG = [11.0826, 49.4456], ROSTOCK = [12.131, 54.0783];
const THREE = [[13.3695, 52.525], [11.558, 48.1402], [7.8421, 47.9977]], SIX = [...THREE, [10.0067, 53.5528], [6.9589, 50.943], [13.732, 51.0403]];
const minutesOf = (text) => { const long = /^(\d+) h(?: (\d+))?/.exec(text), short = /^(\d+) min/.exec(text); return long ? 60 * long[1] + Number(long[2] || 0) : short ? Number(short[1]) : NaN; };

(async () => {
  const server = await serve(folder), browser = await playwright.chromium.launch();
  const tap = (tab, [lng, lat]) => tab.evaluate(([lng, lat]) => { const { map } = germanyTravelTimes, lngLat = { lng, lat }; map.fire("click", { lngLat, point: map.project(lngLat), originalEvent: new MouseEvent("click") }); }, [lng, lat]);
  // Read once the card has said the same for a while: times and the names of the stations still come in after a tap.
  const card = async (tab) => { let last = "", since = Date.now(); for (const start = since; Date.now() - since < 2000 && Date.now() - start < 30000;) { await tab.waitForTimeout(200); const text = await tab.evaluate(() => document.getElementById("selectionCard").innerText); if (text !== last || /\d° N,/.test(text)) { last = text; since = Date.now(); } }
    return tab.evaluate(() => { const box = document.getElementById("selectionValues"), texts = (what) => [...box.querySelectorAll(what)].map((one) => one.textContent); return { name: document.getElementById("selectionName").textContent.replace(/^Near /, ""), average: (box.querySelector(".mainTime") || {}).textContent, line: (box.querySelector(".changesLine") || {}).innerText || "", names: texts(".eachName"), times: texts(".eachMinutes"), changes: texts(".eachDifference"), isTooWide: box.scrollWidth > box.clientWidth + 1 }; }); };
  const said = (text) => (text === "the same" ? 0 : (/ less$/.test(text) ? -1 : / more$/.test(text) ? 1 : NaN) * minutesOf(text)), all = (one) => one.average + ": " + (one.line || "no line") + " " + one.names.map((name, at) => name + " " + one.changes[at]).join(", ");
  // Rostock lies outside the view here, where no visitor can tap: its name can come later than its times.
  const isRight = (now, before) => {
    const difference = minutesOf(now.average) - minutesOf(before.average), start = now.line.replace(/^(On average|Longest trip) /, "");
    return !/\d° N/.test(now.line) && (/\d° N/.test(before.name) || now.line.includes(before.name)) && (Math.abs(difference) <= 5 ? /^about equal to /.test(start) : said(start.split(" than ")[0]) === difference) && now.changes.length === now.names.length && now.names.every((name, at) => said(now.changes[at]) === minutesOf(now.times[at]) - minutesOf(before.times[before.names.indexOf(name)]));
  };
  const open = async (fragment, screen, places) => {
    const tab = await (await browser.newContext(screen)).newPage(); tab.on("pageerror", (error) => check("no script errors", false, error.message)); await tab.goto(address + page + fragment);
    const settled = (count) => tab.waitForFunction((count) => globalThis.germanyTravelTimes && germanyTravelTimes.isReady() && germanyTravelTimes.countedPlaces() === count && germanyTravelTimes.isComplete(), count, { timeout: 120000 }); await settled(0);
    for (const [number, spot] of places.entries()) {
      await tap(tab, spot); await tab.waitForFunction(() => !document.getElementById("selectionCard").hidden && !document.getElementById("addPlaceButton").disabled, null, { timeout: 20000 });
      await tab.evaluate(() => { document.getElementById("addPlaceButton").click(); document.getElementById("selectionClose").click(); }); await settled(number + 1);
    }
    await tab.evaluate(() => germanyTravelTimes.map.jumpTo({ center: [10.6, 51], zoom: 8.2 })); await tab.waitForTimeout(3000); return tab;
  };
  const show = (tab, name) => tab.evaluate((name) => [...document.querySelectorAll(".segments button")].find((one) => one.textContent.includes(name)).click(), name);
  for (const [size, screen] of [["phone", { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }], ["laptop", { viewport: { width: 1366, height: 768 }, deviceScaleFactor: 2 }]]) {
    let tab = await open("#trials=1", screen, THREE); await tap(tab, FULDA); await card(tab); await tap(tab, ERFURT); { const plain = await card(tab); check(size + ": without the trial no line and no change", !plain.line && !plain.changes.length); } await tab.context().close();
    tab = await open("#trials=1&changes=on", screen, THREE);
    await tap(tab, ERFURT); const first = await card(tab); check(size + ": the first spot is not set against an own place", !first.line, all(first));
    await tap(tab, NUREMBERG); const second = await card(tab); check(size + ": the second spot", isRight(second, first), all(second)); check(size + ": it fits into the card", !second.isTooWide);
    if (pictures) await tab.screenshot({ path: pictures + "/changes-" + size + ".png" });
    await tab.evaluate(() => document.getElementById("selectionClose").click()); await tap(tab, ROSTOCK); const third = await card(tab); check(size + ": the third against the second, after the card was closed", isRight(third, second), all(third));
    await show(tab, "Longest trip"); const longest = await card(tab); check(size + ": \"Longest trip\" has its own first words", /^Longest trip /.test(longest.line), all(longest)); await show(tab, "On average");
    await tab.evaluate(() => document.querySelector("#directionSwitch button[data-value=to]").click()); await tab.waitForTimeout(1500); await tab.waitForFunction(() => germanyTravelTimes.isComplete(), null, { timeout: 120000 }); await tab.waitForTimeout(4000);
    const other = await card(tab); await tap(tab, NUREMBERG); const back = await card(tab); check(size + ": the other direction: the times of that direction", isRight(back, other) && other.average !== third.average, all(back));
    await tab.evaluate(() => document.getElementById("compareButton").click()); await tap(tab, FULDA); check(size + ": no line while the map compares with one spot", !(await card(tab)).line); await tab.context().close();
    tab = await open("#trials=1&changes=on", screen, SIX); await tap(tab, FULDA); const one = await card(tab); await tap(tab, ERFURT); const two = await card(tab); check(size + ": six places: each with its change, and it fits", isRight(two, one) && two.changes.length === 6 && !two.isTooWide, all(two));
    if (pictures) await tab.screenshot({ path: pictures + "/changes-six-" + size + ".png" }); await tab.context().close();
  }
  const tab = await open("#trials=1&changes=on", { viewport: { width: 1366, height: 768 } }, THREE.slice(0, 1)); await tap(tab, FULDA); await card(tab); await tap(tab, ERFURT); check("one place: no line", !(await card(tab)).line);
  // Zoomed out a tap means no town: nothing is said.
  const far = await open("#trials=1&changes=on", { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, THREE); await far.evaluate(() => germanyTravelTimes.map.jumpTo({ center: [10.6, 51], zoom: 5.4 })); await tap(far, FULDA); await card(far); await tap(far, ERFURT); { const said = await card(far); check("far out: no line and no change", !said.line && !said.changes.length); }
  await browser.close(); server.kill();
  console.log(outcomes.every(Boolean) ? "\nALL " + outcomes.length + " PASSED" : "\nFAILED: " + outcomes.filter((one) => !one).length + " of " + outcomes.length); process.exit(outcomes.every(Boolean) ? 0 : 1);
})().catch((error) => { console.log("STOPPED: " + error.message); process.exit(1); });
