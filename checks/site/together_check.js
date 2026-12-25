// Browser check of the line "About 7 h together on a day out" behind "More" (web/together.js):   node checks/site/together_check.js <served folder> <page in it> [laptop|phone]     SHOTS=<folder> for pictures
// The line is compared with a plain recount: minute by minute, who can be there and who has to be gone; the single trips behind it with the page's hourly minutes.
const { chromium } = require("playwright"), { address, serve, keepMoreOpen } = require("./serve.js"), path = require("path"), [folder, page, ...options] = process.argv.slice(2), sizes = ["laptop", "phone"].filter((one) => !options.length || options.includes(one)), shots = process.env.SHOTS;
let failures = 0; const check = (name, isRight, detail = "") => { if (!isRight) failures++; console.log((isRight ? "ok      " : "FAILED  ") + name + (detail === "" ? "" : "  (" + detail + ")")); };
const place = (name, latitude, longitude) => ({ identifierText: "", name, weight: 1, point: [Math.round(latitude * 1e7), Math.round(longitude * 1e7)] }), KEY = "travel-times-trial-v1";
// Hours that the clock of a place is ahead of the page's, written down here by hand.
const GROUPS = [
  { name: "near each other", places: [place("Utrecht", 52.0893, 5.1097), place("Köln", 50.94303, 6.95873), place("Antwerpen", 51.2172, 4.4214)], ahead: [0, 0, 0], spots: [["Maastricht", 50.8503, 5.6909, 0], ["Venlo", 51.3643, 6.1720, 0], ["a place of the list", 50.94303, 6.95873, 0]] },
  { name: "two clocks", places: [place("London", 51.5308, -0.1238), place("Lyon", 45.7606, 4.8594), place("Köln", 50.94303, 6.95873)], ahead: [-1, 0, 0], spots: [["Bruxelles", 50.8357, 4.3365, 0], ["Ashford", 51.1437, 0.8753, -1]] },
  { name: "far apart", places: [place("Aarhus", 56.1503, 10.2045), place("Praha", 50.0833, 14.4357), place("Lyon", 45.7606, 4.8594)], ahead: [0, 0, 0], spots: [["Kassel", 51.3183, 9.4896, 0]] },
];
const secondsOf = (text) => { const [hours, minutes] = text.split(":").map(Number); return 3600 * hours + 60 * minutes; };
(async () => {
  const server = await serve(path.resolve(folder)), browser = await chromium.launch();
  for (const size of sizes) for (const group of GROUPS) {
    const isPhone = size === "phone", context = await browser.newContext(isPhone ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true } : { viewport: { width: 1366, height: 800 } }), tab = await context.newPage(), errors = []; tab.on("pageerror", (error) => errors.push(error.message));
    await context.route((url) => !address.includes(url.hostname), (route) => route.abort());
    const ready = () => tab.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady(), null, { timeout: 200000 }), done = async () => { await tab.waitForTimeout(400); await tab.waitForFunction(() => germanyTravelTimes.regionMap.state.isDone && !germanyTravelTimes.regionMap.searchesLeft(), null, { timeout: 280000 }); };
    await tab.goto(address + page); await tab.evaluate(([key, own]) => localStorage.setItem(key, JSON.stringify({ places: own, direction: "from", kindOfDay: "weekday" })), [KEY, group.places]); await tab.reload(); await ready(); await done();
    const spotOf = async ([, latitude, longitude]) => { await tab.evaluate(([latitude, longitude]) => { if (!document.querySelector("#selectionCard").hidden) document.querySelector("#selectionClose").click(); germanyTravelTimes.map.jumpTo({ center: [longitude, latitude], zoom: 11 }); }, [latitude, longitude]); await tab.waitForTimeout(700); const at = await tab.evaluate(([latitude, longitude]) => { const spot = germanyTravelTimes.map.project([longitude, latitude]), frame = germanyTravelTimes.map.getContainer().getBoundingClientRect(); return [frame.left + spot.x + 25, frame.top + spot.y + 25]; }, [latitude, longitude]); if (isPhone) await tab.touchscreen.tap(...at); else await tab.mouse.click(...at); await tab.waitForFunction(() => /\d/.test((document.querySelector("#selectionValues .mainTime") || {}).textContent || ""), null, { timeout: 60000 }); };
    if (group === GROUPS[0]) { await spotOf(group.spots[0]); await done(); check(`${size}: before "More" nothing is there and nothing is searched`, await tab.evaluate(() => !document.getElementById("togetherBox") && !germanyTravelTimes.regionMap.asideKeys().length)); }
    await tab.evaluate(keepMoreOpen); await done();
    for (const spot of group.spots) {
      await spotOf(spot); await tab.waitForFunction(() => { const box = document.getElementById("togetherBox"); return box && !box.hidden; }); const [before, waiting] = await tab.evaluate(() => { const box = document.getElementById("togetherBox"); return [box.offsetHeight, box.innerText.trim()]; }), began = Date.now(); await tab.waitForFunction(() => document.getElementById("togetherWhy") && document.getElementById("togetherWhy").textContent, null, { timeout: 120000 }).catch(() => {});
      const took = (Date.now() - began) / 1000, shown = await tab.evaluate(() => ({ line: document.getElementById("togetherLine").textContent, why: document.getElementById("togetherWhy").textContent, height: document.getElementById("togetherBox").offsetHeight, row: document.querySelector("#togetherFold > summary").offsetHeight }));
      await tab.waitForFunction(() => { const { regionMap, state } = germanyTravelTimes; return regionMap.asideKeys().filter((key) => regionMap.hoursAsideAt(key, state.selection.tile)).length === regionMap.asideKeys().length; }, null, { timeout: 60000 }).catch(() => {});
      const own = await tab.evaluate((ahead) => {
        const { regionMap, state } = germanyTravelTimes, { tile } = state.selection, count = state.places.length, keys = regionMap.asideKeys().slice(0, 2 * count), people = [];      // first the ways there, then the ways back; other questions of the card follow
        for (let one = 0; one < count; one++) { const there = regionMap.tripsAt(keys[one], tile), back = regionMap.tripsAt(keys[count + one], tile); if (!there || !back) return null; people.push({ there, back, ahead: ahead[one] }); }
        const pairs = ({ trips }) => Array.from({ length: trips.length / 2 }, (nothing, at) => [trips[2 * at], trips[2 * at + 1]]);
        // Second by second: is this person there, having left home at 8:00 or later? Can they still leave now and be home by 22:00?
        const isThere = ({ there, ahead }, now) => { const from = 8 * 3600 - 3600 * ahead; return from + there.directWalk <= now || pairs(there).some(([leaves, arrives]) => leaves >= from && arrives <= now); };
        const canStay = ({ back, ahead }, now) => { const by = 22 * 3600 - 3600 * ahead; return now + back.directWalk <= by || pairs(back).some(([leaves, arrives]) => leaves >= now && arrives <= by); };
        let begin = Infinity, end = -Infinity; for (let now = 0; now <= 36 * 3600; now += 60) { if (begin === Infinity && people.every((one) => isThere(one, now))) begin = now; if (people.every((one) => canStay(one, now))) end = now; }
        let worst = 0, hours = 0; keys.forEach((key) => { const list = pairs(regionMap.tripsAt(key, tile)), { directWalk } = regionMap.tripsAt(key, tile), means = regionMap.hoursAsideAt(key, tile); if (!means) return;
          for (let hour = 0; hour < 22; hour++) { let sum = 0, isWhole = true; for (let second = 3600 * hour; second < 3600 * hour + 3600; second += 5) { const next = list.find(([leaves]) => leaves >= second); if (!next) { isWhole = false; break; } sum += Math.min(directWalk, next[1] - second); } if (isWhole) { hours++; worst = Math.max(worst, Math.abs(sum / 720 / 60 - means[hour])); } } });
        return { begin, end, worst, hours };
      }, group.ahead);
      const name = `${size}: ${group.name}: ${spot[0]}`; if (!own) { check(name, false, "no trips"); continue; }
      const minutes = (own.end - own.begin) / 60, halves = Math.round(minutes / 30), wanted = minutes >= 60 ? `About ${Math.floor(halves / 2)} h${halves % 2 ? " 30" : ""} together on a day out` : "Too far for one day: plan a night", near = [-1, 1].map((off) => Math.round((minutes + off) / 30));
      check(`${name}: the line is that of the recount`, shown.line === wanted || (minutes >= 60 && near[0] !== near[1]), `${shown.line} | recount ${(minutes / 60).toFixed(2)} h | ${took.toFixed(1)} s`);
      const clocks = (shown.why.match(/at (\d+:\d\d)/g) || []).map((text) => secondsOf(text.slice(3))), told = [own.begin, own.end].map((at) => at + 3600 * spot[3]);
      check(`${name}: the two times behind the line`, clocks.length === 2 && clocks.every((at, which) => Math.abs(at - told[which]) <= 60), shown.why);
      check(`${name}: the trips give the page's hourly minutes`, own.hours > 40 && own.worst < 1.5, `${own.hours} hours, at most ${own.worst.toFixed(2)} min apart`);
      check(`${name}: one line, and nothing moves when it is there`, shown.row < 32 && shown.height === before, `${shown.row} px, box ${before} (${waiting}) then ${shown.height}`);
      if (shots) { await tab.waitForTimeout(500); await tab.click("#togetherFold > summary"); await tab.waitForTimeout(400); await tab.screenshot({ path: `${shots}/together-${size}-${GROUPS.indexOf(group)}-${group.spots.indexOf(spot)}.png` }); await tab.click("#togetherFold > summary"); }
    }
    if (group === GROUPS[0]) { const first = await tab.evaluate(() => document.getElementById("togetherLine").textContent); await tab.evaluate(() => [...document.querySelectorAll(".segments button")].find((button) => button.textContent.includes("to the places")).click()); await done(); await tab.waitForFunction(() => document.getElementById("togetherWhy").textContent, null, { timeout: 120000 }).catch(() => {}); const second = await tab.evaluate(() => document.getElementById("togetherLine").textContent); check(`${size}: the same with the map the other way round`, first === second, first + " / " + second); }
    // With several places this line alone says how long: never the one about a day out as well.
    check(`${size}: ${group.name}: no second line about a day out`, await tab.evaluate(() => !document.querySelector(".dayOutLine")));
    check(`${size}: ${group.name}: no script errors`, !errors.length, errors.slice(0, 2).join(" / ")); await context.close();
  }
  server.kill(); console.log(failures ? failures + " FAILED" : "all passed"); process.exit(failures ? 1 : 0);
})().catch((error) => { console.log("FAILED  " + error.message); process.exit(1); });
