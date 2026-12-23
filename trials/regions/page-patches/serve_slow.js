// Serves a folder over one slow line that all connections share:  node serve_slow.js <folder> <port> <Mbit per second>
const http = require('http'), fs = require('fs'), path = require('path'), T = { js: 'text/javascript', html: 'text/html', css: 'text/css', json: 'application/json', wasm: 'application/wasm', png: 'image/png', svg: 'image/svg+xml' };
const [, , root, port, rate] = process.argv, perTick = Number(rate) * 1e6 / 8 / 50, open = [];
setInterval(() => { let left = perTick; while (left > 0 && open.length) { const one = open.shift(), size = Math.min(1460 * 4, one.data.length - one.at, Math.ceil(left)); one.answer.write(one.data.subarray(one.at, one.at + size)); one.at += size; left -= size; if (one.at >= one.data.length) one.answer.end(); else if (!one.answer.destroyed) open.push(one); } }, 20);
http.createServer((q, r) => {
  let f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (f.endsWith('/')) f += 'index.html';
  fs.readFile(f, (e, all) => {
    if (e) { r.writeHead(404); r.end(); return; }
    const h = { 'content-type': T[f.split('.').pop()] || 'application/octet-stream', 'accept-ranges': 'bytes', 'cache-control': 'max-age=600' }, m = /bytes=(\d+)-(\d*)/.exec(q.headers.range || ''), a = m ? +m[1] : 0, b = m && m[2] ? +m[2] : all.length - 1, data = all.subarray(a, b + 1);
    r.writeHead(m ? 206 : 200, { ...h, 'content-length': data.length, ...(m ? { 'content-range': `bytes ${a}-${b}/${all.length}` } : {}) });
    setTimeout(() => { if (data.length) open.push({ answer: r, data, at: 0 }); else r.end(); }, 40);
  });
}).listen(+port, '127.0.0.1');
