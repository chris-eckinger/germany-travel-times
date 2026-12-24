// Idea 5zzg: node known_walks_same.mjs OUT/page.json OUT/answers.json     the page's values against those of full_search.mjs, or against an earlier page.json
import fs from 'node:fs'; const [one,other]=process.argv.slice(2).map(f=>JSON.parse(fs.readFileSync(f))),isFull=Array.isArray(other);
Object.entries(one).forEach(([name,points],number)=>{const theirs=isFull?other[number].tiles:other[name],seen=new Set();let hours=0,unlike=0,most=0,tiles=0,five=0,missing=0,example='';
for(const [at,{id,hours:own}] of Object.entries(points)){if(seen.has(id))continue;seen.add(id);const that=theirs[at];if(!that||that.id!==id){missing++;continue}let worst=0;own.forEach((v,h)=>{hours++;const d=Math.abs(v-that.hours[h]);if(d){unlike++;if(d>worst)worst=d}});if(worst)tiles++;if(worst>=5)five++;if(worst>most){most=worst;example=at}}
console.log(name.padEnd(10),seen.size,'tiles,',hours,'values,',unlike,'unlike in',tiles,'tiles,',five,'by 5 min or more, most',most,example,missing?missing+' missing':'')})
