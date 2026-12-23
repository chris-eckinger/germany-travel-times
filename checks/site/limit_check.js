// More countries than a device probably holds: the page says so before it starts again, and goes on only when the visitor says so.
//     SITE_FOLDER=<site with sweden, norway, finland> node checks/site/limit_check.js
const path = require("node:path"), { chromium } = require("playwright");
const siteFolder = process.env.SITE_FOLDER || path.resolve(__dirname, "..", "..", "site"), { address, serve, chosenByHand } = require("./serve.js");
const SIZES = { laptop: { viewport: { width: 1366, height: 800 } }, phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } };
const outcomes = [], check = (name, passed, detail) => { outcomes.push(Boolean(passed)); console.log((passed ? "ok      " : "FAILED  ") + name + (detail ? ": " + detail : "")); };
(async () => {
  const server = await serve(siteFolder), browser = chosenByHand(await chromium.launch());
  try {
    for (const [size, memory, already, more, warns] of [["phone", 8, ["luxembourg"], "denmark", false], ["phone", 8, ["sweden"], "norway", true], ["phone", undefined, ["luxembourg"], "denmark", false], ["phone", undefined, ["luxembourg"], "sweden", true], ["laptop", 8, ["sweden"], "latvia", false], ["laptop", 8, ["sweden"], "norway", true], ["laptop", 16, ["sweden"], "norway", false]]) {
      const context = await browser.newContext(SIZES[size]), page = await context.newPage(), errors = [], name = `${size}, ${memory ? memory + " GB" : "no memory figure"}, ${already.join(" and ")} on, then ${more}`;
      page.on("pageerror", (error) => errors.push(error.message));
      await context.addInitScript(([memory, already]) => {
        Object.defineProperty(Navigator.prototype, "deviceMemory", { get: () => memory, configurable: true });
        if (location.protocol !== "about:" && !localStorage.getItem("germany-travel-times-v1-countries")) localStorage.setItem("germany-travel-times-v1-countries", JSON.stringify(already));
      }, [memory, already]);
      const ready = (keys) => page.waitForFunction((keys) => globalThis.germanyTravelTimes && germanyTravelTimes.tiles && germanyTravelTimes.countries() && keys.every((key) => germanyTravelTimes.countries().keys.includes(key)) && document.querySelector("#countryRows input"), keys, { timeout: 240000 });
      await page.goto(address); await ready(already);
      const started = await page.evaluate(() => performance.timeOrigin);
      await page.evaluate(() => document.getElementById("panel").classList.remove("collapsed"));
      await page.locator(`#countryRows input[data-country=${more}]`).click();
      if (!warns) await ready([...already, more]);
      else {
        await page.waitForSelector("#countriesWarning:not([hidden])", { timeout: 5000 });
        const seen = await page.evaluate((more) => { const note = document.getElementById("countriesWarning"); const box = note.getBoundingClientRect(); return { text: note.textContent, checked: document.querySelector(`#countryRows input[data-country=${more}]`).checked, inside: box.left >= 0 && box.right <= innerWidth && box.height > 20 && box.top >= 0 && box.bottom <= innerHeight }; }, more);
        check(name + ": the page says why and changes nothing", /needs about \d\.\d GB of memory/.test(seen.text) && !seen.checked && seen.inside && await page.evaluate(() => performance.timeOrigin) === started, seen.text);
        await page.screenshot({ path: path.join(__dirname, "screenshots", `limit-${size}.png`) });
        await page.click("#countriesWarning button"); await ready([...already, more]);
      }
      check(name + (warns ? ": \"Switch on anyway\" does it" : ": switched on without a question"), await page.evaluate(() => performance.timeOrigin) !== started && !errors.length, errors.join(" | "));
      // taking a country away never asks
      if (warns) { await page.evaluate(() => document.getElementById("panel").classList.remove("collapsed")); await page.locator(`#countryRows input[data-country=${more}]`).click(); await page.waitForFunction((more) => globalThis.germanyTravelTimes && germanyTravelTimes.countries() && !germanyTravelTimes.countries().keys.includes(more), more, { timeout: 240000 }); check(name + ": switched off again without a question", true); }
      await context.close();
    }
  } catch (error) { check("the run", false, error.message); } finally { await browser.close(); server.kill(); }
  console.log(outcomes.every(Boolean) ? `PASSED, ${outcomes.length} checks` : `FAILED, ${outcomes.filter((passed) => !passed).length} of ${outcomes.length}`); process.exit(outcomes.every(Boolean) ? 0 : 1);
})();
