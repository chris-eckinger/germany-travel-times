// The trial "Quicker than usual": the line on the card against a calculation of its own, in several countries, and silence where nothing usual is known.
//   node checks/site/usual_check.js <served folder> <page in it> [folder for pictures] [only=<scene>]
const { chromium } = require("playwright"), { serve, address } = require("./serve.js");
const [folder, page = "", pictures] = process.argv.slice(2).filter((one) => !one.startsWith("only=")), only = (process.argv.find((one) => one.startsWith("only=")) || "").slice(5);
const SCENES = {
  romania: { size: "phone", places: [["București", 26.0747, 44.4465]], direction: "from", area: [25.4, 45.2, 7.2], country: "romania" },
  czechia: { size: "laptop", places: [["Praha", 14.4357, 50.0833]], direction: "to", area: [15.6, 49.7, 7.6], country: "czechia" },
  norway: { size: "phone", places: [["Oslo", 10.7528, 59.9107]], direction: "from", area: [8.5, 60.3, 6.6], country: "norway" },
  britain: { size: "laptop", places: [["London", -0.1239, 51.5308]], direction: "from", area: [-1.6, 52.4, 7], country: "great-britain" },
  germany: { size: "laptop", places: [["Hamburg", 10.0079, 53.5528], ["Leipzig", 12.3822, 51.3453]], direction: "from", area: [10.6, 52.2, 7], country: "germany" },
  border: { size: "laptop", places: [["København", 12.5645, 55.6727]], direction: "from", area: [13.6, 55.9, 7.8], silent: "across a border", country: "sweden" },
  saturday: { size: "laptop", places: [["Praha", 14.4357, 50.0833]], direction: "from", day: "saturday", area: [15.6, 49.7, 7.6], silent: "on a Saturday", country: "czechia" },
};
let checked = 0, failed = 0;
const check = (what, isGood, seen = "") => { checked++; if (!isGood) failed++; console.log((isGood ? "ok      " : "FAILED  ") + what + (seen ? "  (" + seen + ")" : "")); };
const kilometres = ([east, north], [otherEast, otherNorth]) => { const turn = Math.PI / 180, part = Math.sin((otherNorth - north) * turn / 2) ** 2 + Math.cos(north * turn) * Math.cos(otherNorth * turn) * Math.sin((otherEast - east) * turn / 2) ** 2; return 2 * 6371 * Math.asin(Math.sqrt(part)); };
(async () => {
  const server = await serve(folder), browser = await chromium.launch(), { USUAL, KILOMETRES } = await import("../../web/usualtimes.js");
  for (const [name, scene] of Object.entries(SCENES)) {
    if (only && only !== name) continue;
    const isPhone = scene.size === "phone", context = await browser.newContext(isPhone ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 } : { viewport: { width: 1366, height: 900 } }), tab = await context.newPage(), errors = [];
    await context.route((url) => !address.includes(url.hostname), (route) => route.abort()); tab.on("pageerror", (error) => errors.push(error.message));
    try {
      const own = scene.places.map(([title, east, north]) => ({ identifierText: "", name: title, weight: 1, point: [Math.round(north * 1e7), Math.round(east * 1e7)] }));
      await tab.addInitScript(([kept, direction, kindOfDay]) => { for (const key of ["travel-times-trial-v1", "germany-travel-times-v1"]) localStorage.setItem(key, JSON.stringify({ places: kept, direction, kindOfDay })); }, [own, scene.direction, scene.day || "weekday"]);
      await tab.goto(address + page + "#trials=1&usual=on"); await tab.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady(), null, { timeout: 60000 });
      const all = () => tab.waitForFunction((count) => germanyTravelTimes.countedPlaces() === count && germanyTravelTimes.isComplete(), own.length, { timeout: 90000 });
      const [east, north, zoom] = scene.area; await tab.evaluate(([lng, lat, z]) => germanyTravelTimes.map.jumpTo({ center: [lng, lat], zoom: z }), [east, north, zoom]); await tab.waitForTimeout(1500);
      await all();
      // The towns in view, one card after the other.
      const cards = await tab.evaluate(async ([places, wanted]) => {
        const { tiles, map, regionMap, countryIndex, wantedNow } = germanyTravelTimes, { allTowns } = await import("./towns.js"), { countryAt, loadOutlinesAt } = await import("./countries.js"), box = map.getBounds(), known = [];
        let towns = (await allTowns()).filter((one) => box.contains([one.longitude, one.latitude])); await loadOutlinesAt(countryIndex(), [...towns.map((one) => [one.latitude, one.longitude]), ...places.map(([, east, north]) => [north, east])]); await tiles.bring(towns.map((one) => [one.latitude, one.longitude]));
        const countryOf = (north, east) => { const tile = tiles.at(north, east); return tiles.isHome(tile) ? "germany" : countryAt(countryIndex(), north, east); };
        towns = towns.filter((one) => tiles.at(one.latitude, one.longitude) >= 0 && countryOf(one.latitude, one.longitude) === wanted).map((one) => [Math.sin(one.latitude * 9999 + one.longitude), one]).sort((one, other) => one[0] - other[0]).slice(0, 60).map((one) => one[1]);
        for (const town of towns) {
          const tile = tiles.at(town.latitude, town.longitude), at = { lng: town.longitude, lat: town.latitude }; map.fire("click", { lngLat: at, point: map.project(at), originalEvent: new MouseEvent("click") }); await new Promise((done) => setTimeout(done, 60));
          const line = document.querySelector("#selectionValues .usualLine"), [north, east] = tiles.point(tile).map((one) => one / 1e7);
          known.push({ name: town.name, at: [east, north], line: line ? line.textContent : "", minutes: wantedNow().map((job) => { const hours = regionMap.hoursAt(job.key, tile); return hours ? [...hours].slice(6, 22).reduce((sum, one) => sum + one, 0) / 16 : NaN; }), froms: wantedNow().map((job) => tiles.point(job.tile).map((one) => one / 1e7).reverse()) });
        }
        return known;
      }, [scene.places, scene.country]);
      const said = cards.filter((one) => one.line); console.log("        " + name + ": " + said.length + " of " + cards.length + " towns; " + said.slice(0, 5).map((one) => one.name + ": " + one.line).join(" | "));
      if (scene.silent) check(name + ": nothing is said " + scene.silent, cards.length > 5 && !said.length);
      else {
        check(name + ": some towns have the line, most do not", said.length > 0 && said.length < 0.5 * cards.length, said.length + " of " + cards.length);
        const usual = (km) => { const at = KILOMETRES.findIndex((one) => one >= km), list = USUAL[scene.country].minutes; const share = Math.log(km / KILOMETRES[at - 1]) / Math.log(KILOMETRES[at] / KILOMETRES[at - 1]); return list[at - 1] ** (1 - share) * list[at] ** share; };
        const wrong = said.filter((one) => { const km = +one.line.match(/for (\d+) km/)[1], own = one.froms.map((from, at) => [kilometres(from, one.at), one.minutes[at]]).filter(([far]) => Math.abs(far - km) <= Math.max(6, 0.03 * km)); return !own.some(([far, minutes]) => /quicker|half the/.test(one.line) ? minutes < 0.84 * usual(far) : minutes > 1.16 * usual(far)); });
        check(name + ": the direction and the distance are right", !wrong.length, wrong.map((one) => one.name + ": " + one.line).join(" | "));
        if (said.length) { await tab.evaluate(([lng, lat]) => { const { map } = germanyTravelTimes, at = { lng, lat }; map.fire("click", { lngLat: at, point: map.project(at), originalEvent: new MouseEvent("click") }); }, said[0].at); await tab.waitForTimeout(400); }
      }
      if (pictures) await tab.screenshot({ path: pictures + "/usual-" + name + ".png" });
      check(name + ": no error on the page", !errors.length, errors.join(" | "));
    } catch (error) { failed++; console.log("STOPPED: " + name + ": " + error.message.split("\n")[0]); }
    await context.close();
  }
  await browser.close(); server.kill(); console.log(failed ? "FAILED: " + failed + " of " + checked : "ALL " + checked + " PASSED"); process.exit(failed ? 1 : 0);
})();
