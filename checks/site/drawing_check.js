// The two ways of drawing the hexagons, the page's canvas and the graphics processor (web/hexagonlayer.js), show the same colours.
//     SITE_FOLDER=<site> node checks/site/drawing_check.js [laptop|phone]
// Compared at the middle of every tile in view, at five zoom levels and with the filter. Further out, where a tile is smaller than a few
// pixels, it is chance which of several tiles owns a pixel, so fewer have to agree there. Then: the switch works without moving the map,
// a lost graphics context comes back with the same picture, and a fault in the graphics processor's program leads back to the canvas.
const { chromium } = require("playwright"), path = require("node:path");
const siteFolder = process.env.SITE_FOLDER || path.resolve(__dirname, "..", "..", "site"), { address, serve } = require("./serve.js");
const SIZES = { laptop: { viewport: { width: 1366, height: 800 } }, phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } };
const outcomes = [], check = (name, passed, detail) => { outcomes.push(Boolean(passed)); console.log((passed ? "ok      " : "FAILED  ") + name + (detail === undefined ? "" : ": " + detail)); };
// The colour under the middle of every tile in view: -1 outside the picture, -2 not painted.
const coloursInView = () => {
  const page = germanyTravelTimes, picture = page.shownPicture(), by = page.drawsBy(), { map, tiles } = page, view = map.getBounds(), box = by === "canvas" ? page.drawn().box : null, ratio = picture.width / map.getContainer().clientWidth;
  const height = (latitude) => Math.log(Math.tan(Math.PI / 4 + latitude * Math.PI / 360)), colours = [];
  for (let tile = 0; tile < tiles.count; tile++) {
    const longitude = tiles.longitudeE7[tile] / 1e7, latitude = tiles.latitudeE7[tile] / 1e7; let x, y;
    if (longitude < view.getWest() || longitude > view.getEast() || latitude < view.getSouth() || latitude > view.getNorth()) continue;
    if (box) { x = Math.floor((longitude - box.west) / (box.east - box.west) * picture.width); y = Math.floor((height(box.north) - height(latitude)) / (height(box.north) - height(box.south)) * picture.height); }
    else { const point = map.project([longitude, latitude]); x = Math.floor(point.x * ratio); y = picture.height - 1 - Math.floor(point.y * ratio); }             // read from the graphics processor from below
    if (x < 0 || y < 0 || x >= picture.width || y >= picture.height) { colours.push(-1); continue; }
    const at = 4 * (y * picture.width + x); colours.push(picture.data[at + 3] < 250 ? -2 : (picture.data[at] << 16) | (picture.data[at + 1] << 8) | picture.data[at + 2]);
  }
  return { by, colours };
};
async function open(browser, size, broken) {
  const context = await browser.newContext(SIZES[size]); await context.route(/openfreemap|photon/, (route) => route.abort());
  await context.addInitScript((isBroken) => {
    if (location.protocol === "about:") return;
    if (isBroken) { const give = WebGL2RenderingContext.prototype.shaderSource; WebGL2RenderingContext.prototype.shaderSource = function (shader, text) { return give.call(this, shader, text.includes("colourNumber") ? text + "\nbroken" : text); }; }
    if (!localStorage.getItem("germany-travel-times-v1")) localStorage.setItem("germany-travel-times-v1", JSON.stringify({ places: [{ identifierText: "", name: "Berlin", weight: 1, point: [525250000, 133690000] }] }));
  }, broken);
  const page = await context.newPage(); page.on("pageerror", (error) => check("no script errors", false, error.message));
  await page.goto(address + "#trials=1&drawing=graphics"); await page.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isComplete(), null, { timeout: 180000 }); await page.waitForTimeout(600);
  return page;
}
(async () => {
  const server = await serve(siteFolder), browser = await chromium.launch();
  try {
    for (const size of process.argv[2] ? [process.argv[2]] : Object.keys(SIZES)) {
      let page = await open(browser, size, false);
      const drawBy = async (way) => { await page.evaluate((key) => document.querySelector(`[data-trial="drawing"] [data-value="${key}"]`).click(), way); await page.waitForTimeout(400); return page.evaluate(() => germanyTravelTimes.drawsBy()); };
      const compare = async (name, least) => {
        await drawBy("graphics"); const one = await page.evaluate(coloursInView); await drawBy("canvas"); const other = await page.evaluate(coloursInView); let count = 0, same = 0;
        one.colours.forEach((colour, index) => { if (colour === -1 || other.colours[index] === -1) return; count++; if (colour === other.colours[index]) same++; });
        check(`${size}, ${name}: the same colours both ways`, one.by === "graphics" && other.by === "canvas" && count > 20 && same / count >= least, `${count} tiles, ${(100 * same / count).toFixed(1)}%, drawn by ${one.by} and ${other.by}`);
      };
      check(`${size}: the address switches the graphics processor on`, await page.evaluate(() => germanyTravelTimes.drawsBy()) === "graphics", await page.evaluate(() => germanyTravelTimes.graphicsFailure()) || undefined);
      check(`${size}: the switch works while the map stands still`, await drawBy("canvas") === "canvas" && await drawBy("graphics") === "graphics");
      for (const filter of [false, true]) {
        if (filter) await page.evaluate(() => { const slider = document.getElementById("filterSlider"); slider.value = Math.round(slider.max / 3); slider.dispatchEvent(new Event("input")); });
        for (const [longitude, latitude, zoom, least] of [[10.4, 51.2, 5.3, 0.75], [13.4, 52.5, 8, 0.9], [13.4, 52.5, 9.5, 0.99], [13.4, 52.5, 11.3, 0.999], [13.4, 52.5, 13.5, 0.999]]) {
          await page.evaluate(([x, y, level]) => germanyTravelTimes.map.jumpTo({ center: [x, y], zoom: level }), [longitude, latitude, zoom]); await compare(`zoom ${zoom}${filter ? " with the filter" : ""}`, least);
        }
      }
      await drawBy("graphics"); const mark = () => page.evaluate(() => germanyTravelTimes.pictureMark()), before = await mark();
      await page.evaluate(() => { const loss = germanyTravelTimes.map.painter.context.gl.getExtension("WEBGL_lose_context"); loss.loseContext(); setTimeout(() => loss.restoreContext(), 300); }); await page.waitForTimeout(2500);
      check(`${size}: a lost graphics context comes back with the same picture`, before === await mark() && await page.evaluate(() => germanyTravelTimes.drawsBy()) === "graphics");
      await page.context().close(); page = await open(browser, size, true);
      const fallen = await page.evaluate(() => ({ by: germanyTravelTimes.drawsBy(), reason: germanyTravelTimes.graphicsFailure(), painted: germanyTravelTimes.paintedShare() }));
      check(`${size}: a fault in the graphics processor's program leads back to the canvas`, fallen.by === "canvas" && fallen.reason && fallen.painted > 0.05, `painted share ${fallen.painted.toFixed(2)}`);
      await page.context().close();
    }
  } catch (error) { check("the run", false, error.message); } finally { await browser.close(); server.kill(); }
  console.log(outcomes.every(Boolean) ? `PASSED, ${outcomes.length} checks` : `FAILED, ${outcomes.filter((passed) => !passed).length} of ${outcomes.length}`); process.exit(outcomes.every(Boolean) ? 0 : 1);
})();
