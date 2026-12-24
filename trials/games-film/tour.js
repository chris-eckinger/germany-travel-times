// Flights over 14 countries on the trial page: how long after landing the view is complete, how much of it is coloured at landing, memory.
//     node tour.js SITE phone|laptop JUMPS ["?noroot"]
// SITE: a copy of docs/ whose trial/page.js has sampler.js.txt pasted in before its last line. Settings by environment:
// DUR milliseconds of a flight (600), HURRY=1 three quick flights before each, SWIPE=1 drags instead of flights,
// SLOW=1 every file 150 ms late and at 1.5 MB/s, NOBG=1 no street map, WAIT milliseconds before the first flight.
const fs=require("fs"),path=require("path"),http=require("http"),{chromium}=require("playwright");
const [folder,size="phone",seconds="45",query=""]=process.argv.slice(2);
const SIZES={laptop:{viewport:{width:1366,height:800}},phone:{viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true}};
const TYPES={".js":"text/javascript",".html":"text/html",".css":"text/css",".json":"application/json",".wasm":"application/wasm"};
const serve=()=>new Promise(d=>{const s=http.createServer((q,r)=>{let f=path.join(folder,decodeURIComponent(new URL(q.url,"http://x").pathname).replace(/\/$/,"/index.html"));fs.readFile(f,(e,b)=>{setTimeout(()=>{r.writeHead(e?404:200,{"content-type":TYPES[path.extname(f)]||"application/octet-stream"});r.end(e?"":b)},process.env.SLOW?150+(b?b.length:0)/1500:0)})}).listen(0,"127.0.0.1",()=>d(s))});
const parent=p=>{try{return +fs.readFileSync(`/proc/${p}/stat`,"utf8").split(") ").pop().split(" ")[1]}catch{return 0}};
const ours=p=>{for(let a=p;a>1;a=parent(a))if(a===process.pid)return true;return false};
function rss(){let m=0;for(const p of fs.readdirSync("/proc")){if(!/^\d+$/.test(p))continue;try{if(!fs.readFileSync(`/proc/${p}/cmdline`,"utf8").includes("--type=renderer")||!ours(+p))continue;m=Math.max(m,+fs.readFileSync(`/proc/${p}/status`,"utf8").match(/VmRSS:\s+(\d+)/)[1]/1024)}catch{}}return Math.round(m)}
const STOPS=[[52.5,13.4,10.5],[48.1,11.6,9],[59.3,18.0,10],[53.3,-6.3,9.5],[50.1,14.4,11],[55.7,12.6,9],[52.1,5.1,10.5],[60.2,24.9,10],[50.9,4.4,9.5],[59.9,10.8,10],[53.55,10,11.5],[51,10,6],[56.95,24.1,10],[49.6,6.1,10],[50.1,8.7,10.5],[63.4,10.4,9],[59.4,24.7,10.5],[57.7,12,9.5],[51.2,6.8,10.5],[64.1,-21.9,9]];
(async()=>{const s=await serve(),b=await chromium.launch(),c=await b.newContext(SIZES[size]),p=await c.newPage(),err=[];p.on("pageerror",e=>err.push(e.message));p.on("crash",()=>err.push("CRASH"));
 const cdp=await c.newCDPSession(p);let peak=0;const w=setInterval(()=>{peak=Math.max(peak,rss())},150);
 if(process.env.NOBG)await c.route(/openfreemap/,r=>r.abort());await p.goto(`http://127.0.0.1:${s.address().port}/trial/${query}`);await p.waitForFunction(()=>prototypePage.marks.finished,null,{timeout:45000,polling:100});
 const m=await p.evaluate(()=>({colours:prototypePage.marks.firstColours|0,view:prototypePage.marks.finished|0}));const first=peak,start=rss();await p.waitForTimeout(+process.env.WAIT||3000);
 const jumps=[],curve=[];const t0=Date.now();let n=0;
 while(n<+seconds){const [la,lo,z]=STOPS[n++%STOPS.length];if(process.env.HURRY)for(const k of [3,7,11]){const h=STOPS[(n+k)%STOPS.length];await p.evaluate(async h=>{const m=prototypePage.map;await new Promise(r=>{m.once("moveend",r);m.flyTo({center:[h[1],h[0]],zoom:h[2],duration:300})});await new Promise(r=>setTimeout(r,60))},h)}
  if(process.env.SWIPE){if(n===1){await p.evaluate(()=>{prototypePage.map.jumpTo({center:[9,51.5],zoom:9});});await p.waitForTimeout(3000)}
 const dirs=[[-1,0],[-1,0],[0,-1],[0,-1],[1,0],[1,0],[0,1],[1,0]][n%8];const x0=195-dirs[0]*120,y0=480-dirs[1]*170;
 await p.evaluate(()=>{globalThis.landed=0;prototypePage.map.once("moveend",()=>{landed=performance.now()})});
 await p.mouse.move(x0,y0);await p.mouse.down();for(let k=1;k<=8;k++){await p.mouse.move(x0+dirs[0]*30*k,y0+dirs[1]*42*k);await p.waitForTimeout(12)}await p.mouse.up();
 jumps.push(await p.evaluate(async()=>{const wait=ms=>new Promise(r=>setTimeout(r,ms));while(!landed)await wait(5);const at0=prototypePage.sample();while(!prototypePage.isDone()&&performance.now()-landed<15000)await wait(10);const ms=Math.round(performance.now()-landed);await wait(250);const end=prototypePage.sample();let f=0,h=0;end.forEach((e,i)=>{if(e<0||e>90)return;f++;if(at0[i]>=0&&at0[i]<90)h++});return [ms,f?[Math.round(100*h/f),0,0]:null]}));curve.push(rss());continue}
  jumps.push(await p.evaluate(async([la,lo,z,dur])=>{const map=prototypePage.map,t=performance.now();let landed=0,seen=0;
   const wait=ms=>new Promise(r=>setTimeout(r,ms));map.once("moveend",()=>{landed=performance.now()});map.flyTo({center:[lo,la],zoom:z,duration:+dur});
   while(!landed)await wait(10);await wait(0);
   // anything coloured where we land? (grey or empty share of the middle of the screen)
   const full=()=>prototypePage.isDone();const g=prototypePage.sample;const at0=g();
   while(!full()&&performance.now()-landed<15000)await wait(10);const ms=Math.round(performance.now()-landed);await wait(250);const end=g();let fin=0,had=0,same=0,near=0;end.forEach((e,i)=>{if(e<0||e>90)return;fin++;const a=at0[i];if(a>=0&&a<90){had++;if(a===e)same++;if(Math.abs(a-e)<=1)near++}});return [ms,fin?[Math.round(100*had/fin),Math.round(100*same/fin),Math.round(100*near/fin)]:null]},[la,lo,z,process.env.DUR||1500]));
  curve.push(rss());await p.waitForTimeout(400)}
 clearInterval(w);const heap=await cdp.send("Runtime.getHeapUsage");const held=[];for(const k of p.workers())try{held.push(await k.evaluate(async()=>globalThis.held?await held():(()=>{const o={heap:performance.memory&&Math.round(performance.memory.usedJSHeapSize/1e6)};const w=self.worker;if(w){o.keys=Object.keys(w);let raw=0,n=0;for(const m of Object.values(w.workerSources||{}))for(const t of Object.values(m))for(const src of Object.values(t)){for(const x of Object.values(src.loaded||{})){n++;raw+=(x.rawTileData&&x.rawTileData.byteLength)||0}}o.loaded=n;o.rawMB=Math.round(raw/1e6)}return o})()))}catch{}
 await cdp.send("HeapProfiler.collectGarbage");await p.waitForTimeout(500);const after=rss();
 const page=await p.evaluate(()=>{let t=0,cor=0,cn=0,min=0;for(const [,c] of prototypePage.chunks)for(const n of "abc"){const x=c[n];if(!x)continue;if(x.geometry){t+=x.geometry.count;if(x.geometry.corners){cn+=x.geometry.corners.size;for(const v of x.geometry.corners.values())cor+=v.byteLength}}for(const v of x.minutes.values())min+=v.byteLength}return{tiles:t,corners:cn,cornerMB:cor/1e6|0,minutesMB:min/1e6|0,extra:globalThis.trialExtra||null}});
 const times=jumps.map(j=>j[0]).sort((a,b)=>a-b);
 console.log(JSON.stringify({folder:path.basename(folder),size,...m,jumps:n,median:times[times.length>>1],p90:times[Math.floor(times.length*.9)],firstPeak:first,start,peak,after,curve,jumpsMs:jumps.map(j=>j[0]),shares:jumps.map(j=>j[1]),heapMB:Math.round(heap.usedSize/1e6),heapBacking:Math.round((heap.backingStorageSize||0)/1e6),page,held,err}));
 await b.close();s.close()})();
