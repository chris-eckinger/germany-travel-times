// Many places and points on the page by regions against the full search, every hour by itself: above all, no hour may be "no connection" where there is one.
//     node --max-old-space-size=9000 checks/site/full_search.mjs <site folder with the whole timetables> <questions.json> <answers.json>
//     node checks/site/region_many_check.js <served folder> <page in it, "page/" for the published site> <answers.json> [first=0] [count=all]
// One view per run (kind of day, ticket and direction of the first answer). About a second per point.
const fs = require("fs"), path = require("path"), playwright = require("playwright"), { serve, address } = require("./serve.js"), sleep = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));
const [folder, inFolder, answersFile, ...options] = process.argv.slice(2), given = (name, usual) => Number((options.find((one) => one.startsWith(name + "=")) || "=" + usual).split("=")[1]);
if (!answersFile) { console.log("Usage: see the first lines of this file"); process.exit(2); }
(async () => {
  const all = JSON.parse(fs.readFileSync(answersFile)), answers = all.slice(given("first", 0), given("first", 0) + given("count", all.length)), storageKey = /storageKey: "([^"]+)"/.exec(fs.readFileSync(path.join(folder, inFolder, "settings.js"), "utf8"))[1];
  const server = await serve(path.resolve(folder)), site = address + (fs.existsSync(path.join(folder, inFolder, "index.html")) ? inFolder : ""), browser = await playwright.chromium.launch(), page = await (await browser.newContext({ viewport: { width: 1100, height: 700 } })).newPage(); let hours = 0, points = 0, missing = 0, other = 0, late = 0;
  const done = async (seconds, count) => { await sleep(60); const from = Date.now(); while (Date.now() - from < 1000 * seconds) { if (await page.evaluate((count) => germanyTravelTimes.isReady() && germanyTravelTimes.isComplete() && germanyTravelTimes.countedPlaces() === count, count).catch(() => false)) return true; await sleep(40); } late++; return false; };
  await page.goto(site); await page.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady());
  try {
    for (const answer of answers) {
      await page.evaluate(([key, kept]) => { addEventListener("pagehide", () => localStorage.setItem(key, JSON.stringify(kept))); }, [storageKey, { places: [{ identifierText: answer.place, name: answer.name || "Place", weight: 1 }], direction: answer.direction, kindOfDay: answer.kindOfDay }]); await page.goto("about:blank"); await page.goto(site); await done(90, 1); const wrong = [];
      for (const [name, own] of Object.entries(answer.tiles)) {
        if (!own) continue; const [latitude, longitude] = answer.points[name]; await page.evaluate(([latitude, longitude]) => germanyTravelTimes.map.jumpTo({ center: [longitude, latitude], zoom: 11 }), [latitude, longitude]); await done(60, 1);
        const shown = await page.evaluate(([latitude, longitude]) => { const { tiles, regionMap, wantedNow } = germanyTravelTimes, tile = tiles.at(latitude, longitude), found = tile < 0 ? null : regionMap.hoursAt(wantedNow()[0].key, tile); return { id: tile < 0 ? null : tiles.idText(tile), hours: found ? Array.from(found) : null }; }, [latitude, longitude]); points++;
        if (shown.id !== own.id || !shown.hours) { other++; wrong.push(`${name}: ${shown.id !== own.id ? "another tile" : "no hours"}`); continue; }
        shown.hours.forEach((minutes, hour) => { hours++; const expected = own.hours[hour]; if (minutes === expected) return; if (minutes >= 1440) missing++; else other++; wrong.push(`${name} at ${hour} h: ${minutes >= 1440 ? "no connection" : minutes}, full search ${expected}`); });
      }
      console.log(`${answer.name || answer.place}: ${wrong.length ? `${wrong.length} different: ${wrong.slice(0, 5).join("; ")}` : "all the same"}`);
    }
  } finally { await browser.close(); server.kill(); }
  console.log(`${points} points, ${hours} hours compared: ${missing} hours wrongly without a connection, ${other} other differences, ${late} views not finished in time`); process.exit(missing || other || late ? 1 : 0);
})().catch((error) => { console.error(error); process.exit(1); });
