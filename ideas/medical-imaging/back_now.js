// Somebody comes from another page, taps a tile and presses "Back": where are they, and what is left when they come forward again?
const path=require('path'),{chromium}=require('playwright'),[,,site,repo]=process.argv,{serve,address}=require(path.join(repo,'checks/site/serve.js'));
(async()=>{const s=await serve(site),b=await chromium.launch();try{const c=await b.newContext({viewport:{width:390,height:780},hasTouch:true,isMobile:true}),p=await c.newPage();await c.route(u=>u.hostname!=='localhost',r=>r.abort());
const at=async(what)=>console.log(what.padEnd(26)+JSON.stringify(await p.evaluate(()=>{const g=globalThis.germanyTravelTimes;if(!g)return {page:document.title||location.pathname};const m=g.map,card=document.getElementById('selectionCard');return {page:'map',card:card&&!card.hidden&&card.offsetHeight>0?card.innerText.replace(/\s+/g,' ').slice(0,60):'none',zoom:m&&+m.getZoom().toFixed(1),centre:m&&m.getCenter().toArray().map(x=>+x.toFixed(2)),places:g.countedPlaces&&g.countedPlaces(),steps:history.length}})));
const ready=()=>p.waitForFunction(()=>globalThis.germanyTravelTimes&&germanyTravelTimes.isReady(),null,{timeout:60000}).catch(()=>{});
await p.goto(address+'index.html');await at('first page');
await p.goto(address+'trial/'+(process.env.HASH||''));await ready();
await p.evaluate(()=>{localStorage.clear()});
const tap=async(lng,lat)=>{await p.evaluate(([lng,lat])=>{const {map}=germanyTravelTimes,lngLat={lng,lat};map.fire('click',{lngLat,point:map.project(lngLat),originalEvent:new MouseEvent('click')})},[lng,lat]);await p.waitForTimeout(2500)};
await tap(9.48,51.31);await p.evaluate(()=>document.getElementById('addPlaceButton').click());await p.waitForTimeout(9000);await p.evaluate(()=>{germanyTravelTimes.map.jumpTo({center:[9.9,51.5],zoom:9})});await p.waitForTimeout(3000);
await tap(9.93,51.54);await at('tile tapped');
await p.goBack({waitUntil:'commit'}).catch(e=>console.log(e.message.slice(0,60)));await p.waitForTimeout(2500);await at('after Back');
if((await p.evaluate(()=>!globalThis.germanyTravelTimes))){await p.goForward({waitUntil:'commit'}).catch(()=>{});await ready();await p.waitForTimeout(9000);await at('and Forward')}
else{await p.goForward().catch(()=>{});await p.waitForTimeout(2500);await at('and Forward');await tap(9.93,51.54);await p.evaluate(()=>document.getElementById('selectionClose').click());await p.waitForTimeout(800);await at('card closed by its x');await p.goBack({waitUntil:'commit'}).catch(()=>{});await p.waitForTimeout(2500);await at('Back once more')}
}finally{await b.close();s.kill()}})()
