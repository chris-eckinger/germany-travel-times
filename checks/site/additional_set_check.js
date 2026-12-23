// The page with an additional set beside a country, in a browser. From the repository folder:
//     python3 -I checks/additional_set_standin.py <published site> <stand-in>
//     node checks/site/additional_set_check.js <stand-in> [laptop|phone]
// (a site packaged with a set works as well: a folder in which "with-set" leads to it.)
// Asked: one box switches the country and its set on; credits and licence apart; a set that is missing or broken, whichever of its
// files it is, leaves the country working and the page says so; kept results name the set; small tiles come while the page runs.
const fs = require("node:fs"), path = require("node:path"), { chromium } = require("playwright");
const standin = path.resolve(process.argv[2]), size = process.argv[3] || "laptop";
const siteFolder = path.join(standin, "with-set"), { address, serve, chosenByHand } = require("./serve.js");
const SIZES = { laptop: { viewport: { width: 1366, height: 800 } }, phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } };
const index = JSON.parse(fs.readFileSync(path.join(siteFolder, "countries.json"), "utf8")), set = index.sets[0], country = set.country;
const BERLIN = [52.525, 13.369], INSIDE = { netherlands: [52.3731, 4.8926], france: [48.8586, 2.3470] }[country], startedAt = Date.now(), outcomes = [];
const check = (name, passed, detail) => { outcomes.push(Boolean(passed)); console.log(((Date.now() - startedAt) / 1000).toFixed(0).padStart(4) + " s " + size.padEnd(6) + (passed ? "  ok      " : "  FAILED  ") + name + (detail === undefined ? "" : ": " + detail)); };
const kept = ([latitude, longitude], name) => ({ identifierText: "", name, weight: 1, point: [Math.round(latitude * 1e7), Math.round(longitude * 1e7)] });
// A country no link leads to has no connection with Berlin: there the place inside stands alone, or every value would be empty.
const PLACES = [kept(INSIDE, "Inside"), ...(index.links.some((link) => link.countries.includes(country)) ? [kept(BERLIN, "Berlin")] : [])];
const ready = (page) => page.waitForFunction(() => globalThis.germanyTravelTimes && !document.getElementById("countriesSection").hidden, null, { timeout: 120000 });
const complete = (page) => page.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isComplete() && !germanyTravelTimes.isRefining() && !germanyTravelTimes.calculations.state.running, null, { timeout: 180000, polling: 100 });
const values = (page) => page.evaluate(() => Array.from(germanyTravelTimes.allValues(), (value) => (value !== value ? -1 : value)));
const inUse = (page) => page.evaluate(() => { const countries = germanyTravelTimes.countries(); return countries && { keys: countries.keys, sets: countries.sets.map((one) => one.key), mark: countries.resultMark, fine: countries.parts.map((part) => part.isFine) }; });
const differing = (one, other) => (one.length !== other.length ? Infinity : one.reduce((sum, value, tile) => sum + (Math.abs(value - other[tile]) > 0.01 ? 1 : 0), 0));
async function open(browser, places, countries, prepare) {
  const context = await browser.newContext(SIZES[size]), page = await context.newPage(), errors = [], requested = [];
  page.on("pageerror", (error) => errors.push(error.message)); page.on("dialog", (dialog) => dialog.accept());
  page.on("request", (request) => requested.push(new URL(request.url()).pathname));
  await context.addInitScript(([places, countries]) => { if (location.protocol === "about:" || localStorage.getItem("germany-travel-times-v1")) return; localStorage.setItem("germany-travel-times-v1", JSON.stringify({ places })); localStorage.setItem("germany-travel-times-v1-countries", JSON.stringify(countries)); }, [places, countries]);
  if (prepare) await prepare(context);
  await page.goto(address); await ready(page);
  return { context, page, errors, requested };
}
(async () => {
  const server = await serve(siteFolder), browser = chosenByHand(await chromium.launch());
  try {
    const setFiles = []; const collect = (value) => { if (value && typeof value === "object") { if (typeof value.file === "string") setFiles.push(value.file); else Object.values(value).forEach(collect); } }; collect(set);

    // One box for both, and nothing of the set before that
    let { context, page, errors, requested } = await open(browser, [kept(INSIDE, "Inside"), kept(BERLIN, "Berlin")], []);
    const asksFor = (files) => files.filter((file) => requested.some((name) => name.endsWith(file))).length;
    await complete(page);
    check("without the country nothing of the set is downloaded", asksFor(setFiles) === 0);
    const boxes = await page.evaluate(() => Array.from(document.querySelectorAll("#countryRows input"), (box) => box.dataset.country));
    check("the list has one box for the country and none for the set", boxes.filter((name) => name === country).length === 1 && !boxes.includes(set.key), boxes.join());
    if (await page.evaluate(() => document.getElementById("panel").classList.contains("collapsed"))) { await page.evaluate(() => document.getElementById("panelHeader").click()); }
    await Promise.all([page.waitForNavigation({ timeout: 60000 }), page.evaluate((key) => document.querySelector(`#countryRows input[data-country=${key}]`).click(), country)
      .then(() => page.waitForTimeout(700)).then(() => page.evaluate(() => { const note = document.querySelector("#countriesWarning"); if (note && note.textContent.includes("GB of memory")) note.querySelector("button").click(); })).catch(() => {})]);      // a phone asks first
    await ready(page); await complete(page);
    let now = await inUse(page);
    check("the box switches on both", now && now.keys.join() === country && now.sets.join() === set.key, now && now.keys.concat(now.sets).join());
    check("the names of kept results carry the set and its version", now.mark.includes(set.key + "." + set.version), now.mark.slice(0, 160));
    const credits = await page.evaluate(() => document.body.textContent), onMap = await page.evaluate(() => (document.querySelector(".maplibregl-ctrl-attrib-inner") || {}).textContent || "");
    check("publisher and licence of every source of the set stand in the text and on the map", set.sources.every((source) => credits.includes(source.publisher) && credits.includes(source.notice) && onMap.includes(source.publisher) && onMap.includes(source.licence)));
    check("the set's credit stands apart from the country's", onMap.includes(set.name + " (additional set)"), onMap.slice(onMap.indexOf(set.name), onMap.indexOf(set.name) + 160));
    const links = await page.evaluate(() => { const hrefs = (root) => Array.from(root ? root.querySelectorAll("a") : [], (link) => link.getAttribute("href")); return { all: hrefs(document.body), map: hrefs(document.querySelector(".maplibregl-ctrl-attrib-inner")) }; });
    const wanted = [...set.sources.flatMap((source) => [source.url, source.licence_url]), set.walks_source.url, set.walks_source.licence_url];
    check("databases, licences and the source of the walks are links, in the text and on the map", wanted.every((address) => links.all.includes(address) && links.map.includes(address)), wanted.filter((address) => !links.all.includes(address) || !links.map.includes(address)).join(" ") || wanted.length + " links");
    const about = await page.evaluate((name) => { const start = Array.from(document.querySelectorAll("b")).find((bold) => bold.textContent === name); let text = "", node = start; while (node && node.nodeName !== "BR") { text += node.textContent; node = node.nextSibling; } return text; }, set.name);
    check("the notices, the dates of the sources and of the four kinds of day stand in About", set.sources.every((source) => about.includes(source.notice) && about.includes("updated " + source.updated)) && Object.values(set.days).every((day) => about.includes(String(day.date).slice(0, 4))) && set.notes.every((note) => about.includes(note)), about);
    check("no sentence about a missing set", !(await page.evaluate(() => document.getElementById("finderNote").textContent)).includes("could not be loaded"));
    await page.screenshot({ path: path.join(standin, `with-set-${size}.png`) });
    check("no script errors", errors.length === 0, errors.join(" | "));
    await context.close();

    // The set left out by the site's setting: only the index of the site changes
    ({ context, page, errors } = await open(browser, PLACES, [country], (context) => context.route("**/countries.json*", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ...index, sets: undefined }) }))));
    await complete(page); now = await inUse(page);
    const without = await values(page);
    check("a site without the set shows the country alone, without a word about it", now.keys.join() === country && !now.sets.length && !now.mark.includes(set.key) && !(await page.evaluate(() => document.body.textContent)).includes(set.name + " (additional set)") && !(await page.evaluate(() => document.body.textContent)).includes(set.sources[0].notice));
    check("no script errors", errors.length === 0, errors.join(" | "));
    await context.close();

    // Every file of the set, missing or broken
    const broken = (file, how) => (context) => context.route("**/" + file, (route) => (how === "missing" ? route.fulfill({ status: 404, body: "" }) : route.fulfill({ status: 200, body: "this is not a container of the page, whatever its name says" })));
    const opened = await open(browser, PLACES, [country]); await complete(opened.page);
    const used = setFiles.filter((file) => opened.requested.some((name) => name.endsWith(file))), whole = await values(opened.page); await opened.context.close();
    check("the set makes a difference", differing(whole, without) > 1000, differing(whole, without) + " tiles");
    for (const [number, file] of used.entries()) for (const how of number % 2 ? ["broken"] : ["missing"]) {
      ({ context, page, errors } = await open(browser, PLACES, [country], broken(file, how)));
      await page.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.countries() && !germanyTravelTimes.countries().sets.length, null, { timeout: 120000 }).catch(() => {});
      await complete(page); now = await inUse(page);
      const note = await page.evaluate(() => { const found = document.getElementById("finderNote"); return found.hidden ? "" : found.textContent; }), different = differing(await values(page), without);
      check(`${file.split("/").pop().replace(/\.[0-9a-f]+\.bin$/, "")} ${how}: the country goes on without the set and the page says so`, now && now.keys.join() === country && !now.sets.length && different === 0 && note.includes(set.name) && note.includes("could not be loaded") && !errors.length, `${different} tiles other than without the set; "${note}"${errors.length ? "; " + errors.join(" | ") : ""}`);
      await context.close();
    }

    // Small tiles while the page runs: as if begun with them
    if (size === "laptop") {
      ({ context, page, errors } = await open(browser, [kept(BERLIN, "Berlin")], [country])); await complete(page);
      const before = (await inUse(page)).fine[0];
      await page.evaluate(([latitude, longitude]) => germanyTravelTimes.map.jumpTo({ center: [longitude, latitude], zoom: 11.5 }), INSIDE);
      await page.waitForFunction(() => germanyTravelTimes.countries().parts[0].isFine, null, { timeout: 60000 }); await complete(page);
      const refined = await values(page), entries = await page.evaluate(() => germanyTravelTimes.tiles.accessStations.length); await context.close();
      ({ context, page } = await open(browser, [kept(INSIDE, "Inside")], [country])); await complete(page);
      const fresh = await page.evaluate(() => germanyTravelTimes.tiles.accessStations.length); await context.close();
      check("zooming in brings the small tiles with the set's walks, as many as when begun with them", !before && entries === fresh && refined.length > 0 && !errors.length, `${entries} and ${fresh} walks`);
    }
  } catch (error) { check("the check ran to its end", false, error.message.split("\n")[0]); } finally { await browser.close(); server.kill(); }
  const failed = outcomes.filter((passed) => !passed).length;
  console.log(failed ? `FAILED: ${failed} of ${outcomes.length}` : `PASSED: ${outcomes.length} checks`); process.exit(failed ? 1 : 0);
})();
