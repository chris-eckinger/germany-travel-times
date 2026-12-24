// What does each next press cost? bytes from the server, seconds to first colours and to the complete view.  node next.js <docs> phone|laptop places mbit
const { chromium, devices } = require("playwright"), http=require("http"), fs=require("fs"), path=require("path");
const [root,size,count,mbit]=process.argv.slice(2), T={".js":"text/javascript",".html":"text/html",".css":"text/css",".wasm":"application/wasm",".json":"application/json",".svg":"image/svg+xml"};
let bytes=0,files=[];
const server=http.createServer((q,r)=>{let f=path.join(root,decodeURIComponent(q.url.split("?")[0]));if(f.endsWith("/"))f+="index.html";fs.stat(f,(e,s)=>{if(e||!s.isFile()){r.writeHead(404);return r.end();}const m=/bytes=(\d+)-(\d*)/.exec(q.headers.range||""),h={"content-type":T[path.extname(f)]||"application/octet-stream","accept-ranges":"bytes","cache-control":"max-age=3600"};let a=0,b=s.size-1;if(m){a=+m[1];if(m[2])b=Math.min(b,+m[2]);h["content-range"]=`bytes ${a}-${b}/${s.size}`;}h["content-length"]=b-a+1;bytes+=b-a+1;files.push(path.basename(f));r.writeHead(m?206:200,h);fs.createReadStream(f,{start:a,end:b}).pipe(r);});});
server.listen(0,async()=>{
 const b=await chromium.launch({args:["--host-resolver-rules=MAP tiles.openfreemap.org 127.0.0.1:9, MAP photon.komoot.io 127.0.0.1:9"]}), c=await b.newContext(size==="phone"?{...devices["Pixel 7"]}:{viewport:{width:1366,height:900}}), p=await c.newPage(); p.on("pageerror",e=>console.log("ERR",e.message));
 if(+mbit){const cdp=await c.newCDPSession(p);await cdp.send("Network.enable");await cdp.send("Network.emulateNetworkConditions",{offline:false,latency:40,downloadThroughput:mbit*125000,uploadThroughput:mbit*125000});}
 await p.goto(`http://127.0.0.1:${server.address().port}/trial/`); await p.waitForFunction(()=>globalThis.germanyTravelTimes&&germanyTravelTimes.isReady(),null,{timeout:120000}); await p.waitForTimeout(3000);

 const SETS={spread:[["Hamburg",53.5528,10.0067],["Koeln",50.943,6.959],["Leipzig",51.345,12.381],["Muenchen",48.14,11.56]],south:[["Stuttgart",48.784,9.182],["Muenchen",48.14,11.56],["Nuernberg",49.446,11.082],["Ulm",48.399,9.983]],one:[["Freiburg",47.997,7.841]],two:[["Rostock",54.078,12.131],["Berlin",52.525,13.369]]};
 const L=SETS[count];
 const r=await p.evaluate(async L=>{const g=germanyTravelTimes,r=g.regionMap;g.map.jumpTo({center:[10.3,51.1],zoom:innerWidth<600?4.9:5.7});await r.tiles.bring(L.map(x=>[x[1],x[2]]));
  g.state.places=L.map(([name,a,o])=>{const tile=r.tiles.at(a,o);return {identifierText:r.tiles.idText(tile),tile,name,weight:1}});
  await new Promise(q=>setTimeout(q,1500));
  const G=[];for(let a=47.3;a<55;a+=.11)for(let l=5.9;l<15;l+=.17)G.push([a,l]);
  const at=performance.now(),D=new Map();[...document.querySelectorAll("#directionSwitch button")].find(b=>b.textContent.includes("to the")).click();
  let last=0;const seen=[];                                      // per point: when it held all places
  for(;;){await new Promise(q=>setTimeout(q,120));const now=performance.now()-at;G.forEach(([a,l],i)=>{if(D.has(i))return;const t=r.tiles.at(a,l);if(t>=0&&r.countedAt(t).length===L.length)D.set(i,now);});if((r.state.isDone&&now>1500)||now>150000){if(++last>5)break;}else last=0;}
  const all=[...D].map(([i,t])=>{const [a,l]=G[i],tile=r.tiles.at(a,l);return [g.valueOfTile(tile),t];}).filter(x=>isFinite(x[0])).sort((x,y)=>x[0]-y[0]);
  const best=all.slice(0,Math.ceil(all.length*.05)).map(x=>x[1]).sort((x,y)=>x-y),end=Math.max(...all.map(x=>x[1])),half=all.map(x=>x[1]).sort((x,y)=>x-y)[all.length>>1];let h=0;for(const [v] of all)h=(h*31+Math.round(v*10))|0;
  return {n:all.length,bestTile:all[0][1],best80:best[Math.floor(best.length*.8)],half,end,h};},L);
 console.log(`${count} ${size} ${mbit}Mbit  best tile ${(r.bestTile/1000).toFixed(1)}  80% of the best area ${(r.best80/1000).toFixed(1)}  half the map ${(r.half/1000).toFixed(1)}  end ${(r.end/1000).toFixed(1)}  (${r.n}/${r.h})`);
 await b.close();server.close();});
