// The other direction worked out in advance (web/ahead.js): it is there at once and with the same values, nothing of it shows before, any action stops it,
// and it does not begin with data saving, on a mobile network, a low battery, little memory, a long list, a phone that tells none of this, or for the example.
//     node checks/site/ahead_check.js <site folder> <page, e.g. trial/> [laptop|phone] [rounds of random changes, default 25]   (on trial: the check turns it on)
// The folder holds the packed page. Chromium only: the other browsers do not tell what the brakes ask for. In half of the random changes the walks of a place come late.
const { chromium } = require("playwright"), fs = require("fs"), path = require("path"), { serve, address } = require("./serve.js"), [site, start = "", size = "laptop", rounds = "25"] = process.argv.slice(2), folder = site && path.join(site, start);
if (!folder) { console.log("The folder of the site is missing"); process.exit(2); }
const isPhone = size === "phone", START = ".then(() => walksFrom(position, isHome))", LATE = ".then(() => new Promise((go) => setTimeout(go, 1500)))", errors = [];
let failed = 0, count = 0; const check = (name, passed, detail) => { count++; if (!passed) failed++; console.log(`${passed ? "ok     " : "FAILED "} ${name}: ${JSON.stringify(detail)}`); };
const CLOCK = new Date();
const POINTS = [["Kassel", 51.3127, 9.4797], ["Frankfurt", 50.107, 8.663], ["Leipzig", 51.345, 12.381], ["Hamburg", 53.553, 10.006], ["Stuttgart", 48.784, 9.182]];
(async () => {
  const server = await serve(site, { withExample: true }), browser = await chromium.launch();
  async function open(device = {}, isLate = false, hasExample = false, hash = "#example=off&trials=1&ahead=on") {
    const context = await browser.newContext(isPhone ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1366, height: 800 } }), page = await context.newPage(); page.on("pageerror", (error) => errors.push(error.message));
    await page.clock.setFixedTime(CLOCK);      // "Now" changes with the clock, and the pages compared here are asked minutes apart
    await page.addInitScript((told) => {
      const put = (name, value) => Object.defineProperty(navigator, name, { value, configurable: true }), connection = Object.assign(new EventTarget(), { type: "wifi", effectiveType: "4g", saveData: false }, told.connection);
      put("deviceMemory", told.memory === undefined ? 8 : told.memory || undefined); put("connection", told.isSilent ? undefined : connection); navigator.getBattery = told.isSilent ? undefined : async () => ({ charging: false, level: told.battery || 0.8 });
    }, device);
    await context.route((url) => !address.includes(url.hostname), (route) => route.abort());
    if (isLate) await context.route("**/tileworker.js", (route) => route.fulfill({ contentType: "text/javascript", body: fs.readFileSync(path.join(folder, "tileworker.js"), "utf8").replace(START, LATE + START) }));
    await page.goto(address + start + (hasExample ? "#trials=1&ahead=on" : hash)); await page.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady(), null, { timeout: 60000 });
    await page.evaluate((points) => {
      const g = germanyTravelTimes, r = g.regionMap;
      globalThis.press = (selector, number) => { const button = document.querySelectorAll(selector + " button")[number]; for (const type of ["pointerdown", "pointerup"]) button.dispatchEvent(new PointerEvent(type, { bubbles: true })); button.click(); };
      globalThis.setPlaces = async (numbers) => { const own = numbers.map((number) => points[number]); await r.tiles.bring(own.map((one) => [one[1], one[2]])); g.state.places = own.map(([name, latitude, longitude]) => { const tile = r.tiles.at(latitude, longitude); return { identifierText: r.tiles.idText(tile), tile, name, weight: 1 }; }); g.map.jumpTo({ center: [10.2, 51.2], zoom: 5.8 }); press("#kindOfDaySwitch", 3); press("#kindOfDaySwitch", 0); };
      globalThis.isReadyAhead = () => { const whole = new Map(); let chunks = 0; if (!r.state.isDone) return false; for (const [region, name] of r.chunksInView()) { chunks++; for (const key of r.chunks.get(region)[name].minutes.keys()) whole.set(key, (whole.get(key) || 0) + 1); } return [...whole.values()].filter((times) => times === chunks).length >= 2 * g.state.places.length; };
      // Every value of every tile in view, to a thousandth of a minute.
      globalThis.sum = () => { let hash = 0, count = 0; for (const [region, name] of [...new Set(r.chunksInView().map((one) => one.join()))].sort().map((one) => one.split(","))) for (const value of r.valuesOf(r.chunks.get(Number(region))[name]) || [-2]) { count++; hash = (hash * 31 + (value !== value ? -1 : Math.round(value * 1000))) | 0; } return count + "/" + hash; };
    }, POINTS);
    return { context, page };
  }
  const done = (page) => page.waitForTimeout(150).then(() => page.waitForFunction(() => { const g = germanyTravelTimes; return g.regionMap.state.isDone && g.isComplete() && !g.regionMap.searchesLeft(); }, null, { timeout: 90000, polling: 30 })).then(() => true, () => false);
  const preparing = (page, timeout = 30000) => page.waitForFunction(() => germanyTravelTimes.regionMap.isPreparing(), null, { timeout, polling: 5 }).then(() => true, () => false);

  // The brakes
  const allowed = isPhone ? 1 : 3, some = (length) => Array.from({ length }, (nothing, number) => number);
  for (const [name, device, places] of [["data saving", { connection: { saveData: true } }, 1], ["mobile network", { connection: { type: "cellular" } }, 1], ["slow line", { connection: { effectiveType: "3g" } }, 1], ["low battery", { battery: 0.2 }, 1], ["little memory", { memory: 4 }, 1], ["one place too many", {}, allowed + 1], ...(isPhone ? [["a phone that tells nothing", { memory: 0, isSilent: true }, 1]] : [])]) {
    const { context, page } = await open(device); await page.evaluate((numbers) => setPlaces(numbers), some(places)); const isDone = await done(page), isBegun = await preparing(page, 12000); check("not begun, " + name, isDone && !isBegun, { isDone, isBegun }); await context.close();
  }

  if (/startsWithExample: true/.test(require("node:fs").readFileSync(require("node:path").join(folder, "settings.js"), "utf8"))) { const { context, page } = await open({}, false, true), isShown = await page.waitForFunction(() => germanyTravelTimes.state.places.length === 1 && germanyTravelTimes.regionMap.state.isDone, null, { timeout: 30000 }).then(() => true, () => false), isBegun = await preparing(page, 12000); check("not begun, the example nobody chose", isShown && !isBegun, { isShown, isBegun }); await context.close(); }

  // Ready before the press: at once, the same values, and nothing of it to be seen before
  const reference = await open({ connection: { saveData: true } }), valuesOf = async (numbers, direction, kind) => { const { page } = reference; await page.evaluate(async ([numbers, direction, kind]) => { await setPlaces(numbers); press("#directionSwitch", direction); press("#kindOfDaySwitch", kind); }, [numbers, direction, kind]); return await done(page) ? page.evaluate(() => sum()) : "never finished"; };
  for (const places of isPhone ? [1] : [1, 3]) {
    const { context, page } = await open(); await page.evaluate((numbers) => setPlaces(numbers), some(places)); await done(page); await page.waitForTimeout(300);
    const look = () => page.evaluate(() => [document.getElementById("statusLine").textContent, document.getElementById("calculationNow").textContent, document.getElementById("calculationList").textContent, sum()].join("|")), before = await look();
    const isReady = await page.waitForFunction(() => isReadyAhead(), null, { timeout: 90000, polling: 50 }).then(() => true, () => false), isSame = before === await look();
    const kept = await page.evaluate(async () => { let found = 0; for (const name of await caches.keys()) if (name.endsWith("kept-searches")) found += (await (await caches.open(name)).keys()).filter((one) => /search\/.*(from|to)%7C/.test(one.url)).length; return found; });
    const milliseconds = await page.evaluate(async () => { const { regionMap } = germanyTravelTimes, from = performance.now(); press("#directionSwitch", 1); for (;;) { await new Promise((next) => requestAnimationFrame(next)); const drawn = regionMap.drawn(); if (drawn.at > from && drawn.coloured === drawn.count && regionMap.state.isDone || performance.now() - from > 30000) return Math.round(performance.now() - from); } });
    await done(page); const values = await page.evaluate(() => sum()), expected = await valuesOf(some(places), 1, 0);
    check(`ready before the press, ${places} place(s)`, isReady && isSame && milliseconds < 1000 && values === expected && kept <= places, { isReady, isSame, kept, milliseconds, isSameValues: values === expected }); await context.close();
  }

  // The card's own questions (aside.js, here the four days behind "More") are answered as well right after it; nothing is prepared meanwhile
  { const { context, page } = await open(); await page.evaluate(() => setPlaces([0])); await done(page);
    const isReady = await page.waitForFunction(() => isReadyAhead(), null, { timeout: 90000, polling: 50 }).then(() => true, () => false);
    const answer = await page.evaluate(async () => { const { regionMap, map } = germanyTravelTimes, lngLat = { lng: 9.741, lat: 52.3765 }, from = performance.now(), rows = () => [...document.querySelectorAll("#weekBox .weekRow")].filter((row) => !row.classList.contains("isComing")).length; map.fire("click", { lngLat, point: map.project(lngLat), originalEvent: new MouseEvent("click") }); let isPreparing = false;
      while (rows() < 4 && performance.now() - from < 40000) { await new Promise((next) => setTimeout(next, 30)); const more = document.getElementById("moreButton"); if (!more.hidden && more.getAttribute("aria-expanded") !== "true") more.click(); isPreparing ||= regionMap.isPreparing() && !isReadyAhead(); }
      return { rows: rows(), milliseconds: Math.round(performance.now() - from), isPreparing }; });
    check("the card's four days right after it", isReady && answer.rows === 4 && !answer.isPreparing, { isReady, ...answer }); await context.close(); }

  // The card's extra search with longer changes for the last trip: it gets its answer beside what was prepared, and the press shows the right map after it and in the middle of it
  for (const isInTheMiddle of [false, true]) { const { context, page } = await open(); await page.evaluate(() => setPlaces([0])); await done(page);
    const isReady = await page.waitForFunction(() => isReadyAhead(), null, { timeout: 90000, polling: 50 }).then(() => true, () => false);
    const extra = await page.evaluate(async (isInTheMiddle) => { const { regionMap, map, state } = germanyTravelTimes, lngLat = { lng: 8.7745, lat: 50.819 }, from = performance.now(), more = document.getElementById("moreButton"); map.fire("click", { lngLat, point: map.project(lngLat), originalEvent: new MouseEvent("click") });
      const isExtra = (key) => key.endsWith("|longer"), key = () => regionMap.asideKeys().find(isExtra), isThere = () => Boolean(key() && (regionMap.tripsAt(key(), state.selection.tile) || {}).trips), now = () => regionMap.asideNow();
      while (!(isInTheMiddle ? now() && isExtra(now().key) : isThere()) && performance.now() - from < 40000) { await new Promise((next) => setTimeout(next, 20)); if (!more.hidden && more.getAttribute("aria-expanded") !== "true") more.click(); }
      return { isAsked: Boolean(key()), isThere: isThere(), milliseconds: Math.round(performance.now() - from) }; }, isInTheMiddle);
    await page.evaluate(() => press("#directionSwitch", 1)); await done(page); await page.waitForTimeout(500); await page.evaluate(() => { document.getElementById("selectionClose").click(); germanyTravelTimes.map.jumpTo({ center: [10.2, 51.2], zoom: 5.8 }); });      // the tap moved the map, and a chosen spot has finer tiles around it
    const isDone = await done(page), values = await page.evaluate(() => sum()), expected = await valuesOf([0], 1, 0);
    check("the extra search of the last trip, the press " + (isInTheMiddle ? "in the middle of it" : "after it"), isReady && extra.isAsked && extra.isThere !== isInTheMiddle && isDone && values === expected, { isReady, ...extra, isDone, isSameValues: values === expected }); await context.close(); }

  // A map with longer change times: what is prepared has them as well
  { const { context, page } = await open(), longer = (page) => page.evaluate(() => { const box = document.getElementById("longerChanges"); box.checked = true; box.dispatchEvent(new Event("change")); });
    await page.evaluate(() => setPlaces([0])); await done(page); const usual = await page.evaluate(() => sum()); await longer(page); await done(page); const slower = await page.evaluate(() => sum());
    const isReady = await page.waitForFunction(() => isReadyAhead(), null, { timeout: 90000, polling: 50 }).then(() => true, () => false), milliseconds = await page.evaluate(async () => { const { regionMap } = germanyTravelTimes, from = performance.now(); press("#directionSwitch", 1); while (!(regionMap.state.isDone && regionMap.isPrepared([]) && !regionMap.searchesLeft()) && performance.now() - from < 30000) await new Promise((next) => setTimeout(next, 10)); return Math.round(performance.now() - from); });
    await done(page); const values = await page.evaluate(() => sum()), other = await open({ connection: { saveData: true } }); await other.page.evaluate(() => setPlaces([0])); await longer(other.page); await other.page.evaluate(() => press("#directionSwitch", 1)); await done(other.page); const expected = await other.page.evaluate(() => sum());
    check("a map with longer change times", isReady && slower !== usual && milliseconds < 1500 && values === expected, { isReady, isOther: slower !== usual, milliseconds, isSameValues: values === expected }); await other.context.close(); await context.close(); }

  // Any action stops it at once; afterwards it begins again
  { const { context, page } = await open(); await page.evaluate(() => setPlaces([0])); await done(page);
    for (const [name, act] of [["key", () => page.keyboard.press("Shift")], ...(isPhone ? [["touch", () => page.touchscreen.tap(200, 250)]] : [["wheel", () => page.mouse.move(800, 300).then(() => page.mouse.wheel(0, 40))], ["press on the map", () => page.mouse.click(800, 300)]])]) {
      const isBegun = await preparing(page); await page.waitForTimeout(100); const wasPreparing = await page.evaluate(() => germanyTravelTimes.regionMap.isPreparing()); await act(); const isStopped = await page.evaluate(() => !germanyTravelTimes.regionMap.isPreparing());
      check("stopped by a " + name, isBegun && wasPreparing && isStopped, { isBegun, wasPreparing, isStopped }); }
    check("begins again after a pause", await preparing(page), {}); await context.close(); }

  // Random changes at random moments while it prepares: always finished, always the values of a page that prepares nothing
  let seed = 11; const random = (below) => (seed = seed * 48271 % 2147483647) % below; const known = new Map();
  for (const isLate of [false, true]) {
    const { context, page } = await open({}, isLate); let places = [0], direction = 0, kind = 0, wrong = 0, unfinished = 0, during = 0; await page.evaluate(() => setPlaces([0])); await done(page);
    for (let round = 0; round < Math.ceil(rounds / 2); round++) {
      if (await preparing(page, 5000)) { await page.waitForTimeout(random(2500)); if (await page.evaluate(() => germanyTravelTimes.regionMap.isPreparing())) during++; }
      const kindOfChange = random(5), before = [...places];
      if (kindOfChange < 2) { direction = 1 - direction; await page.evaluate((number) => press("#directionSwitch", number), direction); }
      else if (kindOfChange === 2) { kind = random(3); await page.evaluate((number) => press("#kindOfDaySwitch", number), kind); }
      else { const next = random(POINTS.length); places = places.includes(next) && places.length > 1 ? places.filter((one) => one !== next) : places.includes(next) || places.length >= allowed ? [next] : [...places, next]; kind = 0; await page.evaluate((numbers) => setPlaces(numbers), places); if (random(2)) { await page.waitForTimeout(random(400)); await page.evaluate((numbers) => setPlaces(numbers), before); await page.waitForTimeout(random(400)); await page.evaluate((numbers) => setPlaces(numbers), places); } }
      if (!await done(page)) { unfinished++; continue; }
      const name = places.join() + "/" + direction + "/" + kind; if (!known.has(name)) known.set(name, await valuesOf(places, direction, kind)); if (await page.evaluate(() => sum()) !== known.get(name)) { wrong++; console.log("        other values: " + name); }
    }
    check(`${Math.ceil(rounds / 2)} random changes${isLate ? ", walks 1.5 s late" : ""}`, !wrong && !unfinished && during > 0, { whilePreparing: during, wrong, unfinished }); await context.close();
  }
  check("no error on the page", !errors.length, errors.slice(0, 3));
  await browser.close(); server.kill(); console.log(failed ? `FAILED: ${failed} of ${count}` : `PASSED, ${size}: ${count} checks`); process.exit(failed ? 1 : 0);
})().catch((error) => { console.error(error); process.exit(1); });
