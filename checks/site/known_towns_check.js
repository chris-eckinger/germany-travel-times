// One file of towns for every use (web/listtowns.json): nothing is loaded before the first use, once only, and no country is left blind.
//     node checks/site/known_towns_check.js <served folder> <page in it, "" for its root> [folder for pictures] [only this country]
const playwright = require("playwright"), { serve, address } = require("./serve.js");
const [folder, page, pictures, only] = process.argv.slice(2); if (page === undefined) { console.log("Usage: see the first lines of this file"); process.exit(2); }
const outcomes = [], check = (name, isRight, more = "") => { outcomes.push(isRight); console.log((isRight ? "ok      " : "FAILED  ") + name + (more === "" ? "" : "  (" + more + ")")); };
// two places, a spot in the country for the card, and somebody's own position in a village: longitude, latitude; the towns to be named there
const SCENES = {
  romania: { places: [[26.0746, 44.4466], [25.6129, 45.6601]], spot: [25.7, 45.05], expected: /Câmpina|Ploiești|Brașov|Târgoviște|București|Bucharest/, home: [25.3536, 45.5405], homeTown: /^(near )?(Zărnești|Brașov|Codlea)$/ },
  norway: { places: [[10.7522, 59.9111], [10.2045, 59.7441]], spot: [10.9, 60.3], expected: /Oslo|Lillestrøm|Hamar|Jessheim|Drammen|Hønefoss|Gjøvik/, home: [11.17, 60.33], homeTown: /^(near )?[^,]+$/ },
  "great-britain": { places: [[-0.1276, 51.531], [-1.2699, 51.7535]], spot: [-0.75, 51.75], expected: /Aylesbury|High Wycombe/, home: [-0.9, 51.7], homeTown: /^(near )?[^,]+$/ },
};
(async () => {
  const server = await serve(folder), browser = await playwright.chromium.launch();
  for (const [name, scene] of Object.entries(SCENES)) {
    if (only && only !== name) continue;
    const context = await browser.newContext({ viewport: { width: 1366, height: 768 }, deviceScaleFactor: 2, permissions: ["geolocation"], geolocation: { longitude: scene.home[0], latitude: scene.home[1] } }), errors = [], asked = [];
    await context.route("**/picture.js*", (route) => route.fulfill({ contentType: "text/javascript", body: "export const makePicture = async (given) => { globalThis.given = given.places.map((place) => place.name); return new Blob(['x']); }; export const handOver = async () => {};" }));
    const tab = await context.newPage(); tab.on("pageerror", (error) => errors.push(error.message)); tab.on("request", (request) => { if (/towns\.json/.test(request.url())) asked.push(new URL(request.url()).pathname.split("/").pop()); });
    const settled = (count) => tab.waitForFunction((count) => globalThis.germanyTravelTimes && germanyTravelTimes.isReady() && germanyTravelTimes.countedPlaces() === count && germanyTravelTimes.isComplete(), count, { timeout: 100000 });
    const tap = async ([lng, lat]) => { await tab.evaluate(([lng, lat]) => { const { map } = germanyTravelTimes, lngLat = { lng, lat }; map.jumpTo({ center: lngLat, zoom: 9 }); }, [lng, lat]); await tab.waitForTimeout(2500); await tab.evaluate(([lng, lat]) => { const { map } = germanyTravelTimes, lngLat = { lng, lat }; map.fire("click", { lngLat, point: map.project(lngLat), originalEvent: new MouseEvent("click") }); }, [lng, lat]); await tab.waitForFunction(() => !document.getElementById("selectionCard").hidden && !document.getElementById("addPlaceButton").disabled, null, { timeout: 60000 }); await tab.waitForTimeout(1200); };
    const add = () => tab.evaluate(() => { document.getElementById("addPlaceButton").click(); document.getElementById("selectionClose").click(); });
    const start = async (hash) => { await tab.goto("about:blank"); await tab.goto(address + page + hash); await tab.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady(), null, { timeout: 100000 }); };
    await start("#trials=1&townlist=on&between=on&picture=on"); for (const [number, place] of scene.places.entries()) { await tap(place); await add(); await settled(number + 1); }
    check(name + ": two places, all trials with towns on: no file of towns asked for", !asked.length, asked.join(", "));
    await tab.evaluate(() => document.getElementById("betweenButton").click()); await tab.waitForFunction(() => { const layer = document.getElementById("twoAxes"); return layer && layer.dataset.done !== undefined; }, null, { timeout: 100000 });
    const dots = await tab.evaluate(() => document.getElementById("twoAxes").dots.map((dot) => dot.name)); check(name + ": towns between the two places", dots.length >= 4, dots.length + ": " + dots.slice(0, 12).join(", ")); check(name + ": the file came once", asked.join() === "listtowns.json", asked.join(", "));
    if (pictures) await tab.screenshot({ path: pictures + "/known-between-" + name + ".png" });
    await tab.evaluate(() => document.querySelector("#twoAxes button").click());
    await start("#trials=1&where=on"); asked.length = 0; await tab.waitForTimeout(1500); check(name + ": the card's trial on, no tap yet: nothing asked for", !asked.length); await tap(scene.spot); await tab.waitForFunction(() => document.getElementById("selectionWhere") && document.getElementById("selectionWhere").textContent, null, { timeout: 20000 }).catch(() => null);
    const where = await tab.evaluate(() => (document.getElementById("selectionWhere") || {}).textContent || ""); check(name + ": the card names a known town", scene.expected.test(where), where); if (pictures) await tab.screenshot({ path: pictures + "/known-card-" + name + ".png" });
    // Somebody's own position: the picture must not say "My location", only a town of some size.
    await start("#trials=1&picture=on"); await tab.evaluate(() => { document.getElementById("locateButton").click(); }); await tab.waitForFunction(() => !document.getElementById("selectionCard").hidden && !document.getElementById("addPlaceButton").disabled, null, { timeout: 60000 }); await tab.waitForTimeout(1200); await add(); await settled(3);
    asked.length = 0; await tab.evaluate(() => germanyTravelTimes.map.jumpTo({ zoom: 8 })); await tab.waitForTimeout(2000); await settled(3); check(name + ": before the picture nothing asked for", !asked.length);
    let given = null; for (let attempt = 0; attempt < 40 && !given; attempt++) { await tab.evaluate(() => document.getElementById("pictureButton").click()); await tab.waitForTimeout(800); given = await tab.evaluate(() => globalThis.given || null); }
    const own = given ? given[2] : ""; check(name + ": the picture names a town instead of my location", Boolean(own) && own !== "a chosen point" && !/location/.test(own) && scene.homeTown.test(own), (given || []).join(" | "));
    const sized = await tab.evaluate(async (own) => { const { largerTowns } = await import("./towns.js"); return (await largerTowns()).some((town) => town.name === own); }, own.replace(/^near /, "")); check(name + ": that town has 20,000 people or more", sized, own);
    const credits = await tab.evaluate(() => (document.getElementById("creditsText").textContent.match(/GeoNames/g) || []).length); check(name + ": GeoNames is named once in the credits", credits === 1, credits); check(name + ": no script errors", !errors.length, errors.join("; ")); await context.close();
  }
  await browser.close(); server.kill();
  console.log(outcomes.every(Boolean) ? "\nALL " + outcomes.length + " PASSED" : "\nFAILED: " + outcomes.filter((one) => !one).length + " of " + outcomes.length); process.exit(outcomes.every(Boolean) ? 0 : 1);
})().catch((error) => { console.log("STOPPED: " + error.message); process.exit(1); });
