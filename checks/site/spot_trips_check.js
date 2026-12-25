// The trips of a tapped spot to all places (web/spottrips.js): how long they take, the memory of the page, and whether they are the trips of the places' own searches.
//   node checks/site/spot_trips_check.js <served folder> <page in it> [laptop|phone] [places=49] [direction=from|to] [kind=weekday] [spots=4]
// Short lists: each trip is compared with the place's own search (tripsAt); every list: the trips against the 24 minutes of the map's own evaluation, the split against the time, and each shared ride against both trips.
const { chromium } = require("playwright"), { serve, address } = require("./serve.js"), fs = require("fs"), path = require("path"), { execSync } = require("child_process");
const [folder, page, ...rest] = process.argv.slice(2), given = (name, usual) => (rest.find((one) => one.startsWith(name + "=")) || name + "=" + usual).slice(name.length + 1), isPhone = rest.includes("phone"), count = Number(given("places", 49));
const memory = () => Math.round(execSync("ps -eo rss,args --no-headers").toString().split("\n").filter((line) => line.includes("--type=renderer")).reduce((sum, line) => sum + Number(line.trim().split(" ")[0]), 0) / 1024);
const lists = JSON.parse(fs.readFileSync(path.join(folder, page, "lists.json"))).lists.map(({ places }) => places).sort((one, other) => other.length - one.length)[0], step = Math.max(1, Math.floor(lists.length / count));
const places = lists.filter((one, at) => at % step === 0).slice(0, count).map((one) => ({ identifierText: "", name: one.name, weight: 1, point: (one.point || [one.latitude * 1e7, one.longitude * 1e7]).map(Math.round) }));
const SPOTS = [["Fulda", 50.5547, 9.684], ["Winterberg", 51.195, 8.534], ["Husum", 54.476, 9.055], ["Uckermark", 53.2, 13.7], ["Strasbourg", 48.585, 7.735], ["Hamburg", 53.553, 10.006]].slice(0, Number(given("spots", 4)));
let failed = 0; const check = (what, isRight, more) => { if (!isRight) failed++; console.log((isRight ? "ok      " : "FAILED  ") + what + "  (" + more + ")"); };
(async () => {
  const server = await serve(folder), browser = await chromium.launch(), context = await browser.newContext(isPhone ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1366, height: 800 } }), tab = await context.newPage(), errors = [];
  tab.on("pageerror", (error) => errors.push(error.stack.slice(0, 300))); let most = 0; const timer = setInterval(() => { most = Math.max(most, memory()); }, 200);
  await tab.addInitScript((kept) => { for (const name of ["travel-times-trial-v1", "germany-travel-times-v1"]) if (!localStorage.getItem(name)) localStorage.setItem(name, JSON.stringify(kept)); if (!localStorage.getItem("travel-times-trial-v1-trials")) localStorage.setItem("travel-times-trial-v1-trials", JSON.stringify({ newdesign: "on", byHand: ["newdesign"] })); }, { places, direction: given("direction", "from"), kindOfDay: given("kind", "weekday"), ticketMode: "all" });
  await tab.goto(address + page);
  const done = async () => { await tab.waitForTimeout(500); await tab.waitForFunction((many) => { const site = globalThis.germanyTravelTimes; return site && site.regionMap && site.regionMap.state.isDone && !site.regionMap.searchesLeft() && !site.regionMap.describeList() && site.countedPlaces() >= many; }, Math.floor(0.9 * places.length), { timeout: 600000, polling: 200 }); };
  await done(); const opening = most; await tab.waitForTimeout(9000); const all = [];
  for (const [name, latitude, longitude] of SPOTS) {
    await tab.evaluate(([north, east]) => germanyTravelTimes.map.jumpTo({ center: [east, north], zoom: 9 }), [latitude, longitude]); await tab.waitForTimeout(600); await done(); most = 0;
    // As a visitor asks: a tap on the spot, then "More". The card takes back every question of a spot that is not chosen.
    const [x, y] = await tab.evaluate(([north, east]) => { const at = germanyTravelTimes.map.project([east, north]), box = document.getElementById("map").getBoundingClientRect(); return [box.left + at.x, box.top + at.y]; }, [latitude, longitude]);
    if (isPhone) await tab.touchscreen.tap(x, y); else await tab.mouse.click(x, y); await tab.waitForFunction(() => { const more = document.getElementById("moreButton"); return more.checkVisibility() && !more.disabled; }, null, { timeout: 60000 });
    const found = await tab.evaluate(async ([north, east]) => {
      const site = germanyTravelTimes, map = site.regionMap, tile = site.tileAtPoint(north, east), jobs = site.wantedNow(), keys = jobs.map(({ key }) => key), needs = ["there", "back", "followed"], at = performance.now(), after = {};
      const wait = async (ready, limit) => { while (!ready()) { if (performance.now() - at > limit) return false; await new Promise((resolve) => setTimeout(resolve, 20)); } return true; };
      if (document.querySelector(".nd-story")?.checkVisibility() !== true) document.getElementById("moreButton").click(); await wait(() => { for (const need of needs) if (!after[need] && map.spotTrips.stateOf(need) !== "coming") after[need] = map.spotTrips.stateOf(need) === "here" ? Math.round((performance.now() - at) / 100) / 10 : "failed"; return needs.every((need) => after[need]); }, 180000);
      const trips = map.spotTrips, shares = Array.from({ length: 24 }, (none, hour) => (hour >= 6 && hour < 22 ? 1 / 16 : 0)), out = { after, times: trips.times.slice(-needs.length).map((one) => one.need + " " + one.seconds.toFixed(1) + (one.asked ? " (" + one.asked + " trips, " + Math.round(one.memoryBytes / 1e6) + " MB)" : "")), trips: 0, wrongTrips: 0, compared: 0, wrongHours: 0, hours: 0, known: 1, splitOff: 0, valueOff: 0, shared: 0, wrongShared: 0, samples: [] };
      if (!map.isLong()) await wait(() => keys.every((key) => map.tripsAt(key, tile)), 240000);
      for (const key of keys) for (const need of ["there", "back"]) {
        const own = trips.tripsOf(key, need); if (!own) { out.wrongTrips++; continue; } out.trips += own.trips.length / 2;
        const hours = trips.hoursOf(key, need); if (!hours) continue;
        // The mean of each hour from the trips themselves, second by second, against the engine's.
        let next = 0; for (let hour = 0; hour < 24; hour++) { let sum = 0; for (let second = 3600 * hour; second < 3600 * hour + 3600; second += 1) { while (next < own.trips.length && own.trips[next] < second) next += 2; sum += Math.min(own.directWalk, next < own.trips.length ? own.trips[next + 1] - second : 86400); } out.hours++; if (Math.abs(sum / 216000 - hours[hour]) > 1.01 && hours[hour] < 1440) out.wrongHours++; }
      }
      for (const key of keys) {
        const spent = trips.spentOf(key, shares), hours = trips.hoursOf(key, "there") || null; if (!spent) { out.known = 0; continue; }
        out.known = Math.min(out.known, spent.known); out.splitOff = Math.max(out.splitOff, spent.known > 0.999 ? Math.abs(spent.before + spent.change + spent.walk + spent.ride - spent.total) : 0);
        if (hours) out.valueOff = Math.max(out.valueOff, Math.abs(spent.total / 60 - shares.reduce((sum, share, hour) => sum + share * hours[hour], 0)));
      }
      // Everybody's first trip after 9:00.
      const people = keys.map((key) => { const own = trips.tripsOf(key, "there").trips, first = own.findIndex((leaves, index) => index % 2 === 0 && leaves >= 32400); return { key, trip: first < 0 ? null : [own[first], own[first + 1]] }; }).filter(({ trip }) => trip), shared = trips.sharedRides(people);
      out.shared = new Set(shared.map(({ one, other }) => one + other)).size; out.sharedHours = Math.round(shared.reduce((sum, { leaves, arrives }) => sum + arrives - leaves, 0) / 3600); for (const { one, other, leaves, arrives } of shared) for (const key of [one, other]) { const rides = trips.ridesOf(key, people.find((person) => person.key === key).trip); if (!rides.some((ride) => ride.leaves <= leaves && ride.arrives >= arrives)) out.wrongShared++; }
      if (!map.isLong()) {
        // The same trips from the place's own search: a search of the spot is asked for by its other name.
        const own = keys.map((key) => map.tripsAt(key, tile)); out.own = own.map((one) => Array.from(one.trips)); out.found = keys.map((key) => { const list = trips.listOf(key, "there"); return list && Array.from(list); });
      }
      return out;
    }, [latitude, longitude]);
    let compared = 0, different = 0; if (found.own) found.own.forEach((flat, at) => { const pairs = (list) => list.flatMap((leaves, index) => (index % 2 ? [] : leaves < 86400 ? [leaves + ">" + list[index + 1]] : [])), own = new Set(pairs(flat)), other = found.found[at] && new Set(pairs(found.found[at])); if (!other) return; compared += own.size; different += [...own].filter((one) => !other.has(one)).length + [...other].filter((one) => !own.has(one)).length; });
    all.push(found.after); console.log(name + ": after the tap " + JSON.stringify(found.after) + "; " + found.times.join(", ") + "; page at most " + most + " MB");
    check(name + ": everything came", Object.values(found.after).every((one) => one !== "failed") && Object.keys(found.after).length === 3 && !found.wrongTrips, found.trips + " trips");
    if (found.own) check(name + ": the trips of the places' own searches", compared > 0 && !different, compared + " compared, " + different + " different");
    check(name + ": the trips give the hours of the engine", !found.wrongHours && found.hours > 0, found.hours + " hours, " + found.wrongHours + " more than a minute off");
    check(name + ": the split adds up to the time", found.known > 0.999 && found.splitOff < 1 && found.valueOff < 1, "known " + found.known.toFixed(3) + ", split off by " + found.splitOff.toFixed(1) + " s, time by " + found.valueOff.toFixed(2) + " min");
    check(name + ": shared rides lie in the trips of both", !found.wrongShared, found.shared + " pairs, together " + found.sharedHours + " hours");
    await tab.evaluate(() => document.getElementById("moreButton").click()); await tab.keyboard.press("Escape"); await tab.waitForTimeout(500);
  }
  // Another spot ends the work of the one before.
  const at = await tab.evaluate(([north, east]) => { const site = germanyTravelTimes; site.map.jumpTo({ center: [east, north], zoom: 9 }); const at = site.map.project([east, north]), box = document.getElementById("map").getBoundingClientRect(); return [box.left + at.x, box.top + at.y]; }, [SPOTS[0][1] + 0.3, SPOTS[0][2] + 0.3]); await tab.waitForTimeout(600); await done();
  if (isPhone) await tab.touchscreen.tap(...at); else await tab.mouse.click(...at); await tab.waitForFunction(() => { const more = document.getElementById("moreButton"); return more.checkVisibility() && !more.disabled; }); await tab.click("#moreButton");
  const isBegun = await tab.waitForFunction(() => germanyTravelTimes.regionMap.spotTrips.isBusy(), null, { timeout: 20000, polling: 20 }).then(() => true, () => false); await tab.click("#moreButton"); await tab.keyboard.press("Escape"); await tab.waitForTimeout(300);
  const other = [isBegun, await tab.evaluate(() => germanyTravelTimes.regionMap.spotTrips.isBusy())].join(); check("letting go of the spot ends the search", other === "true,false", other);
  check("no error on the page", !errors.length, errors.slice(0, 3).join(" ") || "none"); console.log("page while opening at most " + opening + " MB, " + (isPhone ? "phone" : "laptop") + ", " + places.length + " places");
  clearInterval(timer); await browser.close(); server.kill(); console.log(failed ? "FAILED: " + failed : "ALL PASSED"); process.exit(failed ? 1 : 0);
})();
