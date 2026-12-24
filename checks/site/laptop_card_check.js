// Trial "card=map" on a laptop:   node checks/site/laptop_card_check.js <site folder> <page, such as trial/>
// The controls stay in place when a card opens, a spot under the card comes out from under it in one move, a spot elsewhere moves nothing.
const { chromium } = require("playwright"), path = require("path"), { address, serve } = require("./serve.js"), [, , site, start] = process.argv;
let failed = 0, count = 0; const check = (what, isGood, detail = "") => { count++; if (!isGood) failed++; console.log((isGood ? "ok      " : "FAILED  ") + what + (detail ? "  (" + detail + ")" : "")); };
(async () => {
  const server = await serve(path.resolve(site)), browser = await chromium.launch();
  for (const [wide, high] of [[1366, 768], [1024, 640]]) for (const more of ["", "&window=on&where=on&cardtime=large"]) {
    const tab = await (await browser.newContext({ viewport: { width: wide, height: high } })).newPage(), errors = [], name = wide + " x " + high + (more ? ", more trials: " : ": "); tab.on("pageerror", (error) => errors.push(error.message)); await tab.goto(address + start + "#trials=1&card=map" + more);
    const settled = async (number) => { await tab.waitForTimeout(500); await tab.waitForFunction((number) => globalThis.germanyTravelTimes && germanyTravelTimes.isReady() && germanyTravelTimes.countedPlaces() === number && germanyTravelTimes.isComplete(), number, { timeout: 120000 }); await tab.waitForTimeout(600); };
    await settled(0);
    for (const [number, [lng, lat]] of [[13.3695, 52.525], [8.663, 50.107]].entries()) { await tab.evaluate(([lng, lat]) => { const { map } = germanyTravelTimes, lngLat = { lng, lat }; map.fire("click", { lngLat, point: map.project(lngLat), originalEvent: new MouseEvent("click") }); }, [lng, lat]); await tab.waitForFunction(() => !document.getElementById("addPlaceButton").disabled); await tab.evaluate(() => { document.getElementById("addPlaceButton").click(); document.getElementById("selectionClose").click(); }); await settled(number + 1); }
    await tab.evaluate(() => germanyTravelTimes.map.jumpTo({ center: [10.6, 50.9], zoom: 8 })); await settled(2);
    const look = () => tab.evaluate(() => { const box = (id) => { const { left, right, top, bottom } = document.getElementById(id).getBoundingClientRect(); return { left, right, top, bottom }; }, { map, state, regionMap } = germanyTravelTimes, frame = box("map"), { lng, lat } = map.getCenter(); let spot = null; if (state.selection) { const [a, o] = regionMap.tiles.point(state.selection.tile), at = map.project([o / 1e7, a / 1e7]); spot = { x: frame.left + at.x, y: frame.top + at.y }; } return { panel: box("panel"), legend: box("legend"), card: box("selectionCard"), isOpen: !document.getElementById("selectionCard").hidden, spot, centre: lng.toFixed(4) + "," + lat.toFixed(4) }; });
    const before = await look(), tap = async (x, y) => { await tab.mouse.click(x, y); await tab.waitForTimeout(3500); await settled(2); return look(); };
    let now = await tap(before.legend.right + 250, high * 0.6); check(name + "the controls stay where they are", now.isOpen && now.panel.top === before.panel.top, before.panel.top + " / " + now.panel.top); check(name + "a spot elsewhere: the map stays", now.centre === before.centre);
    check(name + "the whole card is in view, clear of the legend", now.card.top >= 0 && now.card.right < wide && now.card.bottom <= now.legend.top, Math.round(now.card.bottom) + " / " + Math.round(now.legend.top));
    await tab.click("#selectionClose"); now = await look(); check(name + "closed", !now.isOpen);
    for (const [where, x, y] of [["near its right side", now.legend.left + 280, 120], ["near its lower side", now.legend.left + 60, 215]]) {
      const moves = []; await tab.evaluate(() => { if (globalThis.moves === undefined) germanyTravelTimes.map.on("movestart", () => { globalThis.moves++; }); globalThis.moves = 0; }); now = await tap(x, y); const { spot, card } = now; moves.push(await tab.evaluate(() => globalThis.moves));
      check(name + "a spot under the card, " + where + ": comes out", spot.x > card.right + 10 || spot.y > card.bottom + 10, Math.round(spot.x) + "," + Math.round(spot.y) + " card to " + Math.round(card.right) + "," + Math.round(card.bottom) + ", moves " + moves); await tab.click("#selectionClose");
    }
    await tap(before.legend.right + 250, high * 0.6); await tab.evaluate(() => document.getElementById("trialReset").click()); await tab.waitForTimeout(800); now = await look(); check(name + "“Reset trials”: the card is back in the panel", now.card.right < now.legend.left && now.panel.top > before.panel.top); check(name + "no script errors", !errors.length, errors.join(" / ")); await tab.context().close();
  }
  console.log(failed ? "FAILED: " + failed + " of " + count : "ALL " + count + " PASSED"); await browser.close(); server.kill(); process.exitCode = failed ? 1 : 0;
})().catch((error) => { console.log("STOPPED: " + error.message.slice(0, 400)); process.exit(1); });
