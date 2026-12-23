// The whole page with an additional set, once with the search by regions (its trial in the address) and once without; and with a region file of the set broken.
//     node checks/site/region_sets_page_check.js <site as in region_sets_check.js> [laptop|phone]
const path = require("node:path"), { chromium } = require("playwright"), { address, serve } = require("./serve.js");
const size = process.argv[3] || "laptop", SIZES = { laptop: { viewport: { width: 1366, height: 800 } }, phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } };
// The region files serve all countries of the site together, so all are switched on.
const countries = Object.keys(JSON.parse(require("node:fs").readFileSync(path.join(process.argv[2], "countries.json"), "utf8")).countries);
let allRight = true; const check = (name, passed, detail = "") => { allRight = allRight && Boolean(passed); console.log((passed ? "ok      " : "FAILED  ") + name + (detail === "" ? "" : ": " + detail)); };
(async () => {
  const server = await serve(path.resolve(process.argv[2])), browser = await chromium.launch();
  const open = async (regions, breakFile) => {
    const context = await browser.newContext(SIZES[size]), page = await context.newPage(), asked = [], errors = []; let broken = 0;
    page.on("request", (request) => asked.push(new URL(request.url()).pathname)); page.on("pageerror", (error) => errors.push(error.message)); page.on("dialog", (dialog) => dialog.accept());
    await context.addInitScript((countries) => { if (localStorage.getItem("germany-travel-times-v1")) return; localStorage.setItem("germany-travel-times-v1", JSON.stringify({ places: [{ identifierText: "", name: "Inside", weight: 1, point: [488586000, 23470000] }] })); localStorage.setItem("germany-travel-times-v1-countries", JSON.stringify(countries)); }, countries);
    if (breakFile) await context.route(breakFile, (route) => { broken++; return route.fulfill({ status: 404, body: "" }); });
    const begun = Date.now(); await page.goto(address + (regions ? "#trials=1&regions=on" : ""));
    await page.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isComplete() && !germanyTravelTimes.isRefining() && !germanyTravelTimes.calculations.state.running, null, { timeout: 180000, polling: 200 });
    const found = await page.evaluate(() => ({ values: Array.from(germanyTravelTimes.allValues(), (value) => (value !== value ? -1 : value)), sets: germanyTravelTimes.countries().sets.map((set) => set.key), text: document.body.innerText }));
    const answer = { ...found, broken, errors, seconds: (Date.now() - begun) / 1000, files: asked.filter((name) => name.includes("/regions-set-")).length, helpers: asked.filter((name) => name.endsWith("regionhelper.js")).length }; await context.close(); return answer;
  };
  const differing = (one, other) => (one.length !== other.length ? Infinity : one.reduce((sum, value, tile) => sum + (Math.abs(value - other[tile]) > 0.01 ? 1 : 0), 0));
  const cut = await open(true), whole = await open(false);
  check("the search by regions ran, with the region files of the set", cut.helpers > 0 && cut.files > 0 && cut.sets.length === 1, `${cut.files} files, ${cut.sets}`);
  check("without the trial the page asks for none of them", whole.helpers === 0 && whole.files === 0);
  check("both ways show the same map", differing(cut.values, whole.values) === 0, `${differing(cut.values, whole.values)} of ${cut.values.length} tiles differ; ${cut.seconds.toFixed(1)} s by regions, ${whole.seconds.toFixed(1)} s whole`);
  for (const file of ["**/regions-set-*-00-*.bin", "**/regions-set-*-stations-*.bin", /regions-set-[a-z-]+\.json/]) { const page = await open(true, file); check(`${file} missing: the page comes to an end and says so or calculates the other way`, page.broken > 0 && page.values.some((value) => value > 0), `sets in use: ${page.sets.join() || "none"}, ${differing(page.values, whole.values)} tiles differ from the map with the set`); }
  check("no errors in the page", !cut.errors.length && !whole.errors.length, [...cut.errors, ...whole.errors].join("; "));
  await browser.close(); server.kill(); console.log(allRight ? "PASSED" : "FAILED"); process.exit(allRight ? 0 : 1);
})().catch((error) => { console.log("FAILED", String(error.message || error).slice(0, 500)); process.exit(1); });
