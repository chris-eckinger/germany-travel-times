const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const [folder,size,out,hash,places,...spots]=process.argv.slice(2);
const T={'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.wasm':'application/wasm'};
const S={laptop:{viewport:{width:1366,height:800}},phone:{viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true}};
const P=places.split(';').map((x,i)=>{const [a,b,n]=x.split(',');return {identifierText:'',name:n||'Place '+(i+1),weight:1,point:[Math.round(a*1e7),Math.round(b*1e7)]};});
(async()=>{
 const server=http.createServer((q,r)=>{const f=path.join(folder,decodeURIComponent(new URL(q.url,'http://x').pathname).replace(/\/$/,'/index.html'));fs.readFile(f,(e,d)=>{r.writeHead(e?404:200,{'content-type':T[path.extname(f)]||'application/octet-stream'});r.end(d);});}).listen(0);
 await new Promise(r=>server.once('listening',r));
 const b=await chromium.launch(),c=await b.newContext(S[size]),p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
 await c.addInitScript(([P,process_dir,process_day])=>{if(location.protocol!=='about:'&&!localStorage.getItem('travel-times-v1'))localStorage.setItem('travel-times-v1',JSON.stringify({places:P,prepareViews:false,direction:process_dir,kindOfDay:process_day}));},[P,process.env.DIR||'from',process.env.DAY||'weekday']);
 await p.goto(`http://127.0.0.1:${server.address().port}/${hash}`);let k=0;
 const done=()=>p.waitForFunction(()=>globalThis.germanyTravelTimes&&germanyTravelTimes.isComplete()&&germanyTravelTimes.countedPlaces()>0,null,{timeout:120000,polling:200}).catch(()=>console.log('NOT COMPLETE'));
 await p.waitForFunction(()=>globalThis.germanyTravelTimes,null,{timeout:60000});
 for(const s of spots){const [a,o,z]=s.split(',').map(Number);
  await p.evaluate(()=>{const x=document.getElementById('selectionClose');if(x.offsetParent)x.click();});await p.evaluate(([a,o,z])=>germanyTravelTimes.map.jumpTo({center:[o,a],zoom:z}),[a,o,z||9]);await p.waitForTimeout(800);await done();
  const box=await p.evaluate(([a,o])=>{const q=germanyTravelTimes.map.project([o,a]),r=document.getElementById('map').getBoundingClientRect();return [q.x+r.left,q.y+r.top];},[a,o]);
  await p.mouse.click(...box);await p.waitForTimeout(1500);await done();await p.waitForTimeout(2500);
  console.log(s,'|',(await p.evaluate(()=>[document.getElementById('selectionName').textContent,document.getElementById('selectionValues').innerText.replace(/\n+/g,' / ')].join(' | '))));
  console.log('   ',await p.evaluate(()=>{const j=globalThis.lastJourneys||[],h=globalThis.lastHours||[];let worst=0,out=[];for(let q=0;q<24;q++){let sum=0,ok=true;for(let x=q*3600;x<(q+1)*3600;x+=5){let a=null;for(let k=0;k<j.length;k+=2)if(j[k]>=x){a=j[k+1];break;}if(a===null){ok=false;break;}sum+=Math.min(a-x,86400);}if(ok){const d=Math.abs(sum/720/60-h[q]);worst=Math.max(worst,d);out.push(d.toFixed(1));}else out.push('-');}return 'against the page, minutes off per hour: '+out.join(' ')+' | journeys '+j.length/2+' | first ones '+j.slice(0,60).filter((x,i)=>i%2===0).map(x=>Math.floor(x/3600)+':'+String(Math.floor(x%3600/60)).padStart(2,'0')).join(' ');}));await p.screenshot({path:`${out}-${k++}.png`});}
 await b.close();server.close();})();
