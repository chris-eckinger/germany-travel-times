// "Copy link" carries the longest trip, the part of the day and the time filter; old links keep working:   node checks/site/link_check.js <site folder> <page, such as trial/>
const { chromium } = require("playwright"), path = require("path"), { address, serve } = require("./serve.js"), [, , site, start] = process.argv;
let failed = 0, count = 0; const check = (what, isGood, detail = "") => { count++; if (!isGood) failed++; console.log((isGood ? "ok      " : "FAILED  ") + what + (detail ? "  (" + detail + ")" : "")); };
(async () => {
  const server = await serve(path.resolve(site)), browser = await chromium.launch(), LIST = "#list=esn-south-east";
  const visitor = () => browser.newContext({ viewport: { width: 1280, height: 800 } });
  const open = async (context, link, places = 8) => { const tab = await context.newPage(); tab.on("pageerror", (error) => check("no error on the page", false, error.message.slice(0, 160))); tab.on("dialog", (dialog) => dialog.accept()); await tab.goto(address + start + link); await tab.waitForFunction((places) => globalThis.germanyTravelTimes && germanyTravelTimes.state.places.length === places, places, { timeout: 60000 }); await tab.waitForFunction(() => germanyTravelTimes.isReady(), null, { timeout: 60000 }); await tab.waitForTimeout(1500); return tab; };
  const shown = (tab) => tab.evaluate(() => { const names = ["On average", "Longest trip", "Short and fair", "Fairness %"], pressed = [...document.querySelectorAll(".segments button")].filter((button) => button.getAttribute("aria-pressed") === "true").map((button) => button.textContent.trim()), { state } = germanyTravelTimes; return { trip: pressed.find((name) => names.includes(name)) || "", within: state.filterMinutes, day: state.kindOfDay, part: state.activeDaypart < 0 ? "" : state.dayparts[state.activeDaypart].name, hash: location.hash, note: (document.getElementById("finderNote") || { textContent: "" }).textContent }; });
  const press = (tab, text) => tab.evaluate((text) => [...document.querySelectorAll(".segments button")].find((button) => button.textContent.trim() === text).click(), text);
  const sender = await visitor(); let tab = await open(sender, LIST), now = await shown(tab);
  check("an old link: average, no filter", now.trip === "On average" && now.within === 0 && now.hash === LIST, JSON.stringify(now));
  await press(tab, "Longest trip"); await tab.waitForTimeout(300); check("longest trip stands in the address", (await shown(tab)).hash === LIST + "&trip=longest", (await shown(tab)).hash);
  await tab.close(); tab = await open(sender, LIST + "&day=sunday&daypart=evening&trip=longest&within=180"); const sent = await shown(tab);
  check("everything together", sent.trip === "Longest trip" && sent.within === 180 && sent.day === "sunday" && sent.part === "Evening", JSON.stringify(sent));
  const other = await visitor(); let received = await open(other, sent.hash); now = await shown(received); check("somebody else sees the same", JSON.stringify(now) === JSON.stringify(sent), JSON.stringify(now));
  await received.close(); received = await open(other, LIST); now = await shown(received); check("then an old link: the standard again", now.trip === "On average" && now.within === 0 && now.part === "", JSON.stringify(now));
  for (const [text, within] of [["within=abc", 0], ["within=-5", 0], ["within=99999", 0], ["trip=quickest", 0]]) { await received.close(); received = await open(other, LIST + "&" + text); now = await shown(received); check(text + ": the standard", now.trip === "On average" && now.within === within && !now.note, JSON.stringify(now)); }
  const third = await visitor(); received = await open(third, LIST + "&trip=fair"); now = await shown(received); check("short and fair, which is over: average", now.trip === "On average" && !now.hash.includes("trip="), JSON.stringify(now));
  // Somebody with parts of the day of their own.
  await received.evaluate(() => { const key = Object.keys(localStorage).find((name) => { try { return JSON.parse(localStorage[name]).dayparts; } catch (error) { return false; } }), kept = JSON.parse(localStorage[key]); kept.dayparts[0].weight = 5; localStorage[key] = JSON.stringify(kept); });
  await received.close(); received = await open(third, LIST + "&within=240"); now = await shown(received); check("own parts of the day: the link says so", now.note.startsWith("You have changed the parts of the day"), now.note);
  await received.close(); received = await open(third, now.hash); now = await shown(received); check("the same page again: no note", !now.note.startsWith("You have changed"), now.note);
  // The legend names the open list until its places are changed.
  const heading = async (tab) => { await tab.waitForFunction(() => germanyTravelTimes.isComplete(), null, { timeout: 150000 }); await tab.waitForTimeout(1200); return tab.evaluate(() => document.getElementById("legendTitle").textContent); };
  const fourth = await visitor(); received = await open(fourth, "#list=esn-north&day=friday", 10); let words = await heading(received); check("the legend names the open list", /^Average from ESN North( \(10 places\))?, Friday/.test(words), words);
  await received.evaluate(() => document.querySelector("[aria-label^='Remove place']").click()); await received.waitForTimeout(800); words = await heading(received); check("a place less: today's words", !words.includes("ESN"), words);
  // The line over the panel says what the map is about, and whose list it shows, on one line.
  for (const [width, list, places] of [[390, "esn-north", 10], [390, "esn-south-east", 8], [320, "esn-north", 10], [1366, "esn-north", 10]]) {
    const context = await browser.newContext({ viewport: { width, height: 800 }, isMobile: width < 700, hasTouch: width < 700 }), tab = await open(context, "#list=" + list + "&direction=to&day=friday", places); await heading(tab); await tab.waitForFunction(() => document.body.dataset.busy === "no", null, { timeout: 120000 });
    const lineNow = () => tab.evaluate(() => { const one = document.getElementById("statusLine"), range = document.createRange(); range.selectNodeContents(one); return { text: one.textContent, lines: Math.round(range.getBoundingClientRect().height / parseFloat(getComputedStyle(one).fontSize) / 1.3) }; });
    // Until somebody has looked up a spot, the line says how.
    const hint = await lineNow(); check(width + ": first the line says that a tap gives a time", /^(By public transport · tap a spot for its time|Public transport · tap for a time)$/.test(hint.text) && hint.lines === 1, hint.text + ", lines " + hint.lines);
    await tab.evaluate(() => { const { map } = germanyTravelTimes, lngLat = map.getCenter(); map.fire("click", { lngLat, point: map.project(lngLat), originalEvent: new MouseEvent("click") }); });
    await tab.waitForFunction(() => document.getElementById("statusLine").textContent.includes(", Friday"), null, { timeout: 60000 }).catch(() => {}); await tab.evaluate(() => document.getElementById("selectionClose").click()); await tab.waitForTimeout(500); const line = await lineNow();
    check(width + ": the line over the panel", /^By public transport to (ESN |\d+ places)/.test(line.text) && /, Friday$/.test(line.text) && line.lines === 1, line.text + ", lines " + line.lines); await context.close();
  }
  console.log(failed ? "FAILED: " + failed + " of " + count : "ALL " + count + " PASSED"); await browser.close(); server.kill(); process.exitCode = failed ? 1 : 0;
})().catch((error) => { console.log("STOPPED: " + error.message.slice(0, 400)); process.exit(1); });
