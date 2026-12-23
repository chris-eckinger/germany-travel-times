// Final pictures with and without the trial must be the same pixels, also after quick switching.
const fs=require('fs');let s=fs.readFileSync(__dirname+'/page_blank.js','utf8');const a=s.indexOf(' const watch=async'),b=s.indexOf('await b.close()');
s=s.slice(0,a)+`const r=await p.evaluate(async()=>{const G=germanyTravelTimes,z=m=>new Promise(r=>setTimeout(r,m)),out=[];const press=(q,n)=>document.querySelector(q).querySelectorAll('button')[n].click();
 const end=async()=>{const t=performance.now();await z(300);while(!(G.isComplete()&&!G.regionMap.state.searching&&!G.regionMap.searchesLeft())&&performance.now()-t<60000)await z(50);await z(700);out.push(G.pictureMark());};
 press('#directionSwitch',1);await end();press('#kindOfDaySwitch',3);await end();press('#kindOfDaySwitch',1);await z(150);press('#directionSwitch',0);await z(400);press('#kindOfDaySwitch',2);await end();
 G.map.jumpTo({center:[10.5,51.5],zoom:6});await end();press('#directionSwitch',1);await z(900);G.map.jumpTo({center:[9,49],zoom:9});await end();return out;});console.log(r.join('\\n'));`+s.slice(b);
fs.writeFileSync(__dirname+'/same_end_run.js',s);
