// What a visitor has kept on the page before a rebuild must be there on the page after it, at the same address: places, own lists, hours,
// switches and old links. The old page is opened, used and closed; then the same address serves the new page, in the same browser.
//     node checks/site/switch_check.js <old site folder> <new site folder>
const fs = require("fs"), http = require("http"), path = require("path"), playwright = require("playwright");
const [oldFolder, newFolder] = process.argv.slice(2).map((folder) => path.resolve(folder)), KEY = "germany-travel-times-v1";
if (!newFolder) { console.log("Two site folders are needed: the old page and the new one"); process.exit(2); }
const KINDS = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".wasm": "application/wasm", ".png": "image/png", ".svg": "image/svg+xml" };
let folder = oldFolder, failed = 0, count = 0;
const check = (name, passed, detail) => { count++; if (!passed) failed++; console.log(`${passed ? "ok     " : "FAILED "} ${name}${passed || detail === undefined ? "" : ": " + JSON.stringify(detail)}`); };
const server = http.createServer((request, response) => {
  const name = decodeURIComponent(new URL(request.url, "http://site").pathname), file = path.join(folder, name.endsWith("/") ? name + "index.html" : name);
  if (!file.startsWith(folder + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { response.writeHead(404); response.end(); return; }
  response.writeHead(200, { "Content-Type": KINDS[path.extname(file)] || "application/octet-stream", "Content-Length": fs.statSync(file).size, "Cache-Control": "no-cache" }); fs.createReadStream(file).pipe(response);
});
(async () => {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = `http://127.0.0.1:${server.address().port}/`, browser = await playwright.chromium.launch(), errors = [];
  async function open(context, link = "") {
    const page = await context.newPage(); page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(address + link); await page.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady(), null, { timeout: 240000 });
    return page;
  }
  const kept = (page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), KEY);
  const seen = (page) => page.evaluate(() => { const { state } = germanyTravelTimes; return { places: state.places.map(({ name, weight }) => [name, weight]), lists: state.ownLists.map(({ name, places }) => [name, places.map((place) => [place.name, place.weight])]), away: state.awayPlaces.length,
    direction: state.direction, kindOfDay: state.kindOfDay, ticketMode: state.ticketMode, filterMinutes: state.filterMinutes, activeDaypart: state.activeDaypart, dayparts: state.dayparts.map(({ name, weight, hours }) => [name, weight, [...hours].sort((one, other) => one - other)]),
    listsShown: [...document.querySelectorAll("#listSelect option")].map((option) => option.textContent), daysOffered: [...document.querySelectorAll("#kindOfDaySwitch button")].map((button) => button.dataset.value), ticketsOffered: [...document.querySelectorAll("#ticketSwitch button")].map((button) => button.dataset.value) }; });
  const same = (one, other) => JSON.stringify(one) === JSON.stringify(other), pointsOf = (content) => content.places.map((place) => place.point || null);
  // How far each kept point has moved, in metres.
  const moved = (before, after) => before.map((point, number) => (point && after[number] ? Math.round(111320 * Math.hypot((point[0] - after[number][0]) / 1e7, (point[1] - after[number][1]) / 1e7 * Math.cos(point[0] / 1e7 * Math.PI / 180))) : 0));
  try {
    // 1. A visitor who used the old page by hand.
    folder = oldFolder;
    const context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await context.addInitScript(() => { if (!localStorage.getItem("germany-travel-times-v1-countries")) localStorage.setItem("germany-travel-times-v1-countries", "[]"); });
    const old = await open(context); old.on("dialog", (dialog) => dialog.accept(dialog.type() === "prompt" ? "My friends" : undefined));
    for (const [longitude, latitude] of [[13.369, 52.525], [9.993, 53.553], [11.558, 48.14]]) {
      await old.evaluate(([lng, lat]) => { const { map } = germanyTravelTimes; map.fire("click", { lngLat: { lng, lat }, point: { x: 1, y: 1 }, originalEvent: { target: map.getCanvas() } }); }, [longitude, latitude]);
      await old.waitForFunction(() => !document.getElementById("addPlaceButton").disabled); await old.evaluate(() => document.getElementById("addPlaceButton").click());
    }
    const rows = old.locator(".placeRow");
    await rows.nth(0).locator("input[type=text]").fill("Anna"); await rows.nth(1).locator("input[type=text]").fill("Ben <3 & Co"); await rows.nth(1).locator("input[type=number]").fill("2.5"); await rows.nth(2).locator("input[type=number]").fill("0");
    await old.evaluate(() => document.getElementById("listSave").click());
    await rows.nth(2).locator("button").last().click();
    for (const [box, value] of [["directionSwitch", "to"], ["kindOfDaySwitch", "friday"], ["ticketSwitch", "deutschlandticket"]]) await old.locator(`#${box} [data-value=${value}]`).click();
    await old.locator("#daypartBar button", { hasText: "Evening" }).first().click();
    await old.waitForTimeout(500);
    const before = await seen(old), stored = await kept(old); await old.close();
    check("the old page has kept what was set up", stored.places.length === 2 && stored.lists.length === 1 && stored.kindOfDay === "friday" && stored.ticketMode === "deutschlandticket" && stored.direction === "to", stored);

    folder = newFolder;
    const page = await open(context), after = await seen(page), storedAfter = await kept(page);
    check("places keep their names and weights", same(before.places, after.places), [before.places, after.places]);
    check("places stay within 700 m of where they were", moved(pointsOf(stored), pointsOf(storedAfter)).every((metres) => metres < 700), moved(pointsOf(stored), pointsOf(storedAfter)));
    check("own lists keep their names, places and weights, and can be chosen", same(before.lists, after.lists) && after.listsShown.some((text) => text.startsWith("My friends")), [before.lists, after.lists, after.listsShown]);
    check("the direction stays", after.direction === "to", after.direction);
    check("the chosen part of the day and all hours stay", same([before.activeDaypart, before.dayparts], [after.activeDaypart, after.dayparts]), [before.activeDaypart, after.activeDaypart]);
    check(after.daysOffered.includes("friday") ? "Friday stays chosen" : "Friday is not offered, but stays kept", after.daysOffered.includes("friday") ? after.kindOfDay === "friday" : storedAfter.kindOfDay === "friday", [after.kindOfDay, storedAfter.kindOfDay]);
    check(after.ticketsOffered.includes("deutschlandticket") ? "“D-Ticket only” stays chosen" : "“D-Ticket only” is not offered, but stays kept", after.ticketsOffered.includes("deutschlandticket") ? after.ticketMode === "deutschlandticket" : storedAfter.ticketMode === "deutschlandticket", [after.ticketMode, storedAfter.ticketMode]);
    await page.locator("#directionSwitch [data-value=from]").click(); await page.waitForTimeout(300);
    const edited = await kept(page);
    check("another change on the new page leaves day and ticket kept", edited.direction === "from" && edited.kindOfDay === "friday" && edited.ticketMode === "deutschlandticket", [edited.direction, edited.kindOfDay, edited.ticketMode]);
    await page.waitForFunction(() => germanyTravelTimes.isComplete(), null, { timeout: 240000 });
    await page.evaluate(() => { const { map } = germanyTravelTimes; map.fire("click", { lngLat: { lng: 13.05, lat: 52.4 }, point: { x: 1, y: 1 }, originalEvent: { target: map.getCanvas() } }); });
    const hasTime = await page.waitForFunction(() => /\d (min|h \d\d) on average/.test(document.getElementById("selectionValues").innerText), null, { timeout: 60000 }).then(() => true, () => false);
    check("a tapped tile tells its time to the kept places", hasTime, await page.evaluate(() => [document.getElementById("selectionValues").innerText, document.getElementById("statusLine").textContent]));
    await page.close(); folder = oldFolder;
    const back = await seen(await open(context));
    check("the old page still understands it, should the change be taken back", same(back.places, before.places) && same(back.lists, before.lists) && back.kindOfDay === "friday", back.places);
    await context.close();

    // A connection that breaks off during a calculation: one tap goes on, and the page keeps what is there.
    folder = newFolder;
    const broken = await browser.newContext(); let isBroken = true; await broken.route(/data\/regions-/, (route) => (isBroken ? route.abort() : route.continue()));
    await broken.addInitScript(([key, text]) => { if (!localStorage.getItem(key)) localStorage.setItem(key, text); }, [KEY, JSON.stringify(Object.assign({}, stored, { kindOfDay: "weekday" }))]);
    const third = await open(broken); const again = await third.waitForSelector("#tryAgain", { timeout: 90000 }).catch(() => null); isBroken = false;
    if (again) await again.click();
    check("“Try again” after a break in the connection finishes the calculation", Boolean(again) && await third.waitForFunction(() => germanyTravelTimes.isComplete() && germanyTravelTimes.countedPlaces() === 2, null, { timeout: 120000 }).then(() => true, () => false), await third.evaluate(() => document.getElementById("statusLine").textContent));
    await broken.close();

    // 2. What older visits have kept: cells without a point, places abroad, a list across a border, no word about nights.
    folder = newFolder;
    const older = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const content = { places: [{ identifierText: "881f1d4899fffff", name: "From before", weight: 1 }, { identifierText: "881fb46625fffff", name: "Paris", weight: 3, point: [488443000, 23744000] }, { identifierText: "8853a1000000000", name: "Far away", weight: 1, point: [-338600000, 1512000000] }],
      direction: "from", kindOfDay: "sunday", ticketMode: "all", filterMinutes: 180, activeDaypart: -1, lists: [{ name: "Two countries", places: [{ identifierText: "881f1d4899fffff", name: "A", weight: 1 }, { identifierText: "881fb46625fffff", name: "B", weight: 2, point: [488443000, 23744000] }] }] };
    await older.addInitScript(([key, text]) => { if (!localStorage.getItem(key)) { localStorage.setItem(key, text); localStorage.setItem(key + "-countries", '["france","luxembourg"]'); localStorage.setItem(key + "-trials", '{"everywhere":"off"}'); } }, [KEY, JSON.stringify(content)]);
    const second = await open(older), found = await seen(second), foundKept = await kept(second);
    check("a place from before the small tiles and one abroad are there", same(found.places, [["From before", 1], ["Paris", 3]]), found.places);
    check("a place outside the map stays kept and is told", found.away === 1 && foundKept.places.length === 3 && await second.evaluate(() => !document.getElementById("awayNote").hidden && document.getElementById("awayText").textContent.startsWith("1 place")), [found.away, foundKept.places.length]);
    check("a list across a border is whole", same(found.lists, [["Two countries", [["A", 1], ["B", 2]]]]), found.lists);
    check("Sunday stays; the time filter starts at all on a new visit", found.filterMinutes === 0 && foundKept.kindOfDay === "sunday", [found.filterMinutes, foundKept.kindOfDay]);
    await older.close();

    // 3. Links that were shared.
    const LINKS = [["#list=esn-east&direction=to&day=saturday&daypart=morning", (view, keptView) => view.places.length > 5 && view.direction === "to" && (view.daysOffered.includes("saturday") ? view.kindOfDay : keptView.kindOfDay) === "saturday" && view.dayparts[view.activeDaypart][0] === "Morning"],
      ["#list=esn-germany&ticket=deutschlandticket", (view, keptView) => view.places.length > 40 && (view.ticketsOffered.includes("deutschlandticket") ? view.ticketMode : keptView.ticketMode) === "deutschlandticket"], ["#countries=luxembourg,france", (view) => view.places.length === 0], ["#trials=1", (view) => view.places.length === 0]];
    for (const [link, isRight] of LINKS) {
      const visit = await browser.newContext(), shared = await open(visit, link); await shared.waitForTimeout(500);
      const view = await seen(shared), hash = await shared.evaluate(() => location.hash);
      const keptView = await kept(shared) || {};
      check("the link " + link + " opens as before", isRight(view, keptView), { places: view.places.length, direction: view.direction, day: view.kindOfDay, ticket: view.ticketMode, part: view.activeDaypart });
      if (link.startsWith("#list")) check("  and stays in the address bar", link.slice(1).split("&").every((part) => hash.includes(part)), hash);
      await visit.close();
    }
    check("no error on either page", !errors.length, errors);
  } finally { await browser.close(); server.close(); server.closeAllConnections && server.closeAllConnections(); }
  console.log(failed ? `FAILED: ${failed} of ${count}` : `PASSED: ${count} checks`); process.exitCode = failed ? 1 : 0;
})().catch((error) => { console.log("FAILED: " + error.message); process.exit(1); });
