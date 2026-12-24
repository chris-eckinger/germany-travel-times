// The browser check of the city in front of a stop's name (placeNameOf in web/search.js, web/cities.json, cities-*.bin by region): on the card, in the list of places and in the search.
//     node checks/site/cities_check.js <served folder> <page in it, "" for its root> [folder for pictures]
const playwright = require("playwright"), { serve, address } = require("./serve.js");
const [folder, page, pictures] = process.argv.slice(2); if (page === undefined) { console.log("Usage: see the first lines of this file"); process.exit(2); }
const outcomes = [], check = (name, isRight, more = "") => { outcomes.push(isRight); console.log((isRight ? "ok      " : "FAILED  ") + name + (more === "" ? "" : "  (" + more + ")")); };
// [where, what the name begins with, what it must not contain]
const SPOTS = { Munich: [[11.558, 48.1402], /^München, /], Stuttgart: [[9.182, 48.7839], /^Stuttgart/], Berlin: [[13.3695, 52.525], /Berlin/, /^Berlin, .*Berlin/], Cologne: [[6.9589, 50.943], /Köln/, /^Köln, .*Köln/],
  London: [[-0.0877, 51.505], /^London/, /London.*London/], Paris: [[2.3387, 48.8606], /^Paris/, /Paris.*Paris/], Stockholm: [[18.0586, 59.331], /^Stockholm/, /Stockholm.*Stockholm/], Dublin: [[-6.2603, 53.3498], /^Dublin/, /Dublin.*Dublin/],
  Riga: [[24.12, 56.947], /^Rīga/, /R[iī]ga.*R[iī]ga/], Brussels: [[4.3517, 50.8467], /Bruxelles|Brussel/, /Bruxelles.*Bruxelles/], Copenhagen: [[12.5683, 55.6761], /København/, /København.*København/], Prague: [[14.4378, 50.0755], /Praha/, /Praha.*Praha/], Amsterdam: [[4.9, 52.373], /Amsterdam/, /Amsterdam.*Amsterdam/],
  Bucharest: [[26.0234, 44.4792], /^București, /], Düsseldorf: [[6.7900, 51.2338], /^Düsseldorf, /, /, D-/], "far out in Munich": [[11.4807, 48.1781], /^München, /], "far out in London": [[-0.1659, 51.4416], /^London, /],
  "beside Potsdam": [[13.0945, 52.4135], /^Berlin/, /Potsdam/], "Kehl beside Strasbourg": [[7.808, 48.576], /./, /^Strasbourg/], "Solna beside Stockholm": [[18.0101, 59.365], /./, /^Stockholm, /], "Unterhaching beside Munich": [[11.612, 48.066], /./, /^München, /] };
const OLD = "Hauptbahnhof Nord";

(async () => {
  const server = await serve(folder), browser = await playwright.chromium.launch();
  for (const [size, screen] of [["phone", { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }], ["laptop", { viewport: { width: 1366, height: 768 } }]]) {
    const context = await browser.newContext(screen), tab = await context.newPage(); tab.on("pageerror", (error) => check(size + ": no script errors", false, error.stack));
    // The address search is silent: the page's own stop names answer.
    await context.route((url) => !/^(localhost|127\.0\.0\.1)$/.test(url.hostname), (route) => route.abort()); await tab.goto(address + page);
    const settled = (count) => tab.waitForFunction((count) => globalThis.germanyTravelTimes && germanyTravelTimes.isReady() && germanyTravelTimes.countedPlaces() === count && germanyTravelTimes.isComplete(), count, { timeout: 120000 }); await settled(0);
    const tap = ([lng, lat]) => tab.evaluate(([lng, lat]) => { const { map } = germanyTravelTimes, lngLat = { lng, lat }; map.fire("click", { lngLat, point: map.project(lngLat), originalEvent: new MouseEvent("click") }); }, [lng, lat]);
    const names = {}; let isFirst = true;
    for (const [city, [spot, begins, not]] of Object.entries(SPOTS)) {
      await tap(spot); await tab.waitForFunction(([lat, lng]) => { const one = germanyTravelTimes.state.selection; return one && one.latitude === lat && one.longitude === lng && /^Near /.test(one.name); }, [spot[1], spot[0]], { timeout: 60000 });
      const name = names[city] = (await tab.evaluate(() => germanyTravelTimes.state.selection.name)).replace(/^Near /, ""); check(size + ": " + city, begins.test(name) && !(not && not.test(name)), name);
      if (isFirst) { await tab.waitForFunction(() => !document.getElementById("addPlaceButton").disabled); await tab.evaluate(() => document.getElementById("addPlaceButton").click()); await settled(1); isFirst = false; }
    }
    const places = () => tab.evaluate(() => germanyTravelTimes.state.places.map((place) => place.name).join()); check(size + ": the place is called like the card", await places() === names.Munich, await places());
    // A name from before stays: in a kept place and in a link.
    await tab.evaluate((old) => { const input = [...document.querySelectorAll("input")].find((one) => /^München, /.test(one.value)); input.value = old; input.dispatchEvent(new Event("input", { bubbles: true })); input.dispatchEvent(new Event("change", { bubbles: true })); }, OLD);
    await tab.waitForTimeout(800); await tab.reload(); await settled(1); await tab.evaluate((center) => germanyTravelTimes.map.jumpTo({ center, zoom: 9 }), SPOTS.London[0]); await tab.waitForTimeout(4000); await tap(SPOTS.London[0]); await tab.waitForFunction(() => /^Near London/.test((germanyTravelTimes.state.selection || {}).name), null, { timeout: 60000 }); check(size + ": a kept place keeps its old name", await places() === OLD, await places());
    const ask = async (question) => { await tab.fill("#searchInput", question); await tab.waitForTimeout(7000); return tab.evaluate(() => [...document.querySelectorAll("#searchResults > *")].map((one) => one.innerText.replace(/\s*\n\s*/g, " | ")).filter(Boolean)); };
    const square = await ask("Marienplatz"); check(size + ": the search names the city too", square.some((one) => /^München, Marienplatz/.test(one)), square.slice(0, 4).join(" // "));
    for (const question of ["München Marienplatz", "Munich Marienplatz", "Marienplatz München"]) { const found = await ask(question); check(size + ": " + question + " finds it, though the timetable leaves the city out", /^München, Marienplatz/.test(found[0]), found.slice(0, 3).join(" // ")); }
    const labels = square.map((one) => one.split(" | ")[0]); check(size + ": entries of the same name say where they are", square.every((one, at) => labels.filter((other) => other === labels[at]).length === 1 || / near /.test(one)));
    // All places in one city: the rows of the card leave it out, the places keep their full names.
    await tab.evaluate((name) => { document.getElementById("searchInput").value = ""; const input = [...document.querySelectorAll("input")].find((one) => one.getAttribute("aria-label") === "Name of place 1"); input.value = name; input.dispatchEvent(new Event("input", { bubbles: true })); germanyTravelTimes.map.jumpTo({ center: [11.5, 48.15], zoom: 9 }); }, names.Munich);
    const near = async (spot) => { await tap(spot); await tab.waitForFunction(([lat, lng]) => { const one = germanyTravelTimes.state.selection; return one && one.latitude === lat && one.longitude === lng && /^Near /.test(one.name) && !document.getElementById("addPlaceButton").disabled; }, [spot[1], spot[0]], { timeout: 60000 }); };
    await near(SPOTS["far out in Munich"][0]); await tab.evaluate(() => document.getElementById("addPlaceButton").click()); await settled(2); await near(SPOTS["Unterhaching beside Munich"][0]); await tab.waitForTimeout(1500);
    const rows = await tab.evaluate(() => [...document.querySelectorAll("#selectionCard .eachName")].map((one) => one.textContent)); check(size + ": rows of places in one city go without it", rows.length === 2 && rows.every((row) => row && !/München/.test(row)) && (await places()).split("München, ").length === 3, rows.join(" // ") + " ← " + await places());
    if (pictures) await tab.screenshot({ path: pictures + "/" + size + ".png" });
    await context.close();
  }
  // On a phone, places added faster than their names come: every name has to follow, though the map has let go of the tiles by then.
  const slow = await (await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage(); await slow.route(/\/names-/, async (route) => { await new Promise((resolve) => setTimeout(resolve, 1500)); route.continue(); }); await slow.goto(address + page);
  const counted = (count) => slow.waitForFunction((count) => globalThis.germanyTravelTimes && germanyTravelTimes.isReady() && germanyTravelTimes.countedPlaces() === count && germanyTravelTimes.isComplete(), count, { timeout: 120000 }); await counted(0); let number = 0;
  for (const [lng, lat] of [[6.0914, 50.7678], [13.3695, 52.525], [11.558, 48.1402], [10.0067, 53.5528], [13.732, 51.0403]]) {
    await slow.evaluate(([lng, lat]) => { const { map } = germanyTravelTimes, lngLat = { lng, lat }; map.fire("click", { lngLat, point: map.project(lngLat), originalEvent: new MouseEvent("click") }); }, [lng, lat]);
    await slow.waitForFunction(() => !document.getElementById("addPlaceButton").disabled); await slow.evaluate(() => { document.getElementById("addPlaceButton").click(); document.getElementById("selectionClose").click(); }); await counted(++number);
  }
  await slow.waitForTimeout(12000); const late = await slow.evaluate(() => germanyTravelTimes.state.places.map((place) => place.name)); check("phone: names that come late still come", late.length === 5 && late.every((name) => !/\d°/.test(name)), late.join(" // "));
  await browser.close(); server.kill();
  console.log(outcomes.every(Boolean) ? "\nALL " + outcomes.length + " PASSED" : "\nFAILED: " + outcomes.filter((one) => !one).length + " of " + outcomes.length); process.exit(outcomes.every(Boolean) ? 0 : 1);
})().catch((error) => { console.log("STOPPED: " + error.message); process.exit(1); });
