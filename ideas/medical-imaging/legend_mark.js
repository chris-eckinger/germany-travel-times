// legend_mark.js SITE REPO OUT : pictures with the trial "legendmark" off and on, phone (tapped) and laptop (pointed at), and whether the framed field is the tile's
const path=require('path'),{chromium}=require('playwright'),[,,site,repo,out]=process.argv,{serve,address}=require(path.join(repo,'checks/site/serve.js'));
const kept=JSON.stringify({places:[['Eva',51.31,9.49],['Ben',50.94,6.96]].map(([n,a,o])=>({identifierText:'',name:n,weight:1,point:[Math.round(a*1e7),Math.round(o*1e7)]}))});
(async()=>{const s=await serve(site);try{const b=await chromium.launch();
for(const size of ['phone','laptop'])for(const word of ['off','on']){
const c=await b.newContext(size==='phone'?{viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true}:{viewport:{width:1280,height:800},deviceScaleFactor:2}),p=await c.newPage();
p.on('pageerror',e=>console.log('  err',e.message));await c.route(u=>u.hostname!=='localhost',r=>r.abort());
await c.addInitScript(k=>localStorage.getItem('travel-times-trial-v1')||localStorage.setItem('travel-times-trial-v1',k),kept);
await p.goto(address+'trial/#trials=1&legendmark='+word);await p.waitForFunction(()=>globalThis.germanyTravelTimes&&germanyTravelTimes.isComplete(),null,{timeout:120000});await p.waitForTimeout(800);
await p.evaluate(()=>{for(const e of document.querySelectorAll('[id*=rialNote],[id*=rialBar]'))e.hidden=true;germanyTravelTimes.map.jumpTo({center:[10.2,51.0],zoom:7})});await p.waitForTimeout(800);await p.waitForFunction(()=>germanyTravelTimes.isComplete());await p.waitForTimeout(500);
const tries=[];for(const [la,lo] of [[51.05,10.35],[50.95,9.0],[51.31,9.49],[51.5,9.93],[50.7,10.9],[50.3,9.9],[51.4,11.2]]){
const at=await p.evaluate(([a,o])=>{const m=germanyTravelTimes.map,q=m.project([o,a]),r=m.getContainer().getBoundingClientRect();return[q.x+r.left,q.y+r.top]},[la,lo]);
if(size==='phone')await p.touchscreen.tap(...at);else await p.mouse.move(...at);await p.waitForTimeout(700);
tries.push(await p.evaluate(()=>{const m=document.querySelector('.legendMark'),t=document.getElementById(innerWidth<800?'selectionValues':'tooltip').innerText.split('\n').find(x=>/on average/.test(x)),fields=[...document.querySelectorAll('#legendScale .legendBar span')];if(!m)return[t,'no mark'];const r=m.getBoundingClientRect(),i=fields.findIndex(f=>{const q=f.getBoundingClientRect();return Math.abs(q.left+q.width/2-r.left-r.width/2)<1});return[t,'field '+i,m.style.background===fields[i]?.style.background]}));
if(la===51.4){await p.screenshot({path:`${out}/${size}-${word}.png`})}}
console.log(size,word,JSON.stringify(tries));await c.close()}
await b.close()}finally{s.kill()}})()
