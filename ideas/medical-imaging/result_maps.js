const path=require('path'),{chromium}=require('playwright'),[,,site,repo,out]=process.argv,{serve,address}=require(path.join(repo,'checks/site/serve.js'));
(async()=>{const s=await serve(site);try{const b=await chromium.launch();for(const size of ['laptop','phone']){const c=await b.newContext(size==='phone'?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1280,height:800}}),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await c.route(u=>u.hostname!=='localhost',r=>r.abort());await p.goto(address+'trial/#trials=1&resultmaps='+(process.env.WAY||'on')+'');await p.waitForFunction(()=>globalThis.germanyTravelTimes&&germanyTravelTimes.isReady(),null,{timeout:60000}).catch(()=>console.log('not ready'));
const box=p.locator('#searchInput');
for(const w of ['Mühlhausen','Neustadt','Halle','Newport']){await box.click();await box.fill(w);await p.waitForSelector('.searchResult',{timeout:20000}).catch(()=>{});await p.waitForFunction(()=>!document.querySelector('.searchMore'),null,{timeout:30000}).catch(()=>{});await p.waitForTimeout(700);
if(w==='Halle'){await p.keyboard.press('ArrowDown');await p.keyboard.press('ArrowDown')}
await p.waitForTimeout(300);
const r=await p.evaluate(()=>[...document.querySelectorAll('.resultRow')].map(e=>e.offsetHeight+' '+(e.querySelector('canvas')?.dataset.country||'-')+' | '+e.querySelector('.searchResult').innerText.replace(/\n/g,' ')));console.log(size,w,JSON.stringify(r,null,1));await p.screenshot({path:`${out}/${size}-${w}.png`})}
await p.keyboard.press('Escape');await p.waitForTimeout(200);console.log(size,'after closing:',await p.locator('.spotPicture').count(),'errors',errors);await c.close()}
await b.close()}finally{s.kill()}})()
