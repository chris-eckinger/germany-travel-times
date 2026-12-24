// Which limits the page takes on which device, held upright and sideways (web/device.js). Simulated in Chromium: size, touch and what the browser tells.
//     node checks/site/device_check.js <folder with the packed page, vendor/ in it>
const path = require("node:path"), { chromium } = require("playwright"), { address, serve } = require("./serve.js");
const DEVICES = [["iPhone", 390, 844, { isTouch: true, isApple: true }, true], ["large iPhone", 440, 956, { isTouch: true, isApple: true }, true], ["iPad", 820, 1180, { isTouch: true, isApple: true }, true], ["Android phone, 8 GB", 412, 915, { isTouch: true, memory: 8 }, true],
  ["Android tablet, 8 GB", 800, 1280, { isTouch: true, memory: 8 }, false], ["Mac", 900, 1440, { isApple: true }, false], ["laptop, 8 GB", 768, 1366, { memory: 8 }, false], ["laptop, 4 GB", 768, 1366, { memory: 4 }, true]];
(async () => {
  await serve(path.resolve(process.argv[2])); const browser = await chromium.launch(); let wrong = 0;
  for (const [name, short, long, { isTouch = false, isApple = false, memory }, wanted] of DEVICES) for (const isSideways of [false, true]) {
    const viewport = isSideways ? { width: long, height: short } : { width: short, height: long }, context = await browser.newContext({ viewport, screen: viewport, hasTouch: isTouch, isMobile: isTouch });
    await context.addInitScript(({ isTouch, isApple, memory }) => {
      const tell = (name, value) => Object.defineProperty(Navigator.prototype, name, { get: () => value, configurable: true });
      tell("deviceMemory", memory); tell("maxTouchPoints", isTouch ? 5 : 0); if (isApple) tell("vendor", "Apple Computer, Inc.");
    }, { isTouch, isApple, memory });
    const page = await context.newPage(); await page.goto(address); await page.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.regionMap, null, { timeout: 60000 });
    const limits = await page.evaluate(() => germanyTravelTimes.regionMap.limits), isRight = limits.isPhone === wanted && limits.fullMegabytes === (wanted ? 8 : 200); wrong += !isRight;
    console.log((isRight ? "ok      " : "FAILED  ") + name + (isSideways ? " sideways" : " upright") + ": " + (limits.isPhone ? "small" : "large") + " limits, " + limits.fullMegabytes + " MB of hours"); await context.close();
  }
  console.log(wrong ? wrong + " FAILED" : "PASSED"); process.exit(wrong ? 1 : 0);
})().catch((error) => { console.log("FAILED  " + error.message); process.exit(1); });
