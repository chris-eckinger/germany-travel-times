// The trial "Quicker for everybody" in the browser, at laptop and phone size (1 to 2 minutes):
//   node checks/site/quicker_check.js [site folder] [folder for pictures]
// The expected values come from the 24 hourly values that the page's workers send, for every tile of Germany, not from quicker.js.
const { chromium } = require("playwright"), path = require("path"), { address, serve } = require("./serve.js");
const site = path.resolve(process.argv[2] || path.join(__dirname, "..", "..", "site")), pictures = process.argv[3];
const PLACES = [["Köln", 50.9430, 6.9589, 1], ["München", 48.1402, 11.5600, 3]];
const SPOTS = { Kassel: [51.3127, 9.4470], Frankfurt: [50.1071, 8.6638], Leipzig: [51.3455, 12.3821], Hamburg: [53.5528, 10.0067], Flensburg: [54.7740, 9.4370] };
const SIZES = { laptop: { viewport: { width: 1366, height: 768 } }, phone: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } };
let failed = 0;
const check = (size, what, isGood, detail = "") => { if (!isGood) failed++; console.log((isGood ? "ok      " : "FAILED  ") + size + ": " + what + (detail !== "" ? " (" + detail + ")" : "")); };
const inWords = (minutes) => (minutes < 60 ? minutes + " min" : Math.floor(minutes / 60) + " h" + (minutes % 60 ? " " + String(minutes % 60).padStart(2, "0") : ""));

async function run(browser, size) {
  const page = await (await browser.newContext({ ...SIZES[size], deviceScaleFactor: pictures ? 2 : 1 })).newPage(), errors = [];
  page.on("pageerror", (error) => errors.push(error.message)); page.on("dialog", (dialog) => dialog.accept());
  await page.addInitScript((places) => { const key = "germany-travel-times-v1"; if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ places: places.map(([name, latitude, longitude, weight]) => ({ identifierText: "", name, weight, point: [Math.round(latitude * 1e7), Math.round(longitude * 1e7)] })), direction: "from", prepareViews: false })); }, PLACES);
  await page.addInitScript(() => { const Original = Worker; window.heard = []; window.Worker = class extends Original { constructor(...given) { super(...given); this.addEventListener("message", ({ data }) => { if (data && data.type === "result" && data.minutes) window.heard.push(data.minutes.slice()); }); } }; });
  const tap = async ([latitude, longitude], zoom = 6) => {
    await page.evaluate(() => { if (!document.getElementById("selectionCard").hidden) document.getElementById("selectionClose").click(); });   // the card may cover the spot
    await page.evaluate(([latitude, longitude, zoom]) => germanyTravelTimes.map.jumpTo({ center: [longitude, zoom > 6 ? latitude : latitude - 1.2], zoom }), [latitude, longitude, zoom]); await page.waitForTimeout(900);
    const at = await page.evaluate(([latitude, longitude]) => { const map = germanyTravelTimes.map, spot = map.project([longitude, latitude]), box = map.getContainer().getBoundingClientRect(); return [spot.x + box.left, spot.y + box.top]; }, [latitude, longitude]);
    if (size === "phone") await page.touchscreen.tap(...at); else await page.mouse.click(...at); await page.waitForTimeout(700);
  };
  const card = () => page.evaluate(() => document.getElementById("selectionValues").innerText);
  const picture = (name) => (pictures ? page.screenshot({ path: path.join(pictures, "quicker-" + size + "-" + name + ".png") }) : null);
  const trial = (value) => page.evaluate((value) => [...document.querySelectorAll("[data-trial=quicker] button, button[data-trial=quicker]")].find((button) => button.dataset.value === value).click(), value);
  // Every tile one by one, from the hourly values: the largest saving that all places share, and the tiles that save all 10 min.
  const expected = (tile) => page.evaluate((tile) => {
    const g = germanyTravelTimes, state = g.state, parts = state.activeDaypart >= 0 ? [{ hours: state.dayparts[state.activeDaypart].hours, weight: 1 }] : state.dayparts.filter((part) => part.weight > 0 && part.hours.length), all = parts.reduce((sum, part) => sum + part.weight, 0);
    const own = state.places.map((place) => window.heard.find((minutes) => minutes.subarray(place.tile * 24, place.tile * 24 + 24).every((value) => value === 0)));
    const time = (minutes, at) => { let sum = 0; for (const part of parts) { let inPart = 0; for (const hour of part.hours) { const value = minutes[at * 24 + hour]; if (value >= 1440) return NaN; inPart += value; } sum += part.weight / all * inPart / part.hours.length; } return sum; };
    const here = own.map((minutes) => time(minutes, tile)), framed = g.framed(); let most = 0, inside = 0, wrong = 0, near = 0; const examples = [];
    for (let other = 0; other < g.tiles.count; other++) {
      const saving = Math.min(...own.map((minutes, place) => here[place] - time(minutes, other)));
      if (saving > most && g.tiles.population[other] > 0) most = saving;
      if (saving >= 10) inside++;
      if (framed && Boolean(framed[other]) !== saving >= 10) { if (Math.abs(saving - 10) < 0.05) near++; else { wrong++; if (examples.length < 4) examples.push(saving.toFixed(3) + (framed[other] ? " framed" : " open")); } }
    }
    return { most, inside, wrong, examples, near, here: here.map(Math.round), shown: g.savingAt(tile) };
  }, tile);
  // The tile that was really tapped: zoomed out, a tap may land beside the spot.
  const tappedTile = () => page.evaluate(() => germanyTravelTimes.state.selection.tile);

  await page.goto(address + "#trials=1&everywhere=off");
  await page.waitForFunction(() => window.germanyTravelTimes && !document.getElementById("acrossSwitch").hidden && document.querySelector("#acrossSwitch button"), null, { timeout: 120000 });
  await page.waitForTimeout(1000); await tap(SPOTS.Kassel);
  check(size, "without the trial the card has no such sentence", /on average/.test(await card()) && !/each of your places/.test(await card()));
  await trial("on"); await page.waitForTimeout(700);
  for (const [name, spot] of Object.entries(SPOTS)) {
    if (name !== "Kassel") await tap(spot);
    const text = await card(), own = await expected(await tappedTile()), sentence = own.most >= 10 ? "Another spot is at least " + inWords(Math.floor(own.most / 5) * 5) + " quicker from each of your places." : "No other spot is 10 min quicker from each of your places.";
    check(size, name + ": the sentence is right", text.includes(sentence) && (own.most < 10 ? own.shown === 0 : Math.abs(own.shown - own.most) < 0.05), own.here.join(" and ") + " min; exactly " + own.most.toFixed(2) + ", page " + own.shown.toFixed(2) + ": " + (text.includes(sentence) ? sentence : "card: " + text.replace(/\n+/g, " / ")));
  }
  await tap(PLACES[0].slice(1, 3), 14); check(size, "no sentence at one of the places itself", !/each of your places/.test(await card()), (await card()).replace(/\n+/g, " / "));
  await tap(SPOTS.Kassel); await picture("card");
  await page.click(".savingButton"); await page.waitForTimeout(1200); await page.evaluate(() => germanyTravelTimes.map.jumpTo({ center: [9.6, 50.0], zoom: 5.9 })); await page.waitForTimeout(1500); await picture("frame");
  const framed = await expected(await tappedTile()), legend = await page.evaluate(() => { const line = document.getElementById("compareFramed"); return line && line.getClientRects().length ? line.innerText.trim() : ""; });
  check(size, "tapped, the sentence starts the comparison, with the frame explained", legend === "Framed: at least 10 min quicker from each of your places.", legend);
  check(size, "inside the frame lie exactly the tiles that save every place 10 min", framed.inside > 0 && framed.wrong === 0, framed.inside + " tiles, " + framed.near + " at the border by rounding, wrong: " + framed.wrong + " " + framed.examples.join(", "));
  const painting = await page.evaluate(async () => { const times = []; for (const zoom of [5.2, 7.5, 10.5]) { germanyTravelTimes.map.jumpTo({ center: [8.47, 49.48], zoom }); await new Promise((resolve) => setTimeout(resolve, 1500)); times.push("zoom " + zoom + " " + Math.round(germanyTravelTimes.lastPaintMilliseconds ? germanyTravelTimes.lastPaintMilliseconds() : NaN) + " ms"); } const start = performance.now(); germanyTravelTimes.savingAt(1000); return times.join(", ") + "; the sentence " + Math.round(performance.now() - start) + " ms"; });
  await picture("near"); console.log("        " + size + ": painting " + painting);
  await page.evaluate(() => document.querySelector("#directionSwitch button[data-value=to]").click()); await page.waitForFunction(() => germanyTravelTimes.isComplete() && germanyTravelTimes.state.direction === "to" && !document.getElementById("acrossSwitch").hidden, null, { timeout: 120000 }); await page.waitForTimeout(2500);
  check(size, "in the other direction the words follow", /to each of your places/.test(await card()), ((await card()).match(/.*each of your places\./) || [""])[0]);
  await trial("off"); await page.waitForTimeout(900);
  check(size, "switched off, sentence and frame are gone", !/each of your places/.test(await card()) && await page.evaluate(() => !germanyTravelTimes.framed() && document.getElementById("compareFramed").hidden));
  check(size, "no script errors", !errors.length, errors.join("; "));
}
(async () => {
  const server = await serve(site), browser = await chromium.launch();
  try { await Promise.all(Object.keys(SIZES).map((size) => run(browser, size))); } catch (error) { failed++; console.log("FAILED  " + error.message); } finally { await browser.close(); server.kill(); }
  console.log(failed ? "FAILED: " + failed : "PASSED"); process.exit(failed ? 1 : 0);
})();
