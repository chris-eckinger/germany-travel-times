// The browser check of the second list of trials (trials/interface/second-list.md): each of the five links once, then "Reset trials".
//     node checks/site/second_list_check.js <served folder> <page in it, "" for its root> <phone|laptop>
const playwright = require("playwright"), { serve, address } = require("./serve.js");
const [folder, page, size] = process.argv.slice(2); if (!["phone", "laptop"].includes(size)) { console.log("Usage: see the first lines of this file"); process.exit(2); }
const isPhone = size === "phone", outcomes = [], check = (name, isRight, more = "") => { outcomes.push(isRight); console.log((isRight ? "ok      " : "FAILED  ") + name + (more === "" ? "" : "  (" + more + ")")); };
const LEIPZIG = [12.3828, 51.3452], ERFURT = [11.0328, 50.9723], FULDA = [9.684, 50.5547], LONDON_END = [-1.2951, 52.2131];

(async () => {
  const server = await serve(folder), browser = await playwright.chromium.launch();
  const settled = (tab, count) => tab.waitForFunction((count) => globalThis.germanyTravelTimes && germanyTravelTimes.isReady() && germanyTravelTimes.countedPlaces() === count && germanyTravelTimes.isComplete(), count, { timeout: 120000 });
  const choose = async (tab, spot) => { await tab.evaluate(([lng, lat]) => { const { map } = germanyTravelTimes, lngLat = { lng, lat }; map.fire("click", { lngLat, point: map.project(lngLat), originalEvent: new MouseEvent("click") }); }, spot); await tab.waitForFunction(() => !document.getElementById("selectionCard").hidden && !document.getElementById("addPlaceButton").disabled, null, { timeout: 20000 }); };
  const close = (tab) => tab.evaluate(() => document.getElementById("selectionClose").click());
  const add = async (tab, spots) => { for (const [number, spot] of spots.entries()) { await choose(tab, spot); await tab.evaluate(() => document.getElementById("addPlaceButton").click()); await close(tab); await settled(tab, number + 1); } };
  const press = async (tab, text, count) => { await tab.evaluate((text) => [...document.querySelectorAll(".segments button")].find((one) => one.textContent === text).click(), text); await tab.waitForTimeout(300); await settled(tab, count); await tab.waitForTimeout(700); };
  const textOf = (tab, id) => tab.evaluate((id) => { const one = document.getElementById(id); return one && !one.hidden ? one.textContent.trim() : ""; }, id);
  const theme = async (name, link, spots, todo) => {
    const tab = await (await browser.newContext(isPhone ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1366, height: 768 } })).newPage(), errors = []; tab.on("pageerror", (error) => errors.push(error.message));
    await tab.goto(address + page + "#trials=1&" + link); await settled(tab, 0);
    try { await add(tab, spots); await todo(tab); } catch (error) { check(name + ": runs through", false, error.message.slice(0, 160)); }
    await tab.evaluate(() => [...document.querySelectorAll("button")].find((one) => one.textContent.trim() === "Reset trials").click()); await tab.waitForTimeout(1500);
    await tab.waitForFunction(() => { const { map } = germanyTravelTimes; return !map.getLayer("summit-minutes") || !map.queryRenderedFeatures({ layers: ["summit-minutes"] }).length; }, null, { timeout: 10000 }).catch(() => {});      // the picture follows the data; on a busy machine later than 1.5 s
    const left = await tab.evaluate(() => ({ on: ["night"].filter((one) => document.documentElement.classList.contains(one)).concat(["showsWindow", "firstLevel"].filter((one) => document.body.classList.contains(one))), extra: ["selectionWhere", "nowNote", "legendBefore"].filter((id) => { const one = document.getElementById(id); return one && one.getClientRects().length > 0; }), names: germanyTravelTimes.map.getStyle().layers.some((layer) => layer.id === "summit-minutes") && germanyTravelTimes.map.queryRenderedFeatures({ layers: ["summit-minutes"] }).length, buttons: document.querySelectorAll("#kindOfDaySwitch button").length }));
    check(name + ": \"Reset trials\" takes everything back", !left.on.length && !left.extra.length && !left.names && left.buttons === 4, JSON.stringify(left)); check(name + ": no script errors", !errors.length, errors.join(" | ").slice(0, 200)); await tab.context().close();
  };

  await theme("where to meet", "window=on&dots=on", [LEIPZIG, ERFURT], async (tab) => {
    await press(tab, "Best areas in detail", 2); await tab.evaluate(() => germanyTravelTimes.map.jumpTo({ center: [11.5, 51.1], zoom: 7 }));
    await tab.waitForFunction(() => germanyTravelTimes.map.getLayer("summit-minutes") && germanyTravelTimes.map.queryRenderedFeatures({ layers: ["summit-minutes"] }).length > 2, null, { timeout: 60000 });
    check("where to meet: the view with its own scale and towns with minutes", /shortest/.test(await tab.evaluate(() => document.getElementById("legend").innerText)));
  });
  await theme("a tapped town", "tapped=visible&where=on&cardtime=large", [LEIPZIG], async (tab) => {
    await tab.evaluate((center) => germanyTravelTimes.map.jumpTo({ center, zoom: 9 }), LONDON_END); await settled(tab, 1); await choose(tab, LONDON_END); await tab.waitForFunction(() => document.getElementById("selectionWhere"), null, { timeout: 15000 });
    const where = await textOf(tab, "selectionWhere"); check("a tapped town: the card says where", /^\d+ km south-east of Royal Leamington Spa$/.test(where), where); await close(tab);
    if (!isPhone) return;
    // A finger beside the coast, where the card will lie: the nearest tile is chosen and comes out from under the card.
    await tab.evaluate(() => germanyTravelTimes.map.jumpTo({ center: [10.6, 54.1], zoom: 8 })); await settled(tab, 1); await tab.waitForTimeout(1500);
    const beside = await tab.evaluate(() => { const { map, regionMap: { tiles } } = germanyTravelTimes, frame = map.getContainer().getBoundingClientRect(), at = (x, y) => { const { lat, lng } = map.unproject([x, y]); return tiles.isKnownAt(lat, lng) ? tiles.at(lat, lng) : null; };
      for (let y = 130; y < 300; y += 4) for (let x = 40; x < 280; x += 4) if (at(x, y) === -1 && [6, 8].some((far) => at(x + far, y) >= 0) && at(x + 3, y) === -1) return [frame.left + x, frame.top + y]; return null; });
    if (!beside) { check("a tapped town: a spot beside the coast is there to try", false); return; }
    await tab.touchscreen.tap(...beside); await tab.waitForTimeout(3500);
    const seen = await tab.evaluate(() => { const { map, state, regionMap: { tiles } } = germanyTravelTimes, card = document.getElementById("selectionCard"); if (!state.selection || card.hidden) return null; const [lat, lng] = tiles.point(state.selection.tile); return { y: map.project([lng / 1e7, lat / 1e7]).y + map.getContainer().getBoundingClientRect().top, below: card.getBoundingClientRect().bottom }; });
    check("a tapped town: a finger just beside the coast chooses the land, and it stays in view under the card", Boolean(seen) && seen.y > seen.below, JSON.stringify(seen));
  });
  // The field beside the large time and the tile itself, read from the picture of the tiles before they are laid over the map.
  const sameColour = async (tab, what, shouldBe) => {
    await tab.waitForTimeout(1500); const found = await tab.evaluate(() => { const { map, mapView, state, regionMap } = germanyTravelTimes, [lat, lng] = regionMap.tiles.point(state.selection.tile).map((one) => one / 1e7), { box } = regionMap.drawn(), asHex = (one) => one.startsWith("#") ? one : "#" + one.match(/\d+/g).map((part) => Number(part).toString(16).padStart(2, "0")).join(""), up = (one) => Math.log(Math.tan(Math.PI / 4 + one * Math.PI / 360)), canvas = mapView.hexagonCanvas;
      const pixel = canvas.getContext("2d").getImageData(Math.floor((lng - box.west) / (box.east - box.west) * canvas.width), Math.floor((up(box.north) - up(lat)) / (up(box.north) - up(box.south)) * canvas.height), 1, 1).data, main = document.querySelector("#selectionValues .mainTime"); return { tile: "#" + [...pixel.slice(0, 3)].map((one) => one.toString(16).padStart(2, "0")).join(""), field: main && asHex(main.style.getPropertyValue("--here").trim()), time: main && main.innerText }; });
    check("the large time: " + what, Boolean(found.field) && found.field === found.tile && (!shouldBe || found.field === shouldBe), JSON.stringify(found));
  };
  await theme("the large time", "cardtime=large&window=on&night=on", [LEIPZIG, ERFURT], async (tab) => {
    const go = async (spot) => { await tab.evaluate((center) => germanyTravelTimes.map.jumpTo({ center, zoom: 11 }), spot); await settled(tab, 2); await choose(tab, spot); };
    await go(FULDA); await sameColour(tab, "same colour as its tile"); await press(tab, "Longest trip", 2); await sameColour(tab, "same colour, longest trip"); await press(tab, "On average", 2);
    await tab.evaluate(() => { const slider = document.querySelector(".filterRow input"); slider.value = 1; slider.dispatchEvent(new Event("input")); }); await sameColour(tab, "same colour beyond the filter"); await tab.evaluate(() => { const slider = document.querySelector(".filterRow input"); slider.value = slider.max; slider.dispatchEvent(new Event("input")); });
    await tab.evaluate(() => document.getElementById("compareButton").click()); await go([9.9, 50.6]); await sameColour(tab, "same colour while comparing"); await tab.evaluate(() => [...document.querySelectorAll("button")].find((one) => one.textContent === "Back to travel times").click()); await tab.waitForTimeout(500);
    await press(tab, "Best areas in detail", 2); await tab.waitForTimeout(6000); await sameColour(tab, "same colour in \"Best areas in detail\""); await press(tab, "Usual colours", 2);
    await go([25.7, 66.5]); await sameColour(tab, "same colour with more than 24 h");
  });
  await theme("another time", "now=on&before=on", [LEIPZIG], async (tab) => {
    await tab.evaluate(() => germanyTravelTimes.map.jumpTo({ center: [12.38, 51.34], zoom: 8.5 })); await settled(tab, 1); await press(tab, "Now", 1);
    const title = await textOf(tab, "legendTitle"), note = await textOf(tab, "nowNote"); check("another time: \"Now\" says which trips it shows", /leaving \d+:00/.test(title) && /ordinary day/.test(note), title);
    await press(tab, "Mon–Thu", 1); check("another time: Mon–Thu brings the average by day back", /except nights/.test(await textOf(tab, "legendTitle")));
    await tab.evaluate(() => { const slider = document.querySelector(".filterRow input"); for (let step = 0; step <= Number(slider.max); step++) { slider.value = step; slider.dispatchEvent(new Event("input")); if (/within 1 h$/.test(document.getElementById("filterValue").textContent)) break; } }); await tab.waitForTimeout(500);
    await press(tab, "Sunday", 1); const line = await textOf(tab, "legendBefore"); check("another time: the line shows the reach before", line === "Line: Mon–Thu, within 1 h", line);
  });
  await theme("the first visit", "level=first", [], async (tab) => {
    const shown = () => tab.evaluate(() => [getComputedStyle(document.getElementById("showSection")).display !== "none", getComputedStyle(document.getElementById("levelHint")).display !== "none"].join()), before = await shown(); await add(tab, [LEIPZIG]);
    const after = await shown(); check("the first visit: choices come with the first place", before === "false,true" && after === "true,false", before + " then " + after);
  });
  await theme("in the evening", "night=on&where=on&cardtime=large", [LEIPZIG, ERFURT], async (tab) => {
    await choose(tab, FULDA); await tab.waitForTimeout(2500);
    // Contrast of every text on the card and in the legend against the panel behind it; 4.5 is the usual minimum.
    const weakest = () => tab.evaluate(() => { const parts = (colour) => colour.match(/[\d.]+/g).map(Number), light = ([r, g, b]) => [r, g, b].map((one) => { one /= 255; return one <= 0.03928 ? one / 12.92 : ((one + 0.055) / 1.055) ** 2.4; }).reduce((sum, one, at) => sum + one * [0.2126, 0.7152, 0.0722][at], 0); let worst = [99, ""];
      for (const one of document.querySelectorAll("#selectionCard *, #legend *")) { if (![...one.childNodes].some((node) => node.nodeType === 3 && node.data.trim()) || !one.getClientRects().length) continue; let behind = one; while (behind && (parts(getComputedStyle(behind).backgroundColor)[3] ?? 1) < 0.9) behind = behind.parentElement; if (!behind) continue; const [a, b] = [light(parts(getComputedStyle(one).color)), light(parts(getComputedStyle(behind).backgroundColor))].sort((x, y) => y - x), contrast = (a + 0.05) / (b + 0.05); if (contrast < worst[0]) worst = [contrast, one.textContent.trim().slice(0, 40)]; } return worst; });
    const card = await weakest(); await tab.evaluate(() => document.getElementById("compareButton").click()); await tab.waitForTimeout(1500); const compared = await weakest();
    check("in the evening: card, legend and comparison are readable", card[0] >= 4.5 && compared[0] >= 4.5, card[0].toFixed(1) + " " + card[1] + ", comparing " + compared[0].toFixed(1) + " " + compared[1]);
  });
  await browser.close(); server.kill();
  console.log(outcomes.every(Boolean) ? "\nALL " + outcomes.length + " PASSED" : "\nFAILED: " + outcomes.filter((one) => !one).length + " of " + outcomes.length); process.exit(outcomes.every(Boolean) ? 0 : 1);
})().catch((error) => { console.log("STOPPED: " + error.message); process.exit(1); });
