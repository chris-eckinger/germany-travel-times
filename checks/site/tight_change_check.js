// The last trip that hangs on a tight change says so and names a safer one; a comfortable one does not. First the rule alone, then on the card, for the way there and the way back, with what the extra search costs:
//     node checks/site/tight_change_check.js <site folder> <page> [phone|laptop] [folder for pictures]
const { chromium } = require("playwright"), path = require("path"), { address, serve } = require("./serve.js"), [, , site, start = "", size = "laptop", pictures] = process.argv;
let failed = 0; const check = (what, isGood, detail = "") => { if (!isGood) failed++; console.log((isGood ? "ok      " : "FAILED  ") + what + (detail ? "  (" + detail + ")" : "")); };
(async () => {
  const { tightnessOf, lastTripText } = await import(path.resolve(__dirname, "../../web/trips.js")), at = (clock) => { const [hour, minute] = clock.split(":").map(Number); return 3600 * hour + 60 * minute; }, flat = (...rows) => rows.flatMap((row) => row.split("-").map(at));
  const last = [at("21:32"), at("24:13")], say = (tight) => lastTripText({ last, slower: null }, 0, 0, "", tight);
  check("the same trip with longer changes: nothing to say", tightnessOf(last, flat("20:29-22:49", "21:32-24:13"), "from", true) === null);
  check("half an hour later in the same night: nothing to say", tightnessOf(last, flat("20:29-22:49", "21:40-24:45"), "from", true) === null);
  check("else the latest one before it", say(tightnessOf(last, flat("20:29-22:49", "20:52-24:13", "23:07-26:32"), "from", true)) === "Last trip 21:32, arrives 0:13, with a tight change. Safer: 20:52, arrives 0:13.");
  check("one that arrives in the morning is not safer", say(tightnessOf(last, flat("20:29-22:49", "20:52-30:05"), "from", true)).endsWith("Safer: 20:29, arrives 22:49."));
  check("none before it: only the warning", say(tightnessOf(last, flat("23:07-30:32"), "from", true)) === "Last trip 21:32, arrives 0:13, with a tight change.");
  check("a safer one 9 minutes earlier is named alone, without a warning", say(tightnessOf(last, flat("20:29-22:49", "21:23-24:13"), "from", true)) === "Last trip 21:23, arrives 0:13.");
  check("10 minutes earlier: both, with the warning", say(tightnessOf(last, flat("20:29-22:49", "21:22-24:13"), "from", true)) === "Last trip 21:32, arrives 0:13, with a tight change. Safer: 21:22, arrives 0:13.");
  check("a last trip after midnight is found again the next night", tightnessOf([at("24:07"), at("25:10")], flat("0:07-1:10", "22:00-23:10"), "from", true) === null);
  const server = await serve(path.resolve(site)), browser = await chromium.launch(), context = await browser.newContext(size === "phone" ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1366, height: 850 } }), tab = await context.newPage(), errors = [];
  tab.on("pageerror", (error) => errors.push(error.message)); await context.route((url) => !address.includes(url.hostname), (route) => route.abort());
  await tab.addInitScript(() => { for (const key of ["travel-times-trial-v1", "travel-times-v1", "germany-travel-times-v1"]) localStorage.setItem(key, JSON.stringify({ places: [{ identifierText: "", name: "Freiburg", weight: 1, point: [479977000, 78415000] }] })); });
  await tab.goto(address + start); const done = () => tab.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady() && germanyTravelTimes.countedPlaces() === 1 && germanyTravelTimes.isComplete(), null, { timeout: 120000 }); await done();
  for (const [name, spot, there, back] of [["Colmar", [7.3585, 48.0777], true, false], ["Titisee", [8.1545, 47.9055], false, null]]) {
    await tab.evaluate(([lng, lat]) => { const { map } = germanyTravelTimes, at = { lng, lat }; map.jumpTo({ center: at, zoom: 10 }); map.fire("click", { lngLat: at, point: map.project(at), originalEvent: new MouseEvent("click") }); }, spot); await tab.waitForTimeout(500); await done();
    if (/More/.test(await tab.innerText("#moreButton").catch(() => ""))) await tab.click("#moreButton");
    const isKnown = (way) => tab.waitForFunction((way) => { const { regionMap, state } = germanyTravelTimes, key = regionMap.asideKeys().find((one) => one.endsWith("|longer") && one.split("|")[1] === way); return key && regionMap.tripsAt(key, state.selection.tile); }, way, { timeout: 90000 }).then(() => true, () => false);
    const began = Date.now(), lineOf = () => tab.evaluate(() => (/(Last|Only) trip .*/.exec(document.getElementById("tripLines").innerText) || [""])[0]);
    check(name + ": the search with longer changes comes", await isKnown("from")); const seconds = ((Date.now() - began) / 1000).toFixed(1); await tab.waitForTimeout(500);
    const line = await lineOf(); check(name + (there ? ": says that the change is tight" : ": says nothing of it"), there ? /, with a tight change\. Safer: \d+:\d\d, arrives \d+:\d\d\.$/.test(line) : line && !/tight/.test(line), line + " after " + seconds + " s");
    if (pictures) await tab.locator("#selectionCard").screenshot({ path: path.join(pictures, "tight-" + size + "-" + name + ".png") });
    if (back === null) continue;
    await tab.click("#backButton"); check(name + ", back: the search comes", await isKnown("to")); await tab.waitForTimeout(800);
    const home = (await tab.innerText("#backLine")).replace(/\s+/g, " "); check(name + ", back: " + (back ? "tight" : "nothing of it"), /Last trip/.test(home) && /tight/.test(home) === back, home);
  }
  // Whoever asks for longer changes anyway gets no word and no further search.
  await tab.evaluate(() => { if (document.getElementById("panel").classList.contains("collapsed")) document.getElementById("panelHeader").click(); document.getElementById("longerChanges").click(); }); await tab.waitForTimeout(500); await done(); await tab.waitForTimeout(2500);
  check("with longer changes on: no further search, no word", await tab.evaluate(() => !germanyTravelTimes.regionMap.asideKeys().some((key) => key.split("|").slice(1).join("|") === "from|weekday|all|longer") && !/tight/.test(document.getElementById("selectionCard").innerText)));
  check("no error on the page", !errors.length, errors.join("; "));
  console.log(failed ? "FAILED: " + failed : "ALL PASSED"); await browser.close(); server.kill(); process.exitCode = failed ? 1 : 0;
})().catch((error) => { console.log("STOPPED: " + error.message.slice(0, 400)); process.exit(1); });
