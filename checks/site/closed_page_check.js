// What the page does after the browser has ended it in the middle of a calculation (web/startguard.js): first the careful way with the same
// places, then the previous version, and back to the usual way afterwards. The end of the page is simulated by the mark it would leave.
//     node checks/site/closed_page_check.js <folder with the packed page, vendor/ in it> [laptop|phone]
// The page's index.html gets the guard from web/ if it has none; classic/ is a stand-in, since only the way there is checked.
const fs = require("node:fs"), path = require("node:path"), { chromium } = require("playwright"), { address, serve } = require("./serve.js");
const [folder, size = "phone"] = process.argv.slice(2), outcomes = [], DAY = 86400000;
const check = (name, passed, detail) => { outcomes.push(Boolean(passed)); console.log((passed ? "ok      " : "FAILED  ") + name + (detail === undefined ? "" : ": " + JSON.stringify(detail))); };
(async () => {
  const key = /storageKey: "([^"]+)"/.exec(fs.readFileSync(path.join(folder, "settings.js"), "utf8"))[1], guard = fs.readFileSync(path.join(__dirname, "../../web/startguard.js"), "utf8").replace('KEY = "travel-times-v1"', `KEY = "${key}"`);
  await serve(path.resolve(folder)); const browser = await chromium.launch(), context = await browser.newContext(size === "phone" ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1366, height: 768 } });
  const places = [["Berlin", 525250000, 133690000], ["Hamburg", 535530000, 99930000]].map(([name, a, o]) => ({ identifierText: "", name, weight: 1, point: [a, o] }));
  await context.route((url) => url.pathname === "/" || url.pathname.endsWith("/index.html"), (route) => { const html = fs.readFileSync(path.join(folder, "index.html"), "utf8"); route.fulfill({ contentType: "text/html", body: html.includes("startMode") ? html : html.replace("</title>", () => "</title><script>" + guard + "</script>") }); });
  await context.route((url) => url.pathname.startsWith("/classic/"), (route) => route.fulfill({ contentType: "text/html", body: "<!doctype html><title>classic</title>" }));
  // vendor: what makes a browser Safari for the guard. A mark in the name of the window stands for one left in the tab.
  const page = await context.newPage(), errors = []; page.on("pageerror", (error) => errors.push(error.message));
  await context.addInitScript(({ key }) => {
    if (location.pathname.endsWith(".json")) return;
    const wanted = JSON.parse(window.name || "{}"); window.name = "";
    if (wanted.notSafari) return;
    Object.defineProperty(navigator, "vendor", { get: () => "Apple Computer, Inc." }); delete Navigator.prototype.userAgentData;
    if (wanted.mark) sessionStorage.setItem(key + "-calculating", wanted.mark); if (wanted.longRun) sessionStorage.setItem(key + "-long-run", "yes");
    if (wanted.daysAgo) { const kept = JSON.parse(localStorage.getItem(key + "-careful")); kept.last -= wanted.daysAgo * wanted.day; kept.before -= wanted.daysAgo * wanted.day; localStorage.setItem(key + "-careful", JSON.stringify(kept)); }
  }, { key });
  let round = 0;
  // Every visit calculates anew: the kept searches go first, from a page of the site without any script.
  const visit = async (left = {}, hash = "") => {
    await page.goto(address + "lists.json"); await page.evaluate(async (text) => {
      for (const name of await caches.keys()) if (name.includes("kept")) await caches.delete(name);
      window.name = text;
    }, JSON.stringify({ ...left, day: DAY })); await page.goto(address + "?" + round++ + hash).catch(() => {}); await page.waitForLoadState();
  };
  const look = () => page.evaluate((key) => ({ mode: globalThis.startMode, mark: sessionStorage.getItem(key + "-calculating"), kept: JSON.parse(localStorage.getItem(key + "-careful") || "null"), places: (JSON.parse(localStorage.getItem(key) || "{}").places || []).map(({ name }) => name).join(), note: document.getElementById("startNote") ? document.getElementById("startNote").textContent : "", at: location.pathname + location.hash }), key);
  const calculating = () => page.waitForFunction((key) => document.body.dataset.busy === "yes" && sessionStorage.getItem(key + "-calculating") && globalThis.germanyTravelTimes && globalThis.germanyTravelTimes.regionMap.state.searching, key, { timeout: 60000 });
  const finished = async () => { await page.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady() && germanyTravelTimes.isComplete() && !germanyTravelTimes.regionMap.searchesLeft(), null, { timeout: 120000 }); await page.waitForTimeout(6000); };
  await page.goto(address + "lists.json"); await page.evaluate(({ key, places }) => localStorage.setItem(key, JSON.stringify({ places })), { key, places });
  let now;
  await visit(); await calculating(); now = await look(); check("a first visit starts as always, and the mark lies there while it calculates", !now.mode.isCareful && now.mark === "1" && !now.note, now);
  await finished(); now = await look(); check("the mark is gone once all is calculated", !now.mark && !now.kept, now);
  // The page's own reload (a changed setting, the loader of index.html) in the middle of a calculation is no closure.
  await visit(); await calculating(); await page.evaluate(() => { location.reload(); }); await page.waitForTimeout(3000); now = await look(); check("the page loading itself anew while it calculates is no closure", !now.mode.isCareful && !now.kept && !now.note, now);
  await visit({ mark: "1", longRun: true }); await calculating(); now = await look();
  check("after the browser ended the page it calculates the careful way, with the same places and one sentence", now.mode.isCareful && now.mode.isAfterClosure && now.mark === "careful" && now.places === "Berlin,Hamburg" && /closed the page/.test(now.note) && !now.at.includes("classic"), now);
  await finished(); await page.waitForTimeout(6000); now = await look(); check("the careful visit finishes, is noted as good, and the sentence leaves", !now.mark && now.kept.isWell && !now.note, now);
  await visit(); await finished(); now = await look(); check("the next visit is as always again", !now.mode.isCareful && !now.note, now);
  await visit({ mark: "1" }); await finished(); await visit(); await calculating(); now = await look(); check("ended a second time within a week: careful also after a good visit, without a word", now.mode.isCareful && !now.mode.isAfterClosure && !now.note, now);
  await visit({ daysAgo: 31 }); now = await look(); check("30 days later as always", !now.mode.isCareful, now);
  await visit({ mark: "careful" }); await page.waitForURL(/classic/, { timeout: 10000 }).catch(() => {}); now = await look();
  check("the careful way ended too: the previous version, with the places", now.at.startsWith("/classic/") && await page.evaluate((key) => (JSON.parse(localStorage.getItem("germany-travel-times-v1")) || { places: [] }).places.length === 2 && sessionStorage.getItem(key + "-stopped") === "1", key), now);
  await visit({}, "#new=1"); await calculating(); now = await look(); check("back from there it starts the careful way, and the address is clean", now.mode.isCareful && !now.at.includes("new=1") && now.at === "/" + now.at.slice(1) && !now.at.includes("classic"), now);
  await page.evaluate(() => localStorage.setItem("x", "")); await visit({ notSafari: true, mark: "1" }); now = await look(); check("other browsers know nothing of it", !now.mode.isCareful && !now.mark, now.mode);
  check("no errors on the way", !errors.length, errors);
  console.log(outcomes.every(Boolean) ? `PASSED: ${outcomes.length} checks` : `${outcomes.filter((one) => !one).length} of ${outcomes.length} FAILED`); process.exit(outcomes.every(Boolean) ? 0 : 1);
})().catch((error) => { console.log("FAILED  " + error.message); process.exit(1); });
