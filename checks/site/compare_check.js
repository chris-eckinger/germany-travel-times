// "Compare with here" in the browser, at laptop and phone size (about 1 minute):
//   node checks/site/compare_check.js [site folder] [folder for pictures]
const { chromium } = require("playwright"), path = require("path"), { address, serve } = require("./serve.js");
const site = path.resolve(process.argv[2] || path.join(__dirname, "..", "..", "site")), pictures = process.argv[3];
const PLACES = [["Frankfurt", 50.1071, 8.6638], ["Mannheim", 49.4796, 8.4699]], HERE = [49.8726, 8.6512], OTHER = [49.98, 8.40];
const SIZES = { laptop: { viewport: { width: 1366, height: 768 } }, phone: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } };
let failed = 0;
const check = (size, what, isGood, detail = "") => { if (!isGood) failed++; console.log((isGood ? "ok      " : "FAILED  ") + size + ": " + what + (detail !== "" ? " (" + detail + ")" : "")); };

async function run(browser, size) {
  const page = await (await browser.newContext({ ...SIZES[size], deviceScaleFactor: pictures ? 2 : 1 })).newPage(), errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  // Germany alone, as on a device that names no memory and has no mouse: quick, and the comparison is the same.
  await page.addInitScript(() => { Object.defineProperty(Navigator.prototype, "deviceMemory", { get: () => undefined, configurable: true }); const ask = window.matchMedia.bind(window); window.matchMedia = (question) => ask(question === "(pointer: fine)" ? "not all" : question); });
  await page.addInitScript((places) => { const key = "germany-travel-times-v1"; if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ places: places.map(([name, latitude, longitude]) => ({ identifierText: "", name, weight: 1, point: [Math.round(latitude * 1e7), Math.round(longitude * 1e7)] })), direction: "from", prepareViews: false })); }, PLACES);
  const settled = async () => { await page.waitForFunction(() => window.germanyTravelTimes && window.germanyTravelTimes.allValues() && /^(?:(?:From|To|By public transport from|By public transport to) \d+ places, |(?:By p|P)ublic transport · tap)/.test(document.getElementById("statusLine").textContent), null, { timeout: 90000 }); await page.waitForTimeout(800); };
  const tap = async ([latitude, longitude]) => {
    const spot = await page.evaluate(([lat, lon]) => { const map = window.germanyTravelTimes.map, at = map.project([lon, lat]), box = map.getContainer().getBoundingClientRect(); return [at.x + box.left, at.y + box.top]; }, [latitude, longitude]);
    if (size === "phone") await page.touchscreen.tap(...spot); else await page.mouse.click(...spot);
    await page.waitForTimeout(700);
  };
  // What the page shows, and the same worked out here from the values alone.
  const look = () => page.evaluate(([lat, lon]) => {
    const { allValues, colouring, tileAtPoint } = window.germanyTravelTimes, list = allValues(), numbers = colouring().numbers, shown = colouring().colours, here = list[tileAtPoint(lat, lon)], borders = [-120, -60, -30, -10, 10, 30, 60, 120], steps = shown.slice(-9);
    let wrong = 0, shorter = 0, longer = 0;
    for (let tile = 0; tile < list.length; tile++) {
      const difference = list[tile] - here; if (difference !== difference) continue;
      if (difference < 0) shorter++; else if (difference > 0) longer++;
      if (shown[numbers[tile]] !== steps[borders.filter((border) => difference >= border).length]) wrong++;
    }
    const visible = (id) => { const box = document.getElementById(id); return Boolean(box && box.offsetParent); };
    return { wrong, shorter, longer, here, title: document.getElementById("legendTitle").textContent, sentence: (document.getElementById("compareSentence") || {}).innerText || "", card: document.getElementById("selectionValues").innerText, button: visible("compareButton"), scale: visible("legendScale"), compareScale: visible("compareScale"), end: visible("compareEnd"), filter: Boolean(document.querySelector(".filterRow").offsetParent), marks: document.querySelectorAll(".hereBadge").length };
  }, HERE);
  const picture = (name) => (pictures ? page.screenshot({ path: path.join(pictures, "compare-" + size + "-" + name + ".png") }) : null);

  await page.goto(address); await settled();
  await page.evaluate((zoom) => window.germanyTravelTimes.map.jumpTo({ center: [8.6, 49.85], zoom }), size === "phone" ? 8.3 : 9); await page.waitForTimeout(1500);
  await tap(HERE); const without = await look();
  await picture("before");
  check(size, "the card offers it, the map shows travel times", without.button && !without.end && !without.marks && without.scale);
  await page.click("#compareButton"); await page.waitForTimeout(1200); const on = await look(); await picture("on");
  check(size, "every tile has the step of its difference", on.wrong === 0 && on.shorter > 0 && on.longer > 0, on.shorter + " shorter, " + on.longer + " longer, " + on.wrong + " wrong");
  check(size, "the legend names the tile and its time, with a scale of its own", /^Compared with .+ \(.+\), Mon–Thu, /.test(on.title) && /^Blue: on average quicker to reach from Frankfurt and Mannheim than .+ Orange: slower\.$/.test(on.sentence) && on.compareScale && !on.scale && !on.filter && on.marks === 1, on.title);
  check(size, "the button is gone while its own tile is selected", !on.button && on.end);
  await tap(OTHER); const other = await look(); await picture("other");
  check(size, "another tile says how much longer or shorter", /^(\d+ min|\d+ h \d\d) (quicker|slower) than /.test(other.card) && /Frankfurt\s+(\d+ min|\d+ h \d\d)\s+(\d+ min|\d+ h \d\d) (quicker|slower)/.test(other.card) && other.button, other.card.split("\n").slice(0, 2).join(" / "));
  await page.evaluate(() => document.querySelectorAll("#daypartBar button").forEach((button) => { if (/Evening/.test(button.textContent)) button.click(); })); await page.waitForTimeout(1200); const evening = await look();
  check(size, "another part of the day compares anew", evening.wrong === 0 && evening.here !== on.here && /, evening$/.test(evening.title), evening.title);
  await page.evaluate(() => { for (const box of document.querySelectorAll("#panel, #finder")) box.scrollTop = 0; }); await page.click("#selectionClose"); await page.click("#compareEnd"); await page.waitForTimeout(800); const ended = await look();
  check(size, "ending brings the travel times back", ended.scale && !ended.end && !ended.marks && ended.filter === without.filter && !/^Compared/.test(ended.title));
  await tap(HERE); await page.click("#compareButton"); await page.waitForTimeout(600);
  await page.evaluate(() => [...document.querySelectorAll("#directionSwitch button")].find((button) => button.dataset.value === "to").click()); await page.waitForTimeout(500); await settled(); await page.waitForTimeout(1500); const towards = await look();
  check(size, "the other direction turns the sentence round", /^Blue: on average a quicker way to Frankfurt and Mannheim than from /.test(towards.sentence) && towards.wrong === 0, towards.sentence);
  page.once("dialog", (dialog) => dialog.accept());
  await page.evaluate(() => [...document.querySelectorAll("#panel button")].find((button) => button.textContent === "Clear").click()); await page.waitForTimeout(1200);
  const cleared = await page.evaluate(() => ({ places: window.germanyTravelTimes.state.places.length, marks: document.querySelectorAll(".hereBadge").length, isComparing: document.body.classList.contains("comparing"), end: Boolean(document.getElementById("compareEnd")) }));
  check(size, "without places the comparison ends", !cleared.places && !cleared.marks && !cleared.isComparing && !cleared.end);
  check(size, "no script errors", !errors.length, errors.join("; "));
}
(async () => {
  const server = await serve(site), browser = await chromium.launch();
  try { await Promise.all(Object.keys(SIZES).map((size) => run(browser, size))); } catch (error) { failed++; console.log("FAILED  " + error.message); } finally { await browser.close(); server.kill(); }
  console.log(failed ? "FAILED: " + failed : "PASSED"); process.exit(failed ? 1 : 0);
})();
