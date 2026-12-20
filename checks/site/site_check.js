// The browser checks of step 2 (TECHNICAL-NOTES, section 8). One command, from the repository folder:
//     node checks/site/site_check.js
// Serves site/ with Python's http.server, drives the page in Chromium through Playwright, once at laptop size and once at
// phone size, and writes checks/site/results.json and screenshots into checks/site/screenshots/.
// Photon (the address search) cannot be reached from the build machine, so its code path is tested against an answer in
// Photon's documented GeoJSON format that this script supplies; the fallback over the station names is tested for real.
const fs = require("node:fs");
const path = require("node:path");
const { spawn, execSync } = require("node:child_process");
const { chromium } = require("playwright");

const repository = path.resolve(__dirname, "..", "..");
const siteFolder = path.join(repository, "site"), screenshotFolder = path.join(__dirname, "screenshots");
const port = 8791, address = `http://localhost:${port}/`;
const LARGEST_FILE_BYTES = 25 * 1000 * 1000;
const OBERURSEL = { latitude: 50.1990, longitude: 8.5871 };
const SIZES = {
  laptop: { viewport: { width: 1366, height: 800 }, deviceScaleFactor: 2 },
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
};
// What Photon answers, in its GeoJSON format (https://photon.komoot.io): recorded shape, coordinates of the station.
const PHOTON_ANSWER = { type: "FeatureCollection", features: [
  { type: "Feature", geometry: { type: "Point", coordinates: [8.5871, 50.1990] }, properties: { osm_type: "N", osm_id: 1, osm_key: "railway", osm_value: "station", type: "house",
    name: "Oberursel Bahnhof", street: "Nassauer Straße", postcode: "61440", city: "Oberursel (Taunus)", county: "Hochtaunuskreis", state: "Hessen", country: "Deutschland", countrycode: "DE" } },
  { type: "Feature", geometry: { type: "Point", coordinates: [8.4, 47.4] }, properties: { osm_key: "place", osm_value: "village", type: "city", name: "Oberursel (not in Germany)", country: "Schweiz", countrycode: "CH" } },
] };

const outcomes = [], results = { date: new Date().toISOString(), sizes: {} };
function check(name, passed, detail) { outcomes.push({ name, passed: Boolean(passed), detail: detail === undefined ? "" : String(detail) }); console.log((passed ? "  ok      " : "  FAILED  ") + name + (detail === undefined ? "" : "  (" + detail + ")")); }

// Memory of the browser's processes, read from the system: the largest "resident set" any single page process reached.
function processTree(rootProcess) {
  const rows = execSync("ps -eo pid=,ppid=,rss=,args=", { encoding: "utf8", maxBuffer: 1 << 26 }).split("\n").map((line) => line.trim().match(/^(\d+)\s+(\d+)\s+(\d+)\s+(.*)$/)).filter(Boolean)
    .map((match) => ({ pid: Number(match[1]), parent: Number(match[2]), kilobytes: Number(match[3]), command: match[4] }));
  const inside = new Set([rootProcess]);
  for (let grew = true; grew;) { grew = false; for (const row of rows) if (inside.has(row.parent) && !inside.has(row.pid)) { inside.add(row.pid); grew = true; } }
  return rows.filter((row) => inside.has(row.pid));
}
function watchMemory(rootProcess) {
  const peak = { largestPageProcessMegabytes: 0, allBrowserProcessesMegabytes: 0 };
  const timer = setInterval(() => {
    try {
      const rows = processTree(rootProcess), pages = rows.filter((row) => row.command.includes("--type=renderer"));
      peak.largestPageProcessMegabytes = Math.max(peak.largestPageProcessMegabytes, ...pages.map((row) => Math.round(row.kilobytes / 1024)));
      peak.allBrowserProcessesMegabytes = Math.max(peak.allBrowserProcessesMegabytes, Math.round(rows.reduce((sum, row) => sum + row.kilobytes, 0) / 1024));
    } catch (error) { /* a process ended while it was read */ }
  }, 250);
  return { peak, reset() { peak.largestPageProcessMegabytes = 0; peak.allBrowserProcessesMegabytes = 0; }, stop() { clearInterval(timer); } };
}

const finishedCount = (page) => page.evaluate(() => germanyTravelTimes.calculations.state.finished.length);
async function waitForCalculations(page, count) {
  await page.waitForFunction((wanted) => germanyTravelTimes.calculations.state.finished.length >= wanted && !germanyTravelTimes.calculations.state.running, count, { timeout: 300000, polling: 200 });
  await page.waitForTimeout(600);
}
const press = (page, selector, isPhone) => (isPhone ? page.tap(selector) : page.click(selector));
async function openPanel(page, isPhone, open) {
  if (!isPhone) return;
  const collapsed = await page.evaluate(() => document.getElementById("panel").classList.contains("collapsed"));
  if (collapsed === open) { await page.tap("#panelHeader"); await page.waitForTimeout(250); }
}
async function searchAndPick(page, text, isPhone) {
  await page.fill("#searchInput", "");
  await page.type("#searchInput", text, { delay: 15 });
  await page.waitForFunction((question) => { const box = document.getElementById("searchResults"); return box.dataset.question === question && !box.hidden && box.querySelector("button"); }, text, { timeout: 30000 });
  const source = await page.getAttribute("#searchResults", "data-source"), labels = await page.$$eval("#searchResults button span", (spans) => spans.map((span) => span.textContent));
  await press(page, "#searchResults button", isPhone);
  await page.waitForSelector("#selectionCard:not([hidden])");
  await page.waitForTimeout(900);
  return { source, labels };
}
const selectedTile = (page) => page.evaluate(() => germanyTravelTimes.state.selection && germanyTravelTimes.state.selection.tile);

async function runSize(sizeName, browser, memory) {
  console.log("\n" + sizeName + " size");
  const isPhone = sizeName === "phone", record = (results.sizes[sizeName] = { calculations: [] });
  const context = await browser.newContext(SIZES[sizeName]), page = await context.newPage();
  const pageErrors = [], otherHosts = new Set(), dataRequests = [];
  let photonMode = "answer", photonRequests = 0;
  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("request", (request) => { const url = new URL(request.url()); if (url.hostname !== "localhost" && url.protocol.startsWith("http")) otherHosts.add(url.hostname); if (url.pathname.includes("/data/")) dataRequests.push(url.pathname); });
  await context.route("https://photon.komoot.io/**", (route) => {
    photonRequests++;
    if (photonMode === "answer") return route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(PHOTON_ANSWER) });
    return route.abort("connectionreset");
  });

  const loadStarted = Date.now();
  await page.goto(address);
  await page.waitForFunction(() => globalThis.germanyTravelTimes, null, { timeout: 120000 });
  record.firstLoadSeconds = (Date.now() - loadStarted) / 1000;
  record.firstLoadDataFiles = dataRequests.length;
  check("page starts and loads the tiles", true, record.firstLoadSeconds.toFixed(1) + " s, " + dataRequests.length + " data files downloaded");
  await page.waitForTimeout(2500);
  record.backgroundMapAvailable = await page.evaluate(() => germanyTravelTimes.backgroundAvailable());
  check("background map (OpenFreeMap) answered", record.backgroundMapAvailable);

  // --- search through Photon (answer supplied by this script) ---
  const oberurselTile = await page.evaluate((point) => germanyTravelTimes.tileAt(point.latitude, point.longitude), OBERURSEL);
  const photon = await searchAndPick(page, "Oberursel Bahnhof", isPhone);
  check("search \"Oberursel Bahnhof\" through the Photon code path (answer supplied by the check)", photon.source === "photon" && photon.labels[0] === "Oberursel Bahnhof" && photon.labels.length === 1, photon.source + ": " + photon.labels.join(" | "));
  check("the search marks the tile that contains 50.1990 N, 8.5871 E", (await selectedTile(page)) === oberurselTile && oberurselTile >= 0, "tile " + oberurselTile);
  const selectionDrawn = await page.evaluate(() => germanyTravelTimes.map.getSource("selection").serialize().data.features.length);
  check("the selected tile is outlined on the map", selectionDrawn === 1);
  await page.screenshot({ path: path.join(screenshotFolder, sizeName + "-1-search-selected.jpg"), type: "jpeg", quality: 80 });
  await press(page, "#addPlaceButton", isPhone);
  // the same question again must be answered from memory, not by a second request
  const requestsBefore = photonRequests;
  await page.fill("#searchInput", ""); await page.type("#searchInput", "Oberursel Bahnhof", { delay: 15 }); await page.waitForSelector("#searchResults:not([hidden]) button");
  check("an earlier search answer is reused", photonRequests === requestsBefore, photonRequests + " requests");

  // --- search fallback over the station names (real), with Photon not answering ---
  photonMode = "fail";
  const fallback = await searchAndPick(page, "Frankfurt Hauptbahnhof", isPhone);
  check("fallback search over the station names when Photon does not answer", fallback.source === "stations" && /Frankfurt \(Main\) Hauptbahnhof/.test(fallback.labels[0]), fallback.source + ": " + fallback.labels.slice(0, 3).join(" | "));
  const frankfurtTile = await selectedTile(page);
  await press(page, "#addPlaceButton", isPhone);
  const fallbackOberursel = await searchAndPick(page, "Oberursel Bahnhof", isPhone);
  check("fallback search finds \"Oberursel Bahnhof\" and marks the same tile", fallbackOberursel.source === "stations" && (await selectedTile(page)) === oberurselTile, fallbackOberursel.labels[0]);

  // --- third place by a tap on the map ---
  await searchAndPick(page, "Frankfurt Hauptwache", isPhone);
  const hauptwacheTile = await selectedTile(page);
  await press(page, "#selectionClose", isPhone);
  await page.waitForTimeout(700);
  const spot = await page.evaluate((tile) => { const tiles = germanyTravelTimes.tiles, point = germanyTravelTimes.map.project([tiles.longitudeE7[tile] / 1e7, tiles.latitudeE7[tile] / 1e7]), box = document.getElementById("map").getBoundingClientRect(); return { x: box.left + point.x, y: box.top + point.y }; }, hauptwacheTile);
  if (isPhone) await page.touchscreen.tap(spot.x, spot.y); else await page.mouse.click(spot.x, spot.y);
  await page.waitForSelector("#selectionCard:not([hidden])");
  check("a tap on the map selects the tile under the finger", (await selectedTile(page)) === hauptwacheTile, await page.textContent("#selectionName"));
  await press(page, "#addPlaceButton", isPhone);
  check("three places are in the list", (await page.$$eval(".placeRow", (rows) => rows.length)) === 3);

  // --- Monday–Thursday, to the places ---
  memory.reset();
  await waitForCalculations(page, 3);
  const afterTo = await page.evaluate(() => germanyTravelTimes.calculations.state.finished.map((done) => Object.assign({}, done)));
  record.calculations.push(...afterTo.slice().reverse());
  const toFrankfurt = await page.evaluate(([place, tile]) => germanyTravelTimes.hourlyMinutes(place, tile), [1, oberurselTile]);
  const toHauptwache = await page.evaluate(([place, tile]) => germanyTravelTimes.hourlyMinutes(place, tile), [2, oberurselTile]);
  record.oberurselToFrankfurtHauptbahnhofAt8 = toFrankfurt[8]; record.oberurselToHauptwacheAt8 = toHauptwache[8]; record.oberurselToHauptwacheDaytimeMean = Math.round(toHauptwache.slice(6, 20).reduce((sum, value) => sum + value, 0) / 14);
  check("Oberursel tile to Frankfurt Hbf tile, leaving 8-9 h, is plausible (22-45 min)", toFrankfurt[8] >= 22 && toFrankfurt[8] <= 45, toFrankfurt[8] + " min");
  check("Oberursel tile to Hauptwache tile, daytime, is near the reviewer's 43 min (25-51)", record.oberurselToHauptwacheDaytimeMean >= 25 && record.oberurselToHauptwacheDaytimeMean <= 51, record.oberurselToHauptwacheDaytimeMean + " min; 8-9 h: " + toHauptwache[8]);
  const shown = await page.evaluate(() => ({ drawn: germanyTravelTimes.drawn(), painted: germanyTravelTimes.paintedShare(), layer: Boolean(germanyTravelTimes.map.getLayer("hexagon-fill")), value: germanyTravelTimes.valueOfTile(germanyTravelTimes.state.places[0].tile) }));
  check("the map shows values (hexagons drawn at tile level when zoomed in)", shown.drawn && shown.drawn.levelNumber === 0 && shown.drawn.count > 20 && shown.painted > 0.9 && shown.layer && shown.value > 0, JSON.stringify(shown));
  await page.screenshot({ path: path.join(screenshotFolder, sizeName + "-2-three-places-to.jpg"), type: "jpeg", quality: 80 });
  if (!isPhone) {
    const centre = SIZES.laptop.viewport; await page.mouse.move(centre.width * 0.62, centre.height * 0.3); await page.mouse.move(centre.width * 0.62 + 4, centre.height * 0.3 + 4); await page.waitForTimeout(300);
    check("hovering a tile shows its value", await page.evaluate(() => !document.getElementById("tooltip").hidden && /min|h /.test(document.getElementById("tooltip").textContent)), (await page.textContent("#tooltip")).slice(0, 90));
    await page.screenshot({ path: path.join(screenshotFolder, sizeName + "-3-hover.jpg"), type: "jpeg", quality: 80 });
  }

  // --- zoomed out: coarser hexagons, never more than about 20,000 ---
  for (const zoom of [5.2, 7, 8.5, 10]) {
    await page.evaluate((level) => germanyTravelTimes.map.jumpTo({ center: [9.6, 50.6], zoom: level }), zoom);
    await page.waitForTimeout(1200);
    const drawn = await page.evaluate(() => germanyTravelTimes.drawn());
    (record.zoomLevels = record.zoomLevels || []).push({ zoom, resolution: 8 - drawn.levelNumber, hexagons: drawn.count });
    if (zoom === 5.2) await page.screenshot({ path: path.join(screenshotFolder, sizeName + "-4-germany.jpg"), type: "jpeg", quality: 80 });
    if (zoom === 8.5) await page.screenshot({ path: path.join(screenshotFolder, sizeName + "-5-region.jpg"), type: "jpeg", quality: 80 });
  }
  // --- fixed colours: four ranges with a hard break at 30 min, 2 h and 6 h, the same at every zoom ---
  await page.evaluate(() => germanyTravelTimes.map.jumpTo({ center: [8.64, 50.14], zoom: 11.3 }));
  await page.waitForTimeout(1200);
  await page.screenshot({ path: path.join(screenshotFolder, sizeName + "-11-city.jpg"), type: "jpeg", quality: 80 });
  await page.evaluate(() => germanyTravelTimes.map.jumpTo({ center: [9.6, 50.6], zoom: 10 }));
  await page.waitForTimeout(800);
  const SAMPLES = [0, 15, 29.9, 30, 60, 119.9, 120, 200, 359.9, 360, 700, 1439];
  const colours = await page.evaluate((samples) => samples.concat([NaN]).map((minutes) => germanyTravelTimes.colourOf(minutes)), SAMPLES);
  const hueOf = (text) => { const [red, green, blue] = text.match(/\d+/g).map(Number); return blue > red && blue > green ? (red > green ? "purple" : "blue") : red > green * 1.9 ? "red" : "amber"; };
  const brightness = (text) => text.match(/\d+/g).map(Number).reduce((sum, part) => sum + part, 0);
  const hues = colours.slice(0, 12).map(hueOf);
  check("colours: up to 30 min blue, 30 min to 2 h amber, 2 to 6 h red, 6 to 24 h purple; inside each range strong to pale without a flat part",
    hues.join() === "blue,blue,blue,amber,amber,amber,red,red,red,purple,purple,purple" && [0, 3, 6, 9].every((first) => brightness(colours[first]) < brightness(colours[first + 1]) && brightness(colours[first + 1]) < brightness(colours[first + 2])) && colours[12] === "#a3a29c",
    SAMPLES.map((minutes, index) => minutes + ": " + colours[index]).join(" | "));
  const legend = await page.evaluate(() => [...document.querySelectorAll("#legendScale .legendRange")].map((part) => part.querySelector(".legendRangeLabel").textContent + ": " + [...part.querySelectorAll(".legendEnds span")].map((end) => end.textContent).join(" to ")));
  check("legend: four labelled bars with their end values; no switch for a percentile view", legend.join(" | ") === "≤ 30 min: 0 to 30 | 30 min–2 h: 30 to 2 h | 2–6 h: 2 h to 6 h | 6–24 h: 6 h to 24 h" &&
    (await page.evaluate(() => !document.getElementById("colourSwitch") && !/percentile|better than/.test(document.getElementById("side").textContent + document.getElementById("legend").textContent))), legend.join(" | "));
  check("zoom levels: at most 20,000 hexagons at once, coarser when zoomed out", record.zoomLevels.every((level) => level.hexagons <= 20000 && level.hexagons > 0) && record.zoomLevels[0].resolution < 8, JSON.stringify(record.zoomLevels));

  // --- from the places ---
  await openPanel(page, isPhone, true);
  await press(page, "#directionSwitch button[data-value=from]", isPhone);
  await page.waitForTimeout(300);
  if (isPhone) await page.screenshot({ path: path.join(screenshotFolder, sizeName + "-6-sheet-open-calculating.jpg"), type: "jpeg", quality: 80 });
  await waitForCalculations(page, 6);
  const afterFrom = await page.evaluate(() => germanyTravelTimes.calculations.state.finished.map((done) => Object.assign({}, done)));
  record.calculations.push(...afterFrom.slice(0, 3).reverse());
  record.weekday = { engineMemoryMegabytes: Math.max(...afterFrom.map((done) => done.memoryMegabytes)), largestPageProcessMegabytes: memory.peak.largestPageProcessMegabytes, allBrowserProcessesMegabytes: memory.peak.allBrowserProcessesMegabytes };
  const fromFrankfurt = await page.evaluate(([place, tile]) => germanyTravelTimes.hourlyMinutes(place, tile), [1, oberurselTile]);
  record.frankfurtHauptbahnhofToOberurselAt17 = fromFrankfurt[17];
  check("both directions calculated for three places (6 calculations)", afterFrom.length === 6 && afterFrom.filter((done) => done.direction === "from").length === 3);
  check("Frankfurt Hbf tile to Oberursel tile, leaving 17-18 h, is plausible (22-45 min)", fromFrankfurt[17] >= 22 && fromFrankfurt[17] <= 45, fromFrankfurt[17] + " min");

  // --- dayparts and weights change the map at once, without a new calculation ---
  const before = await page.evaluate((tile) => germanyTravelTimes.valueOfTile(tile), oberurselTile);
  await page.evaluate(() => { const chip = [...document.querySelectorAll("#daypartBar .chip")].find((button) => button.textContent === "Morning"); chip.scrollIntoView(); chip.click(); });
  await page.waitForTimeout(500);
  const morning = await page.evaluate((tile) => germanyTravelTimes.valueOfTile(tile), oberurselTile);
  check("choosing a daypart changes the values without a new calculation", morning !== before && (await finishedCount(page)) === 6 && (await page.evaluate(() => !document.getElementById("daypartEditor").hidden)), before.toFixed(1) + " -> " + morning.toFixed(1) + " min");
  await page.screenshot({ path: path.join(screenshotFolder, sizeName + (isPhone ? "-7-sheet-dayparts.jpg" : "-6-dayparts.jpg")), type: "jpeg", quality: 80 });
  await page.evaluate(() => [...document.querySelectorAll("#daypartBar .chip")].find((button) => button.textContent === "Overall").click());

  // --- one Friday calculation: weights of two places to 0, then Friday ---
  for (const row of [2, 3]) { await page.fill(`.placeRow:nth-child(${row}) input[type=number]`, "0"); }
  await page.waitForTimeout(400);
  memory.reset();
  await page.evaluate(() => { const button = document.querySelector("#kindOfDaySwitch button[data-value=friday]"); button.scrollIntoView(); button.click(); });
  await waitForCalculations(page, 7);
  const friday = await page.evaluate(() => Object.assign({}, germanyTravelTimes.calculations.state.finished[0]));
  record.calculations.push(friday);
  record.friday = { engineMemoryMegabytes: friday.memoryMegabytes, largestPageProcessMegabytes: memory.peak.largestPageProcessMegabytes, allBrowserProcessesMegabytes: memory.peak.allBrowserProcessesMegabytes };
  check("one Friday calculation runs with the Friday tables", friday.kindOfDay === "friday" && (await finishedCount(page)) === 7, friday.seconds.toFixed(1) + " s, engine memory " + friday.memoryMegabytes + " MB, largest page process " + record.friday.largestPageProcessMegabytes + " MB");
  const statusLine = await page.textContent("#statusLine");
  check("the status line says how many places count when some have weight 0", /^1 of 3 places count/.test(statusLine), statusLine);
  await openPanel(page, isPhone, true);
  await page.evaluate(() => document.getElementById("calculationList").scrollIntoView());
  await page.screenshot({ path: path.join(screenshotFolder, sizeName + "-8-friday-timings.jpg"), type: "jpeg", quality: 80 });

  // --- one Sunday calculation: the kind of day whose tables need the most memory ---
  memory.reset();
  await page.evaluate(() => { const button = document.querySelector("#kindOfDaySwitch button[data-value=sunday]"); button.scrollIntoView(); button.click(); });
  await waitForCalculations(page, 8);
  const sunday = await page.evaluate(() => Object.assign({}, germanyTravelTimes.calculations.state.finished[0]));
  record.calculations.push(sunday);
  record.sunday = { engineMemoryMegabytes: sunday.memoryMegabytes, largestPageProcessMegabytes: memory.peak.largestPageProcessMegabytes, allBrowserProcessesMegabytes: memory.peak.allBrowserProcessesMegabytes };
  check("one Sunday calculation runs with the Sunday tables (the most engine memory of the four kinds of day)", sunday.kindOfDay === "sunday" && (await finishedCount(page)) === 8 && sunday.memoryMegabytes >= friday.memoryMegabytes, sunday.seconds.toFixed(1) + " s, engine memory " + sunday.memoryMegabytes + " MB, largest page process " + record.sunday.largestPageProcessMegabytes + " MB");
  const sundayGrey = await page.evaluate(() => { let none = 0; const tiles = germanyTravelTimes.tiles; for (let tile = 0; tile < tiles.count; tile++) { const value = germanyTravelTimes.valueOfTile(tile); if (value !== value) none++; } return none; });
  record.sundayTilesWithoutConnection = sundayGrey;
  check("Sunday: fewer than 1,000 tiles have no connection from the Oberursel place", sundayGrey < 1000, sundayGrey + " tiles");

  // --- the switch "All connections / D-Ticket only" (still Sunday, the Oberursel place alone) ---
  const allTileValues = () => page.evaluate(() => { const tiles = germanyTravelTimes.tiles, values = new Array(tiles.count); for (let tile = 0; tile < tiles.count; tile++) { const value = germanyTravelTimes.valueOfTile(tile); values[tile] = value === value ? value : 1e9; } return values; });
  const berlinTile = await page.evaluate(() => germanyTravelTimes.tileAt(52.5251, 13.3694));
  const withAll = await allTileValues();
  check("the switch starts at \"All connections\"", (await page.textContent("#ticketSwitch button.on")) === "All connections" && !/Ticket/.test(await page.textContent("#legendTitle")));
  memory.reset();
  await page.evaluate(() => { const button = document.querySelector("#ticketSwitch button[data-value=deutschlandticket]"); button.scrollIntoView(); button.click(); });
  await waitForCalculations(page, 9);
  const ticketRun = await page.evaluate(() => Object.assign({}, germanyTravelTimes.calculations.state.finished[0]));
  record.calculations.push(ticketRun);
  const withTicket = await allTileValues();
  let ticketSmaller = 0, ticketLarger = 0;
  for (let tile = 0; tile < withAll.length; tile++) { if (withTicket[tile] < withAll[tile] - 1e-9) ticketSmaller++; else if (withTicket[tile] > withAll[tile] + 1e-9) ticketLarger++; }
  record.deutschlandticket = { seconds: ticketRun.seconds, loadSeconds: ticketRun.loadSeconds, engineMemoryMegabytes: ticketRun.memoryMegabytes, largestPageProcessMegabytes: memory.peak.largestPageProcessMegabytes,
    berlinTileMinutesAll: Math.round(withAll[berlinTile]), berlinTileMinutesTicket: Math.round(withTicket[berlinTile]), tilesLarger: ticketLarger, tilesSmaller: ticketSmaller };
  check("D-Ticket only: one new calculation with the timetable loaded again", ticketRun.ticketMode === "deutschlandticket" && ticketRun.kindOfDay === "sunday" && (await finishedCount(page)) === 9,
    ticketRun.seconds.toFixed(1) + " s from the switch to the result, of which loading the timetable " + ticketRun.loadSeconds.toFixed(1) + " s; engine memory " + ticketRun.memoryMegabytes + " MB (all connections: " + sunday.memoryMegabytes + " MB)");
  check("D-Ticket only: no tile is faster than with all connections", ticketSmaller === 0 && ticketLarger > 1000, ticketLarger + " of " + withAll.length + " tiles slower, " + ticketSmaller + " faster");
  check("D-Ticket only: the Berlin Hbf tile is at least an hour further from the Oberursel place and still connected", withTicket[berlinTile] >= withAll[berlinTile] + 60 && withTicket[berlinTile] < 1440,
    Math.round(withAll[berlinTile]) + " min with all connections, " + Math.round(withTicket[berlinTile]) + " min with D-Ticket only");
  const ticketTexts = await page.evaluate(() => ({ legend: document.getElementById("legendTitle").textContent, status: document.getElementById("statusLine").textContent, about: document.getElementById("aboutText").textContent }));
  check("legend and status line say \"D-Ticket only\"", /D\u2011Ticket only$/.test(ticketTexts.legend) && /D\u2011Ticket only$/.test(ticketTexts.status), ticketTexts.legend + " | " + ticketTexts.status);
  check("the About text explains the switch and that single exceptions are possible", /D-Ticket only leaves out/.test(ticketTexts.about) && /by operator and train category; single exceptions are possible/.test(ticketTexts.about));
  check("the switch is kept in the browser's own storage", await page.evaluate(() => Object.keys(localStorage).some((key) => JSON.parse(localStorage.getItem(key)).ticketMode === "deutschlandticket")));
  await openPanel(page, isPhone, true);
  await page.evaluate(() => document.getElementById("ticketSwitch").scrollIntoView({ block: "center" }));
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(screenshotFolder, sizeName + "-9-deutschlandticket-switch.jpg"), type: "jpeg", quality: 80 });
  await openPanel(page, isPhone, false);
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(screenshotFolder, sizeName + "-10-deutschlandticket-map.jpg"), type: "jpeg", quality: 80 });
  await page.evaluate(() => document.querySelector("#ticketSwitch button[data-value=all]").click());
  await page.waitForTimeout(1500);
  const backToAll = await allTileValues();
  check("back to \"All connections\": the earlier result is shown again without a new calculation", (await finishedCount(page)) === 9 && backToAll.every((value, tile) => value === withAll[tile]) && !(await page.evaluate(() => Boolean(germanyTravelTimes.calculations.state.running))));

  // --- credits, privacy by design ---
  const credits = await page.evaluate(() => document.querySelector(".maplibregl-ctrl-attrib").textContent);
  check("credits are on the map (timetable, OpenStreetMap, census, search, background map)", ["DELFI", "gtfs.de", "OpenStreetMap", "Zensus 2022", "Photon"].every((word) => credits.includes(word)) && (!record.backgroundMapAvailable || /OpenFreeMap|OpenMapTiles/.test(credits)), credits.slice(0, 80) + "…");
  check("the page names the timetable dates and says that school holidays are not covered", await page.evaluate(() => /School holidays are not covered/.test(document.getElementById("aboutText").textContent) && /13 Jan 2027/.test(document.getElementById("aboutText").textContent)));
  check("no cookies are set", (await context.cookies()).length === 0);
  const allowedHosts = ["tiles.openfreemap.org", "photon.komoot.io"];
  check("the page contacts only its own address, the map service and the search service", [...otherHosts].every((host) => allowedHosts.includes(host)), [...otherHosts].join(", "));
  const stored = await page.evaluate(() => Object.keys(localStorage));
  check("places are kept in the browser's own storage", stored.length === 1 && (await page.evaluate((key) => JSON.parse(localStorage.getItem(key)).places.length, stored[0])) === 3);

  // --- a returning visitor downloads no data file again, and finds the places again ---
  dataRequests.length = 0;
  let transferred = 0;
  const session = await context.newCDPSession(page); await session.send("Network.enable");
  session.on("Network.loadingFinished", (event) => { transferred += event.encodedDataLength; });
  await page.reload();
  await page.waitForFunction(() => globalThis.germanyTravelTimes, null, { timeout: 120000 });
  await waitForCalculations(page, 1);
  record.secondVisitDataFilesDownloaded = dataRequests.length; record.secondVisitMegabytesTransferred = Number((transferred / 1e6).toFixed(2));
  check("second visit: no data file is downloaded again", dataRequests.length === 0, dataRequests.length + " data requests, " + record.secondVisitMegabytesTransferred + " MB transferred in total (page, libraries, map)");
  check("second visit: the places are back", (await page.$$eval(".placeRow", (rows) => rows.length)) === 3);
  check("no script errors on the page", pageErrors.length === 0, pageErrors.slice(0, 3).join(" | "));
  await context.close();
}

// The page must keep working when the map service and the search service fail.
async function runWithoutServices(browser) {
  console.log("\nwithout the map service and the search service");
  const context = await browser.newContext(SIZES.phone), page = await context.newPage();
  await context.route("https://tiles.openfreemap.org/**", (route) => route.abort("connectionreset"));
  await context.route("https://photon.komoot.io/**", (route) => route.abort("connectionreset"));
  await page.goto(address);
  await page.waitForFunction(() => globalThis.germanyTravelTimes, null, { timeout: 120000 });
  await searchAndPick(page, "Kassel Hauptbahnhof", true);
  await page.tap("#addPlaceButton");
  await waitForCalculations(page, 1);
  await page.evaluate(() => germanyTravelTimes.map.jumpTo({ center: [9.5, 51.3], zoom: 8 }));
  await page.waitForTimeout(1500);
  const shown = await page.evaluate(() => ({ background: germanyTravelTimes.backgroundAvailable(), painted: germanyTravelTimes.paintedShare(), hexagons: germanyTravelTimes.drawn().count }));
  check("without map and search services: search by station name, calculation and coloured map still work", shown.background === false && shown.painted > 0.5 && shown.hexagons > 100, JSON.stringify(shown));
  await page.screenshot({ path: path.join(screenshotFolder, "phone-9-without-map-service.jpg"), type: "jpeg", quality: 80 });
  await context.close();
}

function checkFiles() {
  console.log("\nfiles");
  let total = 0, largest = { bytes: 0, file: "" }, count = 0;
  const walk = (folder) => { for (const entry of fs.readdirSync(folder, { withFileTypes: true })) { const full = path.join(folder, entry.name); if (entry.isDirectory()) walk(full); else { const bytes = fs.statSync(full).size; total += bytes; count++; if (bytes > largest.bytes) largest = { bytes, file: path.relative(siteFolder, full) }; } } };
  walk(siteFolder);
  results.files = { count, totalMegabytes: Number((total / 1e6).toFixed(1)), largestFile: largest.file, largestFileMegabytes: Number((largest.bytes / 1e6).toFixed(1)) };
  check("no file above 25 MB", largest.bytes <= LARGEST_FILE_BYTES, largest.file + " " + results.files.largestFileMegabytes + " MB; site " + results.files.totalMegabytes + " MB in " + count + " files");
  const manifest = JSON.parse(fs.readFileSync(path.join(siteFolder, "manifest.json"), "utf8"));
  const named = [manifest.engine.file, manifest.stations.file.file, manifest.footpaths.file.file, manifest.tiles.population.file.file, ...Object.values(manifest.days).map((day) => day.file.file), ...manifest.tiles.parts.map((part) => part.file.file)];
  check("manifest.json names feed version, dates with fill dates, and data files that exist under names with a content hash",
    manifest.feed.version && Object.values(manifest.days).every((day) => day.date && day.fill_date) && named.every((file) => /\.[0-9a-f]{10}\.(bin|wasm)$/.test(file) && fs.statSync(path.join(siteFolder, file)).size > 0), named.length + " files, feed " + manifest.feed.version);
  check("footpaths and tiles were built for the stations file of this timetable", manifest.tiles.stations_identifier === manifest.stations.identifier && manifest.footpaths.stations_identifier === manifest.stations.identifier);
  results.population = manifest.tiles.population;
  const legal = fs.readFileSync(path.join(siteFolder, "legal-notice.html"), "utf8"), privacy = fs.readFileSync(path.join(siteFolder, "privacy.html"), "utf8");
  check("legal notice page exists and is marked as a placeholder", /PLACEHOLDER/.test(legal));
  check("privacy page exists, is marked as a placeholder and names GitHub Pages, the map service and the search service", /PLACEHOLDER/.test(privacy) && /GitHub Pages/.test(privacy) && /OpenFreeMap/.test(privacy) && /Photon/.test(privacy));
  const pageSources = ["index.html", "main.js", "worker.js", "mapview.js", "search.js", "style.css"].map((file) => fs.readFileSync(path.join(siteFolder, file), "utf8")).join("\n");
  check("no code is loaded from other servers at run time", !/<script[^>]+src="https?:/.test(pageSources) && !/cdn\.jsdelivr|unpkg|googleapis/.test(pageSources));
}

(async () => {
  fs.mkdirSync(screenshotFolder, { recursive: true });
  checkFiles();
  const server = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], { cwd: siteFolder, stdio: "ignore" });
  await new Promise((resolve) => setTimeout(resolve, 1200));
  let failure = null;
  try {
    for (const sizeName of process.argv[2] ? [process.argv[2]] : ["laptop", "phone"]) {
      const browserServer = await chromium.launchServer(), browser = await chromium.connect(browserServer.wsEndpoint()), memory = watchMemory(browserServer.process().pid);
      try { await runSize(sizeName, browser, memory); } finally { memory.stop(); await browser.close(); await browserServer.close(); }
    }
    const browser = await chromium.launch();
    try { await runWithoutServices(browser); } finally { await browser.close(); }
  } catch (error) { failure = error; console.log("\nThe check stopped: " + (error && error.stack || error)); } finally { server.kill(); }
  results.checks = outcomes;
  fs.writeFileSync(path.join(__dirname, "results.json"), JSON.stringify(results, null, 1));
  const failed = outcomes.filter((outcome) => !outcome.passed);
  console.log("\n" + (failure || failed.length ? "FAILED" : "PASSED") + ": " + (outcomes.length - failed.length) + " of " + outcomes.length + " checks passed" + (failure ? ", and the run stopped early" : ""));
  process.exit(failure || failed.length ? 1 : 0);
})();
