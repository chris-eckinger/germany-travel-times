// one folder, one shared line: rate in Mbit/s for all requests of a visit together, latency per request
const http=require('http'),fs=require('fs'),path=require('path'),zlib=require('zlib');
const root=process.env.SITE_FOLDER||path.resolve("docs"),T={'.js':'text/javascript','.html':'text/html','.json':'application/json','.css':'text/css','.wasm':'application/wasm','.svg':'image/svg+xml','.png':'image/png'},gz=new Map();
module.exports=(mbit,latency)=>new Promise(ok=>{const stat={bytes:0,files:0};let free=0;const per=mbit*125000/1000;
 const s=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(root,p);if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}
  const e=path.extname(f),tag='"'+fs.statSync(f).size+'"';const h={'content-type':T[e]||'application/octet-stream','cache-control':'max-age=600',etag:tag,'access-control-allow-origin':'*'};
  if(q.headers['if-none-match']===tag){return setTimeout(()=>{r.writeHead(304,h);r.end()},latency)}
  let b=fs.readFileSync(f),code=200;if(/js|html|json|css|wasm|svg/.test(e)&&!q.headers.range){if(!gz.has(f))gz.set(f,zlib.gzipSync(b));b=gz.get(f);h['content-encoding']='gzip'}
  const m=/bytes=(\d+)-(\d*)/.exec(q.headers.range||'');if(m){const a=+m[1],z=m[2]?+m[2]:b.length-1;h['content-range']=`bytes ${a}-${z}/${b.length}`;b=b.subarray(a,z+1);code=206}
  h['content-length']=b.length;stat.bytes+=b.length;stat.files++;
  setTimeout(()=>{r.writeHead(code,h);let at=0;const step=()=>{if(r.destroyed)return;if(at>=b.length)return r.end();const n=Math.min(32768,b.length-at),now=performance.now();free=Math.max(free,now)+n/per;const wait=free-now;const c=b.subarray(at,at+n);at+=n;setTimeout(()=>{r.write(c);step()},wait)};step()},latency)});
 s.listen(0,'127.0.0.1',()=>ok({port:s.address().port,stat,close:()=>{s.closeAllConnections();s.close()}}))});
