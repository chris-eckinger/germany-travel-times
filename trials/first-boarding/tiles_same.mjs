// The tile engine fed with the profiles of a search must give the values of the search's own tile step.
//   node --max-old-space-size=9000 tiles_same.mjs INPUTS page_engine.wasm tiles.wasm TILE,TILE      INPUTS: trials/search/export_inputs.mjs
import fs from "node:fs";
const [folder, searchFile, tileFile, placeText] = process.argv.slice(2), KIND=["weekday","weekday","weekday"], DAY=86400, STEP=16384, NEVER=0x3fffffff;
const read=(name)=>{const b=fs.readFileSync(`${folder}/${name}.bin`),s={};for(let at=64;at<64+40*b.readUInt32LE(12);at+=40){const size=b[at+24],count=b.readUInt32LE(at+28),o=b.byteOffset+b.readUInt32LE(at+32);s[b.toString("latin1",at,at+24).replace(/\0.*/,"")]={size,count,bytes:new Uint8Array(b.buffer.slice(o,o+size*count))}}return s};
const num=({size,count,bytes})=>size===4?new Int32Array(bytes.buffer,0,count):size===2?new Uint16Array(bytes.buffer,0,count):bytes;
const load=async(f)=>(await WebAssembly.instantiate(fs.readFileSync(f),{})).instance.exports, e=await load(searchFile), t=await load(tileFile);
const P=read("footpaths"),S=read("stations"),T=read("tiles"),W=read("weekday"),put=(s)=>{const at=e.allocate(Math.max(4,s.bytes.length))>>>0;if(!at)throw Error("memory");new Uint8Array(e.memory.buffer,at,s.bytes.length).set(s.bytes);return at};
const stations=P.footpath_offsets.count-1,off=num(T.access_offsets),acc=num(T.access_stations),sec=num(T.access_seconds),N=off.length-1;
e.set_stations(stations,put(P.footpath_offsets),put(P.footpath_targets),put({bytes:new Uint8Array(Int32Array.from(num(P.footpath_seconds)).buffer)}));e.set_change_times(put(S.change_row),S.change_rows.count/4,put(S.change_rows));
const table=e.begin_table(W.trip_hops.count,W.hop_flags.count),q=(a,b)=>[W[a].count,put(W[a]),put(W[b])];
if(e.finish_table(table,...["trip_first_station","trip_start_time","trip_hops","trip_mode","hop_arrival_station","hop_ride","hop_dwell","hop_flags"].map(k=>put(W[k])),...q("mismatch_hop","mismatch_station"),...q("long_ride_hop","long_ride_seconds"),...q("long_dwell_hop","long_dwell_seconds"),0,262144)<0)throw Error("table");e.choose_days(table,table,table);
let most=4096;for(let f=0;f<N;f+=STEP)most=Math.max(most,off[Math.min(f+STEP,N)]-off[f]);const room=(x)=>["o","s","c","d","m"].map((_,i)=>x.allocate([4*STEP+4,4*most,4*most,4*STEP,48*STEP][i])>>>0),re=room(e);
let rt=null,counts,states,pairs,cap=0;const rows=num(S.change_rows),mostOff=Math.max(...[...rows.keys()].filter(i=>i%4<3).map(i=>rows[i]+(i%4===2?rows[i+(3-i%4)]:0)));let bad=0,all=0;
for(const place of placeText.split(",").map(Number))for(const dir of [0,1]){const a=off[place],n=off[place+1]-a;new Int32Array(e.memory.buffer,re[1],n).set(acc.subarray(a,a+n));new Int32Array(e.memory.buffer,re[2],n).set(sec.subarray(a,a+n));if(e.scan(dir,n,re[1],re[2],1)<0)throw Error("scan");
 let total=0;const len=new Uint32Array(stations);for(let s=0;s<stations;s++){len[s]=e.profile_length(s);total+=len[s]+1&~1}
 if(!rt){rt=room(t);counts=t.allocate(4*stations)>>>0;states=t.allocate(32*stations)>>>0;cap=Math.ceil(total*1.6);pairs=t.allocate(8*cap+16)>>>0;if(!pairs)throw Error("tile memory")}if(total>cap)throw Error("room");
 new Uint32Array(t.memory.buffer,counts,stations).set(len);let at=pairs;for(let s=0;s<stations;s++)if(len[s]){new Uint8Array(t.memory.buffer,at,8*len[s]).set(new Uint8Array(e.memory.buffer,e.profile_data(s)>>>0,8*len[s]));at+=8*(len[s]+1&~1)}
 t.use_profiles(dir,mostOff,stations,counts,pairs,states);let differ=0;
 for(let f=0;f<N;f+=STEP){const c=Math.min(STEP,N-f),en=off[f],m=off[f+c]-en,out=[];for(const [x,r] of [[e,re],[t,rt]]){const b=()=>x.memory.buffer;new Int32Array(b(),r[0],c+1).set(off.subarray(f,f+c+1).map(v=>v-en));new Int32Array(b(),r[1],m).set(acc.subarray(en,en+m));new Int32Array(b(),r[2],m).set(sec.subarray(en,en+m));new Int32Array(b(),r[3],c).fill(NEVER);x.evaluate_tiles(c,r[0],r[1],r[2],r[3],0,r[4]);out.push(new Uint16Array(b(),r[4],24*c).slice())}for(let i=0;i<24*c;i++)if(out[0][i]!==out[1][i])differ++}
 bad+=differ;all+=24*N;console.log(place,dir?"from":"to",total,"pairs,",differ,"values differ")}
console.log(bad,"of",all);
