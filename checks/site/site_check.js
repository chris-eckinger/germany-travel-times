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
// One number for the values of all tiles: equal numbers mean every tile has exactly the same value (and the same tiles have none).
const valuesDigest = (page) => page.evaluate(() => { const words = new Uint32Array(germanyTravelTimes.allValues().buffer); let digest = 2166136261; for (let index = 0; index < words.length; index++) digest = Math.imul(digest ^ words[index], 16777619); return (digest >>> 0) + ":" + words.length; });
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

  // --- zoomed out: still single tiles (no coarser hexagons), as many as lie in the painted area ---
  for (const zoom of [5.2, 7, 8.5, 10]) {
    await page.evaluate((level) => germanyTravelTimes.map.jumpTo({ center: [9.6, 50.6], zoom: level }), zoom);
    await page.waitForTimeout(1200);
    const drawn = await page.evaluate(() => germanyTravelTimes.drawn());
    (record.zoomLevels = record.zoomLevels || []).push({ zoom, resolution: 8 - drawn.levelNumber, hexagons: drawn.count });
    if (zoom === 5.2) await page.screenshot({ path: path.join(screenshotFolder, sizeName + "-4-germany.jpg"), type: "jpeg", quality: 80 });
    if (zoom === 8.5) await page.screenshot({ path: path.join(screenshotFolder, sizeName + "-5-region.jpg"), type: "jpeg", quality: 80 });
  }
  // --- fixed colours: ranges with hard breaks, each in steps, the same at every zoom ---
  await page.evaluate(() => germanyTravelTimes.map.jumpTo({ center: [8.64, 50.14], zoom: 11.3 }));
  await page.waitForTimeout(1200);
  await page.screenshot({ path: path.join(screenshotFolder, sizeName + "-11-city.jpg"), type: "jpeg", quality: 80 });
  await page.evaluate(() => germanyTravelTimes.map.jumpTo({ center: [9.6, 50.6], zoom: 10 }));
  await page.waitForTimeout(800);
  // The ranges and their inner borders come from the page's settings; the check follows however many there are.
  const scale = await page.evaluate(async () => {
    const ranges = (await import("./settings.js")).settings.colourRanges, steps = [];
    ranges.forEach((range, number) => { const borders = [number ? ranges[number - 1].upTo : 0, ...range.borders, range.upTo]; for (let step = 0; step + 1 < borders.length; step++) steps.push({ range: range.name, from: borders[step], upTo: borders[step + 1] }); });
    for (const step of steps) Object.assign(step, { atStart: germanyTravelTimes.colourOf(step.from), inside: germanyTravelTimes.colourOf((step.from + step.upTo) / 2), beforeEnd: germanyTravelTimes.colourOf(step.upTo - 0.01) });
    return { steps, rangeLabels: ranges.map((range) => range.label), stepsPerRange: ranges.map((range) => range.borders.length + 1), noConnection: germanyTravelTimes.colourOf(NaN), beyond: germanyTravelTimes.colourOf(1440),
      legend: [...document.querySelectorAll("#legendScale .legendRange")].map((part) => ({ label: part.querySelector(".legendRangeLabel").textContent, fields: [...part.querySelectorAll(".legendBar span")].map((field) => field.style.background) })) };
  });
  const brightness = (text) => (text.match(/[0-9a-f]{2}/gi).length === 3 && text.startsWith("#") ? text.match(/[0-9a-f]{2}/gi).map((part) => parseInt(part, 16)) : text.match(/\d+/g).map(Number)).reduce((sum, part) => sum + part, 0);
  const stepColours = scale.steps.map((step) => step.inside);
  check("colours: every step of every range has one colour of its own, a value on a border belongs to the step above it, and inside a range lighter means shorter; no connection is grey",
    scale.steps.length >= 4 && new Set(stepColours).size === stepColours.length && scale.steps.every((step) => step.atStart === step.inside && step.beforeEnd === step.inside) &&
    scale.steps.every((step, index) => index === 0 || scale.steps[index - 1].range !== step.range || brightness(scale.steps[index - 1].inside) > brightness(step.inside)) && scale.noConnection === "#a3a29c" && !stepColours.includes(scale.noConnection) && scale.beyond === stepColours[stepColours.length - 1],
    scale.steps.map((step) => step.from + "-" + step.upTo + ": " + step.inside).join(" | "));
  check("legend: one labelled bar per range with one field per step, in the colours of the map; no switch for a percentile view", scale.legend.map((part) => part.label).join() === scale.rangeLabels.join() && scale.legend.map((part) => part.fields.length).join() === scale.stepsPerRange.join() &&
    (await page.evaluate(() => !document.getElementById("colourSwitch") && !/percentile|better than/.test(document.getElementById("side").textContent + document.getElementById("legend").textContent))), scale.legend.map((part) => part.label + " (" + part.fields.length + ")").join(" | "));
  check("zoom levels: single tiles at every zoom, more of them the further out", record.zoomLevels.every((level) => level.resolution === 8 && level.hexagons > 0 && level.hexagons <= 537215) && record.zoomLevels.every((level, index) => index === 0 || level.hexagons < record.zoomLevels[index - 1].hexagons) && record.zoomLevels[0].hexagons > 100000, JSON.stringify(record.zoomLevels));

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
  const valuesBeforeReload = await valuesDigest(page), firstCalculation = record.calculations[0], reloadStarted = Date.now();
  await page.reload();
  await page.waitForFunction(() => globalThis.germanyTravelTimes, null, { timeout: 120000 });
  await page.waitForFunction(() => germanyTravelTimes.countedPlaces() === 1 && !germanyTravelTimes.isCombining(), null, { timeout: 120000, polling: 50 });
  record.secondVisitSecondsUntilColoured = (Date.now() - reloadStarted) / 1000;
  await page.waitForTimeout(600);
  const secondVisit = await page.evaluate(() => ({ finished: germanyTravelTimes.calculations.state.finishedCount, engine: Boolean(germanyTravelTimes.calculations.state.engine), running: Boolean(germanyTravelTimes.calculations.state.running), note: document.getElementById("storedText").textContent }));
  check("second visit: the map is coloured from the results kept in the browser, without a calculation and without loading the timetable; every tile has the value it had",
    secondVisit.finished === 0 && !secondVisit.engine && !secondVisit.running && (await valuesDigest(page)) === valuesBeforeReload && /^Kept in this browser for your next visit: \d+ results, \d+ MB/.test(secondVisit.note),
    record.secondVisitSecondsUntilColoured.toFixed(1) + " s from the reload to the coloured map; the first calculation of the first visit took " + (firstCalculation.seconds + firstCalculation.loadSeconds).toFixed(1) + " s after the page had loaded; " + secondVisit.note);
  record.secondVisitDataFilesDownloaded = dataRequests.length; record.secondVisitMegabytesTransferred = Number((transferred / 1e6).toFixed(2));
  check("second visit: no data file is downloaded again", dataRequests.length === 0, dataRequests.length + " data requests, " + record.secondVisitMegabytesTransferred + " MB transferred in total (page, libraries, map)");
  check("second visit: the places are back", (await page.$$eval(".placeRow", (rows) => rows.length)) === 3);
  check("no script errors on the page", pageErrors.length === 0, pageErrors.slice(0, 3).join(" | "));
  await context.close();
}

// Lists of places: the prestored ones (web/lists.json), own lists kept in the browser, and a list too long to hold in memory.
async function waitUntilCombined(page, timeout) {
  await page.waitForFunction(() => { const calculations = germanyTravelTimes.calculations, state = calculations.state; const counting = germanyTravelTimes.state.places.filter((place) => place.weight > 0).length; return state.failure || (!state.running && calculations.openCount() === 0 && !germanyTravelTimes.isCombining() && counting > 0 && germanyTravelTimes.countedPlaces() === counting); }, null, { timeout, polling: 250 });
  await page.waitForTimeout(700);
}
// The value of a tile worked out here from each place's 24 hourly minutes, the places' weights and the hour shares.
async function ownValueOfTile(page, tile) {
  return page.evaluate(async (tileNumber) => {
    const places = germanyTravelTimes.state.places.filter((place) => place.weight > 0), shares = germanyTravelTimes.shares();
    let weighted = 0, weightSum = 0; const perPlace = [];
    for (const [number, place] of places.entries()) {
      const hours = await germanyTravelTimes.hourlyMinutes(number, tileNumber);
      let mean = 0; for (let hour = 0; hour < 24; hour++) mean += shares[hour] * hours[hour];
      weighted += place.weight * mean; weightSum += place.weight; perPlace.push({ name: place.name, minutes: mean });
    }
    return { own: weighted / weightSum, shown: germanyTravelTimes.valueOfTile(tileNumber), perPlace };
  }, tile);
}
const chooseList = (page, start) => page.evaluate((text) => { const select = document.getElementById("listSelect"), option = [...select.options].find((item) => item.textContent.startsWith(text)); select.value = option.value; select.dispatchEvent(new Event("change")); }, start);
const currentListText = (page) => page.evaluate(() => { const select = document.getElementById("listSelect"); return select.options[select.selectedIndex].textContent; });
const setWeight = (page, row, value) => page.evaluate(([number, text]) => { const input = document.querySelectorAll(".placeRow input[type=number]")[number]; input.value = text; input.dispatchEvent(new Event("input", { bubbles: true })); }, [row, value]);

async function runLists(sizeName, browser, memory) {
  console.log("\nlists of places, " + sizeName + " size");
  const isPhone = sizeName === "phone", record = (results.sizes[sizeName].lists = {});
  const context = await browser.newContext(SIZES[sizeName]), page = await context.newPage();
  const pageErrors = [], dialogs = [];
  let dialogAnswer = { accept: true, text: "" };
  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("dialog", (dialog) => { dialogs.push(dialog.type() + ": " + dialog.message()); return dialogAnswer.accept ? dialog.accept(dialogAnswer.text) : dialog.dismiss(); });
  await context.route("https://photon.komoot.io/**", (route) => route.abort("connectionreset"));
  await page.goto(address);
  await page.waitForFunction(() => globalThis.germanyTravelTimes && document.querySelectorAll("#listSelect option").length > 1, null, { timeout: 120000 });
  const offered = await page.$$eval("#listSelect optgroup", (groups) => groups.map((group) => group.label + ": " + [...group.children].map((option) => option.textContent).join(", ")));
  check("the prestored lists are offered: all sections (49) and five regions (14, 10, 10, 8, 8)", offered.length === 1 && /all sections \(49\), ESN South-West \(SWAG\) \(14\), ESN West \(10\), ESN North \(10\), ESN South-East \(8\), ESN East \(8\)$/.test(offered[0]), offered.join(" | "));

  // --- a region list ---
  await openPanel(page, isPhone, true);
  memory.reset();
  const leipzigTile = await page.evaluate(() => germanyTravelTimes.tileAt(51.3455, 12.3821));
  await page.evaluate((tile) => { germanyTravelTimes.calculations.watched.tile = tile; }, leipzigTile);   // a phone holds 4 of the 7 results: the tile's hours are noted as each result comes in
  let started = Date.now();
  await chooseList(page, "ESN East");
  await waitUntilCombined(page, 300000);
  record.eastSeconds = (Date.now() - started) / 1000;
  const east = await page.evaluate(() => ({ rows: document.querySelectorAll(".placeRow").length, finished: germanyTravelTimes.calculations.state.finishedCount, counted: germanyTravelTimes.countedPlaces(),
    names: germanyTravelTimes.state.places.map((place) => place.name).join(", "), status: document.getElementById("statusLine").textContent, markers: document.querySelectorAll(".placeMarker, .placeMarkerOpen").length,
    inMemory: germanyTravelTimes.calculations.resultsInMemory(), hint: !document.getElementById("meetingHint").hidden, failure: germanyTravelTimes.calculations.state.failure }));
  record.east = Object.assign({ largestPageProcessMegabytes: memory.peak.largestPageProcessMegabytes }, east);
  check("the list \"ESN East\" replaces the places: 8 places, 7 calculations (the two Dresden sections share one tile and one calculation)", east.rows === 8 && east.finished === 7 && east.counted === 8 && east.markers === 8 && !east.failure && /^8 places/.test(east.status),
    record.eastSeconds.toFixed(0) + " s; " + east.names + "; results in memory " + east.inMemory);
  // --- the hint for a meeting place ---
  await page.waitForTimeout(3000);
  await press(page, "#meetingButton", isPhone);
  await page.waitForTimeout(400);
  const hinted = await page.evaluate(() => ({ direction: germanyTravelTimes.state.direction, hint: !document.getElementById("meetingHint").hidden }));
  await page.evaluate(() => document.querySelector("#directionSwitch button[data-value=to]").click());
  await page.waitForTimeout(400);
  check("a loaded list shown \"to the places\" hints at \"from the places\" for a meeting place; one tap switches, and the hint is gone", east.hint && hinted.direction === "from" && !hinted.hint && (await page.evaluate(() => !document.getElementById("meetingHint").hidden)), await page.textContent("#meetingHint"));
  await waitUntilCombined(page, 300000);
  check("the list control names the loaded list", (await currentListText(page)) === "ESN East (8)" && (await page.evaluate(() => document.getElementById("listRename").hidden && document.getElementById("listDelete").hidden)), await currentListText(page));
  const leipzig = await ownValueOfTile(page, leipzigTile);
  record.eastLeipzig = leipzig;
  check("East list: the value of the Leipzig Hbf tile equals the weighted mean worked out from the eight places' hourly minutes", Math.abs(leipzig.own - leipzig.shown) < 0.01 && leipzig.shown > 60 && leipzig.shown < 240 && leipzig.perPlace.length === 8,
    "shown " + leipzig.shown.toFixed(2) + ", own " + leipzig.own.toFixed(2) + " min; " + leipzig.perPlace.map((place) => place.name + " " + Math.round(place.minutes)).join(", "));
  const eastMap = await page.evaluate(() => ({ painted: germanyTravelTimes.paintedShare(), hexagons: germanyTravelTimes.drawn().count }));
  check("East list: the combined map is drawn", eastMap.painted > 0.3 && eastMap.hexagons > 100, JSON.stringify(eastMap));
  await openPanel(page, isPhone, false);
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(screenshotFolder, sizeName + "-12-list-east-map.jpg"), type: "jpeg", quality: 80 });
  await openPanel(page, isPhone, true);
  await page.evaluate(() => document.getElementById("listsRow").scrollIntoView());
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(screenshotFolder, sizeName + "-13-list-east-places.jpg"), type: "jpeg", quality: 80 });

  // --- an own list: save, reload, load again, rename, delete ---
  await setWeight(page, 0, "2");
  await page.waitForTimeout(900);
  check("changed places are no longer shown as a stored list", (await currentListText(page)) === "Load a list…");
  dialogAnswer = { accept: true, text: "Check list" };
  await press(page, "#listSave", isPhone);
  await page.waitForTimeout(300);
  check("\"Save as…\" stores the current places as an own list, in the browser's storage only", (await currentListText(page)) === "Check list (8)" && (await page.evaluate(() => { const keys = Object.keys(localStorage); return keys.length === 1 && JSON.parse(localStorage.getItem(keys[0])).lists[0].places.length === 8 && !document.getElementById("listRename").hidden; })), dialogs[dialogs.length - 1].split("\n")[0]);
  await waitUntilCombined(page, 300000);
  await page.waitForTimeout(4500);                 // the sums of a long list are written a moment after they are complete
  const digestBeforeReload = await valuesDigest(page), ownListReloadStarted = Date.now();
  await page.reload();
  await page.waitForFunction(() => globalThis.germanyTravelTimes && document.querySelectorAll("#listSelect option").length > 7, null, { timeout: 120000 });
  await openPanel(page, isPhone, true);
  check("after a reload the own list is still offered and the places are back", (await currentListText(page)) === "Check list (8)" && (await page.$$eval(".placeRow", (rows) => rows.length)) === 8);
  await waitUntilCombined(page, 300000);
  record.eastSecondsUntilColouredAfterReload = (Date.now() - ownListReloadStarted) / 1000;
  const reloaded = await page.evaluate(() => ({ finished: germanyTravelTimes.calculations.state.finishedCount, engine: Boolean(germanyTravelTimes.calculations.state.engine), stored: germanyTravelTimes.store.usage(), inMemory: germanyTravelTimes.calculations.resultsInMemory() }));
  record.eastStored = reloaded.stored;
  check(isPhone ? "after a reload the eight places are coloured from their stored sums (more places than results held in memory): no calculation, no timetable loaded, every tile as before"
    : "after a reload the eight places are coloured from their stored single results: no calculation, no timetable loaded, every tile as before",
    reloaded.finished === 0 && !reloaded.engine && (await valuesDigest(page)) === digestBeforeReload && (isPhone ? reloaded.inMemory === 0 : reloaded.inMemory === 7),
    record.eastSecondsUntilColouredAfterReload.toFixed(1) + " s from the reload to the coloured map (first time: " + record.eastSeconds.toFixed(0) + " s); kept: " + reloaded.stored.count + " files, " + (reloaded.stored.bytes / 1e6).toFixed(1) + " MB");
  const dialogsBefore = dialogs.length;
  await chooseList(page, "ESN East");
  await page.waitForTimeout(300);
  check("saved places are replaced without a question", dialogs.length === dialogsBefore && (await currentListText(page)) === "ESN East (8)" && (await page.$eval(".placeRow input[type=number]", (input) => input.value)) === "1");
  await chooseList(page, "Check list");
  await waitUntilCombined(page, 300000);
  // after the reload a phone has the sums only, so the check works with the places' minutes noted before (first weight 2, the others 1)
  const ownList = isPhone ? { shown: await page.evaluate((tile) => germanyTravelTimes.valueOfTile(tile), leipzigTile), own: (leipzig.perPlace.reduce((sum, place) => sum + place.minutes, 0) + leipzig.perPlace[0].minutes) / 9 } : await ownValueOfTile(page, leipzigTile);
  check("the own list loads again with its weight; the Leipzig tile follows the weights", (await page.$eval(".placeRow input[type=number]", (input) => input.value)) === "2" && Math.abs(ownList.own - ownList.shown) < 0.01 && Math.abs(ownList.shown - leipzig.shown) > 0.01,
    "shown " + ownList.shown.toFixed(2) + ", own " + ownList.own.toFixed(2) + " min (all weights 1: " + leipzig.shown.toFixed(2) + ")");
  await page.evaluate(() => document.querySelectorAll(".placeRow button[title=Remove]")[7].click());
  await page.waitForTimeout(300);
  // --- one place less: taken out of what is there, and the same as calculating the seven from scratch ---
  await waitUntilCombined(page, 300000);
  const digestAfterRemoval = await valuesDigest(page), finishedForRemoval = await page.evaluate(() => germanyTravelTimes.calculations.state.finishedCount);
  await page.evaluate(() => document.getElementById("storedDelete").click());
  await page.waitForFunction(() => germanyTravelTimes.store.usage().count === 0, null, { timeout: 30000 });
  const emptiedNote = await page.textContent("#storedText");
  await page.reload();
  await page.waitForFunction(() => globalThis.germanyTravelTimes && document.querySelectorAll("#listSelect option").length > 7, null, { timeout: 120000 });
  await waitUntilCombined(page, 300000);
  const fromScratch = await page.evaluate(() => germanyTravelTimes.calculations.state.finishedCount);
  check("\"Delete them\" empties the kept results; the seven places are then calculated from scratch and every tile has the value it had after taking the eighth out",
    /none is kept yet/.test(emptiedNote) && fromScratch === 7 && (await valuesDigest(page)) === digestAfterRemoval && digestAfterRemoval !== digestBeforeReload,
    (isPhone ? "taking the place out of the stored sums needed " + finishedForRemoval + " calculation" : "taken out with the results in memory, " + finishedForRemoval + " calculations") + "; from scratch " + fromScratch + " calculations");
  await openPanel(page, isPhone, true);
  dialogAnswer = { accept: false, text: "" };
  await chooseList(page, "ESN East");
  await page.waitForTimeout(300);
  const refused = (await page.$$eval(".placeRow", (rows) => rows.length)) === 7 && /^confirm: Replace the 7 current places/.test(dialogs[dialogs.length - 1]);
  dialogAnswer = { accept: true, text: "" };
  await chooseList(page, "Check list");
  await page.waitForTimeout(300);
  check("unsaved places: loading a list asks first; \"Cancel\" keeps them, \"OK\" replaces them", refused && (await page.$$eval(".placeRow", (rows) => rows.length)) === 8, dialogs[dialogs.length - 1]);
  dialogAnswer = { accept: true, text: "Check list renamed" };
  await press(page, "#listRename", isPhone);
  await page.waitForTimeout(200);
  const renamed = await currentListText(page);
  dialogAnswer = { accept: true, text: "" };
  await press(page, "#listDelete", isPhone);
  await page.waitForTimeout(200);
  check("an own list can be renamed and deleted; the places stay", renamed === "Check list renamed (8)" && (await currentListText(page)) === "Load a list…" && (await page.$$eval("#listSelect optgroup", (groups) => groups.length)) === 1 && (await page.$$eval(".placeRow", (rows) => rows.length)) === 8);
  await waitUntilCombined(page, 300000);

  // --- all 49 sections: more places than results are held in memory, so the page keeps only their sums ---
  if (!isPhone) {
    // from nothing: no kept results, a fresh page; the hourly minutes of one tile are noted from every result as it comes in
    await page.evaluate(() => document.getElementById("storedDelete").click());
    await page.waitForFunction(() => germanyTravelTimes.store.usage().count === 0, null, { timeout: 30000 });
    await page.reload();
    await page.waitForFunction(() => globalThis.germanyTravelTimes && document.querySelectorAll("#listSelect option").length > 1, null, { timeout: 120000 });
    const kasselTile = await page.evaluate(() => germanyTravelTimes.tileAt(51.3130, 9.4470));
    await page.evaluate((tile) => { germanyTravelTimes.calculations.watched.tile = tile; }, kasselTile);
    dialogAnswer = { accept: true, text: "" };
    memory.reset();
    started = Date.now();
    await chooseList(page, "ESN Germany: all sections");
    await page.waitForFunction(() => germanyTravelTimes.calculations.state.finishedCount >= 12 && germanyTravelTimes.calculations.state.running && germanyTravelTimes.calculations.state.running.step === "tiles", null, { timeout: 300000, polling: 100 });
    const midway = await page.evaluate(() => ({ status: document.getElementById("statusLine").textContent, counted: germanyTravelTimes.countedPlaces(), painted: germanyTravelTimes.paintedShare(), legend: document.getElementById("legendNote").textContent }));
    check("all sections, under way: the status line counts the calculations and estimates the rest; the places that are in are on the map", /^Calculating \d+ of 47 · (about \d+ min|under a minute) left · /.test(midway.status) && midway.counted >= 12 && midway.counted < 49 && midway.painted > 0.15 && /So far \d+ of 49 places are in/.test(midway.legend), midway.status + " | " + midway.counted + " places in | painted " + midway.painted.toFixed(2));
    await page.screenshot({ path: path.join(screenshotFolder, sizeName + "-14-list-all-under-way.jpg"), type: "jpeg", quality: 80 });
    await waitUntilCombined(page, 900000);
    record.allSectionsSeconds = (Date.now() - started) / 1000;
    const all = await page.evaluate(() => ({ rows: document.querySelectorAll(".placeRow").length, finished: germanyTravelTimes.calculations.state.finishedCount, counted: germanyTravelTimes.countedPlaces(), inMemory: germanyTravelTimes.calculations.resultsInMemory(),
      failure: germanyTravelTimes.calculations.state.failure, status: document.getElementById("statusLine").textContent, listHeight: document.getElementById("placesList").clientHeight, listContent: document.getElementById("placesList").scrollHeight,
      engineMemoryMegabytes: Math.max(...germanyTravelTimes.calculations.state.finished.map((done) => done.memoryMegabytes)), secondsPerCalculation: germanyTravelTimes.calculations.state.finished.reduce((sum, done) => sum + done.seconds, 0) / germanyTravelTimes.calculations.state.finished.length }));
    record.allSections = Object.assign({ seconds: record.allSectionsSeconds, largestPageProcessMegabytes: memory.peak.largestPageProcessMegabytes, allBrowserProcessesMegabytes: memory.peak.allBrowserProcessesMegabytes }, all);
    check("all sections: 49 places, 47 calculations (two pairs of sections share a tile), all combined; at most 12 single results in memory", all.rows === 49 && all.finished === 47 && all.counted === 49 && !all.failure && all.inMemory <= 12 && /^49 places/.test(all.status),
      record.allSectionsSeconds.toFixed(0) + " s for 47 calculations from nothing, " + all.secondsPerCalculation.toFixed(1) + " s each lately; largest page process " + memory.peak.largestPageProcessMegabytes + " MB; " + all.inMemory + " results in memory" + (all.failure ? "; " + all.failure : ""));
    check("all sections: the list of places scrolls inside the panel", all.listHeight <= 300 && all.listContent > 1000, all.listHeight + " of " + all.listContent + " pixels");
    const kassel = await ownValueOfTile(page, kasselTile), of = (name) => kassel.perPlace.find((place) => place.name === name).minutes;
    record.allSectionsKassel = { shown: kassel.shown, own: kassel.own, perPlace: kassel.perPlace.map((place) => ({ name: place.name, minutes: Math.round(place.minutes) })) };
    check("all sections: the value of the Kassel-Wilhelmshöhe tile equals the weighted mean worked out from the 49 places' hourly minutes", Math.abs(kassel.own - kassel.shown) < 0.02 && kassel.perPlace.length === 49 && kassel.shown > 150 && kassel.shown < 420, "shown " + kassel.shown.toFixed(2) + ", own " + kassel.own.toFixed(2) + " min");
    check("all sections: from the Kassel-Wilhelmshöhe tile, Göttingen, Frankfurt (Main) and Hamburg are plausibly far (25-110, 90-200, 130-270 min); the two München sections are equally far", of("Göttingen") >= 25 && of("Göttingen") <= 110 && of("Frankfurt (Main)") >= 90 && of("Frankfurt (Main)") <= 200 && of("Hamburg") >= 130 && of("Hamburg") <= 270 && of("MESA München") === of("TUMi München"),
      "Göttingen " + Math.round(of("Göttingen")) + ", Frankfurt (Main) " + Math.round(of("Frankfurt (Main)")) + ", Hamburg " + Math.round(of("Hamburg")) + ", München " + Math.round(of("MESA München")) + " min");
    // how long a change takes until the map shows it
    const timeUntilShown = (action) => page.evaluate(async ([code, tile]) => { const before = germanyTravelTimes.valueOfTile(tile), from = performance.now(); new Function("(" + code + ")()")(); for (let round = 0; round < 30000; round++) { await new Promise((resolve) => setTimeout(resolve, 2)); if (!germanyTravelTimes.isCombining() && germanyTravelTimes.valueOfTile(tile) !== before) break; } return performance.now() - from; }, [action.toString(), kasselTile]);
    record.allSections.daypartChangeMilliseconds = Math.round(await timeUntilShown(() => [...document.querySelectorAll("#daypartBar .chip")].find((button) => button.textContent === "Morning").click()));
    const morning = await ownValueOfTile(page, kasselTile);
    record.allSections.backToOverallMilliseconds = Math.round(await timeUntilShown(() => [...document.querySelectorAll("#daypartBar .chip")].find((button) => button.textContent === "Overall").click()));
    record.allSections.weightChangeInMemoryMilliseconds = Math.round(await timeUntilShown(() => { const input = document.querySelectorAll(".placeRow input[type=number]")[48]; input.value = "4"; input.dispatchEvent(new Event("input", { bubbles: true })); }));
    record.allSections.weightChangeWithCalculationMilliseconds = Math.round(await timeUntilShown(() => { const input = document.querySelectorAll(".placeRow input[type=number]")[0]; input.value = "3"; input.dispatchEvent(new Event("input", { bubbles: true })); }));
    await waitUntilCombined(page, 300000);
    const reweighted = await ownValueOfTile(page, kasselTile), finishedAfterWeights = await page.evaluate(() => germanyTravelTimes.calculations.state.finishedCount);
    check("all sections: a daypart changes the map at once; the weight of a place whose result is in memory too; the weight of a place whose result is gone needs that one calculation; the value still equals the own working", Math.abs(morning.own - morning.shown) < 0.02 && Math.abs(reweighted.own - reweighted.shown) < 0.02 && Math.abs(reweighted.shown - kassel.shown) > 0.01 && finishedAfterWeights === 48,
      "daypart " + record.allSections.daypartChangeMilliseconds + " ms, back " + record.allSections.backToOverallMilliseconds + " ms, weight of a place in memory " + record.allSections.weightChangeInMemoryMilliseconds + " ms, weight of a place that has to be calculated again " + record.allSections.weightChangeWithCalculationMilliseconds + " ms");
    await page.evaluate(() => germanyTravelTimes.map.jumpTo({ center: [9.447, 51.313], zoom: 12 }));
    await page.waitForTimeout(1500);
    const spot = await page.evaluate((tile) => { const tiles = germanyTravelTimes.tiles, point = germanyTravelTimes.map.project([tiles.longitudeE7[tile] / 1e7, tiles.latitudeE7[tile] / 1e7]), box = document.getElementById("map").getBoundingClientRect(); return { x: box.left + point.x, y: box.top + point.y }; }, kasselTile);
    await page.mouse.move(spot.x - 3, spot.y - 3); await page.mouse.move(spot.x, spot.y); await page.waitForTimeout(300);
    const tooltipLines = await page.evaluate(() => document.getElementById("tooltip").innerText.split("\n"));
    await page.mouse.click(spot.x, spot.y);
    await page.waitForTimeout(400);
    const selectionLines = await page.evaluate(() => document.getElementById("selectionValues").innerText.split("\n"));
    check("all sections: a tile shows its value and the number of places, not 49 lines", tooltipLines.length <= 3 && /weighted mean over 49 places/.test(tooltipLines.join(" ")) && selectionLines.length === 3 && /weighted mean over 49 places/.test(selectionLines[1]), tooltipLines.join(" | ") + " || " + selectionLines.join(" | "));
    await page.screenshot({ path: path.join(screenshotFolder, sizeName + "-15-list-all-tile.jpg"), type: "jpeg", quality: 80 });
    await page.evaluate(() => germanyTravelTimes.map.jumpTo({ center: [10.4, 51.2], zoom: 5.6 }));
    await press(page, "#selectionClose", isPhone);
    await page.waitForTimeout(4500);
    await page.screenshot({ path: path.join(screenshotFolder, sizeName + "-16-list-all-map.jpg"), type: "jpeg", quality: 80 });
    // a reload: the 49 places come back from their stored sums
    const digestOfAll = await valuesDigest(page), allReloadStarted = Date.now();
    await page.reload();
    await page.waitForFunction(() => globalThis.germanyTravelTimes, null, { timeout: 120000 });
    await waitUntilCombined(page, 300000);
    record.allSections.secondsUntilColouredAfterReload = (Date.now() - allReloadStarted) / 1000;
    const allReloaded = await page.evaluate(() => ({ finished: germanyTravelTimes.calculations.state.finishedCount, engine: Boolean(germanyTravelTimes.calculations.state.engine), stored: germanyTravelTimes.store.usage(), counted: germanyTravelTimes.countedPlaces() }));
    record.allSections.stored = allReloaded.stored;
    check("all sections after a reload: coloured from the stored sums, no calculation, no timetable loaded, every tile as before", allReloaded.finished === 0 && !allReloaded.engine && allReloaded.counted === 49 && (await valuesDigest(page)) === digestOfAll,
      record.allSections.secondsUntilColouredAfterReload.toFixed(1) + " s from the reload to the coloured map (first time: " + record.allSectionsSeconds.toFixed(0) + " s); kept in the browser: " + allReloaded.stored.count + " files, " + (allReloaded.stored.bytes / 1e6).toFixed(1) + " MB");
  }

  if (isPhone) {
    // --- another timetable: what was kept for the old one is discarded and the places are calculated again ---
    await page.waitForTimeout(4500);
    const keptBefore = await page.evaluate(() => germanyTravelTimes.store.usage().count);
    await context.route("**/manifest.json", async (route) => { const response = await route.fetch(), manifest = await response.json(); manifest.feed.version = manifest.feed.version + "-changed"; await route.fulfill({ response, json: manifest }); });
    await page.reload();
    await page.waitForFunction(() => globalThis.germanyTravelTimes, null, { timeout: 120000 });
    const keptAtStart = await page.evaluate(() => germanyTravelTimes.store.usage().count);
    await waitUntilCombined(page, 300000);
    const otherVersion = await page.evaluate(() => ({ finished: germanyTravelTimes.calculations.state.finishedCount, failure: germanyTravelTimes.calculations.state.failure, counted: germanyTravelTimes.countedPlaces() }));
    check("a changed timetable version discards the kept results; the places are calculated again", keptBefore >= 1 && keptAtStart === 0 && otherVersion.finished === 7 && otherVersion.counted === 8 && !otherVersion.failure, keptBefore + " files kept before, " + keptAtStart + " at the start with another version, " + otherVersion.finished + " calculations");
    // --- no storage: the page calculates as if nothing had ever been kept, without an error ---
    await context.addInitScript(() => { if (globalThis.caches) { const open = caches.open.bind(caches); caches.open = (name) => (/results/.test(name) ? Promise.reject(new DOMException("storage is switched off", "SecurityError")) : open(name)); } });
    await page.reload();
    await page.waitForFunction(() => globalThis.germanyTravelTimes, null, { timeout: 120000 });
    await waitUntilCombined(page, 300000);
    const withoutStorage = await page.evaluate(() => ({ store: Boolean(germanyTravelTimes.store), finished: germanyTravelTimes.calculations.state.finishedCount, failure: germanyTravelTimes.calculations.state.failure, counted: germanyTravelTimes.countedPlaces(), note: document.getElementById("storedText").textContent, painted: germanyTravelTimes.paintedShare() }));
    check("without storage for results the page calculates and colours the map as before, without an error, and says that nothing is kept", !withoutStorage.store && withoutStorage.finished === 7 && withoutStorage.counted === 8 && !withoutStorage.failure && withoutStorage.painted > 0.15 && /keeps no results/.test(withoutStorage.note), withoutStorage.note);
  }

  // --- the device closed the page in the middle of a long list: after the reload the places are not calculated by themselves ---
  await context.addInitScript(() => { try { sessionStorage.setItem("germany-travel-times-v1-long-run", "yes"); } catch (error) { /* an empty first page */ } });
  await page.reload();
  await page.waitForFunction(() => globalThis.germanyTravelTimes, null, { timeout: 120000 });
  await page.waitForTimeout(1500);
  const held = await page.evaluate(() => ({ note: !document.getElementById("heldBackNote").hidden, status: document.getElementById("statusLine").textContent, running: Boolean(germanyTravelTimes.calculations.state.running), open: germanyTravelTimes.calculations.openCount(), counted: germanyTravelTimes.countedPlaces(), rows: document.querySelectorAll(".placeRow").length }));
  await openPanel(page, isPhone, true);
  await page.screenshot({ path: path.join(screenshotFolder, sizeName + "-17-list-held-back.jpg"), type: "jpeg", quality: 80 });
  await page.evaluate(() => document.getElementById("heldBackButton").click());
  await waitUntilCombined(page, 300000);
  const resumed = await page.evaluate(() => ({ note: !document.getElementById("heldBackNote").hidden, counted: germanyTravelTimes.countedPlaces() }));
  check("a page that was closed in the middle of a long list says so after the reload and waits for \"calculate anyway\"", held.note && !held.running && held.open === 0 && held.counted === 0 && held.rows >= 8 && /not calculated/.test(held.status) && !resumed.note && resumed.counted === held.rows, held.status);
  check("lists: no script errors on the page", pageErrors.length === 0, pageErrors.slice(0, 3).join(" | "));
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
      try { await runSize(sizeName, browser, memory); await runLists(sizeName, browser, memory); } finally { memory.stop(); await browser.close(); await browserServer.close(); }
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
