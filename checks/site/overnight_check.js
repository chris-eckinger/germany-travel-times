// The trials "Until when the same day" and "There before dark": the lines on the card against the page's hourly times, which come from another part of the calculation.
//   node checks/site/overnight_check.js <served folder> <page in it> [folder for pictures] [only=<scene>]
const { chromium } = require("playwright"), { serve, address } = require("./serve.js");
const [folder, page = "", pictures] = process.argv.slice(2).filter((one) => !one.startsWith("only=")), only = (process.argv.find((one) => one.startsWith("only=")) || "").slice(5);
const SCENES = {
  britain: { size: "phone", places: [["London", -0.1239, 51.5308]], direction: "from", areas: [[-4.0, 52.5, 7.5], [-1.2, 52.2, 8]] },
  norway: { size: "phone", places: [["Oslo", 10.7528, 59.9107]], direction: "from", areas: [[6.5, 61, 7]] },
  romania: { size: "laptop", places: [["București", 26.0747, 44.4465]], direction: "to", areas: [[23.6, 46.6, 7.2]] },
  czechia: { size: "laptop", places: [["Praha", 14.4357, 50.0833], ["Brno", 16.6128, 49.1907]], direction: "from", areas: [[17.9, 49.7, 8]] },
  border: { size: "laptop", places: [["Hamburg", 10.0079, 53.5528]], direction: "from", day: "saturday", areas: [[13.6, 55.9, 7.6]] },
};
const HOUR = 60;
let checked = 0, failed = 0;
const check = (what, isGood, seen = "") => { checked++; if (!isGood) failed++; console.log((isGood ? "ok      " : "FAILED  ") + what + (seen ? "  (" + seen + ")" : "")); };
const minutesOf = (text) => { const found = /(?:(\d+) h ?)?(\d+)?/.exec(text); return 60 * (found[1] || 0) + +(found[2] || 0); };
(async () => {
  const server = await serve(folder), browser = await chromium.launch();
  for (const [name, { size, places, direction, day = "weekday", areas }] of Object.entries(SCENES)) {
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
        cards.push(...await tab.evaluate(async () => {
          const { tiles, map, regionMap, wantedNow } = germanyTravelTimes, { allTowns } = await import("./towns.js"), box = map.getBounds(), known = [];
          let towns = (await allTowns()).filter((one) => box.contains([one.longitude, one.latitude])); await tiles.bring(towns.map((one) => [one.latitude, one.longitude]));
          towns = towns.filter((one) => tiles.at(one.latitude, one.longitude) >= 0).map((one) => [Math.sin(one.latitude * 9999 + one.longitude), one]).sort((one, other) => one[0] - other[0]).slice(0, 50).map((one) => one[1]);
          for (const town of towns) {
            const tile = tiles.at(town.latitude, town.longitude), at = { lng: town.longitude, lat: town.latitude }; map.fire("click", { lngLat: at, point: map.project(at), originalEvent: new MouseEvent("click") });
            for (let tries = 0; tries < 40 && !wantedNow().every((job) => regionMap.endWalksAt(job.key, tile)); tries++) await new Promise((done) => setTimeout(done, 50));
            await new Promise((done) => setTimeout(done, 60)); const line = document.querySelector("#selectionValues .overnightLine");
            const light = document.querySelector("#selectionValues .daylightLine");
            known.push({ name: town.name, line: line ? line.textContent : "", light: light ? light.textContent : "", ahead: germanyTravelTimes.aheadAt(tile), places: wantedNow().map((job) => ({ tile: job.tile, ahead: germanyTravelTimes.aheadAt(job.tile), name: job.name, hours: [...(regionMap.hoursAt(job.key, tile) || [])] })) });
          }
          return known;
        }));
      }
      const said = cards.filter((one) => one.line); console.log("        " + name + ": " + said.length + " of " + cards.length + " towns; " + said.filter((_, at) => at % Math.ceil(said.length / 5) === 0).map((one) => one.name + ": " + one.line).join(" | "));
      check(name + ": some towns have the line", said.length > 0, said.length + " of " + cards.length);
      const wrong = [];
      for (const one of said) {
        const [, length, hour, minute] = /about (.*) if you leave by (\d+):(\d\d)/i.exec(one.line), leave = 60 * hour + +minute, own = one.places.find((place) => one.line.includes(place.name)) || one.places[0], [start, goal] = direction === "from" ? [own.ahead, one.ahead] : [one.ahead, own.ahead];
        // Whole hours before the last trip arrive by 2:00, whole hours after it not before 4:00; the hour of the last trip itself holds both.
        const central = leave - 60 * start, before = own.hours.map((time, at) => [at, time]).filter(([at]) => at + start >= 6 && HOUR * (at + 1) <= central), after = own.hours.map((time, at) => [at, time]).filter(([at]) => HOUR * at >= central + 75 && at < 24);
        const mean = before.reduce((sum, [, time]) => sum + time, 0) / before.length;
        if (before.some(([at, time]) => HOUR * (at + goal) + time > 26 * HOUR + 60) || after.some(([at, time]) => HOUR * (at + 1 + goal) + time < 28 * HOUR) || (before.length > 2 && Math.abs(mean - minutesOf(length)) > 0.08 * mean + 10)) wrong.push(one.name + ": " + one.line + " [" + own.hours.map((time) => Math.round(time)).join(" ") + "]");
      }
      check(name + ": the hourly times say the same", !wrong.length, wrong.slice(0, 3).join(" | "));
      // Before dark: whole hours up to that moment arrive before sunset, whole hours after it later.
      const bright = cards.filter((one) => /if you leave by/.test(one.light)), late = []; console.log("        " + name + ": " + cards.filter((one) => one.light).length + " with daylight; " + cards.filter((one) => one.light).slice(0, 4).map((one) => one.name + ": " + one.light).join(" | "));
      for (const one of bright) {
        const [, sunHour, sunMinute, hour, minute] = /before sunset, (\d+):(\d\d), if you leave by (\d+):(\d\d)/.exec(one.light), own = one.places.find((place) => one.light.includes(place.name)) || one.places[0], [start, goal] = direction === "from" ? [own.ahead, one.ahead] : [one.ahead, own.ahead];
        const sunset = 60 * sunHour + +sunMinute - 60 * goal, leave = 60 * hour + +minute - 60 * start;
        if (own.hours.some((time, at) => (HOUR * (at + 1) <= leave && HOUR * at + time > sunset + 30) || (HOUR * at >= leave + 75 && HOUR * (at + 1) + time < sunset - 1))) late.push(one.name + ": " + one.light + " [" + own.hours.map((time) => Math.round(time)).join(" ") + "]");
      }
      check(name + ": before dark, the hourly times say the same", !late.length && cards.some((one) => one.light), late.slice(0, 3).join(" | "));
      if (pictures) await tab.screenshot({ path: pictures + "/overnight-" + name + ".png" });
      check(name + ": no error on the page", !errors.length, errors.join(" | "));
    } catch (error) { failed++; console.log("STOPPED: " + name + ": " + error.message.split("\n")[0]); }
    await context.close();
  }
  await browser.close(); server.kill(); console.log(failed ? "FAILED: " + failed + " of " + checked : "ALL " + checked + " PASSED"); process.exit(failed ? 1 : 0);
})();
