// Times the switch of direction and what is painted meanwhile. Usage: node other-side-switch.mjs off|on PLACES ZOOM WAIT_MS
// Needs web/ together with the data of docs/trial on a local server, port 8133.
import pw from "playwright"; const [,,mode,n="1",zoom="",look="4000"]=process.argv; const b=await pw.chromium.launch(); const c=await b.newContext({viewport:{width:1366,height:768}}); const p=await c.newPage(); p.on("pageerror",e=>console.log("ERR",e.message.slice(0,300)));
await p.goto("http://localhost:8133/index.html#trials=1&ahead="+mode); await p.waitForFunction(()=>globalThis.germanyTravelTimes&&germanyTravelTimes.isReady&&germanyTravelTimes.isReady()&&germanyTravelTimes.regionMap.isComplete(),null,{timeout:20000,polling:50});
const pts=[[51.3184,9.4896],[51.3455,12.3821],[53.553,10.006],[48.784,9.182],[50.943,6.959]].slice(0,+n);
const jump=async(la,lo,z)=>{await p.evaluate(([la,lo,z])=>germanyTravelTimes.map.jumpTo({center:[lo,la],zoom:z}),[la,lo,z]);await p.waitForTimeout(350)};
for(const [la,lo] of pts){await jump(la,lo,9);const xy=await p.evaluate(([la,lo])=>{const q=germanyTravelTimes.map.project([lo,la]),r=germanyTravelTimes.map.getContainer().getBoundingClientRect();return [q.x+r.left,q.y+r.top]},[la,lo]);await p.mouse.click(...xy);await p.waitForTimeout(250);await p.click("#addPlaceButton");await p.waitForTimeout(150)}
await jump(zoom?51.3184:51.2,zoom?9.4896:10.4,zoom?+zoom:5.6);
await p.waitForFunction(()=>germanyTravelTimes.countedPlaces()>0&&germanyTravelTimes.regionMap.isComplete(),null,{timeout:25000,polling:20});
await p.waitForTimeout(+look);
const sw=(label)=>p.evaluate(async(label)=>{const g=germanyTravelTimes,r=g.regionMap;const snap=()=>{const m=new Map();for(const [reg,held] of r.chunks)for(const k of ["a","b","c"]){const v=held[k]&&r.valuesOf(held[k]);if(v)m.set(reg+k,g.regionMap&&Float32Array.from(v))}return m};
 const cut=(v)=>v!==v?99:Math.floor(v/60);const before=snap(),ready=r.isAheadReady?r.isAheadReady():null;const seen=[];let last=r.drawn();
 const button=[...document.querySelectorAll("button")].find(x=>x.textContent.includes(label));const t=performance.now();button.click();const block=performance.now()-t;
 let done=0;while(performance.now()-t<20000){await new Promise(x=>requestAnimationFrame(x));const d=r.drawn();if(d!==last){last=d;seen.push([Math.round(performance.now()-t),Math.round(100*d.coloured/Math.max(1,d.count))]);if(r.isComplete()&&d.coloured===d.count){done=performance.now()-t;break}}}
 const after=snap();let same=0,all=0,big=0;for(const [k,v] of before){const w=after.get(k);if(!w)continue;for(let i=0;i<v.length;i++){all++;const d=Math.abs(cut(v[i])-cut(w[i]));if(!d)same++;}}
 let s=0;for(const v of after.values())for(let i=0;i<v.length;i+=1)s=(Math.imul(s,31)+(v[i]===v[i]?Math.round(v[i]*100):-1))>>>0;
 return {label,ready,click:Math.round(block),done:Math.round(done),paints:seen.slice(0,8).map(x=>x.join("ms:")+"%").join(" "),anotherHour:(100*(1-same/Math.max(1,all))).toFixed(1)+"%",tiles:all,sum:s}},label);
const o1=await sw("→ to the places"); await p.waitForTimeout(1500); const o2=await sw("← from the places");
const mem=await p.evaluate(()=>Math.round(germanyTravelTimes.regionMap.state.searchMegabytes||0));
console.log(mode,"places",n,"zoom",zoom||5.6); for(const o of [o1,o2])console.log("  ",JSON.stringify(o)); await b.close();
