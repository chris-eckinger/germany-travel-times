// Downloads that break off (web/data.js): the next try asks only for the rest, and whatever is put together is the right file, byte for byte.
//     node checks/site/broken_downloads_check.js [chromium|firefox|webkit]
const http = require("http"), fs = require("fs"), path = require("path"), zlib = require("zlib"), crypto = require("crypto"), playwright = require("playwright");
const engine = process.argv[2] || "chromium", web = path.join(__dirname, "../../web"), SIZE = 1500000;
const content = crypto.createCipheriv("aes-128-ctr", Buffer.alloc(16, 7), Buffer.alloc(16)).update(Buffer.alloc(SIZE));      // does not get smaller when packed
const mark = (bytes) => crypto.createHash("sha256").update(bytes).digest("hex"), right = mark(content), other = Buffer.from(content); other[SIZE - 5] ^= 1; other[10] ^= 1;
let failed = 0, count = 0; const check = (name, passed, detail) => { count++; if (!passed) failed++; console.log(`${passed ? "ok     " : "FAILED "} ${name}: ${JSON.stringify(detail)}`); };
// Per case: what the server does with request number n (from 0). It sends `bytes` from `from`, and cuts the line after `cut` of them.
const CASES = {
  "breaks off three times": { answer: (n) => ({ cut: n < 3 ? 400000 : 0 }), sent: 1.05 },
  "breaks off ten times, more often than there are tries": { answer: (n) => ({ cut: n < 10 ? 130000 : 0 }), sent: 1.05 },
  "compressed on the way, breaks off twice": { answer: (n) => ({ cut: n < 2 ? 300000 : 0, gzip: true }) },
  "the file has changed meanwhile: the whole of it comes": { answer: (n) => (n ? { etag: "\"new\"" } : { cut: 700000 }) },
  "the server ignores the question for the rest": { answer: (n) => (n ? { whole: true } : { cut: 700000 }) },
  "a wrong place in the answer": { answer: (n) => (n === 1 ? { shift: 1000 } : { cut: n ? 0 : 700000 }) },
  "the rest is of another file, though it says it fits": { answer: (n) => (n === 1 ? { bytes: other } : { cut: n ? 0 : 700000 }) },
  "the server refuses the rest (416)": { answer: (n) => (n === 1 ? { status: 416 } : { cut: n ? 0 : 700000 }) },
  "an error in between keeps what is there": { answer: (n) => (n === 1 ? { status: 503 } : { cut: n ? 0 : 700000 }), sent: 1.05 },
  "wrong bytes twice, in the second whole file too": { answer: (n) => (n < 3 ? (n ? { bytes: other, whole: n > 1 } : { cut: 700000 }) : {}) },
  "without a fingerprint in the name (the browser may join by itself)": { answer: (n) => ({ cut: n < 2 ? 700000 : 0 }), name: "plain.bin" },
  "trickles: a second request beside it takes over": { answer: (n) => (n === 0 ? { cut: 700000 } : n === 1 ? { trickle: true } : {}), slow: true },
};
const asked = {};
const server = http.createServer((request, response) => {
  const [, name, file] = request.url.split("?")[0].split("/").map(decodeURIComponent);
  if (!CASES[name]) { const own = path.join(web, path.basename(request.url.split("?")[0]) || "x"); if (request.url === "/") { response.setHeader("content-type", "text/html"); response.end("<title>check</title>"); } else if (fs.existsSync(own)) { response.setHeader("content-type", "text/javascript"); response.end(fs.readFileSync(own)); } else { response.setHeader("content-type", "application/octet-stream"); response.end(Buffer.alloc(400000, 1)); } return; }
  const log = asked[name] = asked[name] || [], one = CASES[name].answer(log.length), entry = { range: request.headers.range || "", bytes: 0 }; log.push(entry);
  if (one.status) { response.writeHead(one.status); response.end(); return; }
  const etag = one.etag || "\"" + "first" + "\"", bytes = one.bytes || content, isRest = entry.range && !one.whole && request.headers["if-range"] === etag, from = isRest ? Number(/\d+/.exec(entry.range)[0]) : 0, start = from + (one.shift || 0);
  let body = bytes.subarray(start); const headers = { etag, "content-type": "application/octet-stream", "cache-control": "max-age=600", "accept-ranges": "bytes" };
  if (isRest) headers["content-range"] = `bytes ${start}-${SIZE - 1}/${SIZE}`; else if (one.gzip) { body = zlib.gzipSync(body, { level: 1 }); headers["content-encoding"] = "gzip"; headers.etag = "W/" + etag; }
  headers["content-length"] = body.length; response.writeHead(isRest ? 206 : 200, headers);
  if (one.trickle) { let at = 0; const timer = setInterval(() => { response.write(body.subarray(at, at += 1500)); entry.bytes = at; }, 500); request.on("close", () => clearInterval(timer)); response.on("close", () => clearInterval(timer)); return; }
  if (one.cut && one.cut < body.length) { entry.bytes = one.cut; response.write(body.subarray(0, one.cut), () => setTimeout(() => response.destroy(), 60)); } else { entry.bytes = body.length; response.end(body); }
}).listen(0, async () => {
  const browser = await playwright[engine].launch(), page = await browser.newPage(); await page.goto(`http://localhost:${server.address().port}/`);
  for (const [name, one] of Object.entries(CASES)) {
    const got = await page.evaluate(async ([address, slow]) => {
      const data = await import("/data.js"); if (slow) for (let time = 0; time < 5; time++) data.noteUsualSpeed(5e6);
      const begun = performance.now();
      try { const { buffer } = await data.download(address, { pauses: [50, 50, 50] }); const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", buffer)); return { mark: Array.from(digest, (value) => value.toString(16).padStart(2, "0")).join(""), seconds: (performance.now() - begun) / 1000 }; } catch (error) { return { error: String(error) }; }
    }, [`/${encodeURIComponent(name)}/${one.name || `file-${right.slice(0, 10)}.bin`}`, Boolean(one.slow)]);
    const log = asked[name], sent = log.reduce((sum, { bytes }) => sum + bytes, 0) / SIZE;
    const detail = { requests: log.length, "of them for the rest": log.filter(({ range }) => range).length, "times the file sent": Number(sent.toFixed(2)), seconds: got.seconds && Number(got.seconds.toFixed(1)), error: got.error };
    check(name, got.mark === right && (!one.sent || sent <= one.sent), detail);
  }
  await browser.close(); server.close(); console.log(failed ? `FAILED: ${failed} of ${count}` : `PASSED in ${engine}: ${count} checks`); process.exit(failed ? 1 : 0);
});
