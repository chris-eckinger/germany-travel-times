// A long list is worked out while the map is moved ten times and From/To is pressed four times: does the map finish, and how long does it stay empty?
//     node checks/site/list_moves_check.js <served folder> <page in it, "page/" for the published site> <laptop|phone> <places, e.g. 49> [from|to] [calm|turn|turns|jumps] [seconds=600] [picture=<file.png>]
// The moves are those of the search session's map_moves.js. Prints every 10 s how much of the land in view has a value; exit code 1 if it does not finish.
const fs = require("fs"), path = require("path"), { chromium } = require("playwright"), { serve, address } = require("./serve.js");
const [folder, inFolder, size, count, ...options] = process.argv.slice(2), direction = options.includes("to") ? "to" : "from", other = direction === "to" ? "from" : "to", seconds = Number((options.find((one) => one.startsWith("seconds=")) || "=600").split("=")[1]);
const root = path.join(folder, inFolder); let marked = "settings.js"; try { marked = JSON.parse(fs.readFileSync(path.join(root, "files.json"))).find((one) => /^settings-[0-9a-f]{10}\.js$/.test(one)) || marked; } catch (error) { /* names without a mark */ }
const storageKey = /storageKey: "([^"]+)"/.exec(fs.readFileSync(path.join(root, marked), "utf8"))[1], longest = JSON.parse(fs.readFileSync(path.join(root, "lists.json"))).lists.map((one) => one.places).sort((one, two) => two.length - one.length)[0];
const places = longest.slice(0, Number(count)).map((one) => ({ identifierText: "", name: one.name, weight: one.weight || 1, point: (one.point || [one.latitude * 1e7, one.longitude * 1e7]).map(Math.round) }));
const SIZES = { laptop: { viewport: { width: 1366, height: 800 } }, phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } };
(async () => {
  const server = await serve(path.resolve(folder)), browser = await chromium.launch(), page = await (await browser.newContext(SIZES[size])).newPage(), errors = [], site = address + (fs.existsSync(path.join(root, "index.html")) ? inFolder : ""), pause = (milliseconds) => page.waitForTimeout(milliseconds);
  page.on("pageerror", (error) => errors.push(error.message)); page.on("crash", () => errors.push("the page crashed")); page.on("console", (message) => { if (message.type() === "error" && !/ERR_|Failed to load/.test(message.text())) errors.push(message.text()); });
  await page.addInitScript(([key, kept]) => { if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(kept)); }, [storageKey, { places, direction, kindOfDay: "weekday" }]);
  const go = (latitude, longitude, zoom) => page.evaluate(([latitude, longitude, zoom]) => germanyTravelTimes.map.jumpTo({ center: [longitude, latitude], zoom }), [latitude, longitude, zoom]), turn = (to) => page.evaluate((to) => document.querySelector(`#directionSwitch button[data-value="${to}"]`).click(), to);
  const look = () => page.evaluate(() => { const g = germanyTravelTimes, box = g.map.getBounds(); let land = 0, valued = 0; for (let i = 1; i < 30; i++) for (let j = 1; j < 30; j++) { const tile = g.tileAtPoint(box.getSouth() + (box.getNorth() - box.getSouth()) * i / 30, box.getWest() + (box.getEast() - box.getWest()) * j / 30); if (tile === null || tile === undefined || tile < 0) continue; land++; const value = g.valueOfTile(tile); if (value !== null && value !== undefined && !Number.isNaN(value)) valued++; } return { finished: g.isComplete() && !g.regionMap.searchesLeft(), valued: land ? Math.round(100 * valued / land) : null, counted: g.countedPlaces(), left: g.regionMap.searchesLeft(), failure: g.regionMap.state.failure || null, line: document.getElementById("statusLine").innerText.slice(0, 90) }; });
  await page.goto(site); await page.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady() && germanyTravelTimes.countedPlaces() > 0, null, { timeout: 90000 });
  if (options.includes("turns")) {      // From/To only, without moving the map
    await pause(5000); await turn(other); await pause(1200); await turn(direction); await pause(2500); await turn(other); await pause(100); await turn(direction);
  } else if (options.includes("jumps")) {      // moving the map only
    for (const [milliseconds, latitude, longitude, zoom] of [[700, 48.2, 11.5, 8], [900, 53.5, 10, 8], [400, 48.85, 2.35, 9], [1500, 45.76, 4.86, 9], [2500, 51.3, 9.5, 6.2], [3000, 48.85, 2.35, 9], [4000, 48.2, 16.4, 8]]) { await pause(milliseconds); await go(latitude, longitude, zoom); }
  } else if (options.includes("turn")) { await pause(5000); await turn(other); await pause(1200); await turn(direction);      // to the other direction and back, once
  } else if (!options.includes("calm")) {
    for (const [milliseconds, latitude, longitude, zoom] of [[700, 48.2, 11.5, 8], [900, 53.5, 10, 8], [400, 48.85, 2.35, 9], [1500, 45.76, 4.86, 9], [2500, 51.3, 9.5, 6.2], [3000, 48.85, 2.35, 9], [4000, 48.2, 16.4, 8]]) { await pause(milliseconds); await go(latitude, longitude, zoom); }
    await turn(other); await pause(1200); await go(47.4, 8.5, 8); await pause(300); await turn(direction); await pause(2500); await turn(other); await pause(100); await turn(direction); await go(51.3, 9.5, 6.2); await pause(5000); await go(48.85, 2.35, 8); await pause(6000);
  }
  await go(51.3, 9.5, 6.2); const from = Date.now(); let last = "", colours = null, finished = null;
  while (Date.now() - from < 1000 * seconds) {
    const seen = await look(), at = ((Date.now() - from) / 1000).toFixed(0); if (colours === null && seen.valued > 50) { colours = at; console.log(`${at} s: more than half of the land has a value`); }
    if (seen.finished) { finished = at; console.log(`${at} s: finished, ${seen.valued} % of the land has a value, ${seen.counted} places`); break; }
    const now = JSON.stringify([seen.valued, seen.counted, seen.left, seen.line, seen.failure]); if (now !== last && (at % 10 < 2 || !last)) { console.log(`${at} s: ${now}`); last = now; } await pause(1000);
  }
  if (finished === null) console.log(`NOT FINISHED after ${seconds} s: ${JSON.stringify(await look())} ${JSON.stringify(await page.evaluate(() => germanyTravelTimes.regionMap.listProgress ? germanyTravelTimes.regionMap.listProgress() : null))}`);
  const picture = (options.find((one) => one.startsWith("picture=")) || "").slice(8); if (picture) { await pause(3000); await page.screenshot({ path: picture }); console.log("3 s later: " + JSON.stringify(await look())); }
  if (errors.length) console.log("ERRORS", [...new Set(errors)].slice(0, 4)); await browser.close(); server.kill(); process.exit(finished === null ? 1 : 0);
})().catch((error) => { console.error(error.message.slice(0, 500)); process.exit(1); });
