const {chromium,devices}=require('playwright'),serve=require('./serve.js');
(async()=>{for(const size of ['laptop','phone'])for(const kind of ['yardstick','live']){const s=await serve(50,20),b=await chromium.launch(),c=await b.newContext(size==='phone'?devices['Pixel 7']:{viewport:{width:1366,height:768}}),p=await c.newPage();
 await p.addInitScript(()=>{for(const k of ['germany-travel-times-v1','travel-times-v1'])if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify({places:[{identifierText:'',name:'Berlin',weight:1,point:[525250000,133690000]}],prepareViews:false,direction:'from'}))});
 await p.goto(`http://localhost:${s.port}/${kind==='yardstick'?'speed-test/reference/index.html':''}`);await p.waitForFunction(()=>globalThis.germanyTravelTimes&&germanyTravelTimes.map,null,{timeout:60000});await p.waitForTimeout(1000);await p.evaluate(z=>germanyTravelTimes.map.jumpTo({center:[10.4,51.2],zoom:z}),size==='phone'?4.9:5.6);await p.waitForTimeout(37000);
 const d=await c.newCDPSession(p);await d.send('Profiler.enable');
 for(const [name,f] of [['drag',"germanyTravelTimes.map.panBy([-600,250],{duration:3000,easing:t=>t})"],['zoom',"germanyTravelTimes.map.easeTo({center:[13.4,52.5],zoom:9.5,duration:2500})"]]){
 await d.send('Profiler.start');const from=Date.now();await p.evaluate(f+';0');await p.waitForTimeout(name==='drag'?3000:2500);const {profile}=await d.send('Profiler.stop');const m={},id=new Map(profile.nodes.map(n=>[n.id,n]));let sum=0;
 profile.samples.forEach((x,i)=>{const n=id.get(x).callFrame,k=n.functionName+' '+n.url.split('/').pop().split('?')[0]+':'+n.lineNumber,t=profile.timeDeltas[i]/1000;m[k]=(m[k]||0)+t;sum+=t});
 const paints=kind==='live'?await p.evaluate(()=>{const a=[...(germanyTravelTimes.tiles.marks||germanyTravelTimes.regionMap?.state?.marks||{}).paints||[]].slice(-20).map(Math.round);return a}).catch(e=>e.message.slice(0,80)):'';
 console.log(size,kind,name,Math.round(sum),JSON.stringify(Object.entries(m).sort((a,b)=>b[1]-a[1]).slice(0,9).map(([k,t])=>k+' '+Math.round(t))),JSON.stringify(paints));await p.waitForTimeout(4000)}
 await b.close();s.close()}})();
