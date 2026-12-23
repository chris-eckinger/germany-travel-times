import { createRequire } from "module"; const pw=createRequire("/opt/x.js")("playwright"); const port=process.env.PORT;
const b=await pw.chromium.launch({args:["--host-resolver-rules=MAP tiles.openfreemap.org 127.0.0.1:9, MAP photon.komoot.io 127.0.0.1:9"]});
const c=await b.newContext({viewport:{width:1366,height:900}}); const p=await c.newPage(); p.on("pageerror",e=>console.log("ERR",e.message));
await p.goto(`http://localhost:${port}/trial/`); await p.waitForFunction(()=>globalThis.germanyTravelTimes&&germanyTravelTimes.isReady(),null,{timeout:90000}); await p.waitForTimeout(3000);
await p.evaluate(async()=>{const g=germanyTravelTimes,r=g.regionMap;g.map.jumpTo({center:[8.68,50.11],zoom:10});await r.tiles.bring([[50.107,8.663]]);const tile=r.tiles.at(50.107,8.663);g.state.places=[{identifierText:r.tiles.idText(tile),tile,name:"Frankfurt",weight:1}];[...document.querySelectorAll("button")].find(x=>x.textContent.includes("→ to the places")).click();});
await p.waitForTimeout(9000);
const cdp=await c.newCDPSession(p); await cdp.send("Emulation.setCPUThrottlingRate",{rate:4});
// Per frame: the look of the button (its filter) and whether it is the chosen one. The time of a frame counts from the press.
await p.evaluate(()=>{globalThis.watch=(text)=>{const e=[...document.querySelectorAll("button")].find(x=>x.offsetParent&&x.textContent.trim()===text);const look=()=>getComputedStyle(e).filter+"|"+getComputedStyle(e).backgroundColor;const before=look();globalThis.R=null;e.addEventListener("pointerdown",(ev)=>{const t0=ev.timeStamp;const f=()=>{if(look()!==before){const ch=new MessageChannel();ch.port1.onmessage=()=>{R=performance.now()-t0;};ch.port2.postMessage(0);}else requestAnimationFrame(f);};requestAnimationFrame(f);},{once:true,capture:true});const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2];};});
const out={};for(let i=0;i<4;i++)for(const t of ["Friday","← from the places","Saturday","→ to the places"]){const [x,y]=await p.evaluate(t=>watch(t),t);await p.mouse.move(x,y);await p.waitForTimeout(100);await p.mouse.down();await p.waitForTimeout(90);await p.mouse.up();await p.waitForTimeout(3500);const r=await p.evaluate(()=>R);(out[t]=out[t]||[]).push(r===null?"-":Math.round(r));}
console.log(port,JSON.stringify(out));
await p.mouse.down;await b.close();
