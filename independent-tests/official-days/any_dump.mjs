import {load,shiftOf} from "../connections.mjs";import fs from "node:fs";
const [,,land,out]=process.argv,s=shiftOf([land])||0;
for(const k of["weekday","friday","saturday","sunday"]){const d=await load([land],k),F=fs.createWriteStream(`${out}_${k}.txt`);let T=new Map();
for(let h=0;h<d.total;h++){if(d.leaves[h]>=100800)continue;let t=T.get(d.trip[h]);if(!t)T.set(d.trip[h],t=[d.tripMode[d.trip[h]],d.from[h],d.leaves[h]+s]);t.push(d.to[h],d.arrives[h]+s,d.leaves[h]+s)}
for(const t of T.values())F.write(t.join(" ")+"\n");await new Promise(r=>F.end(r));if(k==="weekday")fs.writeFileSync(out+"_names.json",JSON.stringify(Array.from({length:d.stationCount},(_,i)=>[d.nameOf[i],d.latitude[i],d.longitude[i]])));console.log(k,T.size)}
