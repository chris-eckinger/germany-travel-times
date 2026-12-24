import "./shim.mjs"; import fs from "node:fs";
const R=new URL("../../docs/",import.meta.url).pathname, out=process.argv[2], kinds=process.argv[3].split(","), ticket=process.argv[4]||"all";
const C=await import(R+"countries.js"), D=await import(R+"data.js"), T=await import(R+"tiles.js");
const manifest=await D.loadManifest(), index=await C.loadCountryIndex(manifest);
index.sets=[];                                                     // the general files are made as if the additional sets did not exist
const keys=Object.keys(index.countries), countries=C.describeCountries(index,keys,manifest,true);
const canonical=await C.loadCanonicalStations(countries);
const save=(n,a)=>fs.writeFileSync(out+"/"+n,new Uint8Array(a.buffer,a.byteOffset,a.byteLength));
fs.mkdirSync(out,{recursive:true});
if(kinds.includes("base")){
 save("canonical.i4",canonical);
 const f=await C.loadJoinedFootpaths(countries,manifest.footpaths.file.file,canonical); save("fp_offsets.i4",f.offsets);save("fp_targets.i4",f.targets);save("fp_seconds.i4",f.seconds);
 const c=await C.loadJoinedChangeTimes(countries,manifest.stations.file.file,canonical); save("change_row.u1",c.stationRows);save("change_rows.i4",c.rows);
 const lat=new Float64Array(countries.stationCount),lon=lat.slice(); let names=[];
 for(const {file,offset} of [{file:manifest.stations.file.file,offset:0},...countries.parts.map(p=>({file:p.stations.file,offset:p.offset}))]){
  const k=D.readContainerDirectory(await D.fetchDataFile(file)); if(!offset) console.log(Object.entries(k.streams).map(([n,s])=>n+":"+s.type.name+":"+s.count+":"+s.storedBytes).join(" "));
  const la=await D.unpackStream(k,Object.keys(k.streams).find(n=>/lat/.test(n))),lo=await D.unpackStream(k,Object.keys(k.streams).find(n=>/lon/.test(n)));
  for(let i=0;i<la.length;i++){lat[offset+i]=Number(la[i]);lon[offset+i]=Number(lo[i]);}
 }
 save("lat.f8",lat);save("lon.f8",lon);
 const t=await T.loadTiles(manifest,()=>{}, "mixed"); const all=T.addCountryTiles? await T.addCountryTiles(t,countries,canonical,()=>{}):t;
 fs.writeFileSync(out+"/meta.json",JSON.stringify({stationCount:countries.stationCount,parts:[{key:"germany",offset:0},...countries.parts.map(p=>({key:p.key,offset:p.offset}))],homeTiles:all.homeCount,kept:countries.stationsKeptApart}));
 console.log("tiles",all.count,all.homeCount,Object.keys(all).join());
 for(const n of ["high","low","latitudeE7","longitudeE7","population","accessOffsets","accessStations","accessSeconds","isSmall"]) if(all[n]) save("tile_"+n+"."+all[n].constructor.name,all[n]);
}
for(const kind of kinds) if(kind!=="base"){
 const d=out+"/"+kind+(ticket==="all"?"":"-ticket"); fs.mkdirSync(d,{recursive:true});
 const j=await C.openJoinedTimetable(countries,manifest.days[kind].file.file,kind,canonical,ticket); const arrays={};
 const lists=await j.fill((n,t,c)=>{arrays[n]=new t(c);return()=>arrays[n];});
 for(const [n,a] of Object.entries(arrays)) save(kind+(ticket==="all"?"":"-ticket")+"/"+n+"."+a.constructor.name,a);
 for(const [n,a] of Object.entries(lists)) save(kind+(ticket==="all"?"":"-ticket")+"/"+n+".Int32Array",Int32Array.from(a));
 console.log(kind,j.tripCount,j.hopCount);
}
