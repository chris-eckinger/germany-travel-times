// How evenly long does the same press take, and how long when a place comes back?   PORT=... PHONE=0|1 SLOW=1|4 STAY=milliseconds node even.mjs
import { createRequire } from "module"; const pw=createRequire(import.meta.url)("playwright");const b=await pw.chromium.launch({args:["--host-resolver-rules=MAP photon.komoot.io 127.0.0.1:9"]});
const P={Frankfurt:[50.107,8.663],Rostock:[54.078,12.131],Meiningen:[50.572,10.415],Husum:[54.473,9.057],Berlin:[52.525,13.369],Koeln:[50.943,6.959],Muenster:[51.957,7.635],Goerlitz:[51.147,14.979]};
const slow=+(process.env.SLOW||1),phone=process.env.PHONE==="1",c=await b.newContext({viewport:phone?{width:390,height:844}:{width:1200,height:800},isMobile:phone,hasTouch:phone}),p=await c.newPage();p.on("pageerror",e=>console.log("ERR",e.message));
await p.goto(`http://localhost:${process.env.PORT}/trial/`);await p.waitForFunction(()=>globalThis.germanyTravelTimes&&germanyTravelTimes.isReady(),null,{timeout:120000});await p.evaluate(()=>germanyTravelTimes.map.jumpTo({center:[10.4,51.2],zoom:5.6}));await p.waitForTimeout(6000);
if(slow>1){const s=await c.newCDPSession(p);await s.send("Emulation.setCPUThrottlingRate",{rate:slow});}
const all={};for(let round=0;round<2;round++)for(const [n,q] of Object.entries(P)){
 const r=await p.evaluate(async q=>{const g=germanyTravelTimes,r=g.regionMap;await r.tiles.bring([q]);const tile=r.tiles.at(...q);const t=x=>[...document.querySelectorAll("button")].find(y=>y.textContent.includes(x));g.state.places=[{identifierText:r.tiles.idText(tile),tile,name:"P",weight:1}];const was=g.pictureMark();const t0=performance.now();t("→ to the places").click();t("← from the places").click();let first=0;for(;;){await new Promise(requestAnimationFrame);const now=performance.now()-t0;if(!first&&g.drawn()&&g.pictureMark()!==was)first=now;if(now>100&&g.isComplete()&&document.body.dataset.busy==="no")return[first,now];if(now>90000)return[first,-1];}},q);
 (all[n]||(all[n]=[])).push(r);await p.waitForTimeout(+process.env.STAY);}
console.log("kept",JSON.stringify(await p.evaluate(()=>germanyTravelTimes.regionMap.usageOfKept())));
for(const [n,l] of Object.entries(all))console.log(n.padEnd(10),l.map(([a,z])=>`${(a/1000).toFixed(2)}/${(z/1000).toFixed(2)}`).join("  "));
for(const at of [1]){const f=Object.values(all).map(l=>l[0][at]/1000).sort((a,b)=>a-b);console.log(at?"complete":"first colours","first round: shortest",f[0].toFixed(2),"middle",f[f.length>>1].toFixed(2),"longest",f.at(-1).toFixed(2));}
await b.close();
