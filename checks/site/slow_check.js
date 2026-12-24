// Trial "What makes it slow": the line on the card and the button "Where does the time go?", in several countries and across borders, at phone and laptop size:
//     node checks/site/slow_check.js <site folder> <page> [folder for pictures] [only=<scene>]
const { chromium } = require("playwright"), path = require("path"), { address, serve } = require("./serve.js"), [, , site, start = "", ...rest] = process.argv;
const only = (rest.find((one) => one.startsWith("only=")) || "").slice(5), pictures = rest.find((one) => !one.startsWith("only="));
let failed = 0, count = 0; const check = (what, isGood, detail = "") => { count++; if (!isGood) failed++; console.log((isGood ? "ok      " : "FAILED  ") + what + (detail ? "  (" + detail + ")" : "")); };
const SCENES = {
  czechia: { size: "phone", places: [["Praha", 14.4357, 50.0833]], direction: "from", day: "weekday", taps: [[15.5906, 49.3961], [13.3879, 49.7434]] },
  romania: { size: "laptop", places: [["București", 26.0746, 44.4466]], direction: "to", day: "sunday", taps: [[25.6129, 45.6613], [26.0129, 44.9365]] },
  norway: { size: "phone", places: [["Oslo", 10.7522, 59.9111]], direction: "to", day: "saturday", taps: [[5.3331, 60.3905], [10.4662, 61.1149]] },
  channel: { size: "laptop", places: [["London", -0.1276, 51.531]], direction: "from", day: "friday", taps: [[2.355, 48.88], [1.0789, 51.2802]] },
  border: { size: "laptop", places: [["Kiel", 10.1316, 54.3147], ["Odense", 10.3862, 55.4018], ["Göteborg", 11.973, 57.7089]], direction: "from", day: "weekday", taps: [[9.4722, 55.4904], [12.5645, 55.6727]] },
};
const minutesOf = (text) => { const found = /(?:(\d+) h)? ?(?:(\d+)(?: min)?)?$/.exec(text.trim()); return 60 * Number(found[1] || 0) + Number(found[2] || 0); };
(async () => {
  const server = await serve(path.resolve(site)), browser = await chromium.launch();
  for (const [name, { size, places, direction, day, taps }] of Object.entries(SCENES)) {
    if (only && only !== name) continue;
    const isPhone = size === "phone", context = await browser.newContext(isPhone ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1366, height: 900 } }), tab = await context.newPage(), errors = [];
    tab.on("pageerror", (error) => errors.push(error.message)); await context.route((url) => !address.includes(url.hostname), (route) => route.abort());
    const own = places.map(([name, longitude, latitude]) => ({ identifierText: "", name, weight: 1, point: [Math.round(latitude * 1e7), Math.round(longitude * 1e7)] }));
    await tab.addInitScript(([own, direction, kindOfDay]) => { for (const key of ["travel-times-trial-v1", "germany-travel-times-v1"]) localStorage.setItem(key, JSON.stringify({ places: own, direction, kindOfDay })); }, [own, direction, day]);
    await tab.goto(address + start + "#trials=1&slow=on"); await tab.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady(), null, { timeout: 90000 }); await tab.click("#trialStripClose").catch(() => {});
    const done = () => tab.waitForFunction((count) => germanyTravelTimes.countedPlaces() === count && germanyTravelTimes.isComplete(), places.length, { timeout: 100000 }), words = () => tab.evaluate(() => document.getElementById("selectionValues").innerText), tap = (spot) => tab.evaluate(([lng, lat]) => { const { map } = germanyTravelTimes, lngLat = { lng, lat }; map.fire("click", { lngLat, point: map.project(lngLat), originalEvent: new MouseEvent("click") }); }, spot);
    for (const spot of taps) {
      const what = name + " " + spot.join(); await tab.evaluate((centre) => germanyTravelTimes.map.jumpTo({ center: centre, zoom: 9 }), spot); await tab.waitForTimeout(1200); await done(); await tap(spot);
      await tab.waitForFunction(() => /waiting to depart/.test(document.getElementById("selectionValues").innerText), null, { timeout: 20000 }).catch(() => {});
      const line = (/Of this .*/.exec(await words()) || [""])[0], card = Math.round(await tab.evaluate(() => germanyTravelTimes.valueOfTile(germanyTravelTimes.state.selection.tile))), parts = line.replace("Of this ", "").split(", ").map((part) => minutesOf((/^(?:\d+ h ?)?\d*(?: min)?/.exec(part) || [""])[0]));
      check(what + ": the line adds up to the card", line && parts.reduce((sum, one) => sum + one, 0) === card, card + " min: " + line);
      const started = Date.now(); await tab.click("#spentButton"); check(what + ": it says that it is working", /Following the trips/.test(await words()));
      await tab.waitForFunction(() => document.querySelector(".spentParts") || /taken apart/.test(document.getElementById("selectionValues").innerText), null, { timeout: 90000 }).catch(() => {}); const seconds = ((Date.now() - started) / 1000).toFixed(1);
      const rows = await tab.evaluate(() => { const cells = [...(document.querySelector(".spentParts") || { children: [] }).children].map((one) => one.innerText); return cells.filter((cell, at) => at % 2 === 0).map((name, at) => [name, cells[2 * at + 1]]); }), whole = rows.filter(([name]) => !/longest/.test(name)).reduce((sum, [, time]) => sum + minutesOf(time), 0);
      check(what + ": where the time goes adds up to the card", rows.length > 2 && whole === card, seconds + " s; " + rows.map((row) => row.join(" ")).join(", "));
      const longest = rows.find(([name]) => /longest/.test(name)); check(what + ": the longest stretch is part of the riding", !longest || minutesOf(longest[1]) <= minutesOf(rows[0][1]));
      if (pictures) await tab.screenshot({ path: path.join(pictures, "slow-" + name + "-" + taps.indexOf(spot) + ".png") });
    }
    // A calculation goes first: what is under way ends, and the button waits.
    await tap(taps[0]); await tab.waitForTimeout(800); if (await tab.$("#spentButton:not([disabled])")) {
      await tab.click("#spentButton"); await tab.waitForTimeout(300); await tab.evaluate(() => [...document.querySelectorAll("#kindOfDaySwitch button")].find((one) => one.getAttribute("aria-pressed") !== "true").click());
      const since = Date.now(); while (Date.now() - since < 4000 && tab.workers().some((one) => one.url().includes("tracesearch"))) await tab.waitForTimeout(50); const passed = Date.now() - since;
      const now = await tab.evaluate(() => ({ isDone: germanyTravelTimes.isComplete(), isOff: Boolean(document.querySelector("#spentButton:disabled")), text: document.getElementById("selectionValues").innerText })), workers = tab.workers().filter((one) => one.url().includes("tracesearch")).length;
      check(name + ": another day chosen ends it at once", !workers && !/Following/.test(now.text) && (now.isDone || now.isOff || !now.text.includes("Where does")), passed + " ms");
      await done(); await tab.waitForTimeout(800); check(name + ": afterwards it can be asked again", Boolean(await tab.$("#spentButton:not([disabled])")));
    }
    check(name + ": its worker is gone", !tab.workers().some((one) => one.url().includes("tracesearch"))); check(name + ": no error on the page", !errors.length, errors.join("; ")); await context.close();
  }
  console.log(failed ? "FAILED: " + failed + " of " + count : "ALL " + count + " PASSED"); await browser.close(); server.kill(); process.exitCode = failed ? 1 : 0;
})().catch((error) => { console.log("STOPPED: " + error.message.slice(0, 400)); process.exit(1); });
