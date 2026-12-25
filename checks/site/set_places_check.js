// Places in the area of an additional set (Paris and Lyon in France): with the set every tile is reached as fast as without it, or
// faster, and the times inside the cities are plausible. From the repository folder, with site/ packaged:
//     node checks/site/set_places_check.js          (KIND=friday, saturday or sunday, DIRECTION=to for the others)
// At phone size, where every country keeps its large tiles, so that the tiles can be compared one by one. "Without" is the same
// site with the sets taken out of countries.json on the way to the browser.
const path = require("node:path"), fs = require("node:fs"), { chromium } = require("playwright"), { address, serve } = require("./serve.js");
const siteFolder = path.resolve(process.env.SITE_FOLDER || path.join(__dirname, "..", "..", "site")), KIND = process.env.KIND || "weekday", DIRECTION = process.env.DIRECTION || "from";
// place, then what is reached: name, point, and between which minutes with the set (average over the hours of the day, nights included)
const PLACES = [
  { name: "Paris, Châtelet", point: [48.8586, 2.3470], to: [["Gare de Lyon", [48.8443, 2.3743], 12, 45], ["La Défense", [48.8918, 2.2380], 20, 70], ["Versailles", [48.8049, 2.1270], 40, 120], ["Aéroport CDG 2", [49.0040, 2.5710], 45, 140], ["Lyon Part-Dieu", [45.7606, 4.8596], 150, 420], ["Saarbrücken Hbf", [49.2412, 6.9910], 150, 480], ["Berlin Hbf", [52.5251, 13.3694], 480, 1100]] },
  { name: "Lyon, Bellecour", point: [45.7578, 4.8320], to: [["Part-Dieu", [45.7606, 4.8596], 10, 45], ["Vaulx-en-Velin La Soie", [45.7610, 4.9220], 20, 70], ["Paris, Châtelet", [48.8586, 2.3470], 150, 420], ["Strasbourg", [48.5850, 7.7345], 230, 620], ["Freiburg Hbf", [47.9977, 7.8420], 270, 760]] },
];
const outcomes = [], check = (name, passed, detail) => { outcomes.push(Boolean(passed)); console.log((passed ? "ok      " : "FAILED  ") + name + (detail ? ": " + detail : "")); };
async function values(browser, place, withSets) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }), page = await context.newPage(), errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  if (!withSets) await context.route("**/countries.json", (route) => { const index = JSON.parse(fs.readFileSync(path.join(siteFolder, "countries.json"), "utf8")); delete index.sets; route.fulfill({ contentType: "application/json", body: JSON.stringify(index) }); });
  await context.addInitScript(([point, name, direction, kindOfDay]) => { if (location.protocol === "about:") return; localStorage.setItem("germany-travel-times-v1", JSON.stringify({ direction, kindOfDay, places: [{ identifierText: "", name, weight: 1, point }], lists: [] })); localStorage.setItem("germany-travel-times-v1-countries", JSON.stringify(["france"])); }, [place.point.map((degrees) => Math.round(degrees * 1e7)), place.name, DIRECTION, KIND]);
  await page.goto(address);
  await page.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.countries() && germanyTravelTimes.state.places.length && germanyTravelTimes.isComplete() && !germanyTravelTimes.isCombining(), null, { timeout: 240000 });
  const found = await page.evaluate((points) => { const page = germanyTravelTimes; return { view: [page.state.direction, page.state.kindOfDay].join(), sets: page.countries().sets.map((one) => one.key), home: page.tiles.homeCount, values: Array.from(page.allValues(), (value) => (value === value ? value : 1e9)), at: points.map(([latitude, longitude]) => page.valueOfTile(page.tileAt(latitude, longitude))) }; }, place.to.map(([, point]) => point));
  await context.close();
  if (errors.length || found.view !== [DIRECTION, KIND].join() || Boolean(found.sets.length) !== withSets) throw new Error("the page: " + [found.view, found.sets, ...errors].join(" "));
  return found;
}
(async () => {
  const server = await serve(siteFolder), browser = await chromium.launch();
  try { for (const place of PLACES) {
    const plain = await values(browser, place, false), joined = await values(browser, place, true);
    let slower = 0, faster = 0, fasterHome = 0, most = 0;
    joined.values.forEach((value, tile) => { const loss = value - plain.values[tile]; if (loss > 0.01) { slower++; most = Math.max(most, loss); } else if (loss < -0.01) { faster++; if (tile < joined.home) fasterHome++; } });
    check(`${KIND}, ${DIRECTION} ${place.name}: no tile slower with the set`, joined.values.length === plain.values.length && !slower && faster > 1000, `${faster} faster, ${fasterHome} of them in Germany; ${slower} slower, at most ${most.toFixed(1)} minutes`);
    place.to.forEach(([name, , least, longest], number) => check(`${place.name} - ${name}`, joined.at[number] > least && joined.at[number] < longest, `${joined.at[number].toFixed(0)} minutes, without the set ${plain.at[number].toFixed(0)}`));
  } } catch (error) { check("the run", false, error.message.split("\n")[0]); } finally { await browser.close(); server.kill(); }
  console.log(outcomes.every(Boolean) ? `PASSED, ${outcomes.length} checks` : `FAILED, ${outcomes.filter((passed) => !passed).length} of ${outcomes.length}`); process.exit(outcomes.every(Boolean) ? 0 : 1);
})();
