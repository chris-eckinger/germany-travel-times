import { createRequire } from "module"; const pw=createRequire("/opt/x.js")("playwright"); const port=process.env.PORT||8000,shot=process.argv[2];
const b=await pw.chromium.launch({args:["--host-resolver-rules=MAP tiles.openfreemap.org 127.0.0.1:9, MAP photon.komoot.io 127.0.0.1:9"]});
const all=[["Frankfurt",50.107,8.663],["Koeln",50.943,6.959],["Leipzig",51.345,12.381]];
for(const n of [1,3]){const p=await(await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true})).newPage();p.on("pageerror",e=>console.log("ERR",e.message));
await p.goto(`http://localhost:${port}/trial/`);await p.waitForFunction(()=>globalThis.germanyTravelTimes&&germanyTravelTimes.isReady(),null,{timeout:120000});
await p.evaluate(async(L)=>{const g=germanyTravelTimes,r=g.regionMap;g.map.jumpTo({center:[9.2,50.4],zoom:6.6});await r.tiles.bring(L.map(x=>[x[1],x[2]]));globalThis.C=[];globalThis.Z=performance.now();setInterval(()=>{const d=r.drawn();C.push([Math.round(performance.now()-Z),document.getElementById("statusLine").textContent,d.count>0&&d.coloured===d.count&&r.isComplete(),document.body.dataset.busy]);},30);
g.state.places=L.map(([name,a,o])=>{const tile=r.tiles.at(a,o);return {identifierText:r.tiles.idText(tile),tile,name,weight:1}});[...document.querySelectorAll("button")].find(x=>x.textContent.includes("→ to the places")).click();},all.slice(0,n));
if(shot){await p.waitForFunction(()=>document.getElementById("statusLine").textContent.startsWith("Ready"),null,{timeout:100000,polling:20});await p.screenshot({path:shot+n+".png"});console.log("cut off:",await p.evaluate(()=>{const e=document.getElementById("statusLine");return e.scrollWidth>e.clientWidth}));}
await p.waitForFunction(()=>{const l=C.slice(-60);return l.length===60&&l.every(x=>x[3]==="no"&&x[2])},null,{timeout:150000,polling:100});
console.log(n,"places",JSON.stringify(await p.evaluate(()=>{const o=[];let last="";let wrong=0;for(let i=1;i<C.length;i++){const x=C[i];if(x[1].startsWith("Ready")&&!x[2])wrong+=x[0]-C[i-1][0];if(x[1]!==last){o.push(x[0]+" "+x[1]);last=x[1];}}return {o,readyThoughUnfinishedMs:wrong};})));await p.context().close();}
await b.close();
