// static server with one shared line: slowserve(folder, megabitsPerSecond, latencyMs) ; log: [seconds since start asked, seconds done, bytes, path]
const http=require("http"),fs=require("fs"),path=require("path"),zlib=require("zlib");
const TYPES={".js":"text/javascript",".html":"text/html",".css":"text/css",".json":"application/json",".wasm":"application/wasm",".png":"image/png",".svg":"image/svg+xml"};
module.exports=(folder,mbit,latency)=>new Promise(ok=>{const log=[],queue=[],t0=Date.now(),now=()=>(Date.now()-t0)/1000,PIECE=8192,rate=mbit*1e6/8/1000;let credit=0,last=Date.now(),sent=0;
 // every 5 ms the line's share is handed out piece by piece in turn to all open answers
 const timer=setInterval(()=>{const t=Date.now();credit=Math.min(credit+(t-last)*rate,Math.max(rate*50,PIECE));last=t;while(queue.length&&credit>=1){const q=queue.shift();if(q.res.destroyed)continue;const n=Math.min(PIECE,q.body.length-q.at);q.res.write(q.body.subarray(q.at,q.at+n));q.at+=n;credit-=n;sent+=n;if(q.at<q.body.length)queue.push(q);else{q.res.end();q.entry[1]=now();}}},5);
 const cache=new Map();
 const server=http.createServer((req,res)=>{const asked=now();let name=decodeURIComponent(req.url.split("?")[0]);if(name.endsWith("/"))name+="index.html";const file=path.join(folder,name);
  setTimeout(()=>{if(!file.startsWith(folder)||!fs.existsSync(file)){res.writeHead(404);res.end();return;}
   const type=TYPES[path.extname(file)]||"application/octet-stream";let body=cache.get(file);const zip=/javascript|json|css|html|svg/.test(type);if(!body){body=fs.readFileSync(file);if(zip)body=zlib.gzipSync(body);cache.set(file,body);}
   res.writeHead(200,{"content-type":type,"content-length":body.length,"cache-control":"max-age=600",...(zip?{"content-encoding":"gzip"}:{})});const entry=[asked,null,body.length,name];log.push(entry);if(!body.length||req.method==="HEAD"){res.end();entry[1]=now();return;}queue.push({res,body,at:0,entry});},latency);});
 server.listen(0,()=>ok({address:`http://localhost:${server.address().port}/`,log,now,sent:()=>sent,close:()=>{clearInterval(timer);server.closeAllConnections();server.close();}}));});
