// their region reader and ours: same values? how long for unpacking and searching?
import fs from "node:fs"; import zlib from "node:zlib";
const S=process.env.LAB,[only="",reps="3",kindsText="0,0,0",ticketText="0",mineFile=S+"/engine.wasm",check="1"]=process.argv.slice(2),days=kindsText.split(",").map(Number),ticket=+ticketText,REPS=+reps;
const M1=new WebAssembly.Module(fs.readFileSync(S+"/engq.wasm")),M2=new WebAssembly.Module(fs.readFileSync(mineFile));
const b=fs.readFileSync(S+"/eu/change_rows.i4"),rows=new Int32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length));
const now=()=>performance.now(),NEVER=0x3fffffff,PAGE=262144;
const STREAMS=["pattern_first_station","pattern_mode","same_rides","ride_change","new_station","ride_minutes","ride_minutes_more","ride_seconds","dwell_minutes","dwell_seconds","ride_marks","pattern_trips","trip_kinds","first_hour","first_minute","trip_step","trip_seconds"];
const rand=(()=>{let s=12345;return()=>(s=(s*1103515245+12345)&0x7fffffff)/0x7fffffff;})();
const MP=new WebAssembly.Module(fs.readFileSync(S+"/engp.wasm"));
function theirs(file,own=false){ const e=new WebAssembly.Instance(own?MP:M1,{}).exports,T={}; let t=now(); const raw=zlib.inflateSync(file); T.inflate=now()-t; t=now();
 const put=(a)=>{const p=e.allocate(Math.max(a.byteLength,1));new Uint8Array(e.memory.buffer).set(new Uint8Array(a.buffer,a.byteOffset,a.byteLength),p);return p;};
 const kinds=[...new Set(days)],ok=(r)=>{if(r<0)throw new Error("theirs "+r);return r;},tables=new Map(),f=put(raw);let head;
 const range=(kind)=>{const o=days.filter(d=>d===kind).length===1?days.indexOf(kind):-1;return[o===0?86400:0,o===2?86400:o===1?172800:PAGE];};
 if(own){const view=new DataView(raw.buffer,raw.byteOffset,raw.length),d={};for(let i=0;i<view.getUint32(12,true);i++){const o=64+40*i;d[raw.toString("latin1",o,o+24).replace(/\0.*/,"")]=[view.getUint32(o+32,true),view.getUint32(o+28,true)];}
  const all=view.getUint32(40,true),pairs=d.pair_numbers[1],N=[...STREAMS,"walk_count","walk_step","walk_low","walk_high"];head=[0,all-pairs];
  const qq=now();ok(e.open_part(all,pairs,view.getUint32(48,true),view.getUint32(44,true),put(Uint32Array.from(N,x=>f+d[x][0])),put(Uint32Array.from(N,x=>d[x][1])),f+d.pair_numbers[0],f+d.change_row[0],rows.length/4,put(rows),f+d.one_way[0],d.one_way[1]/3,kinds.reduce((m,k)=>m|1<<k,0)));T.open=now()-qq;
  for(const kind of kinds)tables.set(kind,ok(e.part_table(kind,ticket,...range(kind))));}
 else{head=new Int32Array(e.memory.buffer,f,64).slice();ok(e.packed_stations(f,kinds.reduce((s,k)=>s+head[17+k],0),rows.length/4,put(rows)));for(const kind of kinds)tables.set(kind,ok(e.packed_table(f,kind,ticket,...range(kind))));}
 ok(e.choose_days(...days.map(k=>tables.get(k))));T.build=now()-t;
 const n=e.crossings(),v=(p)=>new Int32Array(e.memory.buffer,p,n).slice(),stations=head[1];const pair=v(e.crossing_pairs()),time=v(e.crossing_times()),table=v(e.crossing_tables()),end=v(e.crossing_ends());const back=new Map([...tables].map(([k,t])=>[t,k]));
 const most=Math.max(3*n,4096),list=e.allocate(4*most),trip=e.allocate(12*most),seeds=[0,1,2].map(()=>e.allocate(4*most));
 return {T,e,n,stations,pair,time,end,kind:table.map(t=>back.get(t)),memory:()=>e.memory.buffer.byteLength,
  scan(dir,st,se,given){let t=now();let c=0;const [A,B,C]=seeds.map(p=>new Int32Array(e.memory.buffer,p,most));for(const g of given){A[c]=stations+g.at;B[c]=g.moment+3600;C[c++]=g.arrival;}const a=put(st),w=put(se);e.set_seeds(c,...seeds);ok(e.scan(dir,st.length,a,w,1));return now()-t;},
  found(dir){const want=dir===0?1:0,L=[];for(let i=0;i<n;i++)if(end[i]===want)L.push(i);new Int32Array(e.memory.buffer,list,L.length).set(L);const k=e.crossing_values(dir,L.length,list,trip),r=new Int32Array(e.memory.buffer,trip,3*k).slice(),out=new Map();for(let i=0;i<k;i++)out.set(L[r[3*i]]+":"+r[3*i+1],r[3*i+2]);return out;},
  hourly(){return new Uint16Array(e.memory.buffer,e.hourly(),24*stations).slice();}};}
function mine(file){ const e=new WebAssembly.Instance(M2,{}).exports,T={}; let t=now(); const raw=zlib.inflateSync(file); T.inflate=now()-t; t=now();
 const alloc=(k)=>{const p=e.allocate(Math.max(k,1));if(!p)throw new Error("room");return p;},put=(a)=>{const p=alloc(a.byteLength);new Uint8Array(e.memory.buffer).set(new Uint8Array(a.buffer,a.byteOffset,a.byteLength),p);return p;},ok=(r)=>{if(r<0)throw new Error("mine "+r);return r;};
 const view=new DataView(raw.buffer,raw.byteOffset,raw.length),d={};for(let i=0;i<view.getUint32(12,true);i++){const o=64+40*i;d[raw.toString("latin1",o,o+24).replace(/\0.*/,"")]=[view.getUint32(o+32,true),view.getUint32(o+28,true)];}
 const all=view.getUint32(40,true),trips=view.getUint32(44,true),rides=view.getUint32(48,true),pairs=d.pair_numbers[1],stations=all-pairs; 
 const f=put(raw),W=["walk_count","walk_step","walk_low","walk_high"],ptr=(names)=>put(Uint32Array.from(names,x=>f+d[x][0])),len=(names)=>put(Uint32Array.from(names,x=>d[x][1]));
 const q1=e.open_stations(stations,f+d.change_row[0],rows.length/4,put(rows),ptr(W),len(W),f+d.one_way[0],d.one_way[1]/3); if(q1)throw new Error("stations "+q1+" "+stations+" "+rows); ok(e.open_patterns(all,pairs,rides,trips,ptr(STREAMS),len(STREAMS),0,0,f+d.pair_numbers[0])); T.build=now()-t;
 const n=e.crossings(),c=new Int32Array(e.memory.buffer,e.crossing_entries(),4*n).slice();
 return {T,e,n,c,stations,memory:()=>e.memory.buffer.byteLength,scan(dir,st,se,given){let t=now();const g=new Int32Array(e.memory.buffer,e.crossing_values_given(),3*n);for(const x of given)g[3*x.mine+x.day]=x.arrival;const a=put(st),w=put(se);ok(e.scan_patterns(dir,st.length,a,w,1,...days,ticket));return now()-t;},
  found(){return new Int32Array(e.memory.buffer,e.crossing_values_found(),3*n).slice();},hourly(){return new Uint16Array(e.memory.buffer,e.hourly(),24*stations).slice();}};}
const TABLE=process.env.TABLE;
// the table made from our file, seen through the interface of our scan
function asMine(A){const c=new Int32Array(4*A.n);for(let i=0;i<A.n;i++)c.set([A.pair[i],A.time[i],1<<A.kind[i],A.end[i]],4*i);return {...A,c,scan:(dir,st,se,given)=>A.scan(dir,st,se,given.map(g=>({at:g.mine,moment:g.moment,arrival:g.arrival}))),found(dir){const out=new Int32Array(3*A.n).fill(NEVER);for(const [k,v] of A.found(dir)){const [i,m]=k.split(":").map(Number),day=((dir===0?m:-m)-A.time[i])/86400+1;out[3*i+day]=v;}return out;}};}
const names=fs.readdirSync(S+"/rf").filter(f=>/^region-\d+\.bin$/.test(f)).map(f=>[f,f]);names.push(["overlay-0"+(ticket?1:0)+".bin","shared-0"+(ticket?1:0)+".bin"]);
const sum={};const add=(k,v)=>sum[k]=(sum[k]||0)+v;let compared=0,different=0,crossed=0,crossDifferent=0,later=0,twice=0;
for(const [f,g] of names){ if(only&&!only.split(",").some(o=>g.includes(o)))continue; const F=fs.readFileSync(S+"/rf/"+f),G=fs.readFileSync(S+"/rp/"+g),best={};let ref=null;const keep=(k,v)=>best[k]=Math.min(best[k]??1e9,v);const seedState=rand();
 for(let rep=0;rep<REPS;rep++){ const A=theirs(F),B=TABLE?asMine(theirs(G,true)):mine(G); keep("their inflate",A.T.inflate);keep("their build",A.T.build);keep("our inflate",B.T.inflate);keep("our build",B.T.build);if(B.T.open)keep("our open",B.T.open);
  if(A.stations!==B.stations)throw new Error("stations");
  if(!ref){ref={};ref.place=[];for(let i=0;i<8;i++)ref.place.push(Math.floor(rand()*A.stations));
   const key=new Map();for(let i=0;i<B.n;i++)for(let k=0;k<4;k++)if(B.c[4*i+2]>>k&1){const q=B.c[4*i]+","+B.c[4*i+1]+","+k+","+B.c[4*i+3];if(key.has(q))twice++;else key.set(q,i);}
   ref.link=Array.from({length:A.n},(_,i)=>key.get(A.pair[i]+","+A.time[i]+","+A.kind[i]+","+A.end[i]));if(ref.link.some(x=>x===undefined))throw new Error("crossing without partner");
   ref.given=[0,1].map(dir=>{const out=[],seen=new Map();for(let i=0;i<A.n;i++){if(A.end[i]!==(dir===0?0:1))continue;for(let day=0;day<3;day++){if(days[day]!==A.kind[i]||(day===0&&A.time[i]<86400)||(day===1&&A.time[i]>=172800)||(day===2&&A.time[i]>=86400))continue;const q=ref.link[i]+":"+day;let wait=seen.get(q);if(wait===undefined){wait=rand()<.2?-1:Math.floor(600+rand()*20000);seen.set(q,wait);}if(wait<0)continue;const moment=(dir===0?1:-1)*(A.time[i]+(day-1)*86400);out.push({at:i,mine:ref.link[i],day,moment,arrival:moment+wait});}}return out;});}
  for(const dir of [0,1]){const st=Int32Array.from(ref.place),se=Int32Array.from(ref.place,(_,i)=>60*i);
   if(rep&1){keep("our scan "+dir,B.scan(dir,st,se,ref.given[dir]));keep("their scan "+dir,A.scan(dir,st,se,ref.given[dir]));}else{keep("their scan "+dir,A.scan(dir,st,se,ref.given[dir]));keep("our scan "+dir,B.scan(dir,st,se,ref.given[dir]));}
   if(rep===0&&check==="1"){const p=A.hourly(),q=B.hourly();for(let i=0;i<p.length;i++)if(p[i]!==q[i])different++;compared+=p.length;
    const x=A.found(dir),y=B.found(dir);for(let i=0;i<A.n;i++)if(A.end[i]===(dir===0?1:0))for(let day=0;day<3;day++){if(days[day]!==A.kind[i])continue;const m=(dir===0?1:-1)*(A.time[i]+(day-1)*86400),u=x.get(i+":"+m)??NEVER,w=y[3*ref.link[i]+day];if(u===NEVER&&w===NEVER)continue;if((day===0&&A.time[i]<86400)||(day===1&&A.time[i]>=172800)||(day===2&&A.time[i]>=86400))continue;crossed++;if(u!==w){if(w===NEVER||w>u)later++;crossDifferent++;}}}}
  keep("their memory",A.memory()/1e6);keep("our memory",B.memory()/1e6);}
 if(check!=="1"||REPS>1)console.log(g.replace(".bin",""),Object.entries(best).filter(([k])=>!/memory/.test(k)).map(([k,v])=>k+" "+v.toFixed(0)).join(", "));
 for(const [k,v] of Object.entries(best))add(k,v); }
console.log("SUM",Object.entries(sum).map(([k,v])=>k+" "+v.toFixed(0)).join(", "));const t=(w)=>["inflate","build","scan 0"].reduce((a,k)=>a+sum[w+" "+k],0);console.log("one direction, all: theirs",t("their").toFixed(0),"ours",t("our").toFixed(0));
if(check==="1")console.log("hourly values",compared,"different",different,"| crossings",crossed,"different",crossDifferent,"of these ours later or none",later,"| crossings listed twice",twice);
