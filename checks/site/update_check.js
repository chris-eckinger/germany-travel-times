// An update of the live new page (prototype/update_page.sh): visitors who have it open, visitors who come back, links, "D-Ticket only" and the way back.
//     node checks/site/update_check.js <published folder> <updated folder> <folder of the way back> [laptop|phone]
// The folders are changed behind one address, as at a publish. The answers may be kept for 10 minutes, as those of the public address.
const fs = require("node:fs"), http = require("node:http"), path = require("node:path"), { chromium } = require("playwright");
const [before, after, back] = process.argv.slice(2, 5).map((one) => path.resolve(one)), only = process.argv[5], began = Date.now(), outcomes = [];
let folder = before, size = "";
const TYPES = { ".js": "text/javascript", ".html": "text/html", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".wasm": "application/wasm" };
const server = http.createServer((request, response) => {
  let file = path.join(folder, decodeURIComponent(new URL(request.url, "http://x").pathname).replace(/^\/site/, "")); if (!file.startsWith(folder)) { response.writeHead(400).end(); return; }
  try { if (fs.statSync(file).isDirectory()) file = path.join(file, "index.html"); response.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream", "content-length": fs.statSync(file).size, "cache-control": "max-age=600" }); fs.createReadStream(file).pipe(response); } catch (error) { response.writeHead(404).end(); }
});
const check = (name, passed, detail) => { outcomes.push(Boolean(passed)); console.log(`${((Date.now() - began) / 1000).toFixed(0).padStart(4)} s ${size.padEnd(6)} ${passed ? "ok     " : "FAILED "} ${name}${detail === undefined ? "" : "  (" + JSON.stringify(detail) + ")"}`); };
const SIZES = { laptop: { viewport: { width: 1366, height: 800 } }, phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } };
const BERLIN = { identifierText: "", name: "Berlin", weight: 3, point: [525250000, 133690000] }, KASSEL = { identifierText: "", name: "Kassel", weight: 1, point: [513183000, 94900000] };
const OLD = "germany-travel-times-v1", NEW = "travel-times-v1", KEPT = { places: [BERLIN], lists: [{ name: "My list", places: [BERLIN, KASSEL] }], direction: "to", kindOfDay: "saturday" };
const ready = (page) => page.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady(), null, { timeout: 120000 });
const done = async (page) => { await page.waitForTimeout(700); await page.waitForFunction(() => { const own = globalThis.germanyTravelTimes; return own && own.isReady() && own.isComplete() && own.countedPlaces() > 0 && (own.regionMap || !own.calculations.state.running); }, null, { timeout: 300000, polling: 300 }); };
const stateOf = (page) => page.evaluate(() => { const { state } = germanyTravelTimes; return { places: state.places.map((one) => one.name + " " + one.weight).join(), lists: state.ownLists.map((one) => one.name).join(), direction: state.direction, day: state.kindOfDay, ticket: state.ticketMode }; });
const day = async (page, key) => {   // the switch of the page before the new design, else the days of "When?", opened first where the settings are folded
  if (await page.evaluate((wanted) => { const one = document.querySelector(`#kindOfDaySwitch button[data-value="${wanted}"]`); if (one) one.click(); return Boolean(one); }, key)) return;
  const press = () => page.evaluate((wanted) => { const one = document.querySelector(`#whenDays button[data-value="${wanted}"], .whenDays button[data-value="${wanted}"]`); if (one) one.click(); return Boolean(one); }, key);
  if (await press()) return; await page.evaluate(() => document.querySelectorAll(".nd-line")[1].click()); await page.waitForTimeout(1200); if (!(await press())) throw new Error("no button for the day");
};
const mainOf = (page) => page.evaluate(() => [...document.querySelectorAll("script[src]")].map((one) => one.src).find((one) => one.includes("main.js")).split("/site/")[1]);
const HAMBURG = [53.553, 10.006], PASSAU = [48.5737, 13.4510];
const value = async (page, [latitude, longitude]) => { await page.evaluate(([at, along]) => germanyTravelTimes.map.jumpTo({ center: [along, at], zoom: 10 }), [latitude, longitude]); await page.waitForTimeout(1500); await done(page); return page.evaluate(([at, along]) => { const own = germanyTravelTimes, minutes = own.valueOfTile(own.tileAtPoint(at, along)); return minutes === null ? null : Math.round(minutes * 10) / 10; }, [latitude, longitude]); };
const values = async (page) => [await value(page, HAMBURG), await value(page, PASSAU)];

async function run(name) {
  size = name; folder = before;
  const browser = await chromium.launch(), home = `http://127.0.0.1:${server.address().port}/site/`, wrong = [], context = await browser.newContext(SIZES[name]);
  const visit = async (address, store, inside) => { const own = inside || await browser.newContext(SIZES[name]), page = await own.newPage(); if (store) await page.addInitScript((kept) => { for (const [key, text] of Object.entries(kept)) if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(text)); }, store);
    page.on("response", (one) => { if (one.status() >= 400 && one.url().startsWith(home)) wrong.push(one.url().slice(home.length)); }); page.on("pageerror", (error) => wrong.push(error.message)); page.on("crash", () => wrong.push("crashed")); await page.goto(home + address); return page; };
  const nothingWrong = (text) => check(text, !wrong.length, wrong.splice(0).slice(0, 5));
  const open = await visit("", { [NEW]: KEPT }, context), idle = await visit(""); await done(open); await ready(idle); const first = await stateOf(open), [minutes] = await values(open), version = await mainOf(open);

  folder = after; await day(open, "friday"); await done(open); check("a page that is open calculates another day after the switch", (await stateOf(open)).day === "friday" && (await value(open, HAMBURG)) > 60); await day(open, "saturday"); await done(open);
  await idle.evaluate(() => { location.hash = "#list=esn-east"; }); await idle.waitForFunction(() => germanyTravelTimes.state.places.length === 8, null, { timeout: 60000 }); await done(idle);
  check("an open page that had calculated nothing yet starts after the switch", (await idle.evaluate(() => germanyTravelTimes.countedPlaces())) === 8); nothingWrong("open pages miss no file"); await idle.close(); await open.close();

  const root = await visit("?fresh", null, context); await done(root); const kept = await stateOf(root), [now] = await values(root);
  const served = await root.evaluate(async () => (await fetch(location.pathname, { cache: "reload" })).text()); check("the root is the updated page", served === fs.readFileSync(path.join(after, "index.html"), "utf8") && served.includes(await mainOf(root)), [version, await mainOf(root)]); check("the visitor's places, weights, lists, direction and day are there", JSON.stringify(kept) === JSON.stringify(first), kept);
  check("the value is near that of before", Math.abs(now - minutes) < 15, { before: minutes, now }); await root.evaluate(() => germanyTravelTimes.map.jumpTo({ center: [12, 51.5], zoom: 6 })); await root.waitForTimeout(3000); await root.screenshot({ path: path.join(__dirname, "screenshots", `update-${name}.png`) });
  const hasTicket = await root.evaluate(() => Boolean(document.querySelector('#ticketSwitch button[data-value="deutschlandticket"]')));

  // The same visitor comes back twice: everything is there again, and nothing is searched or calculated anew
  const shownNow = async (page) => ({ ...(await stateOf(page)), value: await value(page, HAMBURG) }); await root.waitForTimeout(4000); const early = await shownNow(root); let place = root;
  for (const number of [2, 3]) { await place.waitForTimeout(3000); if (place !== root) await place.close(); place = await visit(`?visit${number}`, null, context); await done(place); const again = await shownNow(place), searches = await place.evaluate(() => germanyTravelTimes.regionMap.state.searchSeconds.length); check(`visit ${number} needs no new search and shows the same`, searches === 0 && JSON.stringify(again) === JSON.stringify(early), { searches, value: again.value }); }
  await place.close();
  if (process.env.TRIAL_IS_UP) {   // a trial page stands under trial/ for a while: it opens there, and the update leaves it alone
    const trial = await visit("trial/"); await trial.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady(), null, { timeout: 120000 }); check("the trial page under trial/ still opens there", new URL(trial.url()).pathname === "/site/trial/", trial.url()); await trial.close();
  } else { const old = await visit("trial/#list=esn-east&day=sunday"); await old.waitForURL((address) => address.pathname === "/site/"); await done(old); check("an old link to trial/ leads to the root with its view", (await stateOf(old)).places.split(",").length === 8); await old.close(); }

  const link = await visit("#list=esn-east&direction=to&day=sunday"); await ready(link); await done(link); const linked = await stateOf(link); check("a link with a list opens with its view", linked.places.split(",").length === 8 && linked.direction === "to" && linked.day === "sunday" && !link.url().includes("classic"), linked.day);
  const ticketLink = await visit("#list=esn-east&ticket=deutschlandticket&direction=to"); if (!hasTicket) await ticketLink.waitForURL(/classic\//); await ready(ticketLink); await ticketLink.waitForFunction(() => germanyTravelTimes.state.places.length === 8, null, { timeout: 60000 }); await done(ticketLink); const ticketed = await stateOf(ticketLink);
  check(hasTicket ? "a link with D-Ticket stays on the new page and is calculated" : "a link with D-Ticket goes to classic/", ticketed.ticket === "deutschlandticket" && ticketed.direction === "to" && ticketLink.url().includes("classic/") !== hasTicket, ticketLink.url().slice(home.length - 6));
  const seen = (page) => page.evaluate(() => ({ note: Boolean(document.querySelector("#ticketNote") && !document.querySelector("#ticketNote").hidden), sentence: Boolean(document.querySelector("#classicNote")) || /isn.t here yet/.test(document.querySelector("#panel").innerText) }));
  const TICKET = { ...KEPT, ticketMode: "deutschlandticket" };
  for (const [title, store] of [["who chose D-Ticket on the previous version and is new here", { [OLD]: TICKET }], ["whose D-Ticket choice the launched page had set aside", { [NEW]: TICKET }]]) {
    const saved = await visit("", store); await ready(saved); await done(saved); const state = await stateOf(saved), shown = await seen(saved);
    if (!hasTicket) { check(`a visitor ${title} sees the note`, shown.note, shown); continue; }
    const mine = await values(saved), classic = await visit("classic/", { [OLD]: TICKET }); await ready(classic); await done(classic); const theirs = await values(classic); await saved.evaluate(() => document.querySelector('#ticketSwitch button[data-value="all"]').click()); await done(saved); const all = await values(saved);
    check(`a visitor ${title} gets it, without note or sentence`, state.ticket === "deutschlandticket" && !shown.note && !shown.sentence, { ...state, ...shown });
    check("its values are near those of classic/ and not below all connections", mine.every((one, at) => one !== null && Math.abs(one - theirs[at]) < Math.max(20, theirs[at] * 0.05) && one >= all[at] - 0.5) && mine.some((one, at) => one > all[at] + 5), { new: mine, classic: theirs, all }); await classic.close(); await saved.close();
  }
  const classic = await visit("classic/", { [OLD]: KEPT }); await ready(classic); await done(classic); check("classic/ is the previous version with its places", !(await classic.evaluate(() => Boolean(germanyTravelTimes.regionMap))) && (await stateOf(classic)).places === "Berlin 3"); nothingWrong("none of these pages misses a file"); await classic.close();

  // classic/ counts 6-10 and 16-20 o.clock three times, the page all hours from 6 to 20 the same: averages differ by some minutes.
  folder = back; await root.evaluate(() => { const own = germanyTravelTimes; own.map.jumpTo({ center: [2.35, 48.85], zoom: 9 }); }); check("after the way back a page that is open goes on", (await value(root, [48.85, 2.35])) > 60); const last = await visit("?back", null, context); await done(last);
  check("after the way back the root is the page of before with everything kept", (await mainOf(last)) === version && JSON.stringify(await stateOf(last)) === JSON.stringify(first) && Math.abs((await value(last, HAMBURG)) - minutes) <= 0.5); nothingWrong("and misses no file"); await browser.close();
}
server.listen(0, "127.0.0.1", async () => { try { for (const name of only ? [only] : ["laptop", "phone"]) await run(name); } catch (error) { check("the check ran to its end", false, error.message.split("\n")[0]); } console.log(outcomes.every(Boolean) ? "PASSED" : "FAILED", outcomes.filter(Boolean).length, "of", outcomes.length); process.exit(outcomes.every(Boolean) ? 0 : 1); });
