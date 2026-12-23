// A country whose last day (shown_until) has passed: the page behaves as if the site had never offered it. No other data than the packaged site.
//     SITE_FOLDER=<site with luxembourg, belgium, netherlands, czechia, slovakia> node checks/site/expiry_check.js
// The clock of the browser is moved; countries.json is changed on its way to the page, the site folder stays as it is.
const path = require("node:path"), fs = require("node:fs"), { chromium } = require("playwright");
const siteFolder = process.env.SITE_FOLDER || path.resolve(__dirname, "..", "..", "site"), { address, serve } = require("./serve.js");
const index = JSON.parse(fs.readFileSync(path.join(siteFolder, "countries.json"), "utf8"));
const outcomes = [], check = (name, passed, detail) => { outcomes.push(Boolean(passed)); console.log((passed ? "ok      " : "FAILED  ") + name + (detail ? ": " + detail : "")); };
const CHOICE = "germany-travel-times-v1-countries", LAST_DAY = "2027-03-31";
(async () => {
  const server = await serve(siteFolder), browser = await chromium.launch();
  async function open({ now, dated = {}, chosen = [], hash = "", withoutLinks = [] }) {
    const context = await browser.newContext({ viewport: { width: 1366, height: 800 } }), page = await context.newPage(), asked = [], errors = [];
    page.on("request", (request) => asked.push(request.url())); page.on("pageerror", (error) => errors.push(error.message));
    const changed = structuredClone(index);
    for (const [key, day] of Object.entries(dated)) changed.countries[key].shown_until = day;
    changed.links = changed.links.filter((link) => !withoutLinks.includes(link.countries.join("-"))); if (withoutLinks.length) changed.groups = [];
    await page.route("**/countries.json", (route) => route.fulfill({ json: changed }));
    await page.clock.install({ time: new Date(now) }); await page.clock.resume();
    await context.addInitScript(([key, chosen]) => { if (location.protocol !== "about:" && !localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(chosen)); }, [CHOICE, chosen]);
    await page.goto(address + hash);
    const settled = () => page.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.tiles && document.querySelector("#countryRows input"), null, { timeout: 180000 });
    await settled();
    const look = () => page.evaluate(() => ({ on: germanyTravelTimes.countries() ? germanyTravelTimes.countries().keys : [], offered: [...document.querySelectorAll("#countryRows input")].map((box) => box.dataset.country), note: document.getElementById("countriesNote").textContent }));
    return { context, page, asked, errors, settled, look };
  }
  const filesOf = (asked, key) => asked.filter((url) => url.includes(`/data/countries/`) && url.includes(key));
  const cases = {
    async "last day, German evening"() {
      const { look, context, errors } = await open({ now: "2027-03-31T21:30:00Z", dated: { luxembourg: LAST_DAY }, chosen: ["luxembourg"] }), seen = await look();      // 23:30 in Germany
      check("on its last day the country is on", seen.on.includes("luxembourg") && !/not shown any more/.test(seen.note) && !errors.length, errors.join(" | ")); await context.close();
    },
    async "the day after"() {
      const { look, context, asked, errors } = await open({ now: "2027-03-31T22:30:00Z", dated: { luxembourg: LAST_DAY }, chosen: ["luxembourg"], hash: "#countries=luxembourg" }), seen = await look();     // 00:30 in Germany
      check("the day after (German time) it is neither on nor offered, by choice and by link", !seen.on.length && !seen.offered.includes("luxembourg") && seen.offered.length > 1);
      check("none of its files is loaded", !filesOf(asked, "luxembourg").length, filesOf(asked, "luxembourg").join(" "));
      check("the page says why, without an error", /Luxembourg is not shown any more: its timetable could be used until .*2027/.test(seen.note) && !errors.length, seen.note.slice(-110) + errors.join(" | ")); await context.close();
    },
    async "neighbours"() {
      const { look, context, asked, errors } = await open({ now: "2027-05-01T10:00:00Z", dated: { netherlands: LAST_DAY }, chosen: ["netherlands", "belgium"] }), seen = await look();
      check("its neighbour stays on, without the links and groups of the one that is gone", seen.on.join() === "belgium" && !filesOf(asked, "netherlands").length && !errors.length, errors.join(" | ")); await context.close();
    },
    async "behind"() {
      const { look, context, errors } = await open({ now: "2027-05-01T10:00:00Z", dated: { czechia: LAST_DAY }, chosen: ["slovakia"], withoutLinks: ["germany-slovakia"] }), seen = await look();
      check("a country joined through it alone stays, standing by itself", seen.on.join() === "slovakia" && !seen.offered.includes("czechia") && /Slovakia is not connected|Slovakia.* are not connected/.test(seen.note) && !errors.length, errors.join(" | ")); await context.close();
    },
    async "open page"() {
      const { page, look, context, settled, errors } = await open({ now: "2027-03-31T20:00:00Z", dated: { luxembourg: LAST_DAY }, chosen: ["luxembourg", "belgium"] }), before = await look();
      const started = await page.evaluate(() => { globalThis.isFirstVisit = true; return true; });
      await page.clock.fastForward("03:00:00");
      await page.waitForFunction(() => !globalThis.isFirstVisit, null, { timeout: 60000 }); await settled(); const seen = await look();
      check("a page left open starts again without it and keeps the other", started && before.on.length === 2 && seen.on.join() === "belgium" && !errors.length, errors.join(" | ")); await context.close();
    },
    async "no date"() {
      const { look, context, errors } = await open({ now: "2035-01-01T10:00:00Z", chosen: ["luxembourg"] }), seen = await look();
      check("without a date a country stays", seen.on.join() === "luxembourg" && !/not shown any more/.test(seen.note) && !errors.length, errors.join(" | ")); await context.close();
    },
  };
  try { for (const run of Object.values(cases)) await run(); } catch (error) { check("the run", false, error.message); } finally { await browser.close(); server.kill(); }
  console.log(outcomes.every(Boolean) ? `PASSED, ${outcomes.length} checks` : `FAILED, ${outcomes.filter((passed) => !passed).length} of ${outcomes.length}`); process.exit(outcomes.every(Boolean) ? 0 : 1);
})();
