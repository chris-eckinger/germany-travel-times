// name.js FOLDER MBIT phone|laptop LAT LON : from the tap to "Near ..." in the card, and what it loaded
const path=require("path"),{chromium}=require("playwright"),serve=require("./slowserve.js");const [,,folder,mbit,size,la,lo]=process.argv,phone=size==="phone";
(async()=>{const s=await serve(path.resolve(folder),+mbit,50),b=await chromium.launch({args:["--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost"]});try{
 const c=await b.newContext(phone?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1280,height:800}}),p=await c.newPage();p.on("pageerror",e=>console.log("page error",e.message));
 await p.goto(s.address+"index.html");await p.waitForFunction(()=>globalThis.germanyTravelTimes&&germanyTravelTimes.isReady(),null,{timeout:300000});
 const SOON=process.env.SOON; // SOON=seconds: tap that long after the page is ready, whatever is still loading
 if(SOON)await p.waitForTimeout(1000*SOON);for(let n=-1,k=0;k<4&&!SOON;){const m=s.sent();k=m===n?k+1:0;n=m;await p.waitForTimeout(500);}
 await p.evaluate(([la,lo])=>germanyTravelTimes.map.jumpTo({center:[lo,la],zoom:9}),[+la,+lo]);await p.waitForTimeout(500);for(let n=-1,k=0;k<4&&!SOON;){const m=s.sent();k=m===n?k+1:0;n=m;await p.waitForTimeout(400);}
 const at=await p.evaluate(([la,lo])=>{const q=germanyTravelTimes.map.project([lo,la]),r=germanyTravelTimes.map.getContainer().getBoundingClientRect();return[q.x+r.x,q.y+r.y]},[+la,+lo]);const n=s.log.length,t=s.now();
 if(phone)await p.touchscreen.tap(...at);else await p.mouse.click(...at);await p.waitForFunction(()=>/^Near /.test((germanyTravelTimes.state.selection||{}).name||""),null,{timeout:120000,polling:30});const t2=s.now();await p.waitForTimeout(1500);
 console.log(path.basename(folder),size,mbit+"Mbit",await p.evaluate(()=>germanyTravelTimes.state.selection.name),(t2-t).toFixed(2)+" s",s.log.length-n+" files",(s.log.slice(n).reduce((q,e)=>q+e[2],0)/1e6).toFixed(3)+" MB, in the card:",await p.evaluate(()=>document.body.innerText.includes(germanyTravelTimes.state.selection.name)));
}finally{await b.close();s.close();}})().catch(e=>{console.log("FAILED",e.message);process.exit(1)});
