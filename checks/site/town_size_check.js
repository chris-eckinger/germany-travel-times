// The browser check of the filter "Size of the town" (web/townareas.js, web/townareas.json).
//     node checks/site/town_size_check.js <served folder> <page in it, "" for its root> [folder for pictures]
// Which town a point belongs to is worked out here once more, against every circle of the file, without the page's own module.
const playwright = require("playwright"), { serve, address } = require("./serve.js");
const [folder, page, ...rest] = process.argv.slice(2), pictures = rest[0]; if (page === undefined) { console.log("Usage: see the first lines of this file"); process.exit(2); }
const AREAS = JSON.parse(require("fs").readFileSync(require("path").join(folder, page, "townareas.json"), "utf8"));
const outcomes = [], check = (name, isRight, more = "") => { outcomes.push(Boolean(isRight)); console.log((isRight ? "ok      " : "FAILED  ") + name + (more === "" ? "" : "  (" + more + ")")); };
const PLACES = [[8.663, 50.107], [9.926, 51.534]];
// [name, longitude, latitude, how many steps of the scale its town reaches]. Steps: 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500 thousand, 1 million; 0: open country.
const KNOWN = [["Frankfurt", 8.6821, 50.1109, 10], ["Frankfurt-Höchst, a district", 8.5386, 50.0958, 10], ["Bad Vilbel, grown together with Frankfurt", 8.7385, 50.1787, 10], ["Offenbach, too", 8.7667, 50.1006, 10], ["Hanau, a town of its own", 8.9169, 50.1342, 7], ["Göttingen", 9.9345, 51.5344, 8], ["Saint-Denis, Paris", 2.3574, 48.9362, 11], ["Fürth, Nuremberg", 10.9886, 49.4759, 10], ["Ludwigshafen, over the Rhine from Mannheim", 8.4453, 49.4774, 9], ["Potsdam, not Berlin", 13.0591, 52.4009, 8], ["Bamberg", 10.8867, 49.8917, 7], ["Romrod", 9.22, 50.713, 3], ["Herne, Bochum", 7.2257, 51.5388, 9], ["the forest of the Kellerwald", 9.0, 51.15, 0]];
(async () => {
  const server = await serve(folder), browser = await playwright.chromium.launch();
  for (const [size, screen] of [["phone", { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }], ["laptop", { viewport: { width: 1366, height: 768 } }]]) {
    const context = await browser.newContext(screen), tab = await context.newPage(), errors = [], asked = []; tab.on("pageerror", (error) => errors.push(error.message)); tab.on("request", (request) => asked.push(request.url()));
    const settled = (count) => tab.waitForFunction((count) => globalThis.germanyTravelTimes && germanyTravelTimes.isReady() && germanyTravelTimes.countedPlaces() === count && germanyTravelTimes.isComplete(), count, { timeout: 100000 });
    const see = async (zoom, center) => { await tab.evaluate(([zoom, center]) => germanyTravelTimes.map.jumpTo({ center, zoom }), [zoom, center]); await tab.waitForTimeout(900); await settled(2); await tab.waitForTimeout(1500); };
    const move = (key, which, step) => tab.evaluate(([key, which, step]) => { const own = document.getElementById(key + which); own.value = String(step === "last" ? own.max : step); const start = performance.now(); own.dispatchEvent(new Event("input", { bubbles: true })); return performance.now() - start; }, [key, which, step]);
    const words = () => tab.evaluate(() => ({ value: document.getElementById("townValue").textContent, page: document.body.innerText }));
    // The painted colours against the rule, worked out from the file: { seen, grey, wrong }. residents: the filter beside it is on too, then only one direction can be judged.
    const painted = (from, to, residents = false) => tab.evaluate(([from, to, residents, file]) => {
      const { map, tiles, restColour, drawn, valueOfTile } = germanyTravelTimes, canvas = document.createElement("canvas"), ink = canvas.getContext("2d"); ink.fillStyle = restColour(); ink.fillRect(0, 0, 1, 1); const rest = ink.getImageData(0, 0, 1, 1).data.slice(0, 3).join();
      const view = map.getBounds(), circles = []; let north = 0, east = 0; file.radii.forEach((radius, at) => { north += file.steps[2 * at]; east += file.steps[2 * at + 1]; if (north / 1000 > view.getSouth() - 0.4 && north / 1000 < view.getNorth() + 0.4 && east / 1000 > view.getWest() - 0.7 && east / 1000 < view.getEast() + 0.7) circles.push([north / 1000, east / 1000, radius / 10, file.sizes[at < file.sizes.length ? at : file.districtOf[at - file.sizes.length]], at >= file.sizes.length]); });
      const sizeAt = (lat, lng) => { let best = 1.3, size = 0; for (const isDistrict of [false, true]) { if (isDistrict && best <= 0.4) break; for (const one of circles) { if (one[4] !== isDistrict) continue; const depth = Math.hypot((lat - one[0]) * 111.2, (lng - one[1]) * 111.2 * Math.cos(one[0] * Math.PI / 180)) / one[2]; if (depth < best) { best = depth; size = one[3]; } } } return size; };
      const { box } = drawn(), painting = map.getSource("hexagons").getCanvas(), { width, height } = painting, pixels = painting.getContext("2d").getImageData(0, 0, width, height).data, mercator = (lat) => Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)), top = mercator(box.north), bottom = mercator(box.south);
      const colourAt = (lat, lng) => { const x = Math.round((lng - box.west) / (box.east - box.west) * width), y = Math.round((top - mercator(lat)) / (top - bottom) * height); let first = null; for (let down = -1; down < 2; down++) for (let across = -1; across < 2; across++) { const at = 4 * ((y + down) * width + x + across); if (pixels[at + 3] < 255) return null; const own = pixels[at] + "," + pixels[at + 1] + "," + pixels[at + 2]; if (first === null) first = own; else if (own !== first) return null; } return first; };
      const frame = map.getContainer(); let seen = 0, grey = 0, wrong = 0;
      for (let x = 12; x < frame.clientWidth; x += 11) for (let y = 12; y < frame.clientHeight; y += 11) {
        const { lat, lng } = map.unproject([x, y]), tile = tiles.at(lat, lng); if (!(tile >= 0) || valueOfTile(tile) === null) continue; const colour = colourAt(lat, lng); if (!colour) continue;
        const [a, b] = tiles.point(tile), own = sizeAt(a / 1e7, b / 1e7), isOut = own < from || own > to; seen++; const isGrey = colour === rest; if (isGrey) grey++; if (residents ? isOut && !isGrey : isGrey !== isOut) wrong++;
      }
      return { seen, grey, wrong };
    }, [from, to, residents, AREAS]);

    await tab.goto(address + page); await tab.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady(), null, { timeout: 100000 });
    for (const [number, [lng, lat]] of PLACES.entries()) {
      await tab.evaluate(([lng, lat]) => { const { map } = germanyTravelTimes, lngLat = { lng, lat }; map.fire("click", { lngLat, point: map.project(lngLat), originalEvent: new MouseEvent("click") }); }, [lng, lat]);
      await tab.waitForFunction(() => !document.getElementById("selectionCard").hidden && !document.getElementById("addPlaceButton").disabled, null, { timeout: 30000 });
      await tab.evaluate(() => { document.getElementById("addPlaceButton").click(); document.getElementById("selectionClose").click(); }); await settled(number + 1);
    }
    await see(9, [8.7, 50.2]);
    check(size + ": the filter is there", await tab.evaluate(() => { const section = document.getElementById("townSection"); return !section.hidden && section.querySelector("h2").textContent === "Size of the town" && document.getElementById("townValue").textContent === "any size"; }));
    check(size + ": nothing of it loaded before its use", !asked.some((one) => /townareas/.test(one)));
    await move("town", "From", 7); await tab.waitForTimeout(3000); await settled(2); const large = await painted(7, 11);
    check(size + ": from 50,000 people, the colours follow the rule", large.grey > 0 && large.grey < large.seen && large.wrong <= large.seen / 200, JSON.stringify(large));
    const said = await words(); check(size + ": the words", /^50,000 or more$/.test(said.value) && /in a town of 50,000 or more/.test(said.page), said.value);
    const loaded = asked.filter((one) => /townareas/.test(one)).map((one) => one.split("/").pop()); check(size + ": loaded once", loaded.filter((one) => one.startsWith("townareas.json")).length === 1, loaded.join());
    if (pictures) await tab.screenshot({ path: pictures + "/town-size-" + size + ".png" });
    const known = await tab.evaluate(async (KNOWN) => { const { sizesAt } = await (await import("./townareas.js")).loadTownAreas(); return KNOWN.map(([name, lng, lat, wanted]) => [name, wanted, sizesAt([lat * 1e7], [lng * 1e7])[0]]).filter(([, wanted, own]) => wanted !== own); }, KNOWN); check(size + ": the towns of " + KNOWN.length + " known points", !known.length, known.join("; "));
    // While a handle of "Show tiles" or of a place moves, the picture is only recoloured: what the town leaves out stays grey, and more goes grey.
    await tab.evaluate(() => document.getElementById("placeRangesButton").click());
    for (const [what, find] of [["Show tiles", "#filterTrack"], ["a place", ".placeRange .rangeTrack"]]) {
      const drag = (part) => tab.evaluate(([find, part]) => { const own = document.querySelector(find).querySelectorAll("input")[1]; own.value = String(Math.round(part * own.max)); own.dispatchEvent(new Event("input", { bubbles: true })); }, [find, part]);
      for (const part of [0.6, 0.5, 0.4, 0.3]) { await drag(part); await tab.waitForTimeout(60); } const quick = await painted(7, 11, true); await tab.waitForTimeout(4000); await tab.evaluate(() => germanyTravelTimes.map.panBy([1, 0], { duration: 0 })); await tab.waitForTimeout(1200); const slow = await painted(7, 11, true);
      check(size + ": together with the slider of " + what, quick.grey > large.grey && quick.wrong <= quick.seen / 200 && slow.wrong <= slow.seen / 200 && Math.abs(quick.grey - slow.grey) < slow.seen / 100, JSON.stringify([quick, slow])); await drag(1); await tab.waitForTimeout(800);
    }
    await move("town", "To", 10); await tab.waitForTimeout(1200); const middle = await painted(7, 10); check(size + ": 50,000 to 1,000,000", middle.wrong <= middle.seen / 200, JSON.stringify(middle));
    await move("town", "From", 0); await move("town", "To", 4); await tab.waitForTimeout(1200); const small = await painted(0, 4); check(size + ": open country and towns under 10,000", small.grey > 0 && small.grey < small.seen && small.wrong <= small.seen / 200, JSON.stringify(small));
    if (!(await tab.locator("#townTrack").isVisible())) await tab.locator(size === "phone" ? ".nd-cols button:nth-child(4)" : ".nd-line[aria-controls=nd-show]").click({ timeout: 8000 }); await tab.waitForTimeout(700); if (pictures) await tab.screenshot({ path: pictures + "/new-" + size + ".png" });
    const places = await tab.evaluate(() => { const lower = document.getElementById("townFrom"), upper = document.getElementById("townTo"), row = document.getElementById("townSection"), old = [lower.value, upper.value], heights = new Set(); const put = (own, step) => { own.value = String(step); own.dispatchEvent(new Event("input", { bubbles: true })); }; put(lower, 0);
      for (let high = 11; high >= 0; high--) { put(upper, high); for (let low = 0; low <= high; low += 1) { put(lower, low); heights.add(Math.round(row.getBoundingClientRect().height)); } put(lower, 0); } put(upper, old[1]); put(lower, old[0]); return [...heights]; });
    check(size + ": the words never move the slider", places.length === 1 && places[0] > 0, places.join() + " px"); await tab.waitForTimeout(1200);
    // Only open country; and the card says as which town a spot counts, also where it is grey.
    await move("town", "To", 0); await tab.waitForTimeout(1200); const open = await painted(0, 0); check(size + ": only open country", open.grey > 0 && open.grey < open.seen && open.wrong <= open.seen / 200, JSON.stringify(open)); await move("town", "To", 4); if (size === "phone") { await tab.evaluate(() => [...document.querySelectorAll(".nd-tool:not([hidden]) .nd-done")].forEach((one) => one.click())); await tab.waitForTimeout(500); }      // beside an open setting the card is short
    for (const [name, at, wanted] of [["Bad Vilbel", [8.7385, 50.1787], /Bad Vilbel has grown together with Frankfurt.*: counts as a city of 500,000–1 million people/], ["Hanau", [8.9169, 50.1342], /In Hanau, 50,000–100,000 people/], ["the woods of the Taunus", [8.51, 50.25], /Open country/]]) {
      await tab.evaluate(([lng, lat]) => { const { map } = germanyTravelTimes, lngLat = { lng, lat }; map.fire("click", { lngLat, point: map.project(lngLat), originalEvent: new MouseEvent("click") }); }, at); await tab.waitForTimeout(2500);
      const card = await tab.evaluate(() => document.getElementById("selectionCard").textContent); check(size + ": the card at " + name, wanted.test(card), (card.match(/.*(grown together|Open country|In Hanau|In ).*/) || [card.slice(0, 300).replace(/\n/g, " / ")])[0]);
      if (pictures && name === "Bad Vilbel") await tab.screenshot({ path: pictures + "/city-card-" + size + ".png" }); await tab.evaluate(() => document.getElementById("selectionClose").click());
    }
    // Together with the residents nearby, in the picture and in the list of towns.
    await move("residents", "From", 6); await tab.waitForTimeout(3500); await settled(2); const both = await painted(0, 4, true); check(size + ": together with the residents nearby", both.grey > small.grey && both.wrong <= both.seen / 200, JSON.stringify(small.grey + " -> " + both.grey));
    await tab.evaluate(() => { const done = document.querySelector(".nd-tool:not([hidden]) .nd-done"); if (done) done.click(); document.querySelector(".nd-townsLine").click(); }); await tab.waitForFunction(async () => { const towns = await germanyTravelTimes.townsOfMap(); return towns.state().isDone && towns.rows().length > 0; }, null, { timeout: 90000 }); await tab.waitForTimeout(800);
    // The number a row shows is the one the filter goes by.
    const rows = await tab.evaluate(async () => (await germanyTravelTimes.townsOfMap()).rows().map(({ town }) => [town.name, town.people, town.nearby])); check(size + ": the list holds only towns under 10,000 with 500 residents nearby", rows.length > 5 && rows.every(([, people, nearby]) => (!people || people < 10100) && nearby >= 500), rows.length + " towns, " + rows.filter(([, people]) => people >= 10000).join("; "));
    const state = await tab.evaluate(() => [germanyTravelTimes.state.townFrom, germanyTravelTimes.state.townTo].join()); check(size + ": kept as people, not as steps", state === "0,10000", state);
    await tab.reload(); await settled(2); check(size + ": kept over a reload", (await tab.evaluate(() => [germanyTravelTimes.state.townFrom, germanyTravelTimes.state.townTo].join())) === state);
    await move("residents", "From", 0); await tab.waitForTimeout(2500); const times = []; for (let step = 0; step < 9; step++) times.push(await move("town", "From", step)); check(size + ": a step of the handle", Math.max(...times) < 150, times.map(Math.round).join(" ") + " ms");
    // The whole of Europe in view: the tiles there are looked up in one go.
    await see(4.6, [9, 51]); const far = await tab.evaluate(async () => { const { regionMap, tiles } = germanyTravelTimes, { sizesAt } = await (await import("./townareas.js")).loadTownAreas(), count = 300000, latitude = new Float64Array(count), longitude = new Float64Array(count); for (let at = 0; at < count; at++) { latitude[at] = (47 + 7 * ((at * 0.618034) % 1)) * 1e7; longitude[at] = (6 + 9 * at / count) * 1e7; } const start = performance.now(); sizesAt(latitude, longitude); return performance.now() - start; }); check(size + ": 300,000 tiles looked up", far < 400, Math.round(far) + " ms"); if (pictures) await tab.screenshot({ path: pictures + "/town-size-far-" + size + ".png" });
    await see(9, [8.7, 50.2]); await move("town", "From", 0); await move("town", "To", "last"); await tab.waitForTimeout(1500); const none = await painted(0, 11); check(size + ": all again, nothing grey", !none.grey && (await words()).value === "any size", JSON.stringify(none));
    // Without the file every tile keeps its colour, and the page says so; the next move tries again.
    await tab.reload(); await settled(2); await see(9, [8.7, 50.2]); await context.route(/townareas\.json/, (route) => route.abort()); await move("town", "From", 7); await tab.waitForFunction(() => document.getElementById("townValue").textContent === "could not be loaded", null, { timeout: 20000 }).catch(() => {}); await tab.waitForTimeout(800); const failed = await tab.evaluate(() => document.getElementById("townValue").textContent), free = await painted(0, 11); check(size + ": the page says that it could not be loaded, and nothing is grey", failed === "could not be loaded" && !free.grey, failed + " " + JSON.stringify(free));
    await context.unroute(/townareas\.json/); await move("town", "From", 8); await tab.waitForTimeout(4000); const again = await painted(8, 11); check(size + ": the next move tries again", again.grey > 0 && again.wrong <= again.seen / 200, JSON.stringify(again));
    check(size + ": no errors", !errors.length, errors.slice(0, 3).join(" | ")); await context.close();
  }
  await browser.close(); server.kill(); console.log(outcomes.filter(Boolean).length + " of " + outcomes.length); process.exit(outcomes.every(Boolean) ? 0 : 1);
})();
