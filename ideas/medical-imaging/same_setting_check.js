// Does the same setting always show the same map, however one got there? A program presses switches at random while the page is calculating (day,
// direction, hours, average or longest trip, weights, a place taken out, the filter, the map moved). Then the same setting is opened in a fresh
// browser, and the two painted maps, the legend and the switches in view must be the same. No script error may occur.
//     node checks/site/same_setting_check.js <site folder> [laptop|phone|both] [sequences per size] [first number]
// About half a minute per sequence; 4 per size unless told otherwise. The same number always gives the same presses (their timing varies a little).
const path = require("path"), { chromium } = require("playwright"), { serve, address } = require("./serve.js");
const [folder, sizes = "both", many = "4", first = "1"] = process.argv.slice(2);
if (!folder) { console.log("A site folder is needed, for example docs"); process.exit(2); }
const PAGE = process.env.PAGE === undefined ? "trial/" : process.env.PAGE;
const TOWNS = [["Anna", 53.55, 10.0], ["Ben", 50.94, 6.96], ["Cleo", 48.14, 11.56], ["Dan", 51.34, 12.38]];
const placeOf = ([name, latitude, longitude]) => ({ identifierText: "", name, weight: 1, point: [Math.round(latitude * 1e7), Math.round(longitude * 1e7)] });
const SIZES = { laptop: { viewport: { width: 1280, height: 800 } }, phone: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } };
function randomFrom(seed) {
  return () => { seed = (seed + 0x6D2B79F5) | 0; let mixed = Math.imul(seed ^ (seed >>> 15), 1 | seed); mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed; return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296; };
}
// One press; what and which are numbers from 0 to 1. Answers what was pressed.
function press([what, which]) {
  const page = globalThis.germanyTravelTimes, choose = (list) => list[Math.floor(which * list.length)];
  const click = (selector) => { const button = choose([...document.querySelectorAll(selector)].filter((one) => !one.disabled && !one.closest("[hidden]"))); if (!button) return "-"; button.click(); return button.textContent.trim().slice(0, 20); };
  const tell = (input, ...events) => events.forEach((name) => input.dispatchEvent(new Event(name, { bubbles: true })));
  if (what < 0.2) return click("#kindOfDaySwitch button");
  if (what < 0.35) return click("#directionSwitch button");
  if (what < 0.45) return click("#acrossSwitch button");
  if (what < 0.6) return click(".chip");
  if (what < 0.72) {
    const button = page.state.places.length > 1 && choose([...document.querySelectorAll("#placesList button")].filter((one) => /✕|×|remove/i.test(one.textContent + one.title + (one.getAttribute("aria-label") || ""))));
    if (!button) return "-"; button.click(); return "a place out";
  }
  if (what < 0.82) { const input = choose([...document.querySelectorAll("#placesList input[type=number], #placesList input[inputmode]")]); if (!input) return "-"; input.value = String(1 + Math.floor(which * 37) % 4); tell(input, "input", "change"); return "weight " + input.value; }
  if (what < 0.92) { const slider = document.getElementById("filterSlider"); if (slider.disabled) return "-"; slider.value = String(Math.floor(which * (Number(slider.max) + 1))); tell(slider, "input"); return "filter " + slider.value; }
  page.map.jumpTo({ center: [7 + which * 6, 48 + what * 4], zoom: 5.5 + which * 4 }); return "map moved";
}
// The finished map at one fixed view, once it has been the same twice in a row.
async function finished(page) {
  await page.evaluate(() => { document.activeElement.blur(); germanyTravelTimes.map.jumpTo({ center: [9.9, 51.5], zoom: 6.2 }); }); await page.waitForTimeout(700);
  for (let last = "", round = 0; ; round++) {
    await page.waitForFunction(() => germanyTravelTimes.isComplete(), null, { timeout: 120000 }); await page.waitForTimeout(500);
    const mark = await page.evaluate(() => germanyTravelTimes.isComplete() && germanyTravelTimes.pictureMark());
    if (mark && mark === last) break; last = mark; if (round > 60) throw new Error("the map does not come to rest");
  }
  return page.evaluate(() => {
    const words = (list) => list.map((one) => one.textContent.replace(/\s+/g, " ").trim()).join(" / ");
    return { map: germanyTravelTimes.pictureMark(), "switches in view": words([...document.querySelectorAll("#side [aria-pressed=true]")].filter((one) => one.getClientRects().length)), legend: words([...document.querySelectorAll("#legend")]) };
  });
}
(async () => {
  const server = await serve(path.resolve(folder)), browser = await chromium.launch(); let failed = 0, count = 0;
  try {
    for (const size of sizes === "both" ? ["laptop", "phone"] : [sizes]) for (let number = Number(first); number < Number(first) + Number(many); number++) {
      const errors = [], random = randomFrom(number + (size === "phone" ? 1000 : 0)), pressed = [];
      const open = async (kept, key) => {
        const context = await browser.newContext(SIZES[size]), page = await context.newPage(); page.on("pageerror", (error) => errors.push(error.message));
        await context.route((url) => url.hostname !== "localhost", (route) => route.abort());
        await context.addInitScript(([name, content]) => { for (const one of name ? [name] : ["travel-times-trial-v1", "germany-travel-times-v1"]) if (!localStorage.getItem(one)) localStorage.setItem(one, content); }, [key, kept]);
        await page.goto(address + PAGE); await page.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady(), null, { timeout: 120000 });
        return { context, page };
      };
      const one = await open(JSON.stringify({ places: TOWNS.slice(0, 2 + Math.floor(random() * 3)).map(placeOf) }));
      for (let left = 6 + Math.floor(random() * 6); left > 0; left--) { await one.page.waitForTimeout(random() < 0.6 ? random() * 400 : random() * 3500); pressed.push(await one.page.evaluate(press, [random(), random()])); }
      const after = await finished(one.page), key = await one.page.evaluate(() => germanyTravelTimes.settings.storageKey), kept = await one.page.evaluate((name) => localStorage.getItem(name), key); await one.context.close();
      const other = await open(kept, key);
      // Kept or not, "Longest trip" is set again if it was on.
      if (/Longest trip/.test(after.legend)) { await other.page.waitForFunction(() => germanyTravelTimes.isComplete(), null, { timeout: 120000 }); await other.page.evaluate(() => { const button = [...document.querySelectorAll("#acrossSwitch button")].find((one) => /Longest/.test(one.textContent)); if (button) button.click(); }); }
      const fresh = await finished(other.page); await other.context.close();
      const different = Object.keys(after).filter((name) => after[name] !== fresh[name]), isGood = !different.length && !errors.length; count++; if (!isGood) failed++;
      console.log(`${isGood ? "ok     " : "FAILED "} ${size} ${number}: ${pressed.join(" > ")}`);
      for (const name of different) console.log(`          ${name}\n            pressed: ${after[name]}\n            fresh:   ${fresh[name]}`);
      for (const text of new Set(errors)) console.log("          script error: " + text);
    }
    console.log(failed ? `${failed} of ${count} failed` : `All ${count} the same`);
  } finally { await browser.close(); server.kill(); }
  process.exit(failed ? 1 : 0);
})().catch((error) => { console.error(error); process.exit(1); });
