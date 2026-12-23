// Adds a place while the other direction is being prepared; time and peak memory (Linux). Usage as other-side-switch.mjs
// Needs web/ together with the data of docs/trial on a local server, port 8133.
import pw from "playwright"; const [,,mode,n="1",zoom="",look="4000"]=process.argv; const b=await pw.chromium.launch(); const c=await b.newContext({viewport:{width:1366,height:768}}); const p=await c.newPage(); p.on("pageerror",e=>console.log("ERR",e.message.slice(0,300)));
await p.goto("http://localhost:8133/index.html#trials=1&ahead="+mode); await p.waitForFunction(()=>globalThis.germanyTravelTimes&&germanyTravelTimes.isReady&&germanyTravelTimes.isReady()&&germanyTravelTimes.regionMap.isComplete(),null,{timeout:20000,polling:50});
const pts=[[51.3184,9.4896],[51.3455,12.3821],[53.553,10.006],[48.784,9.182],[50.943,6.959]].slice(0,+n);
const jump=async(la,lo,z)=>{await p.evaluate(([la,lo,z])=>germanyTravelTimes.map.jumpTo({center:[lo,la],zoom:z}),[la,lo,z]);await p.waitForTimeout(350)};
for(const [la,lo] of pts){await jump(la,lo,9);const xy=await p.evaluate(([la,lo])=>{const q=germanyTravelTimes.map.project([lo,la]),r=germanyTravelTimes.map.getContainer().getBoundingClientRect();return [q.x+r.left,q.y+r.top]},[la,lo]);await p.mouse.click(...xy);await p.waitForTimeout(250);await p.click("#addPlaceButton");await p.waitForTimeout(150)}
await jump(zoom?51.3184:51.2,zoom?9.4896:10.4,zoom?+zoom:5.6);
await p.waitForFunction(()=>germanyTravelTimes.countedPlaces()>0&&germanyTravelTimes.regionMap.isComplete(),null,{timeout:25000,polling:20});
await p.waitForTimeout(+look);
const add=async(la,lo)=>{const xy=await p.evaluate(([la,lo])=>{const q=germanyTravelTimes.map.project([lo,la]),r=germanyTravelTimes.map.getContainer().getBoundingClientRect();return [q.x+r.left,q.y+r.top]},[la,lo]);await p.mouse.click(...xy);await p.waitForTimeout(200);return p.evaluate(async()=>{const g=germanyTravelTimes,r=g.regionMap,k=g.state.places.length,s=r.state.searching&&r.state.searching.job.direction;const t=performance.now();document.querySelector("#addPlaceButton").click();while(performance.now()-t<20000){await new Promise(x=>requestAnimationFrame(x));if(g.countedPlaces()===k+1&&r.isComplete())return [s,Math.round(performance.now()-t)]}return "timeout"})};
const added=await add(50.5,8.7);await p.waitForTimeout(6000);
const cdp=await b.newBrowserCDPSession(),{processInfo}=await cdp.send("SystemInfo.getProcessInfo");const fs=await import("fs");let peak=0;for(const q of processInfo)if(q.type==="renderer")peak=Math.max(peak,+/VmHWM:\s+(\d+)/.exec(fs.readFileSync(`/proc/${q.id}/status`,"utf8"))[1]);
console.log(mode,"places",n,"look",look,"direction being searched, ms until second place is in:",JSON.stringify(added),"peak MB",Math.round(peak/1024)); await b.close();
