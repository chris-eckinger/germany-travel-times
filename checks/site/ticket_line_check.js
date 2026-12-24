// Browser check of the trial "ticket" (web/ticketline.js): node checks/site/ticket_line_check.js <served folder> <page in it> [laptop|phone]
// The minutes in the line are compared with the difference of the page's own averages once the other ticket is chosen.
const { chromium } = require("playwright"), { address, serve } = require("./serve.js"), path = require("path"), [folder, page, ...options] = process.argv.slice(2), sizes = ["laptop", "phone"].filter((one) => !options.length || options.includes(one)), shots = process.env.SHOTS;
let failures = 0; const check = (name, isRight, detail = "") => { if (!isRight) failures++; console.log((isRight ? "ok      " : "FAILED  ") + name + (detail === "" ? "" : "  (" + detail + ")")); };
const minutesOf = (text) => { const found = /(?:(\d+) h )?(\d+)(?: min)?/.exec(text); return found ? 60 * Number(found[1] || 0) + Number(found[2]) : 0; };
const SPOTS = [["Darmstadt", 49.8729, 8.6310], ["Erfurt", 50.9770, 11.0330], ["München", 48.1402, 11.5600], ["Kyritz", 52.9440, 12.3970], ["Strasbourg", 48.5850, 7.7350], ["Praha", 50.0830, 14.4350]], ABROAD = ["Strasbourg", "Praha"];
(async () => {
  const server = await serve(path.resolve(folder)), browser = await chromium.launch();
  for (const size of sizes) {
    const isPhone = size === "phone", context = await browser.newContext(isPhone ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true } : { viewport: { width: 1366, height: 800 } }), tab = await context.newPage(), errors = []; tab.on("pageerror", (error) => errors.push(error.message));
    await tab.goto(address + page + "#trials=1&ticket=on"); await tab.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.drawn() && germanyTravelTimes.drawn().count > 0, null, { timeout: 60000 });
    const done = async () => { await tab.waitForTimeout(400); await tab.waitForFunction(() => germanyTravelTimes.regionMap.state.isDone && !germanyTravelTimes.regionMap.searchesLeft(), null, { timeout: 150000 }); };
    const press = (label) => tab.evaluate((label) => [...document.querySelectorAll(".segments button")].find((button) => button.textContent.includes(label)).click(), label);
    const tap = async ([, latitude, longitude]) => { await tab.evaluate(([latitude, longitude]) => { if (!document.querySelector("#selectionCard").hidden) document.querySelector("#selectionClose").click(); germanyTravelTimes.map.jumpTo({ center: [longitude, latitude], zoom: 11 }); }, [latitude, longitude]); await tab.waitForTimeout(700); const at = await tab.evaluate(([latitude, longitude]) => { const spot = germanyTravelTimes.map.project([longitude, latitude]), frame = germanyTravelTimes.map.getContainer().getBoundingClientRect(); return [frame.left + spot.x, frame.top + spot.y]; }, [latitude, longitude]); if (isPhone) await tab.touchscreen.tap(...at); else await tab.mouse.click(...at); };
    await tap(["Frankfurt", 50.1071, 8.6632]); await tab.click("#addPlaceButton"); await done();
    const found = [[], []];
    for (const [round, mode] of ["All connections", "D-Ticket only"].entries()) {
      if (round) { await press(mode); await done(); }
      for (const spot of SPOTS) {
        await tap(spot); await done(); const from = Date.now(); await tab.waitForFunction(() => { const line = document.querySelector("#ticketLine"); return line && !line.hidden && !/calculating|follows/.test(line.textContent) && line.textContent.trim(); }, null, { timeout: 60000 });
        found[round].push(await tab.evaluate(() => ({ time: document.querySelector(".mainTime").textContent, line: document.querySelector("#ticketLine").textContent, high: document.querySelector("#ticketLine").offsetHeight }))); found[round][found[round].length - 1].took = ((Date.now() - from) / 1000).toFixed(1);
        if (shots && spot[0] === "Erfurt") await tab.screenshot({ path: `${shots}/ticket-${size}-${round}.png` });
      }
    }
    SPOTS.forEach(([name], at) => { const [all, ticket] = [found[0][at], found[1][at]], longer = minutesOf(ticket.time) - minutesOf(all.time), said = (line) => minutesOf(line.replace(/.*?(?=\d)/, "") && (/\d.*/.exec(line) || ["0 min"])[0]);
      check(`${size}: ${name}: both lines say the difference of the two maps`, said(all.line) === longer && said(ticket.line) === longer && all.high < 24 && ticket.high < 24, `${all.time} / ${ticket.time} | ${all.line} | ${ticket.line} | ${all.took} s, ${ticket.took} s`);
      check(`${size}: ${name}: ${ABROAD.includes(name) ? "speaks of Germany only" : "speaks of the whole trip"}`, /German/.test(all.line) === ABROAD.includes(name) && /German/.test(ticket.line) === ABROAD.includes(name)); });
    await tab.evaluate(() => { document.querySelector("#placesClear").click(); }); await tab.waitForTimeout(800); await tap(["Paris", 48.8443, 2.3743]); await tab.click("#addPlaceButton"); await done(); await tap(["Lyon", 45.7605, 4.8600]); await done(); await tab.waitForTimeout(1500);
    check(`${size}: Paris to Lyon: nothing is said`, await tab.evaluate(() => document.querySelector("#ticketLine").hidden && !document.querySelector("#selectionCard").hidden));
    check(`${size}: no script errors`, !errors.length, errors.slice(0, 2).join(" / ")); await context.close();
  }
  server.kill(); console.log(failures ? failures + " FAILED" : "all passed"); process.exit(failures ? 1 : 0);
})().catch((error) => { console.log("FAILED  " + error.message); process.exit(1); });
