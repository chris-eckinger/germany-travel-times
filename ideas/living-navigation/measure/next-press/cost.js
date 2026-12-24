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

 const mode=process.argv[6]||"stay", me=b.process?null:null;
 const kids=()=>{const all=fs.readdirSync("/proc").filter(x=>/^\d+$/.test(x)).map(x=>{try{const t=fs.readFileSync(`/proc/${x}/stat`,"utf8"),c=t.slice(t.lastIndexOf(")")+2).split(" ");return [+x,+c[1],+c[11]+ +c[12]];}catch(e){return null;}}).filter(Boolean),mine=new Set([process.pid]);for(let k=0;k<6;k++)for(const [x,q] of all)if(mine.has(q))mine.add(x);mine.delete(process.pid);return all.filter(x=>mine.has(x[0]));};
 const cpu=()=>kids().reduce((s,x)=>s+x[2],0)/100;
 const renderer=()=>{let best=0;for(const [x] of kids())try{if(!fs.readFileSync(`/proc/${x}/cmdline`,"utf8").includes("--type=renderer"))continue;const m=/^Pss:\s+(\d+)/m.exec(fs.readFileSync(`/proc/${x}/smaps_rollup`,"utf8"));if(m)best=Math.max(best,+m[1]/1024);}catch(e){}return best;};
 let peak=0,now=0;const timer=setInterval(()=>{now=renderer();peak=Math.max(peak,now);},300);
 if(await p.evaluate(()=>!document.getElementById("panel").classList.contains("collapsed")))await p.evaluate(()=>document.getElementById("panelHeader").click());
 const open=()=>p.evaluate(()=>document.getElementById("panelHeader").click()), F=()=>p.evaluate(()=>(globalThis.FORESEEN||[]).map(x=>[Math.round(x[0]),x[1].split("|").slice(1).join("|")]));
 if(mode==="busy"){                     // the panel is opened while the first search runs, and a place is added while the guess runs
  await p.evaluate(l=>[...document.querySelectorAll("#directionSwitch button")].find(b=>b.textContent.includes(l)).click(),labels[0][0]);await p.waitForTimeout(700);const t=await p.evaluate(()=>performance.now());await open();
  const done=await p.evaluate(async()=>{while(!germanyTravelTimes.isComplete())await new Promise(q=>setTimeout(q,10));return performance.now();});await p.waitForTimeout(6000);
  console.log(size,count,"panel at",Math.round(t),"own map complete at",Math.round(done),"guesses begun at",JSON.stringify(await F()));
  await open();await p.waitForTimeout(500);
  const q=await p.evaluate(async()=>{const g=germanyTravelTimes,s=[];const id=setInterval(()=>{const x=g.regionMap.state.searching;s.push(x?x.key.split("|").slice(1,3).join("|"):"-");},10);await new Promise(q=>setTimeout(q,10));document.getElementById("panelHeader").click();await new Promise(q=>setTimeout(q,900));s.push("PRESS Sunday");[...document.querySelectorAll("#kindOfDaySwitch button")].find(b=>b.textContent.includes("Sunday")).click();await new Promise(q=>setTimeout(q,1500));clearInterval(id);return s.filter((x,i)=>x!==s[i-1]);});console.log("  searches in order:",q.join("  >  "));
 }else{
  await press("start","#directionSwitch",labels[0][0]);await p.waitForTimeout(4000);const before=peak,rest=now;peak=0;let c=cpu(),t0=Date.now();
  await open();await p.waitForTimeout(mode==="press"?6000:mode==="late"?26000:32000);const used=cpu()-c,p1=peak,r1=now;
  const f=await F();peak=0;let more="";const c2=cpu();if(mode!=="stay"){await press("direction","#directionSwitch",labels[0][1]);more=`  peak after the press ${Math.round(peak)}, computing for the press ${(cpu()-c2).toFixed(1)} s`;}
  console.log(`${size} ${count} ${mode}: MB peak until complete ${Math.round(before)}, at rest ${Math.round(rest)}, panel open: peak ${Math.round(p1)}, at rest ${Math.round(r1)}${more}; computing ${used.toFixed(1)} s; guesses ${f.length}`);
 }
 clearInterval(timer);
 await b.close();server.close();});
