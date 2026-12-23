// The browser checks of the neighbouring countries, at laptop and phone size. From the repository folder, with site/ packaged
// (package_site.py, then package_countries.py):
//     node checks/site/country_check.js luxembourg [laptop|phone]
// What is asked of each country stands in COUNTRIES below. site_check.js tests the page with Germany alone.
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { chromium } = require("playwright");

const siteFolder = process.env.SITE_FOLDER || path.resolve(__dirname, "..", "..", "site"), { address, serve, chosenByHand } = require("./serve.js");
const SIZES = {
  laptop: { viewport: { width: 1366, height: 800 }, deviceScaleFactor: 1 },
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
};
// main: a point in the country; near: a German city with trains to it; minutes: between which values the trip main -> near may
// lie over the day (weekday, overall); inside: a second point of the country; coveredWithTicket: whether D-Ticket reaches main from near;
// tooFarWithTicket: main is not covered and more than a day's walk from the last covered station, so nothing around it may have a value.
// far: without any station of the ticket. empty: the measured share of tiles beyond the 24 hours from near, plus about two hundredths (Sweden 0.493, Norway 0.730, since "Overall" leaves the night out); 0.01 where nothing is named.
const COUNTRIES = {
  luxembourg: { name: "Luxembourg", main: [49.6000, 6.1343, "Luxembourg Gare"], near: [49.7567, 6.6518, "Trier Hbf"], minutes: [55, 110], inside: [49.4960, 5.9850, "Esch-sur-Alzette"], search: "Luxembourg", coveredWithTicket: true },
  netherlands: { name: "the Netherlands", main: [51.9849, 5.9012, "Arnhem Centraal"], near: [51.8343, 6.2542, "Emmerich"], minutes: [30, 90], inside: [52.0894, 5.1101, "Utrecht Centraal"], search: "Arnhem", coveredWithTicket: true },
  denmark: { name: "Denmark", main: [54.9360, 8.8640, "Tønder"], near: [54.7897, 8.8340, "Niebüll"], minutes: [30, 120], inside: [55.6727, 12.5646, "København H"], search: "Tønder", coveredWithTicket: true,
    // Bornholm is reached by a ferry from Ystad in Sweden, and the Danish timetable has no train to Ystad
    unreachable: { name: "Bornholm", south: 54.9, west: 14.5, north: 55.4, east: 15.3 } },
  belgium: { name: "Belgium", main: [50.6246, 5.5666, "Liège-Guillemins"], near: [50.7678, 6.0912, "Aachen Hbf"], minutes: [50, 130], inside: [50.8455, 4.3571, "Bruxelles Central"], search: "Liège", coveredWithTicket: false },
  czechia: { name: "Czechia", main: [50.0830, 14.4353, "Praha hlavní nádraží"], near: [51.0403, 13.7320, "Dresden Hbf"], minutes: [130, 260], inside: [49.1908, 16.6128, "Brno hlavní nádraží"], search: "Praha", coveredWithTicket: false, tooFarWithTicket: true, coveredAbroad: [[50.8553, 14.8459, "Hrádek nad Nisou"], [50.9115, 14.6183, "Varnsdorf"], [50.4915, 13.0316, "Vejprty"]] },
  slovakia: { name: "Slovakia", main: [48.1585, 17.1065, "Bratislava hlavná stanica"], near: [51.0403, 13.7320, "Dresden Hbf"], minutes: [380, 720], inside: [48.7227, 21.2680, "Košice"], search: "Bratislava", coveredWithTicket: false, tooFarWithTicket: true },
  slovenia: { name: "Slovenia", main: [46.0581, 14.5058, "Ljubljana"], near: [47.8500, 12.1190, "Rosenheim"], minutes: [250, 1200], inside: [46.5625, 15.6577, "Maribor"], search: "Ljubljana", coveredWithTicket: false, tooFarWithTicket: true },
  hungary: { name: "Hungary", apart: true, main: [47.5105, 19.0566, "Budapest-Nyugati"], near: [49.7567, 6.6518, "Trier Hbf"], inside: [47.7785, 19.1290, "Vác"], minutes: [25, 120], search: "Budapest",
    joined: { near: [48.1403, 11.5600, "München Hbf"], minutes: [380, 900], coveredWithTicket: false, tooFarWithTicket: true } },
  croatia: { name: "Croatia", apart: true, main: [45.8046, 15.9786, "Zagreb Glavni kolodvor"], near: [49.7567, 6.6518, "Trier Hbf"], inside: [45.4930, 15.5560, "Karlovac"], minutes: [90, 200], search: "Zagreb",
    joined: { near: [47.8500, 12.1190, "Rosenheim"], minutes: [300, 1300], coveredWithTicket: false, tooFarWithTicket: true } },
  spain: { name: "Spain", apart: true, main: [40.4066, -3.6892, "Madrid-Puerta de Atocha"], near: [49.7567, 6.6518, "Trier Hbf"], inside: [41.3793, 2.1404, "Barcelona-Sants"], minutes: [150, 330], search: "Madrid" },
  france: { name: "France", main: [48.5850, 7.7345, "Strasbourg"], near: [48.4765, 7.9465, "Offenburg"], minutes: [30, 110], inside: [48.8768, 2.3592, "Paris Est"], search: "Strasbourg", coveredWithTicket: false, coveredAbroad: [[49.0414, 7.9460, "Wissembourg"], [48.9700, 8.1850, "Lauterbourg"]],
    // no file has a ferry to Corsica
    unreachable: { name: "Corsica", south: 41.2, west: 8.4, north: 43.1, east: 9.7 } },
  // Countries without a link: nothing goes there from Germany. minutes: main to inside; the page's values of main are compared with the native program's.
  ireland: { name: "Ireland and Northern Ireland", apart: true, main: [53.3466, -6.2930, "Dublin Heuston"], near: [49.7567, 6.6518, "Trier Hbf"], inside: [51.9018, -8.4582, "Cork Kent"], minutes: [170, 300], search: "Dublin" },
  finland: { name: "Finland", apart: true, main: [60.1719, 24.9414, "Helsinki"], near: [49.7567, 6.6518, "Trier Hbf"], inside: [61.4983, 23.7736, "Tampere"], minutes: [110, 210], search: "Helsinki" },
  estonia: { name: "Estonia", apart: true, main: [59.4400, 24.7370, "Tallinn"], near: [49.7567, 6.6518, "Trier Hbf"], inside: [58.3737, 26.7070, "Tartu"], minutes: [130, 330], search: "Tallinn" },
  latvia: { name: "Latvia", apart: true, main: [56.9470, 24.1200, "Rīga"], near: [49.7567, 6.6518, "Trier Hbf"], inside: [55.8720, 26.5270, "Daugavpils"], minutes: [190, 450], search: "Riga" },
  cyprus: { name: "Cyprus", apart: true, main: [35.1725, 33.3617, "Nicosia Solomou"], near: [49.7567, 6.6518, "Trier Hbf"], inside: [34.6786, 33.0413, "Limassol"], minutes: [70, 260], search: "Nicosia" },
// Germany with Sweden alone: the German file has the trains to København, the Swedish one those from there
  lithuania: { name: "Lithuania", apart: true, main: [54.6705, 25.2846, "Vilnius"], near: [49.7567, 6.6518, "Trier Hbf"], inside: [54.8867, 23.9306, "Kaunas"], minutes: [60, 200], search: "Vilnius" },
  "south-tyrol-trentino": { name: "South Tyrol and Trentino", main: [46.4966, 11.3584, "Bozen / Bolzano"], near: [48.1402, 11.5583, "München Hbf"], inside: [46.0722, 11.1194, "Trento"], minutes: [220, 420], search: "Bozen", coveredWithTicket: false, far: true, empty: 0.4 },
  sweden: { name: "Sweden", main: [55.6090, 13.0007, "Malmö C"], near: [53.5530, 10.0067, "Hamburg Hbf"], inside: [59.3303, 18.0586, "Stockholm C"], minutes: [330, 800], search: "Malmö", coveredWithTicket: false, far: true, empty: 0.51 },
  norway: { name: "Norway", main: [59.9110, 10.7530, "Oslo S"], near: [53.5530, 10.0067, "Hamburg Hbf"], inside: [59.7400, 10.2040, "Drammen"], minutes: [800, 1430], search: "Oslo", coveredWithTicket: false, far: true, empty: 0.75 },
  "great-britain": { name: "Great Britain", apart: true, main: [51.5284, -0.1337, "London Euston"], near: [49.7567, 6.6518, "Trier Hbf"], inside: [53.4770, -2.2300, "Manchester Piccadilly"], minutes: [150, 400], search: "London" },
  iceland: { name: "Iceland", apart: true, main: [64.1440, -21.9410, "Reykjavík"], near: [49.7567, 6.6518, "Trier Hbf"], inside: [63.9990, -22.5580, "Keflavík"], minutes: [40, 300], search: "Reykjav" },
};
const country = process.argv[2], onlySize = process.argv[3];
// joined: what holds instead once the site has a link between Germany and the country. EMPTY=<share> gives its "empty", for figures that are not public yet.
const linked = () => { try { return JSON.parse(fs.readFileSync(path.join(siteFolder, "countries.json"), "utf8")).links.some((link) => link.countries[0] === "germany" && link.countries[1] === country); } catch { return false; } };
const facts = COUNTRIES[country] && { ...COUNTRIES[country], ...(COUNTRIES[country].joined && linked() ? { apart: false, ...COUNTRIES[country].joined } : {}), ...(process.env.EMPTY ? { empty: Number(process.env.EMPTY) } : {}) };
if (!facts) { console.error("which country?"); process.exit(1); }
// apart: nothing leads to the country from Germany, or (joined) links lead there through others, but it lies beyond the 24 hours
// from near, as Finland does through Sweden. Which of the two holds is read from the links that were packaged.
const joinedWithGermany = (() => {
  const { links } = JSON.parse(fs.readFileSync(path.join(siteFolder, "countries.json"), "utf8")), found = new Set(["germany"]);
  for (let before = 0; before < found.size;) { before = found.size; for (const { countries } of links) if (countries.some((key) => found.has(key))) countries.forEach((key) => found.add(key)); }
  return found;
})();
const startedAt = Date.now(), outcomes = [];
let sizeNow = "";
const check = (name, passed, detail) => { outcomes.push(Boolean(passed)); console.log(((Date.now() - startedAt) / 1000).toFixed(0).padStart(4) + " s " + sizeNow.padEnd(6) + (passed ? "  ok      " : "  FAILED  ") + name + (detail === undefined ? "" : ": " + detail)); };
const ready = (page) => page.waitForFunction(() => globalThis.germanyTravelTimes && !document.getElementById("countriesSection").hidden, null, { timeout: 180000 });
// What the page is doing, for a wait that takes too long.
const stateOf = (page) => page.evaluate(() => { const page = germanyTravelTimes, { calculations } = page, { state } = calculations, { running } = state; return JSON.stringify({ complete: page.isComplete(), refining: page.isRefining(), running: running && [running.name, running.ticketMode, running.step, running.fraction, running.background, running.finer], waiting: state.waiting, loading: state.loadingText, engine: state.engine, failure: state.failure, finished: state.finishedCount, inMemory: calculations.resultsInMemory(), held: calculations.resultsKeptInMemory, counted: page.countedPlaces(), places: page.state.places.length, sums: page.homePreviewShown(), status: document.getElementById("statusLine").textContent }); });
const complete = async (page) => { try { await page.waitForFunction(() => germanyTravelTimes.isComplete() && !germanyTravelTimes.calculations.state.running, null, { timeout: 300000, polling: 200 }); } catch (error) { throw new Error(error.message + " " + await Promise.race([stateOf(page), new Promise((resolve) => setTimeout(resolve, 10000, "the page does not answer"))]).catch((other) => other.message)); } };
const selectAndAdd = (page, [latitude, longitude, name]) => page.evaluate(([at, along]) => { germanyTravelTimes.map.jumpTo({ center: [along, at], zoom: 11 }); }, [latitude, longitude]).then(async () => {
  await page.waitForTimeout(800);
  const box = await (await page.$("#map")).boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForSelector("#selectionCard:not([hidden])", { timeout: 10000 });
  const before = await page.evaluate(() => germanyTravelTimes.state.places.length);
  await page.click("#addPlaceButton");
  await page.waitForFunction((count) => germanyTravelTimes.state.places.length > count, before, { timeout: 60000 });      // a country with large tiles gets its small ones first
  return name;
});
const valueAt = (page, [latitude, longitude]) => page.evaluate(([at, along]) => germanyTravelTimes.valueOfTile(germanyTravelTimes.tileAt(at, along)), [latitude, longitude]);
const text = (page, selector) => page.evaluate((wanted) => { const found = document.querySelector(wanted); return found && !found.hidden ? found.textContent : ""; }, selector);

async function runSize(size, browser) {
  const standsAlone = Boolean(facts.apart) && !joinedWithGermany.has(country);
  sizeNow = size;
  const context = await browser.newContext(SIZES[size]), page = await context.newPage(), errors = [], requested = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("dialog", (dialog) => dialog.accept());
  page.on("request", (request) => requested.push(new URL(request.url()).pathname));
  await context.route("https://photon.komoot.io/**", (route) => route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ type: "FeatureCollection", features: [
    { type: "Feature", geometry: { type: "Point", coordinates: [facts.main[1], facts.main[0]] }, properties: { name: facts.main[2], countrycode: { luxembourg: "LU", netherlands: "NL", denmark: "DK", belgium: "BE", czechia: "CZ", slovakia: "SK", slovenia: "SI", lithuania: "LT", "south-tyrol-trentino": "IT", "great-britain": "GB", ireland: "IE", finland: "FI", estonia: "EE", latvia: "LV", cyprus: "CY", sweden: "SE", norway: "NO", hungary: "HU", croatia: "HR" }[country] } }] }) }));
  const openPanel = async () => { if (size === "phone" && await page.evaluate(() => document.getElementById("panel").classList.contains("collapsed"))) { await page.tap("#panelHeader"); await page.waitForTimeout(300); } };
  const closePanel = async () => { if (size === "phone" && !(await page.evaluate(() => document.getElementById("panel").classList.contains("collapsed")))) { await page.tap("#panelHeader"); await page.waitForTimeout(300); } };
  // Too much memory for this device: the page asks first, and the check goes ahead as a visitor would.
  const goAhead = async (asked = page) => { for (const note of ["#finderNote", "#countriesWarning"]) if ((await text(asked, note)).includes("GB of memory")) { console.log("       " + size + "  warned   " + await text(asked, note)); await asked.evaluate((wanted) => document.querySelector(wanted + " button").click(), note); } };
  const restart = async (action) => { await Promise.all([page.waitForNavigation({ timeout: 60000 }), action().then(() => page.waitForTimeout(700)).then(() => goAhead()).catch(() => {})]); await ready(page); };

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
  check(standsAlone ? "Germany's values stay as they are" : "with the country Germany's tiles get faster or stay as they are", standsAlone ? !slower && !faster : slower < 200 && farthest < 5, `${faster} faster, ${slower} slower, at most ${farthest.toFixed(1)} min`);
  const [without, known, abroadCount] = await page.evaluate((box) => {
    const { tiles } = germanyTravelTimes, values = germanyTravelTimes.allValues(); let without = 0, known = 0;
    for (let tile = tiles.homeCount; tile < tiles.count; tile++) if (values[tile] !== values[tile]) { const latitude = tiles.latitudeE7[tile] / 1e7, longitude = tiles.longitudeE7[tile] / 1e7; if (box && latitude > box.south && latitude < box.north && longitude > box.west && longitude < box.east) known++; else without++; }
    return [without, known, tiles.count - tiles.homeCount];
  }, facts.unreachable);
  if (facts.apart && !standsAlone) check("the page does not call the country unconnected", known === 0 && !new RegExp(`${facts.name}[^.]*not connected`).test(await text(page, "#countriesNote")), `on: ${active.countries.keys.join(", ")}; ${without} of ${abroadCount} tiles beyond 24 hours; ${await text(page, "#countriesNote")}`);
  else if (facts.apart) check("the country's tiles are shown as without a connection, and the page says why", without === abroadCount && (await text(page, "#countriesNote")).includes("not connected with the other countries yet"), `${without} of ${abroadCount}; ${await text(page, "#countriesNote")}`);
  else check("the country's tiles have travel times", without < abroadCount * (facts.empty || 0.01), `${without} of ${abroadCount} without a connection${facts.unreachable ? `, and ${known} on ${facts.unreachable.name}` : ""}`);
  const there = await valueAt(page, facts.main), inside = await valueAt(page, facts.inside);
  if (!facts.apart) check(`${facts.near[2]} to ${facts.main[2]} is plausible`, there > facts.minutes[0] && there < facts.minutes[1], `${there && there.toFixed(1)} min; ${facts.inside[2]} ${inside && inside.toFixed(1)} min`);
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
  check("a place abroad counts together with the German one", (facts.apart || Number.isFinite(back)) && await page.evaluate(() => germanyTravelTimes.countedPlaces() === 2));
  await page.evaluate(([at, along]) => { germanyTravelTimes.calculations.watched.tile = germanyTravelTimes.tileAt(at, along); }, facts.main);   // a phone holds one single result: the tile's hours are noted as each comes in
  await openPanel(); await page.click("#ticketSwitch button[data-value=deutschlandticket]"); await complete(page);
  if (facts.apart) check(standsAlone ? "the page says that nothing connects the two places" : "the page does not say that nothing connects the two places", (await text(page, "#placesHint")).includes("Nothing connects these places") === standsAlone, await text(page, "#placesHint"));
  if (facts.apart) check("D-Ticket only shows the country without an error", await page.evaluate(() => germanyTravelTimes.isComplete()));
  const ticket = facts.apart ? [] : await page.evaluate(([at, along]) => germanyTravelTimes.hourlyMinutes(0, germanyTravelTimes.tileAt(at, along)), facts.main);
  const mean = ticket.reduce((sum, minutes) => sum + minutes, 0) / 24;
  if (!facts.apart) check("D-Ticket only counts the covered way across the border", facts.coveredWithTicket ? mean < facts.minutes[1] * 2.5 : mean > facts.minutes[1], mean.toFixed(1) + " min on average over the hours");
  // Within about 15 km of the covered station every tile has a value: abroad the walk to a covered station counts however far it is.
  const around = await page.evaluate(([at, along]) => { const { tiles } = germanyTravelTimes; let count = 0, without = 0; for (let tile = tiles.homeCount; tile < tiles.count; tile++) if (Math.hypot(tiles.latitudeE7[tile] / 1e7 - at, (tiles.longitudeE7[tile] / 1e7 - along) * 0.6) < 0.13) { count++; const value = germanyTravelTimes.valueOfTile(tile); if (value !== value) without++; } return [count, without]; }, facts.main);
  if (facts.coveredAbroad && size === "laptop") {                   // from the German place alone: the other one is out of reach. A phone does not keep the hours of any tile.
    const germanPlace = await page.evaluate(([at, along]) => { const { tiles, state } = germanyTravelTimes; return state.places.findIndex(({ tile }) => Math.abs(tiles.latitudeE7[tile] / 1e7 - at) < 0.02 && Math.abs(tiles.longitudeE7[tile] / 1e7 - along) < 0.02); }, facts.near);
    for (const [at, along, name] of facts.coveredAbroad) {
      const reached = await page.evaluate(([place, at, along]) => { const tile = germanyTravelTimes.tileAt(at, along); germanyTravelTimes.calculations.watched.tile = tile; return Array.from(germanyTravelTimes.hourlyMinutes(place, tile) || []); }, [germanPlace, at, along]);
      check(`D-Ticket only reaches ${name}`, reached.length === 24 && reached.every((minutes) => minutes > 0 && minutes < 1440), reached.map(Math.round).join(" "));
    }
  }
  if (facts.far || facts.tooFarWithTicket) check("D-Ticket only reaches nothing there", around[0] > 100 && around[1] === around[0], `${around[1]} of ${around[0]} without a value`);
  else if (!facts.apart) check("D-Ticket only reaches the tiles around a covered station on foot", around[0] > 100 && around[1] < around[0] / 100, `${around[1]} of ${around[0]} without a value`);
  await page.click("#ticketSwitch button[data-value=all]"); await complete(page);

  // --- a second visit ---
  await page.waitForFunction(() => germanyTravelTimes.allKept(), null, { timeout: 180000, polling: 250 });
  requested.length = 0; await page.reload(); await ready(page); await complete(page);
  check("a second visit shows the kept results without a download or a calculation", !requested.some((file) => /\/data\/.*\.bin$/.test(file)) && await page.evaluate(() => germanyTravelTimes.calculations.state.finishedCount === 0));

  // --- switched off, and on again ---
  await openPanel(); await restart(() => page.click(`#countryRows input[data-country=${country}]`));
  // Countries that came along (Sweden with Finland) stay on; each is switched off by itself.
  for (let left; (left = await page.evaluate(() => germanyTravelTimes.countries() && germanyTravelTimes.countries().keys.at(-1)));) { await openPanel(); await restart(() => page.click(`#countryRows input[data-country=${left}]`)); }
  await page.waitForSelector("#awayNote:not([hidden])", { state: "attached", timeout: 15000 }).catch(() => {});      // it comes with the country's outline
  check("switched off: the place abroad waits and the page says so", (await text(page, "#awayNote")).includes(facts.name) && await page.evaluate(() => germanyTravelTimes.state.places.length === 1 && !germanyTravelTimes.countries()), await text(page, "#awayText"));
  await complete(page);
  const again = await page.evaluate(() => Array.from(germanyTravelTimes.allValues(), (value) => (value !== value ? -1 : value)));
  check("Germany alone shows its own values again", again.length === alone.length && again.every((value, tile) => (value < 0) === (alone[tile] < 0) && Math.abs(value - alone[tile]) < 1.6 + 0.012 * alone[tile]));
  await openPanel(); await restart(() => page.click("#awayButton"));
  check("switched on again: both places are back", await page.evaluate(() => germanyTravelTimes.state.places.length === 2 && Boolean(germanyTravelTimes.countries())));

  // --- a place in a country that stands alone, compared with the native program ---
  if (standsAlone && size === "laptop") {
    await page.goto("about:blank");
    const context = await browser.newContext(SIZES[size]), only = await context.newPage(); only.on("pageerror", (error) => errors.push(error.message));
    await context.addInitScript(([place, key]) => { if (location.protocol === "about:") return; localStorage.setItem("germany-travel-times-v1", JSON.stringify({ places: [{ identifierText: "", name: place[2], weight: 1, point: [Math.round(place[0] * 1e7), Math.round(place[1] * 1e7)] }] })); localStorage.setItem("germany-travel-times-v1-countries", JSON.stringify([key])); }, [facts.main, country]);
    await only.goto(address); await ready(only); await complete(only);
    const own = await valueAt(only, facts.inside), germany = await only.evaluate(() => { const values = germanyTravelTimes.allValues(); let count = 0; for (let tile = 0; tile < germanyTravelTimes.tiles.homeCount; tile++) if (values[tile] === values[tile]) count++; return count; });
    check(`${facts.main[2]} to ${facts.inside[2]} is plausible, and no tile of Germany is reached`, own > facts.minutes[0] && own < facts.minutes[1] && germany === 0, `${own && own.toFixed(1)} min, ${germany} German tiles`);
    await only.screenshot({ path: path.join(__dirname, "screenshots", `${country}-alone-${size}.png`) });
    const output = path.join(require("node:os").tmpdir(), `country-native-${process.pid}.bin`);
    execFileSync("python3", ["-I", path.resolve(__dirname, "..", "country_native.py"), country, String(facts.main[0]), String(facts.main[1]), output]);
    const native = fs.readFileSync(output), count = native.readUInt32LE(0); fs.rmSync(output);
    const minutesOf = new Map(); for (let tile = 0; tile < count; tile++) minutesOf.set(native.readUInt32LE(8 + 8 * tile) + "," + native.readUInt32LE(4 + 8 * tile), tile);
    const shown = await only.evaluate(() => { const { tiles } = germanyTravelTimes, all = []; for (let tile = tiles.homeCount; tile < tiles.count; tile++) all.push([tiles.high[tile], tiles.low[tile], ...(germanyTravelTimes.hourlyMinutes(0, tile) || [])].join()); return all; });
    let same = 0, different = 0, missing = 0;
    // A tile shows the native values with a walk straight from the place, or those without it where the walk would cross open water.
    let without = 0, clearRight = 0, clearWrong = 0, waterRight = 0, waterWrong = 0;
    for (const line of shown) {
      const [high, low, ...hours] = line.split(",").map(Number), tile = minutesOf.get(high + "," + low);
      if (tile === undefined || hours.length !== 24) { missing++; continue; }
      const agrees = (start) => hours.every((minutes, hour) => minutes === native.readUInt16LE(start + 48 * tile + 2 * hour)), walked = agrees(4 + 8 * count), unwalked = agrees(4 + 56 * count), line50 = native[4 + 104 * count + tile];
      if (walked) same++; else if (unwalked) without++; else different++;
      if (line50 === 1) { if (walked) clearRight++; else clearWrong++; } else if (line50 === 2) { if (unwalked) waterRight++; else waterWrong++; }
    }
    check("all 24 hourly values of every tile are those of the native program", same > 1000 && !different && !missing, `${same} tiles the same, ${without} without the walk across water, ${different} different, ${missing} missing`);
    check("walks straight to a tile count over land and not across open water", clearWrong <= clearRight / 100 && waterWrong <= waterRight / 100, `lines tried: over land ${clearRight} right, ${clearWrong} wrong; across water ${waterRight} right, ${waterWrong} wrong`);
    await context.close(); await page.goto(address); await ready(page);
  }

  // --- a link with the country, and a ready-made list ---
  const linked = await browser.newContext(SIZES[size]), other = await linked.newPage();
  other.on("pageerror", (error) => errors.push(error.message));
  await other.goto(address + "#list=esn-east&countries=" + country); await ready(other);
  // A large country that only the link names: the page asks first, and with the answer the link still leads to its list.
  if ((await text(other, "#finderNote")).includes("GB of memory")) {
    check("the page asks before a link switches the country on", await other.evaluate(() => !germanyTravelTimes.countries()));
    await Promise.all([other.waitForNavigation({ timeout: 60000 }), goAhead(other).catch(() => {})]); await ready(other);
  }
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
  const server = await serve(siteFolder);
  await new Promise((resolve) => setTimeout(resolve, 1500));
  const browser = chosenByHand(await chromium.launch());
  try { for (const size of Object.keys(SIZES)) if (!onlySize || onlySize === size) await runSize(size, browser).catch((error) => check("the run at this size", false, error.message)); }
  finally { await browser.close(); server.kill(); }
  console.log(outcomes.every(Boolean) ? `PASSED, ${outcomes.length} checks` : `FAILED, ${outcomes.filter((passed) => !passed).length} of ${outcomes.length}`);
  process.exit(outcomes.every(Boolean) ? 0 : 1);
})();
