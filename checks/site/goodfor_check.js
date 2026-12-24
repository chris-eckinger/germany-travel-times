// The trial "What a trip is good for": the words on the card, which know only one direction, against real ways there and back from two calculations of the page.
//   node checks/site/goodfor_check.js <served folder> <page in it> [folder for pictures] [only=<scene>]
// An evening works: leave from 17:00 on, home by midnight, at least 3 h there. A day out: leave from 8:00 on, home by 22:00, at least 6 h there; a long day out: at least 4 h;
// up to half an hour less than that still counts as right.
const { chromium } = require("playwright"), { serve, address } = require("./serve.js");
const [folder, page = "", pictures] = process.argv.slice(2).filter((one) => !one.startsWith("only=")), only = (process.argv.find((one) => one.startsWith("only=")) || "").slice(5);
const SCENES = {
  germany: { place: ["Kassel", 9.4896, 51.3183], area: [9.5, 51.3, 7.6] }, france: { place: ["Dijon", 5.0272, 47.3233], area: [5, 47.2, 7.4] }, romania: { place: ["Cluj-Napoca", 23.5867, 46.7847], area: [23.9, 46.6, 7.6] },
  czechia: { place: ["Brno", 16.6128, 49.1907], area: [16.6, 49.2, 7.8] }, norway: { place: ["Oslo", 10.7528, 59.9107], area: [10.6, 59.9, 7.4] }, britain: { place: ["Leeds", -1.5479, 53.7953], area: [-1.5, 53.7, 7.8] },
  border: { place: ["Malmö", 13.0002, 55.609], area: [12.9, 55.7, 7.8], day: "saturday" },
  // The margin in web/purpose.js was chosen with the places above; these came afterwards.
  germany2: { place: ["Rosenheim", 12.1192, 47.8501], area: [12, 48, 7.8] }, france2: { place: ["Rennes", -1.6726, 48.1035], area: [-1.5, 48, 7.5] }, romania2: { place: ["Ploiești", 26.0116, 44.9263], area: [26, 45, 7.6] },
  czechia2: { place: ["Plzeň", 13.3879, 49.7434], area: [13.7, 49.7, 7.8] }, norway2: { place: ["Bergen", 5.3331, 60.3905], area: [5.8, 60.3, 7.4] }, britain2: { place: ["Cardiff", -3.1791, 51.4759], area: [-3, 51.7, 7.8] },
  border2: { place: ["Maastricht", 5.7056, 50.8503], area: [5.7, 50.8, 8], day: "sunday" },
};
let checked = 0, failed = 0; const evenings = [];
const check = (what, isGood, seen = "") => { checked++; if (!isGood) failed++; console.log((isGood ? "ok      " : "FAILED  ") + what + (seen ? "  (" + seen + ")" : "")); };
(async () => {
  const server = await serve(folder), browser = await chromium.launch();
  for (const [name, { place: [title, east, north], area, day = "weekday" }] of Object.entries(SCENES)) {
    if (only && !only.split(",").includes(name)) continue;
    try {
      const both = {};
      for (const direction of ["from", "to"]) {
        const context = await browser.newContext({ viewport: { width: 1366, height: 900 } }), tab = await context.newPage(), errors = []; tab.on("pageerror", (error) => errors.push(error.message));
        await context.route((url) => !address.includes(url.hostname), (route) => route.abort());
        await tab.addInitScript(([own, to, kindOfDay]) => { for (const key of ["travel-times-trial-v1", "germany-travel-times-v1"]) localStorage.setItem(key, JSON.stringify({ places: [own], direction: to, kindOfDay })); }, [{ identifierText: "", name: title, weight: 1, point: [Math.round(north * 1e7), Math.round(east * 1e7)] }, direction, day]);
        await tab.goto(address + page + "#trials=1&goodfor=on"); await tab.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady(), null, { timeout: 60000 });
        await tab.evaluate(([lng, lat, zoom]) => germanyTravelTimes.map.jumpTo({ center: [lng, lat], zoom }), area); await tab.waitForTimeout(1500);
        await tab.waitForFunction(() => germanyTravelTimes.countedPlaces() === 1 && germanyTravelTimes.isComplete(), null, { timeout: 90000 });
        both[direction] = await tab.evaluate(async () => {
          const { tiles, map, regionMap, wantedNow, aheadAt } = germanyTravelTimes, { allTowns } = await import("./towns.js"), box = map.getBounds(), found = {}, [{ key }] = wantedNow();
          let towns = (await allTowns()).filter((one) => box.contains([one.longitude, one.latitude])); await tiles.bring(towns.map((one) => [one.latitude, one.longitude]));
          towns = towns.filter((one) => tiles.at(one.latitude, one.longitude) >= 0).map((one) => [Math.sin(one.latitude * 9999 + one.longitude), one]).sort((one, other) => one[0] - other[0]).slice(0, 150).map((one) => one[1]);
          for (const town of towns) {
            const tile = tiles.at(town.latitude, town.longitude), at = { lng: town.longitude, lat: town.latitude }; map.fire("click", { lngLat: at, point: map.project(at), originalEvent: new MouseEvent("click") });
            let walks; for (let tries = 0; tries < 40 && !(walks = regionMap.endWalksAt(key, tile)); tries++) await new Promise((done) => setTimeout(done, 40)); if (!walks) continue;
            await new Promise((done) => setTimeout(done, 25)); const line = document.querySelector("#selectionValues .goodforLine"), ahead = 3600 * aheadAt(tile), trips = []; for (let own = 0; own < walks.trips.length; own += 5) trips.push([walks.trips[own + 3] + ahead, walks.trips[own + 4] + ahead]);
            found[tile] = { name: town.name, line: line ? line.textContent : "", trips, onFoot: walks.onFoot };
          }
          return found;
        });
        if (pictures && direction === "from") await tab.screenshot({ path: pictures + "/goodfor-" + name + ".png" });
        if (errors.length) check(name + ": no error on the page", false, errors.join(" | ")); await context.close();
      }
      // The longest stay between two moments, in minutes: out with the first trip that leaves late enough, back with the last that is home in time. On foot counts at any time.
      const stay = (tile, first, last) => {
        const { trips: out, onFoot } = both.from[tile], { trips: home } = both.to[tile], there = Math.min(first + onFoot, ...out.filter(([leave]) => leave >= first).map(([, arrive]) => arrive)), leave = Math.max(last - onFoot, ...home.filter(([, arrive]) => arrive <= last).map(([start]) => start));
        return (leave - there) / 60;
      };
      const all = Object.keys(both.from).filter((tile) => both.to[tile] && both.from[tile].line).map((tile) => ({ name: both.from[tile].name, line: both.from[tile].line, evening: stay(tile, 17 * 3600, 24 * 3600), day: stay(tile, 8 * 3600, 22 * 3600) }));
      const of = (word) => all.filter((one) => one.line.startsWith(word)), part = (list, works) => (list.length ? Math.round(100 * list.filter(works).length / list.length) + "% of " + list.length : "none");
      const evening = of("Near"), out = of("Good"), long = of("A long"), night = of("Better"), off = [...out, ...long].map((one) => Math.abs(one.day - 60 * +/about (\d+) h/.exec(one.line)[1])).sort((one, other) => one - other);
      console.log("        " + name + ": evening works in " + part(evening, (one) => one.evening >= 180) + "; missed evenings " + part([...out, ...long], (one) => one.evening >= 180) + "; day out works in " + part(out, (one) => one.day >= 330) + "; long day " + part(long, (one) => one.day >= 210) + "; night rightly " + part(night, (one) => one.day < 270) + "; hours there off by " + Math.round(off[off.length >> 1]) + " min (half), " + Math.round(off[Math.floor(0.9 * off.length)]) + " (nine in ten)");
      const days = [...out, ...long]; evenings.push(...evening);
      check(name + ": by day the hours are there in at least 85% of the towns", all.length > 10 && (days.length < 8 || days.filter((one) => one.day >= (one.line.startsWith("Good") ? 330 : 210)).length >= 0.85 * days.length), all.length + " towns");
    } catch (error) { failed++; console.log("STOPPED: " + name + ": " + error.message.split("\n")[0]); }
  }
  // Few towns are near enough for an evening in some scenes, so all scenes count together.
  if (evenings.length > 20) { const works = evenings.filter((one) => one.evening >= 180).length; check("an evening works in at least 90% of the towns that promise it", works >= 0.9 * evenings.length, works + " of " + evenings.length); }
  await browser.close(); server.kill(); console.log(failed ? "FAILED: " + failed + " of " + checked : "ALL " + checked + " PASSED"); process.exit(failed ? 1 : 0);
})();
