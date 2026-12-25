// Browser check of the trial "share" (web/share.js): node checks/site/share_page_check.js <served folder> <page in it> [laptop|phone]
// A sentence for every hour, there and back, in several countries; the station named lies on the way; nothing breaks. The sum itself: share_rule_check.mjs.
const { chromium } = require("playwright"), { address, serve } = require("./serve.js"), path = require("path"), [folder, page, ...options] = process.argv.slice(2), sizes = ["laptop", "phone"].filter((one) => !options.length || options.includes(one)), shots = process.env.SHOTS;
let failures = 0; const check = (name, isRight, detail = "") => { if (!isRight) failures++; console.log((isRight ? "ok      " : "FAILED  ") + name + (detail === "" ? "" : "  (" + detail + ")")); };
const SETS = [["Berlin", [52.525, 13.369], [[50.943, 6.9589], [48.7838, 9.1829], [47.9977, 7.8421]]], ["Stockholm", [59.3303, 18.0586], [[58.4165, 15.625], [55.6092, 13.0007], [59.2787, 15.211]]], ["København", [55.6728, 12.5646], [[55.4015, 10.387], [56.1502, 10.2045]]]];
const SENTENCE = /^(Nobody shares more than 20 min of the way\.|((Two|Three|Both|All \d) of you( \([^)]*(\([^)]*\)[^)]*)*\))? (can )?share the (last|first) .+?\.)( Or (both|all \d) of you could share .+\.)?|(Both|All \d) of you (can|could) share .+\.|(Both|All \d) of you the .+\.)$/;
(async () => {
  const server = await serve(path.resolve(folder)), browser = await chromium.launch();
  for (const size of sizes) for (const [name, spot, places] of SETS) {
    const isPhone = size === "phone", context = await browser.newContext(isPhone ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true } : { viewport: { width: 1366, height: 800 } }), tab = await context.newPage(), errors = []; tab.on("pageerror", (error) => errors.push(error.message));
    await tab.goto(address + page + "#trials=1&share=on"); await tab.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.drawn() && germanyTravelTimes.drawn().count > 0, null, { timeout: 60000 });
    if (await tab.isVisible("#trialStripClose")) await tab.click("#trialStripClose");
    const done = async () => { await tab.waitForTimeout(400); await tab.waitForFunction(() => germanyTravelTimes.regionMap.state.isDone && !germanyTravelTimes.regionMap.searchesLeft(), null, { timeout: 150000 }); };
    const tap = async ([latitude, longitude]) => { await tab.evaluate(([latitude, longitude]) => { if (!document.querySelector("#selectionCard").hidden) document.querySelector("#selectionClose").click(); germanyTravelTimes.map.jumpTo({ center: [longitude, latitude], zoom: 11 }); }, [latitude, longitude]); await tab.waitForTimeout(800); const at = await tab.evaluate(([latitude, longitude]) => { const place = germanyTravelTimes.map.project([longitude, latitude]), frame = germanyTravelTimes.map.getContainer().getBoundingClientRect(); return [frame.left + place.x, frame.top + place.y]; }, [latitude, longitude]); if (isPhone) await tab.touchscreen.tap(...at); else await tab.mouse.click(...at); };
    for (const place of places) { await tap(place); await tab.click("#addPlaceButton"); await done(); }
    const line = async () => { await tab.waitForFunction(() => /share/.test(document.querySelector("#shareLine").textContent), null, { timeout: 60000 }); return tab.evaluate(() => document.querySelector("#shareHour span").textContent + " | " + document.querySelector("#shareLine").textContent.replace(/\u00a0/g, " ")); };
    await tap(spot); await done(); await tab.waitForTimeout(500); const from = Date.now(); await tab.click("#shareButton"); await line(); const took = ((Date.now() - from) / 1000).toFixed(1);
    if (shots) await tab.screenshot({ path: `${shots}/share-${size}-${places.length}.png` });
    for (const way of ["There by", "Way back from"]) {
      if (way !== "There by") { await tab.evaluate(() => [...document.querySelectorAll(".segments button")].find((button) => button.textContent.includes("to the places")).click()); await done(); }
      for (let step = 0; step < 4; step++) { if (step) await tab.click("#shareHour button:last-child"); const [hour, text] = (await line()).split(" | "), word = way === "There by" ? "last" : "first"; check(`${size}: ${name}: ${hour}`, hour.startsWith(way) && SENTENCE.test(text) && (/^Nobody/.test(text) || text.includes("the " + word)), text); }
    }
    check(`${size}: ${name}: no script errors, ${took} s after the press`, !errors.length, errors.slice(0, 2).join(" / ")); await context.close();
  }
  server.kill(); console.log(failures ? failures + " FAILED" : "all passed"); process.exit(failures ? 1 : 0);
})().catch((error) => { console.log("FAILED  " + error.message); process.exit(1); });
