// How many bytes per tile the lists of stops would need in other layouts. Needs checks/real_data.mjs and a tile file with lists,
// as trials/tile-step/in_wasm.mjs on the branch claude/research-walks-tiles does: node --max-old-space-size=6000 pack_lists.mjs TILES.raw.bin
import { readContainer } from "../../checks/real_data.mjs";
const t=readContainer(process.argv[2]).streams, O=t.access_offsets,S=t.access_stations,W=t.access_seconds,n=O.length-1;
let blocks=0,stN=0,walks=0,maxSec=0,o12=0,o13=0,bitsFixed=0,bitsTile=0,rows=[];
const dummy={},res={}; for(const D of [2,3,4,5]) dummy[D]=0;
let longSec={2:0,3:0,4:0,5:0};
let odd=0, sorted=0;
for(let a=0;a<n;a+=128){ const b=Math.min(n,a+128); const map=new Map();
 // stations numbered in order of first appearance, as walks.c
 for(let e=O[a];e<O[b];e++) if(!map.has(S[e])) map.set(S[e],map.size);
 // alternative numbering would lower the differences; take the station id order (geographic?) no: keep first appearance
 blocks++; stN+=map.size; rows.push(map.size);
 let m=0; for(let e=O[a];e<O[b];e++) m=Math.max(m,W[e]);
 const sb=Math.max(1,Math.ceil(Math.log2(map.size||1))), wb=Math.ceil(Math.log2(m+1));
 bitsFixed+=(O[b]-O[a])*(sb+wb);
 for(let i=a;i<b;i++){ const c=O[i+1]-O[i]; walks+=c; const L=[]; for(let e=O[i];e<O[i+1];e++) L.push([map.get(S[e]),W[e]]);
  L.sort((x,y)=>x[0]-y[0]); let mt=0; for(const x of L) mt=Math.max(mt,x[1]); bitsTile+=c*(sb+Math.ceil(Math.log2(mt+1)));
  for(const D of [2,3,4,5]){ let p=0; for(const [s,w] of L){ let d=s-p; p=s; // word: D bits difference, 16-D bits seconds; the largest second value marks an exception with 2 more words
     if(d>=(1<<D)|| w>=(1<<(16-D))-1) dummy[D]+=1; } }
 }}
rows.sort((x,y)=>x-y);
const head=(4+4+4+4*stN/blocks+4)/128; // block entry incl. pointer, station list
console.log({n,walks,perTile:walks/n,blocks,meanStations:stN/blocks,med:rows[rows.length>>1],headPerTile:head});
const base=1+head;
console.log("today 3 bytes per walk", 3*walks/n+base);
for(const D of [2,3,4,5]) console.log("16-bit words, difference bits",D,"exceptions",(100*dummy[D]/walks).toFixed(1)+"%", (2*walks+2*2*dummy[D])/n+base,"(2 extra words)", (2*walks+2*dummy[D])/n+base,"(1 extra)");
console.log("fixed bits per block",bitsFixed/walks, bitsFixed/8/n+base);
console.log("station bits per block, second bits per tile",bitsTile/walks,bitsTile/8/n+base+0.5);
