// How evenly does the bar of a long list move, and how good would "about N s left" be?  PORT=... node left.mjs 46 laptop [slower]
import { createRequire } from "module"; const pw=createRequire(import.meta.url)("playwright");
const n=+process.argv[2],phone=process.argv[3]==="phone",rate=+process.argv[4]||1,[w,h]=phone?[390,844]:[1200,800];
const b=await pw.chromium.launch({args:["--host-resolver-rules=MAP photon.komoot.io 127.0.0.1:9"]});
const spots=[];for(let i=0;i<49;i++)spots.push([47.9+(i*0.618034%1)*6.2,7.4+(i*0.7548777%1)*6.4]);
const p=await(await b.newContext({viewport:{width:w,height:h},isMobile:phone,hasTouch:phone})).newPage();
await p.goto(`http://localhost:${process.env.PORT}/trial/`);await p.waitForFunction(()=>globalThis.germanyTravelTimes&&germanyTravelTimes.isReady(),null,{timeout:60000});
await p.evaluate(()=>germanyTravelTimes.map.jumpTo({center:[10.4,51.2],zoom:5.4}));await p.waitForTimeout(1500);
await p.evaluate(async l=>{const g=germanyTravelTimes,r=g.regionMap;await r.tiles.bring(l);globalThis.log=[];globalThis.t0=performance.now();globalThis.timer=setInterval(()=>{const f=r.listProgress();log.push([(performance.now()-t0)/1000,f?f.fraction:-1,document.getElementById("statusLine").textContent]);},100);g.state.places=l.map(([a,o],i)=>{const tile=r.tiles.at(a,o);return tile<0||tile===undefined?null:{identifierText:r.tiles.idText(tile),tile,name:"P"+i,weight:1};}).filter(Boolean);[...document.querySelectorAll("button")].find(x=>x.textContent.includes("→ to the places")).click();},spots.slice(0,n));
await p.waitForTimeout(600);await p.waitForFunction(()=>document.body.dataset.busy==="no",null,{timeout:500000,polling:200});
const l=await p.evaluate(()=>{clearInterval(timer);return log;}),end=l.at(-1)[0];
console.log(`== ${n} ${process.argv[3]} done after ${end.toFixed(1)} s`);
for(let q=0.05;q<1;q+=0.1){const x=l.find(x=>x[0]>=q*end);const guess=x[1]>0?x[0]/x[1]-x[0]:NaN;console.log(`at ${x[0].toFixed(1)} s  bar ${(x[1]*100).toFixed(0)}%  true left ${(end-x[0]).toFixed(0)} s  guess ${guess.toFixed(0)} s  ${x[2]}`);}
await b.close();
