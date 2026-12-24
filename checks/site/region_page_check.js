// The browser check of the page whose map works by regions (web/regionmap.js): what a visitor would ask, at laptop and phone size.
// It takes the place of site_check.js there, which asks for the values of all tiles at once; this page never has them.
//     node checks/site/region_page_check.js <served folder> <page in it, "" for its root> <site folder with the whole timetables> [laptop|phone] [chromium|firefox|webkit] [trial] [quick] [answers=<file>]
// Example, for a page made by prototype/pack_trial.py in x/trial beside x/vendor:  node checks/site/region_page_check.js x trial/ docs trial
// "trial": files that countries.json names and only the older page used may be missing; they are counted, not failed.
// "values": one place, every hour of every point, both directions, every kind of day, against the full search; "strasbourg": from there instead of from Berlin.
// "moving": only what is seen while the map is dragged and zoomed. "quick": the main steps in 4 to 5 minutes for both sizes, without the full search ("-" in place of the site folder): values are then only held against what is plausible. "answers=<file>": keeps the results of the full search there and uses them again for the same data (it takes 3 to 4 minutes a view).
// The values are compared with checks/site/full_search.mjs, one search over the whole timetable without regions, for the same data. It runs first, one
// view after the other, because it needs about 6 GB; then the browser. Nothing is asked of other hosts: the address search is answered here.
const fs = require("node:fs"), os = require("node:os"), path = require("node:path"), { execFileSync } = require("node:child_process"), { createHash } = require("node:crypto"), playwright = require("playwright"), { serve, address } = require("./serve.js");
const pageFile = (folder, name) => { let list = []; try { list = JSON.parse(fs.readFileSync(path.join(folder, "files.json"), "utf8")); } catch (error) { /* names without a mark */ } const [stem, ending] = name.split("."), marked = list.find((one) => new RegExp(`^${stem}-[0-9a-f]{10}\\.${ending}$`).test(one)); return path.join(folder, marked || name); };      // published files carry a mark in their names
const [servedFolder, pageFolder, wholeFolder, ...options] = process.argv.slice(2); if (wholeFolder === undefined) { console.log("Usage: see the first lines of this file"); process.exit(2); }
const sizes = ["laptop", "phone"].filter((one) => options.includes(one)), engineName = ["firefox", "webkit"].find((one) => options.includes(one)) || "chromium", isTrial = options.includes("trial"), isQuick = options.includes("quick"), keptFile = (options.find((one) => one.startsWith("answers=")) || "").slice(8);
const root = path.resolve(servedFolder), pageRoot = path.join(root, pageFolder), site = wholeFolder === "-" ? null : path.resolve(wholeFolder), pageAddress = address + (fs.existsSync(path.join(root, pageFolder, "index.html")) ? pageFolder : ""),      // the published site has its page at the root and the page's files in page/
   began = Date.now(), outcomes = [], screenshots = path.join(__dirname, "screenshots");
let sizeNow = "";
const say = (text) => console.log(((Date.now() - began) / 1000).toFixed(0).padStart(4) + " s " + sizeNow.padEnd(7) + text);
const check = (name, passed, detail) => { outcomes.push({ sizeNow, name, passed: Boolean(passed) }); say((passed ? "ok      " : "FAILED  ") + name + (detail === undefined ? "" : "  (" + (typeof detail === "string" ? detail : JSON.stringify(detail)) + ")")); };
const readJson = (file) => JSON.parse(fs.readFileSync(file, "utf8")), sleep = (milliseconds) => new Promise((done) => setTimeout(done, milliseconds));

// Places of the visitor, and points looked at: a tile within a walk, town, village, island, other countries, countries that nothing joins to Germany, and the open sea.
const PLACES = [{ name: "Berlin", point: [52.525, 13.369] }, { name: "München", point: [48.1402, 11.5600] }, { name: "København", point: [55.6728, 12.5646] }];
const POINTS = { "Berlin, 700 m away": [52.5310, 13.3650], Hamburg: [53.553, 10.006], "Bad Belzig": [52.142, 12.595], "Village near Kyritz": [52.944, 12.397], Helgoland: [54.1816, 7.8890], Konstanz: [47.6588, 9.1775], Amsterdam: [52.3791, 4.9003], Bruxelles: [50.8453, 4.3571],
  Luxembourg: [49.6000, 6.1342], Praha: [50.0830, 14.4350], Aarhus: [56.1502, 10.2045], Stockholm: [59.3300, 18.0580], Oslo: [59.9110, 10.7530], Helsinki: [60.1719, 24.9414], Dublin: [53.3530, -6.2470], Reykjavik: [64.1400, -21.9300], "North Sea": [55.2, 4.5] };
const RHINE = { Offenburg: [48.4765, 7.9465], "Village near Kehl": [48.5400, 7.8900], Karlsruhe: [48.9935, 8.4010], Colmar: [48.0730, 7.3470], "Village in Alsace": [48.7420, 7.3620], Trier: [49.7570, 6.6520], "Village on the Moselle": [50.1450, 7.1700], Metz: [49.1100, 6.1770], Freiburg: [47.9975, 7.8420] };
if (process.argv.includes("strasbourg")) { PLACES[0] = { name: "Strasbourg", point: [48.5847423, 7.7324477] }; Object.assign(POINTS, RHINE); }
const FEW = ["Berlin, 700 m away", "Hamburg", "Village near Kyritz", "Bruxelles", "Praha", "Aarhus"], HOURS = 24, NONE = 1440, BORDERS = [15, 30, 40, 50, 60, 90, 120, 180, 240, 300, 360, 480, 720, 1080, 1440];
const PLAUSIBLE = { "Berlin, 700 m away": [5, 15], Hamburg: [110, 180], Praha: [240, 380], Bruxelles: [450, 700] };      // from Berlin, "Overall"
const QUICK = ["Berlin, 700 m away", "Hamburg", "Praha"], LOOKS = isQuick ? QUICK.slice(1) : FEW;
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
  const answers = async (names) => { const wrong = []; let bytes = 0; const list = [...names]; await Promise.all(Array.from({ length: 8 }, async () => { while (list.length) { const name = list.pop(), answer = await fetch(address + pageFolder + name).catch(() => null); if (answer && answer.ok) bytes += (await answer.arrayBuffer()).byteLength; else wrong.push(name); } })); return { wrong, bytes }; };
  const countries = readJson(path.join(pageRoot, "countries.json")), all = named(countries), own = new Set(); for (const country of Object.values(countries.countries)) { named(country.stations, own); named(country.outline, own); }
  const whole = await answers(all), needed = await answers(own), text = ({ wrong, bytes }, set) => `${set.size} files, ${(bytes / 1e6).toFixed(0)} MB` + (wrong.length ? `; missing ${wrong.length}: ${wrong.slice(0, 3).join(", ")}` : "");
  if (isTrial) say("note    files named in countries.json, those of the older page included: " + text(whole, all)); else check("every file named in countries.json answers", !whole.wrong.length, text(whole, all));
  check("stations and outline of every country answer", !needed.wrong.length, text(needed, own));
  const cut = named(readJson(path.join(pageRoot, "regions.json"))), ofCut = await answers(cut); check("every timetable file named in regions.json answers", cut.size > 1 && !ofCut.wrong.length, text(ofCut, cut));
  const code = fs.readFileSync(pageFile(pageRoot, "regionmap.js"), "utf8"), folder = (/folder = "([^"]+)"/.exec(code) || [])[1], index = readJson(path.join(pageRoot, folder, "index.json")), tiles = new Set(["index.json", index.shapes || "shapes.bin", index.stationsMap || "stations-map.bin", ...index.regions.flatMap(({ shape, a, b, c, names }) => [shape, a, b, c, names].filter(Boolean))].map((name) => folder + name)), ofTiles = await answers(tiles);
  check("every tile file named in the index of the regions answers", tiles.size > 10 && !ofTiles.wrong.length, text(ofTiles, tiles));
}

// ---- the visit ------------------------------------------------------------------------------------------------------
async function visit(size, answers, longList, viewList, kinds) {
  sizeNow = size; const isPhone = size === "phone", browser = await playwright[engineName].launch(), look = isPhone ? { viewport: { width: 390, height: 844 }, hasTouch: true, ...(engineName === "firefox" ? {} : { isMobile: true }) } : { viewport: { width: 1366, height: 800 } };
  const context = await browser.newContext(look), page = await context.newPage(), errors = [], hosts = new Set(), notFound = [], asked = []; let blocked = null, blockedCount = 0;
  page.on("pageerror", (error) => { if (!(blockedCount && /could not be downloaded/.test(error.message))) errors.push(error.message); }); page.on("crash", () => check("the page does not crash", false));
  page.on("request", (request) => { const url = new URL(request.url()); if (url.protocol.startsWith("http") && url.hostname !== "localhost") hosts.add(url.hostname); else asked.push(url.pathname.split("/").pop()); });
  page.on("response", (response) => { if (response.status() === 404) notFound.push(new URL(response.url()).pathname); });
  await context.route((url) => url.hostname === "photon.komoot.io", (route) => { const text = (new URL(route.request().url()).searchParams.get("q") || "").toLowerCase(), found = PLACES.filter((one) => one.name.toLowerCase().startsWith(text.slice(0, 4))); return route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ type: "FeatureCollection", features: found.map((one) => ({ type: "Feature", geometry: { type: "Point", coordinates: [one.point[1], one.point[0]] }, properties: { osm_type: "N", osm_id: 1, osm_key: "railway", osm_value: "station", type: "house", name: one.name + " station", city: one.name, country: one.name === "København" ? "Danmark" : "Deutschland", countrycode: one.name === "København" ? "DK" : "DE" } })) }) }); });
  await context.route((url) => Boolean(blocked && blocked.test(url.pathname)), (route) => { blockedCount++; return route.abort("connectionreset"); });
  const press = (selector) => (isPhone ? page.tap(selector) : page.click(selector)), until = async (work, seconds, given) => { const from = Date.now(); while (Date.now() - from < 1000 * seconds) { if (await page.evaluate(work, given).catch(() => false)) return (Date.now() - from) / 1000; await sleep(50); } return null; };
  const isDone = () => { const page = globalThis.germanyTravelTimes; return Boolean(page && page.regionMap.state.isDone && page.regionMap.isComplete()); };
  const settle = async (seconds = 120) => { await sleep(150); const took = await until(isDone, seconds); await sleep(250); return took; };
  const panel = async (open) => { if (isPhone && await page.evaluate(() => document.getElementById("panel").classList.contains("collapsed")) === open) { await page.tap("#panelHeader"); await sleep(350); } };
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
    const view = await viewNow(), shares = sharesOf(dayparts, active), wrong = [], shown = [], values = {}; let compared = 0;
    for (const name of names) {
      const seen = await lookAt(POINTS[name]), isKnown = Boolean(answers), order = await page.evaluate(() => germanyTravelTimes.wantedNow().map((one) => germanyTravelTimes.tiles.idText(one.tile)));
      const ownResult = (place) => { const at = (seen.names || []).findIndex((one) => one.startsWith(place.name)); return { place: order[at], tiles: { [name]: seen.id === null ? null : { id: seen.id, hours: (seen.hours || [])[at] || [] } } }; };      // the page works the places out in an order of its own
      const full = places.map((place) => (isKnown ? answerFor(answers, view, place) : ownResult(place))); if (full.some((one) => !one)) { wrong.push(name + ": no full search for this view"); continue; }
      const own = full.map((one) => one.tiles[name]);
      if (!own[0]) { if (seen.id) wrong.push(name + ": a tile where there is none"); else shown.push(name + " no tile"); continue; }
      if (seen.id !== own[0].id) { wrong.push(`${name}: tile ${seen.id}, expected ${own[0].id}`); continue; }
      if (own.some((one) => one.hours.length !== HOURS)) { wrong.push(name + ": no hours for a place"); continue; }
      const expected = meanOf(own.map((one) => one.hours), weights, shares);
      if (!order.length) { wrong.push(name + ": the page counts no place"); continue; }
      if (places.length <= (isPhone ? 6 : 12)) full.forEach((one, number) => { const hours = seen.hours[order.indexOf(one.place)]; if (!hours) wrong.push(`${name}: no hours from ${places[number].name}`); else { const off = hours.map((minutes, hour) => [Math.abs(minutes - own[number].hours[hour]), hour]).sort((a, b) => b[0] - a[0])[0]; if (off[0]) wrong.push(`${name} from/to ${places[number].name}: ${hours[off[1]]} min at ${off[1]} h, full search ${own[number].hours[off[1]]}`); } });
      if (expected === null ? seen.value !== null : seen.value === null || Math.abs(seen.value - expected) > 0.1) wrong.push(`${name}: shown ${seen.value === null ? "none" : seen.value.toFixed(1)}, expected ${expected === null ? "none" : expected.toFixed(1)}`);
      if (!seen.isSelected || !seen.card) wrong.push(name + ": the tap opens no card");
      else if (expected !== null) { const minutes = Math.round(expected), hour = Math.floor(minutes / 60), text = new RegExp(`\\b${minutes}\\s*min` + (hour ? `|\\b${hour}\\s*h` : "")); if (!text.test(seen.card)) wrong.push(`${name}: the card says "${seen.card.slice(0, 80)}", expected ${minutes} min`); }
      if (colours && expected !== null) { const step = BORDERS.findIndex((border) => expected < border), near = BORDERS.some((border) => Math.abs(border - expected) < 0.1); if (!near && seen.ink !== colours[step]) wrong.push(`${name}: painted ${seen.ink}, expected ${colours[step]}`); }
      if (!isKnown && places.length === 1 && active < 0 && view.direction === "from" && view.ticketMode === "all" && PLAUSIBLE[name] && !(expected >= PLAUSIBLE[name][0] && expected <= PLAUSIBLE[name][1])) wrong.push(`${name}: ${expected} min is not plausible`);
      values[name] = expected; compared++; shown.push(name + " " + (expected === null ? "none" : Math.round(expected)));
    }
    check(title, !wrong.length && compared > 0, wrong.length ? wrong.slice(0, 6).join("; ") + (wrong.length > 6 ? `; ${wrong.length} in all` : "") : shown.join(", ")); return values;
  }
  // While the map moves: which share of a grid of points in view lies on a coloured tile, looked at about ten times a second. Only points in the box
  // count, which must be land with tiles everywhere. Returns the samples: { coloured: 0 to 1, count }.
  const watchColours = (box) => page.evaluate((box) => {
    const { map, mapView, regionMap } = germanyTravelTimes, canvas = mapView.hexagonCanvas, container = map.getContainer(), height = (degrees) => Math.log(Math.tan(Math.PI / 4 + degrees * Math.PI / 360)), samples = globalThis.checkSamples = [], sheet = document.createElement("canvas"); sheet.width = 24; sheet.height = 16; const small = sheet.getContext("2d", { willReadFrequently: true });
    clearInterval(globalThis.checkTimer); globalThis.checkTimer = setInterval(() => {
      const drawn = regionMap.drawn(); if (!drawn) return; let count = 0, coloured = 0; small.clearRect(0, 0, 24, 16);      // one pixel per point is copied, not the whole picture read: that would slow the page and give it time
      for (let across = 0.5; across < 24; across++) for (let down = 0.5; down < 16; down++) {
        const { lng, lat } = map.unproject([across / 24 * container.clientWidth, down / 16 * container.clientHeight]); if (lat < box[0] || lat > box[2] || lng < box[1] || lng > box[3]) continue; count++;
        const x = Math.floor((lng - drawn.box.west) / (drawn.box.east - drawn.box.west) * canvas.width), y = Math.floor((height(drawn.box.north) - height(lat)) / (height(drawn.box.north) - height(drawn.box.south)) * canvas.height);
        if (x >= 0 && x < canvas.width && y >= 0 && y < canvas.height) small.drawImage(canvas, x, y, 1, 1, across - 0.5, down - 0.5, 1, 1);
      }
      const pixels = small.getImageData(0, 0, 24, 16).data; for (let at = 0; at < pixels.length; at += 4) if (pixels[at + 3] && Math.max(pixels[at], pixels[at + 1], pixels[at + 2]) - Math.min(pixels[at], pixels[at + 1], pixels[at + 2]) > 20) coloured++;
      if (count > 20) samples.push({ at: Math.round(performance.now()), coloured: coloured / count, count });
    }, 100);
  }, box);
  const samplesSoFar = () => page.evaluate(() => globalThis.checkSamples), endWatching = () => page.evaluate(() => { clearInterval(globalThis.checkTimer); return globalThis.checkSamples; });
  let touch = null; const finger = async (type, x, y) => { touch ||= await context.newCDPSession(page); await touch.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] }); };
  // Drags the map by so many points, slowly enough for a hand, and holds it for a moment before letting go. whileHeld: what to ask then.
  async function drag(dx, dy, whileHeld) {
    const box = await page.evaluate(() => { const box = germanyTravelTimes.map.getContainer().getBoundingClientRect(); return [box.left + box.width / 2, box.top + box.height / 2]; }), from = [box[0] - dx / 2, box[1] - dy / 2], steps = 25;
    if (isPhone) await finger("touchStart", ...from); else { await page.mouse.move(...from); await page.mouse.down(); }
    for (let step = 1; step <= steps; step++) { const x = from[0] + dx * step / steps, y = from[1] + dy * step / steps; if (isPhone) await finger("touchMove", x, y); else await page.mouse.move(x, y); await sleep(25); }
    let answer = null; if (whileHeld) { await sleep(1500); answer = await whileHeld(); } if (isPhone) await finger("touchEnd"); else await page.mouse.up(); return answer;
  }
  const percent = (share) => Math.round(100 * share) + "%", closeCard = () => page.evaluate(() => { if (!document.getElementById("selectionCard").hidden) document.getElementById("selectionClose").click(); });
  async function checkMoving() {                         // with one place, Berlin
    if (isPhone && engineName !== "chromium") { say("note    dragging with a finger can only be imitated in Chromium"); return; }
    const GERMANY = [48.6, 8.6, 52.8, 12.0], BAVARIA = [48.0, 10.7, 49.7, 12.2]; await closeCard();
    await jump([51.0, 10.2], 8); await settle(); await watchColours(GERMANY); const held = [], from = Date.now(); for (const dy of [-420, -420, 420, 420, 420]) held.push(await drag(0, dy, async () => (await samplesSoFar()).slice(-1)[0])); await endWatching();
    check("while the map is dragged and held, what comes into view is coloured", held.every((one) => one && one.coloured > 0.95), held.map((one) => (one ? percent(one.coloured) : "nothing")).join(", ") + ` after ${((Date.now() - from) / 5000).toFixed(1)} s each`);
    if (!isPhone) {
      await jump([50.6, 10.2], 10); await settle(); await page.mouse.move(850, 400); await watchColours(GERMANY); for (let step = 0; step < 30; step++) { await page.mouse.wheel(0, 100); await sleep(100); } const late = (await samplesSoFar()).slice(-5); await endWatching();
      check("while the wheel zooms out, the map is coloured before the wheel stops", late.length > 0 && late.reduce((sum, one) => sum + one.coloured, 0) / late.length > 0.9, late.map((one) => percent(one.coloured)).join(", ")); await settle();
    }
    // The whole country coloured, then in on a city and several screens on: nothing that had a colour may lose it.
    await jump([51.2, 10.4], isPhone ? 4.8 : 5.6); await settle(); await sleep(1000); await watchColours(BAVARIA); await page.evaluate(() => germanyTravelTimes.map.flyTo({ center: [11.5, 48.3], zoom: 10, duration: 1500 })); await sleep(1800); for (let step = 0; step < 6; step++) await drag(0, isPhone ? 420 : 480); await sleep(300);
    const all = await endWatching(), worst = Math.min(1, ...all.map((one) => one.coloured)), poor = all.filter((one) => one.coloured < 0.97); check("in from the coloured country to a city and several screens on: no coloured spot turns grey", all.length > 10 && !poor.length, `${all.length} looks, least ${percent(worst)} coloured, ${poor.length} looks under 97%`); await settle();
  }
  async function add(place) {
    await page.fill("#searchInput", place.name); const found = await until(() => [...document.querySelectorAll("#searchResults button")].some((one) => one.innerText.trim() === "＋"), 20); if (found === null) return null; await sleep(300);
    const button = page.locator("#searchResults button", { hasText: "＋" }).first(), from = Date.now(); if (isPhone) await button.tap(); else await button.click();
    await until((count) => germanyTravelTimes.state.places.length === count, 10, place.count); const coloured = await until((count) => germanyTravelTimes.countedPlaces() === count && germanyTravelTimes.drawn() && germanyTravelTimes.drawn().coloured > 0, 120, place.count), view = coloured === null ? null : (Date.now() - from) / 1000; await settle();
    return { view, done: (Date.now() - from) / 1000 };
  }
  const choose = async (group, value) => { await panel(true); await press(`#${group} button[data-value="${value}"]`); await sleep(100); const took = await settle(); await panel(false); return took; };
  const chip = async (name) => { await panel(true); const button = page.locator("#daypartBar .chip", { hasText: name }).first(); if (isPhone) await button.tap(); else await button.click(); await settle(); await panel(false); };
  page.on("dialog", (dialog) => dialog.accept(dialog.type() === "prompt" ? "My check list" : undefined).catch(() => {}));
  const reload = async (to = pageAddress) => { asked.length = 0; const from = Date.now(); await page.goto("about:blank"); await page.goto(to, { waitUntil: "commit" }); const map = await until(() => globalThis.germanyTravelTimes && germanyTravelTimes.drawn() && germanyTravelTimes.drawn().count > 0, 90); return { map: map === null ? null : (Date.now() - from) / 1000 }; };
  const shoot = async (name) => { fs.mkdirSync(screenshots, { recursive: true }); await page.screenshot({ path: path.join(screenshots, `region-page-${size}-${name}.png`) }); };
  try {
    // --- first visit, no place
    const first = await reload(); check("the map is there with its tiles", first.map !== null, first.map === null ? await textOf("#startNote") : first.map.toFixed(1) + " s"); if (first.map === null) return;
    await sleep(1500); const start = await picture(), legend = await textOf("#legendNote");
    check("before any place the tiles are grey and the legend says what to do", start.painted > 0.05 && start.coloured < 0.01 && /Choose a place/.test(legend), { ...start, legend: legend.slice(0, 60) }); await shoot("1-start");
    dayparts = await page.evaluate(() => structuredClone(germanyTravelTimes.state.dayparts));
    colours = await page.evaluate(() => { const parts = [...document.querySelectorAll("#legendScale .legendBar span")].map((one) => getComputedStyle(one).backgroundColor.match(/\d+/g).slice(0, 3).map((part) => Number(part).toString(16).padStart(2, "0")).join("")); return parts.length === 15 || parts.length === 16 ? parts.map((one) => "#" + one) : null; }); check("the legend shows a colour for every step", Boolean(colours));
    // --- one place
    const one = await add({ ...PLACES[0], count: 1 }); check("a searched place is added and the view is coloured", Boolean(one && one.view !== null), one ? `view ${one.view === null ? "never" : one.view.toFixed(1) + " s"}, complete ${one.done.toFixed(1)} s` : "nothing found"); if (!one) return;
    const after = await picture(); check("the tiles in view are painted in the colours of the scale", after.coloured > 0.9, after); await shoot("2-one-place");
    const usualValues = options.includes("moving") ? {} : await compare(answers ? "one place, from it: every point as in the full search" : "one place, from it: plausible, card and colour fit", isQuick ? QUICK : Object.keys(POINTS), PLACES.slice(0, 1));
    if (options.includes("values")) {      // every hour of every point, both directions, every kind of day
      const all = Object.keys(POINTS); await choose("directionSwitch", "to"); await compare("one place, to it: every point", all, PLACES.slice(0, 1)); await choose("directionSwitch", "from");
      for (const value of kinds.slice(1)) { await choose("kindOfDaySwitch", value); await compare(`"${value}": every point`, all, PLACES.slice(0, 1)); } check("no script errors", !errors.length, errors.slice(0, 3)); return;
    }
    if (!isQuick) await checkMoving(); if (options.includes("moving")) return;
    // --- a tour
    const times = []; for (const [point, zoom] of [[[59.33, 18.06], 7], [[50.85, 4.35], 8], [[52.5, 13.4], 5], [[48.14, 11.56], 9], [[55.67, 12.57], 11], [[53.35, -6.25], 7], [[51.2, 10.4], 5.3]].slice(isQuick ? 5 : 0)) { await jump(point, zoom); const took = await settle(); times.push(took === null ? "never" : took.toFixed(1)); }
    check("after every jump across Europe the view is completed", !times.includes("never"), times.join(", ") + " s");
    // --- parts of the day and the filter: no new search
    const searches = () => page.evaluate(() => germanyTravelTimes.regionMap.state.searchSeconds.length), before = await searches(), part = dayparts.findIndex((daypart) => /morning/i.test(daypart.name)); 
    if (part >= 0 && !isQuick) { await chip(dayparts[part].name); await compare(`"${dayparts[part].name}" alone`, FEW.slice(0, 4), PLACES.slice(0, 1), undefined, part); await chip("Overall"); }
    await jump([51.2, 10.4], 6); await settle(); const mark = () => page.evaluate(() => germanyTravelTimes.pictureMark()), unfiltered = await mark(); await page.evaluate(() => { const slider = document.getElementById("filterSlider"); slider.value = String(Math.round(slider.max / 3)); slider.dispatchEvent(new Event("input", { bubbles: true })); slider.dispatchEvent(new Event("change", { bubbles: true })); }); await sleep(700);
    const filtered = await mark(); await page.evaluate(() => { const slider = document.getElementById("filterSlider"); slider.value = slider.max; slider.dispatchEvent(new Event("input", { bubbles: true })); slider.dispatchEvent(new Event("change", { bubbles: true })); }); await sleep(700);
    check("the filter changes the picture and gives it back", filtered !== unfiltered && await mark() === unfiltered); check("parts of the day and the filter need no new search", await searches() === before);
    // --- the other direction, kinds of day, ticket
    const toSide = await choose("directionSwitch", "to"); check("the other direction is worked out", toSide !== null, toSide === null ? undefined : toSide.toFixed(1) + " s"); await compare("one place, to it", LOOKS, PLACES.slice(0, 1)); await choose("directionSwitch", "from");
    for (const [group, usual] of [["kindOfDaySwitch", "weekday"], ["ticketSwitch", "all"]]) { const offered = await page.evaluate((id) => [...document.querySelectorAll(`#${id} button`)].map((button) => button.dataset.value), group); for (const value of offered.filter((other) => other !== usual)) { const took = await choose(group, value); check(`"${value}" is worked out`, took !== null, took === null ? await textOf("#statusLine") : took.toFixed(1) + " s"); if (took !== null) { const own = await compare(`"${value}"`, LOOKS, PLACES.slice(0, 1)); if (group === "ticketSwitch") check("with fewer trips allowed no trip is faster", Object.entries(own).every(([name, minutes]) => minutes === null || usualValues[name] === null || usualValues[name] === undefined || minutes >= usualValues[name] - 0.1), LOOKS.map((name) => `${name} ${usualValues[name] === null ? "none" : Math.round(usualValues[name])} > ${own[name] === null ? "none" : Math.round(own[name])}`).join(", ")); } await choose(group, usual); } if (offered.length < 2) say(`note    ${group}: nothing to choose on this page`); }
    // --- three places, weights
    const others = isQuick ? PLACES.slice(1, 2) : PLACES.slice(1), chosen = [PLACES[0], ...others]; for (const [number, place] of others.entries()) { const more = await add({ ...place, count: number + 2 }); check(`${place.name} is added as place ${number + 2}`, Boolean(more && more.view !== null), more ? `view ${more.view === null ? "never" : more.view.toFixed(1) + " s"}, complete ${more.done.toFixed(1)} s` : "nothing found"); }
    await compare(`${chosen.length} places`, isQuick ? LOOKS : [...FEW, "Stockholm", "Dublin", "Helsinki"], chosen); await shoot("3-several-places"); const weights = [1, 3, 1].slice(0, chosen.length);
    await panel(true); await page.locator("#placesList .placeRow input[type=number]").nth(1).fill("3"); await sleep(300); await settle(); await panel(false); await compare("a weight of 3 for the second place", LOOKS.slice(0, 4), chosen, weights);
    // --- the next visit
    const kept = await until(async () => (await germanyTravelTimes.regionMap.usageOfKept()).count >= 2, 60); check("the searches are kept in the browser", kept !== null);
    const second = await reload(); const complete = await settle(); check("the next visit has the places, the weights and the colours again", second.map !== null && complete !== null && await page.evaluate(() => germanyTravelTimes.state.places.map((place) => place.weight).join()) === weights.join(), `map ${second.map === null ? "never" : second.map.toFixed(1)} s, then complete ${complete === null ? "never" : complete.toFixed(1)} s`);
    check("it needs no new search", await searches() === 0 && !asked.some((name) => /^regionsearch|^regionhelper/.test(name)), await searches()); await compare("its values are the same", LOOKS.slice(0, 4), chosen, weights);
    // --- a list of one's own
    if (!isQuick) {
      await panel(true); await press("#listSave"); await sleep(400); await press("#placesClear"); await sleep(400); const isEmpty = await page.evaluate(() => germanyTravelTimes.state.places.length === 0); await reload(); await sleep(1500); await panel(true);
      const option = await page.evaluate(() => { const found = [...document.querySelectorAll("#listSelect option")].find((one) => one.textContent.startsWith("My check list")); return found ? found.value : null; }); if (option) await page.selectOption("#listSelect", option); await sleep(300); await settle(); await panel(false);
      check("a list of one's own is kept, survives a reload and brings places and weights back", isEmpty && option !== null && await page.evaluate(() => germanyTravelTimes.state.places.map((place) => place.weight).join()) === weights.join()); await compare("its values", LOOKS.slice(0, 4), chosen, weights);
    }
    // --- a place is removed, then all
    await panel(true); await (isPhone ? page.locator("#placesList .placeRow button[title=Remove]").nth(1).tap() : page.locator("#placesList .placeRow button[title=Remove]").nth(1).click()); await sleep(200); await settle(); await panel(false); await compare("without the second place", LOOKS.slice(0, 4), chosen.filter((place, number) => number !== 1));
    // --- a file that does not come
    blocked = /\/[abc]-[^/]+\.bin$/; const lost = await reload(); await sleep(4000); await jump([61.5, 15.5], 9); await sleep(20000); const said = [await textOf("#startNote"), await textOf("#failureNote"), await textOf("#statusLine")].join(" | "); blocked = null;
    check("when tile files do not come, the page says so", blockedCount > 0 && /connection|try again|download/i.test(said), said.slice(0, 160)); check("it says so in words for visitors, without addresses of program files", !/https?:|\.js\b/.test(said)); await shoot("4-no-connection");
    const again = page.locator("button", { hasText: /try again/i }).first(); if (await again.isVisible().catch(() => false)) { if (isPhone) await again.tap(); else await again.click(); } await sleep(1500); await until(() => Boolean(globalThis.germanyTravelTimes), 60); const recovered = await settle(60); if (recovered === null) { await reload(); }
    check("it goes on when the connection is back" + (recovered === null ? "" : " (without a reload by hand)"), recovered !== null || await settle(60) !== null, lost.map === null ? "no map while blocked" : undefined);
    // --- a list by its link
    if (longList) {
      await page.evaluate(() => { localStorage.clear(); }); const opened = await reload(pageAddress + "#list=" + longList.link), from = Date.now(), took = opened.map === null ? null : await until((count) => germanyTravelTimes.state.places.length === count, 30, longList.places.length) === null ? null : await settle(300);
      check(`the link to "${longList.name}" opens the list and finishes`, took !== null, took === null ? await textOf("#statusLine") : `${longList.places.length} places, ${((Date.now() - from) / 1000).toFixed(1)} s`); await shoot("5-list"); if (took !== null) await compare("its values are the weighted mean of the single places", FEW, longList.places, longList.places.map((place) => place.weight));
    }
    // --- a link that carries a view
    if (viewList) {
      await page.evaluate(() => { localStorage.clear(); }); const wantedDay = kinds.includes("saturday") ? "saturday" : "weekday", opened = await reload(pageAddress + `#list=${viewList.link}&direction=to&day=${wantedDay}&daypart=morning`), took = opened.map === null || await until((count) => germanyTravelTimes.state.places.length === count, 30, viewList.places.length) === null ? null : await settle(200), view = await page.evaluate(() => { const { direction, kindOfDay, dayparts, activeDaypart } = germanyTravelTimes.state; return [direction, kindOfDay, (dayparts[activeDaypart] || {}).name].join(); });
      check("a link with a view opens the list with direction, day and part of the day", took !== null && view === `to,${wantedDay},Morning`, view + (took === null ? ", not finished" : `, ${viewList.places.length} places, ${took.toFixed(1)} s`)); if (took !== null && answers) await compare("the values of the linked view", FEW.slice(0, 3), viewList.places, viewList.places.map((place) => place.weight), await page.evaluate(() => germanyTravelTimes.state.activeDaypart)); await chip("Overall");
      check("the address names the view shown", /list=/.test(page.url()) && /direction=to/.test(page.url()) && !/daypart=/.test(page.url()), new URL(page.url()).hash);
    }
    // --- all places gone
    await panel(true); await press("#placesClear"); await sleep(800); await panel(false); const empty = await picture(); check("\"Clear\" leaves grey tiles and no place", await page.evaluate(() => germanyTravelTimes.state.places.length) === 0 && empty.coloured < 0.01 && empty.painted > 0.05, empty);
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
    const settingsText = fs.readFileSync(pageFile(pageRoot, "settings.js"), "utf8"), listOf = (name) => [...(new RegExp(`export const ${name} = \\[([\\s\\S]*?)\\];`).exec(settingsText) || ["", ""])[1].matchAll(/key: "(\w+)"/g)].map((one) => one[1]), kinds = listOf("KINDS_OF_DAY"), tickets = listOf("TICKET_MODES");
    const lists = fs.existsSync(path.join(pageRoot, "lists.json")) ? readJson(path.join(pageRoot, "lists.json")).lists : [], asList = (list) => list && { name: list.name, link: list.name.split(":")[0].trim().toLowerCase().replace(/\s+/g, "-"), places: list.places.map((place) => ({ name: place.name, point: [place.latitude, place.longitude], weight: place.weight ?? 1 })) }, longList = asList(lists[0]), viewList = asList(lists.find((one) => one.places.length === 8));
    const ask = (kindOfDay, ticketMode, direction, place, points) => ({ kindOfDay, ticketMode, direction, place: place.point, point: place.point, points }), few = pick(FEW);
    const questions = options.includes("values") ? [ask("weekday", "all", "from", PLACES[0], POINTS), ask("weekday", "all", "to", PLACES[0], POINTS), ...kinds.slice(1).map((kind) => ask(kind, "all", "from", PLACES[0], POINTS))] : [...PLACES.map((place) => ask("weekday", "all", "from", place, POINTS)), ask("weekday", "all", "to", PLACES[0], few), ...kinds.filter((kind) => kind !== "weekday").map((kind) => ask(kind, "all", "from", PLACES[0], few)), ...tickets.filter((ticket) => ticket !== "all").map((ticket) => ask("weekday", ticket, "from", PLACES[0], few)), ...(viewList ? viewList.places.map((place) => ask(kinds.includes("saturday") ? "saturday" : "weekday", "all", "to", place, few)) : []), ...(longList ? longList.places.map((place) => ask("weekday", "all", "from", place, few)) : [])], mark = site && createHash("sha256").update(JSON.stringify(questions)).update(fs.readFileSync(path.join(site, "countries.json"))).update(fs.readFileSync(path.join(site, "manifest.json"))).digest("hex");
    if (site) { const versions = (folder) => Object.entries(readJson(path.join(folder, "countries.json")).countries).map(([key, country]) => key + " " + country.version).join(); check("the page and the whole timetables are of the same data", versions(pageRoot) === versions(site)); }
    let kept = keptFile && fs.existsSync(keptFile) ? readJson(keptFile) : null; if (kept && kept.mark !== mark) kept = null;
    const answers = !site ? null : kept ? new Map(kept.answers) : fullSearch(questions); if (site && keptFile && !kept) fs.writeFileSync(keptFile, JSON.stringify({ mark, answers: [...answers] }));
    for (const size of sizes.length ? sizes : ["laptop", "phone"]) await visit(size, answers, isQuick ? null : longList, viewList, kinds);
  } catch (error) { check("the check runs to its end", false, error.stack); } finally { server.kill(); }
  failed = outcomes.filter((one) => !one.passed); console.log(failed.length ? `\nFAILED: ${failed.length} of ${outcomes.length}\n` + failed.map((one) => `  ${one.sizeNow} ${one.name}`).join("\n") : `\nPASSED: ${outcomes.length} checks, ${engineName}`); process.exitCode = failed.length ? 1 : 0;
})();
