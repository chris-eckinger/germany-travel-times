// Two quick presses at the very start: the second falls into the gap before the search worker exists. The gap is made 600 ms long here to hit it every time.
//     two_quick_presses.js SITE REPO today|repaired WAIT_MS [SECOND_PRESS]
const path=require('path'),{chromium}=require('playwright'),[,,site,repo,word,delay]=process.argv,{serve,address}=require(path.join(repo,'checks/site/serve.js')),KEY='travel-times-trial-v1';
const place=([n,a,o])=>({identifierText:'',name:n,weight:1,point:[Math.round(a*1e7),Math.round(o*1e7)]}),kept=JSON.stringify({places:[['Eva',51.31,9.49],['Ben',50.94,6.96]].map(place)});
(async()=>{const s=await serve(site);try{const b=await chromium.launch();for(const what of (process.argv[6]?[process.argv[6]]:['Friday','→ to the places','remove','D-Ticket only','Night'])){const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
await c.route(u=>u.hostname!=='localhost',r=>r.abort());
if(0)await c.route(/\/trial\/(?!.*\.(js|css|html)$).+/,async r=>{await new Promise(d=>setTimeout(d,+delay));r.continue().catch(()=>{})});
await c.route(/\/regionmap\.js/,async r=>{const a=await r.fetch();let t=await a.text();const put=(o,n)=>{if(t.split(o).length!==2)console.log('NOT FOUND',o);t=t.replace(o,n)};
put('function endSearch() {','globalThis.isStarting = () => Boolean(starting && !search);\n  globalThis.inWindow = () => Boolean(state.searching && !search && starting);\n  function endSearch() {');
put('regions = await stationsReady(); if (searchFor !== wanted','regions = await stationsReady(); await new Promise((go) => setTimeout(go, 600)); if (searchFor !== wanted');
if(word==='repaired')put('if (state.searching) { search.postMessage({ type: "stop"','if (state.searching) { if (search) search.postMessage({ type: "stop"');r.fulfill({response:a,body:t})});
await c.addInitScript(([k,v])=>{if(!localStorage.getItem(k))localStorage.setItem(k,v)},[KEY,kept]);await p.goto(address+'trial/');
const pressed=await p.evaluate(([w,wait])=>new Promise(done=>{const press=w=>{const l=[...document.querySelectorAll('button')],e=w==='remove'?l.filter(e=>e.closest('#placesList')&&/✕|×|remove/i.test(e.textContent+e.title+(e.getAttribute('aria-label')||'')))[0]:l.find(e=>e.textContent.trim()===w);e.click()};
const t0=performance.now();let first=0,begun=0;const look=()=>{const g=globalThis.germanyTravelTimes;if(!begun&&g&&g.isReady()&&globalThis.isStarting&&isStarting())begun=performance.now();if(!first&&begun&&performance.now()-begun>wait){first=performance.now();press('Saturday')}
if(first&&globalThis.inWindow&&inWindow()){const at=performance.now()-first;setTimeout(()=>done('second press '+at.toFixed(0)+' ms after the first'),0);press(w);return}
if(performance.now()-t0>8000){done('no window');return}const m=new MessageChannel();m.port1.onmessage=look;m.port2.postMessage(0)};look()}),[what,+delay]);
const t=Date.now();let ready='never (40 s)';try{await p.waitForFunction(()=>germanyTravelTimes.isComplete()&&germanyTravelTimes.countedPlaces()===germanyTravelTimes.wantedNow().length,null,{timeout:40000});ready=((Date.now()-t)/1000).toFixed(1)+' s'}catch{}
await p.waitForTimeout(600);const see=await p.evaluate(()=>{const {state,regionMap}=germanyTravelTimes;return[state.direction,state.kindOfDay,state.ticketMode,'pressed: '+[...document.querySelectorAll('#directionSwitch [aria-pressed=true],#kindOfDaySwitch [aria-pressed=true],#ticketSwitch [aria-pressed=true]')].map(e=>e.textContent.trim()).join(', '),document.querySelector('#legend').textContent.replace(/\s+/g,' ').trim().slice(0,45),document.getElementById('statusLine').textContent.trim(),'rows '+document.querySelectorAll('#placesList input[type=number]').length].join(' | ')});
console.log(word,delay,what,pressed,'; ready',ready,';',see,';',errors.length?'ERROR '+errors[0]:'no error');await c.close()}
await b.close()}finally{s.kill()}})()
