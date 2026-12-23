// The trial "Fairness" in the browser, at laptop and phone size (1 to 2 minutes):
//   node checks/site/fairness_check.js [site folder] [folder for pictures]
// The expected values come from the 24 hourly values of each place and from the meaning of the numbers (two places picked at
// random), not from the formula in fairness.js.
const { chromium } = require("playwright"), path = require("path"), { address, serve } = require("./serve.js");
const site = path.resolve(process.argv[2] || path.join(__dirname, "..", "..", "site")), pictures = process.argv[3];
const PLACES = [["Hamburg", 53.5528, 10.0067, 2], ["Berlin", 52.5251, 13.3694, 1], ["Köln", 50.9430, 6.9589, 1], ["München", 48.1402, 11.5600, 1]];
const SPOTS = [[52.3765, 9.7410], [51.3155, 9.4470], [50.1071, 8.6638], [51.3450, 12.3810], [48.5740, 13.4510], [53.5528, 10.0067], [54.7740, 9.4370], [51.5450, 9.9270]], TAP = SPOTS[0];
const SIZES = { laptop: { viewport: { width: 1366, height: 768 } }, phone: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } };
let failed = 0;
const check = (size, what, isGood, detail = "") => { if (!isGood) failed++; console.log((isGood ? "ok      " : "FAILED  ") + size + ": " + what + (detail !== "" ? " (" + detail + ")" : "")); };

// Every pair of draws one by one: the chance of the pair times the longer trip, and times the difference.
function byDraws(times, weights) {
  const all = weights.reduce((sum, weight) => sum + weight, 0); let average = 0, longer = 0, difference = 0;
  times.forEach((time, first) => { average += time * weights[first] / all; times.forEach((other, second) => { const chance = weights[first] * weights[second] / all / all; longer += chance * Math.max(time, other); difference += chance * Math.abs(time - other); }); });
  return { average, fair: longer, fairness: 100 - 100 * difference / (2 * average) };
}
async function run(browser, size) {
  const page = await (await browser.newContext({ ...SIZES[size], deviceScaleFactor: pictures ? 2 : 1 })).newPage(), errors = [];
  page.on("pageerror", (error) => errors.push(error.message)); page.on("dialog", (dialog) => dialog.accept());
  await page.addInitScript((places) => { const key = "germany-travel-times-v1"; if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ places: places.map(([name, latitude, longitude, weight]) => ({ identifierText: "", name, weight, point: [Math.round(latitude * 1e7), Math.round(longitude * 1e7)] })), direction: "from", prepareViews: false })); }, PLACES);
  // Hears every finished result of the page's workers and notes the 24 hourly values at the spots.
  await page.addInitScript((spots) => {
    const Original = Worker; window.heard = [];
    window.Worker = class extends Original { constructor(...given) { super(...given); this.addEventListener("message", ({ data }) => {
      if (!data || data.type !== "result" || !data.minutes || !window.germanyTravelTimes) return;
      const g = window.germanyTravelTimes, hours = (tile) => Array.from(data.minutes.subarray(tile * 24, tile * 24 + 24));
      window.heard.push({ atSpots: spots.map(([latitude, longitude]) => hours(g.tileAtPoint(latitude, longitude))), atPlaces: Object.fromEntries(g.state.places.map((place) => [place.name, hours(place.tile).reduce((sum, minutes) => sum + minutes, 0)])) });
    }); } };
  }, SPOTS);
  const picture = (name) => (pictures ? page.screenshot({ path: path.join(pictures, "fairness-" + size + "-" + name + ".png") }) : null);
  const choices = () => page.evaluate(() => [...document.querySelectorAll("#acrossSwitch button")].map((button) => button.textContent).join(" | "));
  const press = (box, value) => page.evaluate(([box, value]) => [...document.querySelectorAll(box + " button")].find((button) => button.dataset.value === value).click(), [box, value]);
  const isShown = (what) => page.waitForFunction((what) => germanyTravelTimes.acrossShown() === what, what, { timeout: 60000 });
  const look = () => page.evaluate(() => {
    const visible = (id) => Boolean(document.getElementById(id).getClientRects().length);
    return { title: document.getElementById("legendTitle").textContent, sentence: visible("acrossSentence") ? document.getElementById("acrossSentence").textContent : "", card: document.getElementById("selectionValues").innerText, times: visible("legendScale"), own: visible("fairnessScale"), compare: visible("compareButton") };
  });
  // What the page has at the spots, beside the 24 hourly values of every place there.
  const spots = () => page.evaluate((spots) => {
    const g = germanyTravelTimes, state = g.state, colours = g.colouring(), fairness = g.fairnessValues();
    const counted = state.activeDaypart >= 0 ? [{ hours: state.dayparts[state.activeDaypart].hours, weight: 1 }] : state.dayparts.filter((part) => part.weight > 0 && part.hours.length).map((part) => ({ hours: part.hours, weight: part.weight }));
    // The result that belongs to a place is the one with no time to that place's own tile.
    const all = state.places.map((place) => { const own = window.heard.find((result) => result.atPlaces[place.name] === 0); return own ? own.atSpots : null; });
    return spots.map(([latitude, longitude], number) => { const tile = g.tileAtPoint(latitude, longitude); return { value: g.valueOfTile(tile), fairness: fairness ? fairness[tile] : null, colour: colours.colours[colours.numbers[tile]], counted, weights: state.places.map((place) => place.weight), hours: all.map((atSpots) => atSpots && atSpots[number]) }; });
  }, SPOTS);
  const expected = (spot) => byDraws(spot.hours.map((hours) => { const all = spot.counted.reduce((sum, part) => sum + part.weight, 0); return spot.counted.reduce((sum, part) => sum + part.weight / all * part.hours.reduce((minutes, hour) => minutes + hours[hour], 0) / part.hours.length, 0); }), spot.weights);
  const STEPS = [[60, "#ffffff"], [70, "#bfdfdd"], [80, "#7fbfba"], [85, "#3f9f98"], [90, "#2a7a75"], [95, "#155551"], [101, "#00302e"]];
  const compareSpots = async (what, kind) => {
    const all = (await spots()).filter((spot) => spot.hours.every(Boolean)); let worst = 0, isRight = all.length >= 4;
    for (const spot of all) { const own = expected(spot), shown = kind === "fairness" ? spot.fairness : spot.value; worst = Math.max(worst, Math.abs(shown - own[kind])); if (kind === "fairness" && spot.colour !== STEPS.find(([upTo]) => shown < upTo)[1]) isRight = false; }
    check(size, what, isRight && worst < 0.1, all.length + " spots, largest difference " + worst.toFixed(3) + (kind === "fairness" ? " points" : " min"));
  };

  await page.goto(address + "#trials=1");
  await page.waitForFunction(() => window.germanyTravelTimes && !document.getElementById("acrossSwitch").hidden && document.querySelector("#acrossSwitch button"), null, { timeout: 120000 });
  await page.waitForTimeout(1000);
  check(size, "without the trial the switch is as before", (await choices()) === "On average | Longest trip", await choices());
  await page.evaluate(() => germanyTravelTimes.map.jumpTo({ center: [10.1, 51.6], zoom: 6 })); await page.waitForTimeout(1200);
  const at = await page.evaluate(([latitude, longitude]) => { const map = germanyTravelTimes.map, spot = map.project([longitude, latitude]), box = map.getContainer().getBoundingClientRect(); return [spot.x + box.left, spot.y + box.top]; }, TAP);
  if (size === "phone") await page.touchscreen.tap(...at); else await page.mouse.click(...at);
  await page.waitForTimeout(900); const before = await look();
  check(size, "without the trial the card says nothing of fairness", /on average/.test(before.card) && !/[Ff]air/.test(before.card));
  await press("[data-trial=fairness]", "on"); await page.waitForTimeout(800); const offered = await look();
  check(size, "with the trial the switch has three choices and the card names the fairness", (await choices()) === "Average | Short and fair | Fairness %" && /Fairness \d+%/.test(offered.card) && offered.title === before.title, (offered.card.match(/Fairness \d+%/) || [""])[0]);
  await page.evaluate(() => { const panel = document.getElementById("panel"); if (panel.classList.contains("collapsed")) document.getElementById("panelHeader").click(); document.getElementById("acrossSwitch").scrollIntoView({ block: "center" }); }); await page.waitForTimeout(700);
  check(size, "the switch stands on one line", await page.evaluate(() => [...document.querySelectorAll("#acrossSwitch button")].every((button) => button.scrollWidth <= button.clientWidth + 1 && button.getBoundingClientRect().height < 46)));
  await picture("switch"); if (size === "phone") await page.click("#panelHeader");
  await picture("average");
  await press("#acrossSwitch", "fair"); await isShown("fair"); await page.waitForTimeout(700); const fair = await look(); await picture("fair");
  check(size, "\"Short and fair\": minutes on the scale of travel times, with its sentence; the card has both times", /^Short and fair/.test(fair.title) && fair.times && !fair.own && fair.sentence && /on average[^]*counts as .* as trips are unequal/.test(fair.card) && !fair.compare, fair.card.split("\n").slice(0, 2).join(" / "));
  await compareSpots("\"Short and fair\" is the longer trip of two places picked at random", "fair");
  await press("#acrossSwitch", "fairness"); await isShown("fairness"); await page.waitForTimeout(700); const fairness = await look(); await picture("fairness");
  check(size, "\"Fairness %\": a scale of its own instead of that of the travel times", /^Fairness/.test(fairness.title) && fairness.own && !fairness.times && fairness.sentence && /^Fairness \d+%/.test(fairness.card) && !fairness.compare, fairness.card.split("\n").slice(0, 2).join(" / "));
  await compareSpots("the fairness is right, in the colour of its step", "fairness"); await compareSpots("beside it the page still has the average", "average");
  const timed = async (what, act) => { const took = await page.evaluate(async (act) => { const start = performance.now(), before = germanyTravelTimes.allValues(); new Function(act)(); while (germanyTravelTimes.allValues() === before && performance.now() - start < 20000) await new Promise((resolve) => setTimeout(resolve, 5)); return performance.now() - start; }, act); await page.waitForTimeout(500); return what + " " + Math.round(took) + " ms"; };
  const setWeight = (weight) => "const input = document.querySelector('#placesList input[type=number]'); input.value = '" + weight + "'; input.dispatchEvent(new Event('input', { bubbles: true })); input.dispatchEvent(new Event('change', { bubbles: true }));";
  const daypart = (name) => "[...document.querySelectorAll('#daypartBar button')].find((button) => button.textContent === '" + name + "').click();";
  const took = [await timed("weight", setWeight(5))]; await compareSpots("another weight", "fairness");
  took.push(await timed("part of the day", daypart("Evening"))); await compareSpots("another part of the day", "fairness");
  await press("#acrossSwitch", "average"); await page.waitForTimeout(600); took.push(await timed("| for the average: weight", setWeight(2)), await timed("part of the day", daypart("Overall")));
  console.log("        " + size + ": until the new values stand: " + took.join(", "));
  await press("#acrossSwitch", "fair"); await isShown("fair"); await press("[data-trial=fairness]", "off"); await page.waitForTimeout(1000); const off = await look();
  check(size, "switched off, the page is as before", (await choices()) === "On average | Longest trip" && off.title === before.title && !off.sentence && off.times && !/[Ff]air/.test(off.card));
  check(size, "no script errors", !errors.length, errors.join("; "));
}
(async () => {
  const same = byDraws([288, 197, 59], [1, 1, 1]);
  const own = await import("data:text/javascript;base64," + require("fs").readFileSync(path.join(site, "fairness.js")).toString("base64")), ones = [1, 1, 1], times = [288, 197, 59];
  check("example", "4 h 48, 3 h 17, 59 min: fairness 72%, short and fair 3 h 52", Math.round(own.fairnessOf(times, ones)) === 72 && Math.round(own.fairToAllOf(times, ones)) === 232 && Math.abs(own.fairToAllOf(times, ones) - same.fair) < 1e-9);
  check("example", "a weight of 2 is the same as the place twice; a missing time gives none", Math.abs(own.giniOf([288, 59], [2, 1]) - own.giniOf([288, 288, 59], ones)) < 1e-12 && Number.isNaN(own.fairnessOf([288, NaN], [1, 1])));
  const server = await serve(site), browser = await chromium.launch();
  try { await Promise.all(Object.keys(SIZES).map((size) => run(browser, size))); } catch (error) { failed++; console.log("FAILED  " + error.message); } finally { await browser.close(); server.kill(); }
  console.log(failed ? "FAILED: " + failed : "PASSED"); process.exit(failed ? 1 : 0);
})();
