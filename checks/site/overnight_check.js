// The trials "Until when the same day" and "There before dark": the lines on the card against the page's hourly times, which come from another part of the calculation.
//   node checks/site/overnight_check.js <served folder> <page in it> [folder for pictures] [only=<scene>]
const { chromium } = require("playwright"), { serve, address } = require("./serve.js");
const [folder, page = "", pictures] = process.argv.slice(2).filter((one) => !one.startsWith("only=")), only = (process.argv.find((one) => one.startsWith("only=")) || "").slice(5);
const SCENES = {
  britain: { size: "phone", places: [["London", -0.1239, 51.5308]], direction: "from", areas: [[-4.0, 52.5, 7.5], [-1.2, 52.2, 8]] },
  norway: { size: "phone", places: [["Oslo", 10.7528, 59.9107]], direction: "from", areas: [[6.5, 61, 7]] },
  romania: { size: "laptop", places: [["București", 26.0747, 44.4465]], direction: "to", areas: [[23.6, 46.6, 7.2]] },
  czechia: { size: "laptop", places: [["Praha", 14.4357, 50.0833], ["Brno", 16.6128, 49.1907]], direction: "from", isRare: true, areas: [[17.9, 49.7, 8]] },
  calais: { size: "laptop", places: [["Calais", 1.8509, 50.9537]], direction: "from", day: "sunday", areas: [[1.2, 51.2, 9]], named: ["Dover", 51.1257, 1.3053] },
  freiburg: { size: "laptop", places: [["Freiburg", 7.8421, 47.9977]], direction: "from", areas: [[7.95, 47.85, 9.5]], named: ["Todtnauberg", 47.8527, 7.944] },
  border: { size: "laptop", places: [["Hamburg", 10.0079, 53.5528]], direction: "from", isRare: true, day: "saturday", areas: [[13.6, 55.9, 7.6]] },
};
const HOUR = 60;
let checked = 0, failed = 0;
const check = (what, isGood, seen = "") => { checked++; if (!isGood) failed++; console.log((isGood ? "ok      " : "FAILED  ") + what + (seen ? "  (" + seen + ")" : "")); };
(async () => {
  const server = await serve(folder), browser = await chromium.launch();
  for (const [name, { size, places, direction, day = "weekday", areas, named, isRare }] of Object.entries(SCENES)) {
    if (only && only !== name) continue;
    const context = await browser.newContext(size === "phone" ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } : { viewport: { width: 1366, height: 900 } }), tab = await context.newPage(), errors = [];
    await context.route((url) => !address.includes(url.hostname), (route) => route.abort()); tab.on("pageerror", (error) => errors.push(error.message));
    try {
      const own = places.map(([title, east, north]) => ({ identifierText: "", name: title, weight: 1, point: [Math.round(north * 1e7), Math.round(east * 1e7)] }));
      await tab.addInitScript(([kept, to, kindOfDay]) => { for (const key of ["travel-times-trial-v1", "germany-travel-times-v1"]) localStorage.setItem(key, JSON.stringify({ places: kept, direction: to, kindOfDay })); }, [own, direction, day]);
      await tab.goto(address + page + "#trials=1&overnight=on&daylight=on"); await tab.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady(), null, { timeout: 60000 });
      const cards = [];
      for (const area of areas) {
        await tab.evaluate(([lng, lat, z]) => germanyTravelTimes.map.jumpTo({ center: [lng, lat], zoom: z }), area); await tab.waitForTimeout(1500);
        await tab.waitForFunction((count) => germanyTravelTimes.countedPlaces() === count && germanyTravelTimes.isComplete(), own.length, { timeout: 90000 });
        cards.push(...await tab.evaluate(async (named) => {
          const { tiles, map, regionMap, wantedNow } = germanyTravelTimes, { allTowns } = await import("./towns.js"), box = map.getBounds(), known = [];
          let towns = (await allTowns()).filter((one) => box.contains([one.longitude, one.latitude])); await tiles.bring(towns.map((one) => [one.latitude, one.longitude]));
          towns = towns.filter((one) => tiles.at(one.latitude, one.longitude) >= 0).map((one) => [Math.sin(one.latitude * 9999 + one.longitude), one]).sort((one, other) => one[0] - other[0]).slice(0, 50).map((one) => one[1]);
          if (named) { await tiles.bring([[named[1], named[2]]]); towns.unshift({ name: named[0], latitude: named[1], longitude: named[2] }); }
          for (const town of towns) {
            const tile = tiles.at(town.latitude, town.longitude), at = { lng: town.longitude, lat: town.latitude }; map.fire("click", { lngLat: at, point: map.project(at), originalEvent: new MouseEvent("click") });
            for (let tries = 0; tries < 80 && !wantedNow().every((job) => regionMap.endWalksAt(job.key, tile) && regionMap.tripsAt(job.key, tile)); tries++) await new Promise((done) => setTimeout(done, 50));
            await new Promise((done) => setTimeout(done, 60)); const line = document.querySelector("#selectionValues .overnightLine");
            const light = document.querySelector("#selectionValues .daylightLine");
            known.push({ name: town.name, line: line ? line.textContent : "", light: light ? light.textContent : "", ahead: germanyTravelTimes.aheadAt(tile), places: wantedNow().map((job) => ({ tile: job.tile, ahead: germanyTravelTimes.aheadAt(job.tile), name: job.name, hours: [...(regionMap.hoursAt(job.key, tile) || [])], trips: [...((regionMap.tripsAt(job.key, tile) || {}).trips || [])] })) });
          }
          return known;
        }, named));
      }
      const said = cards.filter((one) => one.line); console.log("        " + name + ": " + said.length + " of " + cards.length + " towns; " + said.filter((_, at) => at % Math.ceil(said.length / 5) === 0).map((one) => one.name + ": " + one.line).join(" | "));
      if (named || isRare) console.log("        " + (named ? named[0] : cards[0].name) + ": " + (cards[0].line || "no line") + " | " + cards[0].light); else check(name + ": some towns have the line", said.length > 0, said.length + " of " + cards.length);
      const wrong = [];
      for (const one of said) {
        const [, hour, minute, arriveHour, arriveMinute, nextHour, nextMinute] = /if you leave by (\d+):(\d\d) \(arrives (\d+):(\d\d)\)\. After that not before (\d+):(\d\d)/.exec(one.line).map(Number), leave = 60 * hour + minute, own = one.places.find((place) => one.line.includes(place.name)) || one.places[0], [start, goal] = direction === "from" ? [own.ahead, one.ahead] : [one.ahead, own.ahead];
        // Whole hours before the last trip arrive by 2:00, whole hours after it not before 4:00; the hour of the last trip itself holds both.
        const central = leave - 60 * start, before = own.hours.map((time, at) => [at, time]).filter(([at]) => at + start >= 6 && HOUR * (at + 1) <= central), after = own.hours.map((time, at) => [at, time]).filter(([at]) => HOUR * at >= central + 75 && at < 24);
        // The single trips come from another function of the worker than the line: the one named is there, none follows that is the same day or of about the usual length, and the next one arrives as said.
        const trips = own.trips.flatMap((_, at, all) => (at % 2 ? [] : [[all[at] / 60, all[at + 1] / 60]])), lengths = trips.filter(([from]) => from + 60 * start >= 360 && from < 1200).map(([from, to]) => to - from).sort((first, second) => first - second), usual = lengths[lengths.length >> 1];
        const isAt = (seen, said) => Math.abs((((seen - said) % 1440) + 2160) % 1440 - 720) <= 1.5, last = trips.findLastIndex(([, to]) => to + 60 * goal <= 26 * 60), [from, to] = trips[last] || [], later = trips.slice(last + 1);
        const isTrue = last >= 0 && later.length && isAt(from + 60 * start, leave) && isAt(to + 60 * goal, 60 * arriveHour + arriveMinute) && isAt(later[0][1] + 60 * goal, 60 * nextHour + nextMinute) && later[0][1] + 60 * goal >= 28 * 60 && later.every(([one, other]) => one >= 28 * 60 || (direction === "from" && one >= 1440 ? other - 1.2 * usual >= 28 * 60 : other - one > 1.2 * usual));
        if (!isTrue || before.some(([at, time]) => HOUR * (at + goal) + time > 26 * HOUR + 60) || after.some(([at, time]) => HOUR * (at + 1 + goal) + time < 28 * HOUR)) wrong.push(one.name + ": " + one.line + " [" + trips.slice(-6).map((trip) => trip.map(Math.round).join(">")).join(" ") + "; usual " + usual + "]");
      }
      check(name + ": the hourly times say the same", !wrong.length, wrong.slice(0, 3).join(" | "));
      // Before dark: whole hours up to that moment arrive before sunset, whole hours after it later.
      const bright = cards.filter((one) => /if you leave by/.test(one.light)), late = []; console.log("        " + name + ": " + cards.filter((one) => one.light).length + " with daylight; " + cards.filter((one) => one.light).slice(0, 4).map((one) => one.name + ": " + one.light).join(" | "));
      for (const one of bright) {
        const [, sunHour, sunMinute, hour, minute, arriveHour, arriveMinute] = /before sunset, (\d+):(\d\d), if you leave by (\d+):(\d\d) \(arrives (\d+):(\d\d)\)/.exec(one.light), own = one.places.find((place) => one.light.includes(place.name)) || one.places[0], [start, goal] = direction === "from" ? [own.ahead, one.ahead] : [one.ahead, own.ahead];
        const sunset = 60 * sunHour + +sunMinute - 60 * goal, leave = 60 * hour + +minute - 60 * start;
        const arrive = 60 * arriveHour + +arriveMinute - 60 * goal, isNamed = own.trips.some((from, at) => at % 2 === 0 && Math.abs(from / 60 - leave) <= 1.5 && Math.abs(own.trips[at + 1] / 60 - arrive) <= 1.5), isLater = own.trips.some((from, at) => at % 2 === 0 && from / 60 > leave + 1.5 && own.trips[at + 1] / 60 <= sunset - 6);
        if (!isNamed || isLater || arrive > sunset - 3 || own.hours.some((time, at) => HOUR * at >= leave + 75 && HOUR * (at + 1) + time < sunset - 1)) late.push(one.name + ": " + one.light + " [" + own.trips.map((time) => Math.round(time / 60)).join(" ") + "]");
      }
      check(name + ": before dark, the hourly times say the same", !late.length && cards.some((one) => one.light), late.slice(0, 3).join(" | "));
      if (pictures) await tab.screenshot({ path: pictures + "/overnight-" + name + ".png" });
      check(name + ": no error on the page", !errors.length, errors.join(" | "));
    } catch (error) { failed++; console.log("STOPPED: " + name + ": " + error.message.split("\n")[0]); }
    await context.close();
  }
  await browser.close(); server.kill(); console.log(failed ? "FAILED: " + failed + " of " + checked : "ALL " + checked + " PASSED"); process.exit(failed ? 1 : 0);
})();
