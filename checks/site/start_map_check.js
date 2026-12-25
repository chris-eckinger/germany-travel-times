// The start map: colours and a legend of its own while there is no place, the average of a tapped tile in the card, the usual colours after a place, and a whole page without its file.
//     node checks/site/start_map_check.js <folder with the packed page, vendor/ in it> [laptop|phone] [folder for pictures]
const { chromium } = require("playwright"), { address, serve } = require("./serve.js"), [root, size = "laptop", pictures] = process.argv.slice(2), isPhone = size === "phone", path = require("path");
(async () => {
  const wrong = []; let count = 0; const right = (is, text) => { count++; if (!is) wrong.push(text); };
  const server = await serve(root), browser = await chromium.launch(), errors = [];
  const open = async (options = {}, prepare = null, hash = "") => {
    const context = await browser.newContext({ ...(isPhone ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1366, height: 768 } }), ...options }), page = await context.newPage();
    page.on("pageerror", (error) => errors.push(error.message)); if (prepare) await prepare(page);
    await page.goto(address + "trial/" + hash); await page.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady(), null, { timeout: 90000 }); return page;
  };
  const shows = (page) => page.evaluate(() => ({ is: document.body.classList.contains("showsStartMap"), usual: getComputedStyle(document.querySelector("#legendScale")).display !== "none", title: document.querySelector("#legendTitle").textContent, text: (document.querySelector("#startText") || {}).textContent || "" }));
  const picture = (page, name) => pictures && page.screenshot({ path: path.join(pictures, `start-map-${size}-${name}.png`) });
  const isStart = (page) => page.waitForFunction(() => document.body.classList.contains("showsStartMap"), null, { timeout: 30000 });
  const tap = async (page, [latitude, longitude], zoom) => {
    await page.evaluate(([lat, lng, zoom]) => { const { map } = germanyTravelTimes; if (zoom) map.jumpTo({ center: [lng, lat], zoom }); }, [latitude, longitude, zoom]); await page.waitForTimeout(1500);
    await page.evaluate(([lat, lng]) => { const { map } = germanyTravelTimes, point = { lng, lat }; map.fire("click", { lngLat: point, point: map.project(point), originalEvent: new MouseEvent("click") }); }, [latitude, longitude]);
    await page.waitForFunction(() => germanyTravelTimes.state.selection, null, { timeout: 20000 });
  };
  const card = (page) => page.evaluate(() => document.querySelector("#selectionValues").innerText);
  // What is painted, by colour: the share of pixels that are neither land nor empty.
  const painted = (page) => page.evaluate(() => { const canvas = germanyTravelTimes.mapView.hexagonCanvas, data = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data, found = {}; for (let at = 0; at < data.length; at += 64) if (data[at + 3] > 250) { const key = [data[at], data[at + 1], data[at + 2]].map((one) => one.toString(16).padStart(2, "0")).join(""); found["#" + key] = (found["#" + key] || 0) + 1; } return found; });

  let page = await open(); await isStart(page); await page.waitForTimeout(1500); let now = await shows(page); await picture(page, "1-start");
  right(await page.evaluate(() => !germanyTravelTimes.state.places.length), "a place stands there although nobody chose one");
  right(!now.usual, "the usual scale stands beside that of the start map"); right(/22 countries/.test(now.text) && /count as 24 h/.test(now.text), "the legend does not say what the map shows: " + now.text);
  let colours = await painted(page); const own = await page.evaluate(() => [...germanyTravelTimes.settings.startMap.colours, germanyTravelTimes.settings.noConnectionColour]);
  right(own.slice(0, 9).every((colour) => colours[colour]), "colours missing on the map: " + own.filter((colour) => !colours[colour])); right(!(colours["#c9c8c2"] > 200), "tiles stayed grey");
  for (const [name, at, least, most, zoom] of [["Paris", [48.8765, 2.357], 11.5, 12.5, 8], ["Paris, small tiles", [48.8765, 2.357], 11.5, 12.5, 13], ["Berlin", [52.525, 13.369], 14.8, 15.6, 9], ["Madrid", [40.407, -3.69], 20.8, 21.6, 6]]) {
    await tap(page, at, zoom); const text = await card(page), found = /about (\d+) h (\d+)/.exec(text), hours = found ? Number(found[1]) + found[2] / 60 : NaN;
    right(hours >= least && hours <= most, `${name}: the card says ${JSON.stringify(text)}`); right((await page.textContent("#addPlaceButton")).includes("Add as place"), name + ": no “Add as place”"); if (name === "Berlin") await picture(page, "2-card");
  }
  await tap(page, [64.14, -21.92], 7); right(/over 24 h/.test(await card(page)), "Reykjavik: " + await card(page));
  await tap(page, [52.525, 13.369], 8); await page.evaluate(() => document.querySelector("#addPlaceButton").click()); await page.waitForTimeout(100); now = await shows(page);
  right(!now.is && now.usual, "the start map stays after a place was added");
  await page.waitForFunction(() => germanyTravelTimes.isComplete() && germanyTravelTimes.countedPlaces() === 1, null, { timeout: 90000 }); await page.waitForTimeout(500); colours = await painted(page); await picture(page, "3-place");
  right(!own.slice(0, 11).some((colour) => colours[colour] > 20), "colours of the start map are left on the map of a place"); right(!(await page.locator("#selectionCard").isVisible()) || !/everyone/.test(await card(page)), "the card still speaks of everyone");
  await page.evaluate(() => { germanyTravelTimes.state.selection = null; }); await page.evaluate(() => { const button = document.querySelector("#places .remove, .placeRow .remove, [aria-label^='Remove']"); if (button) button.click(); });
  if (await page.evaluate(() => !germanyTravelTimes.state.places.length)) { await isStart(page); await page.waitForTimeout(500); right((await painted(page))[own[2]] > 0, "the start map is not back after the last place was taken out"); } else right(false, "the place could not be taken out");
  await page.reload(); await isStart(page).catch(() => right(false, "no start map on the second visit"));
  await page.context().close();

  page = await open({}, (one) => one.route("**/start-map.*", (route) => route.abort())); await page.waitForTimeout(4000); now = await shows(page); right(!now.is && now.usual, "without its file the page does not start as before"); await page.context().close();
  page = await open({}, (one) => one.route("**/shapes*", (route) => setTimeout(() => route.continue(), 5000))); await isStart(page).catch(() => right(false, "no start map when the tiles come late: by then the page has added regions to its list")); count++; await page.context().close();
  let asked = 0; page = await open({}, async (one) => { one.on("request", (request) => { if (/start-map/.test(request.url())) asked++; }); await one.addInitScript(() => Object.defineProperty(navigator, "connection", { value: { saveData: true, addEventListener() {} } })); }); await page.waitForTimeout(3000); right(!asked, "data saving is on and the file was asked for"); await page.context().close();
  right(!errors.length, "errors: " + errors.join("; "));
  for (const one of wrong) console.log("FAILED  " + one);
  console.log(wrong.length ? `${wrong.length} of ${count} FAILED` : `PASSED: ${count} (${size})`); await browser.close(); server.kill(); process.exit(wrong.length ? 1 : 0);
})();
