// Browser check of the trial "week" (web/week.js, web/aside.js): node checks/site/week_check.js <served folder> <page in it> [laptop|phone]
// The rows of the other days are compared with the page's own values after a change to that day, hour by hour.
const { chromium } = require("playwright"), { address, serve } = require("./serve.js"), path = require("path");
const [folder, page, ...options] = process.argv.slice(2), sizes = ["laptop", "phone"].filter((one) => !options.length || options.includes(one)), shots = process.env.SHOTS;
let failures = 0; const check = (name, isRight, detail = "") => { if (!isRight) failures++; console.log((isRight ? "ok      " : "FAILED  ") + name + (detail === "" ? "" : "  (" + detail + ")")); };
const SPOTS = [["Coswig", 51.1290, 13.5790], ["Village near Kyritz", 52.944, 12.397], ["Hamburg", 53.553, 10.006]];
(async () => {
  const server = await serve(path.resolve(folder)), browser = await chromium.launch();
  for (const size of sizes) {
    const isPhone = size === "phone", context = await browser.newContext(isPhone ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true } : { viewport: { width: 1366, height: 800 } }), tab = await context.newPage(), errors = [];
    tab.on("pageerror", (error) => errors.push(error.message)); let bytes = 0; tab.on("requestfinished", async (request) => { try { bytes += (await request.sizes()).responseBodySize; } catch (error) { /* a worker that has gone */ } });
    await tab.goto(address + page + "#trials=1&week=on"); await tab.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.drawn() && germanyTravelTimes.drawn().count > 0, null, { timeout: 60000 });
    const app = (work, value) => tab.evaluate(work, value), done = () => tab.waitForFunction(() => germanyTravelTimes.regionMap.state.isDone && !germanyTravelTimes.regionMap.searchesLeft(), null, { timeout: 120000 });
    const tap = async ([, latitude, longitude], zoom = 11) => { await tab.evaluate(() => { if (!document.querySelector("#selectionCard").hidden) document.querySelector("#selectionClose").click(); }); await app(([latitude, longitude, zoom]) => germanyTravelTimes.map.jumpTo({ center: [longitude, latitude], zoom }), [latitude, longitude, zoom]); await tab.waitForTimeout(700); const at = await app(([latitude, longitude]) => { const spot = germanyTravelTimes.map.project([longitude, latitude]), frame = germanyTravelTimes.map.getContainer().getBoundingClientRect(); return [frame.left + spot.x, frame.top + spot.y]; }, [latitude, longitude]); if (isPhone) await tab.touchscreen.tap(...at); else await tab.mouse.click(...at); };
    const rows = () => app(() => [...document.querySelectorAll("#weekBox .weekRow")].map((row) => ({ isHere: !row.classList.contains("isComing"), time: row.querySelector(".weekTime").lastChild.textContent, titles: [...row.querySelectorAll("[data-hour]")].map((field) => field.title) })));
    await tap(["Dresden", 51.0403, 13.7320]); await tab.click("#addPlaceButton"); await tab.click("#selectionClose").catch(() => {});
    await done(); const before = bytes, began = Date.now(), stories = [];
    for (const spot of SPOTS) {
      const from = Date.now(); await tap(spot); await tab.waitForSelector("#weekBox:not([hidden])", { timeout: 30000 }); const heightFirst = await app(() => document.querySelector("#weekBox").offsetHeight), seen = {};
      for (;;) { const now = await rows(); now.forEach((row, at) => { if (row.isHere && !seen[at]) seen[at] = ((Date.now() - from) / 1000).toFixed(1); }); if (now.every((row) => row.isHere) || Date.now() - from > 120000) break; await tab.waitForTimeout(100); }
      const all = await rows(); check(`${size}: ${spot[0]}: four rows`, all.length === 4 && all.every((row) => row.isHere), "seconds after the tap " + Object.values(seen).join(", ") + "; " + all.map((row) => row.time.split(": ").pop()).join(", "));
      check(`${size}: ${spot[0]}: nothing moves`, heightFirst === await app(() => document.querySelector("#weekBox").offsetHeight)); stories.push({ spot, all });
      if (shots) await tab.screenshot({ path: `${shots}/week-${size}-${spot[0].replace(/\W+/g, "-")}.png` });
    }
    console.log(size + ": loaded for the other days " + ((bytes - before) / 1e6).toFixed(1) + " MB; searches " + await app(() => JSON.stringify(germanyTravelTimes.regionMap.asideTimes.map(({ key, seconds }) => key.split("|")[2] + " " + seconds.toFixed(1)))));
    for (const [at, kind] of ["weekday", "friday", "saturday", "sunday"].entries()) {
      if (at) { await app((kind) => { const label = { friday: "Friday", saturday: "Saturday", sunday: "Sunday" }[kind]; [...document.querySelectorAll(".segments button")].find((button) => button.textContent === label).click(); }, kind); await tab.waitForTimeout(300); }
      let worst = 0, count = 0;
      for (const { spot, all } of stories) {
        await tap(spot); await tab.waitForFunction((at) => { const row = document.querySelectorAll("#weekBox .weekRow")[at]; return row && row.classList.contains("isNow") && !row.classList.contains("isComing"); }, at, { timeout: 120000 }); await done();
        const now = (await rows())[at]; now.titles.forEach((title, hour) => { count++; if (title !== all[at].titles[hour] || !title) worst++; });
      }
      check(`${size}: ${kind}: the row is what the map says on that day`, worst === 0, `${count} hours, ${worst} different`);
    }
    check(`${size}: no script errors`, !errors.length, errors.slice(0, 2).join(" / ")); await context.close();
  }
  server.kill(); console.log(failures ? failures + " FAILED" : "all passed"); process.exit(failures ? 1 : 0);
})().catch((error) => { console.log("FAILED  " + error.message); process.exit(1); });
