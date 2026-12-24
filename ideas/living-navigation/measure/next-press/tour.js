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

 await press("start","#directionSwitch",labels[0][0]);await p.waitForTimeout(12000);
 const peek=()=>p.evaluate(()=>JSON.stringify({...globalThis.LIM,unpacked:undefined}));console.log("after start",await peek());
 const seen={};
 for(const [name,lon,lat,zoom] of [["Germany",10.3,51.1,4.9],["Spain",-3.7,40.4,5],["Norway",10,61,5],["Germany",10.3,51.1,4.9],["Berlin",13.4,52.52,9],["Munich",11.57,48.13,9],["Paris",2.35,48.85,9],["Madrid",-3.7,40.4,9],["Berlin",13.4,52.52,9],["Munich",11.57,48.13,9],["Germany",10.3,51.1,4.9],["Spain",-3.7,40.4,5]]){
  await p.evaluate(()=>{globalThis.LIM&&(LIM.gone=0,LIM.goneCoarse=0,LIM.small=0)});bytes=0;
  const r=await p.evaluate(async([lon,lat,zoom])=>{const g=germanyTravelTimes,m=g.map,W=q=>new Promise(k=>setTimeout(k,q)),at=performance.now();m.jumpTo({center:[lon,lat],zoom});let ok=0;for(;;){await W(20);const n=performance.now()-at,d=g.regionMap.drawn(),done=g.regionMap.isComplete()&&d&&d.coloured===d.count&&d.count>0;if(!done)ok=0;else if(!ok)ok=n;if(ok&&n-ok>500||n>60000)return ok||60000;}},[lon,lat,zoom]);
  await p.waitForTimeout(5000);
  console.log((seen[name]?"again ":"first ")+name.padEnd(9),(r/1000).toFixed(2)+" s",(bytes/1e6).toFixed(2)+" MB",await peek());seen[name]=1;}
 await b.close();server.close();});
