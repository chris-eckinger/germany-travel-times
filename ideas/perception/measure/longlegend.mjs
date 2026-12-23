import { createRequire } from "module"; const pw=createRequire(import.meta.url)("playwright");
const counts=(process.argv[2]||"14,49").split(","),[w,h]=process.argv[3]==="phone"?[390,844]:[1200,800];
const b=await pw.chromium.launch({args:["--host-resolver-rules=MAP photon.komoot.io 127.0.0.1:9"]});
const spots=[];for(let i=0;i<49;i++)spots.push([47.9+(i*0.618034%1)*6.2,7.4+(i*0.7548777%1)*6.4]);
for(const n of counts){const p=await(await b.newContext({viewport:{width:w,height:h},isMobile:w<500,hasTouch:w<500})).newPage();p.on("pageerror",e=>console.log("ERROR",e.message));
await p.goto(`http://localhost:${process.env.PORT}/trial/`);await p.waitForFunction(()=>globalThis.germanyTravelTimes&&germanyTravelTimes.isReady(),null,{timeout:60000});await p.waitForTimeout(1500);
await p.evaluate(()=>germanyTravelTimes.map.jumpTo({center:[10.4,51.2],zoom:5.4}));await p.waitForTimeout(1500);
await p.evaluate(()=>{const e=document.getElementById("legendTitle");globalThis.log=[];const t0=performance.now();let last="",H=0;new MutationObserver(()=>{const s=e.textContent,box=e.getBoundingClientRect().height;if(s!==last){log.push([Math.round(performance.now()-t0),s.replace(/, .*/,""),Math.round(box)]);last=s;}}).observe(e,{childList:true,characterData:true,subtree:true});});
await p.evaluate(async l=>{const g=germanyTravelTimes,r=g.regionMap;await r.tiles.bring(l);g.state.places=l.map(([a,o],i)=>{const tile=r.tiles.at(a,o);return tile<0||tile===undefined?null:{identifierText:r.tiles.idText(tile),tile,name:"P"+i,weight:1};}).filter(Boolean);[...document.querySelectorAll("button")].find(x=>x.textContent.includes("→ to the places")).click();},spots.slice(0,+n));
await p.waitForTimeout(500);await p.waitForFunction(()=>document.body.dataset.busy==="no",null,{timeout:400000,polling:200});await p.waitForTimeout(800);
const l=await p.evaluate(()=>log),places=await p.evaluate(()=>germanyTravelTimes.state.places.length);
let flips=0,back=0,prev=-1;for(let i=1;i<l.length;i++){if(/at least/.test(l[i][1])!==/at least/.test(l[i-1][1]))flips++;}
for(const [,s] of l){const m=s.match(/(\d+) of your/);if(m){if(+m[1]<prev)back++;prev=+m[1];}}
console.log(`== ${n} asked, ${places} placed, ${process.argv[3]||"laptop"}: ${l.length} wordings, "at least" on/off ${flips} times, number went back ${back}, heights ${[...new Set(l.map(x=>x[2]))]}, last ${l.at(-1)}`);
console.log(l.slice(0,24).map(x=>x[0]+" "+x[1]).join("\n"));await p.close();}
await b.close();
