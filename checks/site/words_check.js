// The short sentences, the longest trip at all good places, 15 more minutes for each change, and the one unusual line of the short card.
//     node checks/site/words_check.js <site folder> <page, such as trial/> <phone|laptop> [folder for pictures]
const path = require("path"), { chromium } = require("playwright"), { address, serve } = require("./serve.js");
const [, , folder, page = "", size = "laptop", pictures] = process.argv, isPhone = size === "phone", key = page === "trial/" ? "travel-times-trial-v1" : "germany-travel-times-v1";
if (!folder) { console.log("node checks/site/words_check.js <site folder> <page> <phone|laptop> [folder for pictures]"); process.exit(2); }
let failed = 0; const check = (what, isRight, found = "") => { if (!isRight) failed++; console.log((isRight ? "ok      " : "FAILED  ") + what + (found === "" ? "" : ": " + found)); };
const place = (name, latitude, longitude) => ({ name, weight: 1, point: [Math.round(latitude * 1e7), Math.round(longitude * 1e7)] });
const HAMBURG = place("Hamburg", 53.553, 10.006), FRANKFURT = place("Frankfurt", 50.107, 8.663), HEIDELBERG = place("Heidelberg", 49.404, 8.676), PRAGUE = place("Prague", 50.083, 14.435);
(async () => {
  const server = await serve(path.resolve(folder)), browser = await chromium.launch();
  const open = async ({ places, hash = "", saves = false } = {}) => {
    const context = await browser.newContext({ ...(isPhone ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1366, height: 768 } }) }), tab = await context.newPage(); tab.asked = [];
    tab.on("pageerror", (error) => check("no script error", false, error.message)); tab.on("request", (request) => tab.asked.push(request.url()));
    await context.addInitScript(({ places, saves, key }) => { if (saves) Object.defineProperty(navigator, "connection", { value: { saveData: true, addEventListener() {} } }); if (places && !localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ places })); }, { places, saves, key });
    await tab.goto(address + page + hash); await tab.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady(), null, { timeout: 90000 }); return tab;
  };
  const complete = (tab, count) => tab.waitForFunction((count) => germanyTravelTimes.countedPlaces() === count && germanyTravelTimes.isComplete(), count, { timeout: 170000 });
  const text = (tab, id) => tab.evaluate((id) => { const one = document.getElementById(id); return one && !one.hidden ? one.textContent : ""; }, id), kept = (tab) => tab.evaluate((key) => { const all = JSON.parse(localStorage.getItem(key) || "{}"); return (all.places || []).length; }, key);
  const shoot = async (tab, name) => { if (pictures) await tab.screenshot({ path: path.join(pictures, size + "-" + name + ".png") }); };

  let tab = await open({ saves: true }); await tab.waitForTimeout(3000);
  check("the first step names the main station", /Enter its main station first/.test(await text(tab, "placesHint")));
  const about = await tab.evaluate(() => document.getElementById("aboutText").textContent); check("missing neighbours and cancelled trips are explained", /not on the map, times can be too long/.test(about) && /Poland/.test(about) && !/missing: [^.]*Czechia/.test(about) && /every tenth trip/.test(about), (/its timetable is missing: [^.]*/.exec(about) || [""])[0]); await tab.context().close();

  for (const [name, places] of [["Germany", [HAMBURG]], ["Czechia", [PRAGUE]]]) { tab = await open({ places }); await complete(tab, 1); check("the sentence on holidays, " + name, await text(tab, "holidayNote") === "On public holidays, times are often closer to Sunday’s."); await tab.context().close(); }
  tab = await open({ places: [HAMBURG], hash: "#trials=1&changes=on" }); await complete(tab, 1); check("a trial link does not touch the change times", await tab.evaluate(() => germanyTravelTimes.state.changeTime === "usual" && !document.getElementById("longerChanges").checked)); await tab.context().close();

  // "Hamburg has the longest trip at all good places", against every tile in and around the good area, looked at closely.
  const place3 = { Berlin: place("Berlin", 52.525, 13.369), Leipzig: place("Leipzig", 51.345, 12.381), Munich: place("Munich", 48.140, 11.558), Cologne: place("Cologne", 50.943, 6.959), Dortmund: place("Dortmund", 51.518, 7.459), Prague: PRAGUE, Brno: place("Brno", 49.191, 16.613), Ostrava: place("Ostrava", 49.835, 18.282) };
  for (const places of [[HAMBURG, FRANKFURT, HEIDELBERG], [place3.Berlin, place3.Leipzig, place3.Munich], [place3.Cologne, place3.Dortmund, FRANKFURT], [HAMBURG, place3.Berlin, place3.Munich], [place3.Prague, place3.Brno, place3.Ostrava]]) {
    tab = await open({ places }); await complete(tab, 3); await tab.waitForTimeout(2500); const line = await text(tab, "longestAtGood");
    // A phone lets go of the times of the single places after a while, so nothing can be compared there.
    if (isPhone) { console.log("        longest trip, " + places.map((one) => one.name).join(", ") + ": compared on the laptop only"); await tab.context().close(); continue; }
    const found = {}; let best = Infinity; const seen = [];
    for (const { point } of [...places, { point: [0, 1].map((at) => places.reduce((sum, one) => sum + one.point[at] / 3, 0)) }]) {
      await tab.evaluate(([north, east]) => germanyTravelTimes.map.jumpTo({ center: [east / 1e7, north / 1e7], zoom: 8.5 }), point); await tab.waitForTimeout(400); await complete(tab, 3); await tab.waitForTimeout(500);
      seen.push(...await tab.evaluate(() => { const g = germanyTravelTimes, box = g.map.getBounds(), jobs = g.wantedNow(), out = []; for (let i = 0; i < 70; i++) for (let j = 0; j < 70; j++) { const tile = g.tileAtPoint(box.getSouth() + (box.getNorth() - box.getSouth()) * i / 69, box.getWest() + (box.getEast() - box.getWest()) * j / 69), value = tile < 0 ? null : g.valueOfTile(tile, "whole"); if (!(value > 0)) continue;
        const times = jobs.map((job) => { const hours = g.regionMap.hoursAt(job.key, tile, "whole"); return hours ? [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20].reduce((sum, hour) => sum + hours[hour] / 15, 0) : NaN; }); if (times.every((time) => time === time)) out.push([value, jobs[times.indexOf(Math.max(...times))].name]); } return out; }));
    }
    for (const [value] of seen) best = Math.min(best, value); for (const [value, name] of seen) if (value <= best + 15) found[name] = (found[name] || 0) + 1;
    const names = places.map((one) => one.name).join(", ");
    check("longest trip, " + names, seen.length > 0 && (line === "" || Object.keys(found).length === 1 && line === Object.keys(found)[0] + " has the longest trip at all good places."), (line || "no line") + " | best " + Math.round(best) + " min, tiles: " + JSON.stringify(found)); await tab.context().close();
  }

  // 15 more minutes for each change.
  tab = await open({ places: [FRANKFURT] }); await complete(tab, 1); const timeAtFulda = () => tab.evaluate(() => { const g = germanyTravelTimes; return g.valueOfTile(g.tileAtPoint(50.49, 9.55), "whole"); });
  await tab.evaluate(() => germanyTravelTimes.map.jumpTo({ center: [9.2, 50.3], zoom: 8 })); await tab.waitForTimeout(400); await complete(tab, 1); const usual = await timeAtFulda();
  const turn = async () => { await tab.evaluate(() => document.getElementById("longerChanges").click()); await tab.waitForTimeout(700); await complete(tab, 1); };
  check("the switch is off at first", await tab.evaluate(() => !document.getElementById("longerChanges").checked && document.getElementById("longerChangesNote").hidden)); await turn(); const longer = await timeAtFulda();
  check("longer changes make a trip with changes longer", longer - usual > 5 && longer - usual < 120, Math.round(usual) + " to " + Math.round(longer) + " min"); check("the sentence stands beside it, the legend names it", await text(tab, "longerChangesNote") === "Far trips can come out a little too long." && /longer changes/.test(await text(tab, "legendTitle")), await text(tab, "legendTitle")); await shoot(tab, "longer");
  await tab.reload(); await tab.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady()); await complete(tab, 1); await tab.evaluate(() => germanyTravelTimes.map.jumpTo({ center: [9.2, 50.3], zoom: 8 })); await tab.waitForTimeout(400); await complete(tab, 1); check("the next visit has the same", Math.abs(await timeAtFulda() - longer) < 0.01);
  await turn(); check("off again, the times are as before", Math.abs(await timeAtFulda() - usual) < 0.01); await tab.context().close();
  const ofList = []; for (const more of ["", "&changetime=longer"]) { tab = await open({ hash: "#list=esn-north" + more }); await tab.waitForFunction(() => germanyTravelTimes.countedPlaces() > 5 && germanyTravelTimes.isComplete(), null, { timeout: 170000 }); ofList.push(await tab.evaluate(() => { const g = germanyTravelTimes; return [g.countedPlaces(), g.valueOfTile(g.tileAtPoint(52.98, 9.84), "whole"), location.hash, Math.round(performance.now() / 1000)]; })); await tab.context().close(); }
  check("a ready-made list has the switch too", ofList[1][1] > ofList[0][1] + 5 && /changetime=longer/.test(ofList[1][2]), JSON.stringify(ofList));

  tab = await open({ places: [FRANKFURT], hash: "#trials=1&shortcard=on" }); await complete(tab, 1); let most = 0, seen = [];
  for (const [latitude, longitude] of [[50.0, 8.27], [50.28, 8.45], [49.87, 8.65], [50.13, 9.0], [50.33, 8.75], [49.95, 8.9]]) { await tab.evaluate(([latitude, longitude]) => { germanyTravelTimes.map.jumpTo({ center: [longitude, latitude], zoom: 10 }); }, [latitude, longitude]); await tab.waitForTimeout(300); await complete(tab, 1); await tab.mouse.click(isPhone ? 195 : 857, isPhone ? 422 : 384); await tab.waitForTimeout(1500);
    const lines = (await tab.evaluate(() => document.getElementById("selectionValues").innerText)).split("\n").filter(Boolean); seen.push(lines.join(" / ")); most = Math.max(most, lines.length); }
  check("the card has the time and at most one line more", most > 0 && most <= 3, most + " lines"); console.log("        " + seen.join("\n        ")); await shoot(tab, "card");
  if (await tab.isVisible("#moreButton")) { await tab.click("#moreButton"); await tab.waitForTimeout(400); check("the rest is behind More", /The way here/.test(await tab.evaluate(() => document.getElementById("selectionCard").innerText))); await shoot(tab, "more"); } else check("there is More", false);
  await browser.close(); server.kill(); console.log(failed ? failed + " FAILED" : "all right"); process.exit(failed ? 1 : 0);
})().catch((error) => { console.log("FAILED", error.message); process.exit(1); });
