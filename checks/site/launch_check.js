// The launch of the new page at the root address, rehearsed (prototype/launch.py): a visitor's browser goes through the switch and the way back.
//     node checks/site/launch_check.js <published folder> <folder of launch.py> <folder of launch.py --back> [laptop|phone] [chromium|firefox|webkit]
// The folders are changed behind one address, as at a publish. The answers may be kept for 10 minutes, as those of the public address.
const fs = require("node:fs"), http = require("node:http"), path = require("node:path"), playwright = require("playwright");
const engineName = ["firefox", "webkit"].find((one) => process.argv.includes(one)) || "chromium";
const [before, after, back, only] = process.argv.slice(2).filter((one) => !["chromium", "firefox", "webkit"].includes(one)).map((one, at) => (at < 3 ? path.resolve(one) : one)), began = Date.now(), outcomes = [];
let folder = before, size = "";
const TYPES = { ".js": "text/javascript", ".html": "text/html", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".wasm": "application/wasm" };
const server = http.createServer((request, response) => {
  let file = path.join(folder, decodeURIComponent(new URL(request.url, "http://x").pathname).replace(/^\/site/, "")); if (!file.startsWith(folder)) { response.writeHead(400).end(); return; }
  try { if (fs.statSync(file).isDirectory()) file = path.join(file, "index.html"); const { size: length } = fs.statSync(file); response.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream", "content-length": length, "cache-control": "max-age=600" }); fs.createReadStream(file).pipe(response); }
  catch (error) { response.writeHead(404).end(); }
});
const check = (name, passed, detail = "") => { outcomes.push(Boolean(passed)); console.log(`${((Date.now() - began) / 1000).toFixed(0).padStart(4)} s ${size.padEnd(6)} ${passed ? "ok     " : "FAILED "} ${name}${detail === "" ? "" : "  (" + (typeof detail === "string" ? detail : JSON.stringify(detail)) + ")"}`); };
const SIZES = { laptop: { viewport: { width: 1366, height: 800 } }, phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } };
const sizeOf = (name) => { const { isMobile, ...others } = SIZES[name]; return engineName === "firefox" ? others : { ...others, isMobile }; };      // Firefox has no isMobile
const BERLIN = { identifierText: "", name: "Berlin", weight: 1, point: [525250000, 133690000] }, KASSEL = { identifierText: "", name: "Kassel", weight: 1, point: [513183000, 94900000] };
const KEPT = { places: [BERLIN], lists: [{ name: "My list", places: [BERLIN, KASSEL] }], direction: "to", kindOfDay: "saturday" }, OLD = "germany-travel-times-v1", NEW = "travel-times-v1";
const isNew = (page) => page.evaluate(() => Boolean(globalThis.germanyTravelTimes && germanyTravelTimes.regionMap));
const done = (page) => page.waitForFunction(() => { const own = globalThis.germanyTravelTimes; return own && own.isReady() && own.isComplete() && own.countedPlaces() > 0 && (own.regionMap || !own.calculations.state.running); }, null, { timeout: 300000, polling: 300 });
const stateOf = (page) => page.evaluate(() => { const { state } = germanyTravelTimes; return { places: state.places.map((one) => one.name), lists: state.ownLists.map((one) => one.name), direction: state.direction, day: state.kindOfDay, ticket: state.ticketMode }; });
// The new page has a tile's value once its region is loaded, so the map goes there first.
const value = async (page, latitude, longitude) => { await page.evaluate(([at, along]) => globalThis.germanyTravelTimes.map.jumpTo({ center: [along, at], zoom: 10 }), [latitude, longitude]); await page.waitForTimeout(1500); await done(page); return page.evaluate(([at, along]) => { const own = globalThis.germanyTravelTimes; const minutes = own.valueOfTile(own.tileAtPoint(at, along)); return minutes === null ? null : Math.round(minutes * 10) / 10; }, [latitude, longitude]); };
const near = (one, other) => one !== null && Math.abs(one - other) <= 0.5;       // kept results are not kept to the last digit

async function run(name) {
  size = name; folder = before;
  const browser = await playwright[engineName].launch(), context = await browser.newContext(sizeOf(name)), home = `http://127.0.0.1:${server.address().port}/site/`, wrong = [];
  const watch = (page, title) => { page.on("response", (one) => { if (one.status() >= 400 && one.url().startsWith(home)) wrong.push(title + ": " + one.url().slice(home.length)); }); page.on("pageerror", (error) => wrong.push(title + ": " + error.message)); page.on("crash", () => wrong.push(title + ": crashed")); return page; };
  const open = async (title, address) => { const page = watch(await context.newPage(), title); await page.goto(home + address); return page; };
  const nothingWrong = (text) => { check(text, !wrong.length, wrong.splice(0).slice(0, 5)); };

  const present = await open("present page", ""); await present.evaluate(([key, kept]) => localStorage.setItem(key, JSON.stringify(kept)), [OLD, KEPT]); await present.reload(); await done(present);
  const minutes = await value(present, 53.553, 10.006); check("before: the present page calculates with the kept place", !(await isNew(present)) && minutes > 60, await stateOf(present));

  folder = after;
  await present.evaluate(() => { document.querySelector('#kindOfDaySwitch button[data-value="friday"]').click(); }); await present.waitForTimeout(500); await done(present);
  check("the page that was open calculates another day after the switch", (await value(present, 53.553, 10.006)) > 60 && (await stateOf(present)).day === "friday");
  await present.evaluate(() => { document.querySelector('#kindOfDaySwitch button[data-value="saturday"]').click(); }); await present.waitForTimeout(1500); await done(present); nothingWrong("the open page misses no file");

  const cached = await browser.newContext(sizeOf(name)), late = watch(await cached.newPage(), "cached page"); await cached.addInitScript(([key, kept]) => { try { if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(kept)); } catch (error) { /* first page */ } }, [OLD, KEPT]);
  await late.route(home, (route) => route.fulfill({ contentType: "text/html", body: fs.readFileSync(path.join(before, "index.html"), "utf8") })); await late.goto(home); await done(late);
  check("the start page still in the browser's cache runs as the present page", !(await isNew(late)) && near(await value(late, 53.553, 10.006), minutes)); nothingWrong("and misses no file"); await cached.close();

  const plainPage = await open("plain address", ""); await done(plainPage); const bar = plainPage.url(); await plainPage.close();
  await present.close(); const root = watch(await context.newPage(), "new page"); await context.clearCookies(); await root.goto(home + "?fresh"); await done(root); const kept = await stateOf(root);
  check("the root address is the new page, with the visitor's place, list, direction and day", (await isNew(root)) && kept.places.join() === "Berlin" && kept.lists.includes("My list") && kept.direction === "to" && kept.day === "saturday", kept);
  const newMinutes = await value(root, 53.553, 10.006); check("its value is near that of the present page", Math.abs(newMinutes - minutes) < 15, { before: minutes, now: newMinutes });
  check("the address in the browser's bar stays the plain root address", bar === home, bar.slice(home.length - 6));
  check("the present page's own copy of the places stays", await root.evaluate(([one, other]) => Boolean(localStorage.getItem(one) && localStorage.getItem(other)), [OLD, NEW])); nothingWrong("the new page misses no file");
  await root.screenshot({ path: path.join(__dirname, "screenshots", `launch-${name}.png`) });

  const classic = await open("classic", "classic/"); await classic.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady()); await done(classic); const own = await stateOf(classic), classicMinutes = await value(classic, 53.553, 10.006);
  check("classic/ is the present page with everything kept", !(await isNew(classic)) && own.places.join() === "Berlin" && own.lists.includes("My list") && near(classicMinutes, minutes), { ...own, before: minutes, now: classicMinutes });
  const count = () => classic.evaluate(async () => (await (await caches.open(germanyTravelTimes.settings.dataCacheName)).keys()).length), files = await count(); await root.reload(); await done(root); check("neither page throws away what the other keeps", files > 0 && (await count()) === files, `${files} files`);
  nothingWrong("classic/ misses no file"); await classic.close();

  const small = "ESN East";
  const makeLink = async (address, ticket) => { const fresh = await browser.newContext(sizeOf(name)), page = watch(await fresh.newPage(), "link maker"); await page.goto(home + address); await page.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady(), null, { timeout: 60000 });
    await page.waitForFunction((name) => [...document.querySelectorAll("select option")].some((one) => one.text.includes(name)), small, { timeout: 60000 });
    const made = await page.evaluate(([name, mode]) => { const select = [...document.querySelectorAll("select")].find((one) => [...one.options].some((option) => option.text.includes(name))); select.value = [...select.options].find((option) => option.text.includes(name)).value; select.dispatchEvent(new Event("change")); const { state } = germanyTravelTimes; state.direction = "from"; state.kindOfDay = "sunday"; state.ticketMode = mode; return new Promise((resolve) => setTimeout(() => resolve(germanyTravelTimes.linkToShownList()), 1500)); }, [small, ticket]); await fresh.close(); return made; };
  const plain = (await makeLink("classic/", "all")).replace("/classic/", "/"), ticketed = (await makeLink("classic/", "deutschlandticket")).replace("/classic/", "/"); check("two shared links, as the present page gives them", plain.includes("#list=") && ticketed.includes("ticket=deutschlandticket"), [plain, ticketed].map((one) => one.slice(home.length)));
  const other = await browser.newContext(sizeOf(name)), guest = watch(await other.newPage(), "guest"); await guest.goto(plain); await guest.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady() && germanyTravelTimes.state.places.length === 8, null, { timeout: 60000 }); const shown = await stateOf(guest);
  check("a shared link opens in the new page with its view", (await isNew(guest)) && shown.day === "sunday" && shown.direction === "from", shown);
  await guest.goto("about:blank"); await guest.goto(ticketed); await guest.waitForURL((address) => address.pathname.endsWith("/classic/")); await guest.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady() && germanyTravelTimes.state.places.length === 8, null, { timeout: 60000 }); const covered = await stateOf(guest);
  check("a shared link with D-Ticket opens in classic/ with the same view", !(await isNew(guest)) && covered.ticket === "deutschlandticket" && covered.day === "sunday" && covered.direction === "from", covered);
  await guest.goto(home + "trial/#list=x"); await guest.waitForURL((address) => address.pathname === "/site/"); check("trial/ leads to the root", guest.url().endsWith("/site/#list=x") || guest.url().endsWith("/site/"), guest.url().slice(home.length - 6)); nothingWrong("the links miss no file"); await other.close();

  folder = back; await root.evaluate(() => { document.querySelector('#kindOfDaySwitch button[data-value="friday"]').click(); }); await root.waitForTimeout(500); await done(root); check("after the way back a new page that is open goes on", (await stateOf(root)).day === "friday"); await root.goto(home + "?back"); await done(root);
  const last = await stateOf(root); check("after the way back the root is the present page with everything kept", !(await isNew(root)) && last.places.join() === "Berlin" && last.lists.includes("My list") && near(await value(root, 53.553, 10.006), minutes), last); nothingWrong("and misses no file");
  await browser.close();
}
server.listen(0, "127.0.0.1", async () => { try { for (const name of only ? [only] : ["laptop", "phone"]) await run(name); } catch (error) { check("the check ran to its end", false, error.message.split("\n")[0]); } console.log(outcomes.every(Boolean) ? "PASSED" : "FAILED", outcomes.filter(Boolean).length, "of", outcomes.length); process.exit(outcomes.every(Boolean) ? 0 : 1); });
