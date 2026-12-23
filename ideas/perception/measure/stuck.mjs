import { createRequire } from "module"; const pw=createRequire(import.meta.url)("playwright");
const b=await pw.chromium.launch({args:["--host-resolver-rules=MAP photon.komoot.io 127.0.0.1:9"]});let bad=0;
for(const [w,h] of [[1200,800],[390,844]]){const p=await(await b.newContext({viewport:{width:w,height:h},hasTouch:w<500,isMobile:w<500})).newPage();p.on("pageerror",e=>{bad++;console.log("ERROR",e.message);});
const ready=()=>p.waitForFunction(()=>globalThis.germanyTravelTimes&&germanyTravelTimes.isReady(),null,{timeout:60000});
const done=async(what)=>{await p.waitForTimeout(400);await p.waitForFunction(()=>document.body.dataset.busy==="no",null,{timeout:120000});await p.waitForTimeout(700);const t=await p.evaluate(()=>document.getElementById("legendTitle").textContent);if(/so far/.test(t))bad++;console.log(w,what,"|",t);};
const press=t=>p.evaluate(t=>[...document.querySelectorAll("button")].find(x=>x.textContent.includes(t)).click(),t);
await p.goto(`http://localhost:${process.env.PORT}/trial/`);await ready();
await p.evaluate(async()=>{const g=germanyTravelTimes,r=g.regionMap,l=[["Frankfurt",50.107,8.663],["Hamburg",53.553,10.006],["Munich",48.14,11.558]];await r.tiles.bring(l.map(x=>[x[1],x[2]]));g.state.places=l.map(([n,a,o])=>{const tile=r.tiles.at(a,o);return{identifierText:r.tiles.idText(tile),tile,name:n,weight:1};});[...document.querySelectorAll("button")].find(x=>x.textContent.includes("→ to the places")).click();});await done("three places");
await press("Longest trip");await done("longest");await press("On average");await done("average");await press("from the places");await done("other direction");await press("Sunday");await done("Sunday");
await p.evaluate(()=>germanyTravelTimes.map.jumpTo({center:[8.66,50.11],zoom:10}));await done("zoomed in");await p.evaluate(()=>germanyTravelTimes.map.jumpTo({center:[2.35,48.85],zoom:6}));await done("moved to France");
await p.reload();await ready();await done("reloaded");await p.close();}
console.log("faults",bad);await b.close();
