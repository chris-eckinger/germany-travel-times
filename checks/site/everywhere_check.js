// All countries on, as every visitor gets it (about 3 minutes; the computer part needs about 6 GB of memory):
//   node checks/site/everywhere_check.js [site folder] [computer|phone]
const { chromium } = require("playwright"), path = require("path"), { address, serve } = require("./serve.js");
const site = path.resolve(process.argv[2] || path.join(__dirname, "..", "..", "site")), only = process.argv[3], KEY = "germany-travel-times-v1";
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, COMPUTER = { viewport: { width: 1366, height: 768 } };
const REYKJAVIK = [64.1466, -21.9426], OSLO = [59.911, 10.75], EMMERICH = [51.8345, 6.2465], KASSEL = [51.3127, 9.4797], AMSTERDAM = [52.3789, 4.9003], COPENHAGEN = [55.6727, 12.5646];
let failed = 0;
const check = (what, isGood, detail = "") => { if (!isGood) failed++; console.log((isGood ? "ok      " : "FAILED  ") + what + (detail !== "" ? " (" + detail + ")" : "")); };

async function visit(browser, size, { places = [], chosen, memory = 0, hash = "" }, task) {
  const context = await browser.newContext(size), page = await context.newPage(), errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await context.addInitScript(([key, places, chosen, memory]) => {
    if (location.protocol === "about:") return;
    if (memory) Object.defineProperty(Navigator.prototype, "deviceMemory", { get: () => (memory < 0 ? undefined : memory), configurable: true });
    if (localStorage.getItem("everywhere-check")) return;
    localStorage.setItem("everywhere-check", "yes");
    if (places.length) localStorage.setItem(key, JSON.stringify({ places: places.map(([latitude, longitude], index) => ({ identifierText: "", name: "Place " + (index + 1), weight: 1, point: [Math.round(latitude * 1e7), Math.round(longitude * 1e7)] })), prepareViews: false }));
    if (chosen) localStorage.setItem(key + "-countries", JSON.stringify(chosen));
  }, [KEY, places, chosen, memory]);
  const ready = () => page.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady(), null, { timeout: 240000 });
  const keys = () => page.evaluate(() => ((germanyTravelTimes.countries() || {}).keys || []).join());
  const tap = async ([latitude, longitude]) => {
    await page.evaluate(([lat, lon]) => germanyTravelTimes.map.jumpTo({ center: [lon, lat], zoom: 8 }), [latitude, longitude]); await page.waitForTimeout(600);
    const at = await page.evaluate(([lat, lon]) => { const map = germanyTravelTimes.map, spot = map.project([lon, lat]), box = map.getContainer().getBoundingClientRect(); return [spot.x + box.left, spot.y + box.top]; }, [latitude, longitude]);
    if (size === PHONE) await page.touchscreen.tap(...at); else await page.mouse.click(...at);
    await page.waitForTimeout(1200);
  };
  const note = () => page.evaluate(() => (document.getElementById("finderNote").hidden ? "" : document.getElementById("finderNote").innerText.replace(/\s+/g, " ")));
  await page.goto(address + hash); await ready();
  try { await task({ page, ready, keys, tap, note }); } finally { check("no script errors", !errors.length, errors.join("; ")); await context.close(); }
}
async function onPhone(browser) {
  await visit(browser, PHONE, {}, async ({ page, ready, keys, tap, note }) => {
    check("phone: starts with Germany alone, without switches for countries", (await keys()) === "" && await page.evaluate(() => !document.querySelector("#countryRows input") && !document.getElementById("coverage").hidden));
    await tap(OSLO); const said = await note();
    check("phone: a tap on a country that is not loaded offers to load it and does nothing else", /^Norway is not loaded yet\. Load Norway/.test(said) && (await keys()) === "", said);
    await tap(AMSTERDAM); const offered = await note();
    await Promise.all([page.waitForNavigation({ timeout: 60000 }), page.click("#finderNote button")]); await ready();
    check("phone: one tap loads it, and the point tapped is selected", /^The Netherlands are not/.test(offered) && (await keys()) === "netherlands" && await page.evaluate(() => Boolean(germanyTravelTimes.state.selection)), await keys());
    await page.goto("about:blank"); await page.goto(address); await ready();
    check("phone: it is there again at the next visit", (await keys()) === "netherlands", await keys());
  });
  await visit(browser, PHONE, { chosen: ["denmark"] }, async ({ keys }) => check("phone: a country switched on before today stays", (await keys()) === "denmark", await keys()));
  await visit(browser, PHONE, { hash: "#countries=belgium" }, async ({ keys }) => check("phone: an old link with a country still opens it", /belgium/.test(await keys()), await keys()));
  await visit(browser, PHONE, { places: [EMMERICH] }, async ({ keys }) => check("phone: a place at the border brings the neighbour along", (await keys()).split(",").includes("netherlands"), await keys()));
  await visit(browser, PHONE, { places: [KASSEL] }, async ({ keys }) => check("phone: a place far from any border does not", (await keys()) === "", await keys()));
  await visit(browser, PHONE, { memory: -1 }, async ({ page, ready, tap, note, keys }) => {
    await tap([59.33, 18.06]); await page.click("#finderNote button"); await page.waitForTimeout(1500); const asked = await note();
    const isAsked = /needs about [\d.]+ GB of memory.*Load anyway/.test(asked) && (await keys()) === "";
    check("phone that names no memory: a country beyond the limit asks first", isAsked, asked);
    await Promise.all([page.waitForNavigation({ timeout: 60000 }), page.click("#finderNote button")]); await ready(); const first = await keys();
    await page.goto("about:blank"); await page.goto(address); await ready();
    check("phone that names no memory: after a yes it is loaded, and the next visit does not ask again", first === "sweden" && (await keys()) === "sweden" && !/GB of memory/.test(await note()), (await keys()) + " " + await note());
  });
  await visit(browser, PHONE, { hash: "#trials=1&everywhere=off" }, async ({ page }) => check("the way back: with everywhere=off the countries have their switches again", await page.evaluate(() => document.querySelectorAll("#countryRows input").length > 10)));
}
async function onComputer(browser) {
  await visit(browser, COMPUTER, { memory: 16 }, async ({ keys }) => check("computer that reports 16 GB: countries are loaded as they are needed", (await keys()) === "", await keys()));
  await visit(browser, COMPUTER, { memory: 32, chosen: [] }, async ({ page, keys }) => check("computer: a visitor who had switched all other countries off keeps Germany alone, with a button for all", (await keys()) === "" && await page.evaluate(() => Boolean(document.getElementById("loadAll")))));
  await visit(browser, COMPUTER, { places: [KASSEL], memory: 32 }, async ({ page, keys, tap, note }) => {
    const all = await page.evaluate(() => Object.keys(germanyTravelTimes.countryIndex().countries).length), loaded = (await keys()).split(",").length;
    check("computer: every country is loaded", loaded === all && all >= 17, loaded + " of " + all);
    await page.waitForFunction(() => germanyTravelTimes.isComplete() && germanyTravelTimes.countedPlaces() === 1, null, { timeout: 240000 });
    await tap(COPENHAGEN); const card = await page.evaluate(() => document.getElementById("selectionValues").innerText.split("\n")[0]);
    check("computer: a tile in Copenhagen has its time from Kassel, nothing has to be loaded", /^\d+ h \d\d /.test(card) && (await note()) === "", card);
    await tap(REYKJAVIK); const island = await page.evaluate(([lat, lon]) => ({ card: document.getElementById("selectionValues").innerText, colour: germanyTravelTimes.colourNumberAt(lat, lon) }), REYKJAVIK);
    check("computer: Iceland, which no journey reaches, is grey and says so", /^Iceland is not connected with Germany on this map\./.test(island.card) && island.colour === "not yet" && !/24 h/.test(island.card), island.colour + ": " + island.card.replace(/\n+/g, " / ").slice(0, 120));
    check("computer: the address stays clean", await page.evaluate(() => location.hash === ""));
  });
}
(async () => {
  const server = await serve(site), browser = await chromium.launch();
  try { if (only !== "computer") await onPhone(browser); if (only !== "phone") await onComputer(browser); } catch (error) { failed++; console.log("FAILED  " + error.message); } finally { await browser.close(); server.kill(); }
  console.log(failed ? "FAILED: " + failed : "PASSED"); process.exit(failed ? 1 : 0);
})();
