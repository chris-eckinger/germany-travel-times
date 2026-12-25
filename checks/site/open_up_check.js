// Trial "How quickly a place opens up": presses the button and compares the residents counted from one tile in seven with a count over every tile near the place; also the usual range, the slider, and when nothing may be said.
//   node checks/site/open_up_check.js <served folder> [page in it] [folder for pictures] [only=praha,oslo] [phone]          needs 2 GB of free memory
const { chromium, devices } = require("playwright"), { serve, address } = require("./serve.js"), path = require("path");
const rest = process.argv.slice(3), only = (rest.find((one) => one.startsWith("only=")) || "").slice(5).split(",").filter(Boolean), isPhone = rest.includes("phone"), [page = "", pictures] = rest.filter((one) => !one.startsWith("only=") && one !== "phone");
const SCENES = {
  praha: { point: [500833000, 144357000], name: "Praha", inCountry: "Czechia", box: [48.6, 51.2, 12.3, 16.8] },
  brasov: { point: [456608000, 256135000], name: "Brașov", inCountry: "Romania", box: [44.3, 46.9, 23.5, 27.4] },
  oslo: { point: [599109000, 107531000], name: "Oslo", inCountry: "Norway", box: [58.6, 61.2, 8.4, 12.9] },
  york: { point: [539583000, -10933000], name: "York", inCountry: "Great Britain", box: [52.4, 55.3, -3.2, 0.5] },
  lille: { point: [506366000, 30706000], name: "Lille", inCountry: "France", box: [49.2, 51.9, 1.5, 5.1] },
  malmo: { point: [556093000, 130007000], name: "Malmö", inCountry: "Sweden", box: [54.9, 57.2, 11.2, 14.9] },
};
let failed = 0, checked = 0; const check = (what, isRight, more = "") => { checked++; if (!isRight) failed++; console.log((isRight ? "ok      " : "FAILED  ") + what + (more ? "  (" + more + ")" : "")); };
(async () => {
  const server = await serve(process.argv[2]), browser = await chromium.launch(), errors = [];
  for (const [key, { point, name, inCountry, box: [south, north, west, east] }] of Object.entries(SCENES)) {
    if (only.length && !only.includes(key)) continue;
    const context = await browser.newContext(isPhone ? devices["iPhone 13"] : { viewport: { width: 1366, height: 900 } }), tab = await context.newPage(); tab.on("pageerror", (error) => errors.push(String(error)));
    await context.route((url) => !address.includes(url.hostname), (route) => route.abort());
    await tab.addInitScript((own) => { for (const store of ["travel-times-trial-v1", "germany-travel-times-v1"]) localStorage.setItem(store, JSON.stringify({ places: [own], direction: "from", kindOfDay: "weekday" })); }, { identifierText: "", name, weight: 1, point });
    await tab.goto(address + page + "#trials=1&openup=on"); await tab.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady(), null, { timeout: 60000 });
    await tab.waitForFunction(() => { const button = document.getElementById("openUpButton"); return button && button.closest("#openUpRow:not([hidden])"); }, null, { timeout: 60000 });
    await tab.evaluate(() => document.getElementById("openUpButton").click()); const began = Date.now();
    const text = await (await tab.waitForFunction(() => { const said = document.getElementById("openUpText").textContent; return said.startsWith("Within") ? said : null; }, null, { timeout: 70000 })).jsonValue().catch(() => ""), seconds = Math.round((Date.now() - began) / 1000);
    if (!text) { check(key + ": counts to the end", false, await tab.evaluate(() => document.getElementById("openUpText").textContent)); await context.close(); continue; }
    check(key + ": names the place, the residents and the usual range", text.startsWith("Within 2 h of " + name + ": ") && /: about [\d.,]+( million)? people\./.test(text) && text.includes("half of all homes in " + inCountry + " it is"), text + " after " + seconds + " s");
    if (isPhone) { await tab.evaluate(() => document.getElementById("panelHeader").click()); await tab.waitForTimeout(700); await tab.evaluate(() => document.getElementById("openUpRow").scrollIntoView()); }
    if (pictures) await tab.locator("#openUpRow").screenshot({ path: path.join(pictures, "openup-" + key + (isPhone ? "-phone" : "") + ".png") });
    // Every tile of the towns' surroundings against the one in seven.
    if (!isPhone) {
      await tab.evaluate((view) => germanyTravelTimes.map.fitBounds([[view.west, view.south], [view.east, view.north]], { animate: false }), { south, north, west, east }); await tab.waitForTimeout(500); await tab.evaluate(() => germanyTravelTimes.map.jumpTo({ zoom: Math.max(8.4, germanyTravelTimes.map.getZoom()) }));
      await tab.waitForFunction(() => germanyTravelTimes.isComplete(), null, { timeout: 60000 }); await tab.waitForTimeout(1500);
      const [sampled, full] = await tab.evaluate(() => {
        const { regionMap } = germanyTravelTimes, limits = [60, 90, 120], sampled = limits.map(() => 0), full = limits.map(() => 0);
        for (const [region, held] of regionMap.chunks) { const list = ["a", "b", "c"].map((name) => held[name]); if (!list.every((chunk, at) => (chunk && chunk.values && chunk.geometry && chunk.geometry.population.length) || !regionMap.index.regions[region]["abc"[at]])) continue;
          list.forEach((chunk, at) => { if (!chunk) return; const { population, small } = chunk.geometry; population.forEach((own, tile) => limits.forEach((most, which) => { if (chunk.values[tile] <= most) { full[which] += own; if (!at) sampled[which] += own * (small[tile] ? 49 : 7); } })); }); }
        return [sampled, full];
      });
      const off = sampled.map((own, at) => Math.abs(own / full[at] - 1)); check(key + ": one tile in seven is within a fifth of every tile", full[2] > 0 && off[1] < 0.2 && off[2] < 0.2, "off by " + off.map((one) => Math.round(100 * one) + "%").join(", ") + " at 60, 90, 120 min; " + full.map(Math.round).join(", ") + " residents");
    }
    const moved = await tab.evaluate(() => { const slider = document.getElementById("openUpSlider"); slider.value = 240; slider.oninput(); return document.getElementById("openUpText").textContent; }); check(key + ": the slider goes to another moment", moved.startsWith("Within 4 h of " + name), moved);
    await context.close();
  }
  // Views the usual range was not counted for: the line alone. Two places: no button.
  if (!only.length || only.includes("praha")) for (const [what, places, more, direction] of [["Sunday", 1, "sunday", "from"], ["to the place", 1, "weekday", "to"], ["two places", 2, "weekday", "from"]]) {
    const context = await browser.newContext({ viewport: { width: 1366, height: 900 } }), tab = await context.newPage(); await context.route((url) => !address.includes(url.hostname), (route) => route.abort());
    await tab.addInitScript((kept) => { for (const store of ["travel-times-trial-v1", "germany-travel-times-v1"]) localStorage.setItem(store, JSON.stringify(kept)); }, { places: [SCENES.praha, SCENES.lille].slice(0, places).map(({ point, name }) => ({ identifierText: "", name, weight: 1, point })), direction, kindOfDay: more });
    await tab.goto(address + page + "#trials=1&openup=on"); await tab.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady() && germanyTravelTimes.isComplete(), null, { timeout: 90000 }); await tab.waitForTimeout(1500);
    if (places > 1) check(what + ": no button", await tab.evaluate(() => { const row = document.getElementById("openUpRow"); return !row || row.hidden; }));
    else {
      await tab.evaluate(() => document.getElementById("openUpButton").click()); await tab.waitForFunction(() => document.getElementById("openUpText").textContent.startsWith("Within"), null, { timeout: 90000 }).catch(() => {});
      const said = await tab.evaluate(() => [document.getElementById("openUpText").textContent, document.getElementById("openUpNote").textContent, document.querySelectorAll("#openUpPicture .usual").length]);
      check(what + ": the residents without a usual range", said[0].startsWith("Within 2 h ") && !said[0].includes("half of all homes") && !said[2] && said[1].includes("known only"), said[0] + " " + said[1]);
    }
    await context.close();
  }
  check("no error on the page", !errors.length, errors.slice(0, 2).join(" ")); await browser.close(); server.kill(); console.log(failed ? "FAILED: " + failed + " of " + checked : "ALL " + checked + " PASSED"); process.exit(failed ? 1 : 0);
})();
