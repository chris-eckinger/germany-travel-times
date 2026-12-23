// Downloads that go silent in the middle: a server of its own holds a file back once, always, or sends it slowly but steadily.
//     node checks/site/download_check.js [laptop|phone]            (SITE_FOLDER: another folder than site/)
const http = require("node:http"), fs = require("node:fs"), path = require("node:path");
const { chromium } = require("playwright");
const folder = process.env.SITE_FOLDER || path.join(__dirname, "../../site"), onlySize = process.argv[2];
const SIZES = { laptop: { viewport: { width: 1366, height: 800 } }, phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } };
const TYPES = { ".js": "text/javascript", ".html": "text/html", ".css": "text/css", ".json": "application/json", ".wasm": "application/wasm" };
let rule = null, requests = [], aborted = [];   // rule: { part of the file name, how: "once" | "always" | "slow" }
const server = http.createServer((request, response) => {
  const name = decodeURIComponent(new URL(request.url, "http://localhost").pathname).replace(/\/$/, "/index.html"), file = path.join(folder, name);
  if (!fs.existsSync(file)) { response.writeHead(404); response.end(); return; }
  const data = fs.readFileSync(file), earlier = requests.filter((one) => one === name).length;
  requests.push(name);
  response.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream", "content-length": data.length });
  if (!rule || !name.includes(rule.part) || (rule.how === "once" && earlier > 0)) { response.end(data); return; }
  if (rule.how === "once" || rule.how === "always") { response.write(data.subarray(0, data.length >> 1)); return; }        // the rest never comes
  if (rule.how === "drip" || rule.how === "all drip") {                                            // a few bytes a second; for "drip" only the first request
    if (rule.how === "drip" && earlier > 0) { response.end(data); return; }
    let sent = 0;
    const drip = setInterval(() => { if (response.destroyed) { clearInterval(drip); aborted.push(name); return; } if (!rule) { clearInterval(drip); response.end(data.subarray(sent)); return; } response.write(data.subarray(sent, sent + 5000)); sent += 5000; if (sent >= data.length) { clearInterval(drip); response.end(); } }, 1000);
    return;
  }
  let step = 0;                                                                                    // a piece every 5 s, 20 s in all
  const next = () => { response.write(data.subarray(Math.floor(data.length * step / 5), Math.floor(data.length * (step + 1) / 5))); if (++step < 5) setTimeout(next, 5000); else response.end(); };
  next();
});
const outcomes = [];
const check = (size, name, passed, detail) => { outcomes.push(Boolean(passed)); console.log(`${size.padEnd(6)} ${passed ? "ok     " : "FAILED "} ${name}${detail === undefined ? "" : ": " + detail}`); };
const timesOf = (part) => requests.filter((name) => name.includes(part)).length;

async function run(size, browser) {
  const address = `http://localhost:${server.address().port}/`, tilePart = JSON.parse(fs.readFileSync(path.join(folder, "manifest.json"))).finer_tiles.groups.split.parts[1].file.file.split("/").pop().split(".")[0], country = "luxembourg";
  const visit = async (task) => { const context = await browser.newContext(SIZES[size]), page = await context.newPage(); try { await task(page, context); } catch (error) { check(size, "the run", false, error.message.slice(0, 300)); } finally { rule = null; await context.close(); } };
  const ready = (page) => page.waitForFunction(() => globalThis.germanyTravelTimes, null, { timeout: 120000 });
  const isOn = (page) => page.evaluate(() => Boolean(germanyTravelTimes.countries()));
  const begin = (part, how) => { rule = part ? { part, how } : null; requests = []; aborted = []; };

  await visit(async (page) => {
    begin(tilePart, "once"); await page.goto(address); await ready(page);
    const twice = [...new Set(requests)].filter((name) => name.startsWith("/data/") && timesOf(name) > 1);
    check(size, "a tile file that stalls once is fetched again, and only that one", twice.length === 1 && twice[0].includes(tilePart) && timesOf(tilePart) === 2, twice.join(", "));
    const day = await page.evaluate(() => germanyTravelTimes.manifest.days.weekday.file.file);
    begin(day, "once");
    await page.evaluate(() => { germanyTravelTimes.map.jumpTo({ center: [8.68, 50.11], zoom: 9 }); });
    await page.mouse.click(size === "phone" ? 195 : 850, 400); await page.click("#addPlaceButton");
    await page.waitForFunction(() => germanyTravelTimes.isComplete() && germanyTravelTimes.calculations.state.finishedCount > 0, null, { timeout: 180000 });
    check(size, "a timetable that stalls once: the calculation still ends", timesOf(day) >= 2, timesOf(day) + " requests");
  });
  await visit(async (page) => {
    begin(tilePart, "always"); const started = Date.now(); await page.goto(address);
    await page.waitForSelector("#tryAgain", { timeout: 90000 });
    check(size, "a tile file that always stalls ends in a message with a button", (await page.textContent("#startNote")).includes("connection kept breaking off") && timesOf(tilePart) === 4, `${Math.round((Date.now() - started) / 1000)} s, ${await page.textContent("#startNote")}`);
    await page.screenshot({ path: path.join(__dirname, "screenshots", `download-failed-${size}.png`) });
    const arrived = new Set(requests.filter((name) => name.endsWith(".bin") && !name.includes(tilePart)));
    begin(null); await page.click("#tryAgain"); await ready(page);
    const again = requests.filter((name) => name.endsWith(".bin") && /tiles/.test(name));
    check(size, "\"Try again\" starts the page and fetches nothing again that had arrived", arrived.size > 0 && timesOf(tilePart) === 1 && !again.some((name) => arrived.has(name)), `${arrived.size} had arrived, ${again.length} fetched now`);
  });
  await visit(async (page) => {
    begin(tilePart, "slow"); const started = Date.now(); await page.goto(address); await ready(page);
    check(size, "a slow but steady download is left alone", timesOf(tilePart) === 1 && Date.now() - started > 19000, `${Math.round((Date.now() - started) / 1000)} s, 1 request`);
  });
  await visit(async (page) => {
    begin(tilePart, "drip"); const started = Date.now(); await page.goto(address); await ready(page);
    check(size, "a file that trickles while the others came fast: a second request runs beside it and wins", timesOf(tilePart) === 2 && Date.now() - started < 25000, `${Math.round((Date.now() - started) / 1000)} s, ${timesOf(tilePart)} requests`);
    const day = await page.evaluate(() => germanyTravelTimes.manifest.days.weekday.file.file);
    begin(day, "drip"); await page.evaluate(() => { germanyTravelTimes.map.jumpTo({ center: [8.68, 50.11], zoom: 9 }); });
    await page.mouse.click(size === "phone" ? 195 : 850, 400); await page.click("#addPlaceButton");
    await page.waitForFunction(() => germanyTravelTimes.isComplete() && germanyTravelTimes.calculations.state.finishedCount > 0, null, { timeout: 180000 });
    check(size, "the same for a timetable that a calculation needs", timesOf(day) === 2, timesOf(day) + " requests");
  });
  await visit(async (page) => {
    begin("/data/", "all drip"); await page.goto(address);
    await page.waitForSelector("#tryAgain", { timeout: 60000 });
    const note = await page.textContent("#startNote"), doubled = [...new Set(requests)].filter((name) => name.startsWith("/data/") && timesOf(name) > 1).length;
    check(size, "when everything trickles: a message, no second requests, and the loading goes on", note.includes("goes on loading") && doubled === 0 && aborted.length === 0, note);
    rule = null; await ready(page);
    check(size, "when the connection recovers the page starts and the message goes", await page.evaluate(() => document.querySelector("#startNote").hidden));
  });
  await visit(async (page) => {
    begin("prestored", "always"); await page.goto(address + "#list=esn-east"); await ready(page);
    if (!await page.evaluate(() => Boolean(germanyTravelTimes.manifest.prestored))) return;
    await page.waitForFunction(() => germanyTravelTimes.calculations.state.finishedCount > 0, null, { timeout: 120000 });
    check(size, "a ready-made list that always stalls is calculated instead", timesOf("prestored") === 3, timesOf("prestored") + " requests");
  });
  await visit(async (page) => {
    begin("/countries/", "once"); await page.goto(address + "#countries=" + country); await ready(page);
    check(size, "an address that names only a country switches it on, though its files stall once", await isOn(page));
    begin(null); await page.reload(); await ready(page);
    check(size, "after a reload it is still on", await isOn(page), await page.evaluate(() => "address part \"" + location.hash + "\""));
  });
  await visit(async (page) => {
    begin(null); await page.goto(address); await ready(page); await page.waitForFunction(() => germanyTravelTimes.countryIndex(), null, { timeout: 30000 });
    await page.evaluate(() => { globalThis.before = true; });
    begin("/countries/", "always"); await page.evaluate((key) => { location.hash = "#countries=" + key; }, country);
    await page.waitForFunction(() => !globalThis.before && globalThis.germanyTravelTimes, null, { timeout: 150000 });
    const note = await page.textContent("#finderNote");
    check(size, "country files that always stall: Germany alone, with a message and a button", !await isOn(page) && note.includes("Try again"), note);
    begin(null); await page.evaluate(() => { globalThis.before = true; }); await page.click("#finderNote button");
    await page.waitForFunction(() => !globalThis.before && globalThis.germanyTravelTimes, null, { timeout: 120000 });
    check(size, "\"Try again\" brings the country", await isOn(page));
  });
}
(async () => {
  await new Promise((done) => server.listen(0, done));
  const browser = await chromium.launch();
  for (const size of Object.keys(SIZES)) if (!onlySize || size === onlySize) await run(size, browser);
  await browser.close(); server.closeAllConnections(); server.close();
  console.log(outcomes.every(Boolean) ? `PASSED, ${outcomes.length} checks` : `FAILED, ${outcomes.filter((passed) => !passed).length} of ${outcomes.length}`);
  process.exit(outcomes.every(Boolean) ? 0 : 1);
})();
