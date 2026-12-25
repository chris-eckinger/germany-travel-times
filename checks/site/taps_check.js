// Every tap on a phone opens the card of the tapped spot, right after a jump of the map too, and the trial "gaps" says it only where buses are missing:   node checks/site/taps_check.js <site folder> <page> [rounds]
const { chromium, devices } = require("playwright"), path = require("path"), { address, serve } = require("./serve.js"), [, , site, start, rounds = "3"] = process.argv;
let failed = 0, count = 0; const check = (what, isGood, detail = "") => { count++; if (!isGood) failed++; console.log((isGood ? "ok      " : "FAILED  ") + what + (detail ? "  (" + detail + ")" : "")); };
// [name, latitude, longitude, what the card says about missing buses]
const SPOTS = [["Delmenhorst station", 53.053, 8.630, ""], ["Delmenhorst 1.5 km", 53.0530, 8.6525, "sure"], ["Delmenhorst 2.6 km", 53.0350, 8.6060, "sure"], ["Koblenz", 50.356, 7.594, ""], ["Meppen station", 52.696, 7.298, ""], ["Meppen 2.5 km", 52.7050, 7.3340, "perhaps"], ["Nîmes 3 km, its buses are in since the rebuild of France", 43.8440, 4.3300, ""], ["Saumur 2 km", 47.2550, -0.0900, "sure"], ["Zaragoza", 41.650, -0.885, null], ["Helsinki", 60.185, 24.95, null]];
(async () => {
  const server = await serve(path.resolve(site)), browser = await chromium.launch();
  for (const phone of [true, false]) {
    const context = await browser.newContext(phone ? devices["Pixel 7"] : { viewport: { width: 1280, height: 800 } }), tab = await context.newPage(); tab.on("pageerror", (error) => check("no error on the page", false, error.message.slice(0, 160)));
    await tab.route(/^https?:\/\/(?!127|localhost)/, (route) => route.abort()); await tab.goto(address + start + "#trials=1&gaps=near"); await tab.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.map && germanyTravelTimes.isReady(), null, { timeout: 60000 }); await tab.waitForTimeout(3000);
    const missed = [], wrong = [];
    for (let round = 0; round < Number(rounds); round++) for (const [name, latitude, longitude, says] of SPOTS) {
      await tab.evaluate(([lat, lng]) => { const close = document.getElementById("selectionClose"); if (close && !document.getElementById("selectionCard").hidden) close.click(); germanyTravelTimes.map.jumpTo({ center: [lng, lat], zoom: 12.5 }); }, [latitude, longitude]);
      await tab.waitForTimeout(round === 0 ? 3000 : round === 1 ? 700 : 60);
      const at = await tab.evaluate(([lat, lng]) => { const box = germanyTravelTimes.map.getCanvas().getBoundingClientRect(), point = germanyTravelTimes.map.project([lng, lat]), x = box.x + point.x, y = box.y + point.y, top = document.elementFromPoint(x, y); return { x, y, on: top ? top.tagName + "#" + top.id + "." + top.className : "" }; }, [latitude, longitude]);
      if (phone) await tab.touchscreen.tap(at.x, at.y); else await tab.mouse.click(at.x, at.y);
      const isOpen = await tab.waitForFunction(() => !document.getElementById("selectionCard").hidden, null, { timeout: 6000 }).then(() => true, () => false);
      if (!isOpen) { missed.push(name + " in round " + (round + 1) + " on " + at.on); continue; }
      const words = await tab.evaluate(() => document.getElementById("selectionValues").innerText); const found = /may be missing/.test(words) ? "perhaps" : /are missing here|are missing on this map/.test(words) ? "sure" : "";
      if (says !== null && found !== says) wrong.push(name + ": " + words.replace(/\s+/g, " ").slice(0, 160));
    }
    // The spot lies where the card does not: on a phone the card can reach over the middle of the screen.
    // With the card left open, without and then with a place on the map: the card has to go over to the new spot.
    const stayed = []; let taps = 0;
    for (const withPlace of [false, true]) {
      if (withPlace) { await tab.evaluate(() => document.getElementById("addPlaceButton").click()); await tab.waitForFunction(() => germanyTravelTimes.countedPlaces() === 1 && germanyTravelTimes.isComplete(), null, { timeout: 120000 }); }
      for (let round = 0; round < Number(rounds); round++) for (const [name, latitude, longitude] of SPOTS) {
        const before = await tab.evaluate(() => (germanyTravelTimes.state.selection ? germanyTravelTimes.state.selection.tile : -1)); let at = null;
        for (const padding of [{ top: 0, bottom: 0 }, { top: 0, bottom: 420 }, { top: 420, bottom: 0 }]) {
          await tab.evaluate(([lat, lng, padding]) => germanyTravelTimes.map.jumpTo({ center: [lng, lat], zoom: 12.5, padding }), [latitude, longitude, padding]); await tab.waitForTimeout(round === 0 ? 2500 : 500);
          at = await tab.evaluate(([lat, lng]) => { const box = germanyTravelTimes.map.getCanvas().getBoundingClientRect(), point = germanyTravelTimes.map.project([lng, lat]), x = box.x + point.x, y = box.y + point.y, top = document.elementFromPoint(x, y); return { x, y, on: top ? top.tagName + "#" + top.id + "." + top.className : "" }; }, [latitude, longitude]);
          if (at.on.startsWith("CANVAS")) break;
        }
        if (phone) await tab.touchscreen.tap(at.x, at.y); else await tab.mouse.click(at.x, at.y); taps++;
        const isNew = await tab.waitForFunction((before) => germanyTravelTimes.state.selection && germanyTravelTimes.state.selection.tile !== before, before, { timeout: 6000 }).then(() => true, () => false); if (!isNew) stayed.push(name + (withPlace ? ", with a place" : "") + ", round " + (round + 1) + " on " + at.on);
      }
    }
    check((phone ? "phone" : "laptop") + ": with the card open every tap moves it", !stayed.length, stayed.join("; ") || taps + " taps");
    check((phone ? "phone" : "laptop") + ": every tap opens the card", !missed.length, missed.join("; ") || SPOTS.length * rounds + " taps"); check((phone ? "phone" : "laptop") + ": the words about missing buses", !wrong.length, wrong.slice(0, 4).join(" || "));
    await context.close();
  }
  console.log(failed ? "FAILED: " + failed + " of " + count : "ALL " + count + " PASSED"); await browser.close(); server.kill(); process.exitCode = failed ? 1 : 0;
})().catch((error) => { console.log("STOPPED: " + error.message.slice(0, 400)); process.exit(1); });
