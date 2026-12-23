// browser.mjs <folder with data.js and settings.js>: six hard cases in Chromium, with what was asked for and how
// many MB were sent. Each file of 3 MB breaks off once after 60% ("silent.bin" goes silent instead, and the page gives up after 9 s).
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto"; import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright"), folder = process.argv[2], old = crypto.randomBytes(3e6), fresh = crypto.randomBytes(3e6), asked = {}, sent = {};
const cases = { "same.bin": {}, "silent.bin": { silent: true }, "changed.bin": { changes: true }, "weak.bin": { weak: true }, "ignores.bin": { ignores: true }, "wrong.bin": { wrong: true } };
const server = http.createServer((ask, answer) => {
  const name = path.basename(ask.url.split("?")[0]);
  if (name === "") { answer.writeHead(200, { "content-type": "text/html" }); answer.end("<!doctype html>"); return; }
  if (name.endsWith(".js")) { answer.writeHead(200, { "content-type": "text/javascript" }); answer.end(fs.readFileSync(path.join(folder, name))); return; }
  const kind = cases[name]; if (!kind) { answer.writeHead(404); answer.end(); return; }
  const list = asked[name] ||= [], first = !list.length, body = kind.changes && !first ? fresh : old, tag = (kind.weak ? "W/" : "") + '"' + (body === old ? 1 : 2) + '"', range = /^bytes=(\d+)-(\d*)$/.exec(ask.headers.range || "");
  let from = range && !kind.ignores && (!ask.headers["if-range"] || ask.headers["if-range"] === tag) ? +range[1] : 0, to = from && range[2] ? +range[2] + 1 : body.length; list.push(ask.headers.range || "whole");
  if (kind.wrong && from && list.length === 2) from -= 5;
  answer.writeHead(from ? 206 : 200, { etag: tag, "accept-ranges": "bytes", "last-modified": "Wed, 23 Dec 2026 12:00:00 GMT", "cache-control": "max-age=600", "content-length": to - from, ...(from ? { "content-range": `bytes ${from}-${to - 1}/${body.length}` } : {}) });
  sent[name] = (sent[name] || 0) + (first ? 1.8e6 : to - from);
  if (first) answer.write(body.subarray(0, 1.8e6), () => { if (!kind.silent) setTimeout(() => answer.destroy(), 300); }); else answer.end(body.subarray(from, to));
});
await new Promise((done) => server.listen(0, done));
const browser = await chromium.launch(), page = await browser.newPage(); await page.goto(`http://localhost:${server.address().port}/`);
for (const name of Object.keys(cases)) {
  const hash = await page.evaluate(async (name) => { const { download } = await import("/data.js"); const { buffer } = await download("/" + name); return [...new Uint8Array(await crypto.subtle.digest("SHA-256", buffer))].map((x) => x.toString(16).padStart(2, "0")).join(""); }, name);
  const right = crypto.createHash("sha256").update(cases[name].changes ? fresh : old).digest("hex");
  console.log(name.padEnd(12), hash === right ? "right" : "WRONG", (sent[name] / 1e6).toFixed(1) + " MB", asked[name].join(" | "));
}
await browser.close(); server.close();
