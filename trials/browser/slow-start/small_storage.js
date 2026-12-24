// Incognito-like contexts of Chromium (nothing on disk) with little storage, or none at all, at phone size: is the map finished, also after a reload?
const [,,folder,...ks]=process.argv,{chromium}=require("playwright"),path=require("path"),{serve,address}=require(path.join(__dirname,"../../../checks/site/serve.js"));
(async()=>{const server=await serve(folder),b=await chromium.launch();let bad=0;
for(const q of ks){const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true}),p=await c.newPage(),errors=[];p.on("pageerror",e=>errors.push(e.message.slice(0,90)));
 if(q==="none")await c.addInitScript(()=>{Object.defineProperty(globalThis,"indexedDB",{get(){throw new DOMException("no","SecurityError")}});Object.defineProperty(globalThis,"localStorage",{get(){throw new DOMException("no","SecurityError")}});Object.defineProperty(navigator,"storage",{value:undefined})});
 else{const s=await c.newCDPSession(p);await s.send("Storage.overrideQuotaForOrigin",{origin:address.replace(/\/$/,""),quotaSize:Math.round(+q*1e6)})}
 const done=()=>p.waitForFunction(()=>{const g=globalThis.germanyTravelTimes;return g&&g.isReady()&&g.state.places.length===1&&g.isComplete()},null,{timeout:60000}).then(()=>true,()=>false),out=[];
 for(let i=0;i<2;i++){const from=Date.now();await p.goto(address+"?n="+i+"#new=1");await p.waitForFunction(()=>globalThis.germanyTravelTimes&&germanyTravelTimes.isReady(),null,{timeout:30000}).catch(()=>{});
  if(!await p.evaluate(()=>germanyTravelTimes.state.places.length)){await p.evaluate(()=>{const m={lng:13.369,lat:52.525};germanyTravelTimes.map.fire("click",{lngLat:m,point:germanyTravelTimes.map.project(m),originalEvent:new MouseEvent("click")})});await p.waitForFunction(()=>!document.getElementById("addPlaceButton").disabled,null,{timeout:20000}).catch(()=>{});await p.evaluate(()=>document.getElementById("addPlaceButton").click())}
  const ok=await done();if(!ok)bad++;out.push((ok?"done ":"NOT DONE ")+((Date.now()-from)/1000).toFixed(1)+" s");await p.waitForTimeout(4000)}
 console.log("storage",q==="none"?"refused":q+" MB",out.join(", again: "),errors.join(";"));await c.close()}
await b.close();server.kill();process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
