// The page by regions: a country whose last day (shown_until) has passed is covered, cannot be chosen, and its places wait.
//     node checks/site/region_expiry_check.js <site folder>
// The clock of the browser is moved and countries.json is changed on its way to the page; the site folder stays as it is.
const fs = require("fs"), path = require("path"), playwright = require("playwright"), { serve, address } = require("./serve.js"), folder = process.argv[2], pictures = process.argv[3];
if (!folder) { console.log("The folder of the site is missing"); process.exit(2); }
const index = JSON.parse(fs.readFileSync(path.join(folder, "countries.json"), "utf8")), KEY = "germany-travel-times-v1"; index.countries.netherlands.shown_until = "2027-03-31";
let failed = 0, count = 0;
const check = (name, passed, detail) => { count++; if (!passed) failed++; console.log(`${passed ? "ok     " : "FAILED "} ${name}${detail === undefined ? "" : ": " + JSON.stringify(detail)}`); };
const BERLIN = [525258000, 133710000], UTRECHT = [520900000, 51100000], place = (name, point) => ({ identifierText: "x", name, weight: 1, point });
(async () => {
  const server = await serve(folder), browser = await playwright.chromium.launch(), errors = [];
  const context = await browser.newContext({ viewport: { width: 1366, height: 800 } }), page = await context.newPage(); page.on("pageerror", (error) => errors.push(error.message));
  await page.route("**/countries.json", (route) => route.fulfill({ json: index }));
  await page.clock.install({ time: new Date("2027-03-31T21:30:00Z") }); await page.clock.resume();                    // 23:30 in Germany
  await context.addInitScript(([key, kept]) => { if (location.protocol !== "about:" && !localStorage.getItem(key)) localStorage.setItem(key, kept); }, [KEY, JSON.stringify({ places: [place("Berlin", BERLIN), place("Utrecht", UTRECHT)], lists: [{ name: "Both", places: [place("Berlin", BERLIN), place("Utrecht", UTRECHT)] }], direction: "from", kindOfDay: "weekday", ticketMode: "all", nightApart: true, activeDaypart: -1 })]);
  const ready = async (places) => { await page.waitForFunction((places) => globalThis.germanyTravelTimes && germanyTravelTimes.isReady() && germanyTravelTimes.countedPlaces() === places && germanyTravelTimes.isComplete(), places, { timeout: 120000 }); await page.waitForTimeout(500); };
  const look = () => page.evaluate((key) => { const { state, tiles, map } = germanyTravelTimes, kept = JSON.parse(localStorage.getItem(key)); return { places: state.places.map(({ name }) => name), kept: kept.places.map(({ name }) => name), list: kept.lists.map(({ name, places }) => name + ": " + places.map((one) => one.name + (one.point ? "" : " without its point")).join(", ")), utrecht: tiles.at(52.09, 5.11) >= 0, cologne: tiles.at(50.94, 6.96) >= 0, isCovered: Boolean(map.getLayer("cover")), note: document.getElementById("countriesNote").textContent, away: !document.getElementById("awayNote").hidden, summary: document.querySelector("#coverage summary").textContent }; }, KEY);
  await page.goto(address); await ready(2);
  const before = await look(); check("on its last day everything is there", before.places.length === 2 && before.utrecht && !before.isCovered && !before.note && !before.away);
  await page.clock.fastForward(45 * 60000);                                                                                // 00:15, the page still open
  await page.waitForFunction(() => germanyTravelTimes.map.getLayer("cover"), null, { timeout: 30000 }).catch(() => {}); await ready(1);
  const after = await look();
  check("after midnight the open page covers it, and no point in it can be chosen", after.isCovered && !after.utrecht && after.cologne);
  check("the page says why and until when", /^The Netherlands is not shown any more: its timetable could be used until .*2027\.$/.test(after.note), after.note);
  check("one country fewer in the list", parseInt(after.summary) === parseInt(before.summary) - 1, after.summary);
  check("its place waits and is kept, the other one counts", after.places.join() === "Berlin" && after.kept.join() === "Berlin,Utrecht" && after.away, after.kept);
  check("the own list keeps both places", after.list.join() === "Both: Berlin, Utrecht", after.list);
  if (pictures) { await page.evaluate(() => germanyTravelTimes.map.jumpTo({ center: [6, 51.8], zoom: 6.3 })); await ready(1); await page.waitForTimeout(1500); await page.screenshot({ path: path.join(pictures, "expiry.png") }); }
  await page.reload(); await ready(1);
  await page.waitForFunction(() => germanyTravelTimes.map.getLayer("cover"), null, { timeout: 30000 }).catch(() => {});
  const again = await look(); check("the next visit shows the same", JSON.stringify(again) === JSON.stringify(after), JSON.stringify(again) === JSON.stringify(after) ? undefined : again);
  index.countries.netherlands.shown_until = "2028-03-31"; await page.reload(); await ready(2);
  const back = await look(); check("with a later last day everything is back", back.places.length === 2 && back.utrecht && !back.isCovered && !back.note, back.places);
  check("no errors", !errors.length, errors);
  await browser.close(); server.kill();
  console.log(`${failed ? "FAILED" : "PASSED"}: ${count} checks`); process.exit(failed ? 1 : 0);
})().catch((error) => { console.log("FAILED", String(error.stack || error).slice(0, 600)); process.exit(1); });
