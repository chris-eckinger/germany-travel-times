// How long the map is without colours after a change of direction or day, at phone or laptop size.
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
 const watch=async(name,sel,n)=>{
  const h=p.evaluate(async([sel,n])=>{
   const G=germanyTravelTimes,b=document.querySelector(sel).querySelectorAll('button')[n],t0=performance.now(),rows=[];b.click();
   const share=()=>{const d=G.drawn();return d&&d.count?Math.round(100*d.coloured/d.count):-1;};let last='';
   while(performance.now()-t0<60000){await new Promise(r=>setTimeout(r,50));const done=G.isComplete(),v=share()+(done?' done':'');if(v!==last){rows.push([Math.round(performance.now()-t0),v]);last=v;}if(done&&performance.now()-t0>300)break;}
   return {label:b.textContent,rows};},[sel,n]);
  if(out){await p.waitForTimeout(700);await p.screenshot({path:`${out}-${name}.png`});}
  const r=await h;console.log(size,slower+'x',count,'places |',name,r.label,'|',r.rows.map(x=>x.join('ms ')).join(', '));await p.waitForTimeout(3000);};
 if(out)await p.screenshot({path:`${out}-before.png`});
 await watch('direction','#directionSwitch',1);await watch('day','#kindOfDaySwitch',+(process.env.DAY||3));await watch('directionBack','#directionSwitch',0);
 await b.close();server.close();
})();
