// What stands on the screen in the first seconds after opening a link, on a first visit?   node seconds.js SITE OUTPUT-FOLDER "FOLDER OF THE PAGE" "list=NAME"
const fs = require("fs"), path = require("path"), http = require("http"), { chromium } = require("playwright"), [, , folder, out, sub = ""] = process.argv;
const T = { ".js": "text/javascript", ".html": "text/html", ".css": "text/css", ".json": "application/json", ".wasm": "application/wasm" };
const server = http.createServer((q, r) => { const f = path.join(folder, decodeURIComponent(new URL(q.url, "http://x").pathname).replace(/\/$/, "/index.html")); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); r.end(b); }); });
let bad = 0; const check = (what, right, more = "") => { if (!right) bad++; console.log((right ? "ok     " : "WRONG  ") + what, more); };
(async () => { fs.mkdirSync(out, { recursive: true }); await new Promise((r) => server.listen(0, r)); const b = await chromium.launch(), link = process.argv[5];
 for (const [size, options] of [["phone", { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }], ["laptop", { viewport: { width: 1280, height: 800 } }]]) {
  const c = await b.newContext(options), p = await c.newPage(); console.log("==", size); const start = Date.now();
  p.goto(`http://127.0.0.1:${server.address().port}/${sub}#${link}`).catch(() => {}); let before = "";
  for (const at of [500, 1000, 2000, 3000, 5000, 7000, 10000, 15000, 20000, 30000, 45000, 60000, 90000]) { await p.waitForTimeout(Math.max(0, at - (Date.now() - start)));
   const said = await p.evaluate(() => { const t = (id) => { const e = document.getElementById(id); return e && e.getBoundingClientRect().width ? e.textContent.trim() : "-"; }; return t("statusLine") + "  ##  " + t("legendTitle"); }).catch(() => "(nothing yet)");
   if (said !== before) console.log(((Date.now() - start) / 1000).toFixed(1) + " s", said); before = said; if ([3000, 10000, 30000].includes(at)) await p.screenshot({ path: path.join(out, `at-${at / 1000}-${size}.png`) }); }
  await c.close(); }
 await b.close(); server.close(); })();
