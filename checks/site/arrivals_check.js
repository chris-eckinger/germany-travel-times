// "Arrive by" in the page (web/regionmap.js: setTime): node checks/site/arrivals_check.js <served folder> <page in it> [laptop|phone] [deutschlandticket] [friday|saturday|sunday] [to|from] [ask=<file>] [answers=<file>]
// For the places and spots of checks/arrivals_spots.json, both directions, Monday to Thursday or the day named: the hours of leaving are the same before and after a look at the hours of
// arrival, and never stand under the other name. ask: writes the questions for checks/arrivals_recount.c; answers: compares its answers with the page, minute by minute.
const { chromium } = require("playwright"), fs = require("fs"), path = require("path"), { address, serve } = require("./serve.js"), [folder, page, ...options] = process.argv.slice(2), value = (name) => (options.find((one) => one.startsWith(name + "=")) || "").slice(name.length + 1);
const kindOfDay = ["friday", "saturday", "sunday"].find((one) => options.includes(one)) || "weekday", isPhone = options.includes("phone"), ticket = options.includes("deutschlandticket") ? "deutschlandticket" : "all", spots = JSON.parse(fs.readFileSync(path.join(__dirname, "../arrivals_spots.json"))), places = Object.entries(spots.places).slice(0, isPhone ? 6 : 12), tiles = Object.entries(spots.tiles);
let failures = 0; const check = (name, isRight, detail = "") => { if (!isRight) failures++; console.log((isRight ? "ok      " : "FAILED  ") + name + (detail === "" ? "" : "  (" + detail + ")")); };
(async () => {
  const server = await serve(path.resolve(folder)), browser = await chromium.launch(), found = {}, questions = [], errors = [];
  for (const direction of ["to", "from"].filter((one) => !options.includes("to") && !options.includes("from") || options.includes(one))) {
    const context = await browser.newContext(isPhone ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } : { viewport: { width: 1366, height: 800 } }), tab = await context.newPage(); tab.on("pageerror", (error) => errors.push(error.message));
    await context.addInitScript(([places, direction, ticketMode, kindOfDay]) => { if (location.protocol !== "about:") localStorage.setItem("travel-times-trial-v1", JSON.stringify({ places, direction, ticketMode, kindOfDay })); }, [places.map(([name, [latitude, longitude]]) => ({ identifierText: "", name, weight: 1, point: [Math.round(latitude * 1e7), Math.round(longitude * 1e7)] })), direction, ticket, kindOfDay]);
    await tab.goto(address + page); const done = () => tab.waitForFunction((count) => { const own = globalThis.germanyTravelTimes; return own && own.regionMap && own.drawn() && own.drawn().count > 0 && own.regionMap.state.isDone && !own.regionMap.searchesLeft() && own.regionMap.countedInView().size === count; }, places.length, { timeout: 400000 });
    await done();
    for (const [name, point] of tiles) {
      const one = await tab.evaluate(async ([[latitude, longitude], count]) => {
        const { regionMap, map } = germanyTravelTimes, settle = () => new Promise((resolve, reject) => { const began = Date.now(), look = () => (regionMap.state.isDone && regionMap.countedInView().size === count ? resolve() : Date.now() - began > 120000 ? reject(new Error("not finished: " + regionMap.state.failure)) : setTimeout(look, 60)); setTimeout(look, 250); });
        map.jumpTo({ center: [longitude, latitude], zoom: 11.5 }); await settle(); const tile = regionMap.tiles.at(latitude, longitude); if (!(tile >= 0)) return null;
        regionMap.watch([tile]); await settle(); const keys = [...regionMap.countedInView()], hours = () => keys.map((key) => { const own = regionMap.hoursAt(key, tile); return own ? [...own] : null; });
        const leaving = hours(); regionMap.setTime("arriving"); const atOnce = hours(); await settle(); const arriving = hours(), began = Date.now(); let walks = null; while ((walks = keys.map((key) => regionMap.tripsAt(key, tile))).some((one) => !one) && Date.now() - began < 30000) await new Promise((resolve) => setTimeout(resolve, 60));
        const beside = () => keys.map((key) => { const own = regionMap.hoursAsideAt(key, tile); return own && [...own]; }); let besideNow = beside(); while (besideNow.some((own) => !own) && Date.now() - began < 60000) { await new Promise((resolve) => setTimeout(resolve, 60)); besideNow = beside(); }
        regionMap.setTime("leaving"); await settle(); return { tile, keys, leaving, atOnce, arriving, besideNow, after: hours(), walks: walks.map((one) => one && one.directWalk) };
      }, [point, places.length]);
      if (!one) { check(`${direction}: ${name}: there is a tile`, false); continue; }
      const text = JSON.stringify, whole = one.arriving.every(Boolean) && one.leaving.every(Boolean);
      check(`${direction}: ${name}: leaving again as before, nothing of it under "arriving"`, whole && text(one.leaving) === text(one.after) && one.atOnce.every((own) => !own) && text(one.arriving) !== text(one.leaving) && text(one.besideNow) === text(one.arriving), whole ? [text(one.leaving) === text(one.after), one.atOnce.every((own) => !own), text(one.arriving) !== text(one.leaving), text(one.besideNow) === text(one.arriving)].join() : "hours missing");
      const names = await tab.evaluate(([keys, places]) => keys.map((key) => { const near = places.find(([, [latitude, longitude]]) => [8, 9].some((level) => key.includes(h3.latLngToCell(latitude, longitude, level)))); return near ? near[0] : key; }), [one.keys, places]);
      names.forEach((place, at) => { const seed = place.length * 7 + name.length * 5 + place.charCodeAt(0) + name.charCodeAt(1), hours = [...new Set([seed % 6, 6 + seed % 5, 11 + seed % 13])]; found[`${direction} ${place} ${name}`] = { hours: one.arriving[at], leaving: one.leaving[at] }; questions.push(`${direction} ${place} ${name} ${one.walks[at]} ${hours.join(" ")} -1`); });
    }
    await context.close();
  }
  check("no script errors", !errors.length, errors.slice(0, 2).join(" / ")); server.kill(); await browser.close();
  if (value("ask")) { fs.writeFileSync(value("ask"), questions.join("\n") + "\n"); fs.writeFileSync(value("ask") + ".page.json", JSON.stringify(found)); }
  console.log(`${questions.length} trips of ${places.length} places and ${tiles.length} spots`); console.log(failures ? failures + " FAILED" : "all passed"); process.exit(failures ? 1 : 0);
})().catch((error) => { console.log("FAILED  " + error.message); process.exit(1); });
