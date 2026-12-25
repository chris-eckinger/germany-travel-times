// Behind "More", "What if a line didn't run": taps spots, presses the button and compares what the card then says with the time the map has.
//   node checks/site/without_check.js <served folder> [page in it] [folder for pictures] [only=czechia,norway] [phone]          needs 3 GB of free memory
// Not checked here: a second program that takes the line out by itself. What is checked: the search without a change gives the card's time, taking a line out never makes a trip quicker, and the way out is another line.
const { chromium, devices } = require("playwright"), { serve, address, keepMoreOpen } = require("./serve.js"), path = require("path");
const rest = process.argv.slice(3), only = (rest.find((one) => one.startsWith("only=")) || "").slice(5).split(",").filter(Boolean), isPhone = rest.includes("phone"), [page = "", pictures] = rest.filter((one) => !one.startsWith("only=") && one !== "phone");
const PRAHA = ["Praha", 50.0833, 14.4357], BRNO = ["Brno", 49.1907, 16.6128], BERGEN = ["Bergen", 60.3894, 5.3327], CLUJ = ["Cluj-Napoca", 46.7847, 23.5864], YORK = ["York", 53.9583, -1.0933], PARIS = ["Paris", 48.8443, 2.3744], AACHEN = ["Aachen", 50.7678, 6.0914];
const SCENES = {
  czechia: [[PRAHA], "from", "", [["Humpolec", 49.5415, 15.3593], ["Kvilda", 49.0186, 13.5797]]],
  czechia2: [[PRAHA, BRNO], "to", "", [["Telč", 49.1842, 15.4528]]],
  norway: [[BERGEN], "to", "", [["Voss", 60.6293, 6.4119], ["Odda", 60.0693, 6.5461]]],
  romania: [[CLUJ], "from", "", [["Zalău", 47.1911, 23.0572], ["Câmpeni", 46.3627, 23.0456]]],
  britain: [[YORK], "to", "", [["Whitby", 54.4858, -0.6206], ["Helmsley", 54.2466, -1.0621]]],
  paris: [[PARIS], "from", "", [["Provins", 48.5597, 3.2990]]],
  border: [[AACHEN], "from", "", [["Eupen", 50.6300, 6.0320], ["Vaals", 50.7710, 6.0180]]],
  ticket: [[["Freiburg", 47.9977, 7.8421]], "from", "&ticket=deutschlandticket", [["Todtnau", 47.8296, 7.9450]]],
};
let failed = 0, checked = 0; const check = (what, isRight, more = "") => { checked++; if (!isRight) failed++; console.log((isRight ? "ok      " : "FAILED  ") + what + (more ? "  (" + more + ")" : "")); };
(async () => {
  const server = await serve(process.argv[2]), browser = await chromium.launch(), errors = [];
  for (const [key, [places, direction, more, spots]] of Object.entries(SCENES)) {
    if (only.length && !only.includes(key)) continue;
    const context = await browser.newContext(isPhone ? devices["iPhone 13"] : { viewport: { width: 1366, height: 900 } }), tab = await context.newPage(); await tab.addInitScript(keepMoreOpen); tab.on("pageerror", (error) => errors.push(String(error)));
    tab.on("console", (message) => { if (message.type() === "error" && !/Failed to load|net::/.test(message.text())) errors.push(message.text().slice(0, 200)); }); await context.route((url) => !address.includes(url.hostname), (route) => route.abort());
    await tab.addInitScript((kept) => { for (const store of ["travel-times-trial-v1", "germany-travel-times-v1"]) localStorage.setItem(store, JSON.stringify(kept)); }, { places: places.map(([name, ...point]) => ({ identifierText: "", name, weight: 1, point: point.map((one) => Math.round(one * 1e7)) })), direction, kindOfDay: "weekday", ...(more ? { ticketMode: "deutschlandticket" } : {}) });
    // What the search hands over is kept beside what the card says.
    await tab.route(/\/without\.js/, async (route) => { const answer = await route.fetch(); await route.fulfill({ response: answer, body: (await answer.text()).replace("export function withoutMinutes(found, value) {", "export function withoutMinutes(found, value) { (globalThis.foundWithout = globalThis.foundWithout || []).push({ found, value });") }); });
    await tab.goto(address + page + ""); await tab.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady(), null, { timeout: 60000 });
    for (const [name, latitude, longitude] of spots) try {
      await tab.evaluate(([north, east]) => { document.getElementById("selectionClose").click(); globalThis.foundWithout = []; germanyTravelTimes.map.jumpTo({ center: [east, north], zoom: 9 }); }, [latitude, longitude]); await tab.waitForTimeout(500);
      await tab.waitForFunction((count) => germanyTravelTimes.countedPlaces() === count && germanyTravelTimes.isComplete(), places.length, { timeout: 90000 });
      const spot = await tab.evaluate(([north, east]) => { const at = germanyTravelTimes.map.project([east, north]), box = germanyTravelTimes.map.getContainer().getBoundingClientRect(); return [at.x + box.x, at.y + box.y]; }, [latitude, longitude]);
      if (isPhone) await tab.touchscreen.tap(...spot); else await tab.mouse.click(...spot);
      await tab.waitForSelector("#withoutButton:not([disabled])", { timeout: 60000 }); let began = Date.now(); const press = () => tab.evaluate(() => { document.getElementById("withoutButton").click(); return [document.getElementById("selectionCard").textContent.includes("Searching without the line"), Boolean(document.getElementById("withoutStop"))].join(); });
      const atOnce = await press();
      if (name === spots[0][0]) {
        await tab.waitForFunction(() => !document.querySelector(".withoutShare") || parseInt(document.querySelector(".withoutShare").textContent, 10) > 0, null, { timeout: 60000 }); const isUnderWay = await tab.evaluate(() => Boolean(document.getElementById("withoutStop"))), workers = tab.workers().length;
        if (isUnderWay) await tab.evaluate(() => document.getElementById("withoutStop").click()); const stopped = Date.now(), searching = () => tab.workers().filter((one) => one.url().includes("tracesearch")).length; await tab.waitForTimeout(100); while (searching() && Date.now() - stopped < 8000) await tab.waitForTimeout(100); const left = searching(), gone = Date.now() - stopped, isBack = await tab.evaluate(() => { const button = document.getElementById("withoutButton"); return Boolean(button && !button.disabled); });
        check(key + ": says at once that it is searching, and Stop ends it", atOnce === "true,true" && isUnderWay && isBack && !left, atOnce + ", " + workers + " workers before, " + left + " searching after " + gone + " ms"); began = Date.now(); await press();
        // How the share grows, every half second.
        await tab.evaluate(() => { globalThis.sharesSeen = []; const timer = setInterval(() => { const line = document.querySelector(".withoutShare"); if (line) sharesSeen.push(line.textContent); else clearInterval(timer); }, 500); });
      }
      await tab.waitForFunction(() => document.querySelector(".withoutLines") || /could not be worked/.test(document.getElementById("selectionCard").textContent), null, { timeout: 90000 });
      const said = await tab.evaluate(() => (document.querySelector(".withoutLines") || { innerText: "nothing" }).innerText), seen = await tab.evaluate(() => globalThis.foundWithout), line = (one) => [one.kind, one.stop, one.next].join();
      if (name === spots[0][0]) console.log("        " + (await tab.evaluate(() => sharesSeen)).join(" "));
      if (pictures) await tab.screenshot({ path: path.join(pictures, "without-" + key + "-" + name + (isPhone ? "-phone" : "") + ".png") });
      check(key + ", " + name + ": says what it takes without the line", (said.startsWith(places.length > 1 ? "Without the line used most here:\n" + places[0][0] + ": " : "Without the ") && (places.length === 1 || (said.split("\n").length === places.length + 1 && places.every(([place]) => said.includes("\n" + place + ": ")))) || (name === "Câmpeni" && said.includes("no line here to take out"))) && !said.includes("could not"), Math.round((Date.now() - began) / 1000) + " s: " + said.replace(/\n/g, " / "));
      check(key + ", " + name + ": the same search without a change gives the card's time", seen.length === places.length && seen.every(({ found, value }) => Math.abs(found.before / 60 - value) < 0.6), seen.map(({ found, value }) => (found.before / 60).toFixed(1) + " and " + value.toFixed(1)).join(", "));
      check(key + ", " + name + ": not quicker without it, and the way out is another line", seen.every(({ found }) => found.after >= found.before - 1 && found.line && (!found.instead || line(found.instead) !== line(found.line))), seen.map(({ found }) => "+" + Math.round((found.after - found.before) / 60) + " min").join(", "));
    } catch (error) { check(key + ", " + name, false, error.message.split("\n")[0]); }
    await context.close();
  }
  check("no error on the page", !errors.length, errors.slice(0, 2).join(" ")); await browser.close(); server.kill(); console.log(failed ? "FAILED: " + failed + " of " + checked : "ALL " + checked + " PASSED"); process.exit(failed ? 1 : 0);
})();
