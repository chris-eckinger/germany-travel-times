// Does the status line say "finished" while the map is not?  PORT=... node cadence.mjs [phone]
import { createRequire } from "module"; const pw=createRequire("/opt/x.js")("playwright"); const port=process.env.PORT||8000,phone=process.argv[2]==="phone";
const b=await pw.chromium.launch({args:["--host-resolver-rules=MAP tiles.openfreemap.org 127.0.0.1:9, MAP photon.komoot.io 127.0.0.1:9"]});
const all=[["Frankfurt",50.107,8.663],["Koeln",50.943,6.959],["Leipzig",51.345,12.381],["Berlin",52.525,13.369],["Muenchen",48.14,11.56],["Hamburg",53.5528,10.0067]];
for(const n of [1,3,6]){const p=await(await b.newContext(phone?{viewport:{width:390,height:844},hasTouch:true,isMobile:true}:{viewport:{width:1366,height:900}})).newPage();p.on("pageerror",e=>console.log("ERR",e.message));
await p.goto(`http://localhost:${port}/trial/`);await p.waitForFunction(()=>globalThis.germanyTravelTimes&&germanyTravelTimes.isReady(),null,{timeout:120000});await p.waitForTimeout(2000);
await p.evaluate(async(L)=>{const g=germanyTravelTimes,r=g.regionMap;g.map.jumpTo({center:[9.2,50.4],zoom:6.6});await r.tiles.bring(L.map(x=>[x[1],x[2]]));
 globalThis.C=[];globalThis.Z=performance.now();setInterval(()=>{const d=r.drawn();C.push([Math.round(performance.now()-Z),document.body.dataset.busy,d.coloured,d.count,r.isComplete(),document.getElementById("statusLine").textContent]);},50);
 g.state.places=L.map(([name,a,o])=>{const tile=r.tiles.at(a,o);return {identifierText:r.tiles.idText(tile),tile,name,weight:1}});[...document.querySelectorAll("button")].find(x=>x.textContent.includes("→ to the places")).click();},all.slice(0,n));
let done=true;await p.waitForFunction(()=>{const l=C.slice(-40);return l.length===40&&l.every(x=>x[1]==="no"&&x[4]&&x[3]&&x[2]===x[3])},null,{timeout:150000,polling:200}).catch(()=>done=false);
const step=async(name)=>{const r=await p.evaluate(()=>{const o=[];let last="";for(const x of C){const k=x[1]+"|"+(x[3]&&x[2]===x[3]&&x[4])+"|"+x[5];if(k!==last){o.push(x[0]+" ms "+(x[1]==="yes"?"busy":"AT REST")+", tiles "+x[2]+"/"+x[3]+(x[4]?" complete":"")+", \""+x[5].slice(0,48)+"\"");last=k;}}let early=0;for(let i=1;i<C.length;i++)if(C[i][1]==="no"&&!(C[i][3]&&C[i][2]===C[i][3]&&C[i][4]))early+=C[i][0]-C[i-1][0];C.length=0;Z=performance.now();return {o,early};});console.log(`== ${phone?"phone":"laptop"}, ${n} places, ${name}: at rest though unfinished ${r.early} ms${done?"":" (NOT FINISHED)"}`);console.log("  "+r.o.join("\n  "));};
await step("first");
await p.evaluate(()=>{C.length=0;Z=performance.now();germanyTravelTimes.map.jumpTo({center:[11.5,48.6],zoom:8.2});});await p.waitForTimeout(400);
await p.waitForFunction(()=>{const l=C.slice(-40);return l.length===40&&l.every(x=>x[1]==="no"&&x[4]&&x[3]&&x[2]===x[3])},null,{timeout:150000,polling:200}).catch(()=>done=false);await step("map moved");await p.context().close();}
await b.close();
