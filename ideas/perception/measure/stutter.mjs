// Does the map stutter under the finger while the page calculates? The map is dragged steadily; every gap between two pictures and every long piece of work on the page's thread is noted.
// PORT=... PAGE=/ [CPU=4] node stutter.mjs [runs]
import { createRequire } from "module"; const pw=createRequire(import.meta.url)("playwright");
const b=await pw.chromium.launch({args:["--host-resolver-rules=MAP photon.komoot.io 127.0.0.1:9"]}),runs=Number(process.argv[2]||3),cpu=Number(process.env.CPU||1),all={rest:[],calculating:[],"at rest again":[]};
const q=(l,f)=>{const s=[...l].sort((a,c)=>a-c);return s.length?s[Math.min(s.length-1,Math.floor(f*s.length))]:0;};
for(let run=1;run<=runs;run++){const c=await b.newContext({viewport:{width:390,height:700}}),p=await c.newPage();p.on("pageerror",e=>console.log("PAGE ERROR",e.message.slice(0,200)));
 await p.addInitScript(()=>{globalThis.LONG=[];new PerformanceObserver(l=>{for(const e of l.getEntries())LONG.push([e.startTime,e.duration]);}).observe({type:"long-animation-frame",buffered:true});});
 await p.goto(`http://localhost:${process.env.PORT}${process.env.PAGE||"/"}`);await p.waitForFunction(()=>globalThis.germanyTravelTimes&&germanyTravelTimes.isReady(),null,{timeout:120000});
 if(cpu>1){const s=await c.newCDPSession(p);await s.send("Emulation.setCPUThrottlingRate",{rate:cpu});}
 if(process.env.PROFILE){const s=await c.newCDPSession(p);await s.send("Profiler.enable");await p.exposeFunction("PROFILE",async w=>{if(w==="on"){await s.send("Profiler.start");return;}const{profile}=await s.send("Profiler.stop"),own=new Map(),step=profile.timeDeltas;const name=new Map(profile.nodes.map(n=>[n.id,n.callFrame.functionName+" "+n.callFrame.url.split("/").pop().split("?")[0]+":"+n.callFrame.lineNumber]));profile.samples.forEach((id,k)=>own.set(name.get(id),(own.get(name.get(id))||0)+step[k]/1000));console.log("   own time, ms:",[...own].sort((a,c)=>c[1]-a[1]).slice(0,14).map(([n,t])=>n+" "+t.toFixed(0)).join(" | "));});}
 const r=await p.evaluate(async()=>{const g=germanyTravelTimes,m=g.map,rm=g.regionMap,z=ms=>new Promise(y=>setTimeout(y,ms));
  m.jumpTo({center:[8.7,50.1],zoom:9});await z(9000);
  const canvas=m.getCanvasContainer(),fire=(type,X,Y,to)=>to.dispatchEvent(new MouseEvent(type,{bubbles:true,cancelable:true,clientX:X,clientY:Y,button:0,buttons:type==="mouseup"?0:1,view:window}));
  const drag=async(ms,go=()=>true)=>{const gaps=[],from=performance.now(),box=canvas.getBoundingClientRect(),cx=box.left+box.width/2,cy=box.top+box.height*.45,centre=m.getCenter();let last=null,on=true,moves=0;const count=()=>{moves++;};m.on("move",count);
   fire("mousedown",cx,cy,canvas);const step=now=>{if(last!==null)gaps.push(now-last);last=now;const a=(now-from)/1000*Math.PI/2;fire("mousemove",cx+90*Math.sin(a),cy+60*Math.sin(2*a),document);if(on)requestAnimationFrame(step);};requestAnimationFrame(step);while(performance.now()-from<ms&&go())await z(50);on=false;await z(60);fire("mouseup",cx,cy,document);m.off("move",count);const to=performance.now();await z(300);m.jumpTo({center:centre});await z(500);return{gaps,from,to,moves};};
  globalThis.DRAG=drag;
  const press=t=>[...document.querySelectorAll("button")].find(x=>x.textContent.trim().includes(t)).click();
  const rest=await drag(6000);
  const places=[[50.107,8.663],[48.137,11.575]];await rm.tiles.bring(places);g.state.places=places.map((q,i)=>{const tile=rm.tiles.at(...q);return{identifierText:rm.tiles.idText(tile),tile,name:"P"+i,weight:1};});press("→ to the places");press("← from the places");
  const calculating=await drag(60000,()=>!g.isComplete()||rm.searchesLeft());await z(6000);if(globalThis.PROFILE)await globalThis.PROFILE('on');const again=await drag(6000);if(globalThis.PROFILE)await globalThis.PROFILE('off');return{rest,calculating,"at rest again":again};});
 for(const k in all){all[k].push(r[k]);const x=r[k],s=(x.to-x.from)/1000;console.log(`run ${run} ${k}: ${s.toFixed(1)} s, ${x.gaps.length} pictures, ${x.moves} moves, gap middle ${q(x.gaps,.5).toFixed(0)}, 95% ${q(x.gaps,.95).toFixed(0)}, longest ${Math.max(...x.gaps).toFixed(0)} ms; gaps over 50 ms ${x.gaps.filter(v=>v>50).length}, over 100 ${x.gaps.filter(v=>v>100).length}, over 200 ${x.gaps.filter(v=>v>200).length}`);}
 await c.close();}
await b.close();
