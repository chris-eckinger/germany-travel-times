// On a phone, with the panel open: what does its heading say after each setting?
const path=require('path'),{chromium}=require('playwright'),[,,site,repo,size='phone',out]=process.argv,{serve,address}=require(path.join(repo,'checks/site/serve.js'));
(async()=>{const s=await serve(site);try{const b=await chromium.launch(),c=await b.newContext(size==='phone'?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1280,height:800}}),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await c.route(u=>u.hostname!=='localhost',r=>r.abort());
await p.goto(address+'trial/');await p.waitForFunction(()=>globalThis.germanyTravelTimes&&germanyTravelTimes.isReady(),null,{timeout:60000}).catch(()=>{});
const done=async()=>{await p.waitForFunction(()=>germanyTravelTimes.isComplete()&&!/alculating|Loading|Working/.test(document.getElementById('statusLine').textContent),null,{timeout:90000}).catch(()=>console.log('  still busy'));await p.waitForTimeout(500)};
const say=async w=>{await done();console.log(w.padEnd(24),'|',await p.evaluate(()=>{const e=document.getElementById('statusLine');return e.textContent+' | lines '+Math.round(e.offsetHeight/parseFloat(getComputedStyle(e).lineHeight)||0)+', cut off: '+(e.scrollWidth>e.clientWidth+1)}))};
for(const w of ['Halle','Jena']){await p.fill('#searchInput',w);await p.waitForSelector('.addResult');await p.waitForFunction(()=>!document.querySelector('.searchMore'),null,{timeout:30000}).catch(()=>{});await p.locator('.addResult').first().click();await done()}
await say('two places');await p.locator('#filterSlider').evaluate(e=>{e.value=String(Number(e.max)-3);e.dispatchEvent(new Event('input',{bubbles:true}))});await say('filter');
if(size==='phone'){await p.locator('#panelHeader').click();await p.waitForTimeout(600)}
const press=async(g,t)=>{await p.locator('#'+g+' button').filter({hasText:t}).first().click()};
await press('daypartBar','Morning');await say('Morning');await press('acrossSwitch','Longest');await say('Longest trip');await press('ticketSwitch','D');await say('D-Ticket');if(out)await p.screenshot({path:out});await press('daypartBar','Overall');await press('ticketSwitch','All');await press('acrossSwitch','average');await say('all back, filter stays');
console.log('errors',errors);await b.close()}finally{s.kill()}})()
