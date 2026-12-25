// Trials "suits" and "second": no house number and no "My location" in the saved picture and on paper (the rest of the page: names_shared_check.js).
//     node checks/site/trial_names_check.js <site folder> <page, such as trial/>
const { chromium } = require("playwright"), path = require("path"), { address, serve } = require("./serve.js"), [, , site, start = ""] = process.argv;
let failed = 0, count = 0; const check = (what, isGood, detail = "") => { count++; if (!isGood) failed++; console.log((isGood ? "ok      " : "FAILED  ") + what + (detail ? "  (" + String(detail).slice(0, 600) + ")" : "")); };
const place = (name, latitude, longitude, near) => ({ ...(near ? { near } : {}), identifierText: "", name, weight: 1, point: [Math.round(latitude * 1e7), Math.round(longitude * 1e7)] }), BAD = /941|872|My location/;
const PLACES = [place("My location", 51.5367, 9.9259), place("Mia, Musterstraße 941", 53.5527, 10.0079, { town: "Hamburg", street: "Musterstraße", number: "941" }), place("Probeweg 872b, Köln", 50.943, 6.9587, { town: "Köln" }), place("Utrecht", 52.0893, 5.1097), place("Leipzig", 51.3453, 12.3822)];
(async () => {
  const server = await serve(path.resolve(site)), browser = await chromium.launch();
  for (const [key, places] of [["suits", PLACES.slice(0, 3)], ["second", PLACES], ["second", [PLACES[1], PLACES[0], ...PLACES.slice(2)]]]) {
    const context = await browser.newContext({ viewport: { width: 1366, height: 800 }, acceptDownloads: true }), tab = await context.newPage(), errors = []; tab.on("pageerror", (error) => errors.push(error.message)); await context.route((url) => !address.includes(url.hostname), (route) => route.abort());
    await tab.addInitScript(() => { globalThis.written = []; const { fillText } = CanvasRenderingContext2D.prototype; CanvasRenderingContext2D.prototype.fillText = function (text, ...rest) { globalThis.written.push(String(text)); return fillText.call(this, text, ...rest); }; });
    await tab.goto(address + "privacy.html"); await tab.evaluate(([key, places]) => localStorage.setItem(key, JSON.stringify({ places, lists: [] })), [start === "trial/" ? "travel-times-trial-v1" : "travel-times-v1", places]); await tab.goto(address + start + "#trials=1&" + key + "=on");
    const settled = async () => { await tab.waitForFunction((number) => globalThis.germanyTravelTimes && germanyTravelTimes.isReady() && germanyTravelTimes.countedPlaces() === number && germanyTravelTimes.isComplete() && document.body.dataset.busy === "no", places.length, { timeout: 300000 }); await tab.waitForTimeout(1500); };
    await settled();
    if (key === "second") { const [lat, lng] = places[0].point.map((part) => part / 1e7); await tab.evaluate(([lat, lng]) => { const { map } = germanyTravelTimes, lngLat = { lng, lat }; map.fire("click", { lngLat, point: map.project(lngLat), originalEvent: new MouseEvent("click") }); }, [lat, lng]); await tab.waitForFunction(() => { const one = document.getElementById("secondButton"); return one && one.checkVisibility(); }, null, { timeout: 60000 }); }
    await tab.evaluate((id) => document.getElementById(id).click(), key + "Button"); await settled();
    await tab.evaluate(() => { globalThis.written = []; }); const waits = tab.waitForEvent("download", { timeout: 60000 }).catch(() => null); await tab.evaluate(() => document.getElementById("pictureButton").click()); const file = await waits, words = await tab.evaluate(() => [...new Set(globalThis.written)].join(" | "));
    check(key + ": the saved picture", file && words.length > 40 && !BAD.test(words), words);
    if (key === "second") await tab.evaluate(() => { const { map } = germanyTravelTimes, lngLat = { lng: 9.49, lat: 51.32 }; map.fire("click", { lngLat, point: map.project(lngLat), originalEvent: new MouseEvent("click") }); }); await settled();
    await tab.pdf({ format: "A4" }); const sheet = await tab.evaluate(() => { const one = document.getElementById("printSheet"); return { html: one.outerHTML, text: one.textContent.replace(/\s+/g, " ") }; }); check(key + ": the printed sheet", sheet.text.length > 100 && !BAD.test(sheet.html), sheet.text);
    check(key + ": no script errors", !errors.length, errors.join("; ")); await context.close();
  }
  console.log(failed ? "FAILED: " + failed + " of " + count : "ALL " + count + " PASSED"); await browser.close(); server.kill(); process.exitCode = failed ? 1 : 0;
})().catch((error) => { console.log("STOPPED: " + error.message.slice(0, 400)); process.exit(1); });
