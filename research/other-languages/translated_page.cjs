// Plays a browser's translation: every text node is replaced by <font><font>new text</font></font>, also whatever changes later.
// node translated_page.cjs <absolute path of a checkout with docs/trial/> [folder for the pictures]
const W=process.argv[2]; const { serve, address }=require(W+"/checks/site/serve.js"), pw=require("playwright");
const PLACES=[[13.3695,52.525],[11.558,48.1402],[7.8421,47.9977]], SPOTS=[[9.684,50.5547],[11.038,50.9725],[11.0826,49.4456]];
(async()=>{ const server=await serve(W+"/docs"), browser=await pw.chromium.launch(); try{
 for(const [size,screen] of [["phone",{viewport:{width:390,height:844},isMobile:true,hasTouch:true}],["laptop",{viewport:{width:1366,height:768}}]]){
  const run=async(isTranslated)=>{ const tab=await (await browser.newContext(screen)).newPage(), errors=[]; tab.on("pageerror",e=>errors.push(e.message)); await tab.goto(address+"trial/"); 
   const settled=n=>tab.waitForFunction(n=>globalThis.germanyTravelTimes&&germanyTravelTimes.isReady()&&germanyTravelTimes.countedPlaces()===n&&germanyTravelTimes.isComplete(),n,{timeout:120000});
   await settled(0);
   if(isTranslated) await tab.evaluate(()=>{ const busy=new WeakSet(), longer=t=>t.replace(/[A-Za-z]{4,}/g,w=>w+"~".repeat(Math.round(w.length*0.3)));
     const skip=e=>!e||e.closest('[translate="no"],.notranslate,script,style,textarea,input,svg,canvas,font');
     const one=n=>{ if(!/[A-Za-z]{2}/.test(n.data)||skip(n.parentElement))return; const a=document.createElement("font"),b=document.createElement("font"); a.style.verticalAlign=b.style.verticalAlign="inherit"; b.textContent=longer(n.data); a.append(b); n.replaceWith(a); };
     const all=r=>{ if(r.nodeType===3)return one(r); const w=document.createTreeWalker(r,4),l=[]; while(w.nextNode())l.push(w.currentNode); l.forEach(one); };
     all(document.body); new MutationObserver(ms=>ms.forEach(m=>{ if(m.type==="characterData")one(m.target); m.addedNodes.forEach(n=>n.isConnected&&all(n)); })).observe(document.body,{childList:true,subtree:true,characterData:true}); });
   const tap=([lng,lat])=>tab.evaluate(([lng,lat])=>{const{map}=germanyTravelTimes,lngLat={lng,lat};map.fire("click",{lngLat,point:map.project(lngLat),originalEvent:new MouseEvent("click")});},[lng,lat]);
   for(const[i,p]of PLACES.entries()){ await tap(p); await tab.waitForFunction(()=>!document.getElementById("selectionCard").hidden&&!document.getElementById("addPlaceButton").disabled); await tab.evaluate(()=>{document.getElementById("addPlaceButton").click();const c=document.getElementById("selectionClose");c.click();}); await settled(i+1);}
   const seen=[]; const read=async()=>{ await tab.waitForTimeout(3500); seen.push(await tab.evaluate(()=>{ const t=e=>e?e.innerText.replace(/~/g,"").replace(/\s+/g," ").trim():""; const wide=[...document.querySelectorAll("button,.note,#legend *,#selectionCard *,select")].filter(e=>e.offsetParent&&e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=="inline"&&e.clientWidth>0).map(e=>(e.id||e.className||e.tagName)+": "+t(e).slice(0,50)); return {text:t(document.body),wide:[...new Set(wide)],page:document.documentElement.scrollWidth-innerWidth}; })); };
   for(const s of SPOTS){await tap(s);await read();}
   for(const word of ["Longest trip","to the places","Saturday","Sunday","Evening","Overall","On average"]){ const hit=await tab.evaluate(w=>{const b=[...document.querySelectorAll("button")].find(o=>o.textContent.replace(/~/g,"").includes(w)); if(b)b.click(); return !!b;},word); if(!hit){seen.push({text:"(no button "+word+")",wide:[]});continue;} await tab.waitForTimeout(500); await tab.waitForFunction(()=>germanyTravelTimes.isComplete(),null,{timeout:120000}); await read(); }
   await tab.screenshot({path:(process.argv[3]||W)+"/tr-"+size+(isTranslated?"-t":"")+".png"}); return {seen,errors}; };
  const a=await run(false),b=await run(true); console.log("##",size,"errors",a.errors,b.errors);
  a.seen.forEach((s,i)=>{ const o=b.seen[i],same=s.text===o.text; console.log(i,same?"same words":"DIFFERENT","| wider than its box: before",s.wide.length,"after",o.wide.length,"page",o.page); if(!same){let k=0;while(s.text[k]===o.text[k])k++;console.log("   en:",s.text.slice(Math.max(0,k-60),k+90),"\n   tr:",o.text.slice(Math.max(0,k-60),k+90));} const n=o.wide.filter(x=>!s.wide.includes(x)); if(n.length)console.log("   new:",n.slice(0,6).join(" || ")); });
 } }finally{await browser.close();server.kill();} })().catch(e=>{console.error(e);process.exit(1)});
