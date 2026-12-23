import fs from "node:fs";import {Part,inflate,link} from "./part.mjs";
const [,,out,daysText,ticketText,placesFile,every]=process.argv,days=daysText.split(",").map(Number),ticket=+ticketText,E="../europe/",EV=+every||40;
const KN=["weekday","friday","saturday","sunday"];const ab=(f)=>{const b=fs.readFileSync(f);return b.buffer.slice(b.byteOffset,b.byteOffset+b.length)};const i4=(f)=>new Int32Array(ab(f));
const rows=i4(E+"change_rows.i4"),num=i4(out+"/numbers.i4"),off=i4(out+"/offsets.i4"),part=i4(out+"/part.i4"),K=off.length-1;
const mod=new WebAssembly.Module(fs.readFileSync("engq.wasm"));let t=performance.now();const R=[];
for(let r=0;r<K;r++)R.push(new Part(mod,await inflate(ab(`${out}/region-${String(r).padStart(2,"0")}.bin`)),days,ticket,rows));
const S=new Part(mod,await inflate(ab(`${out}/overlay-0${ticket}.bin`)),days,ticket&&0,rows);const links=R.map(p=>link(S,p));
console.log("loaded",(performance.now()-t).toFixed(0),"ms, crossings shared",S.count,"regions",R.reduce((a,p)=>a+p.count,0));
// full engine
const X=new WebAssembly.Instance(mod,{}).exports;{const put=(a)=>{const p=X.allocate(Math.max(a.byteLength,1));new Uint8Array(X.memory.buffer).set(new Uint8Array(a),p);return p};
 const n=num.length;X.set_stations(n,put(ab(E+"fp_offsets.i4")),put(ab(E+"fp_targets.i4")),put(ab(E+"fp_seconds.i4")));X.set_change_times(put(ab(E+"change_row.u1")),rows.length/4,put(ab(E+"change_rows.i4")));
 const tb=new Map();for(const d of new Set(days)){const dir=E+KN[d]+"/",f=(s)=>fs.readdirSync(dir).find(x=>x.startsWith(s+".")),rd=(s)=>ab((s==="hop_flags"&&ticket?E+KN[d]+"-ticket/":dir)+f(s));const tr=rd("trip_hops").byteLength/2,h=rd("hop_flags").byteLength;const tab=X.begin_table(tr,h);
  const p=["trip_first_station","trip_start_time","trip_hops","trip_mode","hop_arrival_station","hop_ride","hop_dwell","hop_flags"].map(s=>put(rd(s)));const l=[["mismatch_hop","mismatch_station"],["long_ride_hop","long_ride_seconds"],["long_dwell_hop","long_dwell_seconds"]].flatMap(([a,b])=>[rd(a).byteLength/4,put(rd(a)),put(rd(b))]);
  const w=days.filter(x=>x===d).length===1?days.indexOf(d):-1;const k=X.finish_table(tab,...p,...l,w===0?86400:0,w===2?86400:w===1?172800:262144);if(k<0)throw k;tb.set(d,tab);}
 const c=X.choose_days(...days.map(d=>tb.get(d)));if(c)throw c;}
const TO=new Uint32Array(ab(E+"tile_accessOffsets.Uint32Array")),TS=i4(E+"tile_accessStations.Int32Array"),TW=new Uint16Array(ab(E+"tile_accessSeconds.Uint16Array")),LA=i4(E+"tile_latitudeE7.Int32Array"),LO=i4(E+"tile_longitudeE7.Int32Array"),NT=TO.length-1;
const seamRaw=i4(out+"/tiles-seam.i4");const [sT,sE,sN]=seamRaw;let q=4;const cut=(n)=>seamRaw.subarray(q,q+=n);const seamTiles=cut(sT),seamOff=cut(sT+1),seamAt=cut(sE),seamSec=cut(sE),seamLoc=cut(sN),seamReg=cut(sN);
// seam engine: no timetable
const Z=new WebAssembly.Instance(mod,{}).exports;const zput=(a)=>{const p=Z.allocate(Math.max(4,a.byteLength));new Uint8Array(Z.memory.buffer).set(new Uint8Array(a.buffer,a.byteOffset,a.byteLength),p);return p};Z.set_stations(sN,zput(new Int32Array(sN+1)),zput(new Int32Array(1)),zput(new Int32Array(1)));Z.set_change_times(zput(new Uint8Array(sN)),1,zput(new Int32Array([60,60,60,0])));
const zo=zput(seamOff),zs=zput(seamAt),zw=zput(seamSec),zd=zput(new Int32Array(sT).fill(0x3fffffff)),zm=Z.allocate(48*sT),zl=Z.allocate(4*sN);
const seamStart=[];for(let r=0,a=0;r<=K;r++){while(a<sN&&seamReg[a]<r)a++;seamStart.push(a);}
const BD=[15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1440],step=(m)=>{let k=0;while(k<15&&m>BD[k])k++;return m>=1440?15:k};
const seamSet=new Map();for(let i=0;i<sT;i+=Math.max(1,EV>>3))seamSet.set(seamTiles[i],i);
const sample=[];for(let i=0;i<NT;i+=EV)if(TO[i]<TO[i+1])sample.push(i);for(const t of seamSet.keys())sample.push(t);sample.sort((a,b)=>a-b);
const xs=[],xo=[0],xw=[];for(const i of sample){for(let e=TO[i];e<TO[i+1];e++){xs.push(TS[e]);xw.push(TW[e]);}xo.push(xs.length);}
const xput=(a)=>{const p=X.allocate(a.byteLength);new Uint8Array(X.memory.buffer).set(new Uint8Array(a.buffer),p);return p};const xO=xput(Int32Array.from(xo)),xS=xput(Int32Array.from(xs)),xW=xput(Int32Array.from(xw)),xD=xput(new Int32Array(sample.length).fill(0x3fffffff)),xM=X.allocate(48*sample.length),xa=X.allocate(16384),xb=X.allocate(16384);
// sampled tiles by region
const by=R.map(()=>({i:[],s:[],o:[0],w:[]}));const firstOfSeam=new Map();for(let i=0;i<sT;i++)firstOfSeam.set(seamTiles[i],i);
sample.forEach((i,k)=>{if(firstOfSeam.has(i))return;const b=by[part[TS[TO[i]]]],r=part[TS[TO[i]]];b.i.push(k);for(let e=TO[i];e<TO[i+1];e++){b.s.push(num[TS[e]]-off[r]);b.w.push(TW[e]);}b.o.push(b.s.length);});
by.forEach((b,r)=>{const p=R[r];b.O=p.put(Int32Array.from(b.o));b.S=p.put(Int32Array.from(b.s));b.W=p.put(Int32Array.from(b.w));b.D=p.put(new Int32Array(b.i.length).fill(0x3fffffff));b.M=p.e.allocate(48*b.i.length+16);
 const a=seamLoc.slice(seamStart[r],seamStart[r+1]);b.G=p.put(a);b.L=p.e.allocate(4*a.length+16);b.P=p.e.allocate(8*400*Math.max(a.length,1)>>0);b.n=a.length;});
const ms=()=>performance.now();
for(const line of fs.readFileSync(placesFile,"utf8").trim().split("\n")){const [name,la,lo]=line.split(" ");let home=0,bd=1e18;for(let i=0;i<NT;i++){const y=LA[i]/1e7-la,x=(LO[i]/1e7-lo)*Math.cos(la*Math.PI/180),z=x*x+y*y;if(z<bd){bd=z;home=i;}}
 const as=TS.slice(TO[home],TO[home+1]),aw=Int32Array.from(TW.slice(TO[home],TO[home+1]));const homes=[...new Set([...as].map(s=>part[s]))];const own=homes.map(r=>{const k=[...as.keys()].filter(k=>part[as[k]]===r);return[Int32Array.from(k,i=>num[as[i]]-off[r]),Int32Array.from(k,i=>aw[i])]});
 for(const dir of [0,1]){let a=ms();new Int32Array(X.memory.buffer,xa,as.length).set(as);new Int32Array(X.memory.buffer,xb,as.length).set(aw);if(X.scan(dir,as.length,xa,xb,1)<0)throw 1;const full=ms()-a;X.evaluate_tiles(sample.length,xO,xS,xW,xD,0,xM);const F=new Uint16Array(X.memory.buffer,xM,24*sample.length);if(process.env.DUMP)fs.writeFileSync(`${process.env.DUMP}-${name}-${dir}.bin`,Buffer.concat([Buffer.from(Int32Array.from([home,sample.length]).buffer),Buffer.from(Int32Array.from(sample).buffer),Buffer.from(F.slice().buffer)]));
  a=ms();const given=homes.map((r,h)=>{R[r].scan(dir,...own[h],[]);const l=links[r][dir?0:1];return{triples:R[r].values(dir,l.own),targets:l.theirs}});const t1=ms();S.scan(dir,[],[],given);const t2=ms();
  const G=new Uint16Array(24*sample.length);Z.clear_profiles(dir);let mx=0,sum=0;
  R.forEach((p,r)=>{const b0=ms(),l=links[r][dir?1:0],h=homes.indexOf(r);p.scan(dir,...(h<0?[[],[]]:own[h]),[{triples:S.values(dir,l.theirs),targets:l.own}]);const d=ms()-b0;mx=Math.max(mx,d);sum+=d;const b=by[r];p.e.evaluate_tiles(b.i.length,b.O,b.S,b.W,b.D,0,b.M);const m=new Uint16Array(p.e.memory.buffer,b.M,24*b.i.length);b.i.forEach((k,j)=>G.set(m.subarray(24*j,24*j+24),24*k));
   if(b.n){const tot=p.e.gather_profiles(b.n,b.G,b.L,0);if(tot>400*b.n)throw "room";p.e.gather_profiles(b.n,b.G,b.L,b.P);new Int32Array(Z.memory.buffer,zl,b.n).set(p.ints(b.L,b.n));const zp=Z.allocate(8*tot);new Int32Array(Z.memory.buffer,zp,2*tot).set(p.ints(b.P,2*tot));if(Z.put_profiles(seamStart[r],b.n,zl,zp))throw "put";}});
  const s0=ms();Z.evaluate_tiles(sT,zo,zs,zw,zd,0,zm);const s1=ms()-s0,zz=new Uint16Array(Z.memory.buffer,zm,24*sT);sample.forEach((i,k)=>{const j=firstOfSeam.get(i);if(j!==undefined)G.set(zz.subarray(24*j,24*j+24),24*k)});
  let N=0,D=0,B=0,Q=0,SN=0,SB=0,W=0,WB=0;for(let k=0;k<sample.length;k++){const seam=firstOfSeam.has(sample[k]);let u=0,v=0;for(let h=0;h<24;h++){const x=F[24*k+h],y=G[24*k+h];u+=x;v+=y;const c=step(x)!==step(y);if(seam){SN++;SB+=c}else{N++;D+=x!==y;B+=c}if(y<x)Q++;}W++;WB+=step(u/24)!==step(v/24);}
  console.log(`${name} ${dir?"from":"to"} homes ${homes.join("+")}: other value ${(100*D/N).toFixed(3)}%, other colour ${(100*B/N).toFixed(4)}%, seam tiles ${(100*SB/SN).toFixed(4)}%, whole day ${(100*WB/W).toFixed(4)}%, faster ${Q} | full ${full.toFixed(0)} ms; home ${(t1-a).toFixed(0)}, shared ${(t2-t1).toFixed(0)}, regions ${sum.toFixed(0)} (longest ${mx.toFixed(0)}), seam tiles ${s1.toFixed(0)}`);}}
console.log("memory: regions",(R.reduce((a,p)=>a+p.e.memory_bytes(),0)/1e6).toFixed(0),"shared",(S.e.memory_bytes()/1e6).toFixed(0),"seam",(Z.memory_bytes()/1e6).toFixed(0),"MB");
