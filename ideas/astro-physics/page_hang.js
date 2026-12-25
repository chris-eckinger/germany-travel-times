// Does a search that is released just before it is needed leave the map blank? In accessArrived() of regionmap.js, before searchNext(), put:
//     if (globalThis.releaseNow && search) { globalThis.releaseNow = false; globalThis.wasReleased = true; endSearch(); }
//     node blank.js FOLDER_WITH_docs phone|laptop SLOWER places outprefix
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const [folder,size,slower,count,out]=process.argv.slice(2);
const T={'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.wasm':'application/wasm'};
const S={laptop:{viewport:{width:1366,height:800}},phone:{viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true}};
const P=[[52.525,13.369,'Berlin'],[53.553,10.006,'Hamburg'],[50.107,8.663,'Frankfurt'],[48.14,11.558,'München']].slice(0,+count).map(([a,b,n])=>({identifierText:'',name:n,weight:1,point:[Math.round(a*1e7),Math.round(b*1e7)]}));
(async()=>{
 const server=http.createServer((q,r)=>{const f=path.join(folder,decodeURIComponent(new URL(q.url,'http://x').pathname).replace(/\/$/,'/index.html'));fs.readFile(f,(e,d)=>{r.writeHead(e?404:200,{'content-type':T[path.extname(f)]||'application/octet-stream'});r.end(e?'':d);});}).listen(0,'127.0.0.1');
 await new Promise(r=>server.once('listening',r));
 const b=await chromium.launch(),c=await b.newContext(S[size]),p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
 await c.addInitScript(P=>{if(location.protocol!=='about:'&&!localStorage.getItem('travel-times-trial-v1'))localStorage.setItem('travel-times-trial-v1',JSON.stringify({places:P,prepareViews:false}));},P);
 const s=await c.newCDPSession(p);await s.send('Emulation.setCPUThrottlingRate',{rate:+slower});
 await p.goto(`http://127.0.0.1:${server.address().port}/trial/${process.env.HASH||''}`);
 await p.waitForFunction(()=>globalThis.germanyTravelTimes&&germanyTravelTimes.isComplete()&&germanyTravelTimes.countedPlaces()>0,null,{timeout:120000,polling:200});
 await p.waitForTimeout(4000);

 const r=await p.evaluate(async()=>{const G=germanyTravelTimes,R=G.regionMap,sleep=m=>new Promise(r=>setTimeout(r,m)),out=[];
  const press=(q,n)=>document.querySelector(q).querySelectorAll('button')[n].click(),until=async(f,m)=>{const t=performance.now();while(!f()&&performance.now()-t<m)await sleep(10);return f();};
  for(const day of [1,2,3]){press('#kindOfDaySwitch',day);await until(()=>!G.isComplete(),1000);await until(()=>G.isComplete()&&!R.state.searching,20000);await sleep(300);
   globalThis.wasReleased=false;globalThis.releaseNow=true;const t=performance.now();press('#directionSwitch',day%2);await sleep(100);const ok=await until(()=>G.isComplete(),15000);
   out.push((globalThis.wasReleased?'released in the gap: ':'not hit: ')+(ok?'complete after '+Math.round(performance.now()-t)+' ms':'STUCK after 15 s'));globalThis.releaseNow=false;}
  return out;});
 console.log(size,slower+'x',r.join(' | '));
 await b.close();server.close();
})();
