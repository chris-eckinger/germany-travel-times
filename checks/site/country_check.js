// The browser checks of the neighbouring countries, at laptop and phone size. From the repository folder, with site/ packaged
// (package_site.py, then package_countries.py):
//     node checks/site/country_check.js luxembourg [laptop|phone]
// What is asked of each country stands in COUNTRIES below. site_check.js tests the page with Germany alone.
const fs = require("node:fs");
const path = require("node:path");
const { spawn } = require("node:child_process");
const { chromium } = require("playwright");

const siteFolder = process.env.SITE_FOLDER || path.resolve(__dirname, "..", "..", "site"), port = 20000 + process.pid % 40000, address = `http://localhost:${port}/`;
const SIZES = {
  laptop: { viewport: { width: 1366, height: 800 }, deviceScaleFactor: 1 },
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
};
// main: a point in the country; near: a German city with trains to it; minutes: between which values the trip main -> near may
// lie over the day (weekday, overall); inside: a second point of the country; coveredWithTicket: whether D-Ticket reaches main from near.
const COUNTRIES = {
  luxembourg: { name: "Luxembourg", main: [49.6000, 6.1343, "Luxembourg Gare"], near: [49.7567, 6.6518, "Trier Hbf"], minutes: [55, 110], inside: [49.4960, 5.9850, "Esch-sur-Alzette"], search: "Luxembourg", coveredWithTicket: true },
  netherlands: { name: "the Netherlands", main: [51.9849, 5.9012, "Arnhem Centraal"], near: [51.8343, 6.2542, "Emmerich"], minutes: [30, 90], inside: [52.0894, 5.1101, "Utrecht Centraal"], search: "Arnhem", coveredWithTicket: true },
  denmark: { name: "Denmark", main: [54.9360, 8.8640, "Tønder"], near: [54.7897, 8.8340, "Niebüll"], minutes: [30, 120], inside: [55.6727, 12.5646, "København H"], search: "Tønder", coveredWithTicket: true,
    // Bornholm is reached by a ferry from Ystad in Sweden, and the Danish timetable has no train to Ystad
    unreachable: { name: "Bornholm", south: 54.9, west: 14.5, north: 55.4, east: 15.3 } },
};
const country = process.argv[2], facts = COUNTRIES[country], onlySize = process.argv[3];
if (!facts) { console.error("which country?"); process.exit(1); }
const startedAt = Date.now(), outcomes = [];
let sizeNow = "";
const check = (name, passed, detail) => { outcomes.push(Boolean(passed)); console.log(((Date.now() - startedAt) / 1000).toFixed(0).padStart(4) + " s " + sizeNow.padEnd(6) + (passed ? "  ok      " : "  FAILED  ") + name + (detail === undefined ? "" : ": " + detail)); };
const ready = (page) => page.waitForFunction(() => globalThis.germanyTravelTimes && !document.getElementById("countriesSection").hidden, null, { timeout: 180000 });
const complete = (page) => page.waitForFunction(() => germanyTravelTimes.isComplete() && !germanyTravelTimes.calculations.state.running, null, { timeout: 600000, polling: 200 });
const selectAndAdd = (page, [latitude, longitude, name]) => page.evaluate(([at, along]) => { germanyTravelTimes.map.jumpTo({ center: [along, at], zoom: 11 }); }, [latitude, longitude]).then(async () => {
  await page.waitForTimeout(800);
  const box = await (await page.$("#map")).boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForSelector("#selectionCard:not([hidden])", { timeout: 10000 });
  await page.click("#addPlaceButton");
  return name;
});
const valueAt = (page, [latitude, longitude]) => page.evaluate(([at, along]) => germanyTravelTimes.valueOfTile(germanyTravelTimes.tileAt(at, along)), [latitude, longitude]);
const text = (page, selector) => page.evaluate((wanted) => { const found = document.querySelector(wanted); return found && !found.hidden ? found.textContent : ""; }, selector);

async function runSize(size, browser) {
  sizeNow = size;
  const context = await browser.newContext(SIZES[size]), page = await context.newPage(), errors = [], requested = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("dialog", (dialog) => dialog.accept());
  page.on("request", (request) => requested.push(new URL(request.url()).pathname));
  await context.route("https://photon.komoot.io/**", (route) => route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ type: "FeatureCollection", features: [
    { type: "Feature", geometry: { type: "Point", coordinates: [facts.main[1], facts.main[0]] }, properties: { name: facts.main[2], countrycode: { luxembourg: "LU", netherlands: "NL", denmark: "DK" }[country] } }] }) }));
  const openPanel = async () => { if (size === "phone" && await page.evaluate(() => document.getElementById("panel").classList.contains("collapsed"))) { await page.tap("#panelHeader"); await page.waitForTimeout(300); } };
  const closePanel = async () => { if (size === "phone" && !(await page.evaluate(() => document.getElementById("panel").classList.contains("collapsed")))) { await page.tap("#panelHeader"); await page.waitForTimeout(300); } };
  const restart = async (action) => { await Promise.all([page.waitForNavigation({ timeout: 60000 }), action()]); await ready(page); };

  // --- Germany alone ---
  await page.goto(address); await ready(page);
  check("Germany alone downloads nothing of another country", !requested.some((file) => file.includes("/data/countries/")) && await page.evaluate(() => !germanyTravelTimes.countries()));
  await selectAndAdd(page, facts.near); await complete(page);
  const alone = await page.evaluate(() => Array.from(germanyTravelTimes.allValues(), (value) => (value !== value ? -1 : value)));
  const germanTiles = alone.length;

  // --- a search that leads into the country offers to switch it on ---
  await page.fill("#searchInput", facts.search);
  await page.waitForFunction(() => document.querySelector("#searchResults button"), null, { timeout: 30000 });
  check("the search finds the place and says that its country is not switched on", (await text(page, "#searchResults")).includes("not switched on"), await text(page, "#searchResults"));
  await page.click("#searchResults button"); await page.waitForSelector("#finderNote button");
  check("choosing it offers to switch the country on", (await text(page, "#finderNote")).includes(facts.name), await text(page, "#finderNote"));
  await restart(() => page.click("#finderNote button"));
  const active = await page.evaluate(() => ({ countries: germanyTravelTimes.countries(), tiles: germanyTravelTimes.tiles.count, home: germanyTravelTimes.tiles.homeCount, selection: germanyTravelTimes.state.selection && germanyTravelTimes.state.selection.name, places: germanyTravelTimes.state.places.length }));
  check("the page starts again with the country, the place chosen is selected, the list is kept", active.countries && active.countries.keys.includes(country) && active.home === germanTiles && active.tiles > germanTiles && active.selection === facts.main[2] && active.places === 1, `${active.tiles - germanTiles} tiles more`);
  await complete(page);

  // --- values across the border ---
  const joined = await page.evaluate(() => Array.from(germanyTravelTimes.allValues(), (value) => (value !== value ? -1 : value)));
  let slower = 0, faster = 0, farthest = 0;
  for (let tile = 0; tile < germanTiles; tile++) { const before = alone[tile] < 0 ? 1e9 : alone[tile], now = joined[tile] < 0 ? 1e9 : joined[tile]; if (now > before + 0.01) { slower++; farthest = Math.max(farthest, now - before); } else if (now < before - 0.01) faster++; }
  // Germany's own feed counts inside Germany, also in joined trips. A tile may only lose the minutes that are evened out where the feeds change over.
  check("with the country Germany's tiles get faster or stay as they are", slower < 200 && farthest < 5, `${faster} faster, ${slower} slower, at most ${farthest.toFixed(1)} min`);
  const [without, known, abroadCount] = await page.evaluate((box) => {
    const { tiles } = germanyTravelTimes, values = germanyTravelTimes.allValues(); let without = 0, known = 0;
    for (let tile = tiles.homeCount; tile < tiles.count; tile++) if (values[tile] !== values[tile]) { const latitude = tiles.latitudeE7[tile] / 1e7, longitude = tiles.longitudeE7[tile] / 1e7; if (box && latitude > box.south && latitude < box.north && longitude > box.west && longitude < box.east) known++; else without++; }
    return [without, known, tiles.count - tiles.homeCount];
  }, facts.unreachable);
  check("the country's tiles have travel times", without < abroadCount / 100, `${without} of ${abroadCount} without a connection${facts.unreachable ? `, and ${known} on ${facts.unreachable.name}` : ""}`);
  const there = await valueAt(page, facts.main), inside = await valueAt(page, facts.inside);
  check(`${facts.near[2]} to ${facts.main[2]} is plausible`, there > facts.minutes[0] && there < facts.minutes[1], `${there && there.toFixed(1)} min; ${facts.inside[2]} ${inside && inside.toFixed(1)} min`);
  const outerText = await page.evaluate(() => document.getElementById("aboutText").textContent + document.getElementById("creditsText").textContent + document.querySelector(".maplibregl-ctrl-attrib").textContent);
  const credit = await page.evaluate((key) => germanyTravelTimes.countryIndex().countries[key].timetable.publisher, country);
  check("the country's sources are credited in the text and on the map", outerText.split(credit).length >= 3 && outerText.split("Kontur Population").length >= 3);
  if (size === "phone") {
    const box = () => page.evaluate(() => { const found = document.querySelector(".maplibregl-ctrl-attrib"), around = found.getBoundingClientRect(); return { height: Math.round(around.height), text: found.innerText }; });
    const folded = await box(); await page.tap(".maplibregl-ctrl-attrib-button"); await page.waitForTimeout(300);
    const opened = await box(); await page.tap(".maplibregl-ctrl-attrib-button"); await page.waitForTimeout(300);
    check("the credits on the map start folded and open on a tap", folded.height < 50 && opened.height > 100 && opened.text.includes(credit), `${folded.height} and ${opened.height} pixels high`);
  }
  await page.screenshot({ path: path.join(__dirname, "screenshots", `${country}-${size}.png`) });

  // --- the place abroad, D-Ticket ---
  await closePanel(); await page.click("#selectionClose").catch(() => {});
  await selectAndAdd(page, facts.main); await complete(page);
  const back = await valueAt(page, facts.near);
  check("a place abroad counts together with the German one", Number.isFinite(back) && await page.evaluate(() => germanyTravelTimes.countedPlaces() === 2));
  await page.evaluate(([at, along]) => { germanyTravelTimes.calculations.watched.tile = germanyTravelTimes.tileAt(at, along); }, facts.main);   // a phone holds one single result: the tile's hours are noted as each comes in
  await openPanel(); await page.click("#ticketSwitch button[data-value=deutschlandticket]"); await complete(page);
  const ticket = await page.evaluate(([at, along]) => germanyTravelTimes.hourlyMinutes(0, germanyTravelTimes.tileAt(at, along)), facts.main);
  const mean = ticket.reduce((sum, minutes) => sum + minutes, 0) / 24;
  check("D-Ticket only counts the covered way across the border", facts.coveredWithTicket ? mean < facts.minutes[1] * 2.5 : mean > facts.minutes[1], mean.toFixed(1) + " min on average over the hours");
  // Within about 15 km of the covered station every tile has a value: abroad the walk to a covered station counts however far it is.
  const around = await page.evaluate(([at, along]) => { const { tiles } = germanyTravelTimes; let count = 0, without = 0; for (let tile = tiles.homeCount; tile < tiles.count; tile++) if (Math.hypot(tiles.latitudeE7[tile] / 1e7 - at, (tiles.longitudeE7[tile] / 1e7 - along) * 0.6) < 0.13) { count++; const value = germanyTravelTimes.valueOfTile(tile); if (value !== value) without++; } return [count, without]; }, facts.main);
  check("D-Ticket only reaches the tiles around a covered station on foot", around[0] > 100 && around[1] < around[0] / 100, `${around[1]} of ${around[0]} without a value`);
  await page.click("#ticketSwitch button[data-value=all]"); await complete(page);

  // --- a second visit ---
  await page.waitForFunction(() => germanyTravelTimes.allKept(), null, { timeout: 180000, polling: 250 });
  requested.length = 0; await page.reload(); await ready(page); await complete(page);
  check("a second visit shows the kept results without a download or a calculation", !requested.some((file) => /\/data\/.*\.bin$/.test(file)) && await page.evaluate(() => germanyTravelTimes.calculations.state.finishedCount === 0));

  // --- switched off, and on again ---
  await openPanel(); await restart(() => page.click(`#countryRows input[data-country=${country}]`));
  check("switched off: the place abroad waits and the page says so", (await text(page, "#awayNote")).includes(facts.name) && await page.evaluate(() => germanyTravelTimes.state.places.length === 1 && !germanyTravelTimes.countries()), await text(page, "#awayText"));
  await complete(page);
  const again = await page.evaluate(() => Array.from(germanyTravelTimes.allValues(), (value) => (value !== value ? -1 : value)));
  check("Germany alone shows its own values again", again.length === alone.length && again.every((value, tile) => (value < 0) === (alone[tile] < 0) && Math.abs(value - alone[tile]) < 1.6 + 0.012 * alone[tile]));
  await openPanel(); await restart(() => page.click("#awayButton"));
  check("switched on again: both places are back", await page.evaluate(() => germanyTravelTimes.state.places.length === 2 && Boolean(germanyTravelTimes.countries())));

  // --- a link with the country, and a ready-made list ---
  const linked = await browser.newContext(SIZES[size]), other = await linked.newPage();
  other.on("pageerror", (error) => errors.push(error.message));
  await other.goto(address + "#list=esn-east&countries=" + country); await ready(other);
  // the ready-made results may follow a publish later: without them there is no preview, only the calculation
  if (await other.evaluate(() => Boolean(germanyTravelTimes.manifest.prestored))) {
    await other.waitForFunction(() => germanyTravelTimes.homePreviewShown() && germanyTravelTimes.allValues(), null, { timeout: 120000 });
    const preview = await other.evaluate(() => ({ grey: germanyTravelTimes.tilesNotYet(), abroad: germanyTravelTimes.tiles.count - germanyTravelTimes.tiles.homeCount, done: germanyTravelTimes.calculations.state.finishedCount, legend: document.getElementById("legendNote").textContent }));
    check("a ready-made list shows Germany at once and says what is missing", preview.grey === preview.abroad && preview.legend.includes("leaves out trips"), `${preview.done} calculations by then`);
  }
  await complete(other);
  check("then the values with the country take their place", await other.evaluate(() => !germanyTravelTimes.homePreviewShown() && germanyTravelTimes.tilesNotYet() === 0 && germanyTravelTimes.calculations.state.finishedCount >= 7 && location.hash.includes("countries=")), await other.evaluate(() => location.hash));
  // --- the device closes the page under the work ---
  await other.evaluate((key) => sessionStorage.setItem("germany-travel-times-v1-countries-busy", key), country);
  await other.goto("about:blank"); await other.goto(address); await ready(other);
  check("after the device closed the page it runs with Germany alone and says so", await other.evaluate(() => !germanyTravelTimes.countries()) && (await text(other, "#countriesNote")).includes("closed the page"), await text(other, "#finderNote"));
  await linked.close();

  // --- the list of countries cannot be read ---
  await context.route("**/countries.json", (route) => route.abort("connectionreset"));
  await page.goto("about:blank"); await page.goto(address); await page.waitForFunction(() => globalThis.germanyTravelTimes, null, { timeout: 180000 });
  check("without the list of countries the page runs with Germany alone and says so", await page.evaluate(() => !germanyTravelTimes.countries() && germanyTravelTimes.state.places.length === 1) && (await text(page, "#finderNote")).includes("not available"));
  check("no script errors", errors.length === 0, errors.join(" | ") || undefined);
  await context.close();
}

(async () => {
  fs.mkdirSync(path.join(__dirname, "screenshots"), { recursive: true });
  const server = spawn("python3", ["-I", "-m", "http.server", String(port), "--directory", siteFolder], { stdio: "ignore" });
  server.on("exit", (code) => { if (code) { console.error("the web server of this check did not start"); process.exit(1); } });
  await new Promise((resolve) => setTimeout(resolve, 1500));
  const browser = await chromium.launch();
  try { for (const size of Object.keys(SIZES)) if (!onlySize || onlySize === size) await runSize(size, browser).catch((error) => check("the run at this size", false, error.message)); }
  finally { await browser.close(); server.kill(); }
  console.log(outcomes.every(Boolean) ? `PASSED, ${outcomes.length} checks` : `FAILED, ${outcomes.filter((passed) => !passed).length} of ${outcomes.length}`);
  process.exit(outcomes.every(Boolean) ? 0 : 1);
})();
