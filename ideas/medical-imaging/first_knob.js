// The filter slider while the first map is calculated. knob.js SITE REPO before|after filterMinutes
const path=require('path'),{chromium}=require('playwright'),[,,site,repo,word,filter]=process.argv,{serve,address}=require(path.join(repo,'checks/site/serve.js'));
(async()=>{const s=await serve(site);try{const b=await chromium.launch(),c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),p=await c.newPage();p.on('pageerror',e=>console.log('err',e.message));
if(word==='before')await c.route(/\/trial\/style\.css/,async r=>{const a=await r.fetch();r.fulfill({response:a,body:(await a.text()).replace(/^.*:not\(\[data-set\]\).*$/gm,'')})});
await c.route(u=>u.hostname!=='localhost',r=>r.abort());
await c.addInitScript(f=>{localStorage.setItem('travel-times-trial-v1',JSON.stringify({filterMinutes:f,places:[['Anna',53.55,10.0],['Ben',50.94,6.96]].map(([n,a,o])=>({identifierText:'',name:n,weight:1,point:[Math.round(a*1e7),Math.round(o*1e7)]}))}))},Number(filter));
await p.goto(address+'trial/');await p.waitForTimeout(4000);const see=()=>p.evaluate(()=>{const s=document.getElementById('filterSlider');return[s.disabled,s.value+'/'+s.max,'set' in s.dataset,document.getElementById('filterValue').textContent].join(' | ')});
console.log(word,filter,'waiting:',await see());await p.locator('#legend').screenshot({path:`knob-${word}-${filter}-1.png`});
await p.waitForFunction(()=>germanyTravelTimes.isComplete(),null,{timeout:80000});console.log(word,filter,'ready:',await see());await p.locator('#legend').screenshot({path:`knob-${word}-${filter}-2.png`});
if(word==='after'){await p.evaluate(()=>[...document.querySelectorAll('input[name=kind],#kindSwitch button,button')].find(e=>/^Fri/.test(e.textContent))?.click());await p.waitForTimeout(600);console.log('after a change of day:',await see())}
await b.close()}finally{s.kill()}})()
