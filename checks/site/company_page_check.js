// Browser check of the trial "company" (web/company.js): node checks/site/company_page_check.js <served folder> <page in it> <laptop|phone> <places, e.g. 5,12,49> [spot=<latitude>,<longitude>] [to] [out=<file.json>] [hubs=<most stations>]
// The places are the first of the longest list in lists.json. Prints the seconds from the press to the answer, and the sentence; out: what a recount needs (company_recount.py).
const fs = require("fs"), path = require("path"), { chromium } = require("playwright"), { serve, address } = require("./serve.js");
const [folder, page, size, counts, ...options] = process.argv.slice(2), option = (name) => (options.find((one) => one.startsWith(name + "=")) || "").slice(name.length + 1), spot = (option("spot") || "51.53672,9.92588").split(",").map(Number), root = path.join(folder, page), shots = process.env.SHOTS;
const storageKey = /storageKey: "([^"]+)"/.exec(fs.readFileSync(path.join(root, "settings.js"), "utf8"))[1], longest = JSON.parse(fs.readFileSync(path.join(root, "lists.json"))).lists.map((one) => one.places).sort((one, two) => two.length - one.length)[0];
const SIZES = { laptop: { viewport: { width: 1366, height: 800 } }, phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } }, SENTENCE = /^(There by 14|Way back from 18):00: (all \d+|none of \d+|\d+ of \d+) can travel at least half an hour with others\.( (One has|\d+ have) no trip (then|on the same day)\.)? The farther away, the more travel together\.$/;
let failures = 0; const check = (name, isRight, detail = "") => { if (!isRight) failures++; console.log((isRight ? "ok      " : "FAILED  ") + name + (detail === "" ? "" : "  (" + detail + ")")); };
(async () => {
  const server = await serve(path.resolve(folder)), browser = await chromium.launch(), kept = [];
  try { for (const count of counts.split(",").map(Number)) {
    const step = Math.max(1, Math.floor(longest.length / count)), chosen = longest.filter((one, at) => at % step === 0).slice(0, count);
    const context = await browser.newContext(SIZES[size]), tab = await context.newPage(), errors = []; tab.on("pageerror", (error) => errors.push(error.message)); tab.on("crash", () => errors.push("crashed"));
    await context.route((url) => url.hostname !== "localhost", (route) => route.abort()); if (option("hubs")) await context.route(/\/company\.js/, async (route) => { const found = await route.fetch(); route.fulfill({ response: found, body: (await found.text()).replace(/HUBS = \d+/, "HUBS = " + option("hubs")) }); });
    await tab.addInitScript(([key, places, direction]) => { if (location.protocol !== "about:" && !localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ places, direction })); }, [storageKey, chosen.map((one) => ({ identifierText: "", name: one.name, weight: 1, point: [Math.round(one.latitude * 1e7), Math.round(one.longitude * 1e7)] })), options.includes("to") ? "to" : "from"]);
    await tab.goto(address + page + "#trials=1&company=on"); await tab.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.drawn(), null, { timeout: 60000 }); if (await tab.isVisible("#trialStripClose")) await tab.click("#trialStripClose");
    const done = () => tab.waitForFunction((count) => germanyTravelTimes.isComplete() && germanyTravelTimes.countedPlaces() === count, count, { timeout: 400000, polling: 200 });
    await tab.evaluate(([latitude, longitude]) => germanyTravelTimes.map.jumpTo({ center: [longitude, latitude], zoom: 9 }), spot); await tab.waitForTimeout(800); await done();
    const at = await tab.evaluate(([latitude, longitude]) => { const place = germanyTravelTimes.map.project([longitude, latitude]), frame = germanyTravelTimes.map.getContainer().getBoundingClientRect(); return [frame.left + place.x, frame.top + place.y]; }, spot);
    if (size === "phone") await tab.touchscreen.tap(...at); else await tab.mouse.click(...at);
    await tab.waitForSelector("#companyButton", { state: "visible", timeout: 60000 }); await tab.waitForTimeout(1500);
    const began = Date.now(), said = new Set(); await tab.click("#companyButton");
    for (;;) { const text = await tab.textContent("#companyLine"); said.add(text); if (/half an hour|not be/.test(text)) break; if (Date.now() - began > 400000) { errors.push("no answer: " + text); break; } await tab.waitForTimeout(100); }
    const took = ((Date.now() - began) / 1000).toFixed(1), text = [...said].pop(), percents = [...said].map((one) => +(/(\d+)%/.exec(one) || [])[1]).filter((one) => one === one);
    check(`${size}, ${count} places: ${took} s`, SENTENCE.test(text) && !errors.length && percents.every((one, at) => !at || one >= percents[at - 1]), text + " | " + percents.length + " steps of the count" + (errors.length ? " | " + errors.slice(0, 2).join(" / ") : ""));
    const answer = await tab.evaluate(() => { const now = germanyTravelTimes.company(); return now && now.answer && { limit: now.limit, isTowards: now.isTowards, hubs: now.hubs.length, tile: germanyTravelTimes.state.selection.tile, id: germanyTravelTimes.tiles.idText(germanyTravelTimes.state.selection.tile), people: now.people.map(({ name, identifierText }, at) => ({ name, id: identifierText, seconds: now.answer.longest[at], leaves: -now.answer.own[at] })) }; }); kept.push(answer);
    if (shots) await tab.screenshot({ path: `${shots}/company-${size}-${count}.png` }); await context.close();
  } } finally { server.kill(); await browser.close(); }
  if (option("out")) fs.writeFileSync(option("out"), JSON.stringify(kept)); console.log(failures ? failures + " FAILED" : "all passed"); process.exit(failures ? 1 : 0);
})().catch((error) => { console.log("FAILED  " + error.message); process.exit(1); });
