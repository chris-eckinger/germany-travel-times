// 7 to 12 places on a laptop (web/regionmap.js, isByPassAlone): a program of a worker that can't be loaded, and the other days of the card against the map itself.
//     node checks/site/many_places_check.js <served folder> <page in it> [places=12] [only=lost|days]
const { chromium } = require("playwright"), { serve, address } = require("./serve.js"), fs = require("fs"), path = require("path"), [folder, page, ...rest] = process.argv.slice(2);
const given = (name, usual) => (rest.find((one) => one.startsWith(name + "=")) || name + "=" + usual).slice(name.length + 1), count = Number(given("places", 12)), only = given("only", ""), KEY = "travel-times-trial-v1"; let failed = 0;
const check = (what, isRight, more) => { if (!isRight) failed++; console.log((isRight ? "ok      " : "FAILED  ") + what + "  (" + more + ")"); };
const list = JSON.parse(fs.readFileSync(path.join(folder, page, "lists.json"))).lists.map(({ places }) => places).sort((one, other) => other.length - one.length)[0], step = Math.floor(list.length / count);
const places = list.filter((one, at) => at % step === 0).slice(0, count).map((one, at) => ({ identifierText: "", name: one.name, weight: 1 + at % 3, point: (one.point || [one.latitude * 1e7, one.longitude * 1e7]).map(Math.round) }));
(async () => {
  const server = await serve(folder), browser = await chromium.launch();
  const open = async (lost) => {
    const context = await browser.newContext({ viewport: { width: 1366, height: 800 } }), tab = await context.newPage(), errors = []; let seen = 0; tab.on("pageerror", (error) => errors.push(error.message.slice(0, 200)));
    if (lost) await context.route((url) => new RegExp("/" + lost.file + "[^/]*\\.js").test(url.pathname), (route) => (++seen === lost.which ? (lost.isSilent ? undefined : route.fulfill({ status: 503, body: "" })) : route.continue()));
    await tab.addInitScript(([key, places]) => { if (localStorage.getItem(key)) return; localStorage.setItem(key, JSON.stringify({ places, direction: "from", kindOfDay: "weekday", ticketMode: "all" })); localStorage.setItem(key + "-trials", JSON.stringify({ newdesign: "on", byHand: ["newdesign"] })); }, [KEY, places]);
    await tab.goto(address + page); return { context, tab, errors, seen: () => seen };
  };
  const done = (tab) => tab.waitForFunction((many) => { const site = globalThis.germanyTravelTimes, map = site && site.regionMap; return map && (map.state.failure || map.state.isDone && site.isComplete() && site.countedPlaces() >= many); }, count, { timeout: 120000, polling: 200 }).then(() => true, () => false);
  const look = (tab) => tab.evaluate(() => { const site = germanyTravelTimes, values = []; for (let north = 48; north < 54; north += 0.4) for (let east = 7; east < 13; east += 0.5) { const tile = site.tileAtPoint(north, east); values.push(tile < 0 ? null : site.valueOfTile(tile)); } return { failure: site.regionMap.state.failure, values }; });
  if (only !== "days") {
    let one = await open(null); await done(one.tab); const calm = await look(one.tab); check("undisturbed", !calm.failure, calm.values.filter((value) => value !== null).length + " values"); await one.context.close();
    for (const lost of [["regionhelper", 1], ["regionsearch", 1], ["tileworker", 2]].flatMap(([file, which]) => [false, true].map((isSilent) => ({ file, which, isSilent })))) {
      one = await open(lost); const ends = await done(one.tab), seen = await look(one.tab), isSame = JSON.stringify(seen.values) === JSON.stringify(calm.values);
      check(lost.file + " " + lost.which + (lost.isSilent ? " never arrives" : " can't be loaded"), ends && !seen.failure && isSame, one.seen() >= lost.which ? "finished " + ends + ", same values " + isSame + (seen.failure ? ", " + seen.failure : "") : "was not asked for so often: " + one.seen()); await one.context.close();
    }
  }
  if (only !== "lost") {
    const { tab, errors } = await open(null); await done(tab);
    await tab.evaluate(() => germanyTravelTimes.map.jumpTo({ center: [8.534, 51.195], zoom: 8 })); await tab.waitForTimeout(700); await done(tab);
    const [x, y] = await tab.evaluate(() => { const at = germanyTravelTimes.map.project([8.534, 51.195]), box = document.getElementById("map").getBoundingClientRect(); return [box.left + at.x, box.top + at.y]; }); await tab.mouse.click(x, y);
    await tab.waitForFunction(() => { const more = document.getElementById("moreButton"); return more.checkVisibility() && !more.disabled; }); await tab.click("#moreButton");
    const hours = (await tab.waitForFunction(() => { const week = germanyTravelTimes.regionMap.listWeek, found = {}; for (const day of ["friday", "saturday", "sunday"]) { const own = week.hoursOf(day); if (!own) return null; found[day] = own instanceof Map ? [...own].map(([key, one]) => [key, Array.from(one)]) : Array.from(own); } return found; }, null, { timeout: 90000, polling: 200 }).then((handle) => handle.jsonValue(), () => null));
    check("the card has the three other days", Boolean(hours), hours ? JSON.stringify(hours.saturday).slice(0, 160) : "none");
    for (const [day, label] of hours ? [["friday", "Fri"], ["saturday", "Sat"], ["sunday", "Sun"]] : []) {
      await tab.evaluate((label) => [...document.querySelectorAll("#whenBox button")].find((one) => one.textContent.includes(label)).click(), label); await tab.waitForTimeout(500); await done(tab);
      const own = await tab.evaluate(() => { const site = germanyTravelTimes, tile = site.tileAtPoint(51.195, 8.534); return site.wantedNow().map(({ key }) => { const one = site.regionMap.hoursAt(key, tile); return one && [key.split("|")[0], Array.from(one)]; }); });
      const known = new Map(hours[day].map(([key, one]) => [key.split("|")[0], one])), most = own.every((one) => one && known.has(one[0])) ? Math.max(...own.flatMap(([key, one]) => one.map((value, hour) => Math.abs(value - known.get(key)[hour])))) : NaN;
      check(day + ": the card has the hours of the map", most <= 1, own.length + " places, 24 hours each, at most " + most + " min apart");
    }
    check("no error on the page", !errors.length, errors.join(" | ") || "none");
  }
  await browser.close(); server.kill(); console.log(failed ? failed + " FAILED" : "ALL PASSED"); process.exit(failed ? 1 : 0);
})();
