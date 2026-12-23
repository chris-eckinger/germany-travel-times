// pack.js FOLDER FILE... : writes FOLDER/<cell of size 4>.bin from what collect.js found
// Of the prepared starts, one per small cell (size 6), it keeps 14: small cells that see the control places alike share one. The choice uses only the
// controls, so that a real build has to search no more than the 14.
// Layout: the length of the header (4 bytes), the header (JSON), then a deflate stream: for every region of the header a bit per coarse tile (whether it is
// one of the tiles T); for every prepared start one byte per tile of T: up to an hour the minutes in fives, beyond it steps of 8% (254: more than 24 h), as the
// difference to an earlier start, and that as the difference to the tile before; for every tile of the area, by its position, one byte: the minutes more than from the prepared start of its small area, in twos, +128.
const fs=require("fs"),path=require("path"),zlib=require("zlib"),RADIUS=50,STARTS=14;
const position=id=>{const high=parseInt(id.slice(0,-8),16),low=parseInt(id.slice(-8),16);return((high&15)<<14)|(low>>>18);},km=(a,b)=>Math.hypot((a[2]-b[2])*110.57,(a[3]-b[3])*111.32*Math.cos(a[2]*Math.PI/180)),middle=l=>{l=l.filter(x=>x===x).sort((a,b)=>a-b);return l.length?l.length%2?l[l.length>>1]:(l[l.length/2-1]+l[l.length/2])/2:0;};
const [,,folder,...files]=process.argv;fs.mkdirSync(folder,{recursive:true});
for(const file of files){const D=JSON.parse(fs.readFileSync(file)),counts=JSON.parse(fs.readFileSync(path.join(__dirname,"coarse-counts.json.txt")));
 const cells=D.prepared.map((q,i)=>({q,i,small:position(q[0])>>9})).sort((a,b)=>a.small-b.small),index=new Map(D.area.map((q,i)=>[q[0],i])),toControls=D.to.map(row=>row.map(v=>v===65535?NaN:v));
 const residents=cells.map(c=>D.area.reduce((sum,q)=>sum+(position(q[0])>>9===c.small?q[4]:0),20)),differ=(tile,other)=>toControls.map(row=>row[tile]-row[other]);
 const alike=cells.map(a=>cells.map(b=>{const e=differ(index.get(a.q[0]),index.get(b.q[0])).filter(x=>x===x);if(!e.length)return a===b?1:0;const m=middle(e);return 1/(1+e.reduce((s,x)=>s+Math.abs(x-m),0)/e.length/10);}));
 const kept=[];while(kept.length<Math.min(STARTS,cells.length)){let best=-1,most=-1;cells.forEach((c,j)=>{if(kept.includes(j))return;const sum=cells.reduce((s,_,i)=>s+residents[i]*Math.max(alike[i][j],...kept.map(k=>alike[i][k])),0);if(sum>most){most=sum;best=j;}});kept.push(best);}
 kept.sort((a,b)=>a-b);const starts=kept.map(k=>cells[k]),use=cells.map((_,i)=>kept.reduce((b,k,n)=>alike[i][k]>alike[i][kept[b]]?n:b,0));
 const T=D.round.map((q,i)=>({q,i})).filter(({q})=>cells.some(c=>km(c.q,q)<RADIUS)).sort((a,b)=>a.q[5]-b.q[5]||a.q[7]-b.q[7]),regions=[...new Set(T.map(t=>t.q[5]))];
 const parts=[];for(const r of regions){const bits=new Uint8Array(Math.ceil(counts[r]/8));for(const t of T)if(t.q[5]===r)bits[t.q[7]>>3]|=1<<(t.q[7]&7);parts.push(bits);}
 const rows=starts.map(s=>Uint8Array.from(T,t=>{const v=D.from[s.i][t.i];return v===65535?254:v<60?Math.max(1,Math.round(v/5)):Math.min(253,12+Math.round(Math.log(v/60)/0.08));})),before=[];
 starts.forEach((s,n)=>{let best=-1,d=1e9;for(let m=0;m<n;m++){const e=km(s.q,starts[m].q);if(e<d){d=e;best=m;}}before.push(best);const own=best<0?rows[n]:Uint8Array.from(rows[n],(v,k)=>v-rows[best][k]);parts.push(Uint8Array.from(own,(v,k)=>v-(k?own[k-1]:0)));});
 const area=D.area.map((q,i)=>({q,i,at:position(q[0])*2})).sort((a,b)=>a.at-b.at);
 parts.push(Uint8Array.from(area,({q,i})=>{const s=starts[use[cells.findIndex(c=>c.small===position(q[0])>>9)]];return Math.max(0,Math.min(255,128+Math.round(middle(differ(i,index.get(s.q[0])))/2)));}));
 const header=Buffer.from(JSON.stringify({format:1,cell:D.cell,shares:D.shares.map(x=>+x.toFixed(6)),regions:regions.map(r=>[r,counts[r]]),coarse:T.length,small:cells.map(c=>c.small),use,before,tiles:area.length})),body=zlib.deflateSync(Buffer.concat(parts.map(p=>Buffer.from(p))),{level:9}),length=Buffer.alloc(4);length.writeUInt32LE(header.length);
 fs.writeFileSync(path.join(folder,D.cell+".bin"),Buffer.concat([length,header,body]));console.log(D.name,D.cell,(4+header.length+body.length)+" bytes","header",header.length,"starts",starts.length,"coarse",T.length,"tiles",area.length);}
