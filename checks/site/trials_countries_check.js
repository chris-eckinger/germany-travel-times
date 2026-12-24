// The trials "townlist" and "limits" outside Germany and across a border: the names, their order, and the line of the card.
//     node checks/site/trials_countries_check.js <served folder> <page in it, "" for its root> [folder for pictures] [only this scene]
const playwright = require("playwright"), { serve, address } = require("./serve.js");
const [folder, page, pictures, only] = process.argv.slice(2); if (page === undefined) { console.log("Usage: see the first lines of this file"); process.exit(2); }
const outcomes = [], check = (name, isRight, more = "") => { outcomes.push(isRight); console.log((isRight ? "ok      " : "FAILED  ") + name + (more === "" ? "" : "  (" + more + ")")); };
// places and spot: longitude, latitude; limits of the places in minutes; within: "Show tiles"
const SCENES = {
  romania: { places: [[26.0746, 44.4466], [23.6236, 46.7693]], spot: [25.5887, 45.6427], view: [25, 45.8, 7], limits: [180, 420], within: 420 },
  norway: { places: [[10.7522, 59.9111], [5.3331, 60.3905]], spot: [6.4144, 60.629], view: [5.8, 60.6, 7.3], limits: [300, 300], within: 420 },
  "great-britain": { places: [[-0.1276, 51.531], [-2.2301, 53.4774]], spot: [-1.8986, 52.4778], view: [-1.6, 52.5, 7], limits: [120, 120], within: 180 },
  "dresden-praha": { places: [[13.732, 51.0403], [14.4353, 50.0833]], spot: [14.0333, 50.6605], view: [14.1, 50.6, 8], limits: [90, 90], within: 150 },
  "france-belgium": { places: [[3.075, 50.6393], [4.3365, 50.8354]], spot: [3.2664, 50.8243], view: [3.8, 50.8, 8], limits: [60, 60], within: 120 },
};
const minutesOf = (text) => { const long = /^(\d+) h(?: (\d+))?/.exec(text), short = /^(\d+) min/.exec(text); return long ? 60 * long[1] + Number(long[2] || 0) : short ? Number(short[1]) : NaN; };
const plain = (name) => name.replace(/^['’]s[- ]/, "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ß/g, "ss").replace(/[øØ]/g, "o").replace(/[łŁ]/g, "l").replace(/[æÆ]/g, "ae").replace(/[đĐðÐ]/g, "d").replace(/ı/g, "i").replace(/œ/gi, "oe").toLowerCase().replace(/[^a-z0-9]+/g, " ");
(async () => {
  const server = await serve(folder), browser = await playwright.chromium.launch();
  for (const [name, scene] of Object.entries(SCENES)) {
    if (only && only !== name) continue;
    const isPhone = name === "norway", context = await browser.newContext(isPhone ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1366, height: 768 }, deviceScaleFactor: 2 }), tab = await context.newPage(), errors = []; tab.on("pageerror", (error) => errors.push(error.message));
    const settled = (count) => tab.waitForFunction((count) => globalThis.germanyTravelTimes && germanyTravelTimes.isReady() && germanyTravelTimes.countedPlaces() === count && germanyTravelTimes.isComplete(), count, { timeout: 100000 });
    const go = async ([lng, lat, zoom]) => { await tab.evaluate(([lng, lat, zoom]) => germanyTravelTimes.map.jumpTo({ center: [lng, lat], zoom }), [lng, lat, zoom]); await tab.waitForTimeout(2500); };
    const tap = ([lng, lat]) => tab.evaluate(([lng, lat]) => { const { map } = germanyTravelTimes, lngLat = { lng, lat }; map.fire("click", { lngLat, point: map.project(lngLat), originalEvent: new MouseEvent("click") }); }, [lng, lat]);
    await tab.goto(address + page + "#trials=1&limits=on&townlist=on"); await settled(0);
    for (const [number, spot] of scene.places.entries()) { await go([...spot, 9]); await tap(spot); await tab.waitForFunction(() => !document.getElementById("selectionCard").hidden && !document.getElementById("addPlaceButton").disabled, null, { timeout: 60000 }); await tab.waitForTimeout(1500); await tab.evaluate(() => { document.getElementById("addPlaceButton").click(); document.getElementById("selectionClose").click(); }); await settled(number + 1); }
    await tab.evaluate((limits) => limits.forEach((limit, at) => { const choice = document.querySelectorAll(".limitRow select")[at]; choice.value = String(limit); choice.dispatchEvent(new Event("change")); }), scene.limits);
    await go([...scene.spot, 9]); await settled(2); await tap(scene.spot); let last = ""; for (let same = 0, all = 0; same < 8 && all < 120; all++) { await tab.waitForTimeout(250); const text = await tab.evaluate(() => document.getElementById("selectionCard").innerText); same = text === last && !/calculating/.test(text) ? same + 1 : 0; last = text; }
    const card = await tab.evaluate(() => { const box = document.getElementById("selectionValues"), line = box.querySelector(".limitsLine"); return { name: document.getElementById("selectionName").textContent, line: line ? line.textContent : "", names: [...box.querySelectorAll(".eachName")].map((one) => one.textContent), times: [...box.querySelectorAll(".eachMinutes")].map((one) => one.textContent), places: germanyTravelTimes.state.places.map((place) => place.name), fits: box.scrollWidth <= box.clientWidth + 1 }; });
    const over = card.places.map((place, at) => ({ place, tooMany: minutesOf(card.times[card.names.indexOf(place)] || "") - scene.limits[at] })), broken = over.filter(({ tooMany }) => tooMany > 0);
    check(name + ": the card says which limit is not kept", !over.some(({ tooMany }) => tooMany !== tooMany) && (broken.length ? over.every(({ place, tooMany }) => card.line.includes(place) === tooMany > 0) : card.line === "Within both limits") && card.fits, card.name + ": " + card.names.map((one, at) => one + " " + card.times[at]).join(", ") + " -> " + card.line);
    if (pictures) await tab.screenshot({ path: pictures + "/countries-card-" + name + ".png" });
    await tab.evaluate(() => document.getElementById("selectionClose").click()); await go(scene.view); await settled(2);
    await tab.evaluate((minutes) => { const slider = document.getElementById("filterSlider"); for (let at = Number(slider.max); at >= 0; at--) { slider.value = String(at); slider.dispatchEvent(new Event("input")); if (germanyTravelTimes.state.filterMinutes && germanyTravelTimes.state.filterMinutes <= minutes) break; } document.getElementById("townListButton").click(); if (innerWidth < 700 && document.getElementById("panel").classList.contains("collapsed")) document.getElementById("panelHeader").click(); }, scene.within); await tab.waitForTimeout(4000);
    const seen = await tab.evaluate(async () => {
      const { map, tiles, regionMap, state, countryIndex } = germanyTravelTimes, found = await (await fetch("listtowns.json")).json(), box = map.getBounds(), towns = [], { countryAt, loadOutlinesAt } = await import("./countries.js");
      for (const kind of ["cities", "towns", "small"]) { let north = 0, east = 0; found[kind].names.forEach((name, at) => { north += found[kind].steps[2 * at]; east += found[kind].steps[2 * at + 1]; const lat = north / 1000, lng = east / 1000; if (box.contains([lng, lat])) towns.push({ name, lat, lng }); }); }
      await loadOutlinesAt(countryIndex(), towns.map(({ lat, lng }) => [lat, lng])); const within = towns.filter(({ lat, lng }) => { const value = regionMap.valueAt(tiles.at(lat, lng), true); return value !== null && value < state.filterMinutes; }), countries = {};
      for (const { lat, lng } of within) { const key = tiles.isHome(tiles.at(lat, lng)) ? "germany" : countryAt(countryIndex(), lat, lng); countries[key] = (countries[key] || 0) + 1; }
      return { text: document.getElementById("townListText").value, note: document.getElementById("townListNote").textContent, all: towns.length, names: [...new Set(within.map((town) => town.name))], countries };
    });
    const names = seen.text.split("\n").map((line) => line.replace(/ \(\d+ towns\)$/, ""));
    check(name + ": the towns within the limit", names.length > 5 && [...names].sort().join() === [...seen.names].sort().join() && !/calculating/.test(seen.note), names.length + " of " + seen.all + " in view; " + JSON.stringify(seen.countries));
    const wrong = names.map((one, at) => (at && plain(names[at - 1]) > plain(one) ? names[at - 1] + " before " + one : "")).filter(Boolean); check(name + ": accented names stand under their plain letter", !wrong.length, wrong.join("; ") || names.filter((one) => /[^\x00-\x7f]/.test(one)).slice(0, 8).join(", ")); console.log("        " + names.join(", ").slice(0, 700));
    if (pictures) { await tab.evaluate(() => document.getElementById("townListRow").scrollIntoView({ block: "center" })); await tab.waitForTimeout(400); await tab.screenshot({ path: pictures + "/countries-list-" + name + ".png" }); }
    check(name + ": no script errors", !errors.length, errors.join("; ")); await context.close();
  }
  await browser.close(); server.kill();
  console.log(outcomes.every(Boolean) ? "\nALL " + outcomes.length + " PASSED" : "\nFAILED: " + outcomes.filter((one) => !one).length + " of " + outcomes.length); process.exit(outcomes.every(Boolean) ? 0 : 1);
})().catch((error) => { console.log("STOPPED: " + error.message); process.exit(1); });
