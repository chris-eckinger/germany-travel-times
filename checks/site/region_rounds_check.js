// Two faults of the page by regions that only show now and then, provoked on purpose:
// 1. 16 places, zoomed out and in for several rounds: no tile may turn into "no connection", and at the end every view must be the picture that a
//    freshly opened page draws of it.
// 2. A place chosen as early as possible after opening, in an empty browser, 8 times: the page must always finish.
//     node checks/site/region_rounds_check.js <served folder> <page in it, "" for root> [laptop|phone] [rounds=6] [tries=8]      (rounds=0: only the second)
const fs = require("fs"), path = require("path"), playwright = require("playwright"), { serve, address } = require("./serve.js");
const pageFile = (folder, name) => { let list = []; try { list = JSON.parse(fs.readFileSync(path.join(folder, "files.json"), "utf8")); } catch (error) { /* names without a mark */ } const [stem, ending] = name.split("."), marked = list.find((one) => new RegExp(`^${stem}-[0-9a-f]{10}\\.${ending}$`).test(one)); return path.join(folder, marked || name); };      // published files carry a mark in their names
const [folder, inFolder = "", ...options] = process.argv.slice(2), given = (name, usual) => Number((options.find((one) => one.startsWith(name + "=")) || "=" + usual).split("=")[1]);
if (!folder) { console.log("The folder of the site is missing"); process.exit(2); }
const sizes = ["laptop", "phone"].filter((size) => options.includes(size)), began = Date.now(), sleep = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds)); let failed = 0, count = 0;
const check = (name, passed, detail = "") => { count++; if (!passed) failed++; console.log(`${String(Math.round((Date.now() - began) / 1000)).padStart(4)} s ${passed ? "ok     " : "FAILED "} ${name}${detail ? "  (" + detail + ")" : ""}`); };
const storageKey = /storageKey: "([^"]+)"/.exec(fs.readFileSync(pageFile(path.join(folder, inFolder), "settings.js"), "utf8"))[1];
const VIEWS = [["Germany", [51.0, 10.4], 5.6], ["Upper Franconia", [50.0, 11.5], 8.5], ["Erfurt", [50.98, 11.03], 8.5], ["Germany", [51.0, 10.4], 5.6], ["Erfurt, close", [50.98, 11.03], 10.5], ["Europe", [50.0, 9.0], 4.2]];
(async () => {
  const server = await serve(path.resolve(folder)), site = address + (fs.existsSync(path.join(folder, inFolder, "index.html")) ? inFolder : ""), browser = await playwright.chromium.launch(), list = JSON.parse(fs.readFileSync(path.join(folder, inFolder, "lists.json"))).lists[0].places.slice(0, 16);
  const contextOf = (size) => browser.newContext(size === "phone" ? { ...playwright.devices["iPhone 13"], defaultBrowserType: undefined } : { viewport: { width: 1366, height: 800 } });
  const until = async (page, work, seconds, value) => { const from = Date.now(); while (Date.now() - from < 1000 * seconds) { if (await page.evaluate(work, value).catch(() => false)) return (Date.now() - from) / 1000; await sleep(50); } return null; };
  const done = async (page, seconds) => { await sleep(200); const took = await until(page, () => germanyTravelTimes.isComplete(), seconds); await sleep(400); return took; };
  const goTo = (page, [, point, zoom], quickly) => page.evaluate(([[latitude, longitude], zoom, quickly]) => { const to = { center: [longitude, latitude], zoom }; if (quickly) germanyTravelTimes.map.jumpTo(to); else germanyTravelTimes.map.easeTo({ ...to, duration: 700 }); }, [point, zoom, quickly]);
  // The canvas is looked at on a grid of points of the view: "n" no connection, "c" a colour, "-" nothing or grey.
  const look = (page) => page.evaluate(() => {
    const { map, mapView, regionMap } = germanyTravelTimes, canvas = mapView.hexagonCanvas, box = regionMap.drawn().box, area = map.getContainer(), height = (degrees) => Math.log(Math.tan(Math.PI / 4 + degrees * Math.PI / 360)), pixels = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data; let text = "";
    for (let down = 0.5; down < 40; down++) for (let across = 0.5; across < 60; across++) {
      const { lng, lat } = map.unproject([across / 60 * area.clientWidth, down / 40 * area.clientHeight]), x = Math.floor((lng - box.west) / (box.east - box.west) * canvas.width), y = Math.floor((height(box.north) - height(lat)) / (height(box.north) - height(box.south)) * canvas.height), at = 4 * (y * canvas.width + x), [red, green, blue, alpha] = pixels.subarray(at, at + 4);
      text += x < 0 || y < 0 || x >= canvas.width || y >= canvas.height || !alpha ? "-" : Math.abs(red - 0x8a) + Math.abs(green - 0x6d) + Math.abs(blue - 0x5b) < 6 ? "n" : Math.max(red, green, blue) - Math.min(red, green, blue) > 12 ? "c" : "-";
    }
    return text;
  });
  for (const size of sizes.length ? sizes : ["laptop", "phone"]) {
    const context = await contextOf(size), errors = []; let page = await context.newPage(); page.on("pageerror", (error) => errors.push(error.message)); const open = async () => { await page.goto("about:blank"); await page.goto(site); return until(page, () => germanyTravelTimes.isReady(), 60); };
    await open(); for (const place of list) { await goTo(page, ["", [place.latitude, place.longitude], 9], true); await until(page, (place) => germanyTravelTimes.tileAtPoint(place.latitude, place.longitude) >= 0, 30, place); place.identifierText = await page.evaluate((place) => germanyTravelTimes.tiles.idText(germanyTravelTimes.tileAtPoint(place.latitude, place.longitude)), place); }
    const places = list.map((place) => ({ identifierText: place.identifierText, name: place.name, weight: 1 })); await page.goto("about:blank"); await page.goto(site + "legal-notice.html").catch(() => {}); await page.evaluate(({ places, key }) => localStorage.setItem(key, JSON.stringify({ places })), { places, key: storageKey }); await open();
    const isIn = await page.evaluate(() => germanyTravelTimes.state.places.length), first = await done(page, 200); check(`${size}: 16 places are worked out`, first !== null && isIn === 16, `${isIn} places, ${first === null ? "not finished" : first.toFixed(1) + " s"}`);
    if (given("rounds", 6)) {
    const seen = new Map(), late = [];
    for (let round = 0; round < given("rounds", 6); round++) for (const [number, view] of VIEWS.entries()) {
      await goTo(page, view, round % 2 === 1); if (round % 3 === 2) { await sleep(150); await goTo(page, VIEWS[(number + 1) % VIEWS.length], false); await sleep(250); await goTo(page, view, true); } else if (round % 2 === 0) await sleep(800);
      if (await done(page, 60) === null) late.push(`${view[0]}, round ${round + 1}`); if (!seen.has(view[0])) seen.set(view[0], []); seen.get(view[0]).push({ round: round + 1, text: await look(page) });
    }
    check(`${size}: every view is finished`, !late.length, late.slice(0, 4).join(", "));
    for (const view of VIEWS.filter((view, number) => VIEWS.findIndex((one) => one[0] === view[0]) === number)) {
      await open(); await goTo(page, view, true); await done(page, 200); await sleep(500); const fresh = await look(page), wrong = [];
      for (const { round, text } of seen.get(view[0])) { let lost = 0, other = 0; for (let at = 0; at < fresh.length; at++) if (text[at] !== fresh[at]) { other++; if (text[at] === "n" && fresh[at] === "c") lost++; } if (lost > 2 || other > 12) wrong.push(`round ${round}: ${lost} of ${fresh.length} points without a connection that have one, ${other} different in all`); }
      check(`${size}: ${view[0]} looks after every round as on a fresh page`, !wrong.length, wrong.slice(0, 4).join("; ") || `${[...fresh].filter((one) => one === "c").length} points coloured, ${[...fresh].filter((one) => one === "n").length} without a connection`);
    }
    }
    await context.close();
    // --- chosen as early as possible
    const ends = [], tries = given("tries", 8);
    for (let number = 0; number < tries; number++) {
      const own = await contextOf(size), page = await own.newPage(), from = Date.now(); page.on("pageerror", (error) => errors.push(error.message));
      await page.route((url) => url.hostname === "photon.komoot.io", (route) => route.fulfill({ status: 200, contentType: "application/json", body: '{"type":"FeatureCollection","features":[]}' })); await page.goto(site + (number % 2 ? "#list=esn-east" : ""), { waitUntil: "commit" });      // by turns a place put in by hand and a linked list
      if (number % 2 === 0) { await until(page, () => globalThis.germanyTravelTimes && document.getElementById("searchInput") && !document.getElementById("searchInput").disabled, 20); if (size === "phone") await page.evaluate(() => { if (document.getElementById("panel").classList.contains("collapsed")) document.getElementById("panelHeader").click(); }); await page.fill("#searchInput", "Berlin Hauptbahnhof"); await until(page, () => { const button = document.querySelector("#searchResults .addResult"); if (button) button.click(); return Boolean(button); }, 30); }
      const chosen = (Date.now() - from) / 1000, isIn = await until(page, () => germanyTravelTimes.state.places.length > 0, 30), took = await until(page, () => germanyTravelTimes.isComplete() && germanyTravelTimes.countedPlaces() > 0 && germanyTravelTimes.countedPlaces() === germanyTravelTimes.state.places.length && !/Working out/.test(document.getElementById("statusLine").innerText), 90), status = await page.evaluate(() => document.getElementById("statusLine").innerText);
      ends.push({ chosen, all: took === null || isIn === null ? null : (Date.now() - from) / 1000, status }); await own.close();
    }
    check(`${size}: chosen at once after opening, the page always finishes`, ends.every((one) => one.all !== null), ends.map((one) => (one.all === null ? `stays at "${one.status}"` : `chosen after ${one.chosen.toFixed(1)}, done after ${one.all.toFixed(1)} s`)).join("; ")); check(`${size}: no script errors`, !errors.length, errors.slice(0, 2).join("; "));
  }
  console.log(failed ? `\nFAILED: ${failed} of ${count}` : `\nAll ${count} fine`); await browser.close(); server.kill(); process.exit(failed ? 1 : 0);
})().catch((error) => { console.error(error); process.exit(1); });
