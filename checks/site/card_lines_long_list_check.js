// A long list (40 places on a laptop, 10 on a phone, which takes 12 at most: more than the page keeps trip by trip) with "More" open: the card says only what they can know, and nothing breaks.
//   node checks/site/card_lines_long_list_check.js <served folder> [page in it] [folder for pictures] [phone]          needs 3 GB of free memory
const { chromium, devices } = require("playwright"), { serve, address } = require("./serve.js"), path = require("path"), fs = require("fs");
const rest = process.argv.slice(3), isPhone = rest.includes("phone"), [page = "", pictures] = rest.filter((one) => one !== "phone");
let failed = 0, checked = 0; const check = (what, isRight, more = "") => { checked++; if (!isRight) failed++; console.log((isRight ? "ok      " : "FAILED  ") + what + (more ? "  (" + more + ")" : "")); };
(async () => {
  const server = await serve(process.argv[2]), browser = await chromium.launch(), errors = [], count = isPhone ? 10 : 40;
  const towns = JSON.parse(fs.readFileSync(path.join(process.argv[2], page, "listtowns.json"), "utf8")).cities; let north = 0, east = 0;
  const all = towns.names.map((name, at) => { north += towns.steps[2 * at]; east += towns.steps[2 * at + 1]; return [name, north / 1000, east / 1000]; }).filter(([, latitude, longitude]) => latitude > 48 && latitude < 55 && longitude > 6 && longitude < 18.5), places = all.filter((_, at) => at % Math.floor(all.length / count) === 0).slice(0, count);
  const context = await browser.newContext(isPhone ? devices["iPhone 13"] : { viewport: { width: 1366, height: 900 } }), tab = await context.newPage(); tab.on("pageerror", (error) => errors.push(String(error)));
  tab.on("console", (message) => { if (message.type() === "error" && !/Failed to load|net::/.test(message.text())) errors.push(message.text().slice(0, 200)); }); await context.route((url) => !address.includes(url.hostname), (route) => route.abort());
  await tab.addInitScript((kept) => { for (const store of ["travel-times-trial-v1", "germany-travel-times-v1"]) localStorage.setItem(store, JSON.stringify(kept)); }, { places: places.map(([name, ...point]) => ({ identifierText: "", name, weight: 1, point: point.map((one) => Math.round(one * 1e7)) })), direction: "to", kindOfDay: "weekday", filterMinutes: 360 });
  await tab.goto(address + page); await tab.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady(), null, { timeout: 60000 });
  const began = Date.now(), isThere = await tab.waitForFunction((wanted) => germanyTravelTimes.countedPlaces() === wanted && germanyTravelTimes.isComplete(), count, { timeout: 400000, polling: 1000 }).then(() => true, () => false);
  check("all " + count + " places are calculated", isThere, Math.round((Date.now() - began) / 1000) + " s");
  const seen = new Set();
  for (const [name, latitude, longitude] of [["Göttingen", 51.5367, 9.9266], ["Jihlava", 49.3961, 15.5906]]) {
    await tab.evaluate(() => { const close = document.getElementById("selectionClose"); if (close) close.click(); });
    await tab.evaluate(([north, east]) => germanyTravelTimes.map.jumpTo({ center: [east, north], zoom: 8 }), [latitude, longitude]); await tab.waitForTimeout(800);
    await tab.waitForFunction(() => germanyTravelTimes.isComplete(), null, { timeout: 90000, polling: 500 }).catch(() => {});
    const spot = await tab.evaluate(([north, east]) => { const at = germanyTravelTimes.map.project([east, north]), box = germanyTravelTimes.map.getContainer().getBoundingClientRect(); return [at.x + box.x, at.y + box.y]; }, [latitude, longitude]);
    if (isPhone) await tab.touchscreen.tap(...spot); else await tab.mouse.click(...spot); const tapped = Date.now(); await tab.waitForFunction(() => { const text = document.getElementById("selectionValues").innerText; return text && !text.includes("calculating") && !document.getElementById("selectionValues").classList.contains("isAbout"); }, null, { timeout: 120000, polling: 500 }).catch(() => {}); const waited = Math.round((Date.now() - tapped) / 1000); await tab.waitForTimeout(3000);
    await tab.evaluate(() => { const more = document.getElementById("moreButton"); if (!more.hidden && more.textContent === "More") more.click(); }); await tab.waitForTimeout(1500);
    const card = await tab.evaluate(() => ({ isExact: !document.getElementById("selectionValues").classList.contains("isAbout"), more: document.getElementById("moreButton").textContent, text: document.getElementById("selectionCard").innerText, buttons: ["spentButton", "withoutButton", "shareButton", "endButton", "togetherLine"].filter((one) => document.getElementById(one) && document.getElementById(one).checkVisibility()), lines: ["dayOutLine", "slowLine"].filter((one) => document.querySelector("." + one)) }));
    if (pictures) await tab.screenshot({ path: path.join(pictures, "long-list-" + name + (isPhone ? "-phone" : "") + ".png") });
    check(name + ": the card has a time and no button that cannot answer", card.isExact && card.more === "Less" && /\d+ (h|min)/.test(card.text) && !card.buttons.length && !card.lines.length && !seen.has(card.text) && !/NaN|undefined|Infinity/.test(card.text), waited + " s: " + JSON.stringify(card).slice(0, 400)); seen.add(card.text);
  }
  check("no error on the page", !errors.length, errors.slice(0, 2).join(" ")); await browser.close(); server.kill(); console.log(failed ? "FAILED: " + failed + " of " + checked : "ALL " + checked + " PASSED"); process.exit(failed ? 1 : 0);
})();
