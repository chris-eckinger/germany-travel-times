import { createRequire } from "module"; const pw=createRequire(import.meta.url)("playwright");
const rate=+process.argv[2]||1,b=await pw.chromium.launch({args:["--host-resolver-rules=MAP photon.komoot.io 127.0.0.1:9"]});
for(const [n1,a,n2,c] of [["Frankfurt",[50.107,8.663],"Hamburg",[53.553,10.006]],["Munich",[48.14,11.558],"Berlin",[52.525,13.369]]]){
const p=await(await b.newContext({viewport:{width:900,height:800}})).newPage();
await p.goto(`http://localhost:${process.env.PORT}/trial/`);await p.waitForFunction(()=>globalThis.germanyTravelTimes&&germanyTravelTimes.isReady(),null,{timeout:60000});
await p.evaluate(()=>{const m=germanyTravelTimes.map;m.jumpTo({center:[10.4,51.2],zoom:5.4});});await p.waitForTimeout(2500);
const cdp=await p.context().newCDPSession(p);if(rate>1)await cdp.send("Emulation.setCPUThrottlingRate",{rate});
const add=(n,[lat,lng])=>p.evaluate(async([n,lat,lng])=>{const g=germanyTravelTimes,r=g.regionMap;await r.tiles.bring([[lat,lng]]);const tile=r.tiles.at(lat,lng);g.state.places=[...g.state.places,{identifierText:r.tiles.idText(tile),tile,name:n,weight:1}];[...document.querySelectorAll("button")].find(x=>x.textContent.includes("→ to the places")).click();},[n,lat,lng]);
await add(n1,a);await p.waitForTimeout(200);await p.waitForFunction(()=>document.body.dataset.busy==="no",null,{timeout:120000});await p.waitForTimeout(500);
await p.evaluate(([lat,lng])=>{globalThis.seen=[];const t0=performance.now(),m=germanyTravelTimes.map;let last="";m.on("render",()=>{const q=m.project([lng+0.12,lat+0.05]),gl=m.getCanvas().getContext("webgl2")||m.getCanvas().getContext("webgl"),k=devicePixelRatio,o=new Uint8Array(4);gl.readPixels(Math.round(q.x*k),gl.drawingBufferHeight-Math.round(q.y*k),1,1,gl.RGBA,gl.UNSIGNED_BYTE,o);const legend=[...document.querySelectorAll("strong,b,div,p,span")].filter(e=>!e.children.length&&/^To /.test(e.textContent)&&/except/.test(e.textContent)).map(e=>e.textContent).join("|").slice(0,40),s=o.slice(0,3).join()+" "+legend;if(s!==last){seen.push(Math.round(performance.now()-t0)+" "+s);last=s;}});},a);
await add(n2,c);await p.waitForTimeout(200);await p.waitForFunction(()=>document.body.dataset.busy==="no",null,{timeout:120000});await p.waitForTimeout(800);
console.log("x"+rate,n1,"then",n2);console.log("  "+(await p.evaluate(()=>seen)).join("\n  "));await p.close();}
await b.close();
