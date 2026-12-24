// The browser check of the trial "townlist" (web/townlist.js): names of the towns within "Show tiles", by the alphabet, without times, to copy.
//     node checks/site/townlist_check.js <served folder> <page in it, "" for its root> [folder for pictures]
// The names are worked out here once more from listtowns.json and the values of the map; zoomed out they are also set against the exact tiles.
const playwright = require("playwright"), { serve, address } = require("./serve.js");
const [folder, page, pictures] = process.argv.slice(2); if (page === undefined) { console.log("Usage: see the first lines of this file"); process.exit(2); }
const outcomes = [], check = (name, isRight, more = "") => { outcomes.push(isRight); console.log((isRight ? "ok      " : "FAILED  ") + name + (more === "" ? "" : "  (" + more + ")")); };
const PLACES = [[10.0067, 53.5528], [13.3695, 52.525]];
(async () => {
  const server = await serve(folder), browser = await playwright.chromium.launch();
  for (const [size, screen] of [["phone", { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }], ["laptop", { viewport: { width: 1366, height: 768 }, deviceScaleFactor: 2 }]]) {
    const context = await browser.newContext(screen); await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: address.replace(/\/$/, "") });
    const tab = await context.newPage(), errors = []; tab.on("pageerror", (error) => errors.push(error.message)); await tab.goto(address + page + "#trials=1&townlist=on");
    const settled = (count) => tab.waitForFunction((count) => globalThis.germanyTravelTimes && germanyTravelTimes.isReady() && germanyTravelTimes.countedPlaces() === count && germanyTravelTimes.isComplete(), count, { timeout: 100000 });
    const see = async (zoom, center = [11.6, 53.1]) => { await tab.evaluate(([zoom, center]) => germanyTravelTimes.map.jumpTo({ center, zoom }), [zoom, center]); await tab.waitForTimeout(800); await settled(2); await tab.waitForTimeout(1500); };
    await settled(0); check(size + ": no row without places", await tab.evaluate(() => !document.querySelector("#townListRow") || document.querySelector("#townListRow").hidden));
    for (const [number, [lng, lat]] of PLACES.entries()) {
      await tab.evaluate(([lng, lat]) => { const { map } = germanyTravelTimes, lngLat = { lng, lat }; map.fire("click", { lngLat, point: map.project(lngLat), originalEvent: new MouseEvent("click") }); }, [lng, lat]);
      await tab.waitForFunction(() => !document.getElementById("selectionCard").hidden && !document.getElementById("addPlaceButton").disabled, null, { timeout: 30000 });
      await tab.evaluate(() => { document.getElementById("addPlaceButton").click(); document.getElementById("selectionClose").click(); }); await settled(number + 1);
    }
    await see(7); const state = () => tab.evaluate(() => ({ button: !document.getElementById("townListButton").hidden && document.getElementById("townListButton").textContent, hint: !document.getElementById("townListHint").hidden, box: !document.getElementById("townListBox").hidden, note: document.getElementById("townListNote").textContent, text: document.getElementById("townListText").value }));
    const plain = await state(); check(size + ": without a limit only the hint", !plain.button && plain.hint && !plain.box);
    const limitTo = async (minutes) => { await tab.evaluate((minutes) => { const slider = document.getElementById("filterSlider"); for (let at = Number(slider.max); at >= 0; at--) { slider.value = String(at); slider.dispatchEvent(new Event("input")); if (germanyTravelTimes.state.filterMinutes && germanyTravelTimes.state.filterMinutes <= minutes) break; } }, minutes); await tab.waitForTimeout(1200); return tab.evaluate(() => germanyTravelTimes.state.filterMinutes); };
    const limit = await limitTo(180); await tab.evaluate(() => document.getElementById("townListButton").click()); await tab.waitForTimeout(2500);
    const own = () => tab.evaluate(async () => {
      const { map, tiles, regionMap, state } = germanyTravelTimes, found = await (await fetch("listtowns.json")).json(), box = map.getBounds(), names = [];
      for (const kind of ["cities", "towns", "small"]) { let north = 0, east = 0; found[kind].names.forEach((name, at) => { north += found[kind].steps[2 * at]; east += found[kind].steps[2 * at + 1]; const lat = north / 1000, lng = east / 1000; if (box.contains([lng, lat])) { const value = regionMap.valueAt(tiles.at(lat, lng), true); if (value !== null && value < state.filterMinutes) names.push(name); } }); }
      return names;
    });
    const first = await state(), expected = await own(), lines = first.text.split("\n"), bare = lines.map((line) => line.replace(/ \(\d+ towns\)$/, ""));
    check(size + ": the button names the limit", first.button === "Names of the towns within " + limit / 60 + " h", first.button); check(size + ": the same towns as worked out here", lines.length > 10 && [...new Set(expected)].sort().join() === [...bare].sort().join(), lines.length + " names, " + lines.slice(0, 4).join(", "));
    check(size + ": by the alphabet, no times", bare.every((name, at) => !at || new Intl.Collator("en").compare(bare[at - 1], name) <= 0) && !/\d+ (min|h)\b/.test(first.text)); check(size + ": complete", !/calculating/.test(first.note), first.note);
    await tab.evaluate(() => document.getElementById("townListCopy").click()); await tab.waitForTimeout(300); check(size + ": copied", (await tab.evaluate(() => navigator.clipboard.readText())) === first.text);
    await tab.evaluate(() => { if (document.getElementById("panel").classList.contains("collapsed") && innerWidth < 700) document.getElementById("panelHeader").click(); }); await tab.waitForTimeout(500);
    const fits = await tab.evaluate(() => { const box = document.getElementById("townListRow").getBoundingClientRect(); return box.width > 200 && document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll("#townListRow *")].every((one) => one.getBoundingClientRect().right <= box.right + 1); }); check(size + ": nothing too wide", fits);
    if (pictures) { await tab.evaluate(() => document.getElementById("townListRow").scrollIntoView({ block: "center" })); await tab.waitForTimeout(500); await tab.screenshot({ path: pictures + "/townlist-" + size + ".png" }); }
    const shorter = await limitTo(120), less = await state(); check(size + ": a shorter limit: fewer names", less.text.split("\n").length < lines.length && less.button.includes(shorter / 60 + " h"), less.text.split("\n").length + " names");
    await limitTo(180); await see(7, [9.7, 52.4]); const moved = await state(); check(size + ": the list follows the map", moved.text !== first.text && (await own()).length > 0 && [...new Set(await own())].length === moved.text.split("\n").length);
    // How far the zoomed-out list is from that of the exact tiles.
    await see(7); const outNames = new Set((await state()).text.split("\n")); const exact = await tab.evaluate(async () => {
      const { map, tiles, regionMap, state } = germanyTravelTimes, found = await (await fetch("listtowns.json")).json(), box = map.getBounds(), towns = [];
      for (const kind of ["cities", "towns", "small"]) { let north = 0, east = 0; found[kind].names.forEach((name, at) => { north += found[kind].steps[2 * at]; east += found[kind].steps[2 * at + 1]; const lat = north / 1000, lng = east / 1000; if (box.contains([lng, lat])) { const tile = tiles.at(lat, lng); towns.push({ name, tile, shown: regionMap.valueAt(tile, true) }); } }); }
      const near = towns.filter((town) => town.shown !== null && Math.abs(town.shown - state.filterMinutes) < 45), result = [];
      for (let at = 0; at < near.length; at += 40) { const part = near.slice(at, at + 40); regionMap.time(part.map((town) => town.tile)); for (const end = Date.now() + 20000; Date.now() < end && part.some((town) => regionMap.finalValueAt(town.tile) === null);) await new Promise((done) => setTimeout(done, 100)); for (const town of part) result.push([town.name, town.shown, regionMap.finalValueAt(town.tile)]); }
      return { limit: state.filterMinutes, result, all: towns.length };
    }).catch((error) => ({ failure: error.message })); if (exact.failure) console.log("        exact tiles: " + exact.failure); else { const known = exact.result.filter(([, , value]) => value !== null), missing = known.filter(([, shown, value]) => value < exact.limit && !(shown < exact.limit)), extra = known.filter(([, shown, value]) => shown < exact.limit && !(value < exact.limit)); console.log("        zoomed out, of " + outNames.size + " names: " + extra.length + " too many, " + missing.length + " missing; compared " + known.length + " of " + exact.result.length + " towns within 45 min of the limit; largest difference beyond the limit " + Math.max(0, ...[...missing, ...extra].map(([, , value]) => Math.abs(value - exact.limit))).toFixed(1) + " min"); }
    await limitTo(1e9); await tab.evaluate(() => { const slider = document.getElementById("filterSlider"); slider.value = slider.max; slider.dispatchEvent(new Event("input")); }); await tab.waitForTimeout(500); const off = await state(); check(size + ": the limit gone: only the hint again", !off.button && off.hint && !off.box);
    check(size + ": no script errors", !errors.length, errors.join("; ")); await context.close();
  }
  await browser.close(); server.kill();
  console.log(outcomes.every(Boolean) ? "\nALL " + outcomes.length + " PASSED" : "\nFAILED: " + outcomes.filter((one) => !one).length + " of " + outcomes.length); process.exit(outcomes.every(Boolean) ? 0 : 1);
})().catch((error) => { console.log("STOPPED: " + error.message); process.exit(1); });
