import {load,shiftOf} from "../connections.mjs";import fs from "node:fs";
const s=shiftOf(["romania"])||0,out={};
for(const k of["weekday","friday","saturday","sunday"]){const d=await load(["romania"],k),T={};for(let h=0;h<d.total;h++){if(d.leaves[h]>=90000||d.leaves[h]<0)continue;(T[d.trip[h]]||=[d.tripMode[d.trip[h]]]).push([d.from[h],d.to[h],d.leaves[h]+s,d.arrives[h]+s])}
out[k]=Object.values(T);out.names=Array.from({length:d.stationCount},(_,i)=>d.nameOf[i]);console.log(k,out[k].length,s)}
fs.writeFileSync(process.argv[2]+"/ro_trips.json",JSON.stringify(out));
