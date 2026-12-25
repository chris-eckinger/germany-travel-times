// Trials "times" and "resultmaps" together: name, time and outline fit side by side, no row higher than with the time alone:   node checks/site/search_rows_check.js <site folder> <page> [picture folder]
const { chromium } = require("playwright"), path = require("path"), { address, serve } = require("./serve.js"), [, , site, start, pictures] = process.argv;
let failed = 0, count = 0; const check = (what, isGood, detail = "") => { count++; if (!isGood) failed++; console.log((isGood ? "ok      " : "FAILED  ") + what + (detail ? "  (" + detail + ")" : "")); };
(async () => {
  const server = await serve(path.resolve(site)), browser = await chromium.launch();
  for (const width of [320, 390, 1280]) {
    const heights = {};
    for (const trials of ["times=results", "times=results&resultmaps=on"]) {
      const context = await browser.newContext({ viewport: { width, height: width > 700 ? 800 : 700 }, deviceScaleFactor: 2, isMobile: width < 700, hasTouch: width < 700 }), tab = await context.newPage(), tap = (at) => (width < 700 ? tab.tap(at) : tab.click(at));
      tab.on("pageerror", (error) => check("no error on the page", false, error.message.slice(0, 160)));
      await tab.route(/^https?:\/\/(?!127|localhost)/, (route) => route.abort()); await tab.goto(address + start + "#trials=1&" + trials);
      await tab.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.map && germanyTravelTimes.isReady(), null, { timeout: 60000 }); await tab.waitForTimeout(1500);
      await tab.evaluate(() => { const { map } = germanyTravelTimes, lngLat = { lng: 13.3695, lat: 52.525 }; map.jumpTo({ center: lngLat, zoom: 9 }); map.fire("click", { lngLat, point: map.project(lngLat), originalEvent: new MouseEvent("click") }); });
      await tab.waitForFunction(() => !document.getElementById("selectionCard").hidden && !document.getElementById("addPlaceButton").disabled, null, { timeout: 30000 }); await tab.evaluate(() => document.getElementById("addPlaceButton").click());
      await tab.waitForFunction(() => germanyTravelTimes.countedPlaces() === 1 && germanyTravelTimes.isComplete(), null, { timeout: 120000 });
      for (const question of ["Neustadt", "Frankfurt"]) {
        await tap("#searchInput"); await tab.fill("#searchInput", question); await tab.waitForFunction(() => document.querySelectorAll(".resultRow").length > 1 && !document.querySelector(".searchMore"), null, { timeout: 30000 }); await tab.waitForTimeout(3000);
        const rows = await tab.evaluate(() => [...document.querySelectorAll(".resultRow")].map((row) => {
          const box = (at) => { const one = row.querySelector(at); if (!one) return null; const range = document.createRange(); range.selectNodeContents(one); const { left, right } = (one.tagName === "CANVAS" ? one : range).getBoundingClientRect(); return [Math.round(left), Math.round(right)]; };
          const button = row.querySelector(".searchResult"), label = button.querySelector("span:not(.resultTime)"); return { height: Math.round(row.getBoundingClientRect().height), right: row.getBoundingClientRect().right, name: label.textContent, time: button.querySelector(".resultTime").textContent, nameAt: (() => { const range = document.createRange(); range.selectNodeContents(label); const { left, right } = range.getBoundingClientRect(); return [left, right]; })(), timeAt: button.querySelector(".resultTime").getBoundingClientRect().left, picture: box("canvas"), nameBottom: label.getBoundingClientRect().bottom, timeTop: button.querySelector(".resultTime").getBoundingClientRect().top, detailRight: box("small")[1] }; }));
        const both = trials.includes("resultmaps"), say = width + " px, " + question + ", " + (both ? "time and outline" : "time alone");
        check(say + ": nothing over another", rows.every(({ nameAt, timeAt, picture, nameBottom, timeTop, detailRight }) => (nameAt[1] <= timeAt + 1 || nameBottom <= timeTop + 2) && detailRight <= timeAt + 1 && (!picture || picture[1] <= nameAt[0] + 1)) && rows.every((row) => row.right <= width), rows.length + " rows, heights " + rows.map((row) => row.height).join(" ") + "; " + rows.map((row) => row.time || "–").join(" | "));
        if (both) check(say + ": no row higher", rows.every((row, index) => row.height <= heights[question][index]), rows.map((row) => row.height).join(" ") + " against " + heights[question].join(" ")); else heights[question] = rows.map((row) => row.height);
        if (pictures && question === "Neustadt") await tab.screenshot({ path: path.join(pictures, "rows-" + width + (both ? "-both" : "-time") + ".png") });
      }
      await context.close();
    }
  }
  console.log(failed ? "FAILED: " + failed + " of " + count : "ALL " + count + " PASSED"); await browser.close(); server.kill(); process.exitCode = failed ? 1 : 0;
})().catch((error) => { console.log("STOPPED: " + error.message.slice(0, 400)); process.exit(1); });
