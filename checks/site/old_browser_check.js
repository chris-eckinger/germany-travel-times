// A browser without WebAssembly SIMD cannot run the engine: the page must say so in a plain sentence and not wait for ever.
//     node checks/site/old_browser_check.js <site folder>          the lack is made up: the worker is told that the browser refuses the test program
const path = require("node:path"), { chromium } = require("playwright"), { address, serve } = require("./serve.js");
(async () => {
  const server = await serve(path.resolve(process.argv[2])), browser = await chromium.launch(), page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  await page.route("**/worker.js*", async (route) => { const answer = await route.fetch(); await route.fulfill({ response: answer, body: await answer.text() + "\nWebAssembly.validate = () => false;\n" }); });
  await page.addInitScript(() => localStorage.setItem("germany-travel-times-v1", JSON.stringify({ places: [{ identifierText: "", name: "Place", weight: 1, point: [501990000, 85871000] }], prepareViews: false })));
  await page.goto(address);
  const seen = await page.waitForFunction(() => document.body.innerText.includes("too old to calculate"), null, { timeout: 60000 }).then(() => true, () => false);
  const lines = await page.evaluate(() => document.body.innerText.split("\n").filter((line) => line.includes("too old")));
  console.log(lines.join("\n")); if (process.argv[3]) await page.screenshot({ path: process.argv[3] });
  console.log(seen ? "PASSED" : "FAILED: the sentence is not to be seen"); await browser.close(); server.kill(); process.exit(seen ? 0 : 1);
})();
