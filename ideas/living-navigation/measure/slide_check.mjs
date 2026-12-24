// Checks the trial "slide" on a simulated phone (Playwright): node slide_check.mjs on|off, with the packed page at http://localhost:8123/trial/
import { createRequire } from "module"; const { chromium, devices } = createRequire("/usr/")("playwright");
const b=await chromium.launch(), c=await b.newContext({ ...devices["Pixel 7"] }), p=await c.newPage(); p.on("pageerror",e=>console.log("ERR",e.message));
const at="?x#trials=1&slide="+(process.argv[2]||"on");
await p.goto("http://localhost:8123/trial/"+at); await p.waitForTimeout(6000);
await p.fill("#searchInput","Göttingen"); await p.waitForSelector(".searchResult",{timeout:60000}); await p.waitForTimeout(1500); await p.locator(".searchResult").first().click(); await p.waitForTimeout(2500);
await p.locator("#addPlaceButton").click(); await p.waitForTimeout(25000);
const box=await p.locator("#map").boundingBox(); console.log(JSON.stringify(box));
const s=await c.newCDPSession(p); const T=(type,pts)=>s.send("Input.dispatchTouchEvent",{type,touchPoints:pts.map(([x,y])=>({x,y}))});
const tip=()=>p.evaluate(()=>{const t=document.getElementById("tooltip");return t.hidden?null:t.innerText.replace(/\n/g," | ")}); const pix=()=>p.evaluate(()=>document.getElementById("legend")?.getBoundingClientRect().top);
const cx=206, cy=450; const centre=()=>p.evaluate(()=>document.querySelector(".maplibregl-ctrl-scale")?.style.width+" "+document.querySelector(".maplibregl-ctrl-scale")?.textContent);
const shot=async()=>{const {createHash}=await import("crypto"); return createHash("md5").update(await p.screenshot({clip:{x:0,y:400,width:390,height:150}})).digest("hex").slice(0,6)};
const card=()=>p.evaluate(()=>(document.getElementById("selectedName")||document.querySelector("[id*=elect] strong,[id*=elect] h2,[id*=elect] b"))?.textContent);
const h0=await shot(); await T("touchStart",[[cx,cy]]); await p.waitForTimeout(500); for(let i=1;i<9;i++) await T("touchMove",[[cx+i*8,cy]]); console.log("slide shows",!!(await tip())); await T("touchEnd",[]); await p.waitForTimeout(700); console.log("map unchanged after slide",h0===await shot(),"card",await card());
await T("touchStart",[[cx,cy]]); await p.waitForTimeout(40); await T("touchEnd",[]); await p.waitForTimeout(900); console.log("tap card:",await card(),"tip",await tip()); const h1=await shot();
await T("touchStart",[[cx,cy]]); for(let i=1;i<12;i++){ await T("touchMove",[[cx-i*8,cy+i*3]]); await p.waitForTimeout(16);} console.log("tip in swipe",await tip()); await T("touchEnd",[]); await p.waitForTimeout(2500); const h2=await shot(); console.log("swipe moves map",h1!==h2, "card", await card());
const z0=await centre(); await T("touchStart",[[cx-30,cy]]); await T("touchStart",[[cx-30,cy],[cx+30,cy]]); for(let i=1;i<14;i++){ await T("touchMove",[[cx-30-i*5,cy],[cx+30+i*5,cy]]); await p.waitForTimeout(16);} await T("touchEnd",[]); await p.waitForTimeout(2500); console.log("pinch zooms",z0,"->",await centre(),"tip",await tip());
await T("touchStart",[[cx,cy]]); await p.waitForTimeout(500); await T("touchStart",[[cx,cy],[cx+60,cy]]); console.log("second finger ends it:",await tip()); await T("touchEnd",[]); await p.waitForTimeout(500);
await T("touchStart",[[cx,cy]]); await p.waitForTimeout(500); console.log("rest at end:",await tip()); await T("touchEnd",[]); await p.waitForTimeout(500); console.log("gone:",await tip()); await b.close();
