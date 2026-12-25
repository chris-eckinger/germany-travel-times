// The page for everyone ignores an address with trials, also one pasted into the open page, and the address leaves; only the trial page knows them:
//     node checks/site/trials_ignored_check.js <site folder> <page>
const { chromium } = require("playwright"), { address, serve } = require("./serve.js"), [, , site, start = ""] = process.argv;
let failed = 0; const check = (what, isRight, more = "") => { if (!isRight) failed++; console.log((isRight ? "ok      " : "FAILED  ") + what + (more ? "  (" + more + ")" : "")); };
(async () => {
  const server = await serve(site), browser = await chromium.launch(), errors = [];
  for (const isPublic of [true, false]) {
    const name = isPublic ? "for everyone: " : "trial page: ", context = await browser.newContext({ viewport: { width: 1366, height: 768 } }); await context.route((url) => !address.includes(url.hostname), (route) => route.abort());
    // The note that says "Trial." is what publishing takes out of the page.
    await context.route((url) => url.pathname === "/" + start, async (route) => { const answer = await route.fetch(), text = await answer.text(); await route.fulfill({ response: answer, body: isPublic ? text.replace(/<section><div class="note" id="trialNote">.*?<\/div><\/section>/s, "") : text }); });
    const look = async (hash) => {
      const tab = await context.newPage(); tab.on("pageerror", (error) => errors.push(String(error))); const state = () => tab.evaluate(() => ({ hash: location.hash, list: !document.getElementById("trialSection").hidden, strip: !document.getElementById("trialStrip").hidden, night: document.documentElement.classList.contains("night") }));
      const isThere = (one) => isPublic ? !one.hash.includes("trials") && !one.hash.includes("night") && !one.list && !one.strip && !one.night : one.hash.includes("trials=1") && one.list && one.night;
      await tab.goto(address + start + hash); await tab.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady(), null, { timeout: 60000 }); await tab.waitForTimeout(2500);
      let now = await state(); check(name + hash + (isPublic ? " is ignored and leaves" : " works"), isThere(now) && (!hash.includes("list") || now.hash.includes("list=esn-east")), JSON.stringify(now));
      await tab.evaluate((next) => { location.hash = next; }, "#trials=1&night=on"); await tab.waitForTimeout(1500);
      now = await state(); check(name + "the same pasted into the open page", isThere(now), JSON.stringify(now)); await tab.close();
    };
    await look("#trials=1&night=on"); await look("#list=esn-east&trials=1&night=on"); await context.close();
  }
  check("no error on the page", !errors.length, errors.slice(0, 2).join(" ")); await browser.close(); server.kill(); console.log(failed ? "FAILED: " + failed : "ALL PASSED"); process.exit(failed ? 1 : 0);
})();
