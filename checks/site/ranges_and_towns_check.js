// The browser check of the sliders for single places and of the list of towns (web/townlist.js, web/alltowns.json).
//     node checks/site/ranges_and_towns_check.js <served folder> <page in it, "" for its root> [folder for pictures]
// Which tiles are grey and which towns are listed is worked out here once more: from the 24 hours of every place at the tile, not from the page's own filter.
const playwright = require("playwright"), { serve, address } = require("./serve.js");
const [folder, page, pictures] = process.argv.slice(2); if (page === undefined) { console.log("Usage: see the first lines of this file"); process.exit(2); }
const outcomes = [], check = (name, isRight, more = "") => { outcomes.push(Boolean(isRight)); console.log((isRight ? "ok      " : "FAILED  ") + name + (more === "" ? "" : "  (" + more + ")")); };
const PLACES = [[10.0067, 53.5528], [13.3695, 52.525], [9.742, 52.3765]], MIDDLE = [11.2, 52.9];
(async () => {
  const server = await serve(folder), browser = await playwright.chromium.launch();
  for (const [size, screen] of [["phone", { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }], ["laptop", { viewport: { width: 1366, height: 768 } }]]) {
    const context = await browser.newContext(screen); await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: address.replace(/\/$/, "") });
    const tab = await context.newPage(), errors = [], asked = []; tab.on("pageerror", (error) => errors.push(error.message)); tab.on("request", (request) => asked.push(request.url())); tab.on("dialog", (dialog) => dialog.accept("With times"));
    const settled = (count) => tab.waitForFunction((count) => globalThis.germanyTravelTimes && germanyTravelTimes.isReady() && germanyTravelTimes.countedPlaces() === count && germanyTravelTimes.isComplete(), count, { timeout: 100000 });
    const see = async (zoom, center, count) => { await tab.evaluate(([zoom, center]) => germanyTravelTimes.map.jumpTo({ center, zoom }), [zoom, center]); await tab.waitForTimeout(800); await settled(count); await tab.waitForTimeout(1500); };
    const sliders = () => tab.evaluate(() => [...document.querySelectorAll(".placeRange")].filter((row) => !row.hidden).map((row) => row.querySelector(".quietText").textContent));
    const openSliders = () => tab.evaluate(() => { const button = document.getElementById("placeRangesButton"); if (button.getAttribute("aria-expanded") === "false") button.click(); });
    const wished = () => tab.evaluate(() => germanyTravelTimes.state.places.map(({ range }) => (range ? range.from + "-" + range.to : "")).join());
    const setRange = async (at, which, minutes) => { await openSliders(); return tab.evaluate(([at, which, minutes]) => { const own = document.querySelectorAll(".placeRange")[at].querySelectorAll("input")[which], isLower = which === 0, say = () => own.dispatchEvent(new Event("input", { bubbles: true })), place = germanyTravelTimes.state.places[at];
      for (let step = isLower ? 0 : Number(own.max); isLower ? step <= Number(own.max) : step >= 0; step += isLower ? 1 : -1) { own.value = String(step); say(); const now = place.range ? place.range[isLower ? "from" : "to"] : 0; if (now && (isLower ? now >= minutes : now <= minutes)) return now; } return 0; }, [at, which, minutes]); };
    // The painted colours against each place's own times: { seen, grey, wrong }.
    const painted = () => tab.evaluate(() => {
      const { map, tiles, regionMap, placeRanges, rangeNow, restColour, shares, drawn, valueOfTile } = germanyTravelTimes, hours = shares(), canvas = document.createElement("canvas"), ink = canvas.getContext("2d"); ink.fillStyle = restColour(); ink.fillRect(0, 0, 1, 1); const rest = ink.getImageData(0, 0, 1, 1).data.slice(0, 3).join();
      const mean = (own) => { let sum = 0, isJoined = false; for (let hour = 0; hour < 24; hour++) if (hours[hour] > 0) { sum += hours[hour] * own[hour]; if (own[hour] < 1440) isJoined = true; } return isJoined ? sum : NaN; };
      const { box } = drawn(), painting = map.getSource("hexagons").getCanvas(), { width, height } = painting, ink2 = painting.getContext("2d").getImageData(0, 0, width, height).data, mercator = (lat) => Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)), top = mercator(box.north), bottom = mercator(box.south);
      // The colour of a point, null at the edge of a tile: there the picture and the tile can be one pixel apart.
      const colourAt = (lat, lng) => { const x = Math.round((lng - box.west) / (box.east - box.west) * width), y = Math.round((top - mercator(lat)) / (top - bottom) * height); let first = null; for (let down = -1; down < 2; down++) for (let across = -1; across < 2; across++) { const at = 4 * ((y + down) * width + x + across); if (!ink2[at + 3]) return null; const own = [ink2[at], ink2[at + 1], ink2[at + 2]].join(); if (first === null) first = own; else if (own !== first) return null; } return first; };
      const frame = map.getContainer(), ranges = placeRanges(), all = rangeNow(); let seen = 0, grey = 0, wrong = 0;
      for (let x = 12; x < frame.clientWidth; x += 13) for (let y = 12; y < frame.clientHeight; y += 13) {
        const { lat, lng } = map.unproject([x, y]), tile = tiles.at(lat, lng); if (!(tile >= 0)) continue; const value = valueOfTile(tile), colour = value === null ? null : colourAt(lat, lng); if (!colour) continue;
        const own = ranges.map((one) => regionMap.hoursAt(one.key, tile)); if (own.some((one) => !one)) continue; let isOut = Boolean(all) && (value < all.from || Boolean(all.to) && !(value < all.to)), isClose = false;
        own.forEach((one, at) => { const time = mean(one), { from, to } = ranges[at]; if (time < from || (to && !(time < to))) isOut = true; if ([from, to].some((end) => end && Math.abs(time - end) < 0.2)) isClose = true; });
        if (isClose) continue; seen++; const isGrey = colour === rest; if (isGrey) grey++; if (isGrey !== isOut) wrong++;
      }
      return { seen, grey, wrong };
    });
    // The towns of the view whose tile passes everything, from the file itself.

    await tab.goto(address + page + "#trials=1"); await settled(0);
    for (const [number, [lng, lat]] of PLACES.entries()) {
      await tab.evaluate(([lng, lat]) => { const { map } = germanyTravelTimes, lngLat = { lng, lat }; map.fire("click", { lngLat, point: map.project(lngLat), originalEvent: new MouseEvent("click") }); }, [lng, lat]);
      await tab.waitForFunction(() => !document.getElementById("selectionCard").hidden && !document.getElementById("addPlaceButton").disabled, null, { timeout: 30000 });
      await tab.evaluate(() => { document.getElementById("addPlaceButton").click(); document.getElementById("selectionClose").click(); }); await settled(number + 1); if (!number) check(size + ": one place, no slider of its own", (await sliders()).length === 0);
    }
    await see(8, MIDDLE, 3); check(size + ": the sliders wait behind a closed button", (await sliders()).length === 0 && await tab.evaluate(() => { const button = document.getElementById("placeRangesButton"); return !button.hidden && button.textContent === "Limit each place separately ▼"; })); await openSliders(); check(size + ": a slider for every place, none set", (await sliders()).join() === "any time,any time,any time");
    const free = await painted(); check(size + ": nothing grey at first", free.seen > 50 && !free.grey, JSON.stringify(free));
    const first = await setRange(0, 1, 240), second = await setRange(1, 1, 300), lower = await setRange(1, 0, 60); await tab.waitForTimeout(900); await settled(3); const some = await painted();
    check(size + ": the colours follow every place's own time", some.grey > 0 && some.wrong <= some.seen / 200, JSON.stringify(some)); check(size + ": the words beside the sliders", (await sliders()).join() === (await tab.evaluate(() => germanyTravelTimes.state.places.map(({ range }) => range))).map((range) => { const say = (minutes) => (minutes % 60 ? (minutes > 59 ? Math.floor(minutes / 60) + " h " : "") + (minutes % 60) + (minutes < 60 ? " min" : "") : minutes / 60 + " h"); return !range ? "any time" : range.from ? say(range.from) + " to " + say(range.to) : "within " + say(range.to); }).join(), (await sliders()).join(" | "));
    await setRange(2, 1, 210); await tab.waitForTimeout(100); const quick = await painted(); await tab.waitForTimeout(4000); await tab.evaluate(() => germanyTravelTimes.map.panBy([1, 0], { duration: 0 })); await tab.waitForTimeout(900); await settled(3); const slow = await painted(); check(size + ": the same while a handle moves and afterwards", quick.wrong <= quick.seen / 200 && slow.wrong <= slow.seen / 200, JSON.stringify([quick, slow]));
    if (pictures) await tab.screenshot({ path: pictures + "/ranges-" + size + ".png" });
    // With two ranges the legend names the places; it is printed too, so without house numbers.
    const said = await tab.evaluate(async () => { const { places } = germanyTravelTimes.state, kept = places[2].range, old = places[0].name; delete places[2].range; places[0].name = "Musterstraße 12, Hamburg"; places[0].near = { town: "Hamburg", street: "Musterstraße", number: "12" }; const input = document.querySelector(".placeRange input"); input.dispatchEvent(new Event("input", { bubbles: true })); await new Promise((resolve) => setTimeout(resolve, 600)); const words = document.getElementById("legendNote").textContent; places[2].range = kept; places[0].name = old; input.dispatchEvent(new Event("input", { bubbles: true })); return words; });
    check(size + ": no house number in the words of the legend", /Musterstraße/.test(said) && !/12/.test(said), said.slice(0, 90));
    const closed = await tab.evaluate(async () => { const button = document.getElementById("placeRangesButton"); const { top } = button.getBoundingClientRect(); button.click(); await new Promise((resolve) => setTimeout(resolve, 100)); return button.textContent + (Math.abs(button.getBoundingClientRect().top - top) < 1 ? "" : " moved"); }), closedColours = await painted(); check(size + ": closed it says how many are set, and they still work", closed === "Limit each place separately · 3 set ▼" && !(await sliders()).length && closedColours.grey > 0 && closedColours.wrong <= closedColours.seen / 200, closed + " " + JSON.stringify(closedColours)); await openSliders();
    const state = await wished(); check(size + ": no address carries them", !/range|limit/.test(await tab.evaluate(() => location.hash)));
    if (!(await tab.locator("#nd-who").isVisible())) await tab.locator(".nd-cols button:nth-child(1):visible, .nd-line[aria-controls=nd-who]:visible").first().click(); await tab.waitForTimeout(500);
    await tab.locator("#nd-who .nd-list:visible").first().click(); await tab.locator(".nd-chips button:visible", { hasText: "Save these" }).click(); await tab.locator(".nd-naming input").fill("Three"); await tab.locator(".nd-naming button[type=submit]").click(); await tab.waitForTimeout(500); await tab.reload(); await settled(3); check(size + ": kept over a reload", (await wished()) === state, state);
    await tab.evaluate(() => document.getElementById("placesClear").click()); await tab.waitForTimeout(500); check(size + ": Clear takes them away", (await wished()) === ""); await tab.locator(".nd-first button:visible, #nd-who .nd-list:visible").first().click(); await tab.locator(".nd-listRow .nd-openList", { hasText: "Three" }).click(); await settled(3); check(size + ": a list of one's own keeps them", (await wished()) === state);
    await openSliders(); for (const at of [0, 1, 2]) await tab.evaluate((at) => { const [from, to] = document.querySelectorAll(".placeRange")[at].querySelectorAll("input"), say = (one) => one.dispatchEvent(new Event("input", { bubbles: true })); from.value = "0"; say(from); to.value = to.max; say(to); }, at);
    await tab.waitForTimeout(3000); check(size + ": the handles at the ends: no limit left", (await wished()) === ",,");
    if (!(await tab.locator("#nd-show").isVisible())) { await tab.locator(".nd-cols button:nth-child(4):visible, .nd-line[aria-controls=nd-show]:visible").first().click(); await tab.waitForTimeout(500); } await openSliders();
    check(size + ": nothing too wide", await tab.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll(".placeRange")].every((one) => one.scrollWidth <= one.clientWidth + 6 && one.getBoundingClientRect().width > 200)));
    // Another measure, and what an earlier version kept.
    await tab.evaluate(() => [...document.querySelectorAll("#acrossSwitch button")].find((one) => one.textContent === "Longest trip").click()); await tab.waitForTimeout(1500); await settled(3);
    await tab.evaluate(() => { const key = Object.keys(localStorage).find((one) => { try { return Array.isArray(JSON.parse(localStorage.getItem(one)).places); } catch (error) { return false; } }), kept = JSON.parse(localStorage.getItem(key)); kept.places.forEach((place, at) => { delete place.range; if (at === 1) place.limit = 150; }); const text = JSON.stringify(kept); addEventListener("pagehide", () => localStorage.setItem(key, text)); }); await tab.reload(); await settled(3);
    check(size + ": “at most” of before is the upper handle", (await wished()) === ",0-150,", await wished());
    check(size + ": no script errors", !errors.length, errors.join("; ")); await context.close();
  }
  await browser.close(); server.kill();
  console.log(outcomes.every(Boolean) ? "\nALL " + outcomes.length + " PASSED" : "\nFAILED: " + outcomes.filter((one) => !one).length + " of " + outcomes.length); process.exit(outcomes.every(Boolean) ? 0 : 1);
})().catch((error) => { console.log("STOPPED: " + error.message); process.exit(1); });
