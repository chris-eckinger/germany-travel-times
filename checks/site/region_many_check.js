// Many places and points on the page by regions against the full search, every hour by itself: above all, no hour may be "no connection" where there is one.
//     node --max-old-space-size=9000 checks/site/full_search.mjs <site folder with the whole timetables> <questions.json> <answers.json>
//     node checks/site/region_many_check.js <served folder> <page in it, "page/" for the published site> <answers.json> [first=0] [count=all]
//     node checks/site/region_many_check.js <served folder> <page in it> <answers.json> together=3 rounds=20 [seed=1] [names=Strasbourg,Venlo,Berlin] [turning]
// together: so many places at once, drawn at random, nothing kept from before, and the map jumps, zooms and is dragged while they are worked out (jobs of
// the helpers that get mixed up would show as wrong values). Then every place is compared at 8 points.
// One view per run (kind of day, ticket and direction of the first answer). About a second per point.
const fs = require("fs"), path = require("path"), playwright = require("playwright"), { serve, address } = require("./serve.js"), sleep = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));
const pageFile = (folder, name) => { let list = []; try { list = JSON.parse(fs.readFileSync(path.join(folder, "files.json"), "utf8")); } catch (error) { /* names without a mark */ } const [stem, ending] = name.split("."), marked = list.find((one) => new RegExp(`^${stem}-[0-9a-f]{10}\\.${ending}$`).test(one)); return path.join(folder, marked || name); };      // published files carry a mark in their names
const [folder, inFolder, answersFile, ...options] = process.argv.slice(2), given = (name, usual) => Number((options.find((one) => one.startsWith(name + "=")) || "=" + usual).split("=")[1]);
if (!answersFile) { console.log("Usage: see the first lines of this file"); process.exit(2); }
(async () => {
  const all = JSON.parse(fs.readFileSync(answersFile)), answers = all.slice(given("first", 0), given("first", 0) + given("count", all.length)), storageKey = /storageKey: "([^"]+)"/.exec(fs.readFileSync(pageFile(path.join(folder, inFolder), "settings.js"), "utf8"))[1];
  if (given("together", 1) > 1 && new Set(answers.map((one) => one.direction)).size > 1) throw new Error("together= wants answers of one direction only: the page shows one direction for all places");
  const server = await serve(path.resolve(folder)), site = address + (fs.existsSync(path.join(folder, inFolder, "index.html")) ? inFolder : ""), browser = await playwright.chromium.launch(), page = await (await browser.newContext({ viewport: { width: 1100, height: 700 } })).newPage(); let random = given("seed", 1); const next = () => (random = (random * 48271) % 2147483647) / 2147483647, together = given("together", 1); let hours = 0, points = 0, missing = 0, other = 0, late = 0;
  const done = async (seconds, count) => { await sleep(60); const from = Date.now(); while (Date.now() - from < 1000 * seconds) { if (await page.evaluate((count) => germanyTravelTimes.isReady() && germanyTravelTimes.isComplete() && germanyTravelTimes.countedPlaces() === count, count).catch(() => false)) return true; await sleep(40); } late++; return false; };
  await page.goto(site); await page.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady());
  try {
    for (let round = 0; together > 1 && round < given("rounds", 20); round++) {
      const pool = [...answers], named = (options.find((one) => one.startsWith("names=")) || "names=").slice(6).split(",").filter(Boolean), chosen = named.length ? named.map((name) => answers.find((one) => one.name === name)) : Array.from({ length: together }, () => pool.splice(Math.floor(next() * pool.length), 1)[0]), wrong = [], cities = Object.entries(chosen[0].points).filter(([name]) => chosen.every((one) => one.tiles[name]));
      await page.evaluate(async ([key, kept]) => { for (const name of await caches.keys()) if (/kept/.test(name)) await caches.delete(name); addEventListener("pagehide", () => localStorage.setItem(key, JSON.stringify(kept))); }, [storageKey, { places: chosen.map((one) => ({ identifierText: one.place, name: one.name || "Place", weight: 1 })), direction: chosen[0].direction, kindOfDay: chosen[0].kindOfDay, ticketMode: chosen[0].ticketMode || "all" }]);
      await page.goto("about:blank"); await page.goto(site); await page.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.map); let moves = 0; const from = Date.now();
      while (Date.now() - from < 90000 && !await page.evaluate((count) => germanyTravelTimes.isReady() && germanyTravelTimes.isComplete() && germanyTravelTimes.countedPlaces() === count, together).catch(() => false)) {
        const [latitude, longitude] = cities[Math.floor(next() * cities.length)][1], zoom = 5 + 6 * next(); await page.evaluate(([latitude, longitude, zoom, slowly]) => germanyTravelTimes.map[slowly ? "easeTo" : "jumpTo"]({ center: [longitude, latitude], zoom, duration: 400 }), [latitude, longitude, zoom, moves % 2]); moves++; await sleep(100 + 500 * next());
        if (options.includes("turning") && next() < 0.6) await page.evaluate((direction) => document.querySelector(`#directionSwitch button[data-value="${direction}"]`).click(), next() < 0.5 ? "to" : "from");      // From/To pressed quickly
        if (Date.now() - from > 20000) break;      // in the end it must be able to finish
      }
      if (options.includes("turning")) await page.evaluate((direction) => document.querySelector(`#directionSwitch button[data-value="${direction}"]`).click(), chosen[0].direction);
      const seconds = (Date.now() - from) / 1000; if (!await done(90, together)) wrong.push("not finished");
      for (let number = 0; number < 8; number++) {
        const [name, [latitude, longitude]] = cities.splice(Math.floor(next() * cities.length), 1)[0]; await page.evaluate(([latitude, longitude]) => germanyTravelTimes.map.jumpTo({ center: [longitude, latitude], zoom: 11 }), [latitude, longitude]); await done(60, together); points++;
        const shown = await page.evaluate(([latitude, longitude]) => { const { tiles, regionMap, wantedNow } = germanyTravelTimes, tile = tiles.at(latitude, longitude); return tile < 0 ? [] : wantedNow().map((one) => [tiles.idText(one.tile), Array.from(regionMap.hoursAt(one.key, tile) || [])]); }, [latitude, longitude]);
        for (const one of chosen) { const own = shown.find(([place]) => place === one.place); if (!own || own[1].length !== 24) { other++; wrong.push(`${one.name} > ${name}: no hours`); continue; } own[1].forEach((minutes, hour) => { hours++; const expected = one.tiles[name].hours[hour]; if (minutes === expected) return; if (minutes >= 1440) missing++; else other++; wrong.push(`${one.name} > ${name} at ${hour} h: ${minutes >= 1440 ? "no connection" : minutes}, full search ${expected}`); }); }
      }
      console.log(`${chosen.map((one) => one.name).join(" + ")}, ${moves} moves in ${seconds.toFixed(0)} s: ${wrong.length ? `${wrong.length} different: ${wrong.slice(0, 5).join("; ")}` : "all the same"}`);
    }
    if (together === 1) for (const answer of answers) {
      await page.evaluate(([key, kept]) => { addEventListener("pagehide", () => localStorage.setItem(key, JSON.stringify(kept))); }, [storageKey, { places: [{ identifierText: answer.place, name: answer.name || "Place", weight: 1 }], direction: answer.direction, kindOfDay: answer.kindOfDay, ticketMode: answer.ticketMode || "all" }]); await page.goto("about:blank"); await page.goto(site); await done(90, 1); const wrong = [];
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
