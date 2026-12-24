// An open card on a phone covers nothing outside its own edge, and a long card scrolls to its end.
//     node checks/site/card_cover_check.js <site folder> <page, such as trial/>
//     node checks/site/card_cover_check.js <public address>
// Checks that read words and positions do not see what is painted: on 24 December 2026 a card that scrolls left an empty white box over the map and the
// legend (11,000 to 62,000 points). Here the screen is taken with the card and with the card hidden, and compared below the card. Up to 2,000 points may
// differ: tiles and names that arrive in between.
const path = require("node:path"), { chromium } = require("playwright"), { address, serve } = require("./serve.js"), [, , where, page = ""] = process.argv, isPublic = /^https?:/.test(where);
const home = isPublic ? where : address, MOST = 2000, place = (name, latitude, longitude) => ({ identifierText: "", name, weight: 1, point: [latitude, longitude].map((degrees) => Math.round(degrees * 1e7)) });
const PLACES = [place("Utrecht, Daalsesingel", 52.0893, 5.1097), place("Köln Hbf", 50.94303, 6.95873), place("Antwerpen Diamant Metro Perron A", 51.2172, 4.4214)];
let failed = 0; const check = (what, isGood, detail) => { if (!isGood) failed++; console.log((isGood ? "ok      " : "FAILED  ") + what + "  (" + JSON.stringify(detail) + ")"); };

async function coveredBelowTheCard(tab) {
  const show = (visibility) => tab.evaluate((visibility) => { document.getElementById("selectionCard").style.visibility = visibility; }, visibility);
  const withCard = await tab.screenshot(); await show("hidden"); await tab.waitForTimeout(500); const without = await tab.screenshot(); await show(""); await tab.waitForTimeout(300);
  return tab.evaluate(async (pictures) => {
    const read = async (picture) => { const image = new Image(); image.src = "data:image/png;base64," + picture; await image.decode(); const canvas = new OffscreenCanvas(image.width, image.height), pen = canvas.getContext("2d"); pen.drawImage(image, 0, 0); return pen.getImageData(0, 0, image.width, image.height); };
    const [one, two] = await Promise.all(pictures.map(read)); let covered = 0;
    for (let at = 4 * one.width * (Math.ceil(document.getElementById("selectionCard").getBoundingClientRect().bottom) + 8); at < one.data.length; at += 4) if (Math.abs(one.data[at] - two.data[at]) + Math.abs(one.data[at + 1] - two.data[at + 1]) + Math.abs(one.data[at + 2] - two.data[at + 2]) > 24) covered++;
    return covered;
  }, [withCard, without].map((picture) => picture.toString("base64")));
}

(async () => {
  const server = isPublic ? null : await serve(path.resolve(where)), browser = await chromium.launch();
  for (const [width, height] of [[390, 844], [375, 667], [360, 740], [320, 540]]) for (const count of [1, 3]) {
    const context = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true }), tab = await context.newPage(), title = `${width} x ${height}, ${count} place${count > 1 ? "s" : ""}: `;
    await tab.goto(home + "privacy.html"); await tab.evaluate((places) => { for (const key of ["travel-times-v1", "travel-times-trial-v1"]) localStorage.setItem(key, JSON.stringify({ places, lists: [] })); }, PLACES.slice(0, count)); await tab.goto(home + page);
    await tab.waitForFunction((count) => globalThis.germanyTravelTimes && germanyTravelTimes.isReady() && germanyTravelTimes.countedPlaces() === count, count, { timeout: 200000 });
    await tab.evaluate(() => germanyTravelTimes.map.jumpTo({ center: [5.6, 51.4], zoom: 8 })); await tab.waitForTimeout(2000); await tab.waitForFunction(() => germanyTravelTimes.isComplete() && document.body.dataset.busy === "no", null, { timeout: 240000 }); await tab.waitForTimeout(2500);
    await tab.evaluate(() => { const { map } = germanyTravelTimes, lngLat = { lng: 5.62, lat: 51.36 }; map.fire("click", { lngLat, point: map.project(lngLat), originalEvent: new MouseEvent("click") }); }); await tab.waitForTimeout(3000);
    const short = await coveredBelowTheCard(tab); check(title + "the short card covers nothing below it", short <= MOST, short);
    await tab.evaluate(() => { const more = [...document.querySelectorAll("#selectionCard *")].find((element) => element.textContent.trim() === "More" && element.checkVisibility()); if (more) more.click(); }); await tab.waitForTimeout(1200);
    const long = await coveredBelowTheCard(tab); check(title + "nor does the long one", long <= MOST, long);
    const end = await tab.evaluate(() => { const card = document.getElementById("selectionCard"); card.scrollTop = 1e6; const last = [...card.children].filter((element) => element.checkVisibility()).at(-1).getBoundingClientRect(); return { seen: card.clientHeight, whole: card.scrollHeight, isInView: last.bottom <= card.getBoundingClientRect().bottom + 1 }; });
    check(title + "its end can be reached", end.isInView, end); await context.close();
  }
  await browser.close(); if (server) server.kill(); console.log(failed ? failed + " FAILED" : "ALL PASSED"); process.exit(failed ? 1 : 0);
})();
