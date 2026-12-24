// What does each next press cost? bytes from the server, seconds to first colours and to the complete view.  node next.js <docs> phone|laptop places mbit
const { chromium, devices } = require("playwright"), http=require("http"), fs=require("fs"), path=require("path");
const [root,size,count,mbit]=process.argv.slice(2), T={".js":"text/javascript",".html":"text/html",".css":"text/css",".wasm":"application/wasm",".json":"application/json",".svg":"image/svg+xml"};
let bytes=0,files=[];
const server=http.createServer((q,r)=>{let f=path.join(root,decodeURIComponent(q.url.split("?")[0]));if(f.endsWith("/"))f+="index.html";fs.stat(f,(e,s)=>{if(e||!s.isFile()){r.writeHead(404);return r.end();}const m=/bytes=(\d+)-(\d*)/.exec(q.headers.range||""),h={"content-type":T[path.extname(f)]||"application/octet-stream","accept-ranges":"bytes","cache-control":"max-age=3600"};let a=0,b=s.size-1;if(m){a=+m[1];if(m[2])b=Math.min(b,+m[2]);h["content-range"]=`bytes ${a}-${b}/${s.size}`;}h["content-length"]=b-a+1;bytes+=b-a+1;files.push(path.basename(f));r.writeHead(m?206:200,h);fs.createReadStream(f,{start:a,end:b}).pipe(r);});});
server.listen(0,async()=>{
 const b=await chromium.launch({args:["--host-resolver-rules=MAP tiles.openfreemap.org 127.0.0.1:9, MAP photon.komoot.io 127.0.0.1:9"]}), c=await b.newContext(size==="phone"?{...devices["Pixel 7"]}:{viewport:{width:1366,height:900}}), p=await c.newPage(); p.on("pageerror",e=>console.log("ERR",e.message));
 if(+mbit){const cdp=await c.newCDPSession(p);await cdp.send("Network.enable");await cdp.send("Network.emulateNetworkConditions",{offline:false,latency:40,downloadThroughput:mbit*125000,uploadThroughput:mbit*125000});}
 await p.goto(`http://127.0.0.1:${server.address().port}/trial/`); await p.waitForFunction(()=>globalThis.germanyTravelTimes&&germanyTravelTimes.isReady(),null,{timeout:120000}); await p.waitForTimeout(3000);
 const L=[["Kassel",51.3127,9.4797],["Frankfurt",50.107,8.663],["Leipzig",51.345,12.381],["Koeln",50.943,6.959]].slice(0,+count||1);
 await p.evaluate(async L=>{const g=germanyTravelTimes,r=g.regionMap;g.map.jumpTo({center:[9.2,50.4],zoom:6.6});await r.tiles.bring(L.map(x=>[x[1],x[2]]));g.state.places=L.map(([name,a,o])=>{const tile=r.tiles.at(a,o);return {identifierText:r.tiles.idText(tile),tile,name,weight:1}});
  globalThis.C=[];setInterval(()=>{const d=r.drawn();C.push([performance.now(),d?d.coloured:0,d?d.count:0,r.isComplete(),d?d.at:0]);},20);},L);
 const press=async(name,sel,label)=>{bytes=0;files=[];const at=await p.evaluate(([s,l])=>{C.length=0;const x=[...document.querySelectorAll(s+" button")].find(b=>b.textContent.includes(l));if(!x)return -1;const n=performance.now();x.click();return n;},[sel,label]);if(at<0){console.log(name,"no button",await p.evaluate(s=>document.querySelector(s)&&document.querySelector(s).textContent,sel));return;}
  await p.waitForFunction(at=>{const l=C.slice(-15);return l.length===15&&l.every(x=>x[3]&&x[2]&&x[1]===x[2]&&x[4]>at)},at,{timeout:180000,polling:100}).catch(()=>console.log("timeout"));
  const r=await p.evaluate(at=>{const f=C.find(x=>x[1]&&x[4]>at),ok=x=>x[3]&&x[1]===x[2]&&x[4]>at;let k=C.length-1;while(k>0&&ok(C[k-1]))k--;return [f?f[0]-at:-1,C[k][0]-at]},at);const inTime=bytes;await p.waitForTimeout(6000);
  console.log(`${name.padEnd(22)} first ${(r[0]/1000).toFixed(2)} complete ${(r[1]/1000).toFixed(2)} s  MB ${(inTime/1e6).toFixed(2)} +later ${((bytes-inTime)/1e6).toFixed(2)}  ${[...new Set(files)].slice(0,3).join(" ")}`);};
 await p.waitForTimeout(500);
 const labels=await p.evaluate(()=>["#directionSwitch","#kindOfDaySwitch","#ticketSwitch"].map(s=>[...document.querySelectorAll(s+" button")].map(b=>b.textContent.trim())));console.log(JSON.stringify(labels));

 await press("start","#directionSwitch",labels[0][0]);await p.waitForTimeout(5000);
 for(const [name,lat,lon] of [["Eisenach",50.976,10.32],["Berlin",52.52,13.4],["Passau",48.57,13.45],["Emden",53.367,7.206]]){
  await p.evaluate(()=>germanyTravelTimes.map.jumpTo({center:[10.3,51.1],zoom:innerWidth<600?4.9:5.7}));await p.waitForTimeout(6000);
  bytes=0;files=[];
  const r=await p.evaluate(async([lat,lon])=>{const g=germanyTravelTimes,m=g.map,W=q=>new Promise(k=>setTimeout(k,q));const at=performance.now();m.easeTo({center:[lon,lat],zoom:10.3,duration:700});let moved=0,ok=0,grey=0;for(;;){await W(20);const n=performance.now()-at;if(n<750)continue;const d=g.regionMap.drawn(),done=g.regionMap.isComplete()&&d&&d.coloured===d.count&&d.zoom>10;if(!done)ok=0;else if(!ok)ok=n;if(ok&&n-ok>500||n>60000)return ok-700;}},[lat,lon]);
  console.log(size,mbit+"Mbit",name,"complete",(r/1000).toFixed(2),"s after landing; MB",(bytes/1e6).toFixed(2),[...new Set(files)].slice(0,4).join(" "));}
 await b.close();server.close();});
