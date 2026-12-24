// Does the area around the chosen place get its colours early, though the view is centred elsewhere?  PORT=... node own.mjs phone|laptop [runs]
// Run it on a page without and with patches/own-first.patch. "own" only differs from "now" on a test page that keeps both orders and picks one by globalThis.ownFirst.
import { createRequire } from "module"; import fs from "fs"; const pw=createRequire(import.meta.url)("playwright");
const phone=process.argv[2]==="phone",runs=+process.argv[3]||1,[w,h]=phone?[390,844]:[1200,800],b=await pw.chromium.launch({args:["--host-resolver-rules=MAP photon.komoot.io 127.0.0.1:9"]});
const med=a=>a.sort((x,y)=>x-y)[Math.floor(a.length/2)];
for(const [name,at] of [["Freiburg",[47.997,7.842]],["Rostock",[54.078,12.131]],["Passau",[48.574,13.451]],["Kassel (middle)",[51.313,9.447]]])for(const kind of ["now","own"]){const out=[];
for(let i=0;i<runs;i++){const c=await b.newContext({viewport:{width:w,height:h},isMobile:phone,hasTouch:phone,serviceWorkers:"block"}),p=await c.newPage();p.on("pageerror",e=>console.log("ERROR",e.message));
if(kind==="own")await p.addInitScript(()=>{globalThis.ownFirst=true;});
await p.goto(`http://localhost:${process.env.PORT}/trial/`);await p.waitForFunction(()=>globalThis.germanyTravelTimes&&germanyTravelTimes.isReady(),null,{timeout:120000});
await p.evaluate(()=>germanyTravelTimes.map.jumpTo({center:[10.4,51.2],zoom:innerWidth<500?4.7:5.6}));await p.waitForTimeout(2500);
await p.evaluate(async([name,at])=>{const g=germanyTravelTimes,r=g.regionMap;await r.tiles.bring([at]);const tile=r.tiles.at(...at),region=r.regionOfTile?r.regionOfTile(tile):null;globalThis.log=[];const t0=performance.now();
 globalThis.timer=setInterval(()=>{const now=(performance.now()-t0)/1000;for(const [q,held] of r.chunks)for(const k of ["a","b","c"])if(held[k]&&held[k].colours&&!log.some(x=>x[1]===q&&x[2]===k))log.push([now,q,k]);},50);
 globalThis.own=Math.floor(tile/(2 ** 19));
 g.state.places=[{identifierText:r.tiles.idText(tile),tile,name,weight:1}];[...document.querySelectorAll("button")].find(x=>x.textContent.includes("→ to the places")).click();globalThis.t0=t0;},[name,at]);
await p.waitForFunction(()=>log.length>0,null,{timeout:200000});await p.waitForFunction(()=>germanyTravelTimes.isComplete()&&document.body.dataset.busy==="no",null,{timeout:300000});
out.push(await p.evaluate(()=>{clearInterval(timer);const of=log.filter(x=>x[1]===own).map(x=>x[0]);return [log[0][0],Math.min(...of),Math.max(...of),(performance.now()-t0)/1000,log.findIndex(x=>x[1]===own)+1,log.length];}));await c.close();}
console.log(`${name.padEnd(16)} ${kind} | first colours ${med(out.map(x=>x[0])).toFixed(1)} | own area ${med(out.map(x=>x[1])).toFixed(1)} (as number ${out.map(x=>x[4]).join("/")} of ${out[0][5]}) | finished ${med(out.map(x=>x[3])).toFixed(1)}   [own: ${out.map(x=>x[1].toFixed(1))}] [end: ${out.map(x=>x[3].toFixed(1))}]`);}
await b.close();
