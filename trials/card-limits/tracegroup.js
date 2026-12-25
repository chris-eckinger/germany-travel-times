// Trial, not part of the page: "What if a line did not run?" and the trains of a whole list, from one search that starts at the chosen spot (README.md beside this file).
// Made from web/tracesearch.js of fd979e4b; to run it, put it beside that file. group: all places at once; own: each place by its own search, for comparison.
// Follows single trips through the timetable (trial "Where does the time go?"): which rides, changes and walks stand behind a time on the map.
// A worker of its own with an engine of its own (engine/trace), started for one question and ended after it. It goes through the steps of regionsearch.js,
// one region after another, and then follows each trip from the tile: through its region, the shared table and the region of the place.
// In: { start, direction, stations, seconds, trips: [{ station, time, arrival }] }, times in the time of the search: from the place they are negative and run backwards.
// Out: { share } on the way, how much is done, then { trips: [[ride, ...] or null], memoryBytes, seconds }. A ride: { from, to, begin, end, walk, kind }, in the order and time of the search; walk: seconds on foot before it.
import { accessByRegion, afterTable, known, partOf, sharedPart, start, useHelper } from "./regionsearch.js";
import { quickestTrips } from "./quickesttrips.js";
import { check, engineNow, forget, jobs, load, putSeeds, search } from "./regionhelper.js";

const ENGINE = "trace-9214441119.wasm", FROM_PLACE = 1, TO_PLACE = 0, ROW = 7, MOST_RIDES = 60, WALKS = 1, GOES_ON = 2, SHARED = -1;
let mostMemory = 0, stepsDone = 0, stepsExpected = 0;
// Each search of one part of the network is a step. How many it takes shows only on the way, so the share stops short of the whole.
const tellStep = () => { if (!stepsExpected) return; stepsDone++; self.postMessage({ share: Math.min(0.95, stepsDone / stepsExpected) }); };
let current=null;
const ask = async (message) => { if(current)return current(message); const answer = await jobs[message.job](message); if (engineNow()) mostMemory = Math.max(mostMemory, engineNow().memory_bytes()); tellStep(); return answer; };
useHelper(() => ({ ask, end() {}, isAsked: () => false, memoryBytes: 0, isTrickling: false }));

// Searches one part of the network and follows trips in it. starts: [{ trip, station | key, time, arrival }]. exit(trip, rides, how, key, time) is told where each one goes on.
async function followIn(wanted, side, startSide, direction, access, given, starts, exit) {
  const part = await load(wanted), engine = engineNow(), seeds = putSeeds(part, side, given, 0);
  search(part, side, direction, access, given);
  const out = engine.allocate(4 * ROW * MOST_RIDES); check(engine.begin_trace(seeds, ...part.seeds));
  for (const { trip, station, key, time, arrival } of starts) {
    const crossing = key === undefined ? -1 : part.places[startSide].get(key), from = key === undefined ? station : part.stationCount + crossing;
    if (crossing === undefined) { exit(trip, null); continue; }
    if (key !== undefined && wanted.isShared && engine.seeded(from, time, arrival)) { exit(trip, [], GOES_ON, key, time); continue; }
    const count = engine.follow(from, time, arrival, out); if (!count) { exit(trip, null); continue; }
    const rows = new Int32Array(engine.memory.buffer, out, ROW * count).slice(), rides = [];
    for (let at = 0; at < rows.length; at += ROW) rides.push({ from: rows[at], begin: rows[at + 1], to: rows[at + 2], end: rows[at + 3], walk: rows[at + 4], kind: rows[at + 5] });
    const how = rows.at(-1), last = rides.at(-1);
    exit(trip, rides, how, how === GOES_ON ? part.keys[last.to - part.stationCount] : undefined, last.end);
  }
  tellStep(); mostMemory = Math.max(mostMemory, engine.memory_bytes()); forget();                      // what following took lies behind the answer of the search
}

// The times at the tile and what they become without the line that most of its trips begin (or end) with (trial "without"; without.js).
// The region of that stop is searched again without the line. What comes in from other parts of the network stays, since the timetable outside the region does.
async function withoutLine(partAt, { entries, walks, shares, onFoot, isFrom }) {
  const { regionOfStation, numberInRegion } = known(), regionsAt = [...new Set(entries.map((station) => regionOfStation[station]))], noRides = { pairs: new Int32Array(0), from: 0, count: 0 };
  // What the timetable gives at the tile's stops in one region, as the engine keeps it.
  const readPairs = (region, into) => entries.forEach((station, entry) => {
    if (regionOfStation[station] !== region) return; const engine = engineNow(), own = numberInRegion[station], count = engine.profile_length(own);
    into[entry] = { pairs: count ? new Int32Array(engine.memory.buffer, engine.profile_data(own), 2 * count).slice() : noRides.pairs, from: 0, count };
  });
  const shareOf = (from, last) => shares[Math.floor(from / 3600)] * (last - from + 1) / 3600, dayOf = (pairs) => quickestTrips(walks, (entry) => pairs[entry] || noRides, isFrom, onFoot);
  const mean = ({ sums }) => sums.reduce((sum, seconds, hour) => sum + shares[hour] * seconds / 3600, 0), byStop = ({ trips }) => { let sum = 0; for (let at = 0; at < trips.length; at += 5) sum += shareOf(trips[at], trips[at + 1]); return sum; };
  // Which line each trip begins with at the tile's end: the stop, the next one and the kind of vehicle. The most used first.
  const linesOf = async ({ trips }, out) => {
    const lines = new Map(), seen = new Map();
    for (const region of regionsAt) {
      const own = []; for (let at = 0; at < trips.length; at += 5) if (shares[Math.floor(trips[at] / 3600)] && regionOfStation[entries[trips[at + 2]]] === region) own.push(at); if (!own.length) continue;
      await partAt(region, out && out.region === region ? out : null, true); const engine = engineNow(), room = engine.allocate(4 * ROW * MOST_RIDES);
      for (const at of own) {
        const [from, last, entry, leave, arrive] = trips.slice(at, at + 5), name = [entry, leave, arrive].join();
        if (!seen.has(name)) {
          const count = engine.follow(numberInRegion[entries[entry]], isFrom ? walks[entry] - arrive : leave + walks[entry], isFrom ? -leave : arrive, room); let line = null;
          if (count) { const [stop, moment, , , way, kind] = new Int32Array(engine.memory.buffer, room, ROW), next = engine.next_stop(stop, moment, kind); line = { region, entry, stop, next, kind, walk: walks[entry] + way, isAtStop: way === 0 }; }
          seen.set(name, line);
        }
        const line = seen.get(name), key = line ? [region, line.stop, line.next, line.kind].join() : "unknown"; if (!lines.has(key)) lines.set(key, { ...line, share: 0 }); lines.get(key).share += shareOf(from, last);
      }
      forget();
    }
    return [...lines.values()].sort((one, other) => other.share - one.share);
  };
  const pairs = []; for (const region of regionsAt) { await partAt(region); readPairs(region, pairs); forget(); }
  const before = dayOf(pairs), lines = await linesOf(before, null), line = lines.find((one) => one.next >= 0); if (!line) return { before: mean(before), byStop: byStop(before) };
  const left = pairs.slice(); await partAt(line.region, line); readPairs(line.region, left); forget();
  const after = dayOf(left), numberOf = (region, own) => regionOfStation.findIndex((unit, station) => unit === region && numberInRegion[station] === own);         // -1: a crossing, no stop
  const named = (one) => ({ kind: one.kind, share: one.share, walk: one.walk, stop: numberOf(one.region, one.stop), next: numberOf(one.region, one.next) }), [instead] = await linesOf(after, line);
  return { before: mean(before), byStop: byStop(before), line: named(line), after: mean(after), byStopAfter: byStop(after), instead: instead && instead.next !== undefined ? named(instead) : null };
}


const wide=()=>{const {regionOfStation,numberInRegion}=known(),m=new Map();for(let s=0;s<regionOfStation.length;s++){const k=regionOfStation[s]*1e6+numberInRegion[s];if(!m.has(k))m.set(k,s);}return (r,own)=>m.get(r*1e6+own)??-1;};
// the search from one place; out: { region, stop, next, kind, direction } the line taken out
async function solve(direction,access,out){
  const {regionOfStation,joins}=known(),unitFile=out?partOf(out.region).file:"";
  current=out?async m=>{if(m.job!=="shared"&&m.part.file===unitFile){forget();await load(m.part);check(engineNow().take_out(out.direction,out.stop,out.next,out.kind));}const a=await jobs[m.job](m);mostMemory=Math.max(mostMemory,engineNow().memory_bytes());if(m.part.file===unitFile)forget();return a;}:null;
  const given=new Map();
  for(const home of access.keys())given.set(home,(await ask({job:"surroundings",part:partOf(home),direction,access:access.get(home),tiles:null,place:null})).values);
  const table=await afterTable(direction,access,[...given.values()]);
  if(!out)for(const unit of joins.keys())if(table.has(unit))given.set(unit,(await ask({job:"passing",part:partOf(unit),direction,access:access.get(unit)||null,given:table.get(unit)})).values);
  current=null;return {given,table};
}
async function readAt(direction,access,{table},stations,out){
  const {regionOfStation,numberInRegion}=known(),into=new Map(),side=direction===FROM_PLACE?1:0;
  for(const region of new Set(stations.map(s=>regionOfStation[s]))){
    forget();const part=await load(partOf(region)),engine=engineNow();if(out&&out.region===region)check(engine.take_out(out.direction,out.stop,out.next,out.kind));
    const v=table.get(region);search(part,side,direction,access.get(region)||null,v?[v]:[]);mostMemory=Math.max(mostMemory,engine.memory_bytes());
    for(const s of stations)if(regionOfStation[s]===region){const own=numberInRegion[s],count=engine.profile_length(own);into.set(s,{pairs:count?new Int32Array(engine.memory.buffer,engine.profile_data(own),2*count).slice():new Int32Array(0),from:0,count});}
  }
  forget();return into;
}
async function followAll(trips,direction,access,{given,table}){
  const { regionsOfPairs, regionOfStation, numberInRegion, joins } = known(),side=direction===FROM_PLACE?1:0;
  const found = trips.map(() => []), waiting = new Map(), wait = (part, one) => { if (!waiting.has(part)) waiting.set(part, []); waiting.get(part).push(one); };
  trips.forEach(({ station, time, arrival }, trip) => wait("first " + regionOfStation[station], { trip, station: numberInRegion[station], time, arrival }));
  const goOn = (isShared,region) => (trip, rides, how, key, time) => {
    if (!rides || !found[trip]) { found[trip] = null; return; }
    const known = found[trip], isSameSeat = known.length > 0 && known.at(-1).isOpen; for(const r of rides){r.rf=region;r.rt=region;}
    rides.forEach((ride, at) => { if (isSameSeat && at === 0) { const before = known.at(-1); before.to = ride.to; before.rt=region; before.end = ride.end; before.isOpen = false; } else known.push(ride); });
    if (how === WALKS) return;
    if (known.length) known.at(-1).isOpen = true;
    wait(isShared ? "then " + regionsOfPairs[2 * Math.floor(key / 2 ** 22) + (direction === FROM_PLACE ? 0 : 1)] : SHARED, { trip, key, time, arrival: trips[trip].arrival });
  };
  for (let step = 0; waiting.size && step < 200; step++) {
    const name = [...waiting.keys()].sort((one, other) => (one === SHARED) - (other === SHARED))[0], starts = waiting.get(name); waiting.delete(name);
    if (name === SHARED) { await followIn(sharedPart(), 0, 0, direction, null, [...given.values()], starts, goOn(true,-1)); continue; }
    const [when, number] = name.split(" "), region = Number(number), isAlone = when === "then" && access.has(region) && !joins.has(region), values = isAlone ? null : table.get(region) || null;
    await followIn(partOf(region), isAlone ? 0 : side, direction === FROM_PLACE ? 0 : 1, direction, access.get(region) || null, values ? [values] : [], starts, goOn(false,region));
  }
  return found;
}
const questionsOf=(trips,stations,walks,isFrom)=>{const q=[];for(let at=0;at<trips.length;at+=5){const [from,last,entry,leave,arrive]=trips.slice(at,at+5),w=walks[entry];q.push({from,last,leave,arrive,station:stations[entry],...(isFrom?{time:w-arrive,arrival:-leave}:{time:leave+w,arrival:arrive})});}return q;};
const clockRides=(rides,isFrom,num)=>rides&&(isFrom?rides.slice().reverse().map(r=>[-r.end,-r.begin,num(r.rt,r.to),num(r.rf,r.from),r.kind]):rides.map(r=>[r.begin,r.end,num(r.rf,r.from),num(r.rt,r.to),r.kind]));
async function begin(beginning){await start({...beginning,regions:{...beginning.regions,engine:ENGINE}});stepsExpected=0;}
const meanOf=({sums},shares)=>sums.reduce((a,x,h)=>a+shares[h]*x/3600,0);

// places: [{ stations, walks, onFoot }]; stations, seconds: of the spot
async function group({start:beginning,direction:wanted,stations,seconds,places,shares,mode}){
  const t0=performance.now(),marks={},mark=n=>{marks[n]=+((performance.now()-t0)/1000).toFixed(2);};
  const isFrom=wanted==="from",direction=isFrom?FROM_PLACE:TO_PLACE,other=isFrom?TO_PLACE:FROM_PLACE;await begin(beginning);const access=accessByRegion({stations,seconds}),num=wide();mark("started");
  const base=await solve(direction,access,null);mark("searched");
  const all=[...new Set(places.flatMap(p=>p.stations))],at=await readAt(direction,access,base,all,null);mark("read");
  const days=places.map(p=>quickestTrips(p.walks,e=>at.get(p.stations[e]),isFrom,p.onFoot)),per=days.map((d,i)=>questionsOf(d.trips,places[i].stations,places[i].walks,isFrom).filter(q=>shares[Math.floor(q.from/3600)]));
  const names=new Map(),asked=[];for(const list of per)for(const q of list){const n=[q.station,q.time,q.arrival].join();if(!names.has(n)){names.set(n,asked.length);asked.push(q);}q.n=names.get(n);}
  const found=await followAll(asked,direction,access,base);mark("followed");
  // the stop before the last one, by region
  const lines=new Map(),byRegion=new Map();found.forEach((rides,n)=>{const r=rides&&rides.at(-1);if(!r)return;const k=[r.rt,r.to,r.end,r.kind].join();if(!lines.has(k)){lines.set(k,null);if(!byRegion.has(r.rt))byRegion.set(r.rt,[]);byRegion.get(r.rt).push([k,r]);}});
  for(const [region,list] of byRegion){forget();const part=await load(partOf(region));search(part,0,other,null,[]);for(const [k,r] of list){const next=engineNow().next_stop(r.to,-r.end,r.kind);lines.set(k,{region,stop:r.to,next,kind:r.kind});}}
  forget();mark("lines");
  const keyOf=l=>[l.region,l.stop,l.next,l.kind].join(),total=new Map(),own=per.map(list=>{const m=new Map();for(const q of list){const r=found[q.n]&&found[q.n].at(-1);if(!r)continue;const l=lines.get([r.rt,r.to,r.end,r.kind].join()),k=keyOf(l),s=shares[Math.floor(q.from/3600)]*(q.last-q.from+1)/3600;if(!m.has(k))m.set(k,{...l,share:0});m.get(k).share+=s;if(!total.has(k))total.set(k,{...l,share:0});total.get(k).share+=s/places.length;}return [...m.values()].sort((a,b)=>b.share-a.share);});
  const top=own.map(l=>l.find(x=>x.next>=0)||null),wantedLines=new Map();if(mode==="one"){const l=[...total.values()].filter(x=>x.next>=0).sort((a,b)=>b.share-a.share)[0];wantedLines.set(keyOf(l),{line:l,of:places.map((p,i)=>i)});}else top.forEach((l,i)=>{if(!l)return;const k=keyOf(l);if(!wantedLines.has(k))wantedLines.set(k,{line:l,of:[]});wantedLines.get(k).of.push(i);});
  const after=places.map(()=>null),perLine=[];
  for(const {line,of} of wantedLines.values()){const t=performance.now(),out={...line,direction:other},s=await solve(direction,access,out),p=await readAt(direction,access,s,[...new Set(of.flatMap(i=>places[i].stations))],out);for(const i of of)after[i]=meanOf(quickestTrips(places[i].walks,e=>p.get(places[i].stations[e]),isFrom,places[i].onFoot),shares);perLine.push(+((performance.now()-t)/1000).toFixed(2));}
  mark("done");
  const say=l=>l&&{kind:l.kind,stop:num(l.region,l.stop),next:num(l.region,l.next),share:l.share};
  return {marks,perLine,memoryBytes:mostMemory,line1:mode==="one"?say([...wantedLines.values()][0].line):null,places:places.map((p,i)=>({before:meanOf(days[i],shares),after:after[i],line:say(top[i]),lines:own[i].slice(0,3).map(say),rides:per[i].map(q=>[q.leave,q.arrive,clockRides(found[q.n],isFrom,num)])}))};
}
// one place's own search: stations, seconds: of the place; entries, walks: of the spot
async function own({start:beginning,direction:wanted,places,entries,walks,shares}){
  const isFrom=wanted==="from",direction=isFrom?FROM_PLACE:TO_PLACE,answers=[];await begin(beginning);const num=wide();
  for(const {stations,seconds,onFoot} of places){
    const access=accessByRegion({stations,seconds}),base=await solve(direction,access,null),at=await readAt(direction,access,base,entries,null),day=quickestTrips(walks,e=>at.get(entries[e]),isFrom,onFoot);
    const qs=questionsOf(day.trips,entries,walks,isFrom).filter(q=>shares[Math.floor(q.from/3600)]),found=await followAll(qs,direction,access,base);
    const w=await original(base,access,direction,{entries,walks,shares,onFoot});
    let afterFull=null;if(w.line&&w.line.stop>=0&&w.line.next>=0){const {regionOfStation,numberInRegion}=known(),out={region:regionOfStation[w.line.stop],stop:numberInRegion[w.line.stop],next:numberInRegion[w.line.next],kind:w.line.kind,direction};const f=await solve(direction,access,out),q=await readAt(direction,access,f,entries,out);afterFull=meanOf(quickestTrips(walks,e=>q.get(entries[e]),isFrom,onFoot),shares);}
    answers.push({...w,afterFull,rides:qs.map((q,i)=>[q.leave,q.arrive,clockRides(found[i],isFrom,num)])});forget();self.postMessage({share:answers.length/places.length});
  }
  return {places:answers};
}
async function original({table},access,direction,without){
  const side=direction===FROM_PLACE?1:0,partAt=async(region,out=null,isFollowed=false)=>{const values=table.get(region)||null,near=access.get(region)||null,part=await load(partOf(region)),engine=engineNow();if(out)check(engine.take_out(direction,out.stop,out.next,out.kind));const own=values?[values]:[],seeds=isFollowed?putSeeds(part,side,own,0):0;search(part,side,direction,near,own);if(isFollowed)check(engine.begin_trace(seeds,...part.seeds));};
  return withoutLine(partAt,{...without,isFrom:direction===FROM_PLACE});
}
self.onmessage=async({data})=>{try{self.postMessage({done:await(data.job==="own"?own:group)(data)});}catch(e){self.postMessage({error:String(e&&e.stack||e)});}};
