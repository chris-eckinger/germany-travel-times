// What the page says of towns and spots without timetables, and that a saved picture never says "My location":   node checks/site/not_here_check.js <site folder> <page>
const { chromium } = require("playwright"), path = require("path"), { address, serve } = require("./serve.js"), [, , site, start = ""] = process.argv;
let failed = 0, count = 0; const check = (what, isGood, detail = "") => { count++; if (!isGood) failed++; console.log((isGood ? "ok      " : "FAILED  ") + what + (detail ? "  (" + detail + ")" : "")); };
// Made-up answers in the search service's format; nothing is sent to it.
const town = (longitude, latitude, name, country, countrycode) => ({ type: "Feature", geometry: { type: "Point", coordinates: [longitude, latitude] }, properties: { osm_key: "place", osm_value: "city", type: "city", name, country, countrycode } });
const ANSWERS = { "zürich": [town(8.5417, 47.3769, "Zürich", "Switzerland", "CH")], milano: [town(9.19, 45.4642, "Milan", "Italy", "IT")], kassel: [town(9.4796, 51.3127, "Kassel", "Germany", "DE")] };
(async () => {
  const server = await serve(path.resolve(site)), browser = await chromium.launch();
  for (const [size, screen] of [["phone", { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }], ["laptop", { viewport: { width: 1366, height: 800 } }]]) {
    const context = await browser.newContext({ ...screen, permissions: ["geolocation"], geolocation: { latitude: 49.9210, longitude: 8.4120 } }), tab = await context.newPage(); tab.on("pageerror", (error) => check(size + ": no error on the page", false, error.message.slice(0, 160)));
    await context.route((url) => !address.includes(url.hostname), (route) => { const url = new URL(route.request().url()); if (!url.hostname.includes("photon")) return route.abort(); return route.fulfill({ contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ type: "FeatureCollection", features: ANSWERS[url.searchParams.get("q").toLowerCase()] || [] }) }); });
    await context.route("**/picture.js*", (route) => route.fulfill({ contentType: "text/javascript", body: "export const makePicture = async (given) => { globalThis.given = { title: given.title, names: given.places.map((place) => place.name) }; return new Blob(['x']); }; export const handOver = async () => {};" }));
    await tab.goto(address + start + "#trials=1&picture=on"); await tab.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady(), null, { timeout: 200000 });
    const note = () => tab.evaluate(() => { const one = document.getElementById("finderNote"); return one.hidden ? "" : one.textContent; });
    const ask = async (question) => { await tab.evaluate((question) => { const input = document.getElementById("searchInput"); input.focus(); input.value = question; input.dispatchEvent(new Event("input", { bubbles: true })); }, question); 
      // The first search waits for the names of all towns and stations; one with a result is over when the result stands there.
      await tab.waitForFunction(() => { const one = document.getElementById("finderNote"); return document.querySelector(".searchResult") || (!one.hidden && /can’t be chosen|Nothing found/.test(one.textContent)); }, null, { timeout: 40000 }).catch(() => {}); await tab.waitForTimeout(1200); return note(); };
    for (const [question, expected] of [["Zürich", "Zürich (Switzerland) can’t be chosen: this page has no timetables for that area."], ["Milano", "Milan (Italy) can’t be chosen: this page has no timetables for that area."], ["Kassel", ""]]) { const said = await ask(question); check(`${size}: searching ${question}`, said === expected, said || "no note"); }
    await tab.evaluate(() => { const input = document.getElementById("searchInput"); input.value = ""; input.dispatchEvent(new Event("input", { bubbles: true })); input.blur(); });
    await tab.evaluate(() => { const { map } = germanyTravelTimes, lngLat = { lng: 8.2, lat: 46.8 }; map.jumpTo({ center: lngLat, zoom: 8 }); map.fire("click", { lngLat, point: map.project(lngLat), originalEvent: new MouseEvent("click") }); }); await tab.waitForTimeout(2500);
    check(size + ": tapping where nothing is", (await note()).startsWith("No travel times here: "), await note());
    await tab.evaluate(() => document.getElementById("locateButton").click()); await tab.waitForFunction(() => { const button = document.getElementById("addPlaceButton"); if (germanyTravelTimes.state.places.length) return true; if (germanyTravelTimes.state.selection && germanyTravelTimes.state.selection.name === "My location" && button.offsetParent) button.click(); return false; }, null, { timeout: 60000, polling: 400 });
    await tab.waitForTimeout(700); await tab.waitForFunction(() => germanyTravelTimes.countedPlaces() && germanyTravelTimes.isComplete(), null, { timeout: 200000 });
    const own = await tab.evaluate(() => germanyTravelTimes.state.places[0].name); check(size + ": in the list it stays My location", own === "My location", own);
    const given = await tab.evaluate(async () => { germanyTravelTimes.map.jumpTo({ zoom: 8 }); for (let attempt = 0; attempt < 60 && !globalThis.given; attempt++) { document.getElementById("pictureButton").click(); await new Promise((resolve) => setTimeout(resolve, 1000)); } return globalThis.given; });
    check(size + ": the picture names the town", Boolean(given) && !JSON.stringify(given).includes("My location") && /^How long from \p{L}/u.test(given.title), JSON.stringify(given));
    await context.close();
  }
  console.log(failed ? "FAILED: " + failed + " of " + count : "ALL " + count + " PASSED"); await browser.close(); server.kill(); process.exitCode = failed ? 1 : 0;
})().catch((error) => { console.log("STOPPED: " + error.message.slice(0, 400)); process.exit(1); });
