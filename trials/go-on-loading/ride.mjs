// ride.mjs <data.js> <seed> <bytes per second> <mean seconds with a connection> <mean seconds without> <file sizes, comma separated>
// One first visit on a ride with tunnels: loads the files with download() of data.js from a small server and prints one JSON line.
// In a tunnel nothing arrives and no request is answered; a request that is still open afterwards goes on.
import http from "node:http"; import crypto from "node:crypto"; import { pathToFileURL } from "node:url";
const [module, seed, speed, up, down, sizes] = process.argv.slice(2), files = sizes.split(",").map(Number);
let state = +seed * 2654435761 >>> 0; const random = () => { state = (Math.imul(state ^ state >>> 15, 1 | state) + 0x6D2B79F5) >>> 0; return ((state ^ state >>> 14) >>> 0) / 4294967296; };
const draw = (mean) => -mean * Math.log(1 - random()) * 1000, bodies = files.map((size, index) => crypto.createHash("shake256", { outputLength: size }).update("file" + index).digest());
let open = true, sent = 0, tunnels = 0; const active = new Set(), waiting = [];
const change = () => { open = !open; if (!open) tunnels++; else waiting.splice(0).forEach((start) => start()); setTimeout(change, draw(open ? +up : +down)).unref(); };
const server = http.createServer((ask, answer) => {
  const start = () => {
    if (ask.destroyed || answer.destroyed) return;
    const body = bodies[+ask.url.slice(1)], range = /^bytes=(\d+)-$/.exec(ask.headers.range || ""), tag = '"t' + ask.url.slice(1) + '"', from = range && ask.headers["if-range"] === tag ? +range[1] : 0;
    answer.writeHead(from ? 206 : 200, { etag: tag, "accept-ranges": "bytes", "content-length": body.length - from, ...(from ? { "content-range": `bytes ${from}-${body.length - 1}/${body.length}` } : {}) });
    const run = { answer, body, at: from }; active.add(run); answer.on("close", () => active.delete(run));
  };
  if (open) start(); else waiting.push(start);
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));
setInterval(() => {                                       // the connection's speed is shared by all open requests
  if (!open || !active.size) return;
  const share = Math.ceil(+speed / 20 / active.size);
  for (const run of [...active]) { const piece = run.body.subarray(run.at, run.at + share); run.at += piece.length; sent += piece.length; run.answer.write(piece); if (run.at >= run.body.length) { active.delete(run); run.answer.end(); } }
}, 50).unref();
setTimeout(change, draw(+up)).unref();
const { download } = await import(pathToFileURL(module).href), base = `http://127.0.0.1:${server.address().port}/`, began = performance.now();
let again = 0, wrong = 0;
const limit = setTimeout(() => finish(false), 900000);
function finish(complete) { console.log(JSON.stringify({ seed: +seed, complete, seconds: (performance.now() - began) / 1000, megabytes: sent / 1e6, tunnels, again, wrong })); process.exit(0); }
await Promise.all(files.map(async (_, index) => {
  for (;;) try { const { buffer } = await download(base + index); if (!Buffer.from(buffer).equals(bodies[index])) wrong++; return; } catch (error) { again++; await new Promise((r) => setTimeout(r, 2000)); }  // the visitor presses "Try again" after 2 s
}));
clearTimeout(limit); finish(true);
