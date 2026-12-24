// Nothing that others get names a house number or "My location": the saved picture (with the words the map itself draws), the printed sheet, "Copy as text":
//     node checks/site/names_shared_check.js <site folder> <page, such as trial/> [folder for pictures]
// Far out the picture has the rings with their names like the map, close up a plate with number and name.
const { chromium } = require("playwright"), path = require("path"), { address, serve } = require("./serve.js"), [, , site, start = "", pictures] = process.argv;
let failed = 0, count = 0; const check = (what, isGood, detail = "") => { count++; if (!isGood) failed++; console.log((isGood ? "ok      " : "FAILED  ") + what + (detail ? "  (" + String(detail).slice(0, 700) + ")" : "")); };
const place = (name, latitude, longitude) => ({ identifierText: "", name, weight: 1, point: [Math.round(latitude * 1e7), Math.round(longitude * 1e7)] });
const PLACES = [place("Mia, Musterstraße 941", 53.5527, 10.0079), place("Probeweg 872b, Köln", 50.943, 6.9587), place("My location", 51.5367, 9.9259)], BAD = /941|872|My location/;
(async () => {
  const server = await serve(path.resolve(site)), browser = await chromium.launch();
  for (const [size, options] of [["laptop", { viewport: { width: 1366, height: 800 } }], ["phone", { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }]]) for (const places of [PLACES, PLACES.slice(0, 1), PLACES.slice(2)]) {
    const name = size + ", " + places.length + " place" + (places.length > 1 ? "s" : " " + places[0].name.slice(0, 3)) + ": ", context = await browser.newContext({ ...options, acceptDownloads: true }), tab = await context.newPage(), errors = []; tab.on("pageerror", (error) => errors.push(error.message));
    await tab.addInitScript(() => { globalThis.written = []; const { fillText, drawImage } = CanvasRenderingContext2D.prototype;
      CanvasRenderingContext2D.prototype.fillText = function (text, ...rest) { globalThis.written.push(String(text)); return fillText.call(this, text, ...rest); };
      // The moment the map's own canvas is copied: which names does it show?
      CanvasRenderingContext2D.prototype.drawImage = function (from, ...rest) { const map = globalThis.germanyTravelTimes && germanyTravelTimes.map; if (map && from === map.getCanvas()) { const layers = ["place-dots", "front-names"].filter((layer) => map.getLayer(layer) && map.getLayoutProperty(layer, "visibility") !== "none"); globalThis.onMap = map.queryRenderedFeatures({ layers }).map((one) => one.layer.id + ": " + (one.properties.name || one.properties.text)); } return drawImage.call(this, from, ...rest); }; });
    await tab.goto(address + "privacy.html"); await tab.evaluate(([key, places]) => localStorage.setItem(key, JSON.stringify({ places, lists: [] })), [start === "trial/" ? "travel-times-trial-v1" : "travel-times-v1", places]); await tab.goto(address + start);
    const settled = async () => { await tab.waitForFunction((count) => globalThis.germanyTravelTimes && germanyTravelTimes.isReady() && germanyTravelTimes.countedPlaces() === count && germanyTravelTimes.isComplete() && document.body.dataset.busy === "no", places.length, { timeout: 300000 }); await tab.waitForTimeout(1500); };
    await settled();
    for (const [view, zoom] of [["far", size === "phone" ? 4.8 : 5.4], ["close", 11.5]]) {
      const middle = places.at(-1).point; await tab.evaluate(([zoom, centre]) => germanyTravelTimes.map.jumpTo({ zoom, center: centre }), [zoom, view === "far" ? [9.4, 51.8] : [middle[1] / 1e7, middle[0] / 1e7]]); await settled(); await tab.evaluate(() => { globalThis.written = []; globalThis.onMap = null; });
      const waits = tab.waitForEvent("download", { timeout: 60000 }).catch(() => null); await tab.evaluate(() => document.getElementById("pictureButton").click()); const file = await waits; if (file && pictures) await file.saveAs(path.join(pictures, `names-${size}-${places.length}${places[0].name[1]}-${view}.png`));
      const { written, onMap } = await tab.evaluate(() => ({ written: globalThis.written, onMap: globalThis.onMap })), rings = (onMap || []).filter((one) => one.startsWith("place-dots"));
      check(name + view + ": no number, no “My location” in the picture", file && onMap && !BAD.test(written.join(" ") + onMap.join(" ")), [...new Set(onMap || ["no picture"])].join(" | ") + " || " + written[0]);
      check(name + view + ": " + (view === "far" ? "every place has its ring" : "a plate with the name, no ring"), view === "far" ? new Set(rings).size === places.length && !written.includes("1") : !rings.length && written.length > 1);
      await tab.waitForTimeout(700); if (view === "far") check(name + "afterwards the map has the visitor's own names again", (await tab.evaluate(() => [...new Set(germanyTravelTimes.map.queryRenderedFeatures({ layers: ["place-dots"] }).map((one) => one.properties.name))].sort().join(" | "))) === places.map((one) => one.name).sort().join(" | "));
    }
    // A tapped spot, and the visitor's own place on the card.
    for (const [what, latitude, longitude] of [["a tapped spot", 51.32, 9.49], ["the own place on the card", places[0].point[0] / 1e7, places[0].point[1] / 1e7]]) {
      await tab.evaluate(([lat, lng]) => { const { map } = germanyTravelTimes, lngLat = { lng, lat }; map.jumpTo({ center: lngLat, zoom: 7 }); map.fire("click", { lngLat, point: map.project(lngLat), originalEvent: new MouseEvent("click") }); }, [latitude, longitude]); await tab.waitForFunction(() => !document.getElementById("selectionCard").hidden, null, { timeout: 30000 }); await settled(); await tab.waitForTimeout(1500);
      const text = await tab.evaluate(async () => { const button = document.getElementById("textButton"); if (button.hidden) return "-"; if (document.getElementById("textBox").hidden) button.click(); await new Promise((resolve) => setTimeout(resolve, 1500)); return document.getElementById("textToCopy").value; }); check(name + what + ": the copied text", !BAD.test(text), text.replace(/\n/g, " / "));
      await tab.evaluate(() => { globalThis.written = []; globalThis.onMap = null; }); const paper = await tab.pdf({ format: "A4" }), sheet = await tab.evaluate(() => ({ html: document.getElementById("printSheet").outerHTML, text: document.getElementById("printSheet").textContent, onMap: globalThis.onMap, written: globalThis.written.join(" ") }));
      check(name + what + ": the printed sheet", sheet.onMap && sheet.text.length > 100 && !BAD.test(sheet.html + sheet.onMap.join(" ") + sheet.written) && !sheet.onMap.some((one) => one.startsWith("place-dots")), sheet.text.replace(/\s+/g, " ").slice(0, 420)); if (pictures) require("fs").writeFileSync(path.join(pictures, `names-${size}-${places.length}${places[0].name[1]}.pdf`), paper);
    }
    check(name + "no error", !errors.length, errors.join(" / ")); await context.close();
  }
  console.log(failed ? "FAILED: " + failed + " of " + count : "ALL " + count + " PASSED"); await browser.close(); server.kill(); process.exitCode = failed ? 1 : 0;
})().catch((error) => { console.log("STOPPED: " + error.message.slice(0, 400)); process.exit(1); });
