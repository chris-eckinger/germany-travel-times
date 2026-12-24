// Where does the map stand after the first place was added? added.js SITE REPO PAGE(trial/ or '') laptop|phone before|after
const path=require('path'),{chromium}=require('playwright'),[,,site,repo,page,size,word]=process.argv,{serve,address}=require(path.join(repo,'checks/site/serve.js'));
(async()=>{const s=await serve(site);try{const b=await chromium.launch();
for(const way of ['Enter','plus','card at once','card after 2 s','moved by hand']){const c=await b.newContext(size==='phone'?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1280,height:800}}),p=await c.newPage();p.on('pageerror',e=>console.log('err',e.message));
await c.route(u=>u.hostname!=='localhost',r=>r.abort());
if(word==='after')await c.route(/\/main\.js/,async r=>{const a=await r.fetch(),t=await a.text(),o='if (mapView.isWhereThePageBroughtIt() && mapView.map.getZoom() > settings.zoomAfterAdding) showSurroundings();';if(!t.includes(o))console.log('NOT FOUND');r.fulfill({response:a,body:t.replace(o,'if (mapView.isWhereThePageBroughtIt()) showSurroundings();')})});
await p.goto(address+page);await p.waitForTimeout(1500);const box=p.locator('input[placeholder*="Search"]').first();await box.fill('Göttingen');const row=p.locator('.searchResult').first();await row.waitFor({timeout:8000});await p.waitForTimeout(300);
let how='';try{
if(way==='Enter')await box.press('Enter');
else if(way==='plus')await p.locator('button:visible',{hasText:/^\+$/}).or(p.locator('button[aria-label^="Add"]:visible')).first().click({timeout:3000});
else{await row.click();if(way!=='card at once')await p.waitForTimeout(2000);if(way==='moved by hand'){const m=await p.locator('#map').boundingBox();await p.mouse.move(m.x+m.width*.6,m.y+m.height*.6);await p.mouse.down();await p.mouse.move(m.x+m.width*.6-60,m.y+m.height*.6-40,{steps:5});await p.mouse.up();await p.waitForTimeout(600)}
await p.locator('#addPlaceButton').click({timeout:3000})}}catch(e){how=e.message.split('\n')[0]}
await p.waitForTimeout(2500);const scale=await p.evaluate(()=>[document.querySelector('.maplibregl-ctrl-scale')?.textContent,document.querySelectorAll('#placesSection li, .placeRow').length].join(' | '));
console.log([size,page||'home',word,way,scale,how].join(' ; '));if(way==='Enter')await p.screenshot({path:`added-${size}-${word}.png`});await c.close()}
await b.close()}finally{s.kill()}})()
