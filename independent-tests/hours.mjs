// Direct trips between two places in the published map, all lines together. node hours.mjs SITE_FOLDER KIND
import {createRequire} from "node:module"; const [T,kind]=process.argv.slice(2); const {load}=await import(T+"/independent-tests/connections.mjs"); const d=await load(["germany","luxembourg"],kind);
const of=new Map(); for(let i=0;i<d.trip.length;i++){(of.get(d.trip[i])||of.set(d.trip[i],[]).get(d.trip[i])).push(i)}
const near=(s,a,b)=>Math.hypot((d.latitude[s]-a)*111200,(d.longitude[s]-b)*70000)<500;
for(const [n,a,b,c,e] of [["Unna Bf > Kamen Markt",51.5384,7.6900,51.5917,7.6640],["Aurich ZOB > Emden Bf",53.4690,7.4850,53.3692,7.1950],["Hamm Hbf > Werne Bf",51.6786,7.8080,51.6660,7.6310]]){const t=new Set();for(const l of of.values()){let x=-1;for(const i of l){if(near(d.from[i],a,b))x=d.leaves[i];if(x>=0&&near(d.to[i],c,e)){t.add(new Date(x*1000).toISOString().slice(11,16));break}}}console.log(n,t.size,[...t].sort().join(" "))}
