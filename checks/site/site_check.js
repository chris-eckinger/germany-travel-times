// The browser checks of step 2 (TECHNICAL-NOTES, section 8). One command, from the repository folder:
//     node checks/site/site_check.js
// Serves site/ with Python's http.server, drives the page in Chromium through Playwright, once at laptop size and once at
// phone size, and writes checks/site/results.json and screenshots into checks/site/screenshots/.
// Photon (the address search) cannot be reached from the build machine, so its code path is tested against an answer in
// Photon's documented GeoJSON format that this script supplies; the fallback over the station names is tested for real.
const fs = require("node:fs");
const path = require("node:path");
const { spawn, execSync } = require("node:child_process");
const { AsyncLocalStorage } = require("node:async_hooks");
const { chromium } = require("playwright");

const repository = path.resolve(__dirname, "..", "..");
const siteFolder = process.env.SITE_FOLDER || path.join(repository, "site"), screenshotFolder = path.join(__dirname, "screenshots");
const { address, serve } = require("./serve.js");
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

// A computer with enough memory loads every country (everywhere_check.js). These checks are about Germany and its values, so
// their browser is one that names no memory and has no mouse pointer: there countries come one by one, as on a phone.
const loadingOnDemand = (browser) => {
  const open = browser.newContext.bind(browser);
  browser.newContext = async (options) => {
    const context = await open(options);
    await context.addInitScript(() => { Object.defineProperty(Navigator.prototype, "deviceMemory", { get: () => undefined, configurable: true }); const ask = window.matchMedia.bind(window); window.matchMedia = (question) => ask(question === "(pointer: fine)" ? "not all" : question); });
    return context;
  };
  return browser;
};
const isThorough = process.argv.includes("thorough");            // also the list of all 49 sections calculated in the page (47 calculations)
const outcomes = [], results = { date: new Date().toISOString(), sizes: {} }, exactValues = {};
// Minutes and seconds since the start, in front of every line: shows where a run spends its time.
const startedAt = Date.now(), clock = () => { const seconds = Math.round((Date.now() - startedAt) / 1000); return String(Math.floor(seconds / 60)).padStart(2, " ") + ":" + String(seconds % 60).padStart(2, "0"); };
// The two sizes run side by side; every line says which one it belongs to.
const runningSize = new AsyncLocalStorage(), label = () => (runningSize.getStore() ? " " + runningSize.getStore().padEnd(6) : "");
function check(name, passed, detail) { outcomes.push({ size: runningSize.getStore() || "", name, passed: Boolean(passed), detail: detail === undefined ? "" : String(detail) }); console.log(clock() + label() + (passed ? "  ok      " : "  FAILED  ") + name + (detail === undefined ? "" : "  (" + detail + ")")); }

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
// The values of all tiles as numbers (-1 = no connection), to compare two states of the page that a reload lies between.
const valuesOf = async (page) => new Float32Array(await page.evaluate(() => Array.from(germanyTravelTimes.allValues(), (value) => (value !== value ? -1 : value))));
const COLOUR_BORDERS = [15, 30, 40, 50, 60, 90, 120, 180, 240, 300, 360, 480, 720, 1080];
const colourStepOf = (value) => { let step = 0; while (step < COLOUR_BORDERS.length && value >= COLOUR_BORDERS[step]) step++; return step; };
// How two sets of values differ. Sums kept in the compact layout (web/compact.js) may be off by 1.5 minutes, or by 1% of a
// long time plus the rounding; the owner's rule for "the same" is the colour step, for at least 95% of the values.
function compareValues(reference, values) {
  let sameGrey = reference.length === values.length, largest = 0, sum = 0, counted = 0, within2 = 0, sameStep = 0, withinTolerance = true;
  for (let tile = 0; tile < reference.length; tile++) {
    if ((reference[tile] < 0) !== (values[tile] < 0)) sameGrey = false;
    if (reference[tile] < 0 || values[tile] < 0) continue;
    const difference = values[tile] - reference[tile], size = Math.abs(difference);
    counted++; sum += difference; if (size > largest) largest = size; if (size <= 2) within2++;
    if (colourStepOf(reference[tile]) === colourStepOf(values[tile])) sameStep++;
    if (size > 1.6 + 0.012 * reference[tile]) withinTolerance = false;
  }
  const result = { sameGrey, exact: sameGrey && largest === 0, withinTolerance: sameGrey && withinTolerance, largest, mean: sum / Math.max(1, counted), within2: within2 / Math.max(1, counted), sameStep: sameStep / Math.max(1, counted) };
  result.text = (result.exact ? "every tile exactly the same" : (100 * result.sameStep).toFixed(2) + "% of the tiles in the same colour step, " + (100 * result.within2).toFixed(1) + "% within 2 min, largest difference " + largest.toFixed(2) + " min, mean difference " + result.mean.toFixed(3) + " min") + (sameGrey ? ", the same tiles without a connection" : ", OTHER tiles without a connection");
  return result;
}
// What is kept in the browser is packed and written after the picture is complete: the sums of a list a few seconds
// later, the single results of a short list within about half a minute. A reload before that would calculate again.
const waitUntilSumsKept = async (page) => { await page.waitForFunction(() => germanyTravelTimes.allKept(), null, { timeout: 120000, polling: 250 }); await page.waitForTimeout(500); };
const blockReadyMade = (context) => context.route("**/data/prestored-*", (route) => route.abort("connectionreset"));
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
  // --- how the page starts: "from the places" first and chosen; grey tiles before any place; nothing to clear ---
  const startState = await page.evaluate(() => ({ direction: germanyTravelTimes.state.direction, first: document.querySelector("#directionSwitch button").dataset.value, on: document.querySelector("#directionSwitch button.on").dataset.value,
    painted: germanyTravelTimes.paintedShare(), drawn: germanyTravelTimes.drawn(), legend: document.getElementById("legendNote").textContent, clearDisabled: document.getElementById("placesClear").disabled, slider: document.getElementById("filterSlider").disabled,
    prepare: document.getElementById("prepareSwitch").checked, preparationShown: !document.getElementById("preparationNote").hidden }));
  check("the page starts on \"from the places\", which is the first choice", startState.direction === "from" && startState.first === "from" && startState.on === "from");
  check("before any place is chosen the tiles are painted pale grey and the legend says what to do; \"Clear\" and the filter are switched off", startState.painted > 0.08 && startState.drawn && startState.drawn.count > 1000 && /Choose a place/.test(startState.legend) && startState.clearDisabled && startState.slider, "painted share " + startState.painted.toFixed(2) + "; " + startState.legend);
  check(isPhone ? "on a phone the other views of a saved list are not prepared by themselves (the switch is off)" : "on a laptop the other views of a saved list are prepared by themselves (the switch is on)", startState.prepare === !isPhone && !startState.preparationShown);
  // the rest of this run starts with "to the places", as it always has
  await openPanel(page, isPhone, true);
  await press(page, "#directionSwitch button[data-value=to]", isPhone);
  await openPanel(page, isPhone, false);
  record.backgroundMapAvailable = await page.evaluate(() => germanyTravelTimes.backgroundAvailable());
  check("background map (OpenFreeMap) answered", record.backgroundMapAvailable);

  // --- search through Photon (answer supplied by this script) ---
  const oberurselTile = await page.evaluate((point) => germanyTravelTimes.tileAt(point.latitude, point.longitude), OBERURSEL);
  await page.evaluate((tile) => { germanyTravelTimes.calculations.watched.tile = tile; }, oberurselTile);   // with the mixed tiles a phone holds one single result: the tile's hours are noted as each result comes in
  const coarseOf = (tile) => page.evaluate((number) => { const tiles = germanyTravelTimes.tiles; return globalThis.h3.cellToParent(tiles.high[number].toString(16) + tiles.low[number].toString(16).padStart(8, "0"), 8); }, tile);
  const photon = await searchAndPick(page, "Oberursel Bahnhof", isPhone);
  check("search \"Oberursel Bahnhof\" through the Photon code path (answer supplied by the check): the page's own station stands for the same station of the address search", photon.source === "photon" && photon.labels[0] === "Oberursel (Taunus) Bahnhof" && photon.labels.length === 1, photon.source + ": " + photon.labels.join(" | "));
  check("the search marks a tile in the same coarse hexagon as 50.1990 N, 8.5871 E (the station's own point may lie in another fine tile)", oberurselTile >= 0 && (await coarseOf(await selectedTile(page))) === (await coarseOf(oberurselTile)), "tile " + oberurselTile);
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
  check("fallback search finds \"Oberursel Bahnhof\" and marks a tile at the same station (in the same coarse hexagon; the station's point and the searched point may lie in different fine tiles)", fallbackOberursel.source === "stations" && (await coarseOf(await selectedTile(page))) === (await coarseOf(oberurselTile)), fallbackOberursel.labels[0]);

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
    (record.zoomLevels = record.zoomLevels || []).push({ zoom, resolution: 9 - drawn.levelNumber, hexagons: drawn.count });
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
      last: [...document.querySelectorAll("#legendScale .legendRange[data-range=beyond]")].map((part) => part.querySelector(".legendRangeLabel").textContent + " " + part.querySelectorAll(".legendBar span").length).join(),
      legend: [...document.querySelectorAll("#legendScale .legendRange:not([data-range=beyond])")].map((part) => ({ label: part.querySelector(".legendRangeLabel").textContent, fields: [...part.querySelectorAll(".legendBar span")].map((field) => field.style.background) })) };
  });
  const brightness = (text) => (text.match(/[0-9a-f]{2}/gi).length === 3 && text.startsWith("#") ? text.match(/[0-9a-f]{2}/gi).map((part) => parseInt(part, 16)) : text.match(/\d+/g).map(Number)).reduce((sum, part) => sum + part, 0);
  const stepColours = scale.steps.map((step) => step.inside);
  check("colours: every step of every range has one colour of its own, a value on a border belongs to the step above it, and inside a range lighter means shorter; \"> 24 h\" has a colour of its own",
    scale.steps.length >= 4 && new Set(stepColours).size === stepColours.length && scale.steps.every((step) => step.atStart === step.inside && step.beforeEnd === step.inside) &&
    scale.steps.every((step, index) => index === 0 || scale.steps[index - 1].range !== step.range || brightness(scale.steps[index - 1].inside) > brightness(step.inside)) && scale.noConnection === "#886078" && !stepColours.includes(scale.noConnection) && scale.beyond === stepColours[stepColours.length - 1],
    scale.steps.map((step) => step.from + "-" + step.upTo + ": " + step.inside).join(" | "));
  check("legend: one labelled bar per range with one field per step, in the colours of the map, and \"> 24 h\" as the last; no switch for a percentile view", scale.last === "> 24 h 1" && scale.legend.map((part) => part.label).join() === scale.rangeLabels.join() && scale.legend.map((part) => part.fields.length).join() === scale.stepsPerRange.join() &&
    (await page.evaluate(() => !document.getElementById("colourSwitch") && !/percentile|better than/.test(document.getElementById("side").textContent + document.getElementById("legend").textContent))), scale.legend.map((part) => part.label + " (" + part.fields.length + ")").join(" | "));
  check("zoom levels: single tiles at every zoom, more of them the further out", record.zoomLevels.every((level) => level.resolution === 9 && level.hexagons > 0 && level.hexagons <= 1700000) && record.zoomLevels.every((level, index) => index === 0 || level.hexagons < record.zoomLevels[index - 1].hexagons) && record.zoomLevels[0].hexagons > 300000, JSON.stringify(record.zoomLevels));

  // --- markers: no badge until the pointer is near; the border of each place's tile is traced ---
  const markers = await page.evaluate(() => ({ waiting: document.querySelectorAll(".placeMarkerOpen.placeMarkerWaiting").length, all: document.querySelectorAll(".placeMarkerOpen").length, discs: document.querySelectorAll(".placeMarker").length,
    badgesShown: [...document.querySelectorAll(".placeMarkerWaiting .placeMarkerBadge")].filter((badge) => getComputedStyle(badge).display !== "none" && getComputedStyle(badge).visibility !== "hidden" && Number(getComputedStyle(badge).opacity) > 0).length,
    outlineLayer: Boolean(germanyTravelTimes.map.getLayer("place-outlines")) }));
  check("each place has a marker without a visible badge; there are no disc markers", markers.all === 3 && markers.waiting === 3 && markers.discs === 0 && markers.badgesShown === 0 && (markers.outlineLayer || !record.backgroundMapAvailable), JSON.stringify(markers));
  if (!isPhone) {
    await page.evaluate(() => germanyTravelTimes.map.jumpTo({ center: [8.5871, 50.1990], zoom: 12 }));
    await page.waitForTimeout(1200);
    const placeSpot = await page.evaluate(() => { const tiles = germanyTravelTimes.tiles, tile = germanyTravelTimes.state.places[0].tile, point = germanyTravelTimes.map.project([tiles.longitudeE7[tile] / 1e7, tiles.latitudeE7[tile] / 1e7]), box = document.getElementById("map").getBoundingClientRect(); return { x: box.left + point.x, y: box.top + point.y }; });
    await page.mouse.move(placeSpot.x - 4, placeSpot.y - 4); await page.mouse.move(placeSpot.x, placeSpot.y); await page.waitForTimeout(300);
    const pointed = await page.evaluate(() => ({ waiting: document.querySelectorAll(".placeMarkerOpen.placeMarkerWaiting").length, text: (document.querySelector(".placeMarkerOpen:not(.placeMarkerWaiting) .placeMarkerBadge") || { textContent: "" }).textContent }));
    check("pointing at a place's tile shows its badge with number and name", pointed.waiting === 2 && /^1 · /.test(pointed.text), pointed.text);
    await page.mouse.move(40, 400);
  }
  // --- the filter: a slider over the times that occur; beyond the chosen time the tiles are grey ---
  await openPanel(page, isPhone, true);
  const filtered = await page.evaluate(async () => {
    const slider = document.getElementById("filterSlider"), last = Number(slider.max), before = germanyTravelTimes.paintedShare();
    const set = async (position) => { slider.value = String(position); slider.dispatchEvent(new Event("input", { bubbles: true })); slider.dispatchEvent(new Event("change", { bubbles: true })); await new Promise((resolve) => setTimeout(resolve, 500)); };
    await set(Number(slider.min));
    const result = { disabled: slider.disabled, positions: last - Number(slider.min) + 1, valueText: document.getElementById("filterValue").textContent, legend: document.getElementById("legendNote").textContent, filterMinutes: germanyTravelTimes.state.filterMinutes, painted: germanyTravelTimes.paintedShare(), before };
    await set(last);
    result.backLegend = document.getElementById("legendNote").textContent; result.backMinutes = germanyTravelTimes.state.filterMinutes;
    return result;
  });
  check("the filter is a slider over the times that occur; at its first position the legend names the time, at its last everything passes again", !filtered.disabled && filtered.positions >= 2 && filtered.filterMinutes > 0 && /Within/.test(filtered.legend) && !/Within/.test(filtered.backLegend) && filtered.painted > 0.15,
    filtered.positions + " positions; first: " + filtered.valueText + "; " + filtered.legend.slice(0, 60));
  await openPanel(page, isPhone, false);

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
  const switchedBack = Date.now();
  await page.waitForTimeout(100);
  await page.waitForFunction(() => germanyTravelTimes.allValues() && germanyTravelTimes.isComplete() && !germanyTravelTimes.isCombining(), null, { timeout: 60000, polling: 50 });
  record.backToAllSeconds = (Date.now() - switchedBack) / 1000;
  // A phone holds one result in memory: the earlier one is read back from the browser's storage, within the tolerance of the compact layout.
  const backToAll = compareValues(withAll, await allTileValues()), finishedAfterBack = await finishedCount(page);
  check("back to \"All connections\": the earlier result is shown again without a new calculation (exactly on a laptop, on a phone within the tolerance of the compact layout)", finishedAfterBack === 9 && (isPhone ? backToAll.withinTolerance && backToAll.sameStep >= 0.95 : backToAll.exact) && !(await page.evaluate(() => Boolean(germanyTravelTimes.calculations.state.running))),
    `${record.backToAllSeconds.toFixed(1)} s; ${finishedAfterBack} calculations; ${backToAll.text}`);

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
  await waitUntilSumsKept(page);
  await page.waitForFunction(() => germanyTravelTimes.pictureIsKept(), null, { timeout: 30000, polling: 100 });
  const valuesBeforeReload = await valuesOf(page), firstCalculation = record.calculations[0], reloadStarted = Date.now();
  await page.reload();
  await page.waitForFunction(() => globalThis.germanyTravelTimes, null, { timeout: 120000 });
  await page.waitForFunction(() => germanyTravelTimes.showsLastPicture() || germanyTravelTimes.allValues(), null, { timeout: 120000, polling: 20 });
  record.secondVisitSecondsUntilLastPicture = (Date.now() - reloadStarted) / 1000;
  const lastPicture = await page.evaluate(() => ({ isShown: germanyTravelTimes.showsLastPicture(), share: germanyTravelTimes.paintedShare(), note: document.getElementById("legendNote").textContent }));
  await page.waitForFunction(() => germanyTravelTimes.allValues() && germanyTravelTimes.countedPlaces() === 1 && !germanyTravelTimes.isCombining(), null, { timeout: 120000, polling: 50 });
  check("second visit: the colours of the last visit stand on the map before the values are read back, and the legend says so", lastPicture.isShown && lastPicture.share > 0.01 && /colours of your last visit/.test(lastPicture.note) && !(await page.evaluate(() => germanyTravelTimes.showsLastPicture())), record.secondVisitSecondsUntilLastPicture.toFixed(1) + " s from the reload; shown: " + lastPicture.isShown + ", painted share " + lastPicture.share.toFixed(2) + ", note: " + lastPicture.note);
  record.secondVisitSecondsUntilColoured = (Date.now() - reloadStarted) / 1000;
  await page.waitForTimeout(600);
  const secondVisit = await page.evaluate(() => ({ finished: germanyTravelTimes.calculations.state.finishedCount, engine: Boolean(germanyTravelTimes.calculations.state.engine), running: Boolean(germanyTravelTimes.calculations.state.running), note: document.getElementById("storedText").textContent }));
  const secondVisitValues = compareValues(valuesBeforeReload, await valuesOf(page));
  record.secondVisitValues = secondVisitValues;
  check("second visit: the map is coloured from the results kept in the browser, without a calculation and without loading the timetable; the same tiles without a connection, every tile within the tolerance of the compact layout and at least 95% in the same colour step",
    secondVisit.finished === 0 && !secondVisit.engine && !secondVisit.running && secondVisitValues.withinTolerance && secondVisitValues.sameStep >= 0.95 && /^Kept in this browser for your next visit: \d+ results, \d+ MB/.test(secondVisit.note),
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
  // This run is about the page's own calculations: the site's ready-made results for the prestored lists cannot be reached
  // (the page must then calculate, as before there were any), and nothing is prepared in the background. Both have their
  // own run below (runReadyMade).
  await blockReadyMade(context);
  await page.goto(address);
  await page.waitForFunction(() => globalThis.germanyTravelTimes && document.querySelectorAll("#listSelect option").length > 1, null, { timeout: 120000 });
  await page.evaluate(() => { const box = document.getElementById("prepareSwitch"); if (box.checked) box.click(); document.querySelector("#directionSwitch button[data-value=to]").click(); });
  const offered = await page.$$eval("#listSelect optgroup", (groups) => groups.map((group) => group.label + ": " + [...group.children].map((option) => option.textContent).join(", ")));
  check("the prestored lists are offered: all sections (49) and five regions (14, 10, 10, 8, 8)", offered.length === 1 && /all sections \(49\), ESN South-West \(SWAG\) \(14\), ESN West \(10\), ESN North \(10\), ESN South-East \(8\), ESN East \(8\)$/.test(offered[0]), offered.join(" | "));

  // --- a region list ---
  await openPanel(page, isPhone, true);
  memory.reset();
  const leipzigTile = await page.evaluate(() => germanyTravelTimes.tileAt(51.3455, 12.3821));
  const sumsOnly = (await page.evaluate(() => germanyTravelTimes.calculations.resultsKeptInMemory)) < 7;   // with the mixed tiles at both sizes: 3 single results on a laptop, 1 on a phone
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
  const leipzig = await ownValueOfTile(page, leipzigTile);
  record.eastLeipzig = leipzig;
  check("East list: the value of the Leipzig Hbf tile equals the weighted mean worked out from the eight places' hourly minutes", Math.abs(leipzig.own - leipzig.shown) < 0.01 && leipzig.shown > 60 && leipzig.shown < 240 && leipzig.perPlace.length === 8,
    "shown " + leipzig.shown.toFixed(2) + ", own " + leipzig.own.toFixed(2) + " min; " + leipzig.perPlace.map((place) => place.name + " " + Math.round(place.minutes)).join(", "));
  exactValues[sizeName + " east to"] = await valuesOf(page);
  // --- the hint for a meeting place ---
  await page.waitForTimeout(3000);
  await press(page, "#meetingButton", isPhone);
  await page.waitForTimeout(400);
  const hinted = await page.evaluate(() => ({ direction: germanyTravelTimes.state.direction, hint: !document.getElementById("meetingHint").hidden }));
  await page.evaluate(() => document.querySelector("#directionSwitch button[data-value=to]").click());
  await page.waitForTimeout(400);
  check("a loaded list shown \"to the places\" hints at \"from the places\" for a meeting place; one tap switches, and the hint is gone", east.hint && hinted.direction === "from" && !hinted.hint && (await page.evaluate(() => !document.getElementById("meetingHint").hidden)), await page.textContent("#meetingHint"));
  await waitUntilCombined(page, 300000);
  // Coming back to a view costs no calculation: the single results are still at hand (laptop), or the sums were kept when
  // the view was left (phone; those are in the compact layout, so the values are within its tolerance, no longer exact).
  const cameBack = { toCalculations: await page.evaluate(() => germanyTravelTimes.calculations.state.finished.filter((done) => done.direction === "to").length), against: compareValues(exactValues[sizeName + " east to"], await valuesOf(page)) };
  check("a glance at the other direction and back costs no calculation; the values are as before (from the sums kept when the view was left, within the tolerance of the compact layout; exactly where the seven single results fit into memory)",
    cameBack.toCalculations === 7 && (sumsOnly ? cameBack.against.withinTolerance && cameBack.against.sameStep >= 0.95 : cameBack.against.exact), cameBack.toCalculations + " calculations \"to\"; " + cameBack.against.text);
  check("the list control names the loaded list", (await currentListText(page)) === "ESN East (8)" && (await page.evaluate(() => document.getElementById("listRename").hidden && document.getElementById("listDelete").hidden)), await currentListText(page));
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
  await waitUntilSumsKept(page);
  const digestBeforeReload = await valuesDigest(page), valuesBeforeReload = await valuesOf(page), ownListReloadStarted = Date.now();
  await page.reload();
  await page.waitForFunction(() => globalThis.germanyTravelTimes && document.querySelectorAll("#listSelect option").length > 7, null, { timeout: 120000 });
  await openPanel(page, isPhone, true);
  check("after a reload the own list is still offered and the places are back", (await currentListText(page)) === "Check list (8)" && (await page.$$eval(".placeRow", (rows) => rows.length)) === 8);
  await waitUntilCombined(page, 300000);
  record.eastSecondsUntilColouredAfterReload = (Date.now() - ownListReloadStarted) / 1000;
  const reloaded = await page.evaluate(() => ({ finished: germanyTravelTimes.calculations.state.finishedCount, engine: Boolean(germanyTravelTimes.calculations.state.engine), stored: germanyTravelTimes.store.usage(), inMemory: germanyTravelTimes.calculations.resultsInMemory() }));
  record.eastStored = reloaded.stored;
  const afterReload = compareValues(valuesBeforeReload, await valuesOf(page));
  record.eastAfterReload = afterReload;
  if (!sumsOnly) await page.waitForFunction(() => germanyTravelTimes.calculations.resultsInMemory() === 7, null, { timeout: 60000, polling: 100 }).catch(() => { /* the check below says so */ });
  reloaded.inMemory = await page.evaluate(() => germanyTravelTimes.calculations.resultsInMemory());
  check("after a reload the eight places are coloured from their stored sums: no calculation, no timetable loaded, the same tiles without a connection, every tile within the tolerance of the compact layout and at least 95% in the same colour step; " + (sumsOnly ? "more places than the page holds single results in memory, so none is read" : "the seven single results are then read into memory"),
    reloaded.finished === 0 && !reloaded.engine && afterReload.withinTolerance && afterReload.sameStep >= 0.95 && reloaded.inMemory === (sumsOnly ? 0 : 7),
    afterReload.text + "; " + record.eastSecondsUntilColouredAfterReload.toFixed(1) + " s from the reload to the coloured map (first time: " + record.eastSeconds.toFixed(0) + " s); kept: " + reloaded.stored.count + " files, " + (reloaded.stored.bytes / 1e6).toFixed(1) + " MB");
  const dialogsBefore = dialogs.length;
  await chooseList(page, "ESN East");
  await page.waitForTimeout(300);
  check("saved places are replaced without a question", dialogs.length === dialogsBefore && (await currentListText(page)) === "ESN East (8)" && (await page.$eval(".placeRow input[type=number]", (input) => input.value)) === "1");
  await chooseList(page, "Check list");
  await waitUntilCombined(page, 300000);
  // after the reload a phone has the sums only, so the check works with the places' minutes noted before (first weight 2, the others 1)
  const ownList = sumsOnly ? { shown: await page.evaluate((tile) => germanyTravelTimes.valueOfTile(tile), leipzigTile), own: (leipzig.perPlace.reduce((sum, place) => sum + place.minutes, 0) + leipzig.perPlace[0].minutes) / 9 } : await ownValueOfTile(page, leipzigTile);
  check("the own list loads again with its weight; the Leipzig tile follows the weights" + (sumsOnly ? " (from the stored sums: within their tolerance)" : ""), (await page.$eval(".placeRow input[type=number]", (input) => input.value)) === "2" && Math.abs(ownList.own - ownList.shown) < (sumsOnly ? 1.6 + 0.012 * ownList.own : 0.01) && Math.abs(ownList.shown - leipzig.shown) > 0.01,
    "shown " + ownList.shown.toFixed(2) + ", own " + ownList.own.toFixed(2) + " min (all weights 1: " + leipzig.shown.toFixed(2) + ")");
  await page.evaluate(() => document.querySelectorAll(".placeRow button[title=Remove]")[7].click());
  await page.waitForTimeout(300);
  // --- one place less: taken out of what is there, and the same as calculating the seven from scratch ---
  await waitUntilCombined(page, 300000);
  const digestAfterRemoval = await valuesDigest(page), valuesAfterRemoval = await valuesOf(page), finishedForRemoval = await page.evaluate(() => germanyTravelTimes.calculations.state.finishedCount);
  await page.evaluate(() => document.getElementById("storedDelete").click());
  await page.waitForFunction(() => germanyTravelTimes.store.usage().count === 0, null, { timeout: 30000 });
  const emptiedNote = await page.textContent("#storedText");
  await page.reload();
  await page.waitForFunction(() => globalThis.germanyTravelTimes && document.querySelectorAll("#listSelect option").length > 7, null, { timeout: 120000 });
  await waitUntilCombined(page, 300000);
  const fromScratch = await page.evaluate(() => germanyTravelTimes.calculations.state.finishedCount), removalAgainstScratch = compareValues(await valuesOf(page), valuesAfterRemoval);
  record.eastRemovalAgainstScratch = removalAgainstScratch;
  check("\"Delete them\" empties the kept results; the seven places are then calculated from scratch; taking the eighth out after the reload (" + (sumsOnly ? "out of the stored sums" : "by adding up the seven kept single results afresh") + ") had given the same tiles without a connection, every tile within the tolerance and at least 95% in the same colour step",
    /none is kept yet/.test(emptiedNote) && fromScratch === 7 && removalAgainstScratch.withinTolerance && removalAgainstScratch.sameStep >= 0.95 && digestAfterRemoval !== digestBeforeReload,
    removalAgainstScratch.text + "; " + (sumsOnly ? "taking the place out of the stored sums needed " + finishedForRemoval + " calculation" : "taken out with the results in memory, " + finishedForRemoval + " calculations") + "; from scratch " + fromScratch + " calculations");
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
  // Only in the thorough run (47 calculations): the same path is walked at phone size by the 8 places of "ESN East", where 4 results are held.
  if (!isPhone && isThorough) {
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
    exactValues["laptop all to"] = await valuesOf(page);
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
    check("all sections: a tile shows its value and the number of places, not 49 lines", tooltipLines.length <= 3 && /weighted mean over 49 places/.test(tooltipLines.join(" ")) && selectionLines.length <= 5 && /weighted mean over 49 places/.test(selectionLines.join(" ")), tooltipLines.join(" | ") + " || " + selectionLines.join(" | "));
    await page.screenshot({ path: path.join(screenshotFolder, sizeName + "-15-list-all-tile.jpg"), type: "jpeg", quality: 80 });
    await page.evaluate(() => germanyTravelTimes.map.jumpTo({ center: [10.4, 51.2], zoom: 5.6 }));
    await press(page, "#selectionClose", isPhone);
    await page.waitForTimeout(1500);
    await page.screenshot({ path: path.join(screenshotFolder, sizeName + "-16-list-all-map.jpg"), type: "jpeg", quality: 80 });
    // a reload: the 49 places come back from their stored sums
    await waitUntilSumsKept(page);
    const valuesOfAll = await valuesOf(page), allReloadStarted = Date.now();
    await page.reload();
    await page.waitForFunction(() => globalThis.germanyTravelTimes, null, { timeout: 120000 });
    await waitUntilCombined(page, 300000);
    record.allSections.secondsUntilColouredAfterReload = (Date.now() - allReloadStarted) / 1000;
    const allReloaded = await page.evaluate(() => ({ finished: germanyTravelTimes.calculations.state.finishedCount, engine: Boolean(germanyTravelTimes.calculations.state.engine), stored: germanyTravelTimes.store.usage(), counted: germanyTravelTimes.countedPlaces() }));
    record.allSections.stored = allReloaded.stored;
    const allAfterReload = compareValues(valuesOfAll, await valuesOf(page));
    record.allSections.afterReload = allAfterReload;
    check("all sections after a reload: coloured from the stored sums, no calculation, no timetable loaded, the same tiles without a connection, every tile within the tolerance of the compact layout and at least 95% in the same colour step", allReloaded.finished === 0 && !allReloaded.engine && allReloaded.counted === 49 && allAfterReload.withinTolerance && allAfterReload.sameStep >= 0.95,
      allAfterReload.text + "; " + record.allSections.secondsUntilColouredAfterReload.toFixed(1) + " s from the reload to the coloured map (first time: " + record.allSectionsSeconds.toFixed(0) + " s); kept in the browser: " + allReloaded.stored.count + " files, " + (allReloaded.stored.bytes / 1e6).toFixed(1) + " MB");
  }

  if (isPhone) {
    // --- another timetable: what was kept for the old one is discarded and the places are calculated again ---
    await waitUntilSumsKept(page);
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

// The site's ready-made results for the prestored lists, and the other views of a saved list prepared in the background.
async function runReadyMade(sizeName, browser, memory) {
  console.log("\nready-made results and background preparation, " + sizeName + " size");
  const isPhone = sizeName === "phone", record = (results.sizes[sizeName].readyMade = {});
  const context = await browser.newContext(SIZES[sizeName]), page = await context.newPage();
  const pageErrors = [], dataRequests = [], dialogs = [];
  let dialogText = "";
  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("dialog", (dialog) => { dialogs.push(dialog.message()); return dialog.accept(dialogText); });
  page.on("request", (request) => { const url = new URL(request.url()); if (url.pathname.includes("/data/")) dataRequests.push(url.pathname.split("/").pop()); });
  await context.route("https://photon.komoot.io/**", (route) => route.abort("connectionreset"));
  const readyMadeRequests = () => dataRequests.filter((name) => name.startsWith("prestored-")), engineRequests = () => dataRequests.filter((name) => /^(service-day|engine|footpaths)/.test(name));
  const pageState = () => page.evaluate(() => { const state = germanyTravelTimes.calculations.state; return { finished: state.finishedCount, background: state.backgroundFinishedCount, engine: Boolean(state.engine), running: state.running ? (state.running.background ? "background" : "front") : "", counted: germanyTravelTimes.countedPlaces(),
    status: document.getElementById("statusLine").textContent, note: document.getElementById("preparationNote").hidden ? "" : document.getElementById("preparationText").textContent, button: document.getElementById("preparationButton").hidden ? "" : document.getElementById("preparationButton").textContent,
    ready: germanyTravelTimes.viewsReady(), stored: germanyTravelTimes.store ? germanyTravelTimes.store.usage() : null, failure: state.failure, gaveWay: state.gaveWay, preparing: Boolean(germanyTravelTimes.preparation()) }; });
  const complete = (timeout) => page.waitForFunction(() => germanyTravelTimes.isComplete() && !germanyTravelTimes.isCombining(), null, { timeout: timeout || 300000, polling: 50 });
  const choose = (switchName, value) => page.evaluate(([name, key]) => document.querySelector("#" + name + " button[data-value=" + key + "]").click(), [switchName, value]);
  await page.goto(address);
  await page.waitForFunction(() => globalThis.germanyTravelTimes && document.querySelectorAll("#listSelect option").length > 1, null, { timeout: 120000 });
  await openPanel(page, isPhone, true);

  // --- a prestored list: coloured after one download, as the page starts (from the places) ---
  let started = Date.now();
  await chooseList(page, "ESN East");
  await complete();
  record.eastSeconds = (Date.now() - started) / 1000;
  const east = await pageState();
  record.eastFile = readyMadeRequests()[0];
  check("the prestored list \"ESN East\" is coloured from the site's ready-made result: one download, no calculation, no timetable and no engine loaded", east.finished === 0 && !east.engine && east.counted === 8 && readyMadeRequests().length === 1 && engineRequests().length === 0 && /^From 8 places, /.test(east.status),
    record.eastSeconds.toFixed(1) + " s from choosing the list to the coloured map; " + readyMadeRequests()[0]);
  // --- the other direction: one more download; compared with the page's own calculation of the lists run ---
  started = Date.now();
  await choose("directionSwitch", "to");
  await complete();
  record.eastOtherViewSeconds = (Date.now() - started) / 1000;
  const eastTo = await pageState(), eastAgainstOwn = exactValues[sizeName + " east to"] ? compareValues(exactValues[sizeName + " east to"], await valuesOf(page)) : null;
  record.eastAgainstOwnCalculation = eastAgainstOwn;
  check("\"to the places\": one more download and no calculation; against the page's own calculation of the same list: the same tiles without a connection, and at least 95% of the tiles in the same colour step",
    eastTo.finished === 0 && !eastTo.engine && readyMadeRequests().length === 2 && eastAgainstOwn && eastAgainstOwn.sameGrey && eastAgainstOwn.sameStep >= 0.95, (eastAgainstOwn ? eastAgainstOwn.text : "the lists run did not leave its values") + "; " + record.eastOtherViewSeconds.toFixed(1) + " s");
  // --- kind of day and ticket setting; a daypart ---
  await choose("kindOfDaySwitch", "sunday"); await complete();
  await choose("ticketSwitch", "deutschlandticket"); await complete();
  const sundayValue = await page.evaluate(() => germanyTravelTimes.valueOfTile(germanyTravelTimes.state.places[0].tile));
  await page.evaluate(() => [...document.querySelectorAll("#daypartBar .chip")].find((button) => button.textContent === "Morning").click());
  await page.waitForTimeout(700);
  const morningValue = await page.evaluate(() => germanyTravelTimes.valueOfTile(germanyTravelTimes.state.places[0].tile));
  await page.evaluate(() => [...document.querySelectorAll("#daypartBar .chip")].find((button) => button.textContent === "Overall").click());
  const sunday = await pageState();
  check("Sunday and \"D-Ticket only\" each come with one more download and no calculation; a daypart still changes the values at once", sunday.finished === 0 && !sunday.engine && readyMadeRequests().length === 4 && new Set(readyMadeRequests()).size === 4 && morningValue !== sundayValue && /D\u2011Ticket only$/.test(sunday.status), sunday.status);
  // --- a view seen before, and a reload: nothing is downloaded again ---
  await choose("ticketSwitch", "all"); await complete();
  await choose("kindOfDaySwitch", "weekday"); await complete();
  const requestsBeforeReload = readyMadeRequests().length, valuesBeforeReload = await valuesOf(page);
  started = Date.now();
  await page.reload();
  await page.waitForFunction(() => globalThis.germanyTravelTimes, null, { timeout: 120000 });
  await complete();
  record.eastSecondsAfterReload = (Date.now() - started) / 1000;
  const reloaded = await pageState(), sameAfterReload = compareValues(valuesBeforeReload, await valuesOf(page));
  check("a view seen before and a reload download no ready-made result again (they are kept in the browser); every tile as before", requestsBeforeReload === 4 && readyMadeRequests().length === 4 && reloaded.finished === 0 && !reloaded.engine && sameAfterReload.exact,
    record.eastSecondsAfterReload.toFixed(1) + " s from the reload to the coloured map; kept: " + reloaded.stored.count + " files, " + (reloaded.stored.bytes / 1e6).toFixed(1) + " MB");
  record.eastStored = reloaded.stored;
  // --- the list is changed: only the one place is calculated; compared with calculating the seven from nothing ---
  await openPanel(page, isPhone, true);
  await page.evaluate(() => document.querySelectorAll(".placeRow button[title=Remove]")[7].click());
  await complete();
  const removed = await pageState(), valuesAfterRemoval = await valuesOf(page);
  await blockReadyMade(context);
  await page.evaluate(() => document.getElementById("storedDelete").click());
  await page.waitForFunction(() => germanyTravelTimes.store.usage().count === 0, null, { timeout: 30000 });
  await page.reload();
  await page.waitForFunction(() => globalThis.germanyTravelTimes, null, { timeout: 120000 });
  await complete();
  const scratch = await pageState(), removalAgainstScratch = compareValues(await valuesOf(page), valuesAfterRemoval);
  record.removalAgainstScratch = removalAgainstScratch;
  check("one place taken out of a ready-made result needs that one calculation only; against the seven places calculated from nothing: the same tiles without a connection, at least 95% of the tiles in the same colour step",
    removed.finished === 1 && removed.counted === 7 && scratch.finished === 7 && removalAgainstScratch.sameGrey && removalAgainstScratch.sameStep >= 0.95, removalAgainstScratch.text);
  await context.unroute("**/data/prestored-*");

  // --- all 49 sections, ready-made ---
  if (!isPhone) {
    memory.reset();
    await choose("directionSwitch", "from");
    started = Date.now();
    await chooseList(page, "ESN Germany: all sections");
    await complete();
    record.allSectionsSeconds = (Date.now() - started) / 1000;
    const all = await pageState(), finishedBefore = all.finished;
    started = Date.now();
    await choose("directionSwitch", "to");
    await complete();
    record.allSectionsOtherViewSeconds = (Date.now() - started) / 1000;
    const allTo = await pageState(), allAgainstOwn = exactValues["laptop all to"] ? compareValues(exactValues["laptop all to"], await valuesOf(page)) : null, ownIsFine = isThorough ? allAgainstOwn && allAgainstOwn.sameGrey && allAgainstOwn.sameStep >= 0.95 : true;
    record.allSectionsAgainstOwnCalculation = allAgainstOwn; record.allSectionsLargestPageProcessMegabytes = memory.peak.largestPageProcessMegabytes;
    check("all 49 sections are coloured from the ready-made result without a calculation, in both directions" + (isThorough ? "; against the page's own 47 calculations: the same tiles without a connection, at least 95% of the tiles in the same colour step" : ""),
      all.counted === 49 && allTo.finished === finishedBefore && ownIsFine && allTo.status && /^To 49 places,/.test(allTo.status),
      record.allSectionsSeconds.toFixed(1) + " s from choosing the list to the coloured map (" + record.allSectionsOtherViewSeconds.toFixed(1) + " s for the other direction); " + (allAgainstOwn ? allAgainstOwn.text : "not compared with the page's own calculation (thorough run only)") + "; largest page process " + memory.peak.largestPageProcessMegabytes + " MB");
    await choose("directionSwitch", "from"); await complete();
  }

  // --- "Clear" ---
  await openPanel(page, isPhone, true);
  if (isPhone) await chooseList(page, "ESN East");
  await complete();
  const dialogsBeforeClear = dialogs.length;
  await press(page, "#placesClear", isPhone);
  await page.waitForTimeout(600);
  const cleared = await page.evaluate(() => ({ rows: document.querySelectorAll(".placeRow").length, values: germanyTravelTimes.allValues(), painted: germanyTravelTimes.paintedShare(), disabled: document.getElementById("placesClear").disabled }));
  check("\"Clear\" removes all places of a stored list without a question; the tiles are pale grey again", cleared.rows === 0 && !cleared.values && cleared.painted > 0.08 && cleared.disabled && dialogs.length === dialogsBeforeClear);

  // --- an own list of two places; saving it prepares its other views in the background ---
  await page.evaluate(() => document.getElementById("storedDelete").click());
  await page.waitForFunction(() => germanyTravelTimes.store.usage().count === 0, null, { timeout: 30000 });
  await openPanel(page, isPhone, false);
  for (const name of ["Kassel Hauptbahnhof", "Fulda"]) { await searchAndPick(page, name, isPhone); await press(page, "#addPlaceButton", isPhone); await page.waitForTimeout(300); }
  await complete();
  await openPanel(page, isPhone, true);
  const unsaved = await pageState();
  dialogText = "Two places";
  await press(page, "#listSave", isPhone);
  await page.waitForTimeout(isPhone ? 4000 : 300);
  if (isPhone) {
    const offered = await pageState();
    check("phone: saving a list does not start the background work by itself; the line under the list offers it", !unsaved.note && !offered.preparing && !offered.running && offered.background === 0 && /calculated when you switch to them/.test(offered.note) && offered.button === "Prepare them now", offered.note + " [" + offered.button + "]");
    await press(page, "#preparationButton", isPhone);
  }
  await page.waitForFunction(() => { const running = germanyTravelTimes.calculations.state.running; return running && running.background; }, null, { timeout: 60000, polling: 50 });
  const preparing = await pageState();
  await page.screenshot({ path: path.join(screenshotFolder, sizeName + "-18-preparing-views.jpg"), type: "jpeg", quality: 80 });
  check("saving a list starts preparing its other views in the background: one quiet line with a count and a pause button; the status line stays as it was", !unsaved.note && /^Preparing the other views of this list: \d+ of 16/.test(preparing.note) && preparing.button === "Pause" && /^(?:(?:From|To|By public transport from|By public transport to) 2 places, |(?:By p|P)ublic transport · tap)/.test(preparing.status) && preparing.finished === unsaved.finished,
    preparing.note + " [" + preparing.button + "] | " + preparing.status);
  // --- pause and resume ---
  await press(page, "#preparationButton", isPhone);
  await page.waitForTimeout(300);
  const paused = await pageState();
  await page.waitForTimeout(4000);
  const stillPaused = await pageState();
  await press(page, "#preparationButton", isPhone);
  await page.waitForFunction(() => { const running = germanyTravelTimes.calculations.state.running; return running && running.background; }, null, { timeout: 60000, polling: 50 });
  check("\"Pause\" stops the background work at once and \"Resume\" takes it up again", !paused.running && /is paused: \d+ of 16 ready/.test(paused.note) && paused.button === "Resume" && !stillPaused.running && stillPaused.background === paused.background, paused.note);
  // --- a hidden page does nothing in the background ---
  await page.evaluate(() => { Object.defineProperty(document, "hidden", { configurable: true, get: () => true }); document.dispatchEvent(new Event("visibilitychange")); });
  await page.waitForTimeout(300);
  const hidden = await pageState();
  await page.waitForTimeout(5000);
  const stillHidden = await pageState();
  await page.evaluate(() => { Object.defineProperty(document, "hidden", { configurable: true, get: () => false }); document.dispatchEvent(new Event("visibilitychange")); });
  await page.waitForFunction(() => { const running = germanyTravelTimes.calculations.state.running; return running && running.background; }, null, { timeout: 60000, polling: 50 });
  check("while the page is hidden nothing runs in the background; it goes on when the page is shown again (the hidden state is set by the check)", !hidden.running && !stillHidden.running && stillHidden.background === hidden.background);
  // --- giving way: the visitor needs a calculation while one runs in the background ---
  const gaveWay = [];
  const whileBackgroundRuns = async (label, action, waitsFor) => {
    await page.waitForFunction(() => { const running = germanyTravelTimes.calculations.state.running; return running && running.background && running.step === "search"; }, null, { timeout: 120000, polling: 20 });
    await page.waitForTimeout(400);                       // well inside the search, the step that cannot be cut short
    const before = await pageState(), from = Date.now();
    await action();
    await page.waitForFunction(() => { const running = germanyTravelTimes.calculations.state.running; return running && !running.background; }, null, { timeout: 60000, polling: 10 });
    const untilStarted = (Date.now() - from) / 1000;
    await complete();
    const after = await pageState();
    gaveWay.push({ label, secondsUntilTheVisitorsCalculationStarted: untilStarted, secondsUntilShown: (Date.now() - from) / 1000, waitedFor: after.gaveWay[0] ? after.gaveWay[0].waitedFor : "", calculations: after.finished - before.finished });
  };
  await whileBackgroundRuns("another kind of day (Sunday), its timetable not in memory", () => choose("kindOfDaySwitch", "sunday"));
  await whileBackgroundRuns("D-Ticket only", () => choose("ticketSwitch", "deutschlandticket"));
  record.gaveWay = gaveWay;
  const longestWait = Math.max(...gaveWay.map((entry) => entry.secondsUntilTheVisitorsCalculationStarted));
  check("a view the visitor switches to goes first: the background calculation is dropped and the visitor's own starts within 5 s", gaveWay.every((entry) => entry.calculations === 2) && longestWait < 5,
    gaveWay.map((entry) => entry.label + ": own calculation started after " + entry.secondsUntilTheVisitorsCalculationStarted.toFixed(2) + " s, shown after " + entry.secondsUntilShown.toFixed(1) + " s").join("; "));
  // the background takes its timetable up again: the status line must not speak of it
  const quietWhileLoading = await page.evaluate(() => new Promise((resolve) => { let quiet = true; const timer = setInterval(() => { const running = germanyTravelTimes.calculations.state.running;
    if (!/^(?:(?:From|To|By public transport from|By public transport to) 2 places, |(?:By p|P)ublic transport · tap)/.test(document.getElementById("statusLine").textContent) || document.body.dataset.busy === "yes") quiet = false;
    if (running && running.background) { clearInterval(timer); resolve(quiet); } }, 20); setTimeout(() => { clearInterval(timer); resolve(false); }, 60000); }));
  const resumedAfter = await pageState();
  check("afterwards the background work goes on by itself, and the status line stays quiet while it does", resumedAfter.running === "background" && /^Preparing/.test(resumedAfter.note) && /^(?:(?:From|To|By public transport from|By public transport to) 2 places, |(?:By p|P)ublic transport · tap)/.test(resumedAfter.status) && quietWhileLoading, resumedAfter.note + " | " + resumedAfter.status);
  // --- an edit of the list ends it; the edit itself is served at once ---
  await page.waitForFunction(() => { const running = germanyTravelTimes.calculations.state.running; return running && running.background && running.step === "search"; }, null, { timeout: 120000, polling: 20 });
  await page.waitForTimeout(400);
  const editStarted = Date.now();
  await setWeight(page, 0, "3");
  await page.waitForFunction(() => !germanyTravelTimes.preparation() && !germanyTravelTimes.calculations.state.running, null, { timeout: 10000, polling: 10 });
  record.secondsUntilAnEditStoppedTheBackground = (Date.now() - editStarted) / 1000;
  await complete();
  const edited = await pageState();
  await page.waitForTimeout(3000);
  const afterEdit = await pageState();
  check("changing the list stops the background work at once, and it stays stopped while the places are not a saved list", !edited.preparing && !afterEdit.running && afterEdit.background === edited.background && record.secondsUntilAnEditStoppedTheBackground < 1 && (await currentListText(page)) === "Load a list…",
    "stopped after " + record.secondsUntilAnEditStoppedTheBackground.toFixed(2) + " s; note: " + (afterEdit.note || "none"));
  await setWeight(page, 0, "1");
  await page.waitForTimeout(500);
  if (isPhone) { await complete(); const again = await pageState(); if (again.button === "Prepare them now") await press(page, "#preparationButton", isPhone); }
  // --- all 16 views ---
  if (!isPhone) {
    started = Date.now();
    await page.waitForFunction(() => germanyTravelTimes.viewsReady() === 16 && !germanyTravelTimes.calculations.state.running, null, { timeout: 900000, polling: 250 });
    record.secondsForTheRemainingViews = (Date.now() - started) / 1000;
    const allReady = await pageState();
    record.twoPlacesStored = allReady.stored; record.backgroundCalculations = allReady.background;
    check("all 16 views of the saved list get ready in the background and the line says so", /^All 16 views of this list are ready/.test(allReady.note) && !allReady.button && !allReady.failure, allReady.background + " background calculations in all; kept in the browser: " + allReady.stored.count + " files, " + (allReady.stored.bytes / 1e6).toFixed(1) + " MB");
    const switches = [];
    for (const [switchName, value] of [["kindOfDaySwitch", "friday"], ["directionSwitch", "to"], ["ticketSwitch", "all"], ["kindOfDaySwitch", "saturday"]]) {
      const from = Date.now();
      await choose(switchName, value);
      await complete(60000);
      switches.push((Date.now() - from) / 1000);
    }
    const afterSwitches = await pageState();
    record.secondsToSwitchToAPreparedView = switches;
    check("switching to a prepared view shows it without a calculation", afterSwitches.finished === allReady.finished && afterSwitches.counted === 2 && Math.max(...switches) < 5, switches.map((seconds) => seconds.toFixed(2) + " s").join(", "));
    await page.reload();
    await page.waitForFunction(() => globalThis.germanyTravelTimes, null, { timeout: 120000 });
    await complete();
    await page.waitForTimeout(1500);
    const afterReload = await pageState();
    check("after a reload the 16 views are still ready and nothing is calculated", afterReload.ready === 16 && afterReload.finished === 0 && afterReload.background === 0 && !afterReload.running && /^All 16 views/.test(afterReload.note), afterReload.note);
  }
  // --- how long the packing takes and what it needs, measured in this page on the ready-made "ESN East" file (not a check; figures for the notes) ---
  await page.waitForTimeout(3000);
  memory.reset();
  record.packing = await page.evaluate(async (fileName) => {
    const { encodeSums } = await import("./compact.js"), { decodeListFile } = await import("./listfile.js"), { settings } = await import("./settings.js");
    const bytes = await (await fetch("data/" + fileName)).arrayBuffer(), seconds = async (work) => { const from = performance.now(); const result = await work(); return [result, Number(((performance.now() - from) / 1000).toFixed(2))]; };
    const reader = await WebAssembly.compile(await (await fetch(germanyTravelTimes.manifest.prestored.reader.file)).arrayBuffer()), read = (slow) => decodeListFile(bytes, reader, germanyTravelTimes.tiles, germanyTravelTimes.tiles.mixedCount, slow);
    const [decoded, decodeSeconds] = await seconds(() => read(false)), [, decodeSecondsSmooth] = await seconds(() => read(true));
    const sums = Float32Array.from(decoded.sixteenths, (value) => value * decoded.weightSum / 16);
    const content = { tileCount: decoded.tileCount, sums, weightSum: decoded.weightSum, gaps: decoded.gaps, tolerance: settings.keptSumToleranceMinutes, toleranceShare: settings.keptSumToleranceShare, referenceCount: settings.keptSumReferenceCount, description: decoded.description };
    const [packed, encodeSeconds] = await seconds(() => encodeSums(content, false)), [, encodeSecondsSmooth] = await seconds(() => encodeSums(content, true));
    const [lossless, losslessSeconds] = await seconds(async () => new Uint8Array(await new Response(new Blob([sums]).stream().pipeThrough(new CompressionStream("deflate-raw"))).arrayBuffer()).length);
    return { file: fileName, readyMadeMegabytes: bytes.byteLength / 1e6, decodeSeconds, decodeSecondsSmooth, encodeSeconds, encodeSecondsSmooth, packedInThePageMegabytes: packed.length / 1e6, losslessMegabytes: lossless / 1e6, losslessSeconds };
  }, record.eastFile);
  record.packing.largestPageProcessMegabytes = memory.peak.largestPageProcessMegabytes;
  console.log("  note  packing (" + record.packing.file + "): " + JSON.stringify(record.packing));
  check("ready-made results and background: no script errors on the page", pageErrors.length === 0, pageErrors.slice(0, 3).join(" | "));
  await context.close();
}

// The quick check, for every publish: does the page start, calculate, colour the map, and answer each control once?
// It proves that things are wired together, not that the values are right in every case; that is the full check's work.
async function runQuick(sizeName, browser) {
  const isPhone = sizeName === "phone";
  const context = await browser.newContext(SIZES[sizeName]), page = await context.newPage();
  const pageErrors = [], readyMadeRequests = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("dialog", (dialog) => dialog.accept());
  page.on("request", (request) => { if (new URL(request.url()).pathname.includes("/data/prestored-")) readyMadeRequests.push(request.url()); });
  await context.route("https://photon.komoot.io/**", (route) => route.abort("connectionreset"));       // unreachable from the build machine anyway
  const complete = () => page.waitForFunction(() => germanyTravelTimes.isComplete() && !germanyTravelTimes.isCombining() && germanyTravelTimes.allValues(), null, { timeout: 120000, polling: 50 });
  const look = () => page.evaluate(() => ({ finished: germanyTravelTimes.calculations.state.finishedCount, status: document.getElementById("statusLine").textContent, legend: document.getElementById("legendTitle").textContent + " " + document.getElementById("legendNote").textContent,
    painted: germanyTravelTimes.paintedShare(), counted: germanyTravelTimes.countedPlaces(), withValue: germanyTravelTimes.allValues() ? germanyTravelTimes.allValues().reduce((count, value) => count + (value === value ? 1 : 0), 0) : 0, failure: germanyTravelTimes.calculations.state.failure }));
  const choose = async (switchName, value) => { await page.evaluate(([name, key]) => document.querySelector("#" + name + " button[data-value=" + key + "]").click(), [switchName, value]); await page.waitForTimeout(100); await complete(); };

  await page.goto(address);
  await page.waitForFunction(() => globalThis.germanyTravelTimes && document.querySelectorAll("#listSelect option").length > 1, null, { timeout: 120000 });
  await page.waitForTimeout(1500);
  // The start view holds all countries; Germany's own tiles are looked at from nearer, and the view is put back.
  const startView = await page.evaluate(() => { const map = germanyTravelTimes.map, view = { center: map.getCenter().toArray(), zoom: map.getZoom() }; map.jumpTo({ center: [10.2, 51.2], zoom: 5 }); return view; });
  await page.waitForTimeout(2500);
  const start = await page.evaluate(() => ({ painted: germanyTravelTimes.paintedShare(), direction: germanyTravelTimes.state.direction, legend: document.getElementById("legendNote").textContent, title: document.getElementById("legendTitle").textContent }));
  check("the page starts: tiles loaded and painted pale grey, \"from the places\" chosen", start.painted > 0.08 && start.direction === "from" && /Choose a place/.test(start.legend) && start.title === "Travel times by public transport", "painted share " + start.painted.toFixed(3));
  await page.evaluate((view) => germanyTravelTimes.map.jumpTo(view), startView);
  // --- one place: search, selection, calculation, coloured map, a known value ---
  const found = await searchAndPick(page, "Frankfurt Hauptbahnhof", isPhone);
  const frankfurtTile = await selectedTile(page), selectionName = await page.textContent("#selectionName");
  check("the search finds Frankfurt Hbf and the selection card names the tile", /Frankfurt \(Main\) Hauptbahnhof/.test(found.labels[0]) && frankfurtTile >= 0 && selectionName.length > 3, found.source + ": " + found.labels[0] + " | " + selectionName);
  await press(page, "#addPlaceButton", isPhone);
  await complete();
  const one = await look(), oberurselTile = await page.evaluate((point) => germanyTravelTimes.tileAt(point.latitude, point.longitude), OBERURSEL);
  const toOberursel = await page.evaluate((tile) => germanyTravelTimes.valueOfTile(tile), oberurselTile);
  check("one place is calculated and the map is coloured; from Frankfurt Hbf to the Oberursel tile is plausible (22-50 min)", one.finished === 1 && one.counted === 1 && one.painted > 0.5 && one.withValue > 400000 && !one.failure && /^(?:(?:From|By public transport from) 1 place, Mon–Thu|(?:By p|P)ublic transport · tap)/.test(one.status) && toOberursel >= 22 && toOberursel <= 50,
    one.status + "; " + one.withValue + " tiles with a value; Oberursel " + toOberursel.toFixed(0) + " min");
  // --- every switch once ---
  const fromDigest = await valuesDigest(page);
  await openPanel(page, isPhone, true);
  await choose("directionSwitch", "to");
  const to = await look(), toDigest = await valuesDigest(page);
  check("the direction switch: \"to the place\" is one new calculation with other values", to.finished === 2 && toDigest !== fromDigest && /^To 1 place,/.test(to.status), to.status);
  await choose("kindOfDaySwitch", "friday");
  const friday = await look(), fridayDigest = await valuesDigest(page);
  check("the kind-of-day switch: Friday is one new calculation with other values", friday.finished === 3 && fridayDigest !== toDigest && /Friday/.test(friday.status), friday.status);
  await choose("ticketSwitch", "deutschlandticket");
  const ticket = await look(), ticketValue = await page.evaluate((tile) => germanyTravelTimes.valueOfTile(tile), oberurselTile);
  check("the ticket switch: \"D-Ticket only\" is one new calculation; legend and status line say so", ticket.finished === 4 && /D\u2011Ticket only/.test(ticket.status) && /D\u2011Ticket only/.test(ticket.legend) && (await valuesDigest(page)) !== fridayDigest, ticket.status);
  await page.evaluate(() => { const chip = [...document.querySelectorAll("#daypartBar .chip")].find((button) => button.textContent === "Night"); chip.scrollIntoView(); chip.click(); });
  await page.waitForTimeout(500);
  const nightValue = await page.evaluate((tile) => germanyTravelTimes.valueOfTile(tile), oberurselTile);
  await page.evaluate(() => [...document.querySelectorAll("#daypartBar .chip")].find((button) => button.textContent === "Overall").click());
  check("a daypart changes the values without a calculation", nightValue !== ticketValue && (await look()).finished === 4, ticketValue.toFixed(1) + " -> " + nightValue.toFixed(1) + " min");
  const filtered = await page.evaluate(async () => {
    const slider = document.getElementById("filterSlider"), last = Number(slider.max);
    const set = async (position) => { slider.value = String(position); slider.dispatchEvent(new Event("input", { bubbles: true })); slider.dispatchEvent(new Event("change", { bubbles: true })); await new Promise((resolve) => setTimeout(resolve, 500)); };
    await set(Number(slider.min));
    const result = { disabled: slider.disabled, legend: document.getElementById("legendNote").textContent, filterMinutes: germanyTravelTimes.state.filterMinutes, valueText: document.getElementById("filterValue").textContent };
    await set(last);
    result.backLegend = document.getElementById("legendNote").textContent;
    return result;
  });
  check("the filter slider: at its first stop the legend names the time, at its last everything passes again", !filtered.disabled && filtered.filterMinutes > 0 && /Within/.test(filtered.legend) && !/Within/.test(filtered.backLegend), filtered.valueText);
  await openPanel(page, isPhone, false);
  // --- a tile on the map: tooltip on a laptop, a tap on a phone ---
  await page.evaluate(() => { const close = document.getElementById("selectionClose"); if (close && !document.getElementById("selectionCard").hidden) close.click(); });
  await page.evaluate(({ latitude, longitude }) => germanyTravelTimes.map.jumpTo({ center: [longitude, latitude], zoom: 11 }), OBERURSEL);
  await page.waitForTimeout(1200);
  const spot = await page.evaluate(({ latitude, longitude }) => { const point = germanyTravelTimes.map.project([longitude, latitude]), box = document.getElementById("map").getBoundingClientRect(); return { x: box.left + point.x, y: box.top + point.y }; }, OBERURSEL);
  if (isPhone) await page.touchscreen.tap(spot.x, spot.y);
  else {
    await page.mouse.move(spot.x - 3, spot.y - 3); await page.mouse.move(spot.x, spot.y); await page.waitForTimeout(300);
    check("pointing at a tile shows its travel time", await page.evaluate(() => !document.getElementById("tooltip").hidden && /min|h /.test(document.getElementById("tooltip").textContent)), (await page.textContent("#tooltip")).slice(0, 80));
    await page.mouse.click(spot.x, spot.y);
  }
  await page.waitForSelector("#selectionCard:not([hidden])", { timeout: 10000 });
  const card = await page.evaluate(() => document.getElementById("selectionCard").textContent.replace(/\s+/g, " ").trim());
  check("a tap on the map selects the tile under it and the card shows its travel time", (await selectedTile(page)) === oberurselTile && /min|h /.test(card), card.slice(0, 110));
  await page.evaluate(() => document.getElementById("selectionClose").click());
  // --- a ready-made list ---
  await openPanel(page, isPhone, true);
  const before = await look(), listStarted = Date.now();
  await chooseList(page, "ESN East");
  await page.waitForFunction(() => germanyTravelTimes.countedPlaces() === 8 && germanyTravelTimes.isComplete() && !germanyTravelTimes.isCombining(), null, { timeout: 120000, polling: 50 });
  const list = await look();
  // A site that went out before its ready-made results (TECHNICAL-NOTES 14.6) calculates the list and says so.
  if (!await page.evaluate(() => Boolean(germanyTravelTimes.manifest.prestored)))
    check("without ready-made results on the site a prestored list is calculated", list.finished > before.finished && list.counted === 8 && readyMadeRequests.length === 0 && list.painted > 0.08 && list.withValue > 400000,
      ((Date.now() - listStarted) / 1000).toFixed(1) + " s; " + list.status);
  else check("a prestored list is coloured from its ready-made result: one download and no calculation", list.finished === before.finished && list.counted === 8 && readyMadeRequests.length === 1 && list.painted > 0.08 && list.withValue > 400000 && /^(From|To) 8 places, /.test(list.status),
    ((Date.now() - listStarted) / 1000).toFixed(1) + " s; " + list.status);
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
  // the ready-made results of the prestored lists
  const prestored = manifest.prestored || { lists: {} }, readyMadeFiles = Object.values(prestored.lists).flatMap((list) => Object.values(list.files)), readyMadeBytes = readyMadeFiles.reduce((sum, file) => sum + file.bytes, 0);
  const prestoredLists = JSON.parse(fs.readFileSync(path.join(siteFolder, "lists.json"), "utf8")).lists;
  results.readyMade = { files: readyMadeFiles.length, megabytes: Number((readyMadeBytes / 1e6).toFixed(1)), largestMegabytes: Number((Math.max(0, ...readyMadeFiles.map((file) => file.bytes)) / 1e6).toFixed(2)), smallestMegabytes: Number((Math.min(...readyMadeFiles.map((file) => file.bytes)) / 1e6).toFixed(2)) };
  if (!manifest.prestored) console.log("  --      no ready-made results on this site: their checks are left out");
  else check("ready-made results: every prestored list has all 16 views (2 directions, 4 kinds of day, 2 ticket settings) under names with a content hash; together at most 600 MB",
    Object.keys(prestored.lists).length === prestoredLists.length && Object.values(prestored.lists).every((list) => Object.keys(list.files).length === 16) && readyMadeFiles.every((file) => /prestored-[0-9a-f]{16}-(from|to)-[a-z]+-[a-z]+\.[0-9a-f]{10}\.bin$/.test(file.file) && fs.statSync(path.join(siteFolder, file.file)).size === file.bytes) && readyMadeBytes <= 600e6,
    readyMadeFiles.length + " files, " + results.readyMade.megabytes + " MB, " + results.readyMade.smallestMegabytes + " to " + results.readyMade.largestMegabytes + " MB each");
  let storageRule = "";
  try { storageRule = execSync("node " + JSON.stringify(path.join(__dirname, "storage_rule.mjs")), { encoding: "utf8" }); } catch (error) { storageRule = String(error.stdout || error); }
  check("a full result store never pushes out a result the visitor has looked at for a view prepared in the background (checks/site/storage_rule.mjs)", /^PASSED/m.test(storageRule) && !/FAILED/.test(storageRule), storageRule.trim().split("\n").pop());
  const legal = fs.readFileSync(path.join(siteFolder, "legal-notice.html"), "utf8"), privacy = fs.readFileSync(path.join(siteFolder, "privacy.html"), "utf8");
  check("legal notice page exists and is marked as a placeholder", /PLACEHOLDER/.test(legal));
  check("privacy page exists, is marked as a placeholder and names GitHub Pages, the map service and the search service", /PLACEHOLDER/.test(privacy) && /GitHub Pages/.test(privacy) && /OpenFreeMap/.test(privacy) && /Photon/.test(privacy));
  const pageSources = ["index.html", "main.js", "worker.js", "mapview.js", "search.js", "style.css"].map((file) => fs.readFileSync(path.join(siteFolder, file), "utf8")).join("\n");
  check("no code is loaded from other servers at run time", !/<script[^>]+src="https?:/.test(pageSources) && !/cdn\.jsdelivr|unpkg|googleapis/.test(pageSources));
}

// View first: with the map zoomed in, a calculation sends the tiles in view ahead and the page paints them before the
// rest of the map is worked out. The check makes the worker wait between the two, so that the state in between can be
// looked at and used: moving the map, a daypart, the filter.
async function runViewFirst(sizeName, browser) {
  const isPhone = sizeName === "phone";
  const context = await browser.newContext(SIZES[sizeName]), page = await context.newPage();
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("dialog", (dialog) => dialog.accept());
  await context.route("https://photon.komoot.io/**", (route) => route.abort("connectionreset"));
  await page.goto(address);
  await page.waitForFunction(() => globalThis.germanyTravelTimes && document.querySelectorAll("#listSelect option").length > 1, null, { timeout: 120000 });
  await page.evaluate(() => germanyTravelTimes.calculations.setPauseBeforeTheRest(180000));
  await searchAndPick(page, "Frankfurt Hauptbahnhof", isPhone);
  // Zoomed as by the visitor: the page then leaves the map where it is when the place is added.
  await page.evaluate(() => germanyTravelTimes.map.jumpTo({ zoom: 11 }, { originalEvent: {} }));
  await page.waitForTimeout(800);
  const placeTile = await selectedTile(page), added = Date.now();
  await press(page, "#addPlaceButton", isPhone);
  await page.waitForFunction(() => germanyTravelTimes.tilesAhead() > 0, null, { timeout: 120000, polling: 20 });
  const aheadSeconds = (Date.now() - added) / 1000;
  await page.waitForTimeout(700);
  const state = () => page.evaluate((tile) => { const values = germanyTravelTimes.allValues(); return { ahead: germanyTravelTimes.tilesAhead(), notYet: germanyTravelTimes.tilesNotYet(), all: germanyTravelTimes.tiles.count, large: germanyTravelTimes.manifest.tiles.count, finished: germanyTravelTimes.calculations.state.finishedCount,
    running: Boolean(germanyTravelTimes.calculations.state.running), painted: germanyTravelTimes.paintedShare(), value: values ? values[tile] : null, drawn: germanyTravelTimes.drawn().count, legend: document.getElementById("legendNote").textContent, status: document.getElementById("statusLine").textContent,
    largestShare: germanyTravelTimes.settings.viewFirstLargestShareOfTiles }; }, placeTile);
  const partial = await state();
  const aheadValues = await page.evaluate(() => { const values = germanyTravelTimes.allValues(), found = {}; for (const tile of germanyTravelTimes.tilesInViewFirst()) found[tile] = values[tile] === values[tile] ? values[tile] : -1; return found; });
  check("view first: zoomed in, the tiles in view have their values before the calculation has ended; they are a small share of all tiles, and every other tile is still marked as not calculated", partial.ahead > 100 && partial.ahead < partial.largestShare * partial.all && partial.notYet === partial.all - partial.ahead && partial.finished === 0 && partial.running && partial.value >= 0 && partial.value < 30 && partial.painted > 0.3,
    partial.ahead + " of " + partial.all + " tiles after " + aheadSeconds.toFixed(1) + " s; the place's own tile " + (partial.value === null ? "none" : partial.value.toFixed(1)) + " min; status: " + partial.status);
  // The map is moved away, zoomed out and brought back while only the first tiles are in.
  await page.evaluate(() => germanyTravelTimes.map.jumpTo({ center: [13.4, 52.52], zoom: 11 }));
  await page.waitForTimeout(700);
  const away = await state(), berlinValue = await page.evaluate(() => germanyTravelTimes.allValues()[germanyTravelTimes.tileAt(52.52, 13.4)]);
  await page.evaluate(() => germanyTravelTimes.map.jumpTo({ center: [8.66, 50.11], zoom: 7 }));
  await page.waitForTimeout(700);
  const out = await state();
  await page.evaluate(() => germanyTravelTimes.map.jumpTo({ center: [8.66, 50.11], zoom: 11 }));
  await page.waitForTimeout(700);
  const back = await state();
  check("view first: moving the map away, zooming out and coming back while the rest is still being calculated paints the map each time (pale grey where nothing is known yet) and keeps the values", away.drawn > 100 && away.painted > 0.3 && berlinValue !== berlinValue && out.drawn > 10000 && out.painted > 0.3 && back.value === partial.value && back.ahead === partial.ahead && back.finished === 0 && back.running,
    "away: " + away.drawn + " tiles drawn; zoomed out: " + out.drawn + "; back: " + back.ahead + " tiles with values");
  // A daypart and the filter while only the first tiles are in.
  await openPanel(page, isPhone, true);
  await page.evaluate(() => { const chip = [...document.querySelectorAll("#daypartBar .chip")].find((button) => button.textContent === "Night"); chip.scrollIntoView(); chip.click(); });
  await page.waitForTimeout(500);
  const night = await state(), nightNear = await page.evaluate((tile) => germanyTravelTimes.allValues()[tile], Number(Object.keys(aheadValues).find((tile) => aheadValues[tile] > 20)));
  await page.evaluate(() => [...document.querySelectorAll("#daypartBar .chip")].find((button) => button.textContent === "Overall").click());
  await page.waitForTimeout(500);
  const filtered = await page.evaluate(async () => {
    const slider = document.getElementById("filterSlider"), last = Number(slider.max);
    const set = async (position) => { slider.value = String(position); slider.dispatchEvent(new Event("input", { bubbles: true })); await new Promise((resolve) => setTimeout(resolve, 400)); };
    await set(Number(slider.min));
    const result = { disabled: slider.disabled, legend: document.getElementById("legendNote").textContent, painted: germanyTravelTimes.paintedShare() };
    await set(last);
    return result;
  });
  const afterControls = await state(), nearTile = Number(Object.keys(aheadValues).find((tile) => aheadValues[tile] > 20));
  check("view first: a daypart and the filter work on the tiles that are in, without a calculation ending in between", night.ahead === partial.ahead && nightNear !== aheadValues[nearTile] && !filtered.disabled && /Within/.test(filtered.legend) && filtered.painted > 0.3 && afterControls.finished === 0 && afterControls.value === partial.value,
    "a tile in view: " + aheadValues[nearTile].toFixed(1) + " min overall, " + nightNear.toFixed(1) + " min at night; filter: " + filtered.legend.slice(0, 40));
  await openPanel(page, isPhone, false);
  await page.evaluate(() => germanyTravelTimes.calculations.setPauseBeforeTheRest(0));
  await page.waitForFunction(() => germanyTravelTimes.isComplete() && !germanyTravelTimes.isCombining(), null, { timeout: 120000, polling: 50 });
  const whole = await state();
  const largestDifference = await page.evaluate((known) => { const values = germanyTravelTimes.allValues(); let largest = 0; for (const [tile, value] of Object.entries(known)) { const now = values[tile] === values[tile] ? values[tile] : -1; largest = Math.max(largest, Math.abs(now - value)); } return largest; }, aheadValues);
  const done = await page.evaluate(() => germanyTravelTimes.calculations.state.finished[0]);
  check("view first: when the calculation has ended every tile has its value, and the tiles shown ahead have exactly the values they were shown with", whole.finished === 1 && whole.ahead === 0 && whole.notYet === 0 && largestDifference === 0 && done.firstTileCount === partial.ahead && done.stageCount === 3,      // the tiles in view and two previews of the rest, resolutions 7 and 8
    "largest difference " + largestDifference + " min over " + Object.keys(aheadValues).length + " tiles; the tiles in view were ready " + done.firstSeconds.toFixed(2) + " s into the calculation (search " + done.searchSeconds.toFixed(2) + " s)");
  // Zoomed out to the whole country: a coarse preview of the whole map comes first (one tile in seven, each standing for
  // its hexagon), then every tile's own value. First the same calculation without the preview, for the comparison.
  await page.evaluate(() => { germanyTravelTimes.settings.coarseFirstResolution = 0; germanyTravelTimes.map.jumpTo({ center: [10.4, 51.2], zoom: 5.3 }); });
  await page.waitForTimeout(600);
  await openPanel(page, isPhone, true);
  await page.evaluate(() => document.querySelector("#directionSwitch button[data-value=to]").click());
  await page.waitForFunction(() => germanyTravelTimes.calculations.state.finishedCount === 2 && germanyTravelTimes.isComplete() && !germanyTravelTimes.isCombining(), null, { timeout: 120000, polling: 50 });
  const withoutPreview = await page.evaluate(() => germanyTravelTimes.calculations.state.finished[0]), digestWithout = await valuesDigest(page), valuesWithout = await valuesOf(page);
  await page.evaluate(async () => { await germanyTravelTimes.store.clear(); await new Promise((resolve) => setTimeout(resolve, 300)); await germanyTravelTimes.store.clear(); });
  // The pause goes along with the order to calculate, so it is set in the moment the page names its calculations: later is sometimes too late.
  await page.addInitScript(() => { let named; Object.defineProperty(globalThis, "germanyTravelTimes", { configurable: true, get: () => named, set: (value) => { named = value; if (value && value.calculations) value.calculations.setPauseBeforeTheRest(180000); } }); });
  await page.reload();
  await page.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.calculations, null, { timeout: 120000 });
  await page.evaluate(() => { germanyTravelTimes.map.jumpTo({ center: [10.4, 51.2], zoom: 5.3 }); });
  await page.waitForFunction(() => germanyTravelTimes.tilesAhead() > 0, null, { timeout: 120000, polling: 20 });
  await page.waitForTimeout(700);
  const preview = await state(), previewValues = await valuesOf(page);
  const previewAgainstFinal = compareValues(valuesWithout, previewValues);
  await page.evaluate(() => germanyTravelTimes.calculations.setPauseBeforeTheRest(0));
  await page.waitForFunction(() => germanyTravelTimes.isComplete() && !germanyTravelTimes.isCombining(), null, { timeout: 120000, polling: 50 });
  const withPreview = await page.evaluate(() => germanyTravelTimes.calculations.state.finished[0]), digestWith = await valuesDigest(page);
  check("coarse first: with the whole country in view, the whole map is painted from one large tile in seven before the calculation has ended, and most tiles already have their final colour step",
    preview.ahead === preview.all && preview.notYet === 0 && preview.finished === 0 && preview.running && preview.painted > 0.08 && withPreview.firstTileCount > preview.large / 9 && withPreview.firstTileCount < preview.large / 5 && previewAgainstFinal.sameStep > 0.75,
    withPreview.firstTileCount + " of " + preview.all + " tiles ready " + withPreview.firstSeconds.toFixed(2) + " s into the calculation (search " + withPreview.searchSeconds.toFixed(2) + " s, whole tile step " + withPreview.tilesSeconds.toFixed(2) + " s); preview against final: " + (100 * previewAgainstFinal.sameStep).toFixed(1) + "% of the tiles in the same colour step");
  check("coarse first: the finished result is exactly the one calculated without a preview, tile by tile", digestWith === digestWithout && withoutPreview.stageCount === 0 && withPreview.stageCount === 2 && withPreview.direction === "to",
    digestWith + " and " + digestWithout + "; tile step without the preview " + withoutPreview.tilesSeconds.toFixed(2) + " s");
  check("view first: no script errors on the page", pageErrors.length === 0, pageErrors.slice(0, 3).join(" | "));
  await context.close();
}

// Direct links to the ready-made lists: the address names the list and the view; opening it shows that list from its
// ready-made file with no calculation, also on a first visit.
async function runLinks(sizeName, browser) {
  const isPhone = sizeName === "phone";
  const context = await browser.newContext(Object.assign({}, SIZES[sizeName], { permissions: ["clipboard-read", "clipboard-write"] })), page = await context.newPage();
  const pageErrors = [], dialogs = [];
  let answer = true;
  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("dialog", (dialog) => { dialogs.push(dialog.message()); return answer ? dialog.accept() : dialog.dismiss(); });
  await context.route("https://photon.komoot.io/**", (route) => route.abort("connectionreset"));
  const loaded = () => page.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.calculations && document.querySelectorAll("#listSelect option").length > 1, null, { timeout: 120000 });
  const settled = async () => { await loaded(); await page.waitForFunction(() => !germanyTravelTimes.state.places.length || (germanyTravelTimes.isComplete() && !germanyTravelTimes.isCombining()), null, { timeout: hasFiles ? 120000 : 600000, polling: 50 }); };
  // On a site without ready-made results the lists are calculated: that takes longer, and is then no fault.
  const hasFiles = Boolean(JSON.parse(fs.readFileSync(path.join(siteFolder, "manifest.json"), "utf8")).prestored), fits = (calculations) => calculations === 0 || !hasFiles;
  const openFresh = async (fragment) => { await page.goto("about:blank"); await page.goto(address + fragment); };
  const look = () => page.evaluate(() => ({ places: germanyTravelTimes.state.places.length, direction: germanyTravelTimes.state.direction, kindOfDay: germanyTravelTimes.state.kindOfDay, ticketMode: germanyTravelTimes.state.ticketMode,
    daypart: germanyTravelTimes.state.activeDaypart, calculations: germanyTravelTimes.calculations.state.finishedCount, values: Boolean(germanyTravelTimes.allValues()), hash: location.hash, chosen: document.querySelector("#listSelect").selectedOptions[0].textContent,
    linkHidden: document.querySelector("#listLink").hidden, note: document.querySelector("#finderNote").hidden ? "" : document.querySelector("#finderNote").textContent }));

  // A first visit with a link that names the list and a view.
  const started = Date.now(), fragment = "#list=esn-east&direction=to&day=saturday&daypart=evening";
  await openFresh(fragment); await settled();
  const opened = await look();
  check("link: an address that names a ready-made list opens it on a first visit, with the view it names and without a calculation",
    opened.places === 8 && opened.direction === "to" && opened.kindOfDay === "saturday" && opened.ticketMode === "all" && opened.daypart === 2 && fits(opened.calculations) && opened.values && opened.chosen.startsWith("ESN East") && opened.hash === fragment,
    JSON.stringify(opened) + "; " + ((Date.now() - started) / 1000).toFixed(1) + " s from opening the address to the picture");
  if (!hasFiles) await page.waitForFunction(() => germanyTravelTimes.allKept(), null, { timeout: 120000 });      // then the kept result is there for the reload
  await page.reload(); await settled();
  const reloaded = await look();
  check("link: after a reload the list, the view and the address are the same", reloaded.places === 8 && reloaded.hash === fragment && reloaded.direction === "to" && reloaded.daypart === 2 && reloaded.calculations === 0, JSON.stringify(reloaded));

  // The copy control, and the address following the view.
  await openPanel(page, isPhone, true);
  await press(page, "#listLink", isPhone);
  await page.waitForTimeout(300);
  const copied = await page.evaluate(async () => ({ text: await navigator.clipboard.readText(), button: document.querySelector("#listLink").textContent, own: germanyTravelTimes.linkToShownList() }));
  check("link: \"Copy link\" puts the link to the shown list and view on the clipboard and says so", copied.text === address + fragment && copied.text === copied.own && copied.button === "Link copied", JSON.stringify(copied));
  await page.evaluate(() => document.querySelector("#directionSwitch button[data-value=from]").click());
  await settled();
  const switched = await look();
  check("link: the address follows the view while the list is loaded unchanged", switched.hash === "#list=esn-east&day=saturday&daypart=evening" && !switched.linkHidden, switched.hash);

  // An edit: the address no longer claims to be that list, and the copy control goes.
  await page.evaluate(() => document.querySelector("#placesList button[title=Remove]").click());
  await page.waitForFunction(() => germanyTravelTimes.state.places.length === 7, null, { timeout: 20000 });
  const edited = await look();
  check("link: once the list is edited the address drops the list's name and \"Copy link\" is gone", edited.places === 7 && edited.hash === "" && edited.linkHidden, JSON.stringify({ places: edited.places, hash: edited.hash, linkHidden: edited.linkHidden }));

  // Own places in no list: the link asks before it replaces them, and a "no" keeps them.
  answer = false; dialogs.length = 0;
  await openFresh("#list=esn-north"); await loaded();
  const refused = await look();
  check("link: a visitor with own places that are in no list is asked before a link replaces them; after \"Cancel\" the places stay and the address drops the name", dialogs.length === 1 && refused.places === 7 && refused.hash === "", dialogs.join(" | ") + " -> " + refused.places + " places, address part \"" + refused.hash + "\"");
  answer = true;
  await page.evaluate(() => { location.hash = "#list=esn-germany"; });
  await page.waitForFunction(() => germanyTravelTimes.state.places.length === 49, null, { timeout: 20000 });
  if (hasFiles) await settled();       // without files 47 places would be calculated: many minutes
  const pasted = await look();
  check("link: a link put into the open page's address opens that list (short name esn-germany), in the standard view where the link names none", pasted.places === 49 && pasted.direction === "from" && pasted.kindOfDay === "weekday" && pasted.daypart === -1 && pasted.hash === "#list=esn-germany", JSON.stringify({ places: pasted.places, hash: pasted.hash, chosen: pasted.chosen, dialogs: dialogs.length }));

  // An unknown name: the page as it was, with a note.
  await openFresh("#list=no-such-list"); await (hasFiles ? settled() : loaded());
  const unknown = await look();
  check("link: an unknown list name leaves the page as it was and says so in a note", unknown.places === 49 && /does not have/.test(unknown.note) && unknown.hash === "#list=esn-germany", unknown.note + " (address part now \"" + unknown.hash + "\")");
  // "trials" in the address shows the trials of settings.js, if any runs, and changes nothing by itself; the parts of earlier trials are ignored and taken out
  // of the address, while the list part still opens the list. (The mechanism itself: runTileSets, with a made-up trial.)
  const trialLook = () => page.evaluate(() => ({ shown: !document.querySelector("#trialSection").hidden, isRunning: document.querySelectorAll("#trialSwitches [data-trial]").length > 0, strength: germanyTravelTimes.map.getPaintProperty("hexagon-fill", "raster-opacity"), hash: location.hash, link: germanyTravelTimes.linkToShownList(), places: germanyTravelTimes.state.places.length, set: germanyTravelTimes.tiles.tileSet, calculations: germanyTravelTimes.calculations.state.finishedCount }));
  const withoutTrials = await trialLook();
  await openFresh("#list=esn-east&trials=1&tiles=fine&strength=75&lines=dark"); await settled();
  const withTrials = await trialLook();
  await openFresh("#list=esn-east&tiles=today"); await settled();
  const afterTrials = await trialLook();
  check("trials: \"trials\" in the address shows the section only while a trial runs, the parts of earlier trials (tiles, strength, lines) open the normal page, and the list part still opens the list from its file",
    !withoutTrials.shown && withTrials.shown === withTrials.isRunning && withTrials.strength === 0.68 && withTrials.set === "mixed" && withTrials.places === 8 && fits(withTrials.calculations) && withTrials.hash === "#list=esn-east&trials=1" && withTrials.link === address + "#list=esn-east"
      && !afterTrials.shown && afterTrials.set === "mixed" && afterTrials.places === 8 && afterTrials.hash === "#list=esn-east",
    JSON.stringify({ withoutTrials, withTrials, afterTrials }));
  check("link: no script errors on the page", pageErrors.length === 0, pageErrors.join(" | "));
  await context.close();
}

// The tile sets and the trials mechanism.
//  - The page's own (mixed) tiles are exactly those of data/walking/germany-mixed, which walking/make_mixed_tiles.py writes
//    straight from the walking tables and for which the ready-made list results are calculated.
//  - A place is calculated on a fine tile; tooltip and outline fit it.
//  - A device that reports little memory, and one that closed the page under the mixed tiles, get the coarse tiles: the
//    ready-made lists open from the same files without a calculation, with the values the mixed set has on those tiles.
//  - What a visitor's browser kept before the fine tiles came is read.
//  - A made-up trial, put into settings.js on its way to the page, works from the address.
function nativeMixedTiles() {
  const folder = path.join(repository, "data", "walking", "germany-mixed");
  if (!fs.existsSync(path.join(folder, "summary.json"))) return null;
  const hashes = Object.fromEntries(["h3_high", "h3_low", "latitude_e7", "longitude_e7", "access_stations", "access_seconds", "lengths"].map((name) => [name, require("node:crypto").createHash("sha256")]));
  let count = 0;
  for (const part of JSON.parse(fs.readFileSync(path.join(folder, "summary.json"))).parts) {
    const bytes = fs.readFileSync(path.join(folder, part.file)), view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    for (let entry = 0; entry < view.getUint32(12, true); entry++) {
      const at = 64 + 40 * entry, name = bytes.subarray(at, at + 24).toString("latin1").replace(/\0+$/, ""), offset = view.getUint32(at + 32, true), length = view.getUint32(at + 28, true);
      if (name === "access_offsets") { const offsets = new Uint32Array(bytes.buffer.slice(bytes.byteOffset + offset, bytes.byteOffset + offset + 4 * length)), lengths = new Uint32Array(length - 1); for (let tile = 0; tile + 1 < length; tile++) lengths[tile] = offsets[tile + 1] - offsets[tile]; hashes.lengths.update(Buffer.from(lengths.buffer)); count += length - 1; }
      else if (hashes[name]) hashes[name].update(bytes.subarray(offset, offset + length * (name === "access_seconds" ? 2 : 4)));
    }
  }
  return { count, hashes: Object.fromEntries(Object.entries(hashes).map(([name, hash]) => [name, hash.digest("hex")])) };
}
const MADE_UP_TRIAL = '{ key: "sample", label: "A made-up trial of the check", options: [{ key: "one", label: "One" }, { key: "two", label: "Two" }], default: "one" }';
async function runTileSets(sizeName, browser) {
  const isPhone = sizeName === "phone";
  const pageErrors = [];
  // reports: what navigator.deviceMemory says (0: as the browser has it); withTrial: settings.js reaches the page with a made-up trial.
  const newPage = async ({ reports = 0, withTrial = false } = {}) => {
    const context = await browser.newContext(SIZES[sizeName]), page = await context.newPage();
    page.on("pageerror", (error) => pageErrors.push(error.message));
    page.on("dialog", (dialog) => dialog.accept());
    await context.route("https://photon.komoot.io/**", (route) => route.abort("connectionreset"));
    if (reports) await context.addInitScript((gigabytes) => Object.defineProperty(Navigator.prototype, "deviceMemory", { get: () => gigabytes }), reports);
    if (withTrial) await context.route("**/settings.js*", async (route) => { const response = await route.fetch(), text = await response.text(); await route.fulfill({ response, body: text.replace("export const TRIALS = [", "export const TRIALS = [" + MADE_UP_TRIAL + ", ") }); });
    page.bytesOfFineTiles = 0;
    page.on("response", (response) => { if (response.url().includes("/data/trial-tiles-")) page.bytesOfFineTiles += Number(response.headers()["content-length"] || 0); });
    return { context, page };
  };
  const open = async (page, fragment) => { await page.goto("about:blank"); await page.goto(address + fragment); await page.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.calculations && document.querySelectorAll("#listSelect option").length > 1, null, { timeout: 300000 }); };
  const complete = (page) => page.waitForFunction(() => germanyTravelTimes.state.places.length && germanyTravelTimes.isComplete() && !germanyTravelTimes.isCombining(), null, { timeout: 600000, polling: 100 });
  const look = (page) => page.evaluate(() => { const place = germanyTravelTimes.state.places[0], values = germanyTravelTimes.allValues(), tiles = germanyTravelTimes.tiles;
    return { set: tiles.tileSet, tiles: tiles.count, coarse: germanyTravelTimes.manifest.tiles.count, hash: location.hash, trialsShown: !document.querySelector("#trialSection").hidden,
      note: document.querySelector("#coarseNote").hidden ? "" : document.querySelector("#coarseText").textContent, values: values ? values.length : 0, calculations: germanyTravelTimes.calculations.state.finishedCount, places: germanyTravelTimes.state.places.length,
      placeResolution: place ? globalThis.h3.getResolution(place.identifierText) : 0, placeValue: place && values ? values[place.tile] : -1, placeIdentifier: place ? place.identifierText : "", ownLists: germanyTravelTimes.state.ownLists.map((list) => list.name + ":" + list.places.length).join(",") }; });
  const addPlace = (page, latitude, longitude, name) => page.evaluate(([placeLatitude, placeLongitude, placeName]) => { const tile = germanyTravelTimes.tileAtPoint(placeLatitude, placeLongitude);
    germanyTravelTimes.state.selection = { tile, name: placeName, named: true }; document.getElementById("selectionCard").hidden = false; document.getElementById("addPlaceButton").disabled = false; document.getElementById("addPlaceButton").click(); }, [latitude, longitude, name]);
  // The values at the middles of some coarse tiles spread over the country (every 997th), which both tile sets have a tile at.
  const sample = (page) => page.evaluate(() => { const tiles = germanyTravelTimes.tiles, values = germanyTravelTimes.allValues(), found = [];
    for (let tile = 0; tile < tiles.count; tile++) { const isFine = ((tiles.high[tile] >>> 20) & 0xF) === 9; if (isFine && ((tiles.low[tile] >>> 18) & 7) !== 0) continue; found.push(tile); }
    const picked = []; for (let index = 0; index < found.length; index += 997) picked.push(Math.round(values[found[index]] * 1000) / 1000); return { coarseTilesFound: found.length, picked }; });

  // 1. The page's own tiles.
  const own = await newPage(), page = own.page;
  await open(page, "");
  const opened = await look(page), native = nativeMixedTiles();
  const ofPage = await page.evaluate(async () => { const tiles = germanyTravelTimes.tiles, lengths = new Uint32Array(tiles.count); for (let tile = 0; tile < tiles.count; tile++) lengths[tile] = tiles.accessOffsets[tile + 1] - tiles.accessOffsets[tile];
    const hex = async (array) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new Uint8Array(array.buffer, array.byteOffset, array.byteLength)))].map((byte) => byte.toString(16).padStart(2, "0")).join("");
    return { count: tiles.count, hashes: { h3_high: await hex(tiles.high), h3_low: await hex(tiles.low), latitude_e7: await hex(tiles.latitudeE7), longitude_e7: await hex(tiles.longitudeE7), access_stations: await hex(tiles.accessStations), access_seconds: await hex(tiles.accessSeconds), lengths: await hex(lengths) } }; });
  check("tile sets: the page's own tiles are the mixed set (coarse tiles, fine where people live), and no trial section shows", opened.set === "mixed" && opened.tiles > 2.5 * opened.coarse && !opened.trialsShown && !opened.note && page.bytesOfFineTiles > 20e6,
    opened.tiles + " tiles (" + (opened.tiles / opened.coarse).toFixed(2) + " times the coarse tiles), " + (page.bytesOfFineTiles / 1e6).toFixed(1) + " MB of fine tile files");
  if (native) check("tile sets: the page's tiles are exactly the mixed set built from the walking tables (order, ids, points, walks to stations), for which the ready-made results are calculated",
    native.count === ofPage.count && Object.keys(native.hashes).every((name) => native.hashes[name] === ofPage.hashes[name]), ofPage.count + " tiles; SHA-256 of the walks' seconds " + ofPage.hashes.access_seconds.slice(0, 16) + "… (tables: " + native.hashes.access_seconds.slice(0, 16) + "…)");
  else console.log("  note  tile sets: data/walking/germany-mixed is not on this machine, so the page's tiles were not compared with the walking tables");
  await page.evaluate(() => germanyTravelTimes.map.jumpTo({ center: [8.6821, 50.1109], zoom: 13 }));
  await addPlace(page, 50.1109, 8.6821, "Frankfurt, city centre");
  await complete(page);
  await page.waitForTimeout(600);
  const calculated = await look(page);
  const spot = await page.evaluate(() => { const place = germanyTravelTimes.state.places[0], tiles = germanyTravelTimes.tiles, point = germanyTravelTimes.map.project([tiles.longitudeE7[place.tile] / 1e7, tiles.latitudeE7[place.tile] / 1e7]), box = document.querySelector("#map").getBoundingClientRect();
    const ring = globalThis.h3.cellToBoundary(place.identifierText), metres = Math.max(...ring.map((corner) => Math.hypot((corner[0] - ring[0][0]) * 111320, (corner[1] - ring[0][1]) * 111320 * Math.cos(corner[0] * Math.PI / 180))));
    const wood = germanyTravelTimes.tileAtPoint(50.0550, 8.6300);
    return { x: box.left + point.x, y: box.top + point.y, acrossMetres: Math.round(metres), drawn: germanyTravelTimes.drawn().count, residents: tiles.population[place.tile], woodResolution: (tiles.high[wood] >>> 20) & 0xF, woodValue: germanyTravelTimes.valueOfTile(wood) }; });
  if (!isPhone) { await page.mouse.move(spot.x + 2, spot.y + 2); await page.waitForTimeout(400); }
  const tooltip = isPhone ? "" : await page.evaluate(() => (document.querySelector("#tooltip").hidden ? "" : document.querySelector("#tooltip").textContent));
  check("tile sets: a place in a city is a fine tile with a value of about nothing, every tile has a value, and a wood nearby is a coarse tile", calculated.values === opened.tiles && calculated.placeResolution === 9 && calculated.placeValue >= 0 && calculated.placeValue < 2 && calculated.calculations === 1 && spot.woodResolution === 8 && spot.woodValue > 0,
    "the place's tile " + calculated.placeIdentifier + ", " + calculated.placeValue.toFixed(1) + " min; the wood: resolution " + spot.woodResolution + ", " + spot.woodValue.toFixed(1) + " min");
  check("tile sets: the outline" + (isPhone ? "" : " and the tooltip") + " fit the fine tile", (isPhone || /This is your place\./.test(tooltip)) && spot.acrossMetres > 250 && spot.acrossMetres < 450 && spot.drawn > 0,
    (isPhone ? "" : "tooltip: " + tooltip.slice(0, 80) + "; ") + "the place's tile is " + spot.acrossMetres + " m across (a coarse tile about 920 m), " + spot.residents + " residents; " + spot.drawn + " tiles painted at zoom 13");
  // The place again from a coarse tile that is not split (the wood), for the comparison with the coarse set below.
  await page.evaluate(() => document.getElementById("placesClear").click());
  await addPlace(page, 50.0550, 8.6300, "Stadtwald");
  await complete(page);
  const mixedFromWood = await sample(page), mixedWood = await look(page);
  // The ready-made list in the mixed set, for the comparison below.
  await open(page, "#list=esn-germany"); await complete(page);
  const mixedList = await look(page), mixedListSample = await sample(page);
  await own.context.close();

  // 2. A device that reports little memory.
  const small = await newPage({ reports: 2 }), smallPage = small.page;
  let started = Date.now();
  await open(smallPage, "#list=esn-germany"); await complete(smallPage);
  const smallSeconds = (Date.now() - started) / 1000, smallList = await look(smallPage), smallListSample = await sample(smallPage);
  check("coarse tiles: a device that reports 2 GB of memory gets the coarse tiles, says why, and downloads no fine tiles", smallList.set === "coarse" && smallList.tiles === smallList.coarse && /little memory/.test(smallList.note) && smallPage.bytesOfFineTiles === 0,
    smallList.tiles + " tiles; note: " + smallList.note.slice(0, 70) + "…; " + smallPage.bytesOfFineTiles + " bytes of fine tile files");
  check("coarse tiles: a ready-made list opens there from the same file as in the mixed set, without a calculation, with the values the mixed set has on those tiles",
    smallList.places === mixedList.places && smallList.calculations === 0 && mixedList.calculations === 0 && smallList.values === smallList.coarse && smallListSample.coarseTilesFound === smallList.coarse && mixedListSample.coarseTilesFound === smallList.coarse
      && smallListSample.picked.length === mixedListSample.picked.length && smallListSample.picked.every((value, index) => value === mixedListSample.picked[index] || (Number.isNaN(value) && Number.isNaN(mixedListSample.picked[index]))),
    smallList.places + " places, " + smallList.calculations + " calculations, shown " + smallSeconds.toFixed(1) + " s after opening the link; " + smallListSample.picked.length + " tiles compared, e.g. " + smallListSample.picked.slice(100, 104).join(", ") + " min (mixed: " + mixedListSample.picked.slice(100, 104).join(", ") + ")");
  await smallPage.evaluate(() => document.getElementById("placesClear").click());
  await addPlace(smallPage, 50.0550, 8.6300, "Stadtwald");
  await complete(smallPage);
  const coarseFromWood = await sample(smallPage), coarseWood = await look(smallPage);
  check("coarse tiles: a calculation there gives exactly the values of the mixed set on the same tiles (a coarse tile is the middle one of its fine tiles: same point, same walks)",
    coarseWood.placeIdentifier === mixedWood.placeIdentifier && coarseWood.placeResolution === 8 && coarseFromWood.picked.length === mixedFromWood.picked.length && coarseFromWood.picked.every((value, index) => value === mixedFromWood.picked[index] || (Number.isNaN(value) && Number.isNaN(mixedFromWood.picked[index]))),
    "place tile " + coarseWood.placeIdentifier + "; " + coarseFromWood.picked.length + " tiles compared, e.g. " + coarseFromWood.picked.slice(100, 104).join(", ") + " min (mixed: " + mixedFromWood.picked.slice(100, 104).join(", ") + ")");
  await smallPage.evaluate(() => document.getElementById("coarseButton").click());
  await smallPage.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.calculations && germanyTravelTimes.tiles.tileSet === "mixed", null, { timeout: 300000 });
  await complete(smallPage);
  const wanted = await look(smallPage);
  check("coarse tiles: \"Try the fine tiles\" brings the mixed set, with the place kept", wanted.set === "mixed" && !wanted.note && wanted.places === 1 && wanted.placeIdentifier === coarseWood.placeIdentifier, wanted.tiles + " tiles, place tile " + wanted.placeIdentifier);
  await small.context.close();

  // 3. A page that was closed under the mixed tiles, with what a visitor kept before the fine tiles came: places by the id of
  //    their coarse tile alone, and a list of the visitor's own.
  const before = JSON.stringify({ places: [{ identifierText: "881faeaa91fffff", name: "Frankfurt, kept before", weight: 2 }], direction: "to", kindOfDay: "saturday", ticketMode: "all", lists: [{ name: "Mine", places: [{ identifierText: "881faeaa91fffff", name: "Frankfurt", weight: 1 }, { identifierText: "881f1a8cb1fffff", name: "Leipzig", weight: 1 }] }] });
  const storageKey = /storageKey: "([^"]+)"/.exec(fs.readFileSync(path.join(repository, "web", "settings.js"), "utf8"))[1];
  const closed = await newPage(), closedPage = closed.page;
  await closed.context.addInitScript(([key, text]) => { try { if (!localStorage.getItem("check-kept-set")) { localStorage.setItem("check-kept-set", "yes"); localStorage.setItem(key, text); sessionStorage.setItem(key + "-fine-tiles-busy", "yes"); } } catch (error) { /* about:blank has no storage */ } }, [storageKey, before]);
  await open(closedPage, ""); await complete(closedPage);
  const afterClose = await look(closedPage);
  await closedPage.reload(); await closedPage.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.calculations, null, { timeout: 300000 }); await complete(closedPage);
  const afterReload = await look(closedPage);
  check("coarse tiles: after the device closed the page under the mixed tiles, the next start has the coarse tiles and says why, and it stays so (no loop of reloading); the kept place, view and list are there",
    afterClose.set === "coarse" && /closed the page/.test(afterClose.note) && afterClose.places === 1 && afterClose.placeIdentifier === "881faeaa91fffff" && afterClose.ownLists === "Mine:2" && afterReload.set === "coarse" && afterReload.places === 1 && afterReload.ownLists === "Mine:2",
    JSON.stringify({ set: afterClose.set, note: afterClose.note.slice(0, 60), places: afterClose.places, ownLists: afterClose.ownLists, afterReload: afterReload.set }));
  await closed.context.close();
  const old = await newPage(), oldPage = old.page;
  await old.context.addInitScript(([key, text]) => { try { if (!localStorage.getItem("check-kept-set")) { localStorage.setItem("check-kept-set", "yes"); localStorage.setItem(key, text); } } catch (error) { /* about:blank has no storage */ } }, [storageKey, before]);
  await open(oldPage, ""); await complete(oldPage);
  const oldLook = await look(oldPage), oldView = await oldPage.evaluate(() => ({ direction: germanyTravelTimes.state.direction, kindOfDay: germanyTravelTimes.state.kindOfDay, weight: germanyTravelTimes.state.places[0].weight, }));
  // A change makes the page keep the places anew, in the form both tile sets read.
  await oldPage.evaluate(() => [...document.querySelectorAll("#directionSwitch button")].find((button) => button.className !== "on").click()); await complete(oldPage);
  oldView.kept = await oldPage.evaluate(() => JSON.parse(localStorage.getItem(germanyTravelTimes.settings.storageKey)).places[0]);
  check("what a browser kept before the fine tiles came is read by the mixed set: the place is the middle fine tile of its coarse tile (the tile with the same values), its weight, the view and the visitor's own list are there, and it is kept in a form both tile sets read",
    oldLook.set === "mixed" && oldLook.places === 1 && oldLook.placeIdentifier === "891faeaa903ffff" && oldView.weight === 2 && oldView.direction === "to" && oldView.kindOfDay === "saturday" && oldLook.ownLists === "Mine:2" && oldView.kept.identifierText === "881faeaa91fffff" && Array.isArray(oldView.kept.point),
    JSON.stringify({ place: oldLook.placeIdentifier, ownLists: oldLook.ownLists, view: oldView }));
  await old.context.close();

  // 4. The trials mechanism, with a made-up trial.
  const tried = await newPage({ withTrial: true }), triedPage = tried.page;
  const trialLook = () => triedPage.evaluate(() => ({ shown: !document.querySelector("#trialSection").hidden, buttons: [...document.querySelectorAll("#trialSwitches [data-trial=sample] button")].map((button) => button.textContent + (button.className === "on" ? "*" : "")).join(" "), choice: germanyTravelTimes.trialChoice("sample"), hash: location.hash, link: germanyTravelTimes.linkToShownList() }));
  await open(triedPage, "#list=esn-east&sample=two"); const withoutWord = await trialLook();
  await open(triedPage, "#list=esn-east&trials=1"); const withWord = await trialLook();
  // Before the page is ready a choice makes it start again, on purpose; the click is meant for a page that is.
  await triedPage.waitForFunction(() => germanyTravelTimes.isReady(), null, { timeout: 300000 });
  await triedPage.evaluate(() => document.querySelectorAll("#trialSwitches [data-trial=sample] button")[1].click()); await triedPage.waitForTimeout(300);
  const chosen = await trialLook();
  await triedPage.reload(); await triedPage.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.calculations && document.querySelectorAll("#listSelect option").length > 1, null, { timeout: 300000 });
  const reloaded = await trialLook();
  await open(triedPage, "#list=esn-east&trials=1&sample=nothing"); const unknown = await trialLook();
  // In the open tab: a link that names no choice of this trial leaves it, a link with the other option changes it at once, "Reset trials" sets all back.
  await triedPage.evaluate(() => { location.hash = "#trials=1&everywhere=on&card=average"; }); await triedPage.waitForTimeout(500); const added = await trialLook();
  await triedPage.evaluate(() => document.querySelector("#trialReset").click()); await triedPage.waitForTimeout(500); const reset = await trialLook();
  check("trials: a trial entered in settings.js shows its switch only with \"trials\" in the address; a choice stands in the address, survives a reload and reaches the code that asks for it; \"Copy link\" never carries it; an unknown option changes nothing; links add up in the open tab; a trial that has ended changes nothing; \"Reset trials\" sets all back",
    !withoutWord.shown && withoutWord.choice === "one" && withoutWord.hash === "#list=esn-east" && withWord.shown && withWord.buttons === "One* Two" && withWord.choice === "one" && withWord.hash === "#list=esn-east&trials=1"
      && chosen.choice === "two" && chosen.hash === "#list=esn-east&trials=1&sample=two" && chosen.buttons === "One Two*" && chosen.link === address + "#list=esn-east" && reloaded.choice === "two" && reloaded.hash === chosen.hash && reloaded.shown && unknown.choice === "two" && unknown.hash === chosen.hash
      && added.choice === "two" && added.hash.includes("sample=two") && !added.hash.includes("card=") && reset.choice === "one" && !reset.hash.includes("=two") ,
    JSON.stringify({ withoutWord, withWord, chosen, reloaded, unknown, added, reset }));
  await tried.context.close();
  check("tile sets: no script errors on the page", pageErrors.length === 0, pageErrors.join(" | "));
}

// The order of calculating a list: the place nearest the weighted middle first, then list order. The same three places
// in two orders, one engine: both start with the middle place and end with exactly the same values.
async function runOrder(sizeName, browser) {
  const context = await browser.newContext(SIZES[sizeName]), page = await context.newPage();
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("dialog", (dialog) => dialog.accept());
  await blockReadyMade(context);
  const ready = () => page.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.calculations && document.querySelectorAll("#listSelect option").length > 1, null, { timeout: 120000 });
  await page.goto(address); await ready();
  const places = await page.evaluate((points) => points.map((point) => { const tiles = germanyTravelTimes.tiles, tile = germanyTravelTimes.tileAt(point.latitude, point.longitude); return { name: point.name, weight: 1, identifierText: tiles.high[tile].toString(16) + tiles.low[tile].toString(16).padStart(8, "0") }; }),
    [{ name: "Frankfurt", latitude: 50.107, longitude: 8.663 }, { name: "Hamburg", latitude: 53.553, longitude: 10.006 }, { name: "Leipzig", latitude: 51.345, longitude: 12.381 }]);
  const runs = [];
  for (const [name, order] of [["Order one", [0, 1, 2]], ["Order two", [1, 2, 0]]]) {
    await page.evaluate(async ([key, list]) => { if (germanyTravelTimes.store) await germanyTravelTimes.store.clear(); await new Promise((resolve) => setTimeout(resolve, 1500)); if (germanyTravelTimes.store) await germanyTravelTimes.store.clear(); localStorage.setItem(key, JSON.stringify({ places: [], lists: [list], prepareViews: false })); },
      [await page.evaluate(() => germanyTravelTimes.settings.storageKey), { name, places: order.map((index) => places[index]) }]);
    await page.reload(); await ready();
    await page.evaluate(() => germanyTravelTimes.calculations.setEngineLimit(1));
    await openPanel(page, sizeName === "phone", true);
    await chooseList(page, name);
    await page.waitForFunction(() => germanyTravelTimes.countedPlaces() === 3 && germanyTravelTimes.isComplete() && !germanyTravelTimes.isCombining(), null, { timeout: 300000, polling: 50 });
    runs.push({ digest: await valuesDigest(page), calculated: await page.evaluate(() => germanyTravelTimes.calculations.state.finished.map((done) => done.name).reverse()), listed: order.map((index) => places[index].name) });
  }
  check("a list is calculated starting with the place nearest its weighted middle, then in list order; the end result does not depend on the order: every tile has exactly the same value",
    runs.every((run) => run.calculated[0] === "Leipzig" && run.calculated.slice(1).join() === run.listed.filter((name) => name !== "Leipzig").join()) && runs[0].digest === runs[1].digest && runs[0].calculated.join() !== runs[1].calculated.join(),
    runs.map((run) => "listed " + run.listed.join(", ") + " → calculated " + run.calculated.join(", ") + " (" + run.digest + ")").join("; "));
  check("order of calculating: no script errors on the page", pageErrors.length === 0, pageErrors.slice(0, 3).join(" | "));
  await context.close();
}

// node site_check.js [quick | thorough | order | links | tiles | view] [laptop | phone]      the last four: only that part (order: the order of calculating a list)
(async () => {
  const words = process.argv.slice(2), isQuick = words.includes("quick") || words.includes("lists") || words.includes("order") || words.includes("links") || words.includes("tiles") || words.includes("view"), sizeNames = ["laptop", "phone"].filter((name) => !words.some((word) => word in SIZES) || words.includes(name));
  fs.mkdirSync(screenshotFolder, { recursive: true });
  checkFiles();
  const server = await serve(siteFolder);
  await new Promise((resolve) => setTimeout(resolve, 1200));
  let failure = null;
  // Each size has a browser of its own, so that the memory figures stay apart, and both run at the same time.
  const runOneSize = (sizeName) => runningSize.run(sizeName, async () => {
    const browserServer = await chromium.launchServer(), browser = loadingOnDemand(await chromium.connect(browserServer.wsEndpoint())), memory = watchMemory(browserServer.process().pid);
    try {
      if (words.includes("order")) await runOrder(sizeName, browser);
      else if (words.includes("lists")) { results.sizes[sizeName] = { calculations: [] }; await runLists(sizeName, browser, memory); await runReadyMade(sizeName, browser, memory); }
      else if (words.includes("links")) await runLinks(sizeName, browser);
      else if (words.includes("view")) await runViewFirst(sizeName, browser);
      else if (words.includes("tiles")) await runTileSets(sizeName, browser);
      else if (isQuick) { await runQuick(sizeName, browser); await runViewFirst(sizeName, browser); await runLinks(sizeName, browser); await runTileSets(sizeName, browser); }
      else { await runSize(sizeName, browser, memory); await runLists(sizeName, browser, memory); await runReadyMade(sizeName, browser, memory); await runViewFirst(sizeName, browser); await runLinks(sizeName, browser); await runTileSets(sizeName, browser); await runOrder(sizeName, browser); }
    } catch (error) { failure = failure || error; console.log("\nThe check stopped at " + sizeName + " size: " + (error && error.stack || error)); }
    finally { memory.stop(); await browser.close(); await browserServer.close(); }
  });
  try {
    await Promise.all(sizeNames.map(runOneSize));
    if (!isQuick) { const browser = loadingOnDemand(await chromium.launch()); try { await runWithoutServices(browser); } finally { await browser.close(); } }
  } catch (error) { failure = failure || error; console.log("\nThe check stopped: " + (error && error.stack || error)); } finally { server.kill(); }
  results.checks = outcomes; results.minutes = Number(((Date.now() - startedAt) / 60000).toFixed(1));
  if (!isQuick) fs.writeFileSync(path.join(__dirname, "results.json"), JSON.stringify(results, null, 1));      // the quick check leaves the full check's record alone
  const failed = outcomes.filter((outcome) => !outcome.passed);
  for (const outcome of failed) console.log("FAILED" + (outcome.size ? " (" + outcome.size + ")" : "") + ": " + outcome.name + (outcome.detail ? "  (" + outcome.detail + ")" : ""));
  console.log("\n" + (failure || failed.length ? "FAILED" : "PASSED") + ": " + (outcomes.length - failed.length) + " of " + outcomes.length + " checks passed" + (failure ? ", and the run stopped early" : "") + "; " + clock().trim() + " min");
  process.exit(failure || failed.length ? 1 : 0);
})();
