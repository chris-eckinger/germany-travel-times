// How long does a second place take on a phone when the first has been finished for a while? Usage: second_place.js <site folder> <repository> <pause before the timetable is let go, ms> <wait before the second place, ms> [slowdown of the processor]
const path=require('path'),{chromium}=require('playwright'),[,,site,repo,keep,wait,slow]=process.argv,{serve,address}=require(path.join(repo,'checks/site/serve.js'));
(async()=>{const s=await serve(site),b=await chromium.launch();try{const c=await b.newContext({viewport:{width:390,height:780},hasTouch:true,isMobile:true,deviceScaleFactor:2,userAgent:'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36'});
await c.route(u=>u.hostname!=='localhost',r=>r.abort());
await c.route(/\/trial\/regionmap[^/]*\.js/,async r=>{const a=await r.fetch(),t=await a.text(),n=t.replace(/(idleMilliseconds:\s*)1500/,'$1'+keep);if(n===t&&keep!=='1500')console.log('SETTING NOT CHANGED');await r.fulfill({response:a,body:n})});
const p=await c.newPage();p.on('pageerror',e=>console.log('ERROR',e.message));if(+slow>1)await (await c.newCDPSession(p)).send('Emulation.setCPUThrottlingRate',{rate:+slow});
await p.goto(address+'trial/#trials=1');await p.waitForFunction(()=>globalThis.germanyTravelTimes&&germanyTravelTimes.isReady(),null,{timeout:90000});
const add=async(lng,lat)=>{const t=Date.now();await p.evaluate(([lng,lat])=>{const {map}=germanyTravelTimes,lngLat={lng,lat};map.fire('click',{lngLat,point:map.project(lngLat),originalEvent:new MouseEvent('click')})},[lng,lat]);await p.waitForTimeout(300);await p.evaluate(()=>document.getElementById('addPlaceButton').click());await p.waitForTimeout(300);
await p.waitForFunction(()=>germanyTravelTimes.isComplete(),null,{timeout:80000,polling:50});return Date.now()-t};
console.log('first',await add(9.48,51.31));await p.waitForTimeout(+wait);console.log(await p.evaluate(()=>document.getElementById('engineNote').textContent+' | '+document.getElementById('calculationNow').textContent));console.log('second after',wait,'kept',keep,':',await add(9.93,51.54));
}finally{await b.close();s.kill()}})()
