// The browser check of the page whose map works by regions (web/regionmap.js): what a visitor would ask, at laptop and phone size.
// It takes the place of site_check.js there, which asks for the values of all tiles at once; this page never has them.
//     node checks/site/region_page_check.js <served folder> <page in it, "" for its root> <site folder with the whole timetables> [laptop|phone] [chromium|firefox|webkit] [trial] [quick] [answers=<file>]
// Example, for a page made by prototype/pack_trial.py in x/trial beside x/vendor:  node checks/site/region_page_check.js x trial/ docs trial
// "trial": files that countries.json names and only the older page used may be missing; they are counted, not failed.
// "quick": ends after the first place. "answers=<file>": keeps the results of the full search there and uses them again for the same data (it takes 3 to 4 minutes a view).
// "newdesign": the same visit with the trial "newdesign" on, through its own controls: the four lines, the picker of the hours and the button "Lists" over the places.
// The values are compared with checks/site/full_search.mjs, one search over the whole timetable without regions, for the same data. It runs first, one
// view after the other, because it needs about 6 GB; then the browser. Nothing is asked of other hosts: the address search is answered here.
const fs = require("node:fs"), os = require("node:os"), path = require("node:path"), { execFileSync } = require("node:child_process"), { createHash } = require("node:crypto"), playwright = require("playwright"), { serve, address } = require("./serve.js");
const [servedFolder, pageFolder, wholeFolder, ...options] = process.argv.slice(2); if (wholeFolder === undefined) { console.log("Usage: see the first lines of this file"); process.exit(2); }
const sizes = ["laptop", "phone"].filter((one) => options.includes(one)), engineName = ["firefox", "webkit"].find((one) => options.includes(one)) || "chromium", isTrial = options.includes("trial"), isQuick = options.includes("quick"), isDesign = options.includes("newdesign"), keptFile = (options.find((one) => one.startsWith("answers=")) || "").slice(8);
const root = path.resolve(servedFolder), pageRoot = path.join(root, pageFolder), site = path.resolve(wholeFolder), pageAddress = address + pageFolder, began = Date.now(), outcomes = [], screenshots = path.join(__dirname, "screenshots");
let sizeNow = "";
const say = (text) => console.log(((Date.now() - began) / 1000).toFixed(0).padStart(4) + " s " + sizeNow.padEnd(7) + text);
const check = (name, passed, detail) => { outcomes.push({ sizeNow, name, passed: Boolean(passed) }); say((passed ? "ok      " : "FAILED  ") + name + (detail === undefined ? "" : "  (" + (typeof detail === "string" ? detail : JSON.stringify(detail)) + ")")); };
const readJson = (file) => JSON.parse(fs.readFileSync(file, "utf8")), sleep = (milliseconds) => new Promise((done) => setTimeout(done, milliseconds));

// Places of the visitor, and points looked at: a tile within a walk, town, village, island, other countries, countries that nothing joins to Germany, and the open sea.
const PLACES = [{ name: "Berlin", point: [52.525, 13.369] }, { name: "München", point: [48.1402, 11.5600] }, { name: "København", point: [55.6728, 12.5646] }];
const POINTS = { "Berlin, 700 m away": [52.5310, 13.3650], Hamburg: [53.553, 10.006], "Bad Belzig": [52.142, 12.595], "Village near Kyritz": [52.944, 12.397], Helgoland: [54.1816, 7.8890], Konstanz: [47.6588, 9.1775], Amsterdam: [52.3791, 4.9003], Bruxelles: [50.8453, 4.3571],
  Luxembourg: [49.6000, 6.1342], Praha: [50.0830, 14.4350], Aarhus: [56.1502, 10.2045], Stockholm: [59.3300, 18.0580], Oslo: [59.9110, 10.7530], Helsinki: [60.1719, 24.9414], Dublin: [53.3530, -6.2470], Reykjavik: [64.1400, -21.9300], "North Sea": [55.2, 4.5] };
const FEW = ["Berlin, 700 m away", "Hamburg", "Village near Kyritz", "Bruxelles", "Praha", "Aarhus"], HOURS = 24, NONE = 1440, BORDERS = [15, 30, 40, 50, 60, 90, 120, 180, 240, 300, 360, 480, 720, 1080, 1440];
const pick = (names) => Object.fromEntries(names.map((name) => [name, POINTS[name]]));

// ---- the full search ------------------------------------------------------------------------------------------------
function fullSearch(questions) {                        // answers under "kind|ticket|direction|latitude,longitude"
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "region-page-check-")), answers = new Map(), views = [...new Set(questions.map((one) => one.kindOfDay + "|" + one.ticketMode))];
  try {
    for (const view of views) {
      const own = questions.filter((one) => one.kindOfDay + "|" + one.ticketMode === view), from = path.join(folder, "questions.json"), to = path.join(folder, "answers.json"); fs.writeFileSync(from, JSON.stringify(own));
      execFileSync(process.execPath, ["--max-old-space-size=9000", path.join(__dirname, "full_search.mjs"), site, from, to], { stdio: ["ignore", "ignore", "inherit"] });
      for (const one of readJson(to)) answers.set([one.kindOfDay, one.ticketMode, one.direction, one.point.join()].join("|"), one);
      say(`full search: ${view}, ${own.length} places`);
    }
  } finally { fs.rmSync(folder, { recursive: true, force: true }); }
  return answers;
}
const answerFor = (answers, view, place) => answers.get([view.kindOfDay, view.ticketMode, view.direction, place.point.join()].join("|"));

// ---- the mean over the hours, worked out here -----------------------------------------------------------------------
function sharesOf(dayparts, active) {
  const counted = active >= 0 ? [{ ...dayparts[active], weight: 1 }] : dayparts.filter((one) => one.weight > 0 && one.hours.length), all = counted.reduce((sum, one) => sum + one.weight, 0), shares = new Array(HOURS).fill(0);
  for (const one of counted) for (const hour of one.hours) shares[hour] += one.weight / all / one.hours.length;
  return shares;
}
function meanOf(hoursOfPlaces, weights, shares) {       // null: from one of the places there is no connection in any hour that counts
  let sum = 0, all = 0;
  for (const [number, hours] of hoursOfPlaces.entries()) { if (hours.every((minutes, hour) => !shares[hour] || minutes >= NONE)) return null; sum += weights[number] * hours.reduce((own, minutes, hour) => own + minutes * shares[hour], 0); all += weights[number]; }
  return sum / all;
}

// ---- the files ------------------------------------------------------------------------------------------------------
async function checkFiles() {
  const named = (value, found = new Set()) => { if (typeof value === "string") { if (/^data\/.+\.\w+$/.test(value)) found.add(value); } else if (value && typeof value === "object") for (const one of Object.values(value)) named(one, found); return found; };
  const answers = async (names) => { const wrong = []; let bytes = 0; const list = [...names]; await Promise.all(Array.from({ length: 8 }, async () => { while (list.length) { const name = list.pop(), answer = await fetch(pageAddress + name).catch(() => null); if (answer && answer.ok) bytes += (await answer.arrayBuffer()).byteLength; else wrong.push(name); } })); return { wrong, bytes }; };
  const countries = readJson(path.join(pageRoot, "countries.json")), all = named(countries), own = new Set(); for (const country of Object.values(countries.countries)) { named(country.stations, own); named(country.outline, own); }
  const whole = await answers(all), needed = await answers(own), text = ({ wrong, bytes }, set) => `${set.size} files, ${(bytes / 1e6).toFixed(0)} MB` + (wrong.length ? `; missing ${wrong.length}: ${wrong.slice(0, 3).join(", ")}` : "");
  if (isTrial) say("note    files named in countries.json, those of the older page included: " + text(whole, all)); else check("every file named in countries.json answers", !whole.wrong.length, text(whole, all));
  check("stations and outline of every country answer", !needed.wrong.length, text(needed, own));
  const cut = named(readJson(path.join(pageRoot, "regions.json"))), ofCut = await answers(cut); check("every timetable file named in regions.json answers", cut.size > 1 && !ofCut.wrong.length, text(ofCut, cut));
  const code = fs.readFileSync(path.join(pageRoot, "regionmap.js"), "utf8"), folder = (/folder = "([^"]+)"/.exec(code) || [])[1], index = readJson(path.join(pageRoot, folder, "index.json")), tiles = new Set(["index.json", index.shapes || "shapes.bin", index.stationsMap || "stations-map.bin", ...index.regions.flatMap(({ shape, a, b, c, names }) => [shape, a, b, c, names].filter(Boolean))].map((name) => folder + name)), ofTiles = await answers(tiles);
  check("every tile file named in the index of the regions answers", tiles.size > 10 && !ofTiles.wrong.length, text(ofTiles, tiles));
}

// ---- the visit ------------------------------------------------------------------------------------------------------
async function visit(size, answers, longList) {
  sizeNow = size; const isPhone = size === "phone", browser = await playwright[engineName].launch(), look = isPhone ? { viewport: { width: 390, height: 844 }, hasTouch: true, ...(engineName === "firefox" ? {} : { isMobile: true }) } : { viewport: { width: 1366, height: 800 } };
  const context = await browser.newContext(look), page = await context.newPage(), errors = [], hosts = new Set(), notFound = [], asked = []; let blocked = null, blockedCount = 0;
  page.on("pageerror", (error) => { if (!(blockedCount && /could not be downloaded/.test(error.message))) errors.push(error.message); }); page.on("crash", () => check("the page does not crash", false));
  page.on("request", (request) => { const url = new URL(request.url()); if (url.protocol.startsWith("http") && url.hostname !== "localhost") hosts.add(url.hostname); else asked.push(url.pathname.split("/").pop()); });
  page.on("response", (response) => { if (response.status() === 404) notFound.push(new URL(response.url()).pathname); });
  if (isDesign) await context.addInitScript(() => { const key = "travel-times-trial-v1-trials"; if (location.protocol.startsWith("http") && !localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ newdesign: "on", byHand: ["newdesign"] })); });
  await context.route((url) => url.hostname === "photon.komoot.io", (route) => { const text = (new URL(route.request().url()).searchParams.get("q") || "").toLowerCase(), found = PLACES.filter((one) => one.name.toLowerCase().startsWith(text.slice(0, 4))); return route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ type: "FeatureCollection", features: found.map((one) => ({ type: "Feature", geometry: { type: "Point", coordinates: [one.point[1], one.point[0]] }, properties: { osm_type: "N", osm_id: 1, osm_key: "railway", osm_value: "station", type: "house", name: one.name + " station", city: one.name, country: one.name === "København" ? "Danmark" : "Deutschland", countrycode: one.name === "København" ? "DK" : "DE" } })) }) }); });
  await context.route((url) => Boolean(blocked && blocked.test(url.pathname)), (route) => { blockedCount++; return route.abort("connectionreset"); });
  const press = (selector) => (isPhone ? page.tap(selector) : page.click(selector)), until = async (work, seconds, given) => { const from = Date.now(); while (Date.now() - from < 1000 * seconds) { if (await page.evaluate(work, given).catch(() => false)) return (Date.now() - from) / 1000; await sleep(50); } return null; };
  const isDone = () => { const page = globalThis.germanyTravelTimes; return Boolean(page && page.regionMap.state.isDone && page.regionMap.isComplete()); };
  const settle = async (seconds = 120) => { await sleep(150); const took = await until(isDone, seconds); await sleep(250); return took; };
  // The new design has one setting open at a time, under its line; "who" holds the places, the direction and the lists.
  const setting = async (key) => { const long = `.nd-line[aria-controls=nd-${key}]`, short = `.nd-cols button:nth-child(${["who", "when", "how", "show"].indexOf(key) + 1})`, line = `:is(${long}, ${short}):visible`, isOpen = () => page.evaluate((one) => document.getElementById("nd-" + one).checkVisibility(), key); if (!(await isOpen())) { await closeSetting(); if (isPhone && await page.locator("#selectionCard").isVisible()) { await page.tap("#selectionClose"); await sleep(300); } await press(line); await sleep(350); } };
  const closeSetting = async () => { const done = page.locator(":is(.nd-done, .whenDone):visible").first(); if (await done.count()) { await (isPhone ? done.tap() : done.click()); await sleep(400); } };
  const panel = async (open) => { if (isDesign) return open ? setting("who") : closeSetting(); if (isPhone && await page.evaluate(() => document.getElementById("panel").classList.contains("collapsed")) === open) { await page.tap("#panelHeader"); await sleep(350); } };
  // How much of the picture in view is painted, and how much of that in a colour of the scale (grey has none).
  const picture = () => page.evaluate(() => { const map = germanyTravelTimes.mapView, canvas = map.hexagonCanvas, pixels = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data; let painted = 0, coloured = 0; for (let at = 0; at < pixels.length; at += 4) if (pixels[at + 3]) { painted++; if (Math.max(pixels[at], pixels[at + 1], pixels[at + 2]) - Math.min(pixels[at], pixels[at + 1], pixels[at + 2]) > 20) coloured++; } return { painted: painted / (pixels.length / 4), coloured: coloured / Math.max(1, painted) }; });
  const textOf = (selector) => page.evaluate((one) => { const box = document.querySelector(one); return box && !box.hidden ? box.innerText.replace(/\s+/g, " ").trim() : ""; }, selector);
  const jump = (point, zoom) => page.evaluate(([[latitude, longitude], zoom]) => { germanyTravelTimes.map.jumpTo({ center: [longitude, latitude], zoom }); }, [point, zoom]);
  // Goes to a point as a visitor does, taps it, and reads the card, the value, the hours of every place and the colour painted there.
  async function lookAt(point) {
    await page.evaluate(() => { const close = document.getElementById("selectionClose"); if (!document.getElementById("selectionCard").hidden) close.click(); });      // on a phone the card of the tile before covers the middle of the map
    await jump(point, 11); const took = await settle(), box = await page.evaluate(() => { const box = germanyTravelTimes.map.getContainer().getBoundingClientRect(); return [box.left + box.width / 2, box.top + box.height / 2]; });
    if (isPhone) await page.touchscreen.tap(...box); else await page.mouse.click(...box); await sleep(300); await settle();
    return { took, ...await page.evaluate(([latitude, longitude]) => {
      const { regionMap, tiles, mapView, valueOfTile, wantedNow, state } = germanyTravelTimes, tile = tiles.at(latitude, longitude); if (tile < 0) return { id: null, note: document.getElementById("finderNote").innerText };
      const { box } = regionMap.drawn(), canvas = mapView.hexagonCanvas, height = (degrees) => Math.log(Math.tan(Math.PI / 4 + degrees * Math.PI / 360)), [middleLatitude, middleLongitude] = tiles.point(tile).map((one) => one / 1e7), x = Math.floor((middleLongitude - box.west) / (box.east - box.west) * canvas.width), y = Math.floor((height(box.north) - height(middleLatitude)) / (height(box.north) - height(box.south)) * canvas.height);
      const value = valueOfTile(tile), card = document.getElementById("selectionCard");
      return { id: tiles.idText(tile), value: value === value ? value : null, hours: wantedNow().map(({ key }) => { const own = regionMap.hoursAt(key, tile); return own ? Array.from(own) : null; }), names: wantedNow().map((one) => one.name), card: card.hidden ? "" : card.innerText.replace(/\s+/g, " "), isSelected: Boolean(state.selection && state.selection.tile === tile),
        ink: "#" + [...canvas.getContext("2d").getImageData(x, y, 1, 1).data].slice(0, 3).map((one) => one.toString(16).padStart(2, "0")).join("") };
    }, point) };
  }
  const viewNow = () => page.evaluate(() => { const { kindOfDay, ticketMode, direction } = germanyTravelTimes.state; return { kindOfDay, ticketMode, direction }; });
  let dayparts = null, colours = null;
  // Compares the shown map with the full search at the points named: the same tile, the same 24 numbers per place, the mean on the card, the colour.
  async function compare(title, names, places, weights = places.map(() => 1), active = -1) {
    const view = await viewNow(), shares = sharesOf(dayparts, active), wrong = [], shown = []; let compared = 0;
    for (const name of names) {
      const seen = await lookAt(POINTS[name]), full = places.map((place) => answerFor(answers, view, place)); if (full.some((one) => !one)) { wrong.push(name + ": no full search for this view"); continue; }
      const own = full.map((one) => one.tiles[name]);
      if (!own[0]) { if (seen.id) wrong.push(name + ": a tile where there is none"); else shown.push(name + " no tile"); continue; }
      if (seen.id !== own[0].id) { wrong.push(`${name}: tile ${seen.id}, expected ${own[0].id}`); continue; }
      const order = await page.evaluate(() => germanyTravelTimes.wantedNow().map((one) => germanyTravelTimes.tiles.idText(one.tile))), expected = meanOf(own.map((one) => one.hours), weights, shares);
      if (!order.length) { wrong.push(name + ": the page counts no place"); continue; }
      if (places.length <= (isPhone ? 6 : 12)) full.forEach((one, number) => { const hours = seen.hours[order.indexOf(one.place)]; if (!hours) wrong.push(`${name}: no hours from ${places[number].name}`); else { const off = hours.map((minutes, hour) => [Math.abs(minutes - own[number].hours[hour]), hour]).sort((a, b) => b[0] - a[0])[0]; if (off[0]) wrong.push(`${name} from/to ${places[number].name}: ${hours[off[1]]} min at ${off[1]} h, full search ${own[number].hours[off[1]]}`); } });
      if (expected === null ? seen.value !== null : seen.value === null || Math.abs(seen.value - expected) > 0.1) wrong.push(`${name}: shown ${seen.value === null ? "none" : seen.value.toFixed(1)}, expected ${expected === null ? "none" : expected.toFixed(1)}`);
      if (!seen.isSelected || !seen.card) wrong.push(name + ": the tap opens no card");
      else if (expected !== null) { const minutes = Math.round(expected), hour = Math.floor(minutes / 60), text = new RegExp(`\\b${minutes}\\s*min` + (hour ? `|\\b${hour}\\s*h` : "")); if (!text.test(seen.card)) wrong.push(`${name}: the card says "${seen.card.slice(0, 80)}", expected ${minutes} min`); }
      if (colours && expected !== null) { const step = BORDERS.findIndex((border) => expected < border), near = BORDERS.some((border) => Math.abs(border - expected) < 0.1); if (!near && seen.ink !== colours[step]) wrong.push(`${name}: painted ${seen.ink}, expected ${colours[step]}`); }
      compared++; shown.push(name + " " + (expected === null ? "none" : Math.round(expected)));
    }
    check(title, !wrong.length && compared > 0, wrong.length ? wrong.slice(0, 6).join("; ") + (wrong.length > 6 ? `; ${wrong.length} in all` : "") : shown.join(", "));
  }
  async function add(place) {
    await page.fill("#searchInput", place.name); const found = await until(() => [...document.querySelectorAll("#searchResults button")].some((one) => one.innerText.trim() === "＋"), 20); if (found === null) return null; await sleep(300);
    const button = page.locator("#searchResults button", { hasText: "＋" }).first(), from = Date.now(); if (isPhone) await button.tap(); else await button.click();
    await until((count) => germanyTravelTimes.state.places.length === count, 10, place.count); const coloured = await until((count) => germanyTravelTimes.countedPlaces() === count && germanyTravelTimes.drawn() && germanyTravelTimes.drawn().coloured > 0, 120, place.count), view = coloured === null ? null : (Date.now() - from) / 1000; await settle();
    return { view, done: (Date.now() - from) / 1000 };
  }
  const choose = async (group, value) => {
    if (isDesign) {
      await setting({ directionSwitch: "who", kindOfDaySwitch: "when", ticketSwitch: "how" }[group]); await press(value === "now" ? ".whenNow" : group === "kindOfDaySwitch" ? `#nd-when button[data-value="${value}"]:visible` : `#${group} button[data-value="${value}"]`);
      if (group === "kindOfDaySwitch" && value !== "now") await press("#nd-when button[title='Except night']"); await sleep(100); const took = await settle(); await closeSetting(); return took;
    }
    await panel(true); await press(`#${group} button[data-value="${value}"]`); await sleep(100); const took = await settle(); await panel(false); return took; };
  const chip = async (name) => { if (isDesign) { await setting("when"); await press(`#nd-when button[title="${name === "Overall" ? "Except night" : name}"]`); await settle(); return closeSetting(); } await panel(true); const button = page.locator("#daypartBar .chip", { hasText: name }).first(); if (isPhone) await button.tap(); else await button.click(); await settle(); await panel(false); };
  const reload = async (to = pageAddress) => { asked.length = 0; const from = Date.now(); await page.goto("about:blank"); await page.goto(to, { waitUntil: "commit" }); const map = await until(() => globalThis.germanyTravelTimes && germanyTravelTimes.drawn() && germanyTravelTimes.drawn().count > 0, 90); return { map: map === null ? null : (Date.now() - from) / 1000 }; };
  const shoot = async (name) => { fs.mkdirSync(screenshots, { recursive: true }); await page.screenshot({ path: path.join(screenshots, `region-page-${size}${isDesign ? "-newdesign" : ""}-${name}.png`) }); };
  try {
    // --- first visit, no place
    const first = await reload(); check("the map is there with its tiles", first.map !== null, first.map === null ? await textOf("#startNote") : first.map.toFixed(1) + " s"); if (first.map === null) return;
    await until(() => /How far everyone is/.test(document.getElementById("legendTitle").innerText) && germanyTravelTimes.drawn().coloured > 0, 20); await sleep(800); const start = await picture(), legend = await textOf("#legendTitle");
    check("before any place the map shows how far everyone is, and the legend says so", start.painted > 0.05 && start.coloured > 0.5 && /How far everyone is/.test(legend), { ...start, legend: legend.slice(0, 60) }); await shoot("1-start");
    dayparts = await page.evaluate(() => structuredClone(germanyTravelTimes.state.dayparts));
    colours = await page.evaluate(() => { const parts = [...document.querySelectorAll("#legendScale .legendBar span")].map((one) => getComputedStyle(one).backgroundColor.match(/\d+/g).slice(0, 3).map((part) => Number(part).toString(16).padStart(2, "0")).join("")); return parts.length === 15 || parts.length === 16 ? parts.map((one) => "#" + one) : null; }); check("the legend shows a colour for every step", Boolean(colours));
    // --- one place
    const one = await add({ ...PLACES[0], count: 1 }); check("a searched place is added and the view is coloured", Boolean(one && one.view !== null), one ? `view ${one.view === null ? "never" : one.view.toFixed(1) + " s"}, complete ${one.done.toFixed(1)} s` : "nothing found"); if (!one) return;
    const after = await picture(); check("the tiles in view are painted in the colours of the scale", after.coloured > 0.9, after); await shoot("2-one-place");
    await compare("one place, from it: every point as in the full search", Object.keys(POINTS), PLACES.slice(0, 1));
    if (isQuick) return;
    // --- a tour
    const times = []; for (const [point, zoom] of [[[59.33, 18.06], 7], [[50.85, 4.35], 8], [[52.5, 13.4], 5], [[48.14, 11.56], 9], [[55.67, 12.57], 11], [[53.35, -6.25], 7], [[51.2, 10.4], 5.3]]) { await jump(point, zoom); const took = await settle(); times.push(took === null ? "never" : took.toFixed(1)); }
    check("after every jump across Europe the view is completed", !times.includes("never"), times.join(", ") + " s");
    // --- parts of the day and the filter: no new search
    const searches = () => page.evaluate(() => germanyTravelTimes.regionMap.state.searchSeconds.length), before = await searches(), part = dayparts.findIndex((daypart) => /morning/i.test(daypart.name)); 
    if (part >= 0) { await chip(dayparts[part].name); await compare(`"${dayparts[part].name}" alone`, FEW.slice(0, 4), PLACES.slice(0, 1), undefined, part); await chip("Overall"); }
    await jump([51.2, 10.4], 6); await settle(); const mark = () => page.evaluate(() => germanyTravelTimes.pictureMark()), unfiltered = await mark(); await page.evaluate(() => { const slider = document.getElementById("filterSlider"); slider.value = String(Math.round(slider.max / 3)); slider.dispatchEvent(new Event("input", { bubbles: true })); slider.dispatchEvent(new Event("change", { bubbles: true })); }); await sleep(700);
    const filtered = await mark(); await page.evaluate(() => { const slider = document.getElementById("filterSlider"); slider.value = slider.max; slider.dispatchEvent(new Event("input", { bubbles: true })); slider.dispatchEvent(new Event("change", { bubbles: true })); }); await sleep(700);
    check("the filter changes the picture and gives it back", filtered !== unfiltered && await mark() === unfiltered); check("parts of the day and the filter need no new search", await searches() === before);
    // --- the other direction, kinds of day, ticket
    const toSide = await choose("directionSwitch", "to"); check("the other direction is worked out", toSide !== null, toSide === null ? undefined : toSide.toFixed(1) + " s"); await compare("one place, to it", FEW, PLACES.slice(0, 1)); await choose("directionSwitch", "from");
    for (const [group, usual] of [["kindOfDaySwitch", "weekday"], ["ticketSwitch", "all"]]) { const offered = await page.evaluate((id) => [...document.querySelectorAll(`#${id} button`)].map((button) => button.dataset.value), group); for (const value of offered.filter((other) => other !== usual)) { const took = await choose(group, value); check(`"${value}" is worked out`, took !== null, took === null ? await textOf("#statusLine") : took.toFixed(1) + " s"); if (took !== null) { const usually = dayparts, now = value === "now" && await page.evaluate(() => ({ dayparts: structuredClone(germanyTravelTimes.state.dayparts), active: germanyTravelTimes.state.activeDaypart })); if (now) dayparts = now.dayparts;      // "Now" is the hour of leaving, not the day's average
      if (now) check("\"now\" counts one hour", now.active >= 0 && now.dayparts[now.active].hours.length === 1, JSON.stringify(now.dayparts[now.active])); await compare(`"${value}"`, FEW, PLACES.slice(0, 1), [1], now ? now.active : -1); dayparts = usually; } await choose(group, usual); } if (offered.length < 2) say(`note    ${group}: nothing to choose on this page`); }
    // --- three places, weights
    for (const [number, place] of PLACES.slice(1).entries()) { const more = await add({ ...place, count: number + 2 }); check(`${place.name} is added as place ${number + 2}`, Boolean(more && more.view !== null), more ? `view ${more.view === null ? "never" : more.view.toFixed(1) + " s"}, complete ${more.done.toFixed(1)} s` : "nothing found"); }
    await compare("three places", [...FEW, "Stockholm", "Dublin", "Helsinki"], PLACES); await shoot("3-three-places");
    await panel(true); if (isDesign) await press("#placesList .nd-weight >> nth=1"); await page.locator(isDesign ? "#placesList .nd-placeMore input[type=number]:visible" : "#placesList .placeRow input[type=number]").nth(isDesign ? 0 : 1).fill("3"); await sleep(300); await settle(); await panel(false); await compare("a weight of 3 for the second place", FEW.slice(0, 4), PLACES, [1, 3, 1]);
    // --- the next visit
    const kept = await until(async () => (await germanyTravelTimes.regionMap.usageOfKept()).count >= 3, 60); check("the searches are kept in the browser", kept !== null);
    const second = await reload(); const complete = await settle(); check("the next visit has the places, the weights and the colours again", second.map !== null && complete !== null && await page.evaluate(() => germanyTravelTimes.state.places.map((place) => place.weight).join()) === "1,3,1", `map ${second.map === null ? "never" : second.map.toFixed(1)} s, then complete ${complete === null ? "never" : complete.toFixed(1)} s`);
    check("it needs no new search", await searches() === 0 && !page.workers().some((worker) => /regionsearch|regionhelper/.test(worker.url())), await searches()); await compare("its values are the same", FEW.slice(0, 4), PLACES, [1, 3, 1]);
    // --- a place is removed, then all
    await panel(true); await (isPhone ? page.locator("#placesList .placeRow button[title=Remove]").nth(1).tap() : page.locator("#placesList .placeRow button[title=Remove]").nth(1).click()); await sleep(200); await settle(); await panel(false); await compare("without the second place", FEW.slice(0, 4), [PLACES[0], PLACES[2]]);
    // --- a file that does not come
    blocked = /\/[abc]-[0-9a-f]+(\.[0-9a-f]+)?\.bin$/; const lost = await reload(); await sleep(4000); await jump([61.5, 15.5], 9); let said = ""; for (let second = 0; second < 40 && !/connection|try again|download/i.test(said); second++) { await sleep(1000); said = [await textOf("#startNote"), await textOf("#failureNote"), await textOf("#statusLine")].join(" | "); } blocked = null;       // between two tries of its own the page says it, during one it does not
    check("when tile files do not come, the page says so", blockedCount > 0 && /connection|try again|download/i.test(said), said.slice(0, 160)); check("it says so in words for visitors, without addresses of program files", !/https?:|\.js\b/.test(said)); await shoot("4-no-connection");
    const again = page.locator("#startNote button", { hasText: /try again/i }).first(); if (await again.isVisible().catch(() => false)) { if (isPhone) await again.tap(); else await again.click(); } await sleep(1500); await until(() => Boolean(globalThis.germanyTravelTimes), 60); const recovered = await settle(60); if (recovered === null) { await reload(); }
    check("it goes on when the connection is back" + (recovered === null ? "" : " (without a reload by hand)"), recovered !== null || await settle(60) !== null, lost.map === null ? "no map while blocked" : undefined);
    // --- a list by its link
    if (longList) {
      await page.evaluate(() => { localStorage.clear(); }); const opened = await reload(pageAddress + "#list=" + longList.link), from = Date.now(), took = opened.map === null ? null : await until((count) => germanyTravelTimes.state.places.length === count, 30, longList.places.length) === null ? null : await settle(300);
      check(`the link to "${longList.name}" opens the list and finishes`, took !== null, took === null ? await textOf("#statusLine") : `${longList.places.length} places, ${((Date.now() - from) / 1000).toFixed(1)} s`); await shoot("5-list"); if (took !== null) await compare("its values are the weighted mean of the single places", FEW, longList.places, longList.places.map((place) => place.weight));
    }
    // --- the same list by the button over the places
    if (longList && isDesign) {
      await panel(true); await press("#placesClear"); await sleep(500); await closeSetting(); await press(".nd-first button"); await sleep(300); const row = page.locator(".nd-listRow .nd-openList", { hasText: longList.name.split(":")[0] }).first(), from = Date.now(); await (isPhone ? row.tap() : row.click());
      const took = await until((count) => germanyTravelTimes.state.places.length === count, 30, longList.places.length) === null ? null : await settle(300); await panel(true); const named = await textOf(".nd-list"); await closeSetting();
      check("the list button opens the same list and has its name", took !== null && named.includes(longList.places.length + " places"), `${named}, ${((Date.now() - from) / 1000).toFixed(1)} s`); if (took !== null) await compare("its values are the same", FEW.slice(0, 3), longList.places, longList.places.map((place) => place.weight));
    }
    // --- all places gone
    await panel(true); await press("#placesClear"); await sleep(800); await panel(false); const empty = await picture(); const title = await textOf("#legendTitle"); check("\"Clear\" leaves no place and brings back how far everyone is", await page.evaluate(() => germanyTravelTimes.state.places.length) === 0 && empty.coloured > 0.5 && /How far everyone is/.test(title), { ...empty, title });
  } catch (error) { check("the visit runs to its end", false, String(error.message).slice(0, 300)); await shoot("9-stopped").catch(() => {}); } finally {
    check("no script errors", !errors.length, errors.slice(0, 3).join("; ") || undefined); check("no file is asked for that is not there", !notFound.length, [...new Set(notFound)].slice(0, 5).join(", ") || undefined);
    const strange = [...hosts].filter((host) => !/(^|\.)(openfreemap\.org|photon\.komoot\.io)$/.test(host)); check("only the street map and the address search are asked", !strange.length, strange.join(", ") || undefined); await browser.close(); sizeNow = "";
  }
}

(async () => {
  const server = await serve(root); for (const signal of ["SIGTERM", "SIGINT"]) process.on(signal, () => { server.kill(); process.exit(3); }); let failed = 0;
  try {
    await checkFiles(); if (outcomes.some((one) => !one.passed)) say("note    files are missing; the rest of the check may fail for that reason");
    // What the page offers decides what is searched.
    const settingsText = fs.readFileSync(path.join(pageRoot, "settings.js"), "utf8"), listOf = (name) => [...(new RegExp(`export const ${name} = \\[([\\s\\S]*?)\\][;.]`).exec(settingsText) || ["", ""])[1].matchAll(/key: "(\w+)"/g)].map((one) => one[1]), kinds = listOf("KINDS_OF_DAY"), tickets = listOf("TICKET_MODES");
    const lists = fs.existsSync(path.join(pageRoot, "lists.json")) ? readJson(path.join(pageRoot, "lists.json")).lists : [], list = lists[0], longList = list && { name: list.name, link: list.name.split(":")[0].trim().toLowerCase().replace(/\s+/g, "-"), places: list.places.map((place) => ({ name: place.name, point: [place.latitude, place.longitude], weight: place.weight ?? 1 })) };
    const ask = (kindOfDay, ticketMode, direction, place, points) => ({ kindOfDay, ticketMode, direction, place: place.point, point: place.point, points }), few = pick(FEW);
    const questions = [...PLACES.map((place) => ask("weekday", "all", "from", place, POINTS)), ask("weekday", "all", "to", PLACES[0], few), ...kinds.filter((kind) => kind !== "weekday").map((kind) => ask(kind, "all", "from", PLACES[0], few)), ...tickets.filter((ticket) => ticket !== "all").map((ticket) => ask("weekday", ticket, "from", PLACES[0], few)), ...(longList ? longList.places.map((place) => ask("weekday", "all", "from", place, few)) : [])], mark = createHash("sha256").update(JSON.stringify(questions)).update(fs.readFileSync(path.join(site, "countries.json"))).update(fs.readFileSync(path.join(site, "manifest.json"))).digest("hex");
    let kept = keptFile && fs.existsSync(keptFile) ? readJson(keptFile) : null; if (kept && kept.mark !== mark) kept = null;
    const answers = kept ? new Map(kept.answers) : fullSearch(questions); if (keptFile && !kept) fs.writeFileSync(keptFile, JSON.stringify({ mark, answers: [...answers] }));
    for (const size of sizes.length ? sizes : ["laptop", "phone"]) await visit(size, answers, longList);
  } catch (error) { check("the check runs to its end", false, error.stack); } finally { server.kill(); }
  failed = outcomes.filter((one) => !one.passed); console.log(failed.length ? `\nFAILED: ${failed.length} of ${outcomes.length}\n` + failed.map((one) => `  ${one.sizeNow} ${one.name}`).join("\n") : `\nPASSED: ${outcomes.length} checks, ${engineName}`); process.exitCode = failed.length ? 1 : 0;
})();
