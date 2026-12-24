const {chromium,devices}=require('playwright'),serve=require('./serve.js'),fs=require('fs'),{execSync}=require('child_process');
const [,,size,line,scenario,rounds]=process.argv,L={fast:[50,20],mobile:[10,60]}[line];
const P={Berlin:[525250000,133690000],Cologne:[509430000,69590000],Munich:[481400000,115580000],Hamburg:[535530000,100060000],Leipzig:[513450000,123820000],Stuttgart:[487840000,91820000],Hanover:[523770000,97410000],Nuremberg:[494460000,110820000],Dortmund:[515180000,74590000],Erfurt:[509720000,110380000]};
const names=Object.keys(P);
const inside=(cfg)=>{ if(location.protocol==='about:')return; if(cfg.places)for(const k of ['germany-travel-times-v1','travel-times-v1'])if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify({places:cfg.places,prepareViews:false,direction:'from'}));
 const c=document.createElement('canvas');c.width=c.height=48;const x=c.getContext('2d',{willReadFrequently:true});const Y=globalThis.yard={shots:[],t0:0,viewSet:false,ready:0};
 Y.canvas=()=>{const g=globalThis.germanyTravelTimes;if(!g||!g.map)return null;if(g.mapView)return g.mapView.hexagonCanvas;const s=g.map.getStyle&&g.map.isStyleLoaded!==undefined?Object.keys(g.map.getStyle()?.sources||{}).map(k=>g.map.getSource(k)).find(s=>s&&s.canvas):null;return s?s.canvas:null};
 Y.isDone=()=>{const g=globalThis.germanyTravelTimes;try{return !!(g&&g.tiles&&g.countedPlaces()>=1&&g.countedPlaces()>=(Y.need||1)&&g.isComplete()&&(!g.isRefining||!g.isRefining()))}catch{return false}};
 Y.begin=()=>{Y.shots=[];Y.t0=performance.now();Y.done=0;Y.quiet=0;const k=Y.canvas();if(k&&k.width){x.clearRect(0,0,48,48);x.drawImage(k,0,0,48,48);Y.shots.push([0,'',x.getImageData(0,0,48,48).data])}};
 const look=()=>{const g=globalThis.germanyTravelTimes;try{if(g&&g.map&&!Y.viewSet&&cfg.view){Y.viewSet=true;Y.ready=performance.now();g.map.jumpTo({center:cfg.view.slice(0,2),zoom:cfg.view[2]})}
  const k=Y.canvas();if(k&&k.width){x.clearRect(0,0,48,48);x.drawImage(k,0,0,48,48);const d=x.getImageData(0,0,48,48).data;Y.shots.push([performance.now()-Y.t0,k.width+'x'+k.height,d])}
  const now=performance.now()-Y.t0;const bar=document.getElementById('progressBar');if(bar&&!bar.classList.contains('busy')&&Y.isDone()){if(!Y.quiet)Y.quiet=now}else Y.quiet=0;if(Y.isDone()){if(!Y.done)Y.done=now}else Y.done=0;}catch(e){Y.err=String(e)} setTimeout(look,60)};setTimeout(look,0);
 // compares every picture with the last one: when were half / nearly all of the points that changed as they stay?
 Y.sum=()=>{const s=Y.shots;if(!s.length)return null;const e=s[s.length-1][2],col=(d,i)=>d[i+3]>40&&Math.max(d[i],d[i+1],d[i+2])-Math.min(d[i],d[i+1],d[i+2])>30;const same=(a,i)=>Math.abs(a[i]-e[i])+Math.abs(a[i+1]-e[i+1])+Math.abs(a[i+2]-e[i+2])<70&&Math.abs(a[i+3]-e[i+3])<90;
  const pts=[];for(let i=0;i<e.length;i+=4)if(col(e,i))pts.push(i);const chg=pts.filter(i=>!same(s[0][2],i));const share=(d,l)=>l.length?l.filter(i=>same(d,i)).length/l.length:1;const f=(q)=>{let t=0;for(const o of s)if(share(o[2],chg)<q)t=o[0];return Math.round(t)};
  const firstAny=s.find(o=>pts.filter(i=>col(o[2],i)).length>pts.length*0.3);return{points:pts.length,changed:chg.length,colours30:firstAny?Math.round(firstAny[0]):null,half:f(0.5),most:f(0.9),done:Math.round(Y.done)}}};
const rss=()=>{try{return execSync("ps -eo rss,args | grep -E 'chrom|headless_shell' | grep -v grep | awk '{s+=$1} END {print s/1024}'").toString()|0}catch{return 0}};
const phone=size==='phone',opt=phone?{...devices['Pixel 7'],locale:'en-GB'}:{viewport:{width:1366,height:768}};
const view=phone?[10.4,51.2,4.9]:[10.4,51.2,5.6];
async function visit(kind){const s=await serve(...L),b=await chromium.launch(),c=await b.newContext(opt),out={};let peak=0;const w=setInterval(()=>{peak=Math.max(peak,rss())},700);
 const open=async(n,hash='',v=view)=>{const p=await c.newPage();p.on('pageerror',e=>out.error=e.message);await p.addInitScript(inside,{places:n?names.slice(0,n).map(k=>({identifierText:'',name:k,weight:1,point:P[k]})):null,view:v});await p.goto(`http://localhost:${s.port}/${kind==='yardstick'?'speed-test/reference/index.html':''}${hash}`,{waitUntil:'commit'});return p};
 const settle=async(p,need=1,max=150000)=>{await p.evaluate(n=>{yard.need=n},need).catch(()=>{});await p.waitForFunction(n=>{yard.need=n;return yard.done&&performance.now()-yard.t0-yard.done>1500},need,{timeout:max,polling:200});return p.evaluate(()=>yard.sum())};
 const shot=async(p,name)=>{if(process.env.SHOTS)await p.screenshot({path:`${process.env.SHOTS}/${size}-${scenario}-${kind}-${name.replace(/ /g,'_')}.png`}).catch(()=>{})};
 const rest=async(p,max=200000)=>{await p.waitForFunction(()=>yard.quiet&&performance.now()-yard.t0-yard.quiet>2500,null,{timeout:max,polling:250});return Math.round(await p.evaluate(()=>yard.quiet))};
 const act=async(p,name,f,need=1)=>{try{await p.evaluate(()=>yard.begin());await f();out[name]=await settle(p,need);await shot(p,name)}catch(e){out[name]={fail:e.message.slice(0,140)}}};
 const btn=(p,t)=>p.evaluate(t=>{const b=[...document.querySelectorAll('button')].find(b=>b.textContent.trim().startsWith(t));if(!b)throw new Error('no button '+t);b.click()},t);
 try{
 if(scenario==='one'){let p=await open(1);out.first=await settle(p);await shot(p,'first');out.mapReady=Math.round(await p.evaluate(()=>yard.ready));out.MBfirst=+(s.stat.bytes/1e6).toFixed(1);
  await act(p,'direction',()=>btn(p,'→'));await act(p,'friday',()=>btn(p,'Friday'));await act(p,'back to Mon-Thu',()=>btn(p,'Mon'));await act(p,'morning',()=>btn(p,'Morning'));await act(p,'overall',()=>btn(p,'Overall'));await act(p,'D-Ticket',()=>btn(p,'D-Ticket'));
  await p.waitForTimeout(6000);const before=s.stat.bytes;await p.close();p=await open(1);out.again=await settle(p);out.MBagain=+((s.stat.bytes-before)/1e6).toFixed(1);out.zooms=await p.evaluate(()=>germanyTravelTimes.map.getZoom());
 }else if(scenario==='whole'){let p=await open(1);out.quiet=await rest(p);out.MB=+(s.stat.bytes/1e6).toFixed(1);await p.waitForTimeout(6000);await p.close();p=await open(1);out.quietAgain=await rest(p);
 }else if(scenario==='move'){const p=await open(1);await settle(p);await shot(p,'start');
  const glide=async(name,f)=>{out[name]=await p.evaluate(f)};
  const measure=`(async(go,ms)=>{const gaps=[];let last=performance.now(),run=true;const t=(n)=>{gaps.push(n-last);last=n;if(run)requestAnimationFrame(t)};requestAnimationFrame(t);await go();const end=performance.now()+ms;while(performance.now()<end)await new Promise(r=>setTimeout(r,20));run=false;gaps.shift();gaps.sort((a,b)=>a-b);return{usual:Math.round(gaps[gaps.length>>1]),slow:Math.round(gaps[Math.floor(gaps.length*.95)]),worst:Math.round(gaps[gaps.length-1])}})`;
  out.drag=await p.evaluate(`${measure}(async()=>germanyTravelTimes.map.panBy([-600,250],{duration:3000,easing:t=>t}),3000)`);
  out.zoomIn=await p.evaluate(`${measure}(async()=>germanyTravelTimes.map.easeTo({center:[13.4,52.5],zoom:9.5,duration:2500}),2500)`);
  await act(p,'city view',()=>p.evaluate(()=>germanyTravelTimes.map.jumpTo({center:[11.58,48.14],zoom:10.5})));
  await act(p,'back far out',()=>p.evaluate(v=>germanyTravelTimes.map.jumpTo({center:v.slice(0,2),zoom:v[2]}),view));
  out.sliderSteps=await p.evaluate(()=>{const r=document.querySelector('input[type=range]');return r.id+' '+r.min+'-'+r.max});
  out.slider=await p.evaluate(`${measure}(async()=>{const r=document.querySelector('input[type=range]');let v=+r.max;const end=performance.now()+3000;while(performance.now()<end){v=v>8?v-1:+r.max;r.value=v;r.dispatchEvent(new Event('input',{bubbles:true}));await new Promise(q=>setTimeout(q,60))}},0)`);
 }else if(/^\d+$/.test(scenario)){const n=+scenario;let p=await open(n);out.first=await settle(p,n,240000);await shot(p,'first');out.MBfirst=+(s.stat.bytes/1e6).toFixed(1);await act(p,'direction',()=>btn(p,'→'),n);await p.waitForTimeout(8000);await p.close();p=await open(n);out.again=await settle(p,n,240000);
 }else if(scenario==='list49'){let p=await open(0,'#list=esn-germany');out.first=await settle(p,49,700000);await shot(p,'first');out.MBfirst=+(s.stat.bytes/1e6).toFixed(1);await p.waitForTimeout(8000);await p.close();p=await open(0,'#list=esn-germany');out.again=await settle(p,49,700000);}
 }catch(e){out.fail=e.message.slice(0,300);try{const p=c.pages()[0];out.state=await p.evaluate(()=>({err:yard.err,done:yard.done,shots:yard.shots.length,status:document.getElementById('statusLine')?.textContent,counted:globalThis.germanyTravelTimes?.countedPlaces()}))}catch{}}
 clearInterval(w);out.peakMB=peak;await b.close();s.close();return out}
(async()=>{for(let r=0;r<+rounds;r++)for(const k of (r+(+process.env.TURN||0))%2?['live','yardstick']:['yardstick','live']){const from=Date.now(),o=await visit(k);o.secs=Math.round((Date.now()-from)/1000);fs.appendFileSync(__dirname+'/results.jsonl',JSON.stringify({size,line,scenario,kind:k,round:r,...o})+'\n');console.log(k,JSON.stringify(o));await new Promise(r=>setTimeout(r,1200))}})();
