// A country that is too much for a phone by itself (France): the page asks before it switches it on, whichever way it is asked to.
//     node checks/site/phone_warning_check.js <site folder> [<country>] [<a small country of the same site>]
const path = require("node:path"), { chromium } = require("playwright"), { address, serve } = require("./serve.js");
const [folder, country = "france", small] = process.argv.slice(2), outcomes = [];
const check = (name, passed, detail) => { outcomes.push(Boolean(passed)); console.log((passed ? "ok      " : "FAILED  ") + name + (detail ? ": " + detail : "")); };
const WARNS = /needs about \d\.\d GB of memory/, PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
(async () => {
  const server = await serve(path.resolve(folder)), browser = await chromium.launch();
  try {
    const ready = (page) => page.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.tiles && (document.querySelector("#countryRows input") || (germanyTravelTimes.trialChoice("everywhere") === "on" && germanyTravelTimes.countryIndex())), null, { timeout: 120000 });
    const on = (page) => page.evaluate(() => (germanyTravelTimes.countries() ? germanyTravelTimes.countries().keys.join() : ""));
    const open = async (hash, kept, size = PHONE) => { const context = await browser.newContext(size), page = await context.newPage(), requested = []; page.on("request", (request) => requested.push(request.url())); await context.addInitScript((kept) => { if (location.protocol !== "about:" && kept && !localStorage.getItem("germany-travel-times-v1-countries")) localStorage.setItem("germany-travel-times-v1-countries", JSON.stringify(kept)); }, kept); await page.goto(address + hash); await ready(page); return { context, page, requested }; };
    const again = async (page, action) => { await Promise.all([page.waitForNavigation({ timeout: 60000 }), action()]); await ready(page); };

    let { context, page } = await open("");
    await page.evaluate(() => document.getElementById("panel").classList.remove("collapsed"));
    await page.locator(`#countryRows input[data-country=${country}]`).click(); await page.waitForSelector("#countriesWarning:not([hidden])", { timeout: 5000 }).catch(() => {});
    let text = await page.evaluate(() => document.getElementById("countriesWarning").textContent);
    check("phone, the box: the page asks and switches nothing on", WARNS.test(text) && !(await on(page)), text);
    await again(page, () => page.click("#countriesWarning button"));
    check("phone, the box: \"Switch on anyway\" does it", await on(page) === country); await context.close();

    let requested; ({ context, page, requested } = await open("#countries=" + country));
    text = await page.evaluate(() => document.getElementById("finderNote").textContent);
    check("phone, a link: the page asks, loads nothing of the country and switches nothing on", WARNS.test(text) && !(await on(page)) && !requested.some((url) => url.includes(`/${country}-tiles`) || url.includes(`/${country}-coarse`)), text);
    await again(page, () => page.evaluate(() => document.querySelector("#finderNote button").click()));
    check("phone, a link: \"Switch on anyway\" does it", await on(page) === country);
    await again(page, () => page.reload());
    check("phone: the visitor's own choice stays after a reload, without a question", await on(page) === country && !WARNS.test(await page.evaluate(() => document.getElementById("finderNote").textContent))); await context.close();

    if (small) {
      ({ context, page } = await open("#countries=" + small));
      check("phone, a link to a small country: switched on without a question", (await on(page)).split(",").includes(small)); await context.close();
      ({ context, page } = await open("#countries=" + country, [small]));
      check("phone, a link beside a small country already chosen: that one stays on, the page asks for the other", await on(page) === small && WARNS.test(await page.evaluate(() => document.getElementById("finderNote").textContent))); await context.close();
    }
    // Trial "all countries on": a phone gets those with a place of the visitor's, but a large one only after the question.
    const places = [[48.5850, 7.7345], [49.6000, 6.1340]].map(([latitude, longitude]) => ({ identifierText: "", name: "x", weight: 1, point: [Math.round(latitude * 1e7), Math.round(longitude * 1e7)] }));
    if (country === "france" && small === "luxembourg") for (const [name, size, expected] of [["phone", PHONE, false], ["laptop", { viewport: { width: 1366, height: 800 } }, true]]) {
      const context = await browser.newContext(size), page = await context.newPage();
      await context.addInitScript((places) => { if (location.protocol !== "about:") localStorage.setItem("germany-travel-times-v1", JSON.stringify({ places, lists: [] })); }, places);
      await page.goto(address + "#trials=1&everywhere=on"); await ready(page);
      const keys = (await on(page)).split(","), note = await page.evaluate(() => document.getElementById("finderNote").textContent);
      check(`${name}, all countries on, places in Strasbourg and Luxembourg: ${expected ? "both on without a question" : "Luxembourg on, the page asks for France"}`, keys.includes("luxembourg") && keys.includes("france") === expected && WARNS.test(note) !== expected, keys + " " + note);
      if (!expected) { await again(page, () => page.click("#finderNote button")); check("phone, all countries on: \"Switch on anyway\" does it", (await on(page)).split(",").includes("france")); }
      await context.close();
    }
    ({ context, page } = await open("#countries=" + country, null, { viewport: { width: 1366, height: 800 } }));
    check("laptop, a link: switched on without a question", await on(page) === country); await context.close();
  } catch (error) { check("the run", false, error.message.split("\n")[0]); } finally { await browser.close(); server.kill(); }
  console.log(outcomes.every(Boolean) ? `PASSED, ${outcomes.length} checks` : `FAILED, ${outcomes.filter((passed) => !passed).length} of ${outcomes.length}`); process.exit(outcomes.every(Boolean) ? 0 : 1);
})();
