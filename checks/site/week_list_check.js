// Browser check of the trial "weeklist" (web/listweek.js): node checks/site/week_list_check.js <served folder> <page in it> [laptop|phone] [list=esn-germany] [spots=10] [days=friday,saturday,sunday] [trip=longest]
// list=abroad: eight places in six countries with different weights, "to the places".
// The box of a long list says for another day what the map itself says once that day is chosen: hour by hour and as the average.
const { chromium } = require("playwright"), { address, serve } = require("./serve.js"), path = require("path");
const [folder, page, ...options] = process.argv.slice(2), sizes = ["laptop", "phone"].filter((one) => !options.some((option) => ["laptop", "phone"].includes(option)) || options.includes(one)), said = (name, usual) => (options.find((one) => one.startsWith(name + "=")) || "=" + usual).split("=")[1], shots = process.env.SHOTS;
const list = said("list", "esn-germany"), across = said("trip", ""), days = said("days", "friday,saturday,sunday").split(",");
const SPOTS = [["Fulda", 50.5547, 9.684], ["Potsdam", 52.391, 13.067], ["Winterberg", 51.195, 8.534], ["Husum", 54.476, 9.055], ["Uckermark", 53.2, 13.7], ["Hamburg", 53.553, 10.006], ["Konstanz", 47.659, 9.177], ["Rhoen", 50.45, 10.0], ["Prague", 50.083, 14.435], ["Emden", 53.369, 7.195]].slice(0, Number(said("spots", 10)));
const ABROAD = [["Utrecht", 52.0893, 5.1097, 1], ["Antwerpen", 51.2172, 4.4214, 2], ["Praha", 50.0833, 14.4357, 0.5], ["Aarhus", 56.1503, 10.2045, 1], ["Lyon", 45.7606, 4.8594, 3], ["Odense", 55.4018, 10.3862, 1], ["Dijon", 47.3233, 5.0272, 1], ["Köln", 50.943, 6.9587, 1]];
let failures = 0; const check = (name, isRight, detail = "") => { if (!isRight) failures++; console.log((isRight ? "ok      " : "FAILED  ") + name + (detail === "" ? "" : "  (" + detail + ")")); };
(async () => {
  const server = await serve(path.resolve(folder)), browser = await chromium.launch();
  for (const size of sizes) {
    const context = await browser.newContext(size === "phone" ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36" } : { viewport: { width: 1366, height: 800 } }), tab = await context.newPage(), errors = [];
    tab.on("pageerror", (error) => errors.push(error.message)); let bytes = 0; tab.on("requestfinished", async (request) => { try { bytes += (await request.sizes()).responseBodySize; } catch (error) { /* a worker that has gone */ } });
    if (list === "abroad") { await tab.goto(address + page + "../nothing-here").catch(() => {}); await tab.evaluate((places) => localStorage.setItem("travel-times-trial-v1", JSON.stringify({ places, direction: "to", kindOfDay: "weekday" })), ABROAD.map(([name, latitude, longitude, weight]) => ({ name, weight, point: [Math.round(latitude * 1e7), Math.round(longitude * 1e7)] }))); }
    await tab.goto(address + page + "#trials=1&weeklist=on" + (list === "abroad" ? "" : "&list=" + list) + (across ? "&trip=" + across : ""));
    await tab.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady() && germanyTravelTimes.countedPlaces() > 5, null, { timeout: 200000 });
    await tab.evaluate(() => { const close = document.getElementById("trialStripClose"); if (close) close.click(); });
    const done = async () => { await tab.waitForTimeout(400); await tab.waitForFunction(() => germanyTravelTimes.regionMap.state.isDone && !germanyTravelTimes.regionMap.searchesLeft() && !germanyTravelTimes.regionMap.describeList(), null, { timeout: 400000 }); };
    await done(); console.log(size + ": " + await tab.evaluate(() => germanyTravelTimes.countedPlaces()) + " places, " + (bytes / 1e6).toFixed(1) + " MB");
    const choose = (latitude, longitude) => tab.evaluate(async ([latitude, longitude]) => { const close = document.querySelector("#selectionClose"); if (!document.querySelector("#selectionCard").hidden) close.click(); germanyTravelTimes.map.jumpTo({ center: [longitude, latitude], zoom: 9 }); }, [latitude, longitude]);
    const tap = async ([, latitude, longitude]) => { await choose(latitude, longitude); await tab.waitForTimeout(500); await done(); const at = await tab.evaluate(([latitude, longitude]) => { const { x, y } = germanyTravelTimes.map.project([longitude, latitude]), box = germanyTravelTimes.map.getCanvas().getBoundingClientRect(); return [box.x + x, box.y + y]; }, [latitude, longitude]); const from = Date.now(); if (size === "phone") await tab.touchscreen.tap(...at); else await tab.mouse.click(...at); await tab.waitForFunction(() => { const more = document.querySelector("#moreButton"); return more && more.checkVisibility(); }, null, { timeout: 20000 }).catch(() => {}); await tab.evaluate(() => { const more = document.querySelector("#moreButton"); if (more.textContent === "More") more.click(); }); return from; };
    const rows = () => tab.evaluate(() => (document.querySelector("#weekBox") && !document.querySelector("#weekBox").hidden ? [...document.querySelectorAll("#weekBox .weekRow")].map((row) => ({ isHere: !row.classList.contains("isComing"), isNow: row.classList.contains("isNow"), time: row.querySelector(".weekTime").lastChild.textContent, titles: [...row.querySelectorAll("[data-hour]")].map((field) => field.title) })) : []));
    const cardTime = () => tab.evaluate(() => document.querySelector("#selectionValues").innerText.replace(/\s+/g, " ").slice(0, 60));
    const stories = [], waits = [], before = bytes;
    for (const spot of SPOTS) {
      const from = await tap(spot), seen = {}; let all = [];
      for (;;) { all = await rows(); all.forEach((row, at) => { if (row.isHere && !seen[at]) seen[at] = (Date.now() - from) / 1000; }); if ((all.length === 4 && all.every((row) => row.isHere)) || Date.now() - from > 150000) break; await tab.waitForTimeout(100); }
      const isWhole = all.length === 4 && all.every((row) => row.isHere); check(`${size}: ${spot[0]}: four rows`, isWhole, "seconds after the tap " + Object.values(seen).map((one) => one.toFixed(1)).join(", ") + "; " + all.map((row) => row.time.split(": ").pop()).join(", ") + "; card: " + await cardTime());
      if (isWhole) { stories.push({ spot, all }); waits.push(Math.max(...Object.values(seen))); } if (shots) await tab.screenshot({ path: `${shots}/weeklist-${size}-${spot[0]}.png` });
    }
    waits.sort((one, other) => one - other); console.log(`${size}: all four days, seconds after the tap: median ${(waits[waits.length >> 1] || 0).toFixed(1)}, longest ${(waits[waits.length - 1] || 0).toFixed(1)}; loaded meanwhile ${((bytes - before) / 1e6).toFixed(1)} MB; ` + await tab.evaluate(() => JSON.stringify(germanyTravelTimes.regionMap.listWeek.times.slice(0, 6))));
    for (const [at, kind] of ["weekday", "friday", "saturday", "sunday"].entries()) {
      if (at && !days.includes(kind)) continue;
      if (at) { await tab.evaluate((kind) => { const label = { friday: "Friday", saturday: "Saturday", sunday: "Sunday" }[kind]; [...document.querySelectorAll(".segments button")].find((button) => button.textContent === label).click(); }, kind); await done(); }
      let hours = 0, other = 0, count = 0; const wrong = [];
      for (const { spot, all } of at ? stories : stories.slice(0, 3)) {
        await tap(spot); await tab.waitForFunction((at) => { const row = document.querySelectorAll("#weekBox .weekRow")[at]; return row && row.classList.contains("isNow") && !row.classList.contains("isComing"); }, at, { timeout: 200000 }); const now = (await rows())[at]; count++;
        now.titles.forEach((title, hour) => { hours++; if (title !== all[at].titles[hour] || !title) { other++; if (wrong.length < 4) wrong.push(spot[0] + ": " + title + " / " + all[at].titles[hour]); } }); if (now.time !== all[at].time) wrong.push(spot[0] + ": average " + now.time + " / " + all[at].time);
      }
      check(`${size}: ${kind}: the row is what the map says on that day`, !wrong.length, `${count} spots, ${hours} hours, ${other} different ${wrong.join("; ")}`);
    }
    check(`${size}: no script errors`, !errors.length, errors.slice(0, 2).join(" / ")); await context.close();
  }
  server.kill(); console.log(failures ? failures + " FAILED" : "all passed"); process.exit(failures ? 1 : 0);
})().catch((error) => { console.log("FAILED  " + error.message); process.exit(1); });
