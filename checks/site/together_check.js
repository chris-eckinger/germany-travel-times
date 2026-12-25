// Browser check of "Time here: about 7 h on a day out" behind "More" with several places (web/storycard.js, web/together.js):   node checks/site/together_check.js <served folder> <page in it> [laptop|phone]     SHOTS=<folder> for pictures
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
    // The part "Time here" of the open card: its two words and the row "One day".
    const stayOf = () => tab.evaluate(() => { const head = [...document.querySelectorAll("#selectionCard .nd-partHead")].find((one) => /^Time (t?here)$/.test(one.querySelector("h3").textContent) && one.checkVisibility()); if (!head) return null; const plain = (one) => (one ? one.textContent.replace(/\u00a0/g, " ") : ""), row = [...document.querySelectorAll("#selectionCard .nd-facts dt")].find((one) => one.textContent === "One day"); return { value: plain(head.querySelector("b")), hint: plain(head.querySelector("em")), day: plain(row && row.nextElementSibling), height: head.offsetHeight }; });
    const spotOf = async ([, latitude, longitude]) => { await tab.evaluate(([latitude, longitude]) => { if (!document.querySelector("#selectionCard").hidden) document.querySelector("#selectionClose").click(); germanyTravelTimes.map.jumpTo({ center: [longitude, latitude], zoom: 11 }); }, [latitude, longitude]); await tab.waitForTimeout(700); const at = await tab.evaluate(([latitude, longitude]) => { const spot = germanyTravelTimes.map.project([longitude, latitude]), frame = germanyTravelTimes.map.getContainer().getBoundingClientRect(); return [frame.left + spot.x + 25, frame.top + spot.y + 25]; }, [latitude, longitude]); if (isPhone) await tab.touchscreen.tap(...at); else await tab.mouse.click(...at); await tab.waitForFunction(() => /\d/.test((document.querySelector("#selectionValues .mainTime") || {}).textContent || ""), null, { timeout: 60000 }); };
    if (group === GROUPS[0]) { await spotOf(group.spots[0]); await done(); check(`${size}: before "More" nothing is there and nothing is searched`, !(await stayOf()) && await tab.evaluate(() => { const { regionMap, state } = germanyTravelTimes; return !regionMap.asideKeys().length && !state.places.some((one, at) => regionMap.spotTrips && regionMap.spotTrips.tripsOf && regionMap.spotTrips.tripsOf(germanyTravelTimes.wantedNow()[at].key, "there")); })); }
    await tab.evaluate(keepMoreOpen); await done();
    for (const spot of group.spots) {
      await spotOf(spot); const began = Date.now(); let shown = null, before = 0; while (Date.now() - began < 120000) { shown = await stayOf(); if (shown && !before) before = shown.height; if (shown && !/^(…|)$/.test(shown.value)) break; await tab.waitForTimeout(100); } const took = (Date.now() - began) / 1000; if (!shown) { check(`${size}: ${group.name}: ${spot[0]}`, false, "no part about the time here"); continue; }
      const own = await tab.evaluate((ahead) => {
        const { regionMap, state } = germanyTravelTimes, { tile } = state.selection, count = state.places.length, wanted = germanyTravelTimes.wantedNow(), people = [];
        for (let one = 0; one < count; one++) { const place = state.places[one], { key } = wanted.find((job) => job.tile === place.tile), there = regionMap.spotTrips.tripsOf(key, "there"), back = regionMap.spotTrips.tripsOf(key, "back"); if (!there || !back) return null; if (place.tile !== tile) people.push({ key, there, back, ahead: ahead[one] }); }
        const pairs = ({ trips }) => Array.from({ length: trips.length / 2 }, (nothing, at) => [trips[2 * at], trips[2 * at + 1]]);
        // Second by second: is this person there, having left home at 8:00 or later? Can they still leave now and be home by 22:00?
        const isThere = ({ there, ahead }, now) => { const from = 8 * 3600 - 3600 * ahead; return from + there.directWalk <= now || pairs(there).some(([leaves, arrives]) => leaves >= from && arrives <= now); };
        const canStay = ({ back, ahead }, now) => { const by = 22 * 3600 - 3600 * ahead; return now + back.directWalk <= by || pairs(back).some(([leaves, arrives]) => leaves >= now && arrives <= by); };
        let begin = Infinity, end = -Infinity; for (let now = 0; now <= 36 * 3600; now += 60) { if (begin === Infinity && people.every((one) => isThere(one, now))) begin = now; if (people.every((one) => canStay(one, now))) end = now; }
        let worst = 0, hours = 0; people.forEach(({ key, there }) => { const list = pairs(there), { directWalk } = there, means = regionMap.hoursAt(key, tile); if (!means) return;
          for (let hour = 0; hour < 22; hour++) { let sum = 0, isWhole = true; for (let second = 3600 * hour; second < 3600 * hour + 3600; second += 5) { const next = list.find(([leaves]) => leaves >= second); if (!next) { isWhole = false; break; } sum += Math.min(directWalk, next[1] - second); } if (isWhole) { hours++; worst = Math.max(worst, Math.abs(sum / 720 / 60 - means[hour])); } } });
        return { begin, end, worst, hours };
      }, group.ahead);
      const name = `${size}: ${group.name}: ${spot[0]}`; if (!own) { check(name, false, "no trips"); continue; }
      const minutes = (own.end - own.begin) / 60, words = (count) => `${Math.floor(count / 2)} h${count % 2 ? " 30" : ""}`, near = [-1, 0, 1].map((off) => "about " + words(Math.floor((minutes + off) / 30)));      // the recount goes by whole minutes
      if (minutes >= 61) check(`${name}: the time here is that of the recount`, near.includes(shown.value) && shown.hint === "on a day out" && shown.day.startsWith(shown.value + ", leaving from 8:00, back by 22:00"), `${shown.value} ${shown.hint} | ${shown.day} | recount ${(minutes / 60).toFixed(2)} h | ${took.toFixed(1)} s`);
      else check(`${name}: too far for all in one day, and the card says so`, shown.value === "stay the night" || /^\d of 3$/.test(shown.value), `${shown.value} ${shown.hint} | ${shown.day} | recount ${(minutes / 60).toFixed(2)} h | ${took.toFixed(1)} s`);
      check(`${name}: the trips give the page's hourly minutes`, own.hours > 20 && own.worst < 1.5, `${own.hours} hours, at most ${own.worst.toFixed(2)} min apart`);
      check(`${name}: the heading keeps its height when the time comes`, shown.height === before, `${before} px, then ${shown.height}`);
      if (shots) await tab.screenshot({ path: `${shots}/together-${size}-${GROUPS.indexOf(group)}-${group.spots.indexOf(spot)}.png` });
    }
    // The other way round the places are what one goes to, each on a day of its own.
    if (group === GROUPS[1]) {
      await tab.evaluate(() => document.querySelectorAll("#directionSwitch button")[1].click()); await done(); let there = null; const began = Date.now(); while (Date.now() - began < 120000) { there = await stayOf(); if (there && /\d|night/.test(there.value)) break; await tab.waitForTimeout(100); }
      check(`${size}: the other way round it is the time there, one place a day`, there && /^(at least \d+ h( 30)?|\d of 3|stay the night)$/.test(there.value), there && `${there.value} ${there.hint}`);
    }
    check(`${size}: ${group.name}: no script errors`, !errors.length, errors.slice(0, 2).join(" / ")); await context.close();
  }
  server.kill(); console.log(failures ? failures + " FAILED" : "all passed"); process.exit(failures ? 1 : 0);
})().catch((error) => { console.log("FAILED  " + error.message); process.exit(1); });
