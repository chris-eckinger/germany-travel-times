// With "15 more minutes for each change" nothing is compared with what is usual, because that was measured with the usual change times: the line "quicker than usual" and the grey range of "opens up".
//   node checks/site/longer_changes_lines_check.js <served folder> <page in it>
const { chromium } = require("playwright"), { serve, address } = require("./serve.js"), [, , folder, page = ""] = process.argv;
let checked = 0, failed = 0;
const check = (what, isGood, seen = "") => { checked++; if (!isGood) failed++; console.log((isGood ? "ok      " : "FAILED  ") + what + (seen ? "  (" + seen + ")" : "")); };
(async () => {
  const server = await serve(folder), browser = await chromium.launch();
  for (const changeTime of ["usual", "longer"]) {
    const tab = await (await browser.newContext({ viewport: { width: 1366, height: 900 } })).newPage(), errors = []; tab.on("pageerror", (error) => errors.push(error.message));
    await tab.route((url) => !address.includes(url.hostname), (route) => route.abort());
    await tab.addInitScript((kept) => { for (const store of ["travel-times-trial-v1", "germany-travel-times-v1"]) localStorage.setItem(store, JSON.stringify(kept)); }, { places: [{ identifierText: "", name: "Praha", weight: 1, point: [500833000, 144357000] }], direction: "from", kindOfDay: "weekday", changeTime });
    await tab.goto(address + page + "#trials=1&usual=on&openup=on"); await tab.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady(), null, { timeout: 90000 });
    await tab.evaluate(() => germanyTravelTimes.map.jumpTo({ center: [15.5906, 49.3961], zoom: 8 })); await tab.waitForTimeout(800);
    await tab.waitForFunction(() => germanyTravelTimes.countedPlaces() === 1 && germanyTravelTimes.isComplete(), null, { timeout: 120000 }); await tab.click("#trialStripClose");
    const [x, y] = await tab.evaluate(() => { const at = germanyTravelTimes.map.project([15.5906, 49.3961]), box = germanyTravelTimes.map.getContainer().getBoundingClientRect(); return [at.x + box.x, at.y + box.y]; }); await tab.mouse.click(x, y);
    await tab.waitForFunction(() => /\d/.test(document.getElementById("selectionValues").textContent) && !document.querySelector("#selectionValues.isAbout"), null, { timeout: 60000 }); await tab.waitForTimeout(2500);
    const line = await tab.evaluate(() => (document.querySelector(".usualLine") || { textContent: "" }).textContent), isUsual = changeTime === "usual";
    check(changeTime + " changes: the line " + (isUsual ? "stands" : "is silent"), Boolean(line) === isUsual, line);
    await tab.evaluate(() => document.getElementById("openUpButton").click()); await tab.waitForFunction(() => /^Within/.test(document.getElementById("openUpText").textContent), null, { timeout: 120000 });
    const note = await tab.evaluate(() => document.getElementById("openUpNote").textContent); check(changeTime + " changes: the usual range " + (isUsual ? "is drawn" : "is left out, and the reason stands there"), isUsual ? /Grey:/.test(note) : /usual change times/.test(note) && !/Grey:/.test(note), note.slice(0, 110));
    check(changeTime + " changes: no error on the page", !errors.length, errors.join(" | ")); await tab.context().close();
  }
  await browser.close(); server.kill(); console.log(failed ? "FAILED: " + failed + " of " + checked : "ALL " + checked + " PASSED"); process.exitCode = failed ? 1 : 0;
})().catch((error) => { console.log("STOPPED: " + error.message.slice(0, 400)); process.exit(1); });
