// A place is chosen and the map moved a moment later: does the page still finish?  PORT=... node move.mjs phone|laptop
import { createRequire } from "module"; const pw=createRequire(import.meta.url)("playwright");
const phone=process.argv[2]==="phone",[w,h]=phone?[390,844]:[1200,800],b=await pw.chromium.launch({args:["--host-resolver-rules=MAP photon.komoot.io 127.0.0.1:9"]});let bad=0;
for(const wait of [0,50,150,300,600,1000]){const p=await(await b.newContext({viewport:{width:w,height:h},isMobile:phone,hasTouch:phone})).newPage();
 await p.goto(`http://localhost:${process.env.PORT}/trial/`);await p.waitForFunction(()=>globalThis.germanyTravelTimes&&germanyTravelTimes.isReady(),null,{timeout:60000});
 await p.evaluate(()=>germanyTravelTimes.map.jumpTo({center:[8.66,50.11],zoom:9}));await p.waitForTimeout(3000);
 await p.evaluate(async([at,wait])=>{const g=germanyTravelTimes,r=g.regionMap;await r.tiles.bring([at]);const tile=r.tiles.at(...at);g.state.places=[{identifierText:r.tiles.idText(tile),tile,name:"Frankfurt",weight:1}];[...document.querySelectorAll("button")].find(x=>x.textContent.includes("→ to the places")).click();setTimeout(()=>g.map.jumpTo({center:[11.55,48.14],zoom:7}),wait);},[[50.107,8.663],wait]);
 await p.waitForTimeout(1500+wait);const end=await p.waitForFunction(()=>germanyTravelTimes.regionMap.state.failure||germanyTravelTimes.isComplete()&&document.body.dataset.busy==="no",null,{timeout:40000}).then(()=>p.evaluate(()=>germanyTravelTimes.regionMap.state.failure||"finished")).catch(()=>"NOT FINISHED");
 if(end!=="finished")bad++;console.log(`moved after ${wait} ms: ${end}`);await p.context().close();}
console.log("faults",bad);await b.close();
