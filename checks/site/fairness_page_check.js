// Trial "fairness" on the packed page:   node checks/site/fairness_page_check.js <site folder> <page, such as trial/> <phone|laptop> [folder for pictures]
// The expected values come from the hours of each place and from the meaning of the numbers (two places picked at random), not from fairness.js.
const { chromium } = require("playwright"), path = require("path"), { address, serve } = require("./serve.js"), [, , site, start, size, pictures] = process.argv, isPhone = size === "phone";
const PLACES = [["Hamburg", 10.0067, 53.5528, 2], ["Berlin", 13.3694, 52.5251, 1], ["Köln", 6.9589, 50.943, 1], ["München", 11.56, 48.1402, 1]];
const SPOTS = [[9.741, 52.3765], [9.447, 51.3155], [8.6638, 50.1071], [12.381, 51.345], [13.451, 48.574], [10.0067, 53.5528], [9.927, 51.545]];
let failed = 0, count = 0; const check = (what, isGood, detail = "") => { count++; if (!isGood) failed++; console.log((isGood ? "ok      " : "FAILED  ") + what + (detail ? "  (" + detail + ")" : "")); };
function byDraws(times, weights) {
  const all = weights.reduce((sum, one) => sum + one, 0); let average = 0, fair = 0, difference = 0;
  times.forEach((time, first) => { average += time * weights[first] / all; times.forEach((other, second) => { const chance = weights[first] * weights[second] / all / all; fair += chance * Math.max(time, other); difference += chance * Math.abs(time - other); }); });
  return { average, fair, fairness: 100 - 50 * difference / average };
}
(async () => {
  const server = await serve(path.resolve(site)), browser = await chromium.launch(), context = await browser.newContext(isPhone ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1280, height: 800 } }), tab = await context.newPage(), errors = [];
  tab.on("pageerror", (error) => errors.push(error.message)); tab.on("dialog", (one) => one.accept()); await tab.goto(address + start + "#trials=1&fairness=on");
  const settled = async (number) => { await tab.waitForTimeout(500); await tab.waitForFunction((number) => globalThis.germanyTravelTimes && germanyTravelTimes.isReady() && germanyTravelTimes.countedPlaces() === number && germanyTravelTimes.isComplete(), number, { timeout: 170000 }); await tab.waitForTimeout(1000); };
  const press = async (box, text) => { await tab.evaluate(([box, text]) => { const found = [...document.querySelectorAll(box + " button")].find((one) => one.textContent.trim() === text); if (!found) throw new Error("no button " + text); found.click(); }, [box, text]); await settled(PLACES.length); };
  const choose = async ([lng, lat]) => { await tab.evaluate(([lng, lat]) => { const { map } = germanyTravelTimes, lngLat = { lng, lat }; map.fire("click", { lngLat, point: map.project(lngLat), originalEvent: new MouseEvent("click") }); }, [lng, lat]); await tab.waitForFunction(() => !document.getElementById("selectionCard").hidden, null, { timeout: 20000 }); await tab.waitForTimeout(700); };
  const card = () => tab.evaluate(() => document.getElementById("selectionValues").innerText.replace(/\s+/g, " ")), picture = (name) => (pictures ? tab.screenshot({ path: path.join(pictures, "fairness-" + size + "-" + name + ".png") }) : null);
  await settled(0);
  for (const [number, [, lng, lat]] of PLACES.entries()) { await choose([lng, lat]); await tab.waitForFunction(() => !document.getElementById("addPlaceButton").disabled); await tab.evaluate(() => { document.getElementById("addPlaceButton").click(); document.getElementById("selectionClose").click(); }); await settled(number + 1); }
  await tab.evaluate(() => { const one = document.querySelector("#placesList input[type=number]"); one.value = 2; one.dispatchEvent(new Event("input")); one.dispatchEvent(new Event("change")); });
  await tab.evaluate(() => germanyTravelTimes.map.jumpTo({ center: [10.4, 51.2], zoom: 5.6 })); await settled(4);
  check("four choices beside each other", (await tab.evaluate(() => [...document.querySelectorAll("#acrossSwitch button")].map((one) => one.textContent).join("|"))) === "On average|Longest trip|Short and fair|Fairness %");
  // The value, the colour painted and the hours of every place, at each spot.
  const open = (at) => tab.evaluate(([lng, lat]) => { const { map } = germanyTravelTimes, lngLat = { lng, lat }; map.fire("click", { lngLat, point: map.project(lngLat), originalEvent: new MouseEvent("click") }); }, at);
  const eachThere = () => tab.waitForFunction(() => document.querySelector("#selectionValues .eachTime"), null, { timeout: 30000 });       // on a phone the page holds the hours of the chosen tile only
  const read = async () => { const all = { found: [] }; for (const spot of SPOTS) { await tab.evaluate((center) => germanyTravelTimes.map.jumpTo({ center, zoom: 10.5 }), spot); await settled(4); await open(spot); await tab.waitForTimeout(400); await settled(4); const one = await readOne([spot]); all.found.push(...one.found); all.dayparts = one.dayparts; all.active = one.active; } return all; };
  const readOne = (spots) => tab.evaluate(async (spots) => {
    const { map, mapView, state, regionMap, valueOfTile, settings } = germanyTravelTimes, up = (one) => Math.log(Math.tan(Math.PI / 4 + one * Math.PI / 360)), found = [];
    for (const [lng, lat] of spots) {
     
      const tile = regionMap.tiles.at(lat, lng), [y, x] = regionMap.tiles.point(tile).map((one) => one / 1e7), { box } = regionMap.drawn(), canvas = mapView.hexagonCanvas;
      const pixel = canvas.getContext("2d").getImageData(Math.floor((x - box.west) / (box.east - box.west) * canvas.width), Math.floor((up(box.north) - up(y)) / (up(box.north) - up(box.south)) * canvas.height), 1, 1).data;
      found.push({ value: valueOfTile(tile), colour: "#" + [...pixel.slice(0, 3)].map((one) => one.toString(16).padStart(2, "0")).join(""), hours: state.places.map((place) => [...(regionMap.hoursAt([regionMap.tiles.idText ? regionMap.tiles.idText(place.tile) : place.identifierText, state.direction, state.kindOfDay, state.ticketMode].join("|"), tile) || [])]), weights: state.places.map((place) => place.weight) });
    }
    return { found, dayparts: state.dayparts.map(({ hours, weight }) => ({ hours, weight })), active: state.activeDaypart };
  }, spots);
  const wanted = ({ found, dayparts, active }) => found.map(({ hours, weights }) => { const parts = active < 0 ? dayparts : [{ ...dayparts[active], weight: 1 }], all = parts.reduce((sum, one) => sum + one.weight, 0); return byDraws(hours.map((own) => parts.reduce((sum, one) => sum + (one.weight ? one.weight / all * one.hours.reduce((total, hour) => total + own[hour], 0) / one.hours.length : 0), 0)), weights); });
  const near = (one, other, most) => Math.abs(one - other) <= most, steps = [60, 70, 80, 85, 90, 95], colours = ["#ffffff", "#bfdfdd", "#7fbfba", "#3f9f98", "#2a7a75", "#155551", "#00302e"];
  const compareAll = async (what) => {
    await press("#acrossSwitch", "Short and fair"); const fair = await read(), fairWanted = wanted(fair); check(what + "“Short and fair”: the longer of two trips picked at random", fair.found.every(({ value }, at) => near(value, fairWanted[at].fair, 0.1)), fair.found.map(({ value }, at) => value.toFixed(1) + "/" + fairWanted[at].fair.toFixed(1)).join(" "));
    await press("#acrossSwitch", "Fairness %"); const part = await read(), partWanted = wanted(part); check(what + "“Fairness %”: the colour of every spot", part.found.every(({ colour }, at) => steps.some((end) => near(partWanted[at].fairness, end, 0.1)) || colour === colours[steps.filter((end) => partWanted[at].fairness >= end).length]), part.found.map(({ colour }, at) => partWanted[at].fairness.toFixed(1) + " " + colour).join(", "));
    check(what + "“Fairness %”: the values stay the average", part.found.every(({ value }, at) => near(value, partWanted[at].average, 0.1))); return partWanted;
  };
  await compareAll("");
  await press("#kindOfDaySwitch", "Sunday"); const [first] = await compareAll("Sunday, "); await press("#kindOfDaySwitch", "Mon–Thu"); const usual = wanted(await read())[1];
  await tab.evaluate(() => germanyTravelTimes.map.jumpTo({ center: [10.4, 51.2], zoom: 5.6 })); await settled(4); await choose(SPOTS[1]); await eachThere(); let text = await card();
  check("card: per cent first, then the average", text.startsWith("Fairness " + Math.round(usual.fairness) + "%") && text.includes("on average"), text.slice(0, 160)); await picture("percent");
  const seen = () => tab.evaluate(() => ({ title: document.getElementById("legendTitle").textContent, sentence: document.getElementById("acrossSentence").textContent, scale: !document.getElementById("fairnessScale").hidden, usualScale: document.getElementById("legendScale").getClientRects().length > 0, compare: !document.getElementById("compareButton").hidden, wide: document.documentElement.scrollWidth <= innerWidth, cut: [...document.querySelectorAll("#acrossSwitch button")].filter((one) => one.scrollWidth > one.clientWidth + 1).length }));
  let now = await seen(); check("legend of “Fairness %”", now.title.startsWith("Fairness, ") && now.scale && !now.usualScale && now.sentence.includes("still be far") && !now.compare, JSON.stringify(now)); check("nothing is cut off", now.wide && !now.cut);
  await press("#acrossSwitch", "Short and fair"); await eachThere(); text = await card(); now = await seen(); check("card: the average, then what it counts as", /on average.* counts as .* as trips are unequal/.test(text) && text.includes("Fairness " + Math.round(usual.fairness) + "%"), text.slice(0, 200)); check("legend of “Short and fair”", now.title.startsWith("Short and fair, ") && !now.scale && now.usualScale && now.sentence.includes("penalty"), now.title); await picture("fair");
  await press("#acrossSwitch", "On average"); await eachThere(); text = await card(); now = await seen(); check("on average: the fairness stands on the card, no sentence in the legend", text.includes("Fairness " + Math.round(usual.fairness) + "%") && !now.sentence && now.compare, text.slice(-60));
  await press("#acrossSwitch", "Fairness %"); await tab.evaluate(() => document.getElementById("trialReset").click()); await settled(4); text = await card(); now = await seen();
  check("“Reset trials” takes it back", !text.includes("Fairness") && !now.scale && now.usualScale && !now.title.startsWith("Fairness") && await tab.evaluate(() => document.querySelectorAll("#acrossSwitch button").length === 2 && document.querySelector("#acrossSwitch button").getAttribute("aria-pressed") === "true"), now.title);
  check("no script errors", !errors.length, errors.join(" / ")); console.log(failed ? "FAILED: " + failed + " of " + count : "ALL " + count + " PASSED"); await browser.close(); server.kill(); process.exitCode = failed ? 1 : 0;
})().catch((error) => { console.log("STOPPED: " + error.message.slice(0, 400)); process.exit(1); });
